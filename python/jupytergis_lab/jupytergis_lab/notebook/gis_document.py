from __future__ import annotations

import asyncio
import json
import logging
import math
import types
import warnings
import xml.etree.ElementTree as ET
from enum import Enum
from importlib.metadata import version
from pathlib import Path
from typing import TYPE_CHECKING, Any, ClassVar, Literal, Self, cast
from urllib.parse import unquote, urlparse
from uuid import uuid4

import requests
from IPython import get_ipython
from IPython.display import display
from jupytergis_core.schema import (
    IGeoJsonLayer,
    IGeoJSONSource,
    IGeoPackageRasterSource,
    IGeoPackageVectorSource,
    IGeoParquetSource,
    IGeoTiffLayer,
    IGeoTiffSource,
    IGeoZarrLayer,
    IGeoZarrSource,
    IHillshadeLayer,
    IImageLayer,
    IImageSource,
    IMarkerSource,
    IOpenEOTileLayer,
    IOpenEOTileSource,
    IPolygonLayer,
    IPolygonSource,
    IRasterDemSource,
    IRasterLayer,
    IRasterSource,
    IStorySegmentLayer,
    ITerrainLayer,
    IVectorLayer,
    IVectorTileLayer,
    IVectorTileSource,
    IWmsTileSource,
    JGISStoryMap,
    LayerType,
    SourceType,
    StoryType,
)
from jupytergis_core.schema.interfaces.project.layers.storySegmentLayer import (
    ContentMode,
    PaneAlignment,
)
from jupytergis_core.schema.interfaces.project.layers.storySegmentLayer import (
    Type as TransitionType,
)
from pycrdt import Array, Map
from pydantic import (
    BaseModel,
    ConfigDict,
    PrivateAttr,
    ValidationError,
    field_validator,
)
from sidecar import Sidecar
from ypywidgets.comm import CommWidget

from jupytergis_lab.notebook.symbology import (
    SymbologyInput,
    to_symbology_state,
)
from jupytergis_lab.notebook.utils import get_gpkg_layers

if TYPE_CHECKING:
    from collections.abc import Callable

    from jupyter_tiler.titiler import (
        BaseAlgorithm,
        ColorMapType,
        DataArray,
        TiTilerServer,
    )
    from rio_tiler.models import ImageData


logger = logging.getLogger(__file__)

# Make sure to warn only once for kernels that don't support await comm messages
AWAIT_WARN_DONE = False

# Layer/source types that have no QGIS equivalent and so cannot be round-tripped
# through the QGIS format. Adding them is blocked while a QGIS file is open,
# mirroring the features disabled in the UI.
QGIS_UNSUPPORTED_TYPES = {
    LayerType.OpenEOTileLayer,
    LayerType.GeoZarrLayer,
    LayerType.StorySegmentLayer,
    LayerType.TerrainLayer,
    SourceType.OpenEOTileSource,
    SourceType.GeoZarrSource,
}

MapAdapterName = Literal["openlayers", "maplibre"]

MAP_ADAPTERS: tuple[str, ...] = ("openlayers", "maplibre")


def _validate_map_adapter(map_adapter: str | None) -> MapAdapterName | None:
    """Return the adapter name as a plain string, or raise on unknown values."""
    if map_adapter is None:
        return None
    # Accept the generated schema enum too, if one exists.
    value = getattr(map_adapter, "value", map_adapter)
    if value not in MAP_ADAPTERS:
        raise ValueError(
            f"Unknown map adapter {map_adapter!r}. "
            f"Expected one of: {', '.join(MAP_ADAPTERS)}.",
        )
    return cast("MapAdapterName", value)


def reversed_tree(root):
    if isinstance(root, list):
        return reversed([reversed_tree(el) for el in root])
    return root


def _extract_layer_name(path: str | Path) -> str:
    """Extract a meaningful layer name from a file path or URL.

    Examples:
        "/path/to/earthquakes.geojson" → "earthquakes"
        "https://example.com/data/france_regions.geojson" → "france_regions"
        "hillshade.tif" → "hillshade"
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            → "tile.openstreetmap.org"

    """
    if isinstance(path, Path):
        path = str(path)

    parsed = urlparse(path)

    if parsed.scheme and any(token in parsed.path for token in ("{z}", "{x}", "{y}")):
        return parsed.netloc

    filename = path.rstrip("/").split("/")[-1]

    name_without_ext = filename.rsplit(".", 1)[0]

    return name_without_ext or filename


def _openeo_spatial_extent(graph: Any) -> list[float] | None:
    """Find the first ``spatial_extent`` bbox declared anywhere in a flat graph.

    openEO's ``load_collection`` carries the area of interest as a
    ``{"west", "south", "east", "north"}`` mapping. Returns it as
    ``[west, south, east, north]`` (EPSG:4326), or ``None`` when the graph
    declares no spatial extent.
    """
    corners = ("west", "south", "east", "north")
    if isinstance(graph, dict):
        if all(isinstance(graph.get(c), int | float) for c in corners):
            return [float(graph[c]) for c in corners]
        for value in graph.values():
            found = _openeo_spatial_extent(value)
            if found is not None:
                return found
    elif isinstance(graph, list | tuple):
        for value in graph:
            found = _openeo_spatial_extent(value)
            if found is not None:
                return found
    return None


def _ensure_save_result(graph: dict, format: str = "PNG") -> dict:
    """XYZ tiling needs the graph to end in ``save_result``.

    ESA User-Defined Processes omit it so they can be extended, so synthesize
    one over the result node (PNG) when absent. Returns the graph unchanged
    when a ``save_result`` is already present or there's no result node to
    wire onto. Mirrors ``ensureSaveResult`` in the frontend's openeo templates.
    """
    nodes = [
        (node_id, node) for node_id, node in graph.items() if isinstance(node, dict)
    ]
    if any(node.get("process_id") == "save_result" for _, node in nodes):
        return graph
    result_id = next(
        (node_id for node_id, node in nodes if node.get("result") is True),
        None,
    )
    if result_id is None:
        return graph
    # Mint a non-colliding key.
    n = 1
    key = "saveresult1"
    while key in graph:
        n += 1
        key = f"saveresult{n}"
    demoted = {k: v for k, v in graph[result_id].items() if k != "result"}
    return {
        **graph,
        result_id: demoted,
        key: {
            "arguments": {
                "data": {"from_node": result_id},
                "format": format,
                "options": {},
            },
            "process_id": "save_result",
            "result": True,
        },
    }


def _lonlat_to_webmercator(lon: float, lat: float) -> tuple[float, float]:
    """Project a lon/lat pair (EPSG:4326) to web mercator (EPSG:3857)."""
    radius = 6378137
    lat = max(min(lat, 85.06), -85.06)
    x = radius * lon * math.pi / 180
    y = radius * math.log(math.tan(math.pi / 4 + lat * math.pi / 360))
    return x, y


def _webmercator_to_lonlat(x: float, y: float) -> tuple[float, float]:
    """Unproject a web mercator (EPSG:3857) point to lon/lat (EPSG:4326)."""
    radius = 6378137
    lon = math.degrees(x / radius)
    lat = math.degrees(2 * math.atan(math.exp(y / radius)) - math.pi / 2)
    return lon, lat


def _lonlat_extent_to_view(extent: list[float]) -> list[float]:
    """Convert a ``[west, south, east, north]`` EPSG:4326 bbox to an EPSG:3857
    ``[minx, miny, maxx, maxy]`` extent suitable for ``options["extent"]``.
    """
    west, south, east, north = extent
    minx, miny = _lonlat_to_webmercator(west, south)
    maxx, maxy = _lonlat_to_webmercator(east, north)
    return [minx, miny, maxx, maxy]


def _find_by_name[T: JGISObject](objects: list[T], name: str, kind: str) -> T:
    """Look an object up by its name, which must be unambiguous."""
    matches = [obj for obj in objects if obj.name == name]

    if not matches:
        raise KeyError(f"No {kind} found with name: {name!r}")

    if len(matches) > 1:
        raise ValueError(f"{len(matches)} {kind}s are named {name!r}")

    return matches[0]


def _layer_id(layer: str | JGISLayer) -> str:
    return layer if isinstance(layer, str) else str(layer._id)


def _story_segment_name(segment_count: int) -> str:
    return "Story Segment" if segment_count == 0 else f"Story Segment {segment_count}"


def _story_segment_center(
    extent: list[float] | None,
    center: tuple[float, float] | None,
) -> tuple[float, float]:
    """Return the ``(longitude, latitude)`` a story segment flies to.

    ``extent`` is a ``[west, south, east, north]`` EPSG:4326 bbox, ``center`` a
    ``(longitude, latitude)`` pair. An extent gives the center of the bbox as
    the map shows it.
    """
    if extent is not None and center is not None:
        raise ValueError(
            "Cannot set a story segment extent and center at the same time",
        )

    if extent is not None:
        if len(extent) != 4:
            raise ValueError(
                "A story segment extent must be [west, south, east, north]",
            )
        minx, miny, maxx, maxy = _lonlat_extent_to_view(extent)
        return _webmercator_to_lonlat((minx + maxx) / 2, (miny + maxy) / 2)

    if center is None:
        raise ValueError("A story segment needs either an extent or a center")

    return center


