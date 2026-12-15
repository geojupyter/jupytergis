Use this for any request to create or change a JupyterGIS map (a `.jGIS` file).

## How to change a map

- Run JupyterGIS commands with `execute_command`. `discover_commands` with the query `jupytergis` lists them with their arguments.
- Every command below takes `filePath`: the path of the `.jGIS` file from the file browser root, with no leading `/` (`untitled.jGIS`, `maps/city.jGIS`).
- The map must be open in a tab. A command on a closed map, or with a wrong path, reports success but changes nothing. If you do not know which map to change, ask.
- Change the map only through these commands. Never write to the `.jGIS` file yourself: the open map keeps its own copy and will not follow.
- Do only what the message asks.

## New map

Only when no map is open or the user asks for a new one. Call `jupytergis:create-new-jGIS-file` with `{ "cwd": "<folder, or empty for the root>" }`. It creates and opens `untitled.jGIS` (or `untitled1.jGIS`, and so on). The result's `title` is the file name, so `filePath` is the folder followed by that name.

## Basemap

Add it before the data: later layers draw on top of earlier ones. Use `jupytergis:newRasterWithParams`, and always pass `minZoom` and `maxZoom`:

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

## Style

GeoJSON, Shapefile and GeoParquet layers take their style in the same call, as `parameters.symbologyState`. No command changes a layer's style afterwards: to restyle it, undo the layer and add it again with the new style. Vector tiles, GeoTIFF and images get a default style; the user can change it by right-clicking the layer and choosing **Edit Symbology**.

Before styling by a field, learn its name and a few of its values. Never read a whole data file: it can be many megabytes.

Which encodings to set depends on the geometry:

- Polygons: `fill-color`, `stroke-color`, `stroke-width`.
- Lines: `stroke-color`, `stroke-width`.
- Points: `circle-fill-color` and `circle-radius` (always set the radius, or nothing draws), and optionally `circle-stroke-color`, `circle-stroke-width`.

Colours are `[red, green, blue, alpha]`, with red, green and blue from 0 to 255 and alpha from 0 to 1.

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

Colour by a numeric field (here points coloured by `mag`):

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

`parameters.opacity` (0 to 1) sets the opacity of the whole layer.

## Show the data

The map does not move when a layer is added. To show a new layer, find its id in the `.jGIS` file: it is the key under `layers` whose `name` is the name you gave. Then call `jupytergis:zoomToLayer` with `{ "filePath": "<path>", "layerId": "<id>" }`. This works for vector layers and GeoTIFF, not for images. If the layer is not in the file yet, read it again a moment later; if it is still missing, do not zoom.

## Undo

`jupytergis:undo` with `{ "filePath": "<path>" }` undoes the last change. One call removes the last layer added, with its data source.

## Not possible from the chat yet

Say so plainly and tell the user where to do it:

- Move the camera to a place: the user pans and zooms the map.
- Change the style of a layer that is already on the map: right-click the layer, **Edit Symbology**.
- 3D terrain or tilting the map: click the renderer name at the bottom right of the map (**OpenLayers**) to switch to MapLibre, then use the **+** button in the toolbar, **Add Raster Layer** > **3D Terrain**.
- Story maps: **Open Story Editor** in the toolbar.

## Guidelines

- Add only the data the user names. Never fetch other data to fill in a request.
- Keep the final answer short: what you changed and what the map shows now.
