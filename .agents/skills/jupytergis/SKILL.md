---
name: jupytergis
description: "Create and change JupyterGIS maps (.jGIS files): add a basemap, add data from GeoJSON, Shapefile, GeoParquet, GeoTIFF, vector tiles or images, colour it by a field, zoom to it, add story stops, and undo a change."
---

Use this for any request to create or change a JupyterGIS map (a `.jGIS` file).

## How to change a map

- Run JupyterGIS commands with `execute_command`. `discover_commands` with the query `jupytergis` lists them with their arguments.
- Every command below takes `filePath`: the path of the `.jGIS` file from the file browser root, with no leading `/` (`untitled.jGIS`, `maps/city.jGIS`). If you do not know which map to change, ask.
- The map must be open in a tab. A command on a closed map, or with a wrong path, reports success but changes nothing.
- Read the map with `jupyterlab-ai-commands:get-file-info` and `{ "filePath": "<path>" }`. Its `content` is the live map as JSON: `layers` (each layer's id is its key), `layerTree` (layer ids from bottom to top) and `options` (the current view). If `widgetType` is not `JupyterGISDocumentWidget`, the map is not open: open it with `docmanager:open` and `{ "path": "<path>" }` first.
- After a change, read the map again to check that it worked.
- Change the map only through JupyterGIS commands. Never write to the `.jGIS` file yourself: the open map keeps its own copy and will not follow.
- Do only what the message asks.

## New map

Only when no map is open or the user asks for a new one. Call `jupytergis:create-new-jGIS-file` with `{ "cwd": "<folder, or empty for the root>" }`. It creates and opens `untitled.jGIS` (or `untitled1.jGIS`, and so on). The result's `title` is the file name, so `filePath` is the folder followed by that name.

A new map is empty: add a basemap right away, unless the user asked for none.

## Basemap

Use `jupytergis:newRasterWithParams`, and always pass `minZoom` and `maxZoom`:

```json
{
  "filePath": "<path>",
  "name": "OpenStreetMap",
  "parameters": {
    "source": {
      "url": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      "minZoom": 0,
      "maxZoom": 19,
      "attribution": "© OpenStreetMap contributors"
    }
  }
}
```

Other basemaps that need no API key:

- Satellite: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`, attribution `Esri, Maxar, Earthstar Geographics`.
- Dark grey, which makes bright data colours stand out: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, attribution `Esri`.

Do not use CARTO basemaps: they need an API key.

A new layer always goes on top, and no command moves layers. A basemap added after the data hides it: ask the user to drag the basemap to the bottom of the **Layers** panel.

## Data

`path` is a URL, or a path relative to the `.jGIS` file (`../data/roads.zip` for a map in `maps/`). Give each layer a short name that says what it shows.

| Data                                                                 | Command                              | `source`                                                                |
| -------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------- |
| GeoJSON                                                              | `jupytergis:newGeoJSONWithParams`    | `{ "path": "<path>" }`                                                  |
| Shapefile (a `.zip`)                                                 | `jupytergis:newShapefileWithParams`  | `{ "path": "<path>" }`                                                  |
| GeoParquet                                                           | `jupytergis:newGeoParquetWithParams` | `{ "path": "<path>" }`                                                  |
| GeoTIFF or Cloud Optimized GeoTIFF                                   | `jupytergis:newGeoTiffWithParams`    | `{ "urls": [{ "url": "<URL>" }] }`                                      |
| Vector tiles (`.pmtiles`, or `{z}/{x}/{y}` serving `.pbf` or `.mvt`) | `jupytergis:newVectorTileWithParams` | `{ "url": "<URL>", "minZoom": 0, "maxZoom": 14 }`                       |
| A picture placed on the map                                          | `jupytergis:newImageWithParams`      | `{ "path": "<path>", "coordinates": [[w, n], [e, n], [e, s], [w, s]] }` |

The image `coordinates` are its four corners as `[longitude, latitude]`: top left, top right, bottom right, bottom left.

```json
{
  "filePath": "<path>",
  "name": "Earthquakes",
  "parameters": { "source": { "path": "data/earthquakes.geojson" } }
}
```

### Learn the fields

Before styling by a field, learn its name and its values. Never read a whole data file into the chat: it can be many megabytes.

- URL: `browser_fetch` with `maxContentChars` around 3000 shows the first features.
- Local file: start a kernel with `jupyterlab-ai-commands:start-kernel` and `{ "language": "python" }`, then run a few lines of Python with `jupyterlab-ai-commands:execute-in-kernel`, using the `kernelId` it returned. Print the first feature's properties, and the minimum, median and maximum of a number field, or the distinct values of a text field. Paths in the kernel start from the file browser root, not from the map.
- Do not use the `jupytergis` Python package (`GISDocument`) in that kernel: it waits forever.

## Style

GeoJSON, Shapefile and GeoParquet layers take their style in the same call, as `parameters.symbologyState`. No command changes a layer's style afterwards: to restyle the last layer you added, undo it and add it again with the new style. Vector tiles, GeoTIFF and images get a default style.

Which encodings to set depends on the geometry:

- Polygons: `fill-color`, `stroke-color`, `stroke-width`.
- Lines: `stroke-color`, `stroke-width`.
- Points: `circle-fill-color` and `circle-radius` (always set the radius, or nothing draws), and optionally `circle-stroke-color`, `circle-stroke-width`.

Colours are `[red, green, blue, alpha]`, with red, green and blue from 0 to 255 and alpha from 0 to 1. `parameters.opacity` sets the opacity of the whole layer, from 0 to 1 in steps of 0.1.

One colour for every feature (here polygons, with a faint fill so the ground shows through):

```json
"symbologyState": {
  "layers": [{
    "id": "style",
    "rules": [{
      "id": "rule",
      "mappings": [
        { "encodings": ["fill-color"], "scale": { "scheme": "constant_rgba", "params": { "value": [44, 123, 182, 0.25] } } },
        { "encodings": ["stroke-color"], "scale": { "scheme": "constant_rgba", "params": { "value": [44, 123, 182, 1] } } },
        { "encodings": ["stroke-width"], "scale": { "scheme": "constant_num", "params": { "value": 2 } } }
      ]
    }]
  }]
}
```

Colour by a number field (here points coloured by `mag`):

```json
"symbologyState": {
  "layers": [{
    "id": "style",
    "rules": [{
      "id": "rule",
      "fields": ["mag"],
      "mappings": [
        { "encodings": ["circle-fill-color"], "scale": { "scheme": "colorMap", "params": { "name": "viridis", "nShades": 9, "mode": "equal interval", "reverse": false, "fallback": [0, 0, 0, 0] } } },
        { "encodings": ["circle-radius"], "scale": { "scheme": "constant_num", "params": { "value": 4 } } }
      ]
    }]
  }]
}
```

- `mode` is one of `equal interval`, `quantile`, `jenks`, `pretty`, `logarithmic`. Use `quantile` when a few values are much larger than the rest.
- Colour maps: `viridis`, `magma`, `plasma` and `inferno` go from dark (low) to bright (high). `YiOrRd` goes from dark red (low) to pale yellow (high): set `"reverse": true` to make high values dark red. `RdBu` suits values around a middle point.

Colour by category (here regions by their `nom`). List each value to colour in `colorStops`; every other value gets the `fallback` colour:

```json
"symbologyState": {
  "layers": [{
    "id": "style",
    "rules": [{
      "id": "rule",
      "fields": ["nom"],
      "mappings": [
        { "encodings": ["fill-color"], "scale": { "scheme": "categorical", "params": {
          "colorRamp": "schemeSet2",
          "fallback": [200, 200, 200, 1],
          "colorStops": [
            { "stop": "Bretagne", "color": [102, 194, 165, 1] },
            { "stop": "Normandie", "color": [252, 141, 98, 1] }
          ]
        } } },
        { "encodings": ["stroke-color"], "scale": { "scheme": "constant_rgba", "params": { "value": [255, 255, 255, 1] } } }
      ]
    }]
  }]
}
```

## Show the data

The map does not move when a layer is added. To show a layer, call `jupytergis:zoomToLayer` with `{ "filePath": "<path>", "layerId": "<id>" }`, taking the id from the live map. This works for vector layers and GeoTIFF, not for images. It is the only way to move the map.

## Story

A story is a list of stops the reader steps through; each stop keeps the view of the moment it was added. To add a stop, show its layer with `jupytergis:zoomToLayer`, then call `jupytergis:addStorySegment` with no arguments. The first call creates the story. It works on the map in the active tab, so make sure that is the map you mean.

Stops get default titles and no text. Tell the user to write them in **Open Story Editor** in the toolbar.

## Undo

`jupytergis:undo` with `{ "filePath": "<path>" }` undoes the last change. One call removes the last layer added, with its data source.

## Ask the user

No command does these yet. Say so plainly and tell the user where to do it:

- Move the map to a place that is not a layer: the user pans and zooms.
- Restyle a layer that is not the last one added: right-click the layer, **Edit Symbology**.
- 3D terrain or tilting the map: click the renderer name at the bottom right of the map (**OpenLayers**) to switch to MapLibre, then use the **+** button in the toolbar, **Add Raster Layer** > **3D Terrain**.

## Guidelines

- Add only the data the user names. Never fetch other data to fill in a request.
- Keep the final answer short: what you changed and what the map shows now.