class GISDocument(CommWidget):
    """Create a new GISDocument object.

    :param path: the path to the file that you would like to open. If not provided, a new ephemeral widget will be created.

    :param map_adapter: the map renderer used to display this document,
        ``"openlayers"`` or ``"maplibre"``. When omitted, the front end's default is used
        (or the value already saved in the file).

    Collaborative client state from the front end is mirrored into :mod:`ypywidgets`
    ``Awareness`` on the kernel. Subscribe with ``on_awareness_change(callback)``
    (returns a subscription id; use ``unobserve_awareness(id)`` to remove). The
    current snapshot is available as ``awareness.states`` on the underlying
    ``pycrdt.Awareness`` via the inherited ``awareness`` property.
    """

    tile_server: TiTilerServer | None

    def __init__(
        self,
        path: str | Path | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        zoom: float | None = None,
        extent: list[float] | None = None,
        bearing: float | None = None,
        pitch: float | None = None,
        projection: str | None = None,
        map_adapter: MapAdapterName | None = None,
    ):
        map_adapter = _validate_map_adapter(map_adapter)

        if isinstance(path, Path):
            path = str(path)

        self._path = path

        super().__init__(
            comm_metadata={
                "ymodel_name": "@jupytergis:widget",
                **self._make_comm(path=path),
            },
        )

        self._layers: Map = Map()
        self.ydoc["layers"] = self._layers

        self._sources: Map = Map()
        self.ydoc["sources"] = self._sources

        self._layerTree: Array = Array()
        self.ydoc["layerTree"] = self._layerTree

        self._annotations: Map = Map()
        self.ydoc["annotations"] = self._annotations

        self._metadata: Map = Map()
        self.ydoc["metadata"] = self._metadata

        self._presets: Map = Map()
        self.ydoc["presets"] = self._presets

        self._stories: Map = Map()
        self.ydoc["stories"] = self._stories

        self._options: Map[str | float | bool | list[float]]
        self._featureStores: Map = Map()
        self.ydoc["featureStores"] = self._featureStores

        # For untitled docs, initialize options right away
        if path is None:
            initial_options: dict[str, str | float | bool | list[float]] = {
                "latitude": latitude or 0,
                "longitude": longitude or 0,
                "zoom": zoom or 0,
                "bearing": bearing or 0,
                "pitch": pitch or 0,
                "projection": projection or "EPSG:3857",
            }
            if map_adapter is not None:
                initial_options["mapAdapter"] = map_adapter
            self.ydoc["options"] = self._options = Map(initial_options)
        else:
            self.ydoc["options"] = self._options = Map()

        self.tile_server: TiTilerServer | None = None
        self._ready_future: asyncio.Future = asyncio.Future()
        self._is_ready: bool = False

        # TODO Change this when ipykernel supports awaiting incomming
        # comm messages without being blocked by the execution request
        is_xeus_python = get_ipython().__class__.__name__ == "XPythonShell"
        is_ipykernel = get_ipython().__class__.__name__ == "ZMQInteractiveShell"

        self.supports_top_level_await = (
            is_xeus_python and version("xeus_python_shell") >= "0.8.0"
        ) or (is_ipykernel and version("ipykernel") >= "6.0.0")

        global AWAIT_WARN_DONE
        if not self.supports_top_level_await and not AWAIT_WARN_DONE:
            warnings.warn(
                "The JupyterGIS Python API is better experienced with top level await support for comm messages (versions requirement: ipykernel>=6 or xeus-python>=0.8)",
                stacklevel=2,
            )
            AWAIT_WARN_DONE = True

        def handle_doc_ready(self, *args, **kwargs):
            if self._ready_future.done():
                return
            self._ready_future.set_result(None)
            self._is_ready = True

            self._options.unobserve(self._options_subscription)

            if latitude is not None:
                self._options["latitude"] = latitude
            if longitude is not None:
                self._options["longitude"] = longitude
            if extent is not None:
                self._options["extent"] = extent
            if zoom is not None:
                self._options["zoom"] = zoom
            if bearing is not None:
                self._options["bearing"] = bearing
            if pitch is not None:
                self._options["pitch"] = pitch
            if projection is not None:
                self._options["projection"] = projection
            if map_adapter is not None:
                self._options["mapAdapter"] = map_adapter

        self._handle_doc_ready = types.MethodType(handle_doc_ready, self)

        # Listening to options change (assuming that when we receive the options it means the doc is synced)
        loop = self._ready_future.get_loop()

        def on_options_change(_event: Any) -> None:
            loop.call_soon_threadsafe(self._handle_doc_ready)

        self._options_subscription = self._options.observe(on_options_change)

        # If it's an untitled doc, trigger doc ready
        if path is None:
            self._handle_doc_ready()

    async def ready(self):
        if not self.supports_top_level_await:
            return None
        return await self._ready_future

    def _assert_is_ready(self):
        if not self._is_ready:
            raise RuntimeError(
                "Document is not loaded yet. Please execute `await doc.ready()` or wait a bit more before making modifications on the document.",
            )

    @property
    def layers(self) -> list[JGISLayer | JGISLayerGroup]:
        """Get the document layers in layer tree order, groups as sub-lists."""
        layers = self._layer_objects()

        def build(items: list[Any]) -> list[JGISLayer | JGISLayerGroup]:
            result: list[JGISLayer | JGISLayerGroup] = []
            for item in items:
                if isinstance(item, str):
                    if item in layers:
                        result.append(layers[item])
                else:
                    result.append(
                        JGISLayerGroup(
                            build(item.get("layers", [])),
                            name=item["name"],
                            visible=item.get("visible", True),
                        ),
                    )
            return result

        return build(self.layer_tree or [])

    def _layer_objects(self) -> dict[str, JGISLayer]:
        return {
            layer_id: OBJECT_FACTORY.read_layer(layer_id, layer, self)
            for layer_id, layer in (self._layers.to_py() or {}).items()
        }

    def _source_objects(self) -> dict[str, JGISSource]:
        return {
            source_id: OBJECT_FACTORY.read_source(source_id, source, self)
            for source_id, source in (self._sources.to_py() or {}).items()
        }

    @property
    def sources(self) -> list[JGISSource]:
        """Get the document sources."""
        return list(self._source_objects().values())

    def get_layer(self, name: str) -> JGISLayer:
        """Find a layer by name.

        :param name: The layer name.
        :raises KeyError: If nothing matches.
        :raises ValueError: If several layers share that name.
        """
        return _find_by_name(list(self._layer_objects().values()), name, "layer")

    def get_source(self, name: str) -> JGISSource:
        """Find a source by name.

        :param name: The source name.
        :raises KeyError: If nothing matches.
        :raises ValueError: If several sources share that name.
        """
        return _find_by_name(self.sources, name, "source")

    @property
    def layer_tree(self) -> list[Any] | None:
        """Get the layer tree"""
        return self._layerTree.to_py()

    @property
    def map_adapter(self) -> str | None:
        """The renderer saved in the document, or ``None`` if unset.

        ``None`` means the front end's default renderer is used.
        """
        value = self._options.get("mapAdapter")
        if value in MAP_ADAPTERS:
            return cast("MapAdapterName", value)
        return None

    @map_adapter.setter
    def map_adapter(self, value: MapAdapterName | None) -> None:
        self._assert_is_ready()
        value = _validate_map_adapter(value)
        if value is None:
            if "mapAdapter" in self._options:
                del self._options["mapAdapter"]
        else:
            self._options["mapAdapter"] = value

    @property
    def story(self) -> JGISStory | None:
        """Get the story map of the document, or ``None`` when it has no story."""
        for story_id, story in (self._stories.to_py() or {}).items():
            return JGISStory._build(self, story_id, **story)
        return None

    @property
    def _is_qgis_document(self) -> bool:
        """Whether the document is backed by a QGIS (`.qgs`/`.qgz`) file."""
        return str(self._path or "").lower().endswith((".qgs", ".qgz"))

    def _ensure_qgis_supported(self, object_type) -> None:
        """Raise if ``object_type`` cannot be round-tripped through QGIS while a
        QGIS file is open. Mirrors the features disabled in the UI.
        """
        if self._is_qgis_document and object_type in QGIS_UNSUPPORTED_TYPES:
            name = getattr(object_type, "value", object_type)
            raise RuntimeError(
                f"'{name}' is not possible in QGIS files. Convert it to jGIS first.",
            )

    def _ensure_symbology_qgis_supported(self, symbology_state) -> None:
        """Raise if ``symbology_state`` relies on render-time expressions while a
        QGIS file is open. Expression-based symbology has no QGIS equivalent and
        cannot be round-tripped, mirroring the feature disabled in the UI.
        """
        if not self._is_qgis_document or symbology_state is None:
            return

        def _has_expression(value) -> bool:
            if isinstance(value, dict):
                if value.get("scheme") == "expression":
                    return True
                return any(_has_expression(v) for v in value.values())
            if isinstance(value, (list, tuple)):
                return any(_has_expression(v) for v in value)
            return False

        if _has_expression(symbology_state):
            raise RuntimeError(
                "Expression-based symbology is not possible in QGIS files. "
                "Convert it to jGIS first.",
            )

    def sidecar(
        self,
        *,
        title: str = "JupyterGIS sidecar",
        anchor: Literal[
            "split-right",
            "split-left",
            "split-top",
            "split-bottom",
            "tab-before",
            "tab-after",
            "right",
        ] = "split-right",
    ):
        """Open the document in a new sidecar panel.

        :param anchor: Where to position the new sidecar panel.
        """
        sidecar = Sidecar(title=title, anchor=anchor)
        with sidecar:
            display(self)

    def export_to_qgis(self, path: str | Path) -> dict[str, list[str]] | None:
        # Lazy import, jupytergis_qgis of qgis may not be installed
        from jupytergis_qgis.qgis_loader import export_project_to_qgis

        if isinstance(path, Path):
            path = str(path)

        virtual_file = self._to_dict()
        virtual_file["layerTree"] = reversed_tree(virtual_file["layerTree"])
        del virtual_file["metadata"]

        return export_project_to_qgis(path, virtual_file)

    def add_raster_layer(
        self,
        url: str,
        name: str | None = None,
        attribution: str = "",
        opacity: float = 1,
        url_parameters: dict[str, Any] | None = None,
        zoom_to: bool = False,
    ):
        """Add a Raster Layer to the document.

        :param name: The name that will be used for the object in the document.
        :param url: The tiles url.
        :param attribution: The attribution.
        :param opacity: The opacity, between 0 and 1.
        :param url_parameters: Extra URL parameters for tile requests.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()
        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        source = {
            "type": SourceType.RasterSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "minZoom": 0,
                "maxZoom": 24,
                "attribution": attribution,
                "htmlAttribution": attribution,
                "provider": "",
                "bounds": [],
                "urlParameters": url_parameters or {},
            },
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer = {
            "type": LayerType.RasterLayer,
            "name": name,
            "visible": True,
            "parameters": {"source": source_id, "opacity": opacity, "color": {}},
        }

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_vectortile_layer(
        self,
        url: str,
        name: str | None = None,
        attribution: str = "",
        min_zoom: int = 0,
        max_zoom: int = 24,
        opacity: float = 1,
        declutter: bool = False,
        symbology: SymbologyInput | None = None,
        zoom_to: bool = False,
    ):
        """Add a Vector Tile Layer to the document.

        :param name: The name that will be used for the object in the document.
        :param url: The tiles url.
        :param attribution: The attribution.
        :param opacity: The opacity, between 0 and 1.
        :param declutter: Skip drawing anything that would overlap something
            already drawn on this layer. Off by default because it hides data.
        :param symbology: The symbology configuration to persist with the layer.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        source = {
            "type": SourceType.VectorTileSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "minZoom": min_zoom,
                "maxZoom": max_zoom,
                "attribution": attribution,
                "htmlAttribution": attribution,
                "provider": "",
                "bounds": [],
                "urlParameters": {},
            },
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer_params: dict[str, Any] = {
            "source": source_id,
            "opacity": opacity,
            "declutter": declutter,
        }
        layer = {
            "type": LayerType.VectorTileLayer,
            "name": name,
            "visible": True,
            "parameters": layer_params,
        }

        symbology_state = to_symbology_state(symbology)
        if symbology_state is not None:
            layer_params["symbologyState"] = symbology_state

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_geojson_layer(
        self,
        path: str | Path | None = None,
        data: dict | None = None,
        name: str | None = None,
        opacity: float = 1,
        declutter: bool = False,
        symbology: SymbologyInput | None = None,
        zoom_to: bool = False,
    ):
        """Add a GeoJSON Layer to the document.

        :param name: The name that will be used for the object in the document.
        :param path: The path to the JSON file or URL to embed into the jGIS file.
        :param data: The raw GeoJSON data to embed into the jGIS file.
        :param opacity: The opacity, between 0 and 1.
        :param declutter: Skip drawing anything that would overlap something
            already drawn on this layer. Off by default because it hides data.
        :param symbology: The symbology configuration to persist with the layer.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        if isinstance(path, Path):
            path = str(path)

        if isinstance(path, Path) and data is not None:
            raise ValueError("Cannot create a GeoJSON layer without data")

        if path is not None and data is not None:
            raise ValueError("Cannot set GeoJSON layer data and path at the same time")

        parameters: dict[str, Any] = {}

        if path is not None:
            if path.startswith("http://") or path.startswith("https://"):
                response = requests.get(path)
                response.raise_for_status()
                parameters["path"] = path
            else:
                # We cannot put the path to the file in the model
                # We don't know where the kernel runs/live
                # The front-end would have no way of finding the file reliably
                with open(path) as fobj:
                    parameters["data"] = json.load(fobj)

        if data is not None:
            parameters["data"] = data

        # Extract name from path if not provided
        if name is None and path is not None:
            name = _extract_layer_name(path)

        source = {
            "type": SourceType.GeoJSONSource,
            "name": f"{name} Source",
            "parameters": parameters,
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer_params: dict[str, Any] = {
            "source": source_id,
            "opacity": opacity,
            "declutter": declutter,
        }
        layer = {
            "type": LayerType.VectorLayer,
            "name": name,
            "visible": True,
            "parameters": layer_params,
        }

        symbology_state = to_symbology_state(symbology)
        if symbology_state is not None:
            layer_params["symbologyState"] = symbology_state

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_openeo_tile_layer(
        self,
        graph,
        name: str | None = None,
        opacity: float = 1,
        zoom_to: bool = False,
        zoom_to_extent: bool = True,
    ):
        """Add an OpenEO process-graph tile layer to the document.

        This requires the OpenEO backend to have an XYZ service type supported.
        If not supported, this will throw an error.

        This method creates a new XYZ service to render the tiles.

        :param graph: An OpenEO datacube / result node (carrying its connection).
        :param name: Display name for the layer.
        :param opacity: The opacity, between 0 and 1.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        :param zoom_to_extent: When True (the default), fit the map view to the
            process graph's ``spatial_extent``. titiler-openeo serves tiles only
            within the requested extent and returns HTTP 404 ("no data for the
            given extents") for tiles outside it — which is what a zoomed-out
            initial view requests — so without this the layer renders blank on
            open. Ignored when the graph declares no spatial extent.
        """
        self._assert_is_ready()

        service_type = "XYZ"

        service_types = graph.connection.list_service_types()
        if service_types.get(service_type) is None:
            raise ValueError(
                "The OpenEO backend does not allow XYZ services. We cannot show the OpenEO graph dynamically.",
            )

        flat_graph = _ensure_save_result(graph.flat_graph())

        errors = graph.connection.validate_process_graph(flat_graph)
        if errors:
            raise ValueError(
                f"The OpenEO process graph is invalid: {'; '.join(e['message'] for e in errors)}",
            )

        service = graph.connection.create_service(flat_graph, "XYZ")
        service_url = unquote(service.describe_service()["url"])

        source = {
            "type": SourceType.OpenEOTileSource,
            "name": f"{name} Source" if name is not None else "OpenEO Tiles Source",
            "parameters": {
                "processGraph": flat_graph,
                "serverUrl": graph.connection.root_url,
                "tileServiceURL": service_url,
            },
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer = {
            "type": LayerType.OpenEOTileLayer,
            "name": name if name is not None else "OpenEO Tiles Layer",
            "visible": True,
            "parameters": {"source": source_id, "opacity": opacity},
        }

        new_layer = self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

        # Fit the view to the data extent. The frontend follows
        # ``options.useExtent`` + ``options.extent`` (in the EPSG:3857 view
        # projection), calling ``View.fit(extent)``. Without this the view stays
        # at the default world zoom, where the backend has no tiles to serve.
        if zoom_to_extent:
            extent = _openeo_spatial_extent(flat_graph)
            if extent is not None:
                self._options["extent"] = _lonlat_extent_to_view(extent)
                self._options["useExtent"] = True

        return new_layer

    def add_image_layer(
        self,
        url: str,
        coordinates: list,
        name: str | None = None,
        opacity: float = 1,
        zoom_to: bool = False,
    ):
        """Add a Image Layer to the document.

        :param name: The name that will be used for the object in the document.
        :param url: The image url.
        :param coordinates: Corners of image specified in longitude, latitude pairs.
        :param opacity: The opacity, between 0 and 1.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        if url is None or coordinates is None:
            raise ValueError("URL and Coordinates are required")
        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        source = {
            "type": SourceType.ImageSource,
            "name": f"{name} Source",
            "parameters": {"path": url, "coordinates": coordinates},
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer = {
            "type": LayerType.ImageLayer,
            "name": name,
            "visible": True,
            "parameters": {"source": source_id, "opacity": opacity},
        }

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_geotiff_layer(
        self,
        url: str,
        name: str | None = None,
        normalize: bool = True,
        wrapX: bool = False,
        projection: str | None = None,
        attribution: str = "",
        opacity: float = 1.0,
        symbology: SymbologyInput | None = None,
        zoom_to: bool = False,
    ):
        """Add a GeoTIFF layer.

        :param url: URL of the GeoTIFF
        :param name: The name that will be used for the object in the document, defaults to "GeoTIFF Layer"
        :param normalize: Select whether to normalize values between 0..1, if false than min/max have no effect, defaults to True
        :param wrapX: Render tiles beyond the tile grid extent, defaults to False
        :param projection: Source CRS when the GeoTIFF omits a standard EPSG code in its metadata
        :param opacity: The opacity, between 0 and 1, defaults to 1.0
        :param symbology: The symbology configuration to persist with the layer.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        source_params = {
            "urls": [{"url": url}],
            "normalize": normalize,
            "wrapX": wrapX,
        }
        if projection is not None:
            source_params["projection"] = projection

        source = {
            "type": SourceType.GeoTiffSource,
            "name": f"{name} Source",
            "parameters": source_params,
        }
        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer_params: dict[str, Any] = {
            "source": source_id,
            "opacity": opacity,
        }
        layer = {
            "type": LayerType.GeoTiffLayer,
            "name": name,
            "visible": True,
            "parameters": layer_params,
        }

        symbology_state = to_symbology_state(symbology)
        if symbology_state is not None:
            layer_params["symbologyState"] = symbology_state

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_geoZarr_layer(
        self,
        url: str,
        bands: list[str] | None = None,
        name: str = "Zarr Layer",
        opacity: float = 1.0,
        gamma: float = 1,
        wrap_x: bool = False,
        symbology: SymbologyInput | None = None,
        zoom_to: bool = False,
    ):
        """Add a Zarr layer

        :param url: URL of the GeoZarr.
        :param bands: Named band identifiers to load (e.g. ['b04','b03','b02']). When None or empty, all bands are loaded in stored order.
        :param name: The name that will be used for the object in the document, defaults to "GeoTIFF Layer"
        :param opacity: Layer opacity between 0 and 1.
        :param gamma: Gamma correction applied to all bands (default 1).
        :param wrap_x: Render tiles beyond the tile grid extent, defaults to False
        :param symbology: The symbology configuration to persist with the layer.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        source = {
            "type": SourceType.GeoZarrSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "bands": bands or [],
                "wrapX": wrap_x,
            },
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer_params: dict[str, Any] = {
            "source": source_id,
            "opacity": opacity,
            "gamma": gamma,
        }
        layer = {
            "type": LayerType.GeoZarrLayer,
            "name": name,
            "visible": True,
            "parameters": layer_params,
        }

        symbology_state = to_symbology_state(symbology)
        if symbology_state is not None:
            layer_params["symbologyState"] = symbology_state

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_hillshade_layer(
        self,
        url: str,
        name: str | None = None,
        urlParameters: dict | None = None,
        attribution: str = "",
        zoom_to: bool = False,
    ):
        """Add a hillshade layer

        :param url: URL of the hillshade layer
        :param name: The name that will be used for the object in the document, defaults to "Hillshade Layer"
        :param attribution: The attribution.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        if urlParameters is None:
            urlParameters = {}
        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        source = {
            "type": SourceType.RasterDemSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "attribution": attribution,
                "urlParameters": urlParameters,
            },
        }
        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer = {
            "type": LayerType.HillshadeLayer,
            "name": name,
            "visible": True,
            "parameters": {"source": source_id},
        }

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_terrain_layer(
        self,
        url: str,
        name: str | None = None,
        exaggeration: float = 1.0,
        urlParameters: dict | None = None,
        attribution: str = "",
        zoom_to: bool = False,
    ):
        """Add a 3D terrain layer

        :param url: URL of the DEM (raster-dem) tiles, e.g. Terrarium-encoded elevation tiles
        :param name: The name that will be used for the object in the document, defaults to "3D Terrain Layer"
        :param exaggeration: Vertical exaggeration of the terrain, defaults to 1.0
        :param urlParameters: Parameters to substitute in the URL template.
        :param attribution: The attribution.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        if urlParameters is None:
            urlParameters = {}
        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        source = {
            "type": SourceType.RasterDemSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "attribution": attribution,
                "urlParameters": urlParameters,
            },
        }
        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer = {
            "type": LayerType.TerrainLayer,
            "name": name,
            "visible": True,
            "parameters": {
                "source": source_id,
                "exaggeration": exaggeration,
            },
        }

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_geoparquet_layer(
        self,
        path: str,
        name: str | None = None,
        opacity: float = 1,
        declutter: bool = False,
        symbology: SymbologyInput | None = None,
        zoom_to: bool = False,
    ):
        """Add a GeoParquet Layer to the document.

        :param path: The path to the GeoParquet file to embed into the jGIS file.
        :param name: The name that will be used for the object in the document.
        :param opacity: The opacity, between 0 and 1.
        :param declutter: Skip drawing anything that would overlap something
            already drawn on this layer. Off by default because it hides data.
        :param symbology: The symbology configuration to persist with the layer.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        # Extract name from path if not provided
        if name is None:
            name = _extract_layer_name(path)

        source = {
            "type": SourceType.GeoParquetSource,
            "name": f"{name} Source",
            "parameters": {"path": path},
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer_params: dict[str, Any] = {
            "source": source_id,
            "opacity": opacity,
            "declutter": declutter,
        }
        layer = {
            "type": LayerType.VectorLayer,
            "name": name,
            "visible": True,
            "parameters": layer_params,
        }

        symbology_state = to_symbology_state(symbology)
        if symbology_state is None:
            symbology_state = {}

        layer_params["symbologyState"] = symbology_state

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def add_geopackage_vector_layer(
        self,
        path: str | Path,
        table_names: list[str] | str | None = None,
        name: str | None = None,
        type: Literal["circle", "fill", "line"] = "line",
        opacity: float = 1,
        declutter: bool = False,
        symbology: SymbologyInput | None = None,
        zoom_to: bool = False,
    ):
        """Add a GeoPackage Vector Layer to the document.

        :param path: The path to the GeoPackage file to embed into the jGIS file.
        :param table_names: A list of table names to create layers for.
        :param name: The name that will be used for the object in the document.
        :param type: The type of the vector layer to create.
        :param opacity: The opacity, between 0 and 1.
        :param declutter: Skip drawing anything that would overlap something
            already drawn on this layer. Off by default because it hides data.
        :param symbology: The symbology configuration to persist with the layers.
        :param zoom_to: When True, zoom the map to the last added layer.
        """
        self._assert_is_ready()

        if isinstance(table_names, str):
            table_names = [part.strip() for part in table_names.split(",")]

        if table_names is None:
            table_names = get_gpkg_layers(path, "features")
        elif isinstance(table_names, str):
            table_names = [table_names]
        # Extract name from path if not provided
        if name is None:
            name = _extract_layer_name(path)

        new_layers = []

        if "projection" in self._options:
            projection = self._options["projection"]
        else:
            projection = "EPSG:3857"

        symbology_state = to_symbology_state(symbology)

        for index, table_name in enumerate(table_names):
            source = {
                "type": SourceType.GeoPackageVectorSource,
                "name": f"{name} {table_name} Source",
                "parameters": {
                    "path": path,
                    "tables": table_name,
                    "projection": projection,
                },
            }

            source_id = str(uuid4()) + "/" + str(table_name)

            self._add_source(OBJECT_FACTORY.create_source(source, self), source_id)

            layer_params: dict[str, Any] = {
                "source": source_id,
                "type": type,
                "opacity": opacity,
                "declutter": declutter,
            }
            layer = {
                "type": LayerType.VectorLayer,
                "name": f"{name} {table_name} Layer",
                "visible": True,
                "parameters": layer_params,
            }

            if symbology_state is not None:
                layer_params["symbologyState"] = symbology_state

            layer_id = str(uuid4()) + "/" + str(table_name)
            new_layers.append(
                self._add_layer(
                    OBJECT_FACTORY.create_layer(layer, self),
                    layer_id,
                    zoom_to=zoom_to and index == len(table_names) - 1,
                ),
            )

        return new_layers

    def add_geopackage_raster_layer(
        self,
        path: str | Path,
        table_names: list[str] | str | None = None,
        name: str | None = None,
        attribution: str = "",
        opacity: float = 1,
        zoom_to: bool = False,
    ):
        """Add a GeoPackage Raster Layer to the document.

        :param path: The tiles path.
        :param table_names: A list of table names to create layers for.
        :param name: The name that will be used for the object in the document.
        :param attribution: The attribution.
        :param opacity: The opacity, between 0 and 1.
        :param zoom_to: When True, zoom the map to the last added layer.
        """
        self._assert_is_ready()

        if isinstance(table_names, str):
            table_names = [part.strip() for part in table_names.split(",")]

        if not table_names:
            table_names = get_gpkg_layers(path, "tiles")
        # Extract name from path if not provided
        if name is None:
            name = _extract_layer_name(path)

        new_layers = []

        for index, table_name in enumerate(table_names):
            source = {
                "type": SourceType.GeoPackageRasterSource,
                "name": f"{name} {table_name} Source",
                "parameters": {"path": path, "tables": table_name},
            }

            source_id = str(uuid4()) + "/" + str(table_name)

            self._add_source(OBJECT_FACTORY.create_source(source, self), source_id)

            layer = {
                "type": LayerType.RasterLayer,
                "name": f"{name} {table_name} Layer",
                "visible": True,
                "parameters": {
                    "source": source_id,
                    "opacity": opacity,
                    "attribution": attribution,
                },
            }

            layer_id = str(uuid4()) + "/" + str(table_name)
            new_layers.append(
                self._add_layer(
                    OBJECT_FACTORY.create_layer(layer, self),
                    layer_id,
                    zoom_to=zoom_to and index == len(table_names) - 1,
                ),
            )

        return new_layers

    async def add_data_array_layer(
        self,
        data_array: DataArray,
        *,
        name: str = "Data Array layer",
        colormap_name: str | None = None,
        colormap: ColorMapType | None = None,
        colormap_range: tuple[float, float] | None = None,
        opacity: float = 1,
        tile_dim_scale: int = 1,
        algorithm: BaseAlgorithm | None = None,
        zoom_to: bool = False,
        **params,
    ):
        """Add an Xarray DataArray as a layer on the map.

        :param data_array: An Xarray DataArray to display on the map
        :param name: The layer's name
        :param colormap_name: A ``rio-tiler``-supported colormap name.
            See the `rio-tiler docs <https://cogeotiff.github.io/rio-tiler/latest/api/rio_tiler/colormap/#rio_tiler.colormap.ColorMaps.list>`_
            for details.
        :param colormap: A custom colormap definition.
            See the `rio-tiler docs
            <https://cogeotiff.github.io/rio-tiler/latest/api/rio_tiler/types/#rio_tiler.types.ColorMapType>`_
            for details.
        :param colormap_range: The range of data values ``(min, max)`` to be colormapped
        :param opacity: The opacity, between 0 and 1
        :param tile_dim_scale: Tile dimension scale. Default ``1`` corresponds to 256*256px tiles
        :param algorithm: A TiTiler algorithm class.
            See the `TiTiler algorithm docs <https://developmentseed.org/titiler/examples/notebooks/Working_with_Algorithm>`_
            for details.
        :param zoom_to: When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        try:
            from jupyter_tiler.titiler import _get_server, add_data_array
        except ImportError as e:
            raise RuntimeError(
                "This method requires 'jupyter-tiler'."
                " To resolve, `pip install jupytergis[tiler]`.",
            ) from e

        self.tile_server = _get_server()
        url = await add_data_array(
            data_array,
            colormap_name=colormap_name,
            colormap=colormap,
            colormap_range=colormap_range,
            tile_dim_scale=tile_dim_scale,
            algorithm=algorithm,
            **params,
        )

        source_id = str(uuid4())
        source = {
            "type": SourceType.RasterSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "minZoom": 0,
                "maxZoom": 24,
                "ephemeral": True,
            },
        }
        self._add_source(OBJECT_FACTORY.create_source(source, self), id=source_id)

        layer = {
            "type": LayerType.RasterLayer,
            "name": name,
            "visible": True,
            "parameters": {"source": source_id, "opacity": opacity},
        }
        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    async def add_stac_array_layer(
        self,
        stac_url: str,
        collection_id: str,
        assets: list[str],
        array_to_image: Callable[[DataArray], ImageData] | None = None,
        name: str = "STAC Array layer",
        *,
        max_items: int = 4,
        resolution_scale: float = 2.0,
        resampling: str = "linear",
        viewport_width: int = 0,
        viewport_height: int = 0,
        viewport_resampling: str = "linear",
        opacity: float = 1,
        **kwargs: str | int,
    ):
        """Add a raster tile layer which lazily reads into a STAC catalog,
        turn the tiles into xarrays, and let the user compute the tile images.

        :param stac_url: Root STAC API URL.
        :param collection_id: STAC collection ID used in the tile URL path.
        :param assets: Optional STAC asset names passed to stackstac.
        :param array_to_image: Callable converting a stackstac ``DataArray`` to
            ``ImageData``.
        :param name: The layer's name
        :param max_items: Max number of STAC items to combine per tile. Lower is faster.
        :param resolution_scale: Multiplier applied to stackstac output resolution.
            Values greater than ``1`` reduce detail and improve performance.
        :param resampling: stackstac resampling method, e.g. ``nearest`` or ``bilinear``.
        :param viewport_width: Optional target viewport width in pixels for post-stack
            downsampling. ``0`` disables viewport resampling.
        :param viewport_height: Optional target viewport height in pixels for post-stack
            downsampling. ``0`` disables viewport resampling.
        :param viewport_resampling: Interpolation method for viewport downsampling.
            Typical values are ``linear`` or ``nearest``.
        :param opacity: The opacity, between 0 and 1
        :param kwargs: Extra query parameters appended to the tile URL.
        """
        try:
            from jupyter_tiler.titiler import _get_server, add_stac_array
        except ImportError as e:
            raise RuntimeError(
                "This method requires 'jupyter-tiler'."
                " To resolve, `pip install jupytergis[tiler]`.",
            ) from e

        self.tile_server = _get_server()
        url = await add_stac_array(
            stac_url,
            collection_id=collection_id,
            array_to_image=array_to_image,
            assets=assets,
            max_items=max_items,
            resolution_scale=resolution_scale,
            resampling=resampling,
            viewport_width=viewport_width,
            viewport_height=viewport_height,
            viewport_resampling=viewport_resampling,
            **kwargs,
        )

        source_id = str(uuid4())
        source = {
            "type": SourceType.RasterSource,
            "name": f"{name} Source",
            "parameters": {
                "url": url,
                "minZoom": 0,
                "maxZoom": 24,
            },
        }
        self._add_source(OBJECT_FACTORY.create_source(source, self), id=source_id)

        layer = {
            "type": LayerType.RasterLayer,
            "name": name,
            "visible": True,
            "parameters": {"source": source_id, "opacity": opacity},
        }
        return self._add_layer(OBJECT_FACTORY.create_layer(layer, self))

    def get_wms_available_layers(
        self,
        wms_url: str,
        version: str = "1.3.0",
        timeout: float = 30.0,
    ) -> list[dict[str, str]]:
        """Fetch a WMS GetCapabilities document and parse available top-level layers.

        Matches the behavior in the frontend WmsTileSourceUrlInput:
        - Calls: ?SERVICE=WMS&VERSION=...&REQUEST=GetCapabilities
        - Parses Capability > Layer (root Layer)
        - Returns direct child Layer elements with `Name` and `Title`.

        Returns a list of objects shaped like: { 'name': <layer name>, 'title': <layer title> }.
        """
        if not wms_url or not isinstance(wms_url, str):
            raise ValueError("wms_url must be a non-empty string")

        text = wms_url.strip()
        if not text:
            raise ValueError("wms_url must be a non-empty string")

        # Normalize to a base endpoint (remove any existing query string).
        base = text.split("?", 1)[0]
        if not base.endswith("/"):
            base += "/"

        capabilities_url = (
            f"{base}?SERVICE=WMS&VERSION={version}&REQUEST=GetCapabilities"
        )

        resp = requests.get(capabilities_url, timeout=timeout)
        resp.raise_for_status()

        xml_text = resp.text
        try:
            root = ET.fromstring(xml_text)
        except ET.ParseError as e:
            raise RuntimeError(
                f"Failed to parse WMS GetCapabilities XML from {capabilities_url}",
            ) from e

        def local_name(tag: str) -> str:
            # Handles tags like '{http://www.opengis.net/wms}Layer'
            return tag.split("}", 1)[1] if "}" in tag else tag

        service_exception = next(
            (
                el
                for el in root.iter()
                if local_name(el.tag) == "ServiceExceptionReport"
            ),
            None,
        )
        if service_exception is not None:
            msg = "".join(service_exception.itertext()).strip()
            raise RuntimeError(msg or "Failed to fetch WMS capabilities.")

        capability_el = next(
            (el for el in root.iter() if local_name(el.tag) == "Capability"),
            None,
        )
        if capability_el is None:
            return []

        root_layer_el = next(
            (child for child in capability_el if local_name(child.tag) == "Layer"),
            None,
        )
        if root_layer_el is None:
            return []

        results: list[dict[str, str]] = []
        for layer_el in list(root_layer_el):
            if local_name(layer_el.tag) != "Layer":
                continue

            name_el = next(
                (el for el in layer_el.iter() if local_name(el.tag) == "Name"),
                None,
            )
            title_el = next(
                (el for el in layer_el.iter() if local_name(el.tag) == "Title"),
                None,
            )

            name = (name_el.text or "").strip() if name_el is not None else ""
            title = (title_el.text or "").strip() if title_el is not None else ""

            if name or title:
                results.append({"name": name, "title": title})

        return results

    def add_wms_tile_layer(
        self,
        url: str,
        layer_name: str,
        name: str | None = None,
        attribution: str = "",
        opacity: float = 1,
        interpolate: bool = False,
        zoom_to: bool = False,
    ) -> JGISLayer:
        """Add a WMS tile layer to the document.

        url:
            Base WMS service URL (without SERVICE/REQUEST parameters), e.g.
            'https://ows.terrestris.de/osm/service'
        layer_name:
            WMS layer name to request (from GetCapabilities `Name`).
        name:
            Display name for the layer.
        attribution:
            Optional attribution text.
        opacity:
            Layer opacity in [0, 1].
        interpolate:
            Whether to interpolate between grid cells when overzooming.
        zoom_to:
            When True, zoom the map to the layer once it is added.
        """
        self._assert_is_ready()

        if not url or not isinstance(url, str):
            raise ValueError("url must be a non-empty string")
        if not layer_name or not isinstance(layer_name, str):
            raise ValueError("layer_name must be a non-empty string")

        # Extract name from URL if not provided
        if name is None:
            name = _extract_layer_name(url)

        # Normalize: strip any existing query string since the frontend will
        # add WMS params (LAYERS/TILED) itself.
        base_url = url.strip().split("?", 1)[0]

        source = {
            "type": SourceType.WmsTileSource,
            "name": f"{name} Source",
            "parameters": {
                "url": base_url,
                "params": {
                    "layers": layer_name,
                },
                "attribution": attribution,
                "interpolate": interpolate,
            },
        }

        source_id = self._add_source(OBJECT_FACTORY.create_source(source, self))

        layer = {
            "type": LayerType.RasterLayer,
            "name": name,
            "visible": True,
            "parameters": {
                "source": source_id,
                "opacity": opacity,
                "color": {},
            },
        }

        return self._add_layer(
            OBJECT_FACTORY.create_layer(layer, self),
            zoom_to=zoom_to,
        )

    def create_story(
        self,
        title: str = "New Story",
        story_type: StoryType = StoryType.guided,
        show_gradient: bool | None = None,
        markdown_segment_gap: bool | None = None,
        markdown_segment_opacity: float | None = None,
        story_panel_opacity: float | None = None,
        overlay_content_width: str | None = None,
    ) -> JGISStory:
        """Create the story map of the document and return it.

        A document presents a single story, so this raises when one already
        exists; change that one through :py:attr:`story` instead.

        :param title: The title shown in the story panel and in presentation mode.
        :param story_type: ``"guided"`` to step through segments, ``"Vertical Scroll"`` to scroll them.
        :param show_gradient: Whether to draw the gradient background in presentation mode.
        :param markdown_segment_gap: Whether to insert a full-stage gap between consecutive markdown segments.
        :param markdown_segment_opacity: The opacity of markdown segment backgrounds, between 0 and 1.
        :param story_panel_opacity: The opacity of story panels over the map, between 0 and 1.
        :param overlay_content_width: The CSS width of vertical scroll markdown overlays.
        """
        self._assert_is_ready()
        self._ensure_qgis_supported(LayerType.StorySegmentLayer)

        if self.story is not None:
            raise ValueError(
                "This document already has a story, change it through `doc.story`.",
            )

        story_id = str(uuid4())
        story = JGISStoryMap(
            title=title,
            storyType=story_type,
            storySegments=[],
            showGradient=show_gradient,
            markdownSegmentGap=markdown_segment_gap,
            markdownSegmentOpacity=markdown_segment_opacity,
            storyPanelOpacity=story_panel_opacity,
            overlayContentWidth=overlay_content_width,
        ).model_dump(mode="json", exclude_none=True)
        self._stories[story_id] = story
        return JGISStory._build(self, story_id, **story)

    def add_story_segment(
        self,
        center: tuple[float, float] | None = None,
        zoom: float | None = None,
        extent: list[float] | None = None,
        name: str | None = None,
        markdown: str | None = None,
        image: str | None = None,
        image_caption: str | None = None,
        content_mode: ContentMode = ContentMode.map,
        pane_alignment: PaneAlignment | None = None,
        panel_width: str | None = None,
        transition: TransitionType = TransitionType.linear,
        transition_time: float = 1,
        enable_identify: bool = False,
        layer_overrides: list[dict[str, Any]] | None = None,
        pitch: float | None = None,
        bearing: float | None = None,
    ) -> JGISLayer:
        """Append a story segment to the story map and return it.

        The story is created on the fly when the document has no story yet.

        :param center: The ``(longitude, latitude)`` the map flies to, defaulting to the current map center.
        :param zoom: The zoom level the map flies to, defaulting to the current map zoom.
        :param extent: A ``[west, south, east, north]`` EPSG:4326 bbox to use instead of ``center``.
        :param name: The name of the segment, defaulting to its position in the story.
        :param markdown: The markdown content shown while the segment is active.
        :param image: A link to an image shown with the content.
        :param image_caption: The caption of ``image``.
        :param content_mode: ``"map"`` to show the content over the map, ``"markdown"`` to show it alone. Defaults to ``"map"``.
        :param pane_alignment: The horizontal alignment of the content pane.
        :param panel_width: The CSS width of the content pane.
        :param transition: The animation used to reach this segment.
        :param transition_time: The duration of the transition, in seconds.
        :param enable_identify: Whether to show the identify control while the segment is active.
        :param layer_overrides: Visibility, opacity and symbology overrides applied to other layers while the segment is active, each with the layer it applies to as ``targetLayer``.
        :param pitch: The camera tilt in degrees. The current tilt is kept when not set.
        :param bearing: The compass direction at the top of the map, in degrees. The current rotation is kept when not set.
        """
        self._assert_is_ready()
        self._ensure_qgis_supported(LayerType.StorySegmentLayer)

        if center is None and extent is None:
            longitude = self._options.get("longitude")
            latitude = self._options.get("latitude")
            if longitude is None or latitude is None:
                raise ValueError("A story segment needs either an extent or a center")
            center = cast("tuple[float, float]", (longitude, latitude))

        longitude, latitude = _story_segment_center(extent, center)

        content: dict[str, Any] = {"contentMode": content_mode}
        if markdown is not None:
            content["markdown"] = markdown
        if image is not None:
            content["image"] = image
        if image_caption is not None:
            content["imageCaption"] = image_caption
        if pane_alignment is not None:
            content["paneAlignment"] = pane_alignment
        if panel_width is not None:
            content["panelWidth"] = panel_width

        story = self.story or self.create_story()
        segments = story.storySegments or []

        layer = {
            "type": LayerType.StorySegmentLayer,
            "name": name or _story_segment_name(len(segments)),
            "visible": True,
            "parameters": {
                "latitude": latitude,
                "longitude": longitude,
                "zoom": zoom if zoom is not None else self._options.get("zoom", 0),
                "pitch": pitch,
                "bearing": bearing,
                "enableIdentify": enable_identify,
                "transition": {"type": transition, "time": transition_time},
                "content": content,
                "layerOverride": [
                    {**override, "targetLayer": _layer_id(override["targetLayer"])}
                    for override in layer_overrides or []
                ],
            },
        }

        segment = self._add_layer(OBJECT_FACTORY.create_layer(layer, self))
        story.storySegments = [*segments, _layer_id(segment)]

        return segment

    def remove_layer(self, layer_id: str | JGISLayer):
        """Remove a layer from the GIS document.

        :param layer_id: The layer to remove, or its ID.
        :raises KeyError: If the layer does not exist.
        """
        layer_id = _layer_id(layer_id)
        layer = self._layers.get(layer_id)

        if layer is None:
            raise KeyError(f"No layer found with ID: {layer_id}")

        del self._layers[layer_id]

        if layer["type"] == LayerType.StorySegmentLayer.value:
            self._remove_story_segment(layer_id)
            return

        self._remove_source_if_orphaned(layer["parameters"]["source"])

    def _remove_story_segment(self, segment_id: str):
        story = self.story

        if story is None:
            return

        segments = story.storySegments or []

        if segment_id in segments:
            story.storySegments = [other for other in segments if other != segment_id]

    def _remove_source_if_orphaned(self, source_id: str):
        source = self._sources.get(source_id)

        if source is None:
            raise KeyError(f"No source found with ID: {source_id}")

        source_is_orphan = not any(
            layer["parameters"].get("source") == source_id
            for layer in self._layers.values()
        )

        if source_is_orphan:
            del self._sources[source_id]

    def _add_source(self, new_object, id: str | None = None) -> str:
        self._ensure_qgis_supported(new_object.type)
        _id = str(uuid4()) if id is None else id
        obj_dict = json.loads(new_object.json())
        obj_dict["parameters"] = _as_stored(new_object._parameters)
        self._sources[_id] = obj_dict
        return _id

    def _add_layer(
        self,
        new_object,
        id: str | None = None,
        zoom_to: bool = False,
    ) -> JGISLayer:
        self._ensure_qgis_supported(new_object.type)
        _id = str(uuid4()) if id is None else id
        obj_dict = json.loads(new_object.json())
        obj_dict["parameters"] = _as_stored(new_object._parameters)
        self._ensure_symbology_qgis_supported(
            obj_dict.get("parameters", {}).get("symbologyState"),
        )
        self._layers[_id] = obj_dict
        self._layerTree.append(_id)
        if zoom_to:
            self.zoom_to_layer(_id)
        return OBJECT_FACTORY.read_layer(_id, obj_dict, self)

    def zoom_to_layer(self, layer_id: str | JGISLayer) -> None:
        """Zoom the map to the extent of ``layer_id``.

        This sends a one-off custom message over the widget comm channel; it is
        an ephemeral action and is never persisted to the ``.jGIS`` file. The
        frontend listens for ``zoom-to`` messages on the comm and re-centers the
        map accordingly.

        :param layer_id: The layer to zoom to, or its ID.
        """
        self._comm.send(data={"type": "zoom-to", "layerId": _layer_id(layer_id)})

    @classmethod
    def _make_comm(cls, *, path: str | None) -> dict:
        format = None
        contentType = None

        if path is not None:
            file_name = Path(path).name
            try:
                ext = file_name.split(".")[1].lower()
            except Exception as e:
                raise ValueError("Can not detect file extension!") from e

            if ext == "jgis":
                format = "text"
                contentType = "jgis"
            elif ext == "qgz":
                format = "base64"
                contentType = "QGZ"
            elif ext == "qgs":
                format = "base64"
                contentType = "QGS"
            else:
                raise ValueError("File extension is not supported!")

        return dict(
            path=path,
            format=format,
            contentType=contentType,
            create_ydoc=path is None,
        )

    def _to_dict(self) -> dict:
        """Get the document structure as a Python dictionary."""
        return {
            "layers": self._layers.to_py(),
            "sources": self._sources.to_py(),
            "layerTree": self._layerTree.to_py(),
            "options": self._options.to_py(),
            "annotations": self._annotations.to_py(),
            "presets": self._presets.to_py(),
            "metadata": self._metadata.to_py(),
        }

    def apply_symbology(
        self,
        layer_id: str | JGISLayer,
        symbology: SymbologyInput | None,
    ):
        layer_id = _layer_id(layer_id)
        layer = self._layers.get(layer_id)

        if layer is None:
            raise ValueError(f"No layer found with ID: {layer_id}")

        symbology_state = to_symbology_state(symbology)
        if symbology_state is None:
            raise ValueError("Symbology cannot be None")

        self._ensure_symbology_qgis_supported(symbology_state)

        params = layer.setdefault("parameters", {})
        params["symbologyState"] = symbology_state

        # Drop legacy color expression cache — symbologyState is the source of
        # truth now, and the frontend ignores ``params.color``.
        params.pop("color", None)

        self._layers[layer_id] = layer


def _as_stored(value: Any) -> Any:
    """Turn a value into what the document stores for it."""
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json")
    if isinstance(value, Enum):
        return value.value
    return value


class JGISObject(BaseModel):
    """Base class for the layer and source objects read off a document."""

    class Config:
        arbitrary_types_allowed = True
        extra = "allow"

    name: str
    type: Any

    _type_enum: ClassVar[type[Enum] | None] = None

    _parent: Any = PrivateAttr(default=None)
    _id: str | None = PrivateAttr(default=None)
    _parameters: Any = PrivateAttr(default_factory=dict)

    @classmethod
    def _build(
        cls,
        parent: Any = None,
        id: str | None = None,
        parameters: Any = None,
        **data: Any,
    ) -> Self:
        obj = cls(**data)
        obj._parent = parent
        obj._id = id
        obj._parameters = {} if parameters is None else parameters
        return obj

    @field_validator("type", mode="plain", check_fields=False)
    @classmethod
    def _keep_type_as_stored(cls, object_type: Any) -> Any:
        """Keep a type this version has no enum member for.

        A document written against a newer schema still has to read back, so an
        unknown type stays the raw string rather than failing validation.
        """
        if cls._type_enum is None:
            return object_type
        try:
            return cls._type_enum(object_type)
        except ValueError:
            return object_type

    @property
    def document(self) -> GISDocument | None:
        """The document this object was read from."""
        return self._parent

    def _get_parameter(self, name: str, default: Any = None) -> Any:
        """Read a parameter, whether the parameters are typed or a raw dict."""
        parameters = self._parameters
        if isinstance(parameters, dict):
            return parameters.get(name, default)
        return getattr(parameters, name, default)

    def _set_parameter(self, name: str, value: Any) -> None:
        """Change one parameter and write it to the document."""
        parameters = self._parameters
        if isinstance(parameters, dict):
            self._parameters = {**parameters, name: value}
        else:
            self._parameters = type(parameters)(
                **{**parameters.model_dump(), name: value},
            )

        store = self._store()
        if store is not None and self._id is not None:
            stored = store[self._id].get("parameters") or {}
            self._write("parameters", {**stored, name: _as_stored(value)})

    def _store(self) -> Map | None:
        return None

    def _parameter_names(self) -> set[str]:
        parameters = self._parameters
        if isinstance(parameters, dict):
            return set(parameters)
        if isinstance(parameters, BaseModel):
            return set(type(parameters).model_fields)
        return set()

    def __getattr__(self, name: str) -> Any:
        """Fall back to the parameters, so ``layer.opacity`` reads a parameter."""
        try:
            return super().__getattr__(name)  # type: ignore[misc]
        except AttributeError:
            if not name.startswith("_") and name in self._parameter_names():
                return self._get_parameter(name)
            raise

    def __setattr__(self, name: str, value: Any) -> None:
        """Write public field and parameter changes through to the document."""
        if isinstance(getattr(type(self), name, None), property):
            object.__setattr__(self, name, value)
            return

        if (
            not name.startswith("_")
            and name not in type(self).model_fields
            and name not in (self.__pydantic_extra__ or {})
        ):
            if name not in self._parameter_names():
                raise AttributeError(
                    f"{type(self).__name__} has no attribute or parameter {name!r}",
                )

            self._set_parameter(name, value)
            return

        super().__setattr__(name, value)

        if not name.startswith("_"):
            self._write(name, value)

    def __dir__(self) -> list[str]:
        """List the parameters too, so they tab-complete."""
        return sorted({*super().__dir__(), *self._parameter_names()})

    def _write(self, name: str, value: Any) -> None:
        store = self._store()
        if store is not None and self._id is not None:
            store[self._id] = {**store[self._id], name: _as_stored(value)}

    def __repr__(self) -> str:
        """Identify the object without printing all of its parameters."""
        type_name = getattr(self.type, "value", self.type)
        return (
            f"{type(self).__name__}(name={self.name!r}, "
            f"type={type_name!r}, id={self._id!r})"
        )


class JGISLayer(JGISObject):
    type: LayerType | str
    visible: bool
    _parameters: (
        IRasterLayer
        | IVectorLayer
        | IVectorTileLayer
        | IHillshadeLayer
        | IImageLayer
        | IGeoTiffLayer
        | IGeoZarrLayer
        | IStorySegmentLayer
        | IOpenEOTileLayer
        | ITerrainLayer
        | IPolygonLayer
        | IGeoJsonLayer
        | dict[str, Any]
    ) = PrivateAttr(default_factory=dict)

    _type_enum = LayerType

    def _store(self) -> Map | None:
        return None if self._parent is None else self._parent._layers

    @property
    def symbology(self) -> Any:
        """The layer symbology state."""
        return self._get_parameter("symbologyState")

    @symbology.setter
    def symbology(self, symbology: SymbologyInput) -> None:
        if self._parent is None or self._id is None:
            raise ValueError("Only a layer in a document can have its symbology set")

        self._parent.apply_symbology(self, symbology)

        self._parameters = self._parent._layer_objects()[self._id]._parameters

    @property
    def source(self) -> JGISSource | None:
        """The source this layer draws from, or ``None`` if it has none."""
        source_id = self._get_parameter("source")

        if source_id is None or self._parent is None:
            return None

        return self._parent._source_objects().get(source_id)


class JGISSource(JGISObject):
    type: SourceType | str
    _parameters: (
        IRasterSource
        | IVectorTileSource
        | IMarkerSource
        | IGeoJSONSource
        | IImageSource
        | IGeoTiffSource
        | IGeoZarrSource
        | IRasterDemSource
        | IGeoParquetSource
        | IGeoPackageVectorSource
        | IGeoPackageRasterSource
        | IWmsTileSource
        | IOpenEOTileSource
        | IPolygonSource
        | dict[str, Any]
    ) = PrivateAttr(default_factory=dict)

    _type_enum = SourceType

    def _store(self) -> Map | None:
        return None if self._parent is None else self._parent._sources

    @property
    def layers(self) -> list[JGISLayer]:
        """The layers drawing from this source."""
        if self._parent is None or self._id is None:
            return []

        return [
            layer
            for layer in self._parent._layer_objects().values()
            if layer._get_parameter("source") == self._id
        ]


class JGISLayerGroup(list):
    """A layer group: the list of its layers and sub-groups, plus its name."""

    def __init__(self, layers: list[Any], name: str, visible: bool = True) -> None:
        super().__init__(layers)
        self.name = name
        self.visible = visible

    def __repr__(self) -> str:
        """Show the group name alongside its layers."""
        return f"JGISLayerGroup(name={self.name!r}, {list.__repr__(self)})"


class JGISStory(JGISStoryMap):
    """The story map of a document."""

    model_config = ConfigDict(validate_assignment=True)

    _parent: Any = PrivateAttr(default=None)
    _id: str | None = PrivateAttr(default=None)

    @classmethod
    def _build(cls, parent: GISDocument, id: str, **data: Any) -> Self:
        story = cls(**data)
        story._parent = parent
        story._id = id
        return story

    @property
    def segments(self) -> list[JGISLayer]:
        """The story segments, in presentation order."""
        layers = self._parent._layer_objects()
        return [
            layers[segment_id]
            for segment_id in self.storySegments or []
            if segment_id in layers
        ]

    def __setattr__(self, name: str, value: Any) -> None:
        """Write field changes through to the document."""
        if name.startswith("_"):
            super().__setattr__(name, value)
            return

        if name not in type(self).model_fields:
            raise AttributeError(f"JGISStory has no attribute {name!r}")

        super().__setattr__(name, value)
        stories = self._parent._stories
        stories[self._id] = {
            **stories[self._id],
            name: _as_stored(getattr(self, name)),
        }


class SingletonMeta(type):
    _instances: dict[type, object] = {}

    def __call__(cls, *args, **kwargs):
        if cls not in cls._instances:
            instance = super().__call__(*args, **kwargs)
            cls._instances[cls] = instance
        return cls._instances[cls]


class ObjectFactoryManager(metaclass=SingletonMeta):
    def __init__(self) -> None:
        self._factories: dict[LayerType | SourceType, type[BaseModel]] = {}

    def register_factory(
        self,
        shape_type: LayerType | SourceType,
        cls: type[BaseModel],
    ) -> None:
        if shape_type not in self._factories:
            self._factories[shape_type] = cls

    def _read_parameters(
        self,
        object_type: Any,
        enum_cls: type[LayerType | SourceType],
        parameters: dict,
    ) -> Any:
        """Validate stored parameters, falling back to the raw dict.

        Types the factory has no model for, and parameters this version has no
        field for, still have to read back rather than disappear.
        """
        # Stored documents hold the type as a string, while the factory is keyed
        # by the enum, and these enums do not compare equal to their values.
        if not isinstance(object_type, enum_cls):
            try:
                object_type = enum_cls(object_type)
            except ValueError:
                return parameters

        Model = self._factories.get(object_type)

        if Model is None:
            return parameters

        try:
            return Model(**parameters)
        except ValidationError:
            return parameters

    def read_layer(
        self,
        id: str,
        data: dict,
        parent: GISDocument | None = None,
    ) -> JGISLayer:
        rest = dict(data)
        object_type = rest.pop("type", None)
        parameters = rest.pop("parameters", None) or {}

        return JGISLayer._build(
            parent=parent,
            id=id,
            name=rest.pop("name", ""),
            type=object_type,
            visible=rest.pop("visible", True),
            parameters=self._read_parameters(object_type, LayerType, parameters),
            **rest,
        )

    def read_source(
        self,
        id: str,
        data: dict,
        parent: GISDocument | None = None,
    ) -> JGISSource:
        rest = dict(data)
        object_type = rest.pop("type", None)
        parameters = rest.pop("parameters", None) or {}

        return JGISSource._build(
            parent=parent,
            id=id,
            name=rest.pop("name", ""),
            type=object_type,
            parameters=self._read_parameters(object_type, SourceType, parameters),
            **rest,
        )

    def create_layer(
        self,
        data: dict,
        parent: GISDocument | None = None,
    ) -> JGISLayer | None:
        object_type = data.get("type")
        name = cast("str", data.get("name"))
        visible = cast("str | Literal[True]", data.get("visible", True))
        filters = data.get("filters")
        if object_type and object_type in self._factories:
            Model = self._factories[object_type]
            params = data["parameters"]
            # Only pass params that are present so Pydantic uses schema defaults for the rest
            args = {k: params[k] for k in Model.model_fields if k in params}
            obj_params = Model(**args)
            return JGISLayer._build(
                parent=parent,
                name=name,
                visible=visible,
                type=object_type,
                parameters=obj_params,
                filters=filters,
            )

        return None

    def create_source(
        self,
        data: dict,
        parent: GISDocument | None = None,
    ) -> JGISSource | None:
        object_type = data.get("type")
        name = cast("str", data.get("name"))
        if object_type and object_type in self._factories:
            Model = self._factories[object_type]
            params = data["parameters"]
            # Only pass params that are present so Pydantic uses schema defaults for the rest
            args = {k: params[k] for k in Model.model_fields if k in params}
            obj_params = Model(**args)
            return JGISSource._build(
                parent=parent,
                name=name,
                type=object_type,
                parameters=obj_params,
            )

        return None


OBJECT_FACTORY = ObjectFactoryManager()

OBJECT_FACTORY.register_factory(LayerType.RasterLayer, IRasterLayer)
OBJECT_FACTORY.register_factory(LayerType.VectorLayer, IVectorLayer)
OBJECT_FACTORY.register_factory(LayerType.VectorTileLayer, IVectorTileLayer)
OBJECT_FACTORY.register_factory(LayerType.HillshadeLayer, IHillshadeLayer)
OBJECT_FACTORY.register_factory(LayerType.GeoTiffLayer, IGeoTiffLayer)
OBJECT_FACTORY.register_factory(LayerType.GeoZarrLayer, IGeoZarrLayer)
OBJECT_FACTORY.register_factory(LayerType.ImageLayer, IImageLayer)
OBJECT_FACTORY.register_factory(LayerType.StorySegmentLayer, IStorySegmentLayer)
OBJECT_FACTORY.register_factory(LayerType.OpenEOTileLayer, IOpenEOTileLayer)
OBJECT_FACTORY.register_factory(LayerType.TerrainLayer, ITerrainLayer)
OBJECT_FACTORY.register_factory(LayerType.PolygonLayer, IPolygonLayer)
OBJECT_FACTORY.register_factory(LayerType.GeoJsonLayer, IGeoJsonLayer)

OBJECT_FACTORY.register_factory(SourceType.VectorTileSource, IVectorTileSource)
OBJECT_FACTORY.register_factory(SourceType.MarkerSource, IMarkerSource)
OBJECT_FACTORY.register_factory(SourceType.RasterSource, IRasterSource)
OBJECT_FACTORY.register_factory(SourceType.GeoJSONSource, IGeoJSONSource)
OBJECT_FACTORY.register_factory(SourceType.ImageSource, IImageSource)
OBJECT_FACTORY.register_factory(SourceType.GeoTiffSource, IGeoTiffSource)
OBJECT_FACTORY.register_factory(SourceType.GeoZarrSource, IGeoZarrSource)
OBJECT_FACTORY.register_factory(SourceType.RasterDemSource, IRasterDemSource)
OBJECT_FACTORY.register_factory(SourceType.GeoParquetSource, IGeoParquetSource)
OBJECT_FACTORY.register_factory(
    SourceType.GeoPackageVectorSource,
    IGeoPackageVectorSource,
)
OBJECT_FACTORY.register_factory(
    SourceType.GeoPackageRasterSource,
    IGeoPackageRasterSource,
)
OBJECT_FACTORY.register_factory(SourceType.WmsTileSource, IWmsTileSource)
OBJECT_FACTORY.register_factory(SourceType.OpenEOTileSource, IOpenEOTileSource)
OBJECT_FACTORY.register_factory(SourceType.PolygonSource, IPolygonSource)
