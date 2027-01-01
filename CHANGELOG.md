# Changelog

<!-- <START NEW CHANGELOG ENTRY> -->

## 0.19.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.19.0...77d7bd9ddd11d5fbee64780ef04ec984a75e17ef))

### Enhancements made

- Add support to Draw Circle Geometry [#2111](https://github.com/geojupyter/jupytergis/pull/2111) ([@nakul-py](https://github.com/nakul-py), [@gjmooney](https://github.com/gjmooney))
- Show coords for Point geometry [#2103](https://github.com/geojupyter/jupytergis/pull/2103) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Support Measurement of distance between coordinates. [#2101](https://github.com/geojupyter/jupytergis/pull/2101) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Support zoom range conditions in MapLibre [#2100](https://github.com/geojupyter/jupytergis/pull/2100) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add GeoPackage support to MapLibre [#2099](https://github.com/geojupyter/jupytergis/pull/2099) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Support custom feature attributes and feature layers in Map Libre [#2090](https://github.com/geojupyter/jupytergis/pull/2090) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Show context menu also in Maplibre [#2091](https://github.com/geojupyter/jupytergis/pull/2091) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Apply layer filters in the grammar vector renderers [#2030](https://github.com/geojupyter/jupytergis/pull/2030) ([@costajohnt](https://github.com/costajohnt), [@arjxn-py](https://github.com/arjxn-py))
- Ask before using a saved openEO login. You will need to sign in again.

### Maintenance and upkeep improvements

- Only forward the headers the proxy needs [#2122](https://github.com/geojupyter/jupytergis/pull/2122) ([@arjxn-py](https://github.com/arjxn-py), [@trungleduc](https://github.com/trungleduc))
- Move the skill to .agents/skills [#2102](https://github.com/geojupyter/jupytergis/pull/2102) ([@arjxn-py](https://github.com/arjxn-py))
- Fix the context menu test for JupyterLab 4.7 [#2089](https://github.com/geojupyter/jupytergis/pull/2089) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-12-16&to=2026-12-28&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-12-16..2026-12-28&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-12-16..2026-12-28&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-12-16..2026-12-28&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-12-16..2026-12-28&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-12-16..2026-12-28&type=Issues)) | @trungleduc ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atrungleduc+updated%3A2026-12-16..2026-12-28&type=Issues))

<!-- <END NEW CHANGELOG ENTRY> -->

## 0.19.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.9...5c36dd0432f5686caa1c59485ea01911414e9bbb))

### Enhancements made

- Add JupyterGIS skill on the repo [#2086](https://github.com/geojupyter/jupytergis/pull/2086) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Export what outside map renderers need from `@jupytergis/base` [#2085](https://github.com/geojupyter/jupytergis/pull/2085) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Support geolocation in MapLibre [#2084](https://github.com/geojupyter/jupytergis/pull/2084) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Enable layer comparison in Maplibre [#2080](https://github.com/geojupyter/jupytergis/pull/2080) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Allow any map renderer name [#2078](https://github.com/geojupyter/jupytergis/pull/2078) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Set up draw tool for MapLibre [#2074](https://github.com/geojupyter/jupytergis/pull/2074) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add elevation layers to the gallery [#2066](https://github.com/geojupyter/jupytergis/pull/2066) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add a place search bar to the map [#2065](https://github.com/geojupyter/jupytergis/pull/2065) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add Geoparquet support to MapLibre [#2048](https://github.com/geojupyter/jupytergis/pull/2048) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Let map renderers register through a registry [#2045](https://github.com/geojupyter/jupytergis/pull/2045) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Optimize local COG file support [#2079](https://github.com/geojupyter/jupytergis/pull/2079) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Draw all vector tile layers in MapLibre when no source layer is set [#2064](https://github.com/geojupyter/jupytergis/pull/2064) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Fix MapLibre freeze on vector tiles without maxZoom [#2063](https://github.com/geojupyter/jupytergis/pull/2063) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Save story stops as a camera center instead of an extent [#2061](https://github.com/geojupyter/jupytergis/pull/2061) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Mark jupyter-tiler layers as ephemeral [#2046](https://github.com/geojupyter/jupytergis/pull/2046) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-12-08&to=2026-12-16&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-12-08..2026-12-16&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-12-08..2026-12-16&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-12-08..2026-12-16&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-12-08..2026-12-16&type=Issues))

## 0.18.9

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.8...4097d775d13043ebb87cfbcef191ed3602453760))

### Bugs fixed

- Fix message handler [#2054](https://github.com/geojupyter/jupytergis/pull/2054) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-12-07&to=2026-12-08&type=c))

@martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-12-07..2026-12-08&type=Issues))

## 0.18.8

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.7...55cf98cc340b3439f1d43903849095e22b597ebb))

### Enhancements made

- Stop showing a toast for each failed OpenEO tile [#2041](https://github.com/geojupyter/jupytergis/pull/2041) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add Image and Shapefile layer support to MapLibre [#2039](https://github.com/geojupyter/jupytergis/pull/2039) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- OpenEO support in Maplibre [#2028](https://github.com/geojupyter/jupytergis/pull/2028) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Draw raster tiles at one zoom level on tilted MapLibre maps [#2024](https://github.com/geojupyter/jupytergis/pull/2024) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Fix some CSS issues [#2047](https://github.com/geojupyter/jupytergis/pull/2047) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Use Tanstack virtual for vertical scoll stories [#2034](https://github.com/geojupyter/jupytergis/pull/2034) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix some keybind issues [#2021](https://github.com/geojupyter/jupytergis/pull/2021) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Big Lint [#2015](https://github.com/geojupyter/jupytergis/pull/2015) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Fix publish release permissions [#2052](https://github.com/geojupyter/jupytergis/pull/2052) ([@martinRenou](https://github.com/martinRenou))
- Update pnpm [#2050](https://github.com/geojupyter/jupytergis/pull/2050) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Update releaser actions [#2049](https://github.com/geojupyter/jupytergis/pull/2049) ([@martinRenou](https://github.com/martinRenou))
- Update MapLibre to 6.19 so the map settles when tiles fail to load [#2040](https://github.com/geojupyter/jupytergis/pull/2040) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Update packages [#2038](https://github.com/geojupyter/jupytergis/pull/2038) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-27&to=2026-12-07&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-27..2026-12-07&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-11-27..2026-12-07&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-27..2026-12-07&type=Issues))

## 0.18.7

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.6...ddb045fa9d3c2ba52b8b2f03f572a1486878d97d))

### Maintenance and upkeep improvements

- Update Ydoc [#2033](https://github.com/geojupyter/jupytergis/pull/2033) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-23&to=2026-11-27&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-23..2026-11-27&type=Issues))

## 0.18.6

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.5...50ba1b361ece19e8ae0c93b611c66a31b511f87a))

### Bugs fixed

- Stop the MapLibre map moving during story preview [#2022](https://github.com/geojupyter/jupytergis/pull/2022) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-23&to=2026-11-23&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-23..2026-11-23&type=Issues))

## 0.18.5

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.4...a38645b555a7de1bf48fa17121c42d9aaf648511))

### Enhancements made

- Save pitch and bearing in story segments [#2019](https://github.com/geojupyter/jupytergis/pull/2019) ([@arjxn-py](https://github.com/arjxn-py))
- Enable story maps in Maplibre [#2017](https://github.com/geojupyter/jupytergis/pull/2017) ([@arjxn-py](https://github.com/arjxn-py))
- Add progress bar component [#1989](https://github.com/geojupyter/jupytergis/pull/1989) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Show OpenEO tile load progress in the status bar [#1988](https://github.com/geojupyter/jupytergis/pull/1988) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Serve the geotiff worker from the extension [#2014](https://github.com/geojupyter/jupytergis/pull/2014) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Make the story map side card scroll its overflowing text [#2008](https://github.com/geojupyter/jupytergis/pull/2008) ([@costajohnt](https://github.com/costajohnt), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Replace ESLint/Prettier with Oxlint/Oxfmt and update TypeScript to v7 [#2010](https://github.com/geojupyter/jupytergis/pull/2010) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-19&to=2026-11-23&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-19..2026-11-23&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-11-19..2026-11-23&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-11-19..2026-11-23&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-19..2026-11-23&type=Issues))

## 0.18.4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.18.3...6948fb66d37ee307e6faa6d481a38c60b3c5ce27))

### Enhancements made

- Allow JupyterGIS deployments to expose the OpenEO provider not through JupyterLab tokens [#2012](https://github.com/geojupyter/jupytergis/pull/2012) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-19&to=2026-11-19&type=c))

@martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-19..2026-11-19&type=Issues))

## 0.18.3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.18.2...415c2841d411e86fc1e835a508d9a14d06d7da12))

### Enhancements made

- Add Deck.gl integration with MapLibre [#1973](https://github.com/geojupyter/jupytergis/pull/1973) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Story maps python api [#1919](https://github.com/geojupyter/jupytergis/pull/1919) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Debug missing npm releases [#2011](https://github.com/geojupyter/jupytergis/pull/2011) ([@martinRenou](https://github.com/martinRenou), [@mistral-vibe](https://github.com/mistral-vibe))
- Hide the black background in the ESA catalogue NDSI and SWBM examples [#2009](https://github.com/geojupyter/jupytergis/pull/2009) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- OpenEO ESA example switch to using openeo.ds.io backend instead of requesting a local server [#2007](https://github.com/geojupyter/jupytergis/pull/2007) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-16&to=2026-11-19&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-16..2026-11-19&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-11-16..2026-11-19&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-16..2026-11-19&type=Issues)) | @mistral-vibe ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amistral-vibe+updated%3A2026-11-16..2026-11-19&type=Issues))

## 0.18.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.18.1...2441f57d76659e5c6b3b28da494d19d6632490ac))

### Enhancements made

- Warn on the layer row when its data fails to load [#2002](https://github.com/geojupyter/jupytergis/pull/2002) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Load embedded GeoTIFF symbology [#1998](https://github.com/geojupyter/jupytergis/pull/1998) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Support Heatmap symbology in Maplibre [#1997](https://github.com/geojupyter/jupytergis/pull/1997) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Make declutter reachable from the layer row [#1994](https://github.com/geojupyter/jupytergis/pull/1994) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))

### Bugs fixed

- Remove the loop that rebuilt the OpenEO graph editor until it drew [#2006](https://github.com/geojupyter/jupytergis/pull/2006) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Load bare local .shp files [#2004](https://github.com/geojupyter/jupytergis/pull/2004) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix MacroStrat raster tile URL [#2003](https://github.com/geojupyter/jupytergis/pull/2003) ([@costajohnt](https://github.com/costajohnt), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Remove extra ramp reversal for Heatmap. [#1996](https://github.com/geojupyter/jupytergis/pull/1996) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))

### Other merged PRs

- Bump pillow from 12.3.0 to 13.0.0 in /scripts/layer_gallery [#2001](https://github.com/geojupyter/jupytergis/pull/2001) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-10&to=2026-11-16&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-10..2026-11-16&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-11-10..2026-11-16&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-11-10..2026-11-16&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-10..2026-11-16&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-11-10..2026-11-16&type=Issues))

## 0.18.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.18.0...d699461fe1803451ad0f2fbbe96c2ac4fa8794af))

### Enhancements made

- Enable symbology on OpenEO TIFF layers [#1993](https://github.com/geojupyter/jupytergis/pull/1993) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix layer ordering bug in Maplibre [#1991](https://github.com/geojupyter/jupytergis/pull/1991) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-06&to=2026-11-10&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-06..2026-11-10&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-06..2026-11-10&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-11-06..2026-11-10&type=Issues))

## 0.18.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.17.2...582c9405af513fcc0367381b1709d4f8e8b8a9e9))

### Enhancements made

- Load OpenEO tiles as GeoTIFF and PNG [#1987](https://github.com/geojupyter/jupytergis/pull/1987) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Side panel refactor [#1986](https://github.com/geojupyter/jupytergis/pull/1986) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Identify features support in maplibre [#1984](https://github.com/geojupyter/jupytergis/pull/1984) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Validate the OpenEO graph python side [#1983](https://github.com/geojupyter/jupytergis/pull/1983) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Keep the openEO session across page reloads [#1972](https://github.com/geojupyter/jupytergis/pull/1972) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Read layers and sources back as objects instead of nested dicts [#1925](https://github.com/geojupyter/jupytergis/pull/1925) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add declutter option to python API [#1852](https://github.com/geojupyter/jupytergis/pull/1852) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Support labeling vector features [#1828](https://github.com/geojupyter/jupytergis/pull/1828) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-11-05&to=2026-11-06&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-11-05..2026-11-06&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-11-05..2026-11-06&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-11-05..2026-11-06&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-11-05..2026-11-06&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-11-05..2026-11-06&type=Issues))

## 0.17.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.17.1...79c7f42598a9d9275d165e2b601b5b22f86a77d3))

### Enhancements made

- Custom Marker support in Maplibre [#1982](https://github.com/geojupyter/jupytergis/pull/1982) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Allow setting client-id while connecting to the backend with OIDC [#1981](https://github.com/geojupyter/jupytergis/pull/1981) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Use the CORS proxy automatically instead of the useProxy option [#1980](https://github.com/geojupyter/jupytergis/pull/1980) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Use the story editor slider for the opacity [#1979](https://github.com/geojupyter/jupytergis/pull/1979) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Ensure the OpenEO graph ends in save_result in the Python API [#1976](https://github.com/geojupyter/jupytergis/pull/1976) ([@costajohnt](https://github.com/costajohnt), [@martinRenou](https://github.com/martinRenou))
- Add WMS Layer support in Maplibre [#1975](https://github.com/geojupyter/jupytergis/pull/1975) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Create the openEO tile service when the layer is added [#1974](https://github.com/geojupyter/jupytergis/pull/1974) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Create 'About JupyterGIS' help menu item [#1967](https://github.com/geojupyter/jupytergis/pull/1967) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Make unsupported layers looks like disabled [#1965](https://github.com/geojupyter/jupytergis/pull/1965) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Load the GeoPackage if it's tables isn't cached [#1970](https://github.com/geojupyter/jupytergis/pull/1970) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Remove Microsoft login special case [#1966](https://github.com/geojupyter/jupytergis/pull/1966) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-10-28&to=2026-11-05&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-10-28..2026-11-05&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-10-28..2026-11-05&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-10-28..2026-11-05&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-10-28..2026-11-05&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-10-28..2026-11-05&type=Issues))

## 0.17.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.17.0...e4ce8af95e55d293fd4e3a38e6323efdf2ecff66))

### Enhancements made

- OpenEO: add tile fetch retry logic in case of rate limit issues [#1962](https://github.com/geojupyter/jupytergis/pull/1962) ([@martinRenou](https://github.com/martinRenou))
- Show error for unsupported projection in Maplibre for GeoTIFF. [#1960](https://github.com/geojupyter/jupytergis/pull/1960) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Status bar UI [#1959](https://github.com/geojupyter/jupytergis/pull/1959) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- OpenEO: Save UDPs [#1953](https://github.com/geojupyter/jupytergis/pull/1953) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Update checks and warning message for top level await support. [#1963](https://github.com/geojupyter/jupytergis/pull/1963) ([@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou))
- Remove OpenEO graph templates [#1958](https://github.com/geojupyter/jupytergis/pull/1958) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Pin Python version in CI [#1957](https://github.com/geojupyter/jupytergis/pull/1957) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-10-23&to=2026-10-28&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-10-23..2026-10-28&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-10-23..2026-10-28&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-10-23..2026-10-28&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-10-23..2026-10-28&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-10-23..2026-10-28&type=Issues))

## 0.17.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.8...04d94cfa8c130c88dbef99e0ae528fc3eee715dd))

### Enhancements made

- Compute the CORS proxy URL in one place [#1952](https://github.com/geojupyter/jupytergis/pull/1952) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add GeoTIFF layer support in Maplibre [#1950](https://github.com/geojupyter/jupytergis/pull/1950) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Openeo OIDC login UI [#1949](https://github.com/geojupyter/jupytergis/pull/1949) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Improve look of layer property tabs [#1946](https://github.com/geojupyter/jupytergis/pull/1946) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Allow changing projections [#1941](https://github.com/geojupyter/jupytergis/pull/1941) ([@gjmooney](https://github.com/gjmooney), [@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Maplibre Map Adapter [#1875](https://github.com/geojupyter/jupytergis/pull/1875) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- fix stac panel test for finding label [#1947](https://github.com/geojupyter/jupytergis/pull/1947) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Fix links [#1954](https://github.com/geojupyter/jupytergis/pull/1954) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Add OpenEO example using the openeo.mpc.ds.io backend [#1945](https://github.com/geojupyter/jupytergis/pull/1945) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-10-15&to=2026-10-23&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-10-15..2026-10-23&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-10-15..2026-10-23&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-10-15..2026-10-23&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-10-15..2026-10-23&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-10-15..2026-10-23&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-10-15..2026-10-23&type=Issues))

## 0.16.8

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.7...2811f6895c79d6141ea7bf928e23cb8afb485822))

### Enhancements made

- Enable WMS layers via STAC browser [#1935](https://github.com/geojupyter/jupytergis/pull/1935) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- OpenEO: Create tile service Python-side, stop passing the auth bearer [#1933](https://github.com/geojupyter/jupytergis/pull/1933) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Remove story color selectors [#1932](https://github.com/geojupyter/jupytergis/pull/1932) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Draw tool delete [#1927](https://github.com/geojupyter/jupytergis/pull/1927) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Followable draw UX [#1922](https://github.com/geojupyter/jupytergis/pull/1922) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Show a selected preset preview while drawing [#1920](https://github.com/geojupyter/jupytergis/pull/1920) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Move declutter to layer properties [#1889](https://github.com/geojupyter/jupytergis/pull/1889) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add new feature store layer backed by PostGIS [#1789](https://github.com/geojupyter/jupytergis/pull/1789) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Draw Tool: Select & Delete keybind [#1931](https://github.com/geojupyter/jupytergis/pull/1931) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- fix focusing whole document instead of only map [#1928](https://github.com/geojupyter/jupytergis/pull/1928) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Update PyQt import [#1924](https://github.com/geojupyter/jupytergis/pull/1924) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Fix feature store symbology & Highlight on modify [#1923](https://github.com/geojupyter/jupytergis/pull/1923) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix unreadable menu highlight in draw mode [#1921](https://github.com/geojupyter/jupytergis/pull/1921) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Explain CORS and network failures openeo [#1913](https://github.com/geojupyter/jupytergis/pull/1913) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Draw tool: Disable drawing on right click [#1905](https://github.com/geojupyter/jupytergis/pull/1905) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))

### Maintenance and upkeep improvements

- Pass the layer to grammarToOLLayer [#1934](https://github.com/geojupyter/jupytergis/pull/1934) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Pin Python Version to `v3.14` [#1930](https://github.com/geojupyter/jupytergis/pull/1930) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Ignore errors from external data in UI tests [#1926](https://github.com/geojupyter/jupytergis/pull/1926) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Extract a shared getUniqueFilePath helper and drop the unused downloadFile [#1912](https://github.com/geojupyter/jupytergis/pull/1912) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Map CSS color names. [#1566](https://github.com/geojupyter/jupytergis/pull/1566) ([@Akshaya-reddy18](https://github.com/Akshaya-reddy18), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-10-02&to=2026-10-15&type=c))

@Akshaya-reddy18 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AAkshaya-reddy18+updated%3A2026-10-02..2026-10-15&type=Issues)) | @arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-10-02..2026-10-15&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-10-02..2026-10-15&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-10-02..2026-10-15&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-10-02..2026-10-15&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-10-02..2026-10-15&type=Issues))

## 0.16.7

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.6...0ebc2b137702ee7e6bea34385ce6563789599743))

### Enhancements made

- Add support for jupyter-tiler custom colormaps [#1907](https://github.com/geojupyter/jupytergis/pull/1907) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Enable user to select "draw on new layer" or "draw on selected layer" [#1898](https://github.com/geojupyter/jupytergis/pull/1898) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- "Edit feature" button in the draw tool context menu [#1897](https://github.com/geojupyter/jupytergis/pull/1897) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Export GeoJSON to the JupyterLab filesystem instead of downloading [#1894](https://github.com/geojupyter/jupytergis/pull/1894) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Renamed draw tool "select" action to "modify" [#1909](https://github.com/geojupyter/jupytergis/pull/1909) ([@Dapshima](https://github.com/Dapshima), [@gjmooney](https://github.com/gjmooney))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-09-25&to=2026-10-02&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-09-25..2026-10-02&type=Issues)) | @Dapshima ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ADapshima+updated%3A2026-09-25..2026-10-02&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-09-25..2026-10-02&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-09-25..2026-10-02&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-09-25..2026-10-02&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-09-25..2026-10-02&type=Issues))

## 0.16.6

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.5...156ae9738bcc49b6e07f7d52ff01cd08daccb0bf))

### Enhancements made

- Smooth pan/zoom in follow mode [#1883](https://github.com/geojupyter/jupytergis/pull/1883) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Collaborative Dialogs in follow mode [#1877](https://github.com/geojupyter/jupytergis/pull/1877) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add a swipe comparison for two layers [#1873](https://github.com/geojupyter/jupytergis/pull/1873) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-09-22&to=2026-09-25&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-09-22..2026-09-25&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-09-22..2026-09-25&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-09-22..2026-09-25&type=Issues))

## 0.16.5

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.4...12b7e6e888f109f8f7f045cc3d4a65b3d8384c45))

### Enhancements made

- Reuse the collaborator pill from `@jupyter/collaboration` for map cursors [#1880](https://github.com/geojupyter/jupytergis/pull/1880) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Show a connected state and a Disconnect button in the WMS source form [#1876](https://github.com/geojupyter/jupytergis/pull/1876) ([@costajohnt](https://github.com/costajohnt), [@arjxn-py](https://github.com/arjxn-py))
- Fix the story map pane scrollbar [#1874](https://github.com/geojupyter/jupytergis/pull/1874) ([@arjxn-py](https://github.com/arjxn-py))
- Smooth remote cursors by animating a transform [#1871](https://github.com/geojupyter/jupytergis/pull/1871) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Restore draw tool [#1884](https://github.com/geojupyter/jupytergis/pull/1884) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- fix: render top-of-list symbology rule on top of the map [#1865](https://github.com/geojupyter/jupytergis/pull/1865) ([@ghostiee-11](https://github.com/ghostiee-11), [@MMesch](https://github.com/MMesch))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-09-18&to=2026-09-22&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-09-18..2026-09-22&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-09-18..2026-09-22&type=Issues)) | @ghostiee-11 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aghostiee-11+updated%3A2026-09-18..2026-09-22&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-09-18..2026-09-22&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-09-18..2026-09-22&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-09-18..2026-09-22&type=Issues))

## 0.16.4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.3...25e48a7a32ae4ddad6e2210375fea6f75c9f3ef2))

### Enhancements made

- Smooth Follow transition [#1869](https://github.com/geojupyter/jupytergis/pull/1869) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Disable pan and zoom while following another collaborator [#1864](https://github.com/geojupyter/jupytergis/pull/1864) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add per-segment option to enable identify tool during presentations. [#1850](https://github.com/geojupyter/jupytergis/pull/1850) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Make collaborator cursors smaller and easier to tell apart [#1848](https://github.com/geojupyter/jupytergis/pull/1848) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Enable enlarging markdown images [#1845](https://github.com/geojupyter/jupytergis/pull/1845) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Simplify `mainview.tsx` [#1770](https://github.com/geojupyter/jupytergis/pull/1770) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@brichet](https://github.com/brichet), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Stop following a collaborator once they leave the page [#1867](https://github.com/geojupyter/jupytergis/pull/1867) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix CORS error and band statistics calculation [#1862](https://github.com/geojupyter/jupytergis/pull/1862) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Load GeoTIFF layer with `useProxy` [#1856](https://github.com/geojupyter/jupytergis/pull/1856) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Shorten error messages [#1853](https://github.com/geojupyter/jupytergis/pull/1853) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Drop a collaborator's cursor as soon as they leave the page [#1851](https://github.com/geojupyter/jupytergis/pull/1851) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix collaborator's cursor pointer stuck while zooming/panning [#1846](https://github.com/geojupyter/jupytergis/pull/1846) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Show error msg if doc version is new [#1836](https://github.com/geojupyter/jupytergis/pull/1836) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Pin hatchling [#1872](https://github.com/geojupyter/jupytergis/pull/1872) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- fix zenodo badge link [#1858](https://github.com/geojupyter/jupytergis/pull/1858) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Remove Snapshot Update/Post Workflows [#1857](https://github.com/geojupyter/jupytergis/pull/1857) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Update jupyter-collaboration [#1847](https://github.com/geojupyter/jupytergis/pull/1847) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-09-10&to=2026-09-18&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-09-10..2026-09-18&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-09-10..2026-09-18&type=Issues)) | @brichet ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2026-09-10..2026-09-18&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-09-10..2026-09-18&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-09-10..2026-09-18&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-09-10..2026-09-18&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-09-10..2026-09-18&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-09-10..2026-09-18&type=Issues))

## 0.16.3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.2...c228a3acc4035765aff44c0813f6ad50ba1c7d9b))

### Enhancements made

- Add story editor close button & make markdown editor tabs more clickable [#1844](https://github.com/geojupyter/jupytergis/pull/1844) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add a declutter option for vector layers [#1826](https://github.com/geojupyter/jupytergis/pull/1826) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Component Migration [#1809](https://github.com/geojupyter/jupytergis/pull/1809) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Draw tool: Modify interaction [#1803](https://github.com/geojupyter/jupytergis/pull/1803) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Metadata Viewer [#1796](https://github.com/geojupyter/jupytergis/pull/1796) ([@arjxn-py](https://github.com/arjxn-py), [@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Story editor shortcuts [#1792](https://github.com/geojupyter/jupytergis/pull/1792) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- replace proj4list with proj-codes [#1776](https://github.com/geojupyter/jupytergis/pull/1776) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Implement GeoPackage export [#1312](https://github.com/geojupyter/jupytergis/pull/1312) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Show profile pictures in the annotation panel [#1843](https://github.com/geojupyter/jupytergis/pull/1843) ([@arjxn-py](https://github.com/arjxn-py), [@SylvainCorlay](https://github.com/SylvainCorlay), [@martinRenou](https://github.com/martinRenou))
- Disable the WMS layers dropdown until the server is connected [#1827](https://github.com/geojupyter/jupytergis/pull/1827) ([@arjxn-py](https://github.com/arjxn-py), [@SandrineP](https://github.com/SandrineP), [@martinRenou](https://github.com/martinRenou))
- Let mobile story taps reach the segment overlay controls [#1823](https://github.com/geojupyter/jupytergis/pull/1823) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Story Editor: Change segments with arrow keys [#1810](https://github.com/geojupyter/jupytergis/pull/1810) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix broken JupyterLite example links in README [#1800](https://github.com/geojupyter/jupytergis/pull/1800) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Refactor `_onZoomToPosition` to work with `LayerGroups` [#1797](https://github.com/geojupyter/jupytergis/pull/1797) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- ignore zero-width resizes for mobile mode [#1787](https://github.com/geojupyter/jupytergis/pull/1787) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Give the STAC browser test extra retries and time to settle [#1840](https://github.com/geojupyter/jupytergis/pull/1840) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Get rid of UI test snapshots [#1829](https://github.com/geojupyter/jupytergis/pull/1829) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Pin pnpm version to fix RTD [#1804](https://github.com/geojupyter/jupytergis/pull/1804) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Fix bloat from proj-codes dependency [#1802](https://github.com/geojupyter/jupytergis/pull/1802) ([@mfisher87](https://github.com/mfisher87), [@benjaminszeghy](https://github.com/benjaminszeghy))
- Add reference to JOSS article to CITATION.cff [#1780](https://github.com/geojupyter/jupytergis/pull/1780) ([@mfisher87](https://github.com/mfisher87))

### Documentation improvements

- Tweak CNG demo notebook notes/TODOs [#1822](https://github.com/geojupyter/jupytergis/pull/1822) ([@mfisher87](https://github.com/mfisher87))
- Add CNG demo notebook [#1807](https://github.com/geojupyter/jupytergis/pull/1807) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-25&to=2026-09-10&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-08-25..2026-09-10&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-08-25..2026-09-10&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-25..2026-09-10&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-25..2026-09-10&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-08-25..2026-09-10&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-08-25..2026-09-10&type=Issues)) | @SandrineP ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASandrineP+updated%3A2026-08-25..2026-09-10&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-08-25..2026-09-10&type=Issues))

## 0.16.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.1...f47d2e21fd29590362fc6ccc37d8c34a10c2eb3f))

### Enhancements made

- Support user-defined processes (UDPs) in the OpenEO layer [#1735](https://github.com/geojupyter/jupytergis/pull/1735) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- export process graph as openEO client code [#1689](https://github.com/geojupyter/jupytergis/pull/1689) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Don't apply overrides for markdown segments [#1791](https://github.com/geojupyter/jupytergis/pull/1791) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Story markdown fixes [#1790](https://github.com/geojupyter/jupytergis/pull/1790) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix missing signal disconnects in MainView.componentWillUnmount [#1788](https://github.com/geojupyter/jupytergis/pull/1788) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- add type defintion for self.\_options [#1795](https://github.com/geojupyter/jupytergis/pull/1795) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))
- Update JupyterGIS version in nblink [#1785](https://github.com/geojupyter/jupytergis/pull/1785) ([@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Update CITATION.cff and README for autogenerated Zenodo DOI [#1786](https://github.com/geojupyter/jupytergis/pull/1786) ([@mfisher87](https://github.com/mfisher87))
- Add ESA APEx algorithm-catalogue OpenEO example [#1740](https://github.com/geojupyter/jupytergis/pull/1740) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-21&to=2026-08-25&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-08-21..2026-08-25&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-08-21..2026-08-25&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-21..2026-08-25&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-21..2026-08-25&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-08-21..2026-08-25&type=Issues))

## 0.16.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.0...e759de2671bc726adacd1563da8425fe3ab6a00b))

### Bugs fixed

- Remove hardcoded colors in specta presentation css [#1784](https://github.com/geojupyter/jupytergis/pull/1784) ([@gjmooney](https://github.com/gjmooney), [@nakul-py](https://github.com/nakul-py))
- Disable horizontal swipe / enable keyboard scroll on vertical stories [#1778](https://github.com/geojupyter/jupytergis/pull/1778) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Replace CFF license array with string to fixup Zenodo integration [#1779](https://github.com/geojupyter/jupytergis/pull/1779) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-20&to=2026-08-21&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-20..2026-08-21&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-20..2026-08-21&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-08-20..2026-08-21&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-08-20..2026-08-21&type=Issues))

## 0.16.0

This release brings a substantial overhaul of the Story Maps experience, with new presentation options, richer Markdown support, improved layouts and mobile views, and a new blog-like presentation mode. It also significantly expands JupyterGIS’s data and processing capabilities, including GeoZarr, GeoPackage, OpenEO process graphs, server-side geoprocessing, raster clipping, and integration with jupyter-tiler.

The release also introduces a powerful new grammar-of-graphics approach to symbology, exposed both through the user interface and the Python API, alongside support for Vega and Python expressions, live conditional styling, improved legends, and more flexible classification and color mapping. These capabilities are complemented by extensive improvements to feature editing, drawing, annotations, and the overall mobile and desktop user experience

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.15.0...36a590b9dd2c71aa28556a3f87a2ad5f945a2c4c))

### Enhancements made

- Story Maps: Allow setting overlay panel width. Fix panels being too narrow [#1767](https://github.com/geojupyter/jupytergis/pull/1767) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Story Maps: Add option to align segments [#1756](https://github.com/geojupyter/jupytergis/pull/1756) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Make save_result optional for OpenEO graphs [#1725](https://github.com/geojupyter/jupytergis/pull/1725) ([@arjxn-py](https://github.com/arjxn-py))
- Update combobox to support virtualized lists (and adds Tailwind) [#1724](https://github.com/geojupyter/jupytergis/pull/1724) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add `await doc.ready()` in the first cell of the embedded console [#1718](https://github.com/geojupyter/jupytergis/pull/1718) ([@arjxn-py](https://github.com/arjxn-py))
- Better draw ux [#1716](https://github.com/geojupyter/jupytergis/pull/1716) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Warn users about problematic color maps [#1706](https://github.com/geojupyter/jupytergis/pull/1706) ([@ssnum](https://github.com/ssnum), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Despaghetti transition progress [#1699](https://github.com/geojupyter/jupytergis/pull/1699) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add opacity sliders for markdown segments and story side panel [#1696](https://github.com/geojupyter/jupytergis/pull/1696) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Set default `nclasses` for some exceptional ColorMaps [#1687](https://github.com/geojupyter/jupytergis/pull/1687) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Add option to set width of markdown content in vertical stories [#1685](https://github.com/geojupyter/jupytergis/pull/1685) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Let vertical stories change animation [#1684](https://github.com/geojupyter/jupytergis/pull/1684) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Update the mobile view for the story editor [#1682](https://github.com/geojupyter/jupytergis/pull/1682) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Add Galata diff report workflow to post snapshot diffs on PRs [#1680](https://github.com/geojupyter/jupytergis/pull/1680) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Add placeholder for empty annotation panel [#1673](https://github.com/geojupyter/jupytergis/pull/1673) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Define the "edit" behavior per layer type in a single place [#1672](https://github.com/geojupyter/jupytergis/pull/1672) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Add field-level ErrorTip and extract shared HoverTip primitive [#1671](https://github.com/geojupyter/jupytergis/pull/1671) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@mfisher87](https://github.com/mfisher87))
- Add reset rotation button [#1667](https://github.com/geojupyter/jupytergis/pull/1667) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))
- Remove the ability to change source in the object properties panel [#1666](https://github.com/geojupyter/jupytergis/pull/1666) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Story refactor [#1649](https://github.com/geojupyter/jupytergis/pull/1649) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Guided tour [#1640](https://github.com/geojupyter/jupytergis/pull/1640) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- add zoom_to option to zoom the map onto a layer [#1632](https://github.com/geojupyter/jupytergis/pull/1632) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add shared ErrorBanner component for inline UI errors [#1628](https://github.com/geojupyter/jupytergis/pull/1628) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Support Jupyter notebook style attachments for story segments [#1625](https://github.com/geojupyter/jupytergis/pull/1625) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Support local images in markdown [#1624](https://github.com/geojupyter/jupytergis/pull/1624) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Expression Functions and Constants Auto Completion in CodeMirror [#1623](https://github.com/geojupyter/jupytergis/pull/1623) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add a setting to control gap between markdown segments. [#1621](https://github.com/geojupyter/jupytergis/pull/1621) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Allow custom attributes when drawing features [#1616](https://github.com/geojupyter/jupytergis/pull/1616) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Move the opacity slider to the layer item in the Layers panel [#1612](https://github.com/geojupyter/jupytergis/pull/1612) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Make annotations a top level attribute of the document schema [#1604](https://github.com/geojupyter/jupytergis/pull/1604) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Move Object Property Form to Dialog [#1590](https://github.com/geojupyter/jupytergis/pull/1590) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Make grammar symbology "when" conditions apply live [#1587](https://github.com/geojupyter/jupytergis/pull/1587) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Python Expression support for UI [#1582](https://github.com/geojupyter/jupytergis/pull/1582) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Use JupyterLab Codemirror editor for story markdown [#1573](https://github.com/geojupyter/jupytergis/pull/1573) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Block QGIS unsupported features in the Python API [#1572](https://github.com/geojupyter/jupytergis/pull/1572) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix story previews in multiple tabs [#1569](https://github.com/geojupyter/jupytergis/pull/1569) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Disable UI Features for QGIS file editing [#1567](https://github.com/geojupyter/jupytergis/pull/1567) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add legend for Vega Expression [#1564](https://github.com/geojupyter/jupytergis/pull/1564) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Make story segments reorderable [#1560](https://github.com/geojupyter/jupytergis/pull/1560) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Improve Vega Expressions UI [#1559](https://github.com/geojupyter/jupytergis/pull/1559) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add in-lab story presentation previews [#1557](https://github.com/geojupyter/jupytergis/pull/1557) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Reuseable help component [#1549](https://github.com/geojupyter/jupytergis/pull/1549) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add a google maps style GPS location indicator [#1541](https://github.com/geojupyter/jupytergis/pull/1541) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Create a story editor dialog [#1540](https://github.com/geojupyter/jupytergis/pull/1540) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Calculate and Adding min/max in symbology [#1524](https://github.com/geojupyter/jupytergis/pull/1524) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Differentiate symbology mappings as distinct "cards" [#1517](https://github.com/geojupyter/jupytergis/pull/1517) ([@mfisher87](https://github.com/mfisher87), [@MMesch](https://github.com/MMesch))
- Adjust panel toggle icon [#1499](https://github.com/geojupyter/jupytergis/pull/1499) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add navbar to vertical scroll stories [#1497](https://github.com/geojupyter/jupytergis/pull/1497) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Categorical symbology: classify null/missing values, default to categorical palette [#1489](https://github.com/geojupyter/jupytergis/pull/1489) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add missing layer type icons in layers panel [#1487](https://github.com/geojupyter/jupytergis/pull/1487) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Enable reordering symbology rules and layers; top-to-bottom mobile UI for symbology; symbology UI harmonization [#1486](https://github.com/geojupyter/jupytergis/pull/1486) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Fix mobile bottom sheet breakpoint and layout [#1485](https://github.com/geojupyter/jupytergis/pull/1485) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Show layer name in symbology dialog title [#1484](https://github.com/geojupyter/jupytergis/pull/1484) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Updated QGIS import/export after Symbology Overhaul [#1482](https://github.com/geojupyter/jupytergis/pull/1482) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Update nblink lock using latest alpha [#1474](https://github.com/geojupyter/jupytergis/pull/1474) ([@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Expand documentation gallery with showcase screenshots [#1470](https://github.com/geojupyter/jupytergis/pull/1470) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Symbology panel UI update [#1469](https://github.com/geojupyter/jupytergis/pull/1469) ([@gjmooney](https://github.com/gjmooney), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Add mobile view for vertical scroll stories [#1463](https://github.com/geojupyter/jupytergis/pull/1463) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add a blog-like specta presentation mode [#1455](https://github.com/geojupyter/jupytergis/pull/1455) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Raster clipping from vector [#1451](https://github.com/geojupyter/jupytergis/pull/1451) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- fix: remove implicit autozoom on layer add [#1450](https://github.com/geojupyter/jupytergis/pull/1450) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Docs revamp: structure, theme, gallery, build guide [#1443](https://github.com/geojupyter/jupytergis/pull/1443) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- chore: Bump yjs-widgets [#1439](https://github.com/geojupyter/jupytergis/pull/1439) ([@AntoinePrv](https://github.com/AntoinePrv), [@martinRenou](https://github.com/martinRenou))
- refactor: move formbuilder/ to shared/formbuilder/ and rename types/ to typings/ [#1431](https://github.com/geojupyter/jupytergis/pull/1431) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: layer gallery takes full width and uses 2-column grid on mobile [#1429](https://github.com/geojupyter/jupytergis/pull/1429) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: symbology panel takes full width and stacks fields on mobile [#1428](https://github.com/geojupyter/jupytergis/pull/1428) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- test: add real OL runtime tests for expression parsing and evaluation [#1423](https://github.com/geojupyter/jupytergis/pull/1423) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Expose grammar of graphics symbology to the Python API [#1420](https://github.com/geojupyter/jupytergis/pull/1420) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Extended OpenEO layer support [#1409](https://github.com/geojupyter/jupytergis/pull/1409) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: add more-options button to layer/group rows for mobile context menu [#1403](https://github.com/geojupyter/jupytergis/pull/1403) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Progress Notification for All Processing Commands [#1402](https://github.com/geojupyter/jupytergis/pull/1402) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add GeoZarr Support [#1400](https://github.com/geojupyter/jupytergis/pull/1400) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@vincentsarago](https://github.com/vincentsarago))
- Processing: raster clipping by bounding box [#1398](https://github.com/geojupyter/jupytergis/pull/1398) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Processing: clip vector layer by vector cutline [#1395](https://github.com/geojupyter/jupytergis/pull/1395) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: Grammar symbology panel [#1390](https://github.com/geojupyter/jupytergis/pull/1390) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Clickable Legends Area [#1388](https://github.com/geojupyter/jupytergis/pull/1388) ([@arjxn-py](https://github.com/arjxn-py))
- Expanded legends by default [#1385](https://github.com/geojupyter/jupytergis/pull/1385) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Let lint handle no unused vars [#1372](https://github.com/geojupyter/jupytergis/pull/1372) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Rename `WebGlLayer` to `GeoTiffLayer` [#1371](https://github.com/geojupyter/jupytergis/pull/1371) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add identify panel based GeoJSON feature editing and map floaters [#1368](https://github.com/geojupyter/jupytergis/pull/1368) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Add URL parameters dict argument to add_raster_layer [#1350](https://github.com/geojupyter/jupytergis/pull/1350) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Enable server-side geoprocessing [#1349](https://github.com/geojupyter/jupytergis/pull/1349) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add `add_data_array_layer` method to `GISDocument` API (`jupyter-tiler` as extra dep) [#1347](https://github.com/geojupyter/jupytergis/pull/1347) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Split awareness updates into field-specific model signals [#1343](https://github.com/geojupyter/jupytergis/pull/1343) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Raise Jest config to make tests work in schema dir [#1342](https://github.com/geojupyter/jupytergis/pull/1342) ([@gjmooney](https://github.com/gjmooney), [@MMesch](https://github.com/MMesch))
- feat: migration infrastructure + initial v0.5 to v0.6 step [#1341](https://github.com/geojupyter/jupytergis/pull/1341) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- feat(test): JS unit test infrastructure + fix graduated symbology gradient stops [#1331](https://github.com/geojupyter/jupytergis/pull/1331) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Create and edit vector layers: Part 2: The Reckoning [#1322](https://github.com/geojupyter/jupytergis/pull/1322) ([@gjmooney](https://github.com/gjmooney), [@HaudinFlorence](https://github.com/HaudinFlorence), [@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Adding Vega, Python expressions support [#1319](https://github.com/geojupyter/jupytergis/pull/1319) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Use Vector Image Layer [#1316](https://github.com/geojupyter/jupytergis/pull/1316) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: per-session panel toggle with StateDB persistence [#1300](https://github.com/geojupyter/jupytergis/pull/1300) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Improve layer gallery contributor experience [#1290](https://github.com/geojupyter/jupytergis/pull/1290) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- OpenEO Process graph layers [#1287](https://github.com/geojupyter/jupytergis/pull/1287) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Auto zoom when adding a layer from the UI [#1286](https://github.com/geojupyter/jupytergis/pull/1286) ([@nakul-py](https://github.com/nakul-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- feat: mobile bottom sheet with MergedPanel [#1282](https://github.com/geojupyter/jupytergis/pull/1282) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- Decouple our internal symbology expression from OpenLayers [#1268](https://github.com/geojupyter/jupytergis/pull/1268) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- `getColorMap` as an parent method [#1267](https://github.com/geojupyter/jupytergis/pull/1267) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add Esri dark gray canvas basemap to gallery & how-to add gallery layers doc [#1251](https://github.com/geojupyter/jupytergis/pull/1251) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Wire notebook GIS widget to shared Y doc awareness [#1246](https://github.com/geojupyter/jupytergis/pull/1246) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Add proxy support and HTTP header forwarding for vector tile requests [#1244](https://github.com/geojupyter/jupytergis/pull/1244) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- refactor: move console, identify, and annotations to features/ [#1243](https://github.com/geojupyter/jupytergis/pull/1243) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Improve default layernames [#1233](https://github.com/geojupyter/jupytergis/pull/1233) ([@matyasrada](https://github.com/matyasrada), [@martinRenou](https://github.com/martinRenou))
- Apply Graduated Symbology from Python API [#1208](https://github.com/geojupyter/jupytergis/pull/1208) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@Mary-h86](https://github.com/Mary-h86), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add GeoPackage data format [#1190](https://github.com/geojupyter/jupytergis/pull/1190) ([@arjxn-py](https://github.com/arjxn-py), [@elifsu-simula](https://github.com/elifsu-simula), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add "Create Story Segment For Layer" option in Layer context menu [#1161](https://github.com/geojupyter/jupytergis/pull/1161) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Fix icon alignment [#1773](https://github.com/geojupyter/jupytergis/pull/1773) ([@gjmooney](https://github.com/gjmooney), [@nakul-py](https://github.com/nakul-py))
- Story mode: Fix code blocks color [#1771](https://github.com/geojupyter/jupytergis/pull/1771) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Story maps specta view: Fix syntax highlighting for code blocks [#1766](https://github.com/geojupyter/jupytergis/pull/1766) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Story Maps: always show alignment option for map segments [#1763](https://github.com/geojupyter/jupytergis/pull/1763) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Renaming band to make it work with expressions [#1759](https://github.com/geojupyter/jupytergis/pull/1759) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Remove replaceLayer method [#1758](https://github.com/geojupyter/jupytergis/pull/1758) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Story Maps: Round all corners [#1757](https://github.com/geojupyter/jupytergis/pull/1757) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix blank color map previews by using refs instead of shared canvas ids [#1752](https://github.com/geojupyter/jupytergis/pull/1752) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Story Maps: image caption [#1749](https://github.com/geojupyter/jupytergis/pull/1749) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add `waitForSourceReady` function [#1746](https://github.com/geojupyter/jupytergis/pull/1746) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add default extent when creating new jgis [#1743](https://github.com/geojupyter/jupytergis/pull/1743) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix undo/redo in markdown editor [#1742](https://github.com/geojupyter/jupytergis/pull/1742) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Port the rest of the Specta CSS [#1741](https://github.com/geojupyter/jupytergis/pull/1741) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Keep notification toasts above JupyterLab modal dialogs [#1722](https://github.com/geojupyter/jupytergis/pull/1722) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Remove hard coded band count [#1711](https://github.com/geojupyter/jupytergis/pull/1711) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Make Alpha band transparent [#1710](https://github.com/geojupyter/jupytergis/pull/1710) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Collect JPEG snapshot diffs in Galata diff report [#1695](https://github.com/geojupyter/jupytergis/pull/1695) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix markdown scrolling [#1679](https://github.com/geojupyter/jupytergis/pull/1679) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Add explicit `sniffio` dependency to `tiler` optional group to restore functionality [#1677](https://github.com/geojupyter/jupytergis/pull/1677) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Open the OpenEO process graph directly instead of via Layer Properties [#1656](https://github.com/geojupyter/jupytergis/pull/1656) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Unpress the add layer toolbar button when closing submenu [#1655](https://github.com/geojupyter/jupytergis/pull/1655) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Reduce radius of circle highlight style [#1641](https://github.com/geojupyter/jupytergis/pull/1641) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- let clicks pass through the story map scroll overlay [#1639](https://github.com/geojupyter/jupytergis/pull/1639) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Use IUrlResolverFactory to support local images in lite [#1635](https://github.com/geojupyter/jupytergis/pull/1635) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fixup ambiguously named generated types [#1622](https://github.com/geojupyter/jupytergis/pull/1622) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Prevent Enter from closing dialogs with editor fields [#1619](https://github.com/geojupyter/jupytergis/pull/1619) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Remeasure markdown panes after images load [#1610](https://github.com/geojupyter/jupytergis/pull/1610) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix filters ui-test for live-apply "when" clause [#1605](https://github.com/geojupyter/jupytergis/pull/1605) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- stop empty `spatial_extent` from blocking graph editing [#1603](https://github.com/geojupyter/jupytergis/pull/1603) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix saving of the story map in Lite [#1602](https://github.com/geojupyter/jupytergis/pull/1602) ([@martinRenou](https://github.com/martinRenou))
- Allow title editing for markdown segments [#1600](https://github.com/geojupyter/jupytergis/pull/1600) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix context menus when JupyterGIS view is embedded in the Notebook [#1595](https://github.com/geojupyter/jupytergis/pull/1595) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Fix symbology support for ShapeFiles and GeoParquets [#1583](https://github.com/geojupyter/jupytergis/pull/1583) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Add projection parameter to tiffs [#1576](https://github.com/geojupyter/jupytergis/pull/1576) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Dispose underlying GIS model to fix multiple cursors [#1575](https://github.com/geojupyter/jupytergis/pull/1575) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Remove video layers [#1563](https://github.com/geojupyter/jupytergis/pull/1563) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Ensure that `InfoTip` tooltips render on top of dialogs [#1551](https://github.com/geojupyter/jupytergis/pull/1551) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))
- Add logic to await for the JGIS document to be ready. [#1528](https://github.com/geojupyter/jupytergis/pull/1528) ([@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Bottom merged panel resizing with React hooks. [#1526](https://github.com/geojupyter/jupytergis/pull/1526) ([@nakul-py](https://github.com/nakul-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix: sharedModel.source should be a string, not JSON [#1520](https://github.com/geojupyter/jupytergis/pull/1520) ([@martinRenou](https://github.com/martinRenou))
- Renaming `to_py()` -> `_to_dict()` [#1508](https://github.com/geojupyter/jupytergis/pull/1508) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix About page comparison accuracy [#1468](https://github.com/geojupyter/jupytergis/pull/1468) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- fix: pin react-draggable to 4.5.0 [#1457](https://github.com/geojupyter/jupytergis/pull/1457) ([@MMesch](https://github.com/MMesch), [@gjmooney](https://github.com/gjmooney))
- fix: reduce identify hit tolerance from 5 to 3 pixels [#1454](https://github.com/geojupyter/jupytergis/pull/1454) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- fix: append trailing newline when saving jGIS files [#1453](https://github.com/geojupyter/jupytergis/pull/1453) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: mobile bottom sheet collapses to pill-only minimum [#1436](https://github.com/geojupyter/jupytergis/pull/1436) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: upgrade license-webpack-plugin to ^4.0.0 to support webpack 5.107+ [#1432](https://github.com/geojupyter/jupytergis/pull/1432) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- fix: categorical color maps now cycle correctly through D3 palettes [#1427](https://github.com/geojupyter/jupytergis/pull/1427) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- fix: marker tool no longer auto-zooms to maximum zoom level [#1426](https://github.com/geojupyter/jupytergis/pull/1426) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- fix: identify no longer shrinks circle on Grammar vector layers [#1425](https://github.com/geojupyter/jupytergis/pull/1425) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Enable selection-dependent commands on project open [#1384](https://github.com/geojupyter/jupytergis/pull/1384) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Fix legend toggle button shifting layer items in panel [#1379](https://github.com/geojupyter/jupytergis/pull/1379) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- More snapshot regression fix [#1370](https://github.com/geojupyter/jupytergis/pull/1370) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix snapshot regression [#1369](https://github.com/geojupyter/jupytergis/pull/1369) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix buffer form opening [#1367](https://github.com/geojupyter/jupytergis/pull/1367) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- fix: categorized symbology on VectorTile sources [#1363](https://github.com/geojupyter/jupytergis/pull/1363) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Conditionally render TemporalSlider [#1351](https://github.com/geojupyter/jupytergis/pull/1351) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch))
- Consistent Toolbar buttons color [#1332](https://github.com/geojupyter/jupytergis/pull/1332) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Add helper to pass color expression with python api [#1329](https://github.com/geojupyter/jupytergis/pull/1329) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@nakul-py](https://github.com/nakul-py))
- Bugfix: `symbologyState` incorrectly initialized as `undefined` [#1326](https://github.com/geojupyter/jupytergis/pull/1326) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- docs(examples): open existing france_hiking project instead of creating one [#1324](https://github.com/geojupyter/jupytergis/pull/1324) ([@tmchow](https://github.com/tmchow), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- fix: update VectorTile proxy loader for OpenLayers 10.9.0 [#1317](https://github.com/geojupyter/jupytergis/pull/1317) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move dialogs to feature directories; fix: process/dissolve quits instantly [#1308](https://github.com/geojupyter/jupytergis/pull/1308) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- fix macrostrat raster url [#1306](https://github.com/geojupyter/jupytergis/pull/1306) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: temporal controller visibility based on layer selection [#1305](https://github.com/geojupyter/jupytergis/pull/1305) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: make left panel draggable; align structure with right panel [#1301](https://github.com/geojupyter/jupytergis/pull/1301) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix Add Story Segment bug [#1275](https://github.com/geojupyter/jupytergis/pull/1275) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- refactor/fix: move processing, stac-browser to features/ and toolbar to workspace/. Fix bug with processing command. [#1258](https://github.com/geojupyter/jupytergis/pull/1258) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Exclude Categorical Colormaps for Heatmap symbology [#1242](https://github.com/geojupyter/jupytergis/pull/1242) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Do not bundle jupyterlab packages [#1768](https://github.com/geojupyter/jupytergis/pull/1768) ([@jtpio](https://github.com/jtpio), [@aryankahar31](https://github.com/aryankahar31), [@martinRenou](https://github.com/martinRenou))
- Fix CI snapshots [#1762](https://github.com/geojupyter/jupytergis/pull/1762) ([@martinRenou](https://github.com/martinRenou))
- Update emscripten-forge channels [#1760](https://github.com/geojupyter/jupytergis/pull/1760) ([@martinRenou](https://github.com/martinRenou))
- Updating examples after adding min/max from symbology [#1739](https://github.com/geojupyter/jupytergis/pull/1739) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Checkout repo in releaser actions to correctly install pnpm in `base-setup` step [#1734](https://github.com/geojupyter/jupytergis/pull/1734) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Handle pnpm installation properly in releaser [#1733](https://github.com/geojupyter/jupytergis/pull/1733) ([@martinRenou](https://github.com/martinRenou))
- Releaser script try to find pnpm binary [#1732](https://github.com/geojupyter/jupytergis/pull/1732) ([@martinRenou](https://github.com/martinRenou))
- Installing pnpm in bump-version script [#1731](https://github.com/geojupyter/jupytergis/pull/1731) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Rename `colorRamp` to `colorMap` [#1727](https://github.com/geojupyter/jupytergis/pull/1727) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Reduce dependabot autoupdate frequency to quarterly (matching pre-commit) [#1714](https://github.com/geojupyter/jupytergis/pull/1714) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Resolve zizmor `ref-version-mismatch` errors [#1712](https://github.com/geojupyter/jupytergis/pull/1712) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Migrate labextension build to @jupyter/builder [#1701](https://github.com/geojupyter/jupytergis/pull/1701) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Remove Sphinx warning suppression [#1694](https://github.com/geojupyter/jupytergis/pull/1694) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Remove `ColorRampControls` and `ModeSelectRow` dead code files. [#1688](https://github.com/geojupyter/jupytergis/pull/1688) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Switch from jlpm to pnpm [#1683](https://github.com/geojupyter/jupytergis/pull/1683) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Rename feature-level 'properties' to 'attributes' [#1670](https://github.com/geojupyter/jupytergis/pull/1670) ([@ssnum](https://github.com/ssnum), [@arjxn-py](https://github.com/arjxn-py), [@nakul-py](https://github.com/nakul-py))
- Fixup snapshots [#1669](https://github.com/geojupyter/jupytergis/pull/1669) ([@mfisher87](https://github.com/mfisher87), [@benjaminszeghy](https://github.com/benjaminszeghy), [@nakul-py](https://github.com/nakul-py))
- Remove unused function [#1645](https://github.com/geojupyter/jupytergis/pull/1645) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Remove object properties tab from right panel [#1644](https://github.com/geojupyter/jupytergis/pull/1644) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Rename symbology `channels` to `encodings` [#1643](https://github.com/geojupyter/jupytergis/pull/1643) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Remove unused setup.py files [#1618](https://github.com/geojupyter/jupytergis/pull/1618) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py), [@nakul-py](https://github.com/nakul-py))
- Add Python typechecking with mypy [#1617](https://github.com/geojupyter/jupytergis/pull/1617) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- bump `vega2ol` and `py2vega-ts`. [#1615](https://github.com/geojupyter/jupytergis/pull/1615) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Update JupyterGIS version in nblink [#1614](https://github.com/geojupyter/jupytergis/pull/1614) ([@martinRenou](https://github.com/martinRenou))
- Update releaser [#1613](https://github.com/geojupyter/jupytergis/pull/1613) ([@martinRenou](https://github.com/martinRenou))
- Add xeus-python dependency in bot run [#1611](https://github.com/geojupyter/jupytergis/pull/1611) ([@martinRenou](https://github.com/martinRenou))
- Upgrade maintainer-tools to v0.34.2 [#1580](https://github.com/geojupyter/jupytergis/pull/1580) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Bump jupytergis version in nblink [#1548](https://github.com/geojupyter/jupytergis/pull/1548) ([@martinRenou](https://github.com/martinRenou))
- Revert "Fix CI missing qt dep" -- the upstream problem is fixed [#1547](https://github.com/geojupyter/jupytergis/pull/1547) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Remove Some dead code [#1544](https://github.com/geojupyter/jupytergis/pull/1544) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- nblink: Install pydantic with mamba + bump jupytergis [#1539](https://github.com/geojupyter/jupytergis/pull/1539) ([@martinRenou](https://github.com/martinRenou))
- Update latest jupyter-ydoc + JupyterLab + Galata [#1538](https://github.com/geojupyter/jupytergis/pull/1538) ([@nakul-py](https://github.com/nakul-py), [@davidbrochart](https://github.com/davidbrochart), [@martinRenou](https://github.com/martinRenou))
- Upgrade minimum supported version of jupyter-tiler [#1536](https://github.com/geojupyter/jupytergis/pull/1536) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Fix CI missing qt dep [#1534](https://github.com/geojupyter/jupytergis/pull/1534) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add Sam Pottinger citation [#1523](https://github.com/geojupyter/jupytergis/pull/1523) ([@mfisher87](https://github.com/mfisher87))
- Rename color ramp terminology to color map [#1518](https://github.com/geojupyter/jupytergis/pull/1518) ([@tanishxdev](https://github.com/tanishxdev), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Fix broken binder build [#1506](https://github.com/geojupyter/jupytergis/pull/1506) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Remove `HeatmapLayer` concept from codebase [#1503](https://github.com/geojupyter/jupytergis/pull/1503) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix bot [#1494](https://github.com/geojupyter/jupytergis/pull/1494) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix galata bot [#1493](https://github.com/geojupyter/jupytergis/pull/1493) ([@martinRenou](https://github.com/martinRenou))
- ci: Relax micromamba specifications [#1483](https://github.com/geojupyter/jupytergis/pull/1483) ([@jjerphan](https://github.com/jjerphan), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix CI: Pin micromamba [#1473](https://github.com/geojupyter/jupytergis/pull/1473) ([@martinRenou](https://github.com/martinRenou))
- fix: Update lockfile for react-draggable pin [#1461](https://github.com/geojupyter/jupytergis/pull/1461) ([@mfisher87](https://github.com/mfisher87))
- refactor: extract identify highlight utilities from mainView [#1447](https://github.com/geojupyter/jupytergis/pull/1447) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Fix import [#1434](https://github.com/geojupyter/jupytergis/pull/1434) ([@martinRenou](https://github.com/martinRenou))
- Refactor schemas for symbology [#1414](https://github.com/geojupyter/jupytergis/pull/1414) ([@martinRenou](https://github.com/martinRenou), [@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Add jupyter-collaboration cache files to .gitignore [#1413](https://github.com/geojupyter/jupytergis/pull/1413) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Upgrade jupyter-releaser action to fix broken release workflows [#1408](https://github.com/geojupyter/jupytergis/pull/1408) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Update Geopackage URL in unit tests [#1406](https://github.com/geojupyter/jupytergis/pull/1406) ([@arjxn-py](https://github.com/arjxn-py))
- Downgrade maintainer tools version [#1386](https://github.com/geojupyter/jupytergis/pull/1386) ([@arjxn-py](https://github.com/arjxn-py))
- Improve GHA job/workflow names for readability [#1375](https://github.com/geojupyter/jupytergis/pull/1375) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Add nbstripout pre-commit hook [#1374](https://github.com/geojupyter/jupytergis/pull/1374) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Enable a large number of linter rules and apply autofixes [#1360](https://github.com/geojupyter/jupytergis/pull/1360) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Drop support for Python 3.10 & 3.11 [#1359](https://github.com/geojupyter/jupytergis/pull/1359) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Fix build errors introduced by #1290, do a bit of cleanup [#1346](https://github.com/geojupyter/jupytergis/pull/1346) ([@mfisher87](https://github.com/mfisher87), [@gjmooney](https://github.com/gjmooney))
- ci: speed up workflows [#1340](https://github.com/geojupyter/jupytergis/pull/1340) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- refactor: move menus.ts and widget.ts to workspace/ [#1336](https://github.com/geojupyter/jupytergis/pull/1336) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move processing forms to features/processing/forms/ [#1335](https://github.com/geojupyter/jupytergis/pull/1335) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move layer/source forms to features/layers/forms [#1314](https://github.com/geojupyter/jupytergis/pull/1314) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- refactor: move store.ts to shared/store.ts [#1313](https://github.com/geojupyter/jupytergis/pull/1313) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Pin Bot Version [#1311](https://github.com/geojupyter/jupytergis/pull/1311) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- refactor: move icons to shared. [#1310](https://github.com/geojupyter/jupytergis/pull/1310) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move layerCreationFormDialog to features/layers [#1309](https://github.com/geojupyter/jupytergis/pull/1309) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- UI Test for graduated lines [#1307](https://github.com/geojupyter/jupytergis/pull/1307) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Revert "update snapshot action version in workflows temporarily" [#1297](https://github.com/geojupyter/jupytergis/pull/1297) ([@arjxn-py](https://github.com/arjxn-py))
- update snapshot action version in workflows temporarily [#1296](https://github.com/geojupyter/jupytergis/pull/1296) ([@arjxn-py](https://github.com/arjxn-py))
- Notebook.link lock update [#1295](https://github.com/geojupyter/jupytergis/pull/1295) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Extract hardcoded & .txt dependencies to pep735 dependency groups [#1291](https://github.com/geojupyter/jupytergis/pull/1291) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Disable pre-commit autofixes on PRs [#1289](https://github.com/geojupyter/jupytergis/pull/1289) ([@mfisher87](https://github.com/mfisher87), [@gjmooney](https://github.com/gjmooney))
- Enable autofixable pyflakes & isort lint rulesets [#1288](https://github.com/geojupyter/jupytergis/pull/1288) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- refactor: useRightPanelOptions uses callbacks instead of owning curTab [#1280](https://github.com/geojupyter/jupytergis/pull/1280) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: extract panel logic in hooks and TabbedPanel component [#1277](https://github.com/geojupyter/jupytergis/pull/1277) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move layer-browser and symbology to features/ [#1276](https://github.com/geojupyter/jupytergis/pull/1276) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move filter, story, objectproperties to features/ and panelview to workspace/panels/ [#1272](https://github.com/geojupyter/jupytergis/pull/1272) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Update `nodejs` to LTS(24) [#1270](https://github.com/geojupyter/jupytergis/pull/1270) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix linter false positive & improve workflow UX [#1266](https://github.com/geojupyter/jupytergis/pull/1266) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Extract independent test workflows from build workflow [#1265](https://github.com/geojupyter/jupytergis/pull/1265) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Apply linter autofixes [#1263](https://github.com/geojupyter/jupytergis/pull/1263) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- fix(types): replace `any` types in FilterRow with proper types [#1262](https://github.com/geojupyter/jupytergis/pull/1262) ([@tmchow](https://github.com/tmchow), [@claude](https://github.com/claude), [@mfisher87](https://github.com/mfisher87))
- refactor: move statusbar to workspace/statusbar [#1256](https://github.com/geojupyter/jupytergis/pull/1256) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Fix lint errors not failing CI job, extract some build jobs to own workflow files [#1253](https://github.com/geojupyter/jupytergis/pull/1253) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Address JOSS review comments [#1774](https://github.com/geojupyter/jupytergis/pull/1774) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py))
- Fix syntax bib [#1730](https://github.com/geojupyter/jupytergis/pull/1730) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Fix bib syntax [#1729](https://github.com/geojupyter/jupytergis/pull/1729) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Apply JupyterGIS paper review [#1709](https://github.com/geojupyter/jupytergis/pull/1709) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Remove rogue blank line from docs [#1693](https://github.com/geojupyter/jupytergis/pull/1693) ([@mfisher87](https://github.com/mfisher87))
- Fixup crowded top navigation bar [#1692](https://github.com/geojupyter/jupytergis/pull/1692) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))
- Add await doc.ready() to ensure GISDocument is ready [#1678](https://github.com/geojupyter/jupytergis/pull/1678) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Suppress warnings to fix RTD [#1674](https://github.com/geojupyter/jupytergis/pull/1674) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- change jupyter lite note in the docs to be more broad [#1651](https://github.com/geojupyter/jupytergis/pull/1651) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@arjxn-py](https://github.com/arjxn-py))
- docs: add dev-environment context to contributor guide (closes #580) [#1630](https://github.com/geojupyter/jupytergis/pull/1630) ([@feimpraim](https://github.com/feimpraim), [@mfisher87](https://github.com/mfisher87))
- Document titiler-openeo setup prerequisites in OpenEO example notebook [#1620](https://github.com/geojupyter/jupytergis/pull/1620) ([@arjxn-py](https://github.com/arjxn-py))
- Update jupyter-tiler ndsi example so we lazily visualize the bigger dataset instead [#1606](https://github.com/geojupyter/jupytergis/pull/1606) ([@martinRenou](https://github.com/martinRenou))
- Make the OpenEO notebook example not complain [#1597](https://github.com/geojupyter/jupytergis/pull/1597) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Document installing pre-releases, other install docs improvements [#1584](https://github.com/geojupyter/jupytergis/pull/1584) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Add ORCID for Nakul [#1579](https://github.com/geojupyter/jupytergis/pull/1579) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Fix roads example [#1492](https://github.com/geojupyter/jupytergis/pull/1492) ([@martinRenou](https://github.com/martinRenou))
- Add a glossary [#1491](https://github.com/geojupyter/jupytergis/pull/1491) ([@mfisher87](https://github.com/mfisher87), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@sampottinger](https://github.com/sampottinger))
- Add troubleshooting docs for missing `build_log.json` error during dev setup [#1480](https://github.com/geojupyter/jupytergis/pull/1480) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Add Matthias and Nakul as co-authors [#1467](https://github.com/geojupyter/jupytergis/pull/1467) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py))
- Update download link in tutorial docs for the NYC Roads shapefile layer [#1353](https://github.com/geojupyter/jupytergis/pull/1353) ([@chrislkeller](https://github.com/chrislkeller), [@mfisher87](https://github.com/mfisher87))
- Document guide for authoring JupyterGIS skills for JupyterLite AI [#1333](https://github.com/geojupyter/jupytergis/pull/1333) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch))
- Remove more screenshots from JOSS paper [#1328](https://github.com/geojupyter/jupytergis/pull/1328) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Iterate on JOSS paper [#1327](https://github.com/geojupyter/jupytergis/pull/1327) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Use direct link to contributer guide [#1318](https://github.com/geojupyter/jupytergis/pull/1318) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- chore(deps): bump the gha-dependencies group across 1 directory with 6 updates [#1708](https://github.com/geojupyter/jupytergis/pull/1708) ([@arjxn-py](https://github.com/arjxn-py))
- chore(deps): bump pillow from 12.2.0 to 12.3.0 in /scripts/layer_gallery [#1691](https://github.com/geojupyter/jupytergis/pull/1691) ([@arjxn-py](https://github.com/arjxn-py))
- chore(deps): bump urllib3 from 2.6.3 to 2.7.0 in /scripts/layer_gallery [#1690](https://github.com/geojupyter/jupytergis/pull/1690) ([@arjxn-py](https://github.com/arjxn-py))
- chore(deps): bump shell-quote from 1.8.3 to 1.9.0 [#1588](https://github.com/geojupyter/jupytergis/pull/1588) ([@mfisher87](https://github.com/mfisher87))
- Update nblink to 0.16.0a1 [#1529](https://github.com/geojupyter/jupytergis/pull/1529) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- chore(deps): bump the gha-dependencies group across 1 directory with 6 updates [#1465](https://github.com/geojupyter/jupytergis/pull/1465) ([@mfisher87](https://github.com/mfisher87))
- Bump pillow from 12.1.1 to 12.2.0 in /scripts/layer_gallery [#1387](https://github.com/geojupyter/jupytergis/pull/1387) ([@arjxn-py](https://github.com/arjxn-py))
- Bump the gha-dependencies group with 9 updates [#1378](https://github.com/geojupyter/jupytergis/pull/1378) ([@mfisher87](https://github.com/mfisher87))
- Bump axios from 1.14.0 to 1.15.0 [#1298](https://github.com/geojupyter/jupytergis/pull/1298) ([@mfisher87](https://github.com/mfisher87))
- Bump picomatch from 2.3.1 to 2.3.2 in /ui-tests [#1285](https://github.com/geojupyter/jupytergis/pull/1285) ([@arjxn-py](https://github.com/arjxn-py))
- Fix bot: Wrong yarn being used [#1274](https://github.com/geojupyter/jupytergis/pull/1274) ([@martinRenou](https://github.com/martinRenou))
- Bump handlebars from 4.7.8 to 4.7.9 [#1261](https://github.com/geojupyter/jupytergis/pull/1261) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-04-03&to=2026-08-20&type=c))

@AntoinePrv ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AAntoinePrv+updated%3A2026-04-03..2026-08-20&type=Issues)) | @arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-04-03..2026-08-20&type=Issues)) | @aryankahar31 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aaryankahar31+updated%3A2026-04-03..2026-08-20&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-04-03..2026-08-20&type=Issues)) | @chrislkeller ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Achrislkeller+updated%3A2026-04-03..2026-08-20&type=Issues)) | @claude ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aclaude+updated%3A2026-04-03..2026-08-20&type=Issues)) | @davidbrochart ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2026-04-03..2026-08-20&type=Issues)) | @elifsu-simula ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2026-04-03..2026-08-20&type=Issues)) | @feimpraim ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Afeimpraim+updated%3A2026-04-03..2026-08-20&type=Issues)) | @Gauss-Taylor-Euler ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AGauss-Taylor-Euler+updated%3A2026-04-03..2026-08-20&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-04-03..2026-08-20&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-04-03..2026-08-20&type=Issues)) | @jjerphan ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajjerphan+updated%3A2026-04-03..2026-08-20&type=Issues)) | @jtpio ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajtpio+updated%3A2026-04-03..2026-08-20&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-04-03..2026-08-20&type=Issues)) | @Mary-h86 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMary-h86+updated%3A2026-04-03..2026-08-20&type=Issues)) | @matyasrada ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amatyasrada+updated%3A2026-04-03..2026-08-20&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-04-03..2026-08-20&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-04-03..2026-08-20&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-04-03..2026-08-20&type=Issues)) | @sampottinger ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Asampottinger+updated%3A2026-04-03..2026-08-20&type=Issues)) | @ssnum ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Assnum+updated%3A2026-04-03..2026-08-20&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-04-03..2026-08-20&type=Issues)) | @tanishxdev ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atanishxdev+updated%3A2026-04-03..2026-08-20&type=Issues)) | @tmchow ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atmchow+updated%3A2026-04-03..2026-08-20&type=Issues)) | @vincentsarago ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Avincentsarago+updated%3A2026-04-03..2026-08-20&type=Issues))

## 0.16.0rc4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.0rc3...438c223e7c07ba86e4f7b3aa0611e8bf2776ea70))

### Bugs fixed

- Story mode: Fix code blocks color [#1771](https://github.com/geojupyter/jupytergis/pull/1771) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-19&to=2026-08-19&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-19..2026-08-19&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-19..2026-08-19&type=Issues))

## 0.16.0rc3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.0rc2...7c16fc4171e0c6222fba61afde3e73e6aedb98c7))

### Enhancements made

- Story Maps: Allow setting overlay panel width. Fix panels being too narrow [#1767](https://github.com/geojupyter/jupytergis/pull/1767) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Update combobox to support virtualized lists (and adds Tailwind) [#1724](https://github.com/geojupyter/jupytergis/pull/1724) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Story maps specta view: Fix syntax highlighting for code blocks [#1766](https://github.com/geojupyter/jupytergis/pull/1766) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Story Maps: always show alignment option for map segments [#1763](https://github.com/geojupyter/jupytergis/pull/1763) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Do not bundle jupyterlab packages [#1768](https://github.com/geojupyter/jupytergis/pull/1768) ([@jtpio](https://github.com/jtpio), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-17&to=2026-08-19&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-08-17..2026-08-19&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-08-17..2026-08-19&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-17..2026-08-19&type=Issues)) | @jtpio ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajtpio+updated%3A2026-08-17..2026-08-19&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-17..2026-08-19&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-08-17..2026-08-19&type=Issues))

## 0.16.0rc2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.0rc1...489870718ec0c8d56c7bb4e75399ae78ae6b96ae))

### Bugs fixed

- Story Maps: Removed unused title property, replace it with image caption [#1749](https://github.com/geojupyter/jupytergis/pull/1749) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-17&to=2026-08-17&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-17..2026-08-17&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-17..2026-08-17&type=Issues))

## 0.16.0rc1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/v0.16.0rc0...758a0a2b1cb31cc8450eb6c972e9e0ad34185544))

### Enhancements made

- Story Maps: Add option to align segments [#1756](https://github.com/geojupyter/jupytergis/pull/1756) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Despaghetti transition progress [#1699](https://github.com/geojupyter/jupytergis/pull/1699) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add opacity sliders for markdown segments and story side panel [#1696](https://github.com/geojupyter/jupytergis/pull/1696) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Renaming band to make it work with expressions [#1759](https://github.com/geojupyter/jupytergis/pull/1759) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Remove replaceLayer method [#1758](https://github.com/geojupyter/jupytergis/pull/1758) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Story Maps: Round all corners [#1757](https://github.com/geojupyter/jupytergis/pull/1757) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix blank color map previews by using refs instead of shared canvas ids [#1752](https://github.com/geojupyter/jupytergis/pull/1752) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add `waitForSourceReady` function [#1746](https://github.com/geojupyter/jupytergis/pull/1746) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add default extent when creating new jgis [#1743](https://github.com/geojupyter/jupytergis/pull/1743) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix undo/redo in markdown editor [#1742](https://github.com/geojupyter/jupytergis/pull/1742) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Port the rest of the Specta CSS [#1741](https://github.com/geojupyter/jupytergis/pull/1741) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Fix CI snapshots [#1762](https://github.com/geojupyter/jupytergis/pull/1762) ([@martinRenou](https://github.com/martinRenou))
- Update emscripten-forge channels [#1760](https://github.com/geojupyter/jupytergis/pull/1760) ([@martinRenou](https://github.com/martinRenou))
- Updating examples after adding min/max from symbology [#1739](https://github.com/geojupyter/jupytergis/pull/1739) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-08-11&to=2026-08-17&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-08-11..2026-08-17&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-08-11..2026-08-17&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-08-11..2026-08-17&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-08-11..2026-08-17&type=Issues))

## 0.16.0rc0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-beta.5...3db742f95812ccb2878dc57789120f376530e0de))

### Enhancements made

- Make save_result optional for OpenEO graphs [#1725](https://github.com/geojupyter/jupytergis/pull/1725) ([@arjxn-py](https://github.com/arjxn-py))
- Add `await doc.ready()` in the first cell of the embedded console [#1718](https://github.com/geojupyter/jupytergis/pull/1718) ([@arjxn-py](https://github.com/arjxn-py))
- Better draw ux [#1716](https://github.com/geojupyter/jupytergis/pull/1716) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Warn users about problematic color maps [#1706](https://github.com/geojupyter/jupytergis/pull/1706) ([@ssnum](https://github.com/ssnum), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Set default `nclasses` for some exceptional ColorMaps [#1687](https://github.com/geojupyter/jupytergis/pull/1687) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Add option to set width of markdown content in vertical stories [#1685](https://github.com/geojupyter/jupytergis/pull/1685) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Let vertical stories change animation [#1684](https://github.com/geojupyter/jupytergis/pull/1684) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Update the mobile view for the story editor [#1682](https://github.com/geojupyter/jupytergis/pull/1682) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Add Galata diff report workflow to post snapshot diffs on PRs [#1680](https://github.com/geojupyter/jupytergis/pull/1680) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Add placeholder for empty annotation panel [#1673](https://github.com/geojupyter/jupytergis/pull/1673) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Define the "edit" behavior per layer type in a single place [#1672](https://github.com/geojupyter/jupytergis/pull/1672) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Add field-level ErrorTip and extract shared HoverTip primitive [#1671](https://github.com/geojupyter/jupytergis/pull/1671) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@mfisher87](https://github.com/mfisher87))
- Add reset rotation button [#1667](https://github.com/geojupyter/jupytergis/pull/1667) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))
- Remove the ability to change source in the object properties panel [#1666](https://github.com/geojupyter/jupytergis/pull/1666) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Story refactor [#1649](https://github.com/geojupyter/jupytergis/pull/1649) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Guided tour [#1640](https://github.com/geojupyter/jupytergis/pull/1640) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- add zoom_to option to zoom the map onto a layer [#1632](https://github.com/geojupyter/jupytergis/pull/1632) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Allow custom attributes when drawing features [#1616](https://github.com/geojupyter/jupytergis/pull/1616) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Move the opacity slider to the layer item in the Layers panel [#1612](https://github.com/geojupyter/jupytergis/pull/1612) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add a google maps style GPS location indicator [#1541](https://github.com/geojupyter/jupytergis/pull/1541) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Calculate and Adding min/max in symbology [#1524](https://github.com/geojupyter/jupytergis/pull/1524) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Keep notification toasts above JupyterLab modal dialogs [#1722](https://github.com/geojupyter/jupytergis/pull/1722) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Remove hard coded band count [#1711](https://github.com/geojupyter/jupytergis/pull/1711) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Make Alpha band transparent [#1710](https://github.com/geojupyter/jupytergis/pull/1710) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Collect JPEG snapshot diffs in Galata diff report [#1695](https://github.com/geojupyter/jupytergis/pull/1695) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix markdown scrolling [#1679](https://github.com/geojupyter/jupytergis/pull/1679) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Add explicit `sniffio` dependency to `tiler` optional group to restore functionality [#1677](https://github.com/geojupyter/jupytergis/pull/1677) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Open the OpenEO process graph directly instead of via Layer Properties [#1656](https://github.com/geojupyter/jupytergis/pull/1656) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Unpress the add layer toolbar button when closing submenu [#1655](https://github.com/geojupyter/jupytergis/pull/1655) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Reduce radius of circle highlight style [#1641](https://github.com/geojupyter/jupytergis/pull/1641) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- let clicks pass through the story map scroll overlay [#1639](https://github.com/geojupyter/jupytergis/pull/1639) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Renaming `to_py()` -> `_to_dict()` [#1508](https://github.com/geojupyter/jupytergis/pull/1508) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Checkout repo in releaser actions to correctly install pnpm in `base-setup` step [#1734](https://github.com/geojupyter/jupytergis/pull/1734) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Handle pnpm installation properly in releaser [#1733](https://github.com/geojupyter/jupytergis/pull/1733) ([@martinRenou](https://github.com/martinRenou))
- Releaser script try to find pnpm binary [#1732](https://github.com/geojupyter/jupytergis/pull/1732) ([@martinRenou](https://github.com/martinRenou))
- Installing pnpm in bump-version script [#1731](https://github.com/geojupyter/jupytergis/pull/1731) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Rename `colorRamp` to `colorMap` [#1727](https://github.com/geojupyter/jupytergis/pull/1727) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Reduce dependabot autoupdate frequency to quarterly (matching pre-commit) [#1714](https://github.com/geojupyter/jupytergis/pull/1714) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Resolve zizmor `ref-version-mismatch` errors [#1712](https://github.com/geojupyter/jupytergis/pull/1712) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Migrate labextension build to @jupyter/builder [#1701](https://github.com/geojupyter/jupytergis/pull/1701) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@mfisher87](https://github.com/mfisher87))
- Remove Sphinx warning suppression [#1694](https://github.com/geojupyter/jupytergis/pull/1694) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Remove `ColorRampControls` and `ModeSelectRow` dead code files. [#1688](https://github.com/geojupyter/jupytergis/pull/1688) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Switch from jlpm to pnpm [#1683](https://github.com/geojupyter/jupytergis/pull/1683) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Rename feature-level 'properties' to 'attributes' [#1670](https://github.com/geojupyter/jupytergis/pull/1670) ([@ssnum](https://github.com/ssnum), [@arjxn-py](https://github.com/arjxn-py), [@nakul-py](https://github.com/nakul-py))
- Fixup snapshots [#1669](https://github.com/geojupyter/jupytergis/pull/1669) ([@mfisher87](https://github.com/mfisher87), [@benjaminszeghy](https://github.com/benjaminszeghy), [@nakul-py](https://github.com/nakul-py))
- Remove unused function [#1645](https://github.com/geojupyter/jupytergis/pull/1645) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Remove object properties tab from right panel [#1644](https://github.com/geojupyter/jupytergis/pull/1644) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Rename symbology `channels` to `encodings` [#1643](https://github.com/geojupyter/jupytergis/pull/1643) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add Python typechecking with mypy [#1617](https://github.com/geojupyter/jupytergis/pull/1617) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))

### Documentation improvements

- Fix syntax bib [#1730](https://github.com/geojupyter/jupytergis/pull/1730) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Fix bib syntax [#1729](https://github.com/geojupyter/jupytergis/pull/1729) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Apply JupyterGIS paper review [#1709](https://github.com/geojupyter/jupytergis/pull/1709) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Remove rogue blank line from docs [#1693](https://github.com/geojupyter/jupytergis/pull/1693) ([@mfisher87](https://github.com/mfisher87))
- Fixup crowded top navigation bar [#1692](https://github.com/geojupyter/jupytergis/pull/1692) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))
- Add await doc.ready() to ensure GISDocument is ready [#1678](https://github.com/geojupyter/jupytergis/pull/1678) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Suppress warnings to fix RTD [#1674](https://github.com/geojupyter/jupytergis/pull/1674) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- change jupyter lite note in the docs to be more broad [#1651](https://github.com/geojupyter/jupytergis/pull/1651) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@arjxn-py](https://github.com/arjxn-py))
- docs: add dev-environment context to contributor guide (closes #580) [#1630](https://github.com/geojupyter/jupytergis/pull/1630) ([@feimpraim](https://github.com/feimpraim), [@mfisher87](https://github.com/mfisher87))

### Other merged PRs

- chore(deps): bump the gha-dependencies group across 1 directory with 6 updates [#1708](https://github.com/geojupyter/jupytergis/pull/1708) ([@arjxn-py](https://github.com/arjxn-py))
- chore(deps): bump pillow from 12.2.0 to 12.3.0 in /scripts/layer_gallery [#1691](https://github.com/geojupyter/jupytergis/pull/1691) ([@arjxn-py](https://github.com/arjxn-py))
- chore(deps): bump urllib3 from 2.6.3 to 2.7.0 in /scripts/layer_gallery [#1690](https://github.com/geojupyter/jupytergis/pull/1690) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-07-15&to=2026-08-11&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-07-15..2026-08-11&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-07-15..2026-08-11&type=Issues)) | @feimpraim ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Afeimpraim+updated%3A2026-07-15..2026-08-11&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-07-15..2026-08-11&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-07-15..2026-08-11&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-07-15..2026-08-11&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-07-15..2026-08-11&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-07-15..2026-08-11&type=Issues)) | @ssnum ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Assnum+updated%3A2026-07-15..2026-08-11&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-07-15..2026-08-11&type=Issues))

## 0.16.0b5

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-beta.4...329629cec004c9cdda6bbc36a11b480a56de5e03))

### Enhancements made

- Add shared ErrorBanner component for inline UI errors [#1628](https://github.com/geojupyter/jupytergis/pull/1628) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Support Jupyter notebook style attachments for story segments [#1625](https://github.com/geojupyter/jupytergis/pull/1625) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Use IUrlResolverFactory to support local images in lite [#1635](https://github.com/geojupyter/jupytergis/pull/1635) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-07-15&to=2026-07-15&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-07-15..2026-07-15&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-07-15..2026-07-15&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-07-15..2026-07-15&type=Issues))

## 0.16.0b4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-beta.3...801b136ccc9eaf6b7ac8b9502b09498c75b8047f))

### Enhancements made

- Support local images in markdown [#1624](https://github.com/geojupyter/jupytergis/pull/1624) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Expression Functions and Constants Auto Completion in CodeMirror [#1623](https://github.com/geojupyter/jupytergis/pull/1623) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add a setting to control gap between markdown segments. [#1621](https://github.com/geojupyter/jupytergis/pull/1621) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Move Object Property Form to Dialog [#1590](https://github.com/geojupyter/jupytergis/pull/1590) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Fixup ambiguously named generated types [#1622](https://github.com/geojupyter/jupytergis/pull/1622) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Prevent Enter from closing dialogs with editor fields [#1619](https://github.com/geojupyter/jupytergis/pull/1619) ([@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Remove unused setup.py files [#1618](https://github.com/geojupyter/jupytergis/pull/1618) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py), [@nakul-py](https://github.com/nakul-py))
- bump `vega2ol` and `py2vega-ts`. [#1615](https://github.com/geojupyter/jupytergis/pull/1615) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Update JupyterGIS version in nblink [#1614](https://github.com/geojupyter/jupytergis/pull/1614) ([@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Document titiler-openeo setup prerequisites in OpenEO example notebook [#1620](https://github.com/geojupyter/jupytergis/pull/1620) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-07-10&to=2026-07-15&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-07-10..2026-07-15&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-07-10..2026-07-15&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-07-10..2026-07-15&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-07-10..2026-07-15&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-07-10..2026-07-15&type=Issues))

## 0.16.0b3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-beta.2...d8f5ec3c341ffbda202d03e59c39abfab03a44f5))

### Enhancements made

- Make annotations a top level attribute of the document schema [#1604](https://github.com/geojupyter/jupytergis/pull/1604) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Remeasure markdown panes after images load [#1610](https://github.com/geojupyter/jupytergis/pull/1610) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix filters ui-test for live-apply "when" clause [#1605](https://github.com/geojupyter/jupytergis/pull/1605) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- stop empty `spatial_extent` from blocking graph editing [#1603](https://github.com/geojupyter/jupytergis/pull/1603) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add logic to await for the JGIS document to be ready. [#1528](https://github.com/geojupyter/jupytergis/pull/1528) ([@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Update releaser [#1613](https://github.com/geojupyter/jupytergis/pull/1613) ([@martinRenou](https://github.com/martinRenou))
- Add xeus-python dependency in bot run [#1611](https://github.com/geojupyter/jupytergis/pull/1611) ([@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Update jupyter-tiler ndsi example so we lazily visualize the bigger dataset instead [#1606](https://github.com/geojupyter/jupytergis/pull/1606) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-07-08&to=2026-07-10&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-07-08..2026-07-10&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-07-08..2026-07-10&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-07-08..2026-07-10&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-07-08..2026-07-10&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-07-08..2026-07-10&type=Issues))

## 0.16.0b2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-beta.1...5992a11b1fee685e7678572789aa1726e2cbb6b8))

### Enhancements made

- Make grammar symbology "when" conditions apply live [#1587](https://github.com/geojupyter/jupytergis/pull/1587) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix saving of the story map in Lite [#1602](https://github.com/geojupyter/jupytergis/pull/1602) ([@martinRenou](https://github.com/martinRenou))
- Allow title editing for markdown segments [#1600](https://github.com/geojupyter/jupytergis/pull/1600) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix context menus when JupyterGIS view is embedded in the Notebook [#1595](https://github.com/geojupyter/jupytergis/pull/1595) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Make the OpenEO notebook example not complain [#1597](https://github.com/geojupyter/jupytergis/pull/1597) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))

### Other merged PRs

- chore(deps): bump shell-quote from 1.8.3 to 1.9.0 [#1588](https://github.com/geojupyter/jupytergis/pull/1588) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-07-07&to=2026-07-08&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-07-07..2026-07-08&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-07-07..2026-07-08&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-07-07..2026-07-08&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-07-07..2026-07-08&type=Issues))

## 0.16.0b1

No merged PRs

## 0.16.0b0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-alpha.5...ee7d292c7e32ec52d9fa160490aa98180ed6f6ea))

### Enhancements made

- Python Expression support for UI [#1582](https://github.com/geojupyter/jupytergis/pull/1582) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Use JupyterLab Codemirror editor for story markdown [#1573](https://github.com/geojupyter/jupytergis/pull/1573) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Block QGIS unsupported features in the Python API [#1572](https://github.com/geojupyter/jupytergis/pull/1572) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix symbology support for ShapeFiles and GeoParquets [#1583](https://github.com/geojupyter/jupytergis/pull/1583) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))

### Maintenance and upkeep improvements

- Upgrade maintainer-tools to v0.34.2 [#1580](https://github.com/geojupyter/jupytergis/pull/1580) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Document installing pre-releases, other install docs improvements [#1584](https://github.com/geojupyter/jupytergis/pull/1584) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Add ORCID for Nakul [#1579](https://github.com/geojupyter/jupytergis/pull/1579) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-07-02&to=2026-07-07&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-07-02..2026-07-07&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-07-02..2026-07-07&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-07-02..2026-07-07&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-07-02..2026-07-07&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-07-02..2026-07-07&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-07-02..2026-07-07&type=Issues))

## 0.16.0a5

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-alpha.4...bc91104a632c2a38d2d462d35696782b1c03e261))

### Enhancements made

- Fix story previews in multiple tabs [#1569](https://github.com/geojupyter/jupytergis/pull/1569) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Disable UI Features for QGIS file editing [#1567](https://github.com/geojupyter/jupytergis/pull/1567) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Add legend for Vega Expression [#1564](https://github.com/geojupyter/jupytergis/pull/1564) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Add projection parameter to tiffs [#1576](https://github.com/geojupyter/jupytergis/pull/1576) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Dispose underlying GIS model to fix multiple cursors [#1575](https://github.com/geojupyter/jupytergis/pull/1575) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Remove video layers [#1563](https://github.com/geojupyter/jupytergis/pull/1563) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-06-26&to=2026-07-02&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-06-26..2026-07-02&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-06-26..2026-07-02&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-06-26..2026-07-02&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-06-26..2026-07-02&type=Issues))

## 0.16.0a4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-alpha.3...551f2f3bccb0371a7ae67165068578bf1e63261b))

### Enhancements made

- Make story segments reorderable [#1560](https://github.com/geojupyter/jupytergis/pull/1560) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Improve Vega Expressions UI [#1559](https://github.com/geojupyter/jupytergis/pull/1559) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add in-lab story presentation previews [#1557](https://github.com/geojupyter/jupytergis/pull/1557) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Reuseable help component [#1549](https://github.com/geojupyter/jupytergis/pull/1549) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Adjust panel toggle icon [#1499](https://github.com/geojupyter/jupytergis/pull/1499) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Updated QGIS import/export after Symbology Overhaul [#1482](https://github.com/geojupyter/jupytergis/pull/1482) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Adding Vega, Python expressions support [#1319](https://github.com/geojupyter/jupytergis/pull/1319) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Ensure that `InfoTip` tooltips render on top of dialogs [#1551](https://github.com/geojupyter/jupytergis/pull/1551) ([@benjaminszeghy](https://github.com/benjaminszeghy), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Bump jupytergis version in nblink [#1548](https://github.com/geojupyter/jupytergis/pull/1548) ([@martinRenou](https://github.com/martinRenou))
- Revert "Fix CI missing qt dep" -- the upstream problem is fixed [#1547](https://github.com/geojupyter/jupytergis/pull/1547) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-06-23&to=2026-06-26&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-06-23..2026-06-26&type=Issues)) | @benjaminszeghy ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abenjaminszeghy+updated%3A2026-06-23..2026-06-26&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-06-23..2026-06-26&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-06-23..2026-06-26&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-06-23..2026-06-26&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-06-23..2026-06-26&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-06-23..2026-06-26&type=Issues))

## 0.16.0a3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-alpha.2...926a83efc6140f9832cbec0edcb80d7da74b771b))

### Enhancements made

- Create a story editor dialog [#1540](https://github.com/geojupyter/jupytergis/pull/1540) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Add GeoZarr Support [#1400](https://github.com/geojupyter/jupytergis/pull/1400) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@vincentsarago](https://github.com/vincentsarago))

### Bugs fixed

- Bottom merged panel resizing with React hooks. [#1526](https://github.com/geojupyter/jupytergis/pull/1526) ([@nakul-py](https://github.com/nakul-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Remove Some dead code [#1544](https://github.com/geojupyter/jupytergis/pull/1544) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- nblink: Install pydantic with mamba + bump jupytergis [#1539](https://github.com/geojupyter/jupytergis/pull/1539) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-06-19&to=2026-06-23&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-06-19..2026-06-23&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-06-19..2026-06-23&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-06-19..2026-06-23&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-06-19..2026-06-23&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-06-19..2026-06-23&type=Issues)) | @vincentsarago ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Avincentsarago+updated%3A2026-06-19..2026-06-23&type=Issues))

## 0.16.0a2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-alpha.1...247fc2be93ecf732398a509922864657f39f7956))

### Enhancements made

- Expose grammar of graphics symbology to the Python API [#1420](https://github.com/geojupyter/jupytergis/pull/1420) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Extended OpenEO layer support [#1409](https://github.com/geojupyter/jupytergis/pull/1409) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Update latest jupyter-ydoc + JupyterLab + Galata [#1538](https://github.com/geojupyter/jupytergis/pull/1538) ([@nakul-py](https://github.com/nakul-py), [@davidbrochart](https://github.com/davidbrochart), [@martinRenou](https://github.com/martinRenou))
- Upgrade minimum supported version of jupyter-tiler [#1536](https://github.com/geojupyter/jupytergis/pull/1536) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Fix CI missing qt dep [#1534](https://github.com/geojupyter/jupytergis/pull/1534) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add Sam Pottinger citation [#1523](https://github.com/geojupyter/jupytergis/pull/1523) ([@mfisher87](https://github.com/mfisher87))
- Rename color ramp terminology to color map [#1518](https://github.com/geojupyter/jupytergis/pull/1518) ([@tanishxdev](https://github.com/tanishxdev), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))

### Other merged PRs

- Update nblink to 0.16.0a1 [#1529](https://github.com/geojupyter/jupytergis/pull/1529) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-06-15&to=2026-06-19&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-06-15..2026-06-19&type=Issues)) | @davidbrochart ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2026-06-15..2026-06-19&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-06-15..2026-06-19&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-06-15..2026-06-19&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-06-15..2026-06-19&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-06-15..2026-06-19&type=Issues)) | @tanishxdev ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atanishxdev+updated%3A2026-06-15..2026-06-19&type=Issues))

## 0.16.0a1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.16.0-alpha.0...1cc7935a7f40f1a38b7d1abb23527f8d706e0188))

### Enhancements made

- Differentiate symbology mappings as distinct "cards" [#1517](https://github.com/geojupyter/jupytergis/pull/1517) ([@mfisher87](https://github.com/mfisher87), [@MMesch](https://github.com/MMesch))
- Add navbar to vertical scroll stories [#1497](https://github.com/geojupyter/jupytergis/pull/1497) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Categorical symbology: classify null/missing values, default to categorical palette [#1489](https://github.com/geojupyter/jupytergis/pull/1489) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add missing layer type icons in layers panel [#1487](https://github.com/geojupyter/jupytergis/pull/1487) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Enable reordering symbology rules and layers; top-to-bottom mobile UI for symbology; symbology UI harmonization [#1486](https://github.com/geojupyter/jupytergis/pull/1486) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Fix mobile bottom sheet breakpoint and layout [#1485](https://github.com/geojupyter/jupytergis/pull/1485) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Show layer name in symbology dialog title [#1484](https://github.com/geojupyter/jupytergis/pull/1484) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Update nblink lock using latest alpha [#1474](https://github.com/geojupyter/jupytergis/pull/1474) ([@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Expand documentation gallery with showcase screenshots [#1470](https://github.com/geojupyter/jupytergis/pull/1470) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Add mobile view for vertical scroll stories [#1463](https://github.com/geojupyter/jupytergis/pull/1463) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix: sharedModel.source should be a string, not JSON [#1520](https://github.com/geojupyter/jupytergis/pull/1520) ([@martinRenou](https://github.com/martinRenou))
- Fix About page comparison accuracy [#1468](https://github.com/geojupyter/jupytergis/pull/1468) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Fix broken binder build [#1506](https://github.com/geojupyter/jupytergis/pull/1506) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Remove `HeatmapLayer` concept from codebase [#1503](https://github.com/geojupyter/jupytergis/pull/1503) ([@nakul-py](https://github.com/nakul-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix bot [#1494](https://github.com/geojupyter/jupytergis/pull/1494) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix galata bot [#1493](https://github.com/geojupyter/jupytergis/pull/1493) ([@martinRenou](https://github.com/martinRenou))
- ci: Relax micromamba specifications [#1483](https://github.com/geojupyter/jupytergis/pull/1483) ([@jjerphan](https://github.com/jjerphan), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix CI: Pin micromamba [#1473](https://github.com/geojupyter/jupytergis/pull/1473) ([@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Fix roads example [#1492](https://github.com/geojupyter/jupytergis/pull/1492) ([@martinRenou](https://github.com/martinRenou))
- Add a glossary [#1491](https://github.com/geojupyter/jupytergis/pull/1491) ([@mfisher87](https://github.com/mfisher87), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@sampottinger](https://github.com/sampottinger))
- Add troubleshooting docs for missing `build_log.json` error during dev setup [#1480](https://github.com/geojupyter/jupytergis/pull/1480) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- chore(deps): bump the gha-dependencies group across 1 directory with 6 updates [#1465](https://github.com/geojupyter/jupytergis/pull/1465) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-06-03&to=2026-06-15&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-06-03..2026-06-15&type=Issues)) | @jjerphan ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajjerphan+updated%3A2026-06-03..2026-06-15&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-06-03..2026-06-15&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-06-03..2026-06-15&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-06-03..2026-06-15&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-06-03..2026-06-15&type=Issues)) | @sampottinger ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Asampottinger+updated%3A2026-06-03..2026-06-15&type=Issues))

## 0.16.0a0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.15.0...db68d54a89fd51cc07fa1416c7913680a26c53fc))

### Enhancements made

- Symbology panel UI update [#1469](https://github.com/geojupyter/jupytergis/pull/1469) ([@gjmooney](https://github.com/gjmooney), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Add a blog-like specta presentation mode [#1455](https://github.com/geojupyter/jupytergis/pull/1455) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Raster clipping from vector [#1451](https://github.com/geojupyter/jupytergis/pull/1451) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- fix: remove implicit autozoom on layer add [#1450](https://github.com/geojupyter/jupytergis/pull/1450) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Docs revamp: structure, theme, gallery, build guide [#1443](https://github.com/geojupyter/jupytergis/pull/1443) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- chore: Bump yjs-widgets [#1439](https://github.com/geojupyter/jupytergis/pull/1439) ([@AntoinePrv](https://github.com/AntoinePrv), [@martinRenou](https://github.com/martinRenou))
- refactor: move formbuilder/ to shared/formbuilder/ and rename types/ to typings/ [#1431](https://github.com/geojupyter/jupytergis/pull/1431) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: layer gallery takes full width and uses 2-column grid on mobile [#1429](https://github.com/geojupyter/jupytergis/pull/1429) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: symbology panel takes full width and stacks fields on mobile [#1428](https://github.com/geojupyter/jupytergis/pull/1428) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- test: add real OL runtime tests for expression parsing and evaluation [#1423](https://github.com/geojupyter/jupytergis/pull/1423) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- feat: add more-options button to layer/group rows for mobile context menu [#1403](https://github.com/geojupyter/jupytergis/pull/1403) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Progress Notification for All Processing Commands [#1402](https://github.com/geojupyter/jupytergis/pull/1402) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Processing: raster clipping by bounding box [#1398](https://github.com/geojupyter/jupytergis/pull/1398) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Processing: clip vector layer by vector cutline [#1395](https://github.com/geojupyter/jupytergis/pull/1395) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: Grammar symbology panel [#1390](https://github.com/geojupyter/jupytergis/pull/1390) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Clickable Legends Area [#1388](https://github.com/geojupyter/jupytergis/pull/1388) ([@arjxn-py](https://github.com/arjxn-py))
- Expanded legends by default [#1385](https://github.com/geojupyter/jupytergis/pull/1385) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Let lint handle no unused vars [#1372](https://github.com/geojupyter/jupytergis/pull/1372) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Rename `WebGlLayer` to `GeoTiffLayer` [#1371](https://github.com/geojupyter/jupytergis/pull/1371) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add identify panel based GeoJSON feature editing and map floaters [#1368](https://github.com/geojupyter/jupytergis/pull/1368) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Add URL parameters dict argument to add_raster_layer [#1350](https://github.com/geojupyter/jupytergis/pull/1350) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py))
- Enable server-side geoprocessing [#1349](https://github.com/geojupyter/jupytergis/pull/1349) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add `add_data_array_layer` method to `GISDocument` API (`jupyter-tiler` as extra dep) [#1347](https://github.com/geojupyter/jupytergis/pull/1347) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Split awareness updates into field-specific model signals [#1343](https://github.com/geojupyter/jupytergis/pull/1343) ([@gjmooney](https://github.com/gjmooney), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Raise Jest config to make tests work in schema dir [#1342](https://github.com/geojupyter/jupytergis/pull/1342) ([@gjmooney](https://github.com/gjmooney), [@MMesch](https://github.com/MMesch))
- feat: migration infrastructure + initial v0.5 to v0.6 step [#1341](https://github.com/geojupyter/jupytergis/pull/1341) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- feat(test): JS unit test infrastructure + fix graduated symbology gradient stops [#1331](https://github.com/geojupyter/jupytergis/pull/1331) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney))
- Create and edit vector layers: Part 2: The Reckoning [#1322](https://github.com/geojupyter/jupytergis/pull/1322) ([@gjmooney](https://github.com/gjmooney), [@HaudinFlorence](https://github.com/HaudinFlorence), [@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Use Vector Image Layer [#1316](https://github.com/geojupyter/jupytergis/pull/1316) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: per-session panel toggle with StateDB persistence [#1300](https://github.com/geojupyter/jupytergis/pull/1300) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Improve layer gallery contributor experience [#1290](https://github.com/geojupyter/jupytergis/pull/1290) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- OpenEO Process graph layers [#1287](https://github.com/geojupyter/jupytergis/pull/1287) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- feat: mobile bottom sheet with MergedPanel [#1282](https://github.com/geojupyter/jupytergis/pull/1282) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- Decouple our internal symbology expression from OpenLayers [#1268](https://github.com/geojupyter/jupytergis/pull/1268) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- `getColorMap` as an parent method [#1267](https://github.com/geojupyter/jupytergis/pull/1267) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Wire notebook GIS widget to shared Y doc awareness [#1246](https://github.com/geojupyter/jupytergis/pull/1246) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Add proxy support and HTTP header forwarding for vector tile requests [#1244](https://github.com/geojupyter/jupytergis/pull/1244) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- refactor: move console, identify, and annotations to features/ [#1243](https://github.com/geojupyter/jupytergis/pull/1243) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Apply Graduated Symbology from Python API [#1208](https://github.com/geojupyter/jupytergis/pull/1208) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@Mary-h86](https://github.com/Mary-h86), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add GeoPackage data format [#1190](https://github.com/geojupyter/jupytergis/pull/1190) ([@arjxn-py](https://github.com/arjxn-py), [@elifsu-simula](https://github.com/elifsu-simula), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- fix: pin react-draggable to 4.5.0 [#1457](https://github.com/geojupyter/jupytergis/pull/1457) ([@MMesch](https://github.com/MMesch), [@gjmooney](https://github.com/gjmooney))
- fix: reduce identify hit tolerance from 5 to 3 pixels [#1454](https://github.com/geojupyter/jupytergis/pull/1454) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- fix: append trailing newline when saving jGIS files [#1453](https://github.com/geojupyter/jupytergis/pull/1453) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: mobile bottom sheet collapses to pill-only minimum [#1436](https://github.com/geojupyter/jupytergis/pull/1436) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: upgrade license-webpack-plugin to ^4.0.0 to support webpack 5.107+ [#1432](https://github.com/geojupyter/jupytergis/pull/1432) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- fix: categorical color maps now cycle correctly through D3 palettes [#1427](https://github.com/geojupyter/jupytergis/pull/1427) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- fix: marker tool no longer auto-zooms to maximum zoom level [#1426](https://github.com/geojupyter/jupytergis/pull/1426) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- fix: identify no longer shrinks circle on Grammar vector layers [#1425](https://github.com/geojupyter/jupytergis/pull/1425) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Enable selection-dependent commands on project open [#1384](https://github.com/geojupyter/jupytergis/pull/1384) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Fix legend toggle button shifting layer items in panel [#1379](https://github.com/geojupyter/jupytergis/pull/1379) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- More snapshot regression fix [#1370](https://github.com/geojupyter/jupytergis/pull/1370) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix snapshot regression [#1369](https://github.com/geojupyter/jupytergis/pull/1369) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix buffer form opening [#1367](https://github.com/geojupyter/jupytergis/pull/1367) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- fix: categorized symbology on VectorTile sources [#1363](https://github.com/geojupyter/jupytergis/pull/1363) ([@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Conditionally render TemporalSlider [#1351](https://github.com/geojupyter/jupytergis/pull/1351) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch))
- Consistent Toolbar buttons color [#1332](https://github.com/geojupyter/jupytergis/pull/1332) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Add helper to pass color expression with python api [#1329](https://github.com/geojupyter/jupytergis/pull/1329) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch), [@nakul-py](https://github.com/nakul-py))
- Bugfix: `symbologyState` incorrectly initialized as `undefined` [#1326](https://github.com/geojupyter/jupytergis/pull/1326) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- docs(examples): open existing france_hiking project instead of creating one [#1324](https://github.com/geojupyter/jupytergis/pull/1324) ([@tmchow](https://github.com/tmchow), [@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- fix: update VectorTile proxy loader for OpenLayers 10.9.0 [#1317](https://github.com/geojupyter/jupytergis/pull/1317) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move dialogs to feature directories; fix: process/dissolve quits instantly [#1308](https://github.com/geojupyter/jupytergis/pull/1308) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- fix macrostrat raster url [#1306](https://github.com/geojupyter/jupytergis/pull/1306) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: temporal controller visibility based on layer selection [#1305](https://github.com/geojupyter/jupytergis/pull/1305) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- fix: make left panel draggable; align structure with right panel [#1301](https://github.com/geojupyter/jupytergis/pull/1301) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Fix Add Story Segment bug [#1275](https://github.com/geojupyter/jupytergis/pull/1275) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- refactor/fix: move processing, stac-browser to features/ and toolbar to workspace/. Fix bug with processing command. [#1258](https://github.com/geojupyter/jupytergis/pull/1258) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Exclude Categorical Colormaps for Heatmap symbology [#1242](https://github.com/geojupyter/jupytergis/pull/1242) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- fix: Update lockfile for react-draggable pin [#1461](https://github.com/geojupyter/jupytergis/pull/1461) ([@mfisher87](https://github.com/mfisher87))
- refactor: extract identify highlight utilities from mainView [#1447](https://github.com/geojupyter/jupytergis/pull/1447) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Fix import [#1434](https://github.com/geojupyter/jupytergis/pull/1434) ([@martinRenou](https://github.com/martinRenou))
- Refactor schemas for symbology [#1414](https://github.com/geojupyter/jupytergis/pull/1414) ([@martinRenou](https://github.com/martinRenou), [@MMesch](https://github.com/MMesch), [@mfisher87](https://github.com/mfisher87))
- Add jupyter-collaboration cache files to .gitignore [#1413](https://github.com/geojupyter/jupytergis/pull/1413) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Upgrade jupyter-releaser action to fix broken release workflows [#1408](https://github.com/geojupyter/jupytergis/pull/1408) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Update Geopackage URL in unit tests [#1406](https://github.com/geojupyter/jupytergis/pull/1406) ([@arjxn-py](https://github.com/arjxn-py))
- Downgrade maintainer tools version [#1386](https://github.com/geojupyter/jupytergis/pull/1386) ([@arjxn-py](https://github.com/arjxn-py))
- Improve GHA job/workflow names for readability [#1375](https://github.com/geojupyter/jupytergis/pull/1375) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Add nbstripout pre-commit hook [#1374](https://github.com/geojupyter/jupytergis/pull/1374) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Enable a large number of linter rules and apply autofixes [#1360](https://github.com/geojupyter/jupytergis/pull/1360) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Drop support for Python 3.10 & 3.11 [#1359](https://github.com/geojupyter/jupytergis/pull/1359) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Fix build errors introduced by #1290, do a bit of cleanup [#1346](https://github.com/geojupyter/jupytergis/pull/1346) ([@mfisher87](https://github.com/mfisher87), [@gjmooney](https://github.com/gjmooney))
- ci: speed up workflows [#1340](https://github.com/geojupyter/jupytergis/pull/1340) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- refactor: move menus.ts and widget.ts to workspace/ [#1336](https://github.com/geojupyter/jupytergis/pull/1336) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move processing forms to features/processing/forms/ [#1335](https://github.com/geojupyter/jupytergis/pull/1335) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move layer/source forms to features/layers/forms [#1314](https://github.com/geojupyter/jupytergis/pull/1314) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- refactor: move store.ts to shared/store.ts [#1313](https://github.com/geojupyter/jupytergis/pull/1313) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Pin Bot Version [#1311](https://github.com/geojupyter/jupytergis/pull/1311) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- refactor: move icons to shared. [#1310](https://github.com/geojupyter/jupytergis/pull/1310) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move layerCreationFormDialog to features/layers [#1309](https://github.com/geojupyter/jupytergis/pull/1309) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- UI Test for graduated lines [#1307](https://github.com/geojupyter/jupytergis/pull/1307) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Revert "update snapshot action version in workflows temporarily" [#1297](https://github.com/geojupyter/jupytergis/pull/1297) ([@arjxn-py](https://github.com/arjxn-py))
- update snapshot action version in workflows temporarily [#1296](https://github.com/geojupyter/jupytergis/pull/1296) ([@arjxn-py](https://github.com/arjxn-py))
- Notebook.link lock update [#1295](https://github.com/geojupyter/jupytergis/pull/1295) ([@martinRenou](https://github.com/martinRenou), [@arjxn-py](https://github.com/arjxn-py))
- Extract hardcoded & .txt dependencies to pep735 dependency groups [#1291](https://github.com/geojupyter/jupytergis/pull/1291) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Disable pre-commit autofixes on PRs [#1289](https://github.com/geojupyter/jupytergis/pull/1289) ([@mfisher87](https://github.com/mfisher87), [@gjmooney](https://github.com/gjmooney))
- Enable autofixable pyflakes & isort lint rulesets [#1288](https://github.com/geojupyter/jupytergis/pull/1288) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- refactor: useRightPanelOptions uses callbacks instead of owning curTab [#1280](https://github.com/geojupyter/jupytergis/pull/1280) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: extract panel logic in hooks and TabbedPanel component [#1277](https://github.com/geojupyter/jupytergis/pull/1277) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move layer-browser and symbology to features/ [#1276](https://github.com/geojupyter/jupytergis/pull/1276) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- refactor: move filter, story, objectproperties to features/ and panelview to workspace/panels/ [#1272](https://github.com/geojupyter/jupytergis/pull/1272) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- Update `nodejs` to LTS(24) [#1270](https://github.com/geojupyter/jupytergis/pull/1270) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix linter false positive & improve workflow UX [#1266](https://github.com/geojupyter/jupytergis/pull/1266) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Extract independent test workflows from build workflow [#1265](https://github.com/geojupyter/jupytergis/pull/1265) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- Apply linter autofixes [#1263](https://github.com/geojupyter/jupytergis/pull/1263) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py))
- fix(types): replace `any` types in FilterRow with proper types [#1262](https://github.com/geojupyter/jupytergis/pull/1262) ([@tmchow](https://github.com/tmchow), [@claude](https://github.com/claude), [@mfisher87](https://github.com/mfisher87))
- refactor: move statusbar to workspace/statusbar [#1256](https://github.com/geojupyter/jupytergis/pull/1256) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Add Matthias and Nakul as co-authors [#1467](https://github.com/geojupyter/jupytergis/pull/1467) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@arjxn-py](https://github.com/arjxn-py))
- Update download link in tutorial docs for the NYC Roads shapefile layer [#1353](https://github.com/geojupyter/jupytergis/pull/1353) ([@chrislkeller](https://github.com/chrislkeller), [@mfisher87](https://github.com/mfisher87))
- Document guide for authoring JupyterGIS skills for JupyterLite AI [#1333](https://github.com/geojupyter/jupytergis/pull/1333) ([@arjxn-py](https://github.com/arjxn-py), [@MMesch](https://github.com/MMesch))
- Remove more screenshots from JOSS paper [#1328](https://github.com/geojupyter/jupytergis/pull/1328) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Iterate on JOSS paper [#1327](https://github.com/geojupyter/jupytergis/pull/1327) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Use direct link to contributer guide [#1318](https://github.com/geojupyter/jupytergis/pull/1318) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- Bump pillow from 12.1.1 to 12.2.0 in /scripts/layer_gallery [#1387](https://github.com/geojupyter/jupytergis/pull/1387) ([@arjxn-py](https://github.com/arjxn-py))
- Bump the gha-dependencies group with 9 updates [#1378](https://github.com/geojupyter/jupytergis/pull/1378) ([@mfisher87](https://github.com/mfisher87))
- Bump axios from 1.14.0 to 1.15.0 [#1298](https://github.com/geojupyter/jupytergis/pull/1298) ([@mfisher87](https://github.com/mfisher87))
- Bump picomatch from 2.3.1 to 2.3.2 in /ui-tests [#1285](https://github.com/geojupyter/jupytergis/pull/1285) ([@arjxn-py](https://github.com/arjxn-py))
- Fix bot: Wrong yarn being used [#1274](https://github.com/geojupyter/jupytergis/pull/1274) ([@martinRenou](https://github.com/martinRenou))
- Bump handlebars from 4.7.8 to 4.7.9 [#1261](https://github.com/geojupyter/jupytergis/pull/1261) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-04-03&to=2026-06-03&type=c))

@AntoinePrv ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AAntoinePrv+updated%3A2026-04-03..2026-06-03&type=Issues)) | @arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-04-03..2026-06-03&type=Issues)) | @chrislkeller ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Achrislkeller+updated%3A2026-04-03..2026-06-03&type=Issues)) | @claude ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aclaude+updated%3A2026-04-03..2026-06-03&type=Issues)) | @elifsu-simula ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2026-04-03..2026-06-03&type=Issues)) | @Gauss-Taylor-Euler ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AGauss-Taylor-Euler+updated%3A2026-04-03..2026-06-03&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-04-03..2026-06-03&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-04-03..2026-06-03&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-04-03..2026-06-03&type=Issues)) | @Mary-h86 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMary-h86+updated%3A2026-04-03..2026-06-03&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-04-03..2026-06-03&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-04-03..2026-06-03&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-04-03..2026-06-03&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-04-03..2026-06-03&type=Issues)) | @tmchow ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atmchow+updated%3A2026-04-03..2026-06-03&type=Issues))

## 0.15.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.14.1...5c8116f025fca8909c49585395137e4bdfeb1036))

### Enhancements made

- Load complete STAC collections, cache filter metadata, and debounce queryable updates [#1234](https://github.com/geojupyter/jupytergis/pull/1234) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- fix: MacroStrat.CartoVector gallery — carto-slim URL, Canonical symbology, new thumbnail [#1227](https://github.com/geojupyter/jupytergis/pull/1227) ([@MMesch](https://github.com/MMesch), [@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou))
- Shorten JOSS paper [#1219](https://github.com/geojupyter/jupytergis/pull/1219) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Add Copy Coordinates option in mainView context menu [#1217](https://github.com/geojupyter/jupytergis/pull/1217) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- fix: hide panel scrollbars when content does not overflow [#1213](https://github.com/geojupyter/jupytergis/pull/1213) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- feat: add RGBA inputs and transparent checkbox to color picker [#1211](https://github.com/geojupyter/jupytergis/pull/1211) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py))
- Less verbose layer creation menu items [#1202](https://github.com/geojupyter/jupytergis/pull/1202) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: stroke matches fill checkbox, fallback color, and OL filter for vector symbology [#1200](https://github.com/geojupyter/jupytergis/pull/1200) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- feat: add RGBA color picker to vector symbology dialogs [#1195](https://github.com/geojupyter/jupytergis/pull/1195) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Improve Graduated symbology: log breaks fix and vmin/vmax controls [#1193](https://github.com/geojupyter/jupytergis/pull/1193) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))
- Add Natural Earth and ESRI overlay layers to gallery [#1191](https://github.com/geojupyter/jupytergis/pull/1191) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add D3 categorical color ramps [#1186](https://github.com/geojupyter/jupytergis/pull/1186) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- StopRow now supports strings values [#1183](https://github.com/geojupyter/jupytergis/pull/1183) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Add support for WMS layers [#1178](https://github.com/geojupyter/jupytergis/pull/1178) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix version getter [#1255](https://github.com/geojupyter/jupytergis/pull/1255) ([@martinRenou](https://github.com/martinRenou))
- Focus mainview when opening specta presentation [#1240](https://github.com/geojupyter/jupytergis/pull/1240) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix CTRL+click not removing items from selection [#1224](https://github.com/geojupyter/jupytergis/pull/1224) ([@matyasrada](https://github.com/matyasrada), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Reduce redundant STAC search fetches on filter panel load [#1223](https://github.com/geojupyter/jupytergis/pull/1223) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add array into source to fix length error in Heatmap symbology. [#1220](https://github.com/geojupyter/jupytergis/pull/1220) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- fix: use stable IDs as React keys for StopRow components [#1210](https://github.com/geojupyter/jupytergis/pull/1210) ([@MMesch](https://github.com/MMesch), [@gjmooney](https://github.com/gjmooney))
- Fix Graduated Symbology for lines [#1207](https://github.com/geojupyter/jupytergis/pull/1207) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))
- fix: various symbology bugs [#1206](https://github.com/geojupyter/jupytergis/pull/1206) ([@MMesch](https://github.com/MMesch), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Fix map projection ignored when opening .jGIS file [#1189](https://github.com/geojupyter/jupytergis/pull/1189) ([@MMesch](https://github.com/MMesch), [@elifsu-simula](https://github.com/elifsu-simula), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix Canonical symbology on VectorTile layers [#1188](https://github.com/geojupyter/jupytergis/pull/1188) ([@MMesch](https://github.com/MMesch), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Revert `handlebars` bump and set packagemanager in each `package.json` [#1232](https://github.com/geojupyter/jupytergis/pull/1232) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Replace specta link with its new home [#1231](https://github.com/geojupyter/jupytergis/pull/1231) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Remove `NPM_TOKEN` secret from publish workflow [#1225](https://github.com/geojupyter/jupytergis/pull/1225) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou))
- Update notebook.link environment [#1222](https://github.com/geojupyter/jupytergis/pull/1222) ([@martinRenou](https://github.com/martinRenou))
- Add Zizmor for GHA security auditing, fix some alerts [#1194](https://github.com/geojupyter/jupytergis/pull/1194) ([@mfisher87](https://github.com/mfisher87), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))

### Documentation improvements

- Acknowledgement for GeoJupyter Logo [#1229](https://github.com/geojupyter/jupytergis/pull/1229) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- Bump the gha-dependencies group with 2 updates [#1228](https://github.com/geojupyter/jupytergis/pull/1228) ([@arjxn-py](https://github.com/arjxn-py), [@mfisher87](https://github.com/mfisher87))
- Bump handlebars from 4.7.8 to 4.7.9 [#1218](https://github.com/geojupyter/jupytergis/pull/1218) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-03-23&to=2026-04-03&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-03-23..2026-04-03&type=Issues)) | @elifsu-simula ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2026-03-23..2026-04-03&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-03-23..2026-04-03&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-03-23..2026-04-03&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-03-23..2026-04-03&type=Issues)) | @matyasrada ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amatyasrada+updated%3A2026-03-23..2026-04-03&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-03-23..2026-04-03&type=Issues)) | @MMesch ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2026-03-23..2026-04-03&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-03-23..2026-04-03&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-03-23..2026-04-03&type=Issues))

## 0.14.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.14.0...ee8f7729ab9a8b454a69cff374e23b154bab6c47))

### Enhancements made

- Adjust CSS for input and button components [#1181](https://github.com/geojupyter/jupytergis/pull/1181) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Sorting Value in alphabetical order [#1180](https://github.com/geojupyter/jupytergis/pull/1180) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Changing Filters tab position [#1177](https://github.com/geojupyter/jupytergis/pull/1177) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Make gradient optional [#1167](https://github.com/geojupyter/jupytergis/pull/1167) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- fix: restore file browser icons for .jgis/.qgs/.qgz files [#1184](https://github.com/geojupyter/jupytergis/pull/1184) ([@costajohnt](https://github.com/costajohnt), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))

### Maintenance and upkeep improvements

- Remove appsharing.space automation [#1179](https://github.com/geojupyter/jupytergis/pull/1179) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- Bump tar from 7.5.2 to 7.5.12 in /ui-tests [#1185](https://github.com/geojupyter/jupytergis/pull/1185) ([@mfisher87](https://github.com/mfisher87))
- Bump minimatch from 10.1.1 to 10.2.4 in /ui-tests [#1176](https://github.com/geojupyter/jupytergis/pull/1176) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-03-18&to=2026-03-23&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-03-18..2026-03-23&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-03-18..2026-03-23&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-03-18..2026-03-23&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-03-18..2026-03-23&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-03-18..2026-03-23&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-03-18..2026-03-23&type=Issues))

## 0.14.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.13.3...a3df3a864055f471163626c0474591ebb682de47))

### Enhancements made

- Make layer override sections of segment editor collapsible [#1174](https://github.com/geojupyter/jupytergis/pull/1174) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Rename and Disable some commands [#1173](https://github.com/geojupyter/jupytergis/pull/1173) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Allow touch scrolling on mobile view & Story Panel improvements [#1166](https://github.com/geojupyter/jupytergis/pull/1166) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add Duplicate Layer option in Layer context menu [#1152](https://github.com/geojupyter/jupytergis/pull/1152) ([@nakul-py](https://github.com/nakul-py), [@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Form refactor [#1147](https://github.com/geojupyter/jupytergis/pull/1147) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Source segment modifications [#1142](https://github.com/geojupyter/jupytergis/pull/1142) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Adjust animation when hovering on ColorRamp dropdown entries [#1141](https://github.com/geojupyter/jupytergis/pull/1141) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Refactor reverse ramp control into ColorRampControls component [#1139](https://github.com/geojupyter/jupytergis/pull/1139) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Keyboard segment change [#1137](https://github.com/geojupyter/jupytergis/pull/1137) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Presentation progress bar [#1136](https://github.com/geojupyter/jupytergis/pull/1136) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Refactor command arguments to enable AI prompts with JupyterGIS [#969](https://github.com/geojupyter/jupytergis/pull/969) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Fix Marker SVG icon rendering issue in Chrome [#1163](https://github.com/geojupyter/jupytergis/pull/1163) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Improve switch appearance [#1158](https://github.com/geojupyter/jupytergis/pull/1158) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Add keybinding class into toolbar section [#1156](https://github.com/geojupyter/jupytergis/pull/1156) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix symbology value selection [#1153](https://github.com/geojupyter/jupytergis/pull/1153) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Symbology panel: Fix initial state by restoring nclasses correctly [#1149](https://github.com/geojupyter/jupytergis/pull/1149) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Hydrate color ramp "reverse" state from project state [#1146](https://github.com/geojupyter/jupytergis/pull/1146) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Dont show segments in layer selection dropdown [#1143](https://github.com/geojupyter/jupytergis/pull/1143) ([@gjmooney](https://github.com/gjmooney), [@mfisher87](https://github.com/mfisher87))
- Specta symbology override fix [#1134](https://github.com/geojupyter/jupytergis/pull/1134) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- chore: replace uuid package with @lumino/coreutils UUID [#1165](https://github.com/geojupyter/jupytergis/pull/1165) ([@costajohnt](https://github.com/costajohnt), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Re-enable strict docs build (fail on warning) [#1164](https://github.com/geojupyter/jupytergis/pull/1164) ([@mfisher87](https://github.com/mfisher87), [@gjmooney](https://github.com/gjmooney))
- Bump systeminformation from 5.27.14 to 5.31.3 in /ui-tests [#1154](https://github.com/geojupyter/jupytergis/pull/1154) ([@martinRenou](https://github.com/martinRenou))
- Bump the gha-dependencies group with 3 updates [#1145](https://github.com/geojupyter/jupytergis/pull/1145) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-02-20&to=2026-03-18&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-02-20..2026-03-18&type=Issues)) | @costajohnt ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Acostajohnt+updated%3A2026-02-20..2026-03-18&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-02-20..2026-03-18&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-02-20..2026-03-18&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-02-20..2026-03-18&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-02-20..2026-03-18&type=Issues))

## 0.13.3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.13.2...253446019d0c8f93e14ca679abdacb7bc82b4dea))

### Enhancements made

- Add initialSyncReady promise and defer main view until model is populated [#1130](https://github.com/geojupyter/jupytergis/pull/1130) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add icons for removing and renaming layers in context menu [#1129](https://github.com/geojupyter/jupytergis/pull/1129) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-02-18&to=2026-02-20&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-02-18..2026-02-20&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-02-18..2026-02-20&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-02-18..2026-02-20&type=Issues))

## 0.13.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.13.1...4028ebad33e66c9fb4fbe7a77a9589cd77e3a595))

### Enhancements made

- Zoom to layer on double-click [#1116](https://github.com/geojupyter/jupytergis/pull/1116) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Make embedded side panels draggable [#1014](https://github.com/geojupyter/jupytergis/pull/1014) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Scrollytelling fix [#1128](https://github.com/geojupyter/jupytergis/pull/1128) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Simplify and improve Rename/Remove logic for layers and layer groups [#1123](https://github.com/geojupyter/jupytergis/pull/1123) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou))
- Increase timeout for STAC browser results viewer integration test [#1120](https://github.com/geojupyter/jupytergis/pull/1120) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Fixing default colorRamp display bug [#1117](https://github.com/geojupyter/jupytergis/pull/1117) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Fix openjournals/openjournals-draft-action action version [#1125](https://github.com/geojupyter/jupytergis/pull/1125) ([@martinRenou](https://github.com/martinRenou))
- Enable manually running the build workflow [#1122](https://github.com/geojupyter/jupytergis/pull/1122) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Fix tests flakiness. [#1121](https://github.com/geojupyter/jupytergis/pull/1121) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Documentation improvements

- Expand JupyterGIS JOSS submission to follow the updated guidelines [#1109](https://github.com/geojupyter/jupytergis/pull/1109) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-02-12&to=2026-02-18&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2026-02-12..2026-02-18&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-02-12..2026-02-18&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-02-12..2026-02-18&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-02-12..2026-02-18&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-02-12..2026-02-18&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-02-12..2026-02-18&type=Issues))

## 0.13.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.13.0...afc359c45c00ef8e31ba27af4e7e47f93ba72855))

### Bugs fixed

- UI changes not reflected in file bug fix [#1114](https://github.com/geojupyter/jupytergis/pull/1114) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- UI related bug fixes and examples update [#1110](https://github.com/geojupyter/jupytergis/pull/1110) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Missed some renames [#1108](https://github.com/geojupyter/jupytergis/pull/1108) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))

### Documentation improvements

- Fix docs build [#1115](https://github.com/geojupyter/jupytergis/pull/1115) ([@martinRenou](https://github.com/martinRenou), [@nakul-py](https://github.com/nakul-py))
- Add story map sharing section to docs [#1107](https://github.com/geojupyter/jupytergis/pull/1107) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-02-06&to=2026-02-12&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-02-06..2026-02-12&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-02-06..2026-02-12&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-02-06..2026-02-12&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-02-06..2026-02-12&type=Issues))

## 0.13.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.12.2...e1850c15360674f0bfe65fd5c0775d12f8f82501))

### Enhancements made

- Add symbolologyState to the VectorTileLayer schema [#1106](https://github.com/geojupyter/jupytergis/pull/1106) ([@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou))
- Add story segment symbology overrides [#1102](https://github.com/geojupyter/jupytergis/pull/1102) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Prevent layer updates when changing selected layer [#1105](https://github.com/geojupyter/jupytergis/pull/1105) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Story map: Use theme colors as fallback when bg/text colors not set in file [#1104](https://github.com/geojupyter/jupytergis/pull/1104) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Update notebook.link lock with mambajs and document how to do it [#1103](https://github.com/geojupyter/jupytergis/pull/1103) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-02-04&to=2026-02-06&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-02-04..2026-02-06&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-02-04..2026-02-06&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-02-04..2026-02-06&type=Issues))

## 0.12.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.12.1...4ab38b642281e0e163f8ba040d0b6d7e709739a8))

### Enhancements made

- Select top layer by default [#1100](https://github.com/geojupyter/jupytergis/pull/1100) ([@gjmooney](https://github.com/gjmooney), [@SylvainCorlay](https://github.com/SylvainCorlay), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add mobile-friendly story map view for specta [#1096](https://github.com/geojupyter/jupytergis/pull/1096) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Update layer gallery to support more layer types and sources [#1071](https://github.com/geojupyter/jupytergis/pull/1071) ([@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Sync settings before/after opening document [#1083](https://github.com/geojupyter/jupytergis/pull/1083) ([@nakul-py](https://github.com/nakul-py), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Bump dawidd6/action-download-artifact from 12 to 14 in the gha-dependencies group [#1099](https://github.com/geojupyter/jupytergis/pull/1099) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-02-02&to=2026-02-04&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-02-02..2026-02-04&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2026-02-02..2026-02-04&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-02-02..2026-02-04&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-02-02..2026-02-04&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-02-02..2026-02-04&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2026-02-02..2026-02-04&type=Issues))

## 0.12.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.12.0...b31da746c0497294ec5cc008ce098c0f4b7bccbc))

### Bugs fixed

- Restore functionality of zoom controls when enabled in settings [#1098](https://github.com/geojupyter/jupytergis/pull/1098) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Story map fixes [#1094](https://github.com/geojupyter/jupytergis/pull/1094) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Update nblink lock [#1095](https://github.com/geojupyter/jupytergis/pull/1095) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2026-01-28&to=2026-02-02&type=c))

@gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2026-01-28..2026-02-02&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2026-01-28..2026-02-02&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2026-01-28..2026-02-02&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2026-01-28..2026-02-02&type=Issues))

## 0.12.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.11.1...e21aa20bbf8ac0ec87b886828d77b1e634c2056f))

### Enhancements made

- Make the repository Notebook.link ready [#1090](https://github.com/geojupyter/jupytergis/pull/1090) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add Disable Layers setting and improve settings. [#1085](https://github.com/geojupyter/jupytergis/pull/1085) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Add icon for JupyterGIS setting [#1082](https://github.com/geojupyter/jupytergis/pull/1082) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Add a Story Map presentation mode for Specta [#1061](https://github.com/geojupyter/jupytergis/pull/1061) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@trungleduc](https://github.com/trungleduc))
- Add MacroStrat tile layer to the layer browser [#1060](https://github.com/geojupyter/jupytergis/pull/1060) ([@HaudinFlorence](https://github.com/HaudinFlorence), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Adding manual buttons for zoom-in or zoom-out [#1055](https://github.com/geojupyter/jupytergis/pull/1055) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Move JOSS paper to standard directory [#1049](https://github.com/geojupyter/jupytergis/pull/1049) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Add ORCID for Greg [#1048](https://github.com/geojupyter/jupytergis/pull/1048) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Add content for JOSS submission [#1045](https://github.com/geojupyter/jupytergis/pull/1045) ([@SylvainCorlay](https://github.com/SylvainCorlay), [@mfisher87](https://github.com/mfisher87))
- Support STAC spec filter extension [#1035](https://github.com/geojupyter/jupytergis/pull/1035) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Add Story mode presentation toggle button to toolbar [#1056](https://github.com/geojupyter/jupytergis/pull/1056) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Fix Zooming in or out with keys. [#1051](https://github.com/geojupyter/jupytergis/pull/1051) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Fix SingleBand pseudocolor band selector bug, index bands from 1 [#998](https://github.com/geojupyter/jupytergis/pull/998) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Pin jupytext in docs build: bring back our icons [#1092](https://github.com/geojupyter/jupytergis/pull/1092) ([@martinRenou](https://github.com/martinRenou))
- Fix file loading [#1091](https://github.com/geojupyter/jupytergis/pull/1091) ([@martinRenou](https://github.com/martinRenou), [@gjmooney](https://github.com/gjmooney))
- Divide image sizes per two [#1089](https://github.com/geojupyter/jupytergis/pull/1089) ([@martinRenou](https://github.com/martinRenou))
- Optimize pngs in the repository and remove GIFs [#1088](https://github.com/geojupyter/jupytergis/pull/1088) ([@martinRenou](https://github.com/martinRenou))
- Remove unused geotiff example file [#1087](https://github.com/geojupyter/jupytergis/pull/1087) ([@martinRenou](https://github.com/martinRenou))
- Pin sphinx to 8.x to fix docs build [#1086](https://github.com/geojupyter/jupytergis/pull/1086) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Bot: Use official jupyterlab/maintainer-tools action [#1076](https://github.com/geojupyter/jupytergis/pull/1076) ([@martinRenou](https://github.com/martinRenou))
- Bot: Reuse more action steps from maintainer tools [#1074](https://github.com/geojupyter/jupytergis/pull/1074) ([@martinRenou](https://github.com/martinRenou))
- Bot: Reusable workflow for checking permissions [#1072](https://github.com/geojupyter/jupytergis/pull/1072) ([@martinRenou](https://github.com/martinRenou))
- Bot: Missing token [#1070](https://github.com/geojupyter/jupytergis/pull/1070) ([@martinRenou](https://github.com/martinRenou))
- Bot: provide negative response if the user has no permission [#1069](https://github.com/geojupyter/jupytergis/pull/1069) ([@martinRenou](https://github.com/martinRenou))
- Fix bot permission handling [#1067](https://github.com/geojupyter/jupytergis/pull/1067) ([@martinRenou](https://github.com/martinRenou))
- Focus on map without click on map while zooming [#1053](https://github.com/geojupyter/jupytergis/pull/1053) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))
- Bump the gha-dependencies group across 1 directory with 5 updates [#1052](https://github.com/geojupyter/jupytergis/pull/1052) ([@mfisher87](https://github.com/mfisher87))
- Add GitHub action checking build of JOSS paper [#1050](https://github.com/geojupyter/jupytergis/pull/1050) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Add CITATION.cff for citing JupyterGIS and auto-minting Zenodo DOIs for each release [#1046](https://github.com/geojupyter/jupytergis/pull/1046) ([@mfisher87](https://github.com/mfisher87), [@arjxn-py](https://github.com/arjxn-py), [@matthewfeickert](https://github.com/matthewfeickert), [@pblottiere](https://github.com/pblottiere))

### Documentation improvements

- Add UI testing how-tos and explanation [#1066](https://github.com/geojupyter/jupytergis/pull/1066) ([@mfisher87](https://github.com/mfisher87), [@nakul-py](https://github.com/nakul-py))
- Add Europe Demo example [#1043](https://github.com/geojupyter/jupytergis/pull/1043) ([@arjxn-py](https://github.com/arjxn-py), [@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- Bot: More reusable action steps [#1075](https://github.com/geojupyter/jupytergis/pull/1075) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/use/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-12-18&to=2026-01-28&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-12-18..2026-01-28&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-12-18..2026-01-28&type=Issues)) | @HaudinFlorence ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2025-12-18..2026-01-28&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-12-18..2026-01-28&type=Issues)) | @matthewfeickert ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amatthewfeickert+updated%3A2025-12-18..2026-01-28&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-12-18..2026-01-28&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2025-12-18..2026-01-28&type=Issues)) | @pblottiere ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Apblottiere+updated%3A2025-12-18..2026-01-28&type=Issues)) | @SylvainCorlay ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2025-12-18..2026-01-28&type=Issues)) | @trungleduc ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atrungleduc+updated%3A2025-12-18..2026-01-28&type=Issues))

## 0.11.1

No merged PRs

## 0.11.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.10.1...2896ba993d49e66bda70e7aae50490c4a4524ced))

### Enhancements made

- Update jupyter-collaboration [#1040](https://github.com/geojupyter/jupytergis/pull/1040) ([@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))
- Add radio and dialog components [#1005](https://github.com/geojupyter/jupytergis/pull/1005) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou))
- Add story maps [#994](https://github.com/geojupyter/jupytergis/pull/994) ([@gjmooney](https://github.com/gjmooney), [@martinRenou](https://github.com/martinRenou), [@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Remove `nclasses` and `mode` from `symbologyState` for categorized symbology [#1029](https://github.com/geojupyter/jupytergis/pull/1029) ([@nakul-py](https://github.com/nakul-py), [@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Add CI test run for fresh yarn lock [#1041](https://github.com/geojupyter/jupytergis/pull/1041) ([@martinRenou](https://github.com/martinRenou))
- Using raw github url for image [#1039](https://github.com/geojupyter/jupytergis/pull/1039) ([@nakul-py](https://github.com/nakul-py), [@arjxn-py](https://github.com/arjxn-py))
- Correct spelling mistakes [#1036](https://github.com/geojupyter/jupytergis/pull/1036) ([@EdwardBetts](https://github.com/EdwardBetts), [@mfisher87](https://github.com/mfisher87))
- Improve PyPI metadata and classifiers [#1032](https://github.com/geojupyter/jupytergis/pull/1032) ([@ktaletsk](https://github.com/ktaletsk), [@mfisher87](https://github.com/mfisher87))

### Contributors to this release

The following people contributed discussions, new ideas, code and documentation contributions, and review.
See [our definition of contributors](https://github-activity.readthedocs.io/en/latest/#how-does-this-tool-define-contributions-in-the-reports).

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-12-05&to=2025-12-18&type=c))

@arjxn-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-12-05..2025-12-18&type=Issues)) | @EdwardBetts ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AEdwardBetts+updated%3A2025-12-05..2025-12-18&type=Issues)) | @gjmooney ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-12-05..2025-12-18&type=Issues)) | @krassowski ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Akrassowski+updated%3A2025-12-05..2025-12-18&type=Issues)) | @ktaletsk ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aktaletsk+updated%3A2025-12-05..2025-12-18&type=Issues)) | @martinRenou ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-12-05..2025-12-18&type=Issues)) | @mfisher87 ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-12-05..2025-12-18&type=Issues)) | @nakul-py ([activity](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2025-12-05..2025-12-18&type=Issues))

## 0.10.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.10.0...0109921f4ec34eef5e56a386a157ac6c06551698))

### Bugs fixed

- Fix symbology bugs with GeoJSON layers added by Python API [#1023](https://github.com/geojupyter/jupytergis/pull/1023) ([@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Upper bound (exclusive) JupyterLab at 4.5.0 [#1019](https://github.com/geojupyter/jupytergis/pull/1019) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-12-04&to=2025-12-05&type=c))

[@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-12-04..2025-12-05&type=Issues)

## 0.10.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.9.2...557ee59b2e78f978ed0de7b6868d5b21b31e43ae))

### Enhancements made

- Remove undo/redo buttons [#984](https://github.com/geojupyter/jupytergis/pull/984) ([@gjmooney](https://github.com/gjmooney))
- Make side panel tabs list scrollable [#970](https://github.com/geojupyter/jupytergis/pull/970) ([@gjmooney](https://github.com/gjmooney))
- Allow adding markers to the map [#965](https://github.com/geojupyter/jupytergis/pull/965) ([@gjmooney](https://github.com/gjmooney)), [#986](https://github.com/geojupyter/jupytergis/pull/986) ([@gjmooney](https://github.com/gjmooney)), [#985](https://github.com/geojupyter/jupytergis/pull/985) ([@nakul-py](https://github.com/nakul-py))
- Add labels for geoTiffSource 'normalize' and 'wrapX' options [#964](https://github.com/geojupyter/jupytergis/pull/964) ([@nakul-py](https://github.com/nakul-py))
- Support legends for heatmaps [#956](https://github.com/geojupyter/jupytergis/pull/956) ([@nakul-py](https://github.com/nakul-py))
- Support 'hsv', 'picnic', 'rainbow-soft', 'cubehelix' colormaps [#922](https://github.com/geojupyter/jupytergis/pull/922) ([@nakul-py](https://github.com/nakul-py))
- Support non-numeric attributes in categorized rendering [#977](https://github.com/geojupyter/jupytergis/pull/977) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Enable layers with embedded GeoJSON to use graduated, categorized, and canonical symbology [#1020](https://github.com/geojupyter/jupytergis/pull/1020) ([@mfisher87](https://github.com/mfisher87))
- Fix symbology for newly created layers [#1013](https://github.com/geojupyter/jupytergis/pull/1013) ([@martinRenou](https://github.com/martinRenou))
- Fix bug causing layer selection to alter sources [#992](https://github.com/geojupyter/jupytergis/pull/992) ([@gjmooney](https://github.com/gjmooney))
- Display side panels in full screen view [#979](https://github.com/geojupyter/jupytergis/pull/979) ([@gjmooney](https://github.com/gjmooney))
- Resolve some browser errors [#971](https://github.com/geojupyter/jupytergis/pull/971) ([@gjmooney](https://github.com/gjmooney))
- In graduated symbology mode, remove static fill color field and fix stroke color field [#952](https://github.com/geojupyter/jupytergis/pull/952) ([@nakul-py](https://github.com/nakul-py))
- Fix color ramp gradient cut off, add labels [#950](https://github.com/geojupyter/jupytergis/pull/950) ([@nakul-py](https://github.com/nakul-py))

### Maintenance and upkeep improvements

- Fix hatchling build errors [#1010](https://github.com/geojupyter/jupytergis/pull/1010) ([@martinRenou](https://github.com/martinRenou))
- CI: Quiet spurious errors caused by link check job [#1003](https://github.com/geojupyter/jupytergis/pull/1003) ([@arjxn-py](https://github.com/arjxn-py)), [#944](https://github.com/geojupyter/jupytergis/pull/944) ([@mfisher87](https://github.com/mfisher87)), [#943](https://github.com/geojupyter/jupytergis/pull/943) ([@mfisher87](https://github.com/mfisher87))
- Remove duplicate `classificationModes.ts` file [#1000](https://github.com/geojupyter/jupytergis/pull/1000) ([@nakul-py](https://github.com/nakul-py))
- Improve typing [#967](https://github.com/geojupyter/jupytergis/pull/967) ([@gaolinai8888](https://github.com/gaolinai8888)), [#937](https://github.com/geojupyter/jupytergis/pull/937) ([@nakul-py](https://github.com/nakul-py))
- Rename files and add comments [#955](https://github.com/geojupyter/jupytergis/pull/955) ([@nakul-py](https://github.com/nakul-py))
- Fix docs build warnings [#954](https://github.com/geojupyter/jupytergis/pull/954) ([@mfisher87](https://github.com/mfisher87)), [#953](https://github.com/geojupyter/jupytergis/pull/953) ([@arjxn-py](https://github.com/arjxn-py))
- Security: Disable lifecycle scripts for Yarn [#932](https://github.com/geojupyter/jupytergis/pull/932) ([@mfisher87](https://github.com/mfisher87))
- Add PR triage board & automation [#931](https://github.com/geojupyter/jupytergis/pull/931) ([@mfisher87](https://github.com/mfisher87)), [#930](https://github.com/geojupyter/jupytergis/pull/930) ([@mfisher87](https://github.com/mfisher87)), [#929](https://github.com/geojupyter/jupytergis/pull/929) ([@mfisher87](https://github.com/mfisher87)), [#924](https://github.com/geojupyter/jupytergis/pull/924) ([@mfisher87](https://github.com/mfisher87)), [#923](https://github.com/geojupyter/jupytergis/pull/923) ([@mfisher87](https://github.com/mfisher87))
- Lint: Forbid unnecessary type assertions [#933](https://github.com/geojupyter/jupytergis/pull/933) ([@mfisher87](https://github.com/mfisher87))
- Lint: Forbid `console.log` and `console.info` [#835](https://github.com/geojupyter/jupytergis/pull/835) ([@mfisher87](https://github.com/mfisher87))

### Documentation improvements

- Document how to deploy JupyterGIS with JupyterLite [#976](https://github.com/geojupyter/jupytergis/pull/976) ([@arjxn-py](https://github.com/arjxn-py))
- Update development setup doc to require Micromamba installation [#962](https://github.com/geojupyter/jupytergis/pull/962) ([@gaolinai8888](https://github.com/gaolinai8888))
- Create new top-level "overview" section in docs, note lack of collaboration support in JupyterLite [#921](https://github.com/geojupyter/jupytergis/pull/921) ([@mfisher87](https://github.com/mfisher87))
- Exclude unsupported files from JupyterLite build in documentation site [#919](https://github.com/geojupyter/jupytergis/pull/919) ([@arjxn-py](https://github.com/arjxn-py))
- Add contributor docs troubleshooting entry for `.yarn-state.yml` CI failure [#915](https://github.com/geojupyter/jupytergis/pull/915) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-09-05&to=2025-12-04&type=c))

[@agriyakhetarpal](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aagriyakhetarpal+updated%3A2025-09-05..2025-12-04&type=Issues) | [@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-09-05..2025-12-04&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-09-05..2025-12-04&type=Issues) | [@gaolinai8888](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agaolinai8888+updated%3A2025-09-05..2025-12-04&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-09-05..2025-12-04&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-09-05..2025-12-04&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-09-05..2025-12-04&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-09-05..2025-12-04&type=Issues) | [@nakul-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2025-09-05..2025-12-04&type=Issues) | [@pre-commit-ci](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Apre-commit-ci+updated%3A2025-09-05..2025-12-04&type=Issues)

## 0.9.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.9.1...fc35e76946d0fc9a0c53528531ee56de9e0c4987))

### Enhancements made

- Add cmocean colormaps, fix bug when switching render type [#886](https://github.com/geojupyter/jupytergis/pull/886) ([@nakul-py](https://github.com/nakul-py))

### Bugs fixed

- Notebook Renderer: make `formSchemaRegistry` a required property [#918](https://github.com/geojupyter/jupytergis/pull/918) ([@arjxn-py](https://github.com/arjxn-py))

### Maintenance and upkeep improvements

- Bump the gha-dependencies group with 2 updates [#914](https://github.com/geojupyter/jupytergis/pull/914) ([@dependabot](https://github.com/dependabot))

### Documentation improvements

- JupyterLite deployment: Disable caching content [#913](https://github.com/geojupyter/jupytergis/pull/913) ([@martinRenou](https://github.com/martinRenou))
- Updated and organized ipynb examples directory for clarity [#872](https://github.com/geojupyter/jupytergis/pull/872) ([@mapninja](https://github.com/mapninja))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-08-27&to=2025-09-05&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-08-27..2025-09-05&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-08-27..2025-09-05&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-08-27..2025-09-05&type=Issues) | [@mapninja](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amapninja+updated%3A2025-08-27..2025-09-05&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-08-27..2025-09-05&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-08-27..2025-09-05&type=Issues) | [@nakul-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2025-08-27..2025-09-05&type=Issues)

## 0.9.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.9.0...5a70634d47a9fc2d3ed4dde6d5fb722cf75d659c))

### Enhancements made

- Add some information to the user on how to use the identify tool [#909](https://github.com/geojupyter/jupytergis/pull/909) ([@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix double click bug while identifying vectorTileLayers [#908](https://github.com/geojupyter/jupytergis/pull/908) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-08-27&to=2025-08-27&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-08-27..2025-08-27&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-08-27..2025-08-27&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-08-27..2025-08-27&type=Issues)

## 0.9.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.8.1...a1c9126e1dc406ae736283cdd849d57388ba17b5))

### Enhancements made

- Identify panel: try to infer the feature name instead of showing the default "Feature X" name [#906](https://github.com/geojupyter/jupytergis/pull/906) ([@martinRenou](https://github.com/martinRenou))
- Adding Checkbox for reverse Color Ramp [#904](https://github.com/geojupyter/jupytergis/pull/904) ([@nakul-py](https://github.com/nakul-py))
- Lazy load gdal [#901](https://github.com/geojupyter/jupytergis/pull/901) ([@martinRenou](https://github.com/martinRenou))
- Automatically switch to identify panel when identifying [#900](https://github.com/geojupyter/jupytergis/pull/900) ([@arjxn-py](https://github.com/arjxn-py))
- Introduce settings to optionally disable some features (filtering/annotations etc) [#898](https://github.com/geojupyter/jupytergis/pull/898) ([@arjxn-py](https://github.com/arjxn-py))
- Fix Overlapping of Panels on smaller screens [#896](https://github.com/geojupyter/jupytergis/pull/896) ([@arjxn-py](https://github.com/arjxn-py))
- Rename "Identify Features" panel tab -> "Identified Features" (#893) [#895](https://github.com/geojupyter/jupytergis/pull/895) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Legends for Vector Layers [#880](https://github.com/geojupyter/jupytergis/pull/880) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Don't hardcode geojson feature projection [#903](https://github.com/geojupyter/jupytergis/pull/903) ([@gjmooney](https://github.com/gjmooney))
- Fix geotif file loading [#884](https://github.com/geojupyter/jupytergis/pull/884) ([@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Avoid react-fontawesome 3.0.0 for now because of breaking change [#888](https://github.com/geojupyter/jupytergis/pull/888) ([@mfisher87](https://github.com/mfisher87))
- Add user story issue template [#883](https://github.com/geojupyter/jupytergis/pull/883) ([@mfisher87](https://github.com/mfisher87))

### Documentation improvements

- Python API documentation grammar and rendering updates [#874](https://github.com/geojupyter/jupytergis/pull/874) ([@mtaniguchiking](https://github.com/mtaniguchiking))
- Make minor text edits to 'Getting Started with JupyterGIS' markdown file [#873](https://github.com/geojupyter/jupytergis/pull/873) ([@kpdavi](https://github.com/kpdavi))
- Fix typo in docs: delete extra backtick [#868](https://github.com/geojupyter/jupytergis/pull/868) ([@jasongrout](https://github.com/jasongrout))
- Fix add_geoparquet_layer docstring bug [#867](https://github.com/geojupyter/jupytergis/pull/867) ([@giswqs](https://github.com/giswqs))
- Remove changelog list from the homepage [#864](https://github.com/geojupyter/jupytergis/pull/864) ([@giswqs](https://github.com/giswqs))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-08-13&to=2025-08-27&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-08-13..2025-08-27&type=Issues) | [@Gauss-Taylor-Euler](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AGauss-Taylor-Euler+updated%3A2025-08-13..2025-08-27&type=Issues) | [@giswqs](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agiswqs+updated%3A2025-08-13..2025-08-27&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-08-13..2025-08-27&type=Issues) | [@jasongrout](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajasongrout+updated%3A2025-08-13..2025-08-27&type=Issues) | [@kpdavi](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Akpdavi+updated%3A2025-08-13..2025-08-27&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-08-13..2025-08-27&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-08-13..2025-08-27&type=Issues) | [@MMesch](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2025-08-13..2025-08-27&type=Issues) | [@mtaniguchiking](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amtaniguchiking+updated%3A2025-08-13..2025-08-27&type=Issues) | [@nakul-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2025-08-13..2025-08-27&type=Issues)

## 0.8.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.8.0...7a8af8129738cccb8c586bdf8eee0711f5de5035))

### Enhancements made

- Add a flag to hide annotation panel [#862](https://github.com/geojupyter/jupytergis/pull/862) ([@arjxn-py](https://github.com/arjxn-py))
- Also load `.pmtiles.gz` files [#857](https://github.com/geojupyter/jupytergis/pull/857) ([@arjxn-py](https://github.com/arjxn-py))
- Add a flag to hide STAC browser [#855](https://github.com/geojupyter/jupytergis/pull/855) ([@arjxn-py](https://github.com/arjxn-py))
- Support identifying features in vector tile layers [#852](https://github.com/geojupyter/jupytergis/pull/852) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))

### Documentation improvements

- Improve releasing docs [#850](https://github.com/geojupyter/jupytergis/pull/850) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-08-06&to=2025-08-13&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-08-06..2025-08-13&type=Issues) | [@Gauss-Taylor-Euler](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AGauss-Taylor-Euler+updated%3A2025-08-06..2025-08-13&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-08-06..2025-08-13&type=Issues)

## 0.8.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.7.0...8582f4c4604ea79801f86fc5f5f601ea5fee9771))

### Enhancements made

- Support Graduated, Categorised & Canonical Symbology on VectorTiles [#844](https://github.com/geojupyter/jupytergis/pull/844) ([@arjxn-py](https://github.com/arjxn-py))
- Enable empty path for geojson layer [#810](https://github.com/geojupyter/jupytergis/pull/810) ([@HaudinFlorence](https://github.com/HaudinFlorence))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-08-01&to=2025-08-06&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-08-01..2025-08-06&type=Issues) | [@HaudinFlorence](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2025-08-01..2025-08-06&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-08-01..2025-08-06&type=Issues)

## 0.7.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.6.2...4d0075ac0bde0b4fdd9e22b0ca62453f17a7be30))

### Enhancements made

- Change default colormap from 'cool' to 'viridis' [#828](https://github.com/geojupyter/jupytergis/pull/828) ([@mfisher87](https://github.com/mfisher87))
- Embed side panels in map view [#784](https://github.com/geojupyter/jupytergis/pull/784) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Add GeoParquet support [#727](https://github.com/geojupyter/jupytergis/pull/727) ([@elifsu-simula](https://github.com/elifsu-simula))

### Maintenance and upkeep improvements

- Fix bot again [#834](https://github.com/geojupyter/jupytergis/pull/834) ([@martinRenou](https://github.com/martinRenou))
- Bump form-data from 4.0.3 to 4.0.4 [#832](https://github.com/geojupyter/jupytergis/pull/832) ([@dependabot](https://github.com/dependabot))
- Cleanup examples [#822](https://github.com/geojupyter/jupytergis/pull/822) ([@martinRenou](https://github.com/martinRenou))

### Other merged PRs

- Try fixing snapshots bot [#833](https://github.com/geojupyter/jupytergis/pull/833) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-07-16&to=2025-08-01&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-07-16..2025-08-01&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-07-16..2025-08-01&type=Issues) | [@elifsu-simula](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2025-07-16..2025-08-01&type=Issues) | [@Gauss-Taylor-Euler](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AGauss-Taylor-Euler+updated%3A2025-07-16..2025-08-01&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-07-16..2025-08-01&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-07-16..2025-08-01&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-07-16..2025-08-01&type=Issues) | [@MMesch](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2025-07-16..2025-08-01&type=Issues)

## 0.6.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.6.1...86d8b46951ad45e215b75f2c16777224aabf9bce))

### Bugs fixed

- Fix processing functions [#819](https://github.com/geojupyter/jupytergis/pull/819) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-07-15&to=2025-07-16&type=c))

[@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-07-15..2025-07-16&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-07-15..2025-07-16&type=Issues)

## 0.6.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.6.0...d5a5451ae352fe06d1f90a5803275f47048b3036))

### Enhancements made

- Add 'New JupyterGIS Project' option to right-click context menu [#800](https://github.com/geojupyter/jupytergis/pull/800) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Ensure correct positioning of collaborator icons [#817](https://github.com/geojupyter/jupytergis/pull/817) ([@arjxn-py](https://github.com/arjxn-py))
- Fix collaborative follow mode [#812](https://github.com/geojupyter/jupytergis/pull/812) ([@mfisher87](https://github.com/mfisher87))
- Add remove button to STAC badges [#806](https://github.com/geojupyter/jupytergis/pull/806) ([@gjmooney](https://github.com/gjmooney))
- Remove STAC platform/product selections when no longer relevant [#805](https://github.com/geojupyter/jupytergis/pull/805) ([@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Indicate to user when running the JS and Python type generation build steps [#798](https://github.com/geojupyter/jupytergis/pull/798) ([@mfisher87](https://github.com/mfisher87))
- Move GeoJSON source schema to correct dir [#801](https://github.com/geojupyter/jupytergis/pull/801) ([@mfisher87](https://github.com/mfisher87))

### Documentation improvements

- Add code generation documentation [#807](https://github.com/geojupyter/jupytergis/pull/807) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-07-02&to=2025-07-15&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-07-02..2025-07-15&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-07-02..2025-07-15&type=Issues) | [@HaudinFlorence](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2025-07-02..2025-07-15&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-07-02..2025-07-15&type=Issues)

## 0.6.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.5.0...89fd8fb7cc101629f546ea1617590633287b4454))

### Enhancements made

- Increased the width of main-panel in notebook viewer [#787](https://github.com/geojupyter/jupytergis/pull/787) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Add OpenLayers fullscreen control to map [#764](https://github.com/geojupyter/jupytergis/pull/764) ([@mfisher87](https://github.com/mfisher87))
- Refactor of processing logic to make it less verbose. [#758](https://github.com/geojupyter/jupytergis/pull/758) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- GEODES STAC API Search [#753](https://github.com/geojupyter/jupytergis/pull/753) ([@gjmooney](https://github.com/gjmooney))
- Create shared components [#749](https://github.com/geojupyter/jupytergis/pull/749) ([@gjmooney](https://github.com/gjmooney))
- Enhance proxy [#748](https://github.com/geojupyter/jupytergis/pull/748) ([@gjmooney](https://github.com/gjmooney))
- Processing: Bounding boxes of a vector layer(#734) [#744](https://github.com/geojupyter/jupytergis/pull/744) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Processing : Centroids of a vector layer [#740](https://github.com/geojupyter/jupytergis/pull/740) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Multiband symbology: support alpha channel & Fix band offset bug [#718](https://github.com/geojupyter/jupytergis/pull/718) ([@arjxn-py](https://github.com/arjxn-py))
- Enable Python API to add geojson layer with remote url [#715](https://github.com/geojupyter/jupytergis/pull/715) ([@arjxn-py](https://github.com/arjxn-py))
- Refactor vector symbology: Configure radius and color separately [#714](https://github.com/geojupyter/jupytergis/pull/714) ([@arjxn-py](https://github.com/arjxn-py))
- Support coloring vector features by an attribute containing a hex color code [#713](https://github.com/geojupyter/jupytergis/pull/713) ([@mfisher87](https://github.com/mfisher87))
- Auto-save project when updating any property [#708](https://github.com/geojupyter/jupytergis/pull/708) ([@arjxn-py](https://github.com/arjxn-py))
- Simplify Symbology of Vectors [#672](https://github.com/geojupyter/jupytergis/pull/672) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Pin proj4js >=2.19.3 [#778](https://github.com/geojupyter/jupytergis/pull/778) ([@mfisher87](https://github.com/mfisher87))
- Fix LayoutRestorer entries [#743](https://github.com/geojupyter/jupytergis/pull/743) ([@martinRenou](https://github.com/martinRenou))
- Fix file rename in side panels [#736](https://github.com/geojupyter/jupytergis/pull/736) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Fix blank menu after selecting heatmap [#707](https://github.com/geojupyter/jupytergis/pull/707) ([@arjxn-py](https://github.com/arjxn-py))
- Support Symbology on VectorTileLayers [#703](https://github.com/geojupyter/jupytergis/pull/703) ([@arjxn-py](https://github.com/arjxn-py))
- SymbologyPanel: Eliminate need to re-classify when changing between "radius" and "color" methods [#700](https://github.com/geojupyter/jupytergis/pull/700) ([@arjxn-py](https://github.com/arjxn-py))
- Prevent duplication of color steps when reopening the symbology panel [#697](https://github.com/geojupyter/jupytergis/pull/697) ([@arjxn-py](https://github.com/arjxn-py))
- Don't Save annotation as stringified json [#637](https://github.com/geojupyter/jupytergis/pull/637) ([@arjxn-py](https://github.com/arjxn-py))

### Maintenance and upkeep improvements

- Bump dawidd6/action-download-artifact from 10 to 11 in the gha-dependencies group [#794](https://github.com/geojupyter/jupytergis/pull/794) ([@dependabot](https://github.com/dependabot))
- Add React component type annotations [#791](https://github.com/geojupyter/jupytergis/pull/791) ([@mfisher87](https://github.com/mfisher87))
- Add more explicit typing on RJSF objects [#789](https://github.com/geojupyter/jupytergis/pull/789) ([@mfisher87](https://github.com/mfisher87))
- Improve file naming consistency of schemas [#786](https://github.com/geojupyter/jupytergis/pull/786) ([@mfisher87](https://github.com/mfisher87))
- Use latest version of xeus for docs build [#771](https://github.com/geojupyter/jupytergis/pull/771) ([@Gauss-Taylor-Euler](https://github.com/Gauss-Taylor-Euler))
- Extract loading spinners to shared components [#769](https://github.com/geojupyter/jupytergis/pull/769) ([@mfisher87](https://github.com/mfisher87))
- Rename `generateScene()` -> `generateMap()` [#762](https://github.com/geojupyter/jupytergis/pull/762) ([@HaudinFlorence](https://github.com/HaudinFlorence))
- Refactor vector symbology menus: drive logic with data structure [#752](https://github.com/geojupyter/jupytergis/pull/752) ([@mfisher87](https://github.com/mfisher87))
- new feature request template [#746](https://github.com/geojupyter/jupytergis/pull/746) ([@MMesch](https://github.com/MMesch))
- Update prettier config to always use trailing commas [#731](https://github.com/geojupyter/jupytergis/pull/731) ([@mfisher87](https://github.com/mfisher87))
- Consistently sort and group all TS imports [#730](https://github.com/geojupyter/jupytergis/pull/730) ([@mfisher87](https://github.com/mfisher87))
- Support importing from path alias `@` [#728](https://github.com/geojupyter/jupytergis/pull/728) ([@mfisher87](https://github.com/mfisher87))
- Bump dawidd6/action-download-artifact from 9 to 10 in the gha-dependencies group [#726](https://github.com/geojupyter/jupytergis/pull/726) ([@dependabot](https://github.com/dependabot))
- Remove UsersItem component and use the one from `@jupyter/collaboration` [#723](https://github.com/geojupyter/jupytergis/pull/723) ([@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Make install docs more readable with tabs [#790](https://github.com/geojupyter/jupytergis/pull/790) ([@mfisher87](https://github.com/mfisher87))
- Minor typo fix "you can you" -> "you can use" [#779](https://github.com/geojupyter/jupytergis/pull/779) ([@tylere](https://github.com/tylere))
- Update releasing docs [#684](https://github.com/geojupyter/jupytergis/pull/684) ([@mfisher87](https://github.com/mfisher87))
- Add architecture docs [#576](https://github.com/geojupyter/jupytergis/pull/576) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-05-08&to=2025-07-02&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-05-08..2025-07-02&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-05-08..2025-07-02&type=Issues) | [@Gauss-Taylor-Euler](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AGauss-Taylor-Euler+updated%3A2025-05-08..2025-07-02&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-05-08..2025-07-02&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-05-08..2025-07-02&type=Issues) | [@HaudinFlorence](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2025-05-08..2025-07-02&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-05-08..2025-07-02&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-05-08..2025-07-02&type=Issues) | [@MMesch](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMMesch+updated%3A2025-05-08..2025-07-02&type=Issues) | [@SylvainCorlay](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2025-05-08..2025-07-02&type=Issues) | [@trungleduc](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atrungleduc+updated%3A2025-05-08..2025-07-02&type=Issues) | [@tylere](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atylere+updated%3A2025-05-08..2025-07-02&type=Issues)

## 0.5.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.4.5...5b440ca10f1eec6fbe000aee08b889580f9c8b2d))

### Enhancements made

- Make "add layer" menus more consistent [#681](https://github.com/geojupyter/jupytergis/pull/681) ([@mfisher87](https://github.com/mfisher87))
- Make the toolbar console button a toggle button [#676](https://github.com/geojupyter/jupytergis/pull/676) ([@HaudinFlorence](https://github.com/HaudinFlorence))
- Remove "sources" panel [#671](https://github.com/geojupyter/jupytergis/pull/671) ([@arjxn-py](https://github.com/arjxn-py))
- Remove source automatically when removing layer [#670](https://github.com/geojupyter/jupytergis/pull/670) ([@arjxn-py](https://github.com/arjxn-py))
- Make collaborator cursors more prominent [#668](https://github.com/geojupyter/jupytergis/pull/668) ([@mfisher87](https://github.com/mfisher87))
- Record JupyterGIS schema version in `.jGIS` project files [#663](https://github.com/geojupyter/jupytergis/pull/663) ([@arjxn-py](https://github.com/arjxn-py))
- Enable setting CORS proxy URL in settings editor [#619](https://github.com/geojupyter/jupytergis/pull/619) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Fix mistakes in explorer basemap names [#680](https://github.com/geojupyter/jupytergis/pull/680) ([@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Add issue templates: experience report, bug, docs, blank issue [#679](https://github.com/geojupyter/jupytergis/pull/679) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-04-25&to=2025-05-08&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-04-25..2025-05-08&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2025-04-25..2025-05-08&type=Issues) | [@HaudinFlorence](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2025-04-25..2025-05-08&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-04-25..2025-05-08&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-04-25..2025-05-08&type=Issues)

## 0.4.5

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.4.4...f0e42dbe3e0e4694ee733714794070ff3d471c3e))

### Enhancements made

- Allow initializing a `GISDocument` that has a path [#666](https://github.com/geojupyter/jupytergis/pull/666) ([@davidbrochart](https://github.com/davidbrochart))
- Allow passing source ID [#660](https://github.com/geojupyter/jupytergis/pull/660) ([@davidbrochart](https://github.com/davidbrochart))
- Indicate the point being identified on GeoTiFF [#659](https://github.com/geojupyter/jupytergis/pull/659) ([@arjxn-py](https://github.com/arjxn-py))
- Some fixes in Annotation UX [#650](https://github.com/geojupyter/jupytergis/pull/650) ([@arjxn-py](https://github.com/arjxn-py))
- Interactive Identify Panel [#649](https://github.com/geojupyter/jupytergis/pull/649) ([@arjxn-py](https://github.com/arjxn-py))
- Fill vertical space in linked output & sidecar views [#643](https://github.com/geojupyter/jupytergis/pull/643) ([@SylvainCorlay](https://github.com/SylvainCorlay))
- Improved Annotation UX [#640](https://github.com/geojupyter/jupytergis/pull/640) ([@arjxn-py](https://github.com/arjxn-py))
- Use svg icons for the main view toolbar [#627](https://github.com/geojupyter/jupytergis/pull/627) ([@HaudinFlorence](https://github.com/HaudinFlorence))
- New toolbar button: Center on user's geolocation [#626](https://github.com/geojupyter/jupytergis/pull/626) ([@HaudinFlorence](https://github.com/HaudinFlorence))
- Add scrollbar to the identify panel [#614](https://github.com/geojupyter/jupytergis/pull/614) ([@arjxn-py](https://github.com/arjxn-py))
- Add `explore()` function and `GISDocument.sidecar()` method [#340](https://github.com/geojupyter/jupytergis/pull/340) ([@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Initialize map view from model's lat/lon/zoom [#665](https://github.com/geojupyter/jupytergis/pull/665) ([@davidbrochart](https://github.com/davidbrochart))
- Alphabetically sort feature properties in IdentifyPanel [#658](https://github.com/geojupyter/jupytergis/pull/658) ([@arjxn-py](https://github.com/arjxn-py))
- Some fixes in Annotation UX [#650](https://github.com/geojupyter/jupytergis/pull/650) ([@arjxn-py](https://github.com/arjxn-py))
- Try fixing layer browser ui-tests [#636](https://github.com/geojupyter/jupytergis/pull/636) ([@arjxn-py](https://github.com/arjxn-py))
- Try fixing notebook on lite by pinning `my-jupyter-shared-drive<0.2.0` [#635](https://github.com/geojupyter/jupytergis/pull/635) ([@arjxn-py](https://github.com/arjxn-py))

### Maintenance and upkeep improvements

- Try fixing layer browser ui-tests [#636](https://github.com/geojupyter/jupytergis/pull/636) ([@arjxn-py](https://github.com/arjxn-py))
- Try fixing notebook on lite by pinning `my-jupyter-shared-drive<0.2.0` [#635](https://github.com/geojupyter/jupytergis/pull/635) ([@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Remove work-in-progress warning from README [#633](https://github.com/geojupyter/jupytergis/pull/633) ([@arjxn-py](https://github.com/arjxn-py))
- Document how to run tests locally (and when you shouldn't) [#632](https://github.com/geojupyter/jupytergis/pull/632) ([@mfisher87](https://github.com/mfisher87))
- Add contributor how-to: Editing commands [#621](https://github.com/geojupyter/jupytergis/pull/621) ([@mfisher87](https://github.com/mfisher87))
- Fix tabs rendering in Contributor Guide [#617](https://github.com/geojupyter/jupytergis/pull/617) ([@pblottiere](https://github.com/pblottiere))
- Add collaborative session creation guide [#608](https://github.com/geojupyter/jupytergis/pull/608) ([@elifsu-simula](https://github.com/elifsu-simula))
- Add contributor how-to: Editing keybindings [#586](https://github.com/geojupyter/jupytergis/pull/586) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-04-08&to=2025-04-25&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-04-08..2025-04-25&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2025-04-08..2025-04-25&type=Issues) | [@davidbrochart](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2025-04-08..2025-04-25&type=Issues) | [@elifsu-simula](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2025-04-08..2025-04-25&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-04-08..2025-04-25&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-04-08..2025-04-25&type=Issues) | [@HaudinFlorence](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AHaudinFlorence+updated%3A2025-04-08..2025-04-25&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-04-08..2025-04-25&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-04-08..2025-04-25&type=Issues) | [@pblottiere](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Apblottiere+updated%3A2025-04-08..2025-04-25&type=Issues) | [@pre-commit-ci](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Apre-commit-ci+updated%3A2025-04-08..2025-04-25&type=Issues) | [@SylvainCorlay](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2025-04-08..2025-04-25&type=Issues)

## 0.4.4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.4.3...270a3b5cbae99d6f85043430e9110f9826a26ae1))

### Bugs fixed

- Pin docprovider [#615](https://github.com/geojupyter/jupytergis/pull/615) ([@martinRenou](https://github.com/martinRenou))
- Use Accel I temporarily [#611](https://github.com/geojupyter/jupytergis/pull/611) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-04-07&to=2025-04-08&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-04-07..2025-04-08&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-04-07..2025-04-08&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-04-07..2025-04-08&type=Issues)

## 0.4.3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.4.2...10924070d7cd747006448a424e3cc128fd04683e))

### Enhancements made

- Add `save_as()` method to GISDocument API [#595](https://github.com/geojupyter/jupytergis/pull/595) ([@mfisher87](https://github.com/mfisher87))
- Processing: Option to save output layer by the side [#589](https://github.com/geojupyter/jupytergis/pull/589) ([@arjxn-py](https://github.com/arjxn-py))
- Feat:- Adding key shortcut i to identity [#581](https://github.com/geojupyter/jupytergis/pull/581) ([@nakul-py](https://github.com/nakul-py))
- Refactor Processing Logic to make it modular [#578](https://github.com/geojupyter/jupytergis/pull/578) ([@arjxn-py](https://github.com/arjxn-py))
- Make Output Layer name configurable for processing [#573](https://github.com/geojupyter/jupytergis/pull/573) ([@arjxn-py](https://github.com/arjxn-py))
- Restore local geotiff file support [#571](https://github.com/geojupyter/jupytergis/pull/571) ([@arjxn-py](https://github.com/arjxn-py))
- Remove reprojection from buffer operation [#563](https://github.com/geojupyter/jupytergis/pull/563) ([@mfisher87](https://github.com/mfisher87))
- Disable identify tool when we can't identify [#553](https://github.com/geojupyter/jupytergis/pull/553) ([@martinRenou](https://github.com/martinRenou))
- Processing: Add `Dissolve` Command & A better Form structure for Processing Commands [#550](https://github.com/geojupyter/jupytergis/pull/550) ([@arjxn-py](https://github.com/arjxn-py))
- Explicit buffer processing distance unit [#529](https://github.com/geojupyter/jupytergis/pull/529) ([@martinRenou](https://github.com/martinRenou))
- Enable downloading a vectorlayer [#528](https://github.com/geojupyter/jupytergis/pull/528) ([@arjxn-py](https://github.com/arjxn-py))
- Add new user-facing interpolate source property [#522](https://github.com/geojupyter/jupytergis/pull/522) ([@mfisher87](https://github.com/mfisher87))
- Processing PoC - Buffer [#510](https://github.com/geojupyter/jupytergis/pull/510) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Enable adding annotations on QGZ files [#607](https://github.com/geojupyter/jupytergis/pull/607) ([@arjxn-py](https://github.com/arjxn-py))
- Fix pointer to show correct updated location [#606](https://github.com/geojupyter/jupytergis/pull/606) ([@arjxn-py](https://github.com/arjxn-py))
- Use only relevant selectors for keybindings to prevent conflicts [#603](https://github.com/geojupyter/jupytergis/pull/603) ([@arjxn-py](https://github.com/arjxn-py))
- Temporarily change identify keybinding to "Accel+I" to work around bug #592 [#600](https://github.com/geojupyter/jupytergis/pull/600) ([@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Add documentation build script, fix build warning, and update docs on building docs [#584](https://github.com/geojupyter/jupytergis/pull/584) ([@mfisher87](https://github.com/mfisher87))
- Refactor Processing Logic to make it modular [#578](https://github.com/geojupyter/jupytergis/pull/578) ([@arjxn-py](https://github.com/arjxn-py))
- Organise forms [#572](https://github.com/geojupyter/jupytergis/pull/572) ([@arjxn-py](https://github.com/arjxn-py))
- Update lockfile [#568](https://github.com/geojupyter/jupytergis/pull/568) ([@arjxn-py](https://github.com/arjxn-py))
- Resolve dependabot security alert for `axios` [#565](https://github.com/geojupyter/jupytergis/pull/565) ([@dependabot](https://github.com/dependabot))
- Enable ruff's bugbear "B" ruleset [#562](https://github.com/geojupyter/jupytergis/pull/562) ([@mfisher87](https://github.com/mfisher87))
- organise `schema/` [#542](https://github.com/geojupyter/jupytergis/pull/542) ([@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Add documentation build script, fix build warning, and update docs on building docs [#584](https://github.com/geojupyter/jupytergis/pull/584) ([@mfisher87](https://github.com/mfisher87))
- Convert docs rst to myst [#570](https://github.com/geojupyter/jupytergis/pull/570) ([@kpdavi](https://github.com/kpdavi))
- Fix docs build warning: Adjust documentation headings to start at H1 [#566](https://github.com/geojupyter/jupytergis/pull/566) ([@mfisher87](https://github.com/mfisher87))
- Create requirements-docs.md for building local docs workflow [#557](https://github.com/geojupyter/jupytergis/pull/557) ([@YaoTingYao](https://github.com/YaoTingYao))
- Fix API doc build [#556](https://github.com/geojupyter/jupytergis/pull/556) ([@mfisher87](https://github.com/mfisher87))
- Add quickstart to installation doc [#555](https://github.com/geojupyter/jupytergis/pull/555) ([@mfisher87](https://github.com/mfisher87))
- Docs: upgrading micromamba [#543](https://github.com/geojupyter/jupytergis/pull/543) ([@martinRenou](https://github.com/martinRenou))
- Add a tutorial for collaborative features [#530](https://github.com/geojupyter/jupytergis/pull/530) ([@elifsu-simula](https://github.com/elifsu-simula))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-03-06&to=2025-04-07&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-03-06..2025-04-07&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-03-06..2025-04-07&type=Issues) | [@elifsu-simula](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2025-03-06..2025-04-07&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-03-06..2025-04-07&type=Issues) | [@kpdavi](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Akpdavi+updated%3A2025-03-06..2025-04-07&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-03-06..2025-04-07&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-03-06..2025-04-07&type=Issues) | [@nakul-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Anakul-py+updated%3A2025-03-06..2025-04-07&type=Issues) | [@YaoTingYao](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AYaoTingYao+updated%3A2025-03-06..2025-04-07&type=Issues)

## 0.4.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.4.1...4978e892b2d8deaa59a9d9cc515d98d6126b504e))

### Bugs fixed

- Fix releaser for publishing jupytergis-lite [#524](https://github.com/geojupyter/jupytergis/pull/524) ([@martinRenou](https://github.com/martinRenou))
- Move layer visibility toggle to the left of the layer title and icon [#487](https://github.com/geojupyter/jupytergis/pull/487) ([@mfisher87](https://github.com/mfisher87))

### Maintenance and upkeep improvements

- Bump the gha-dependencies group with 3 updates [#512](https://github.com/geojupyter/jupytergis/pull/512) ([@dependabot](https://github.com/dependabot))

### Documentation improvements

- Removing misleading comment [#511](https://github.com/geojupyter/jupytergis/pull/511) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-02-27&to=2025-03-06&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-02-27..2025-03-06&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-02-27..2025-03-06&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-02-27..2025-03-06&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-02-27..2025-03-06&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-02-27..2025-03-06&type=Issues)

## 0.4.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.4.0...8a87ee1f424e09578a372b89d0848d2a1ddea921))

### Enhancements made

- Gallery: Add ESRI maps [#508](https://github.com/geojupyter/jupytergis/pull/508) ([@martinRenou](https://github.com/martinRenou))
- Disable smoothing on all raster sources [#485](https://github.com/geojupyter/jupytergis/pull/485) ([@mfisher87](https://github.com/mfisher87))
- Add `remove_layer` method to Python `GISDocument` API [#478](https://github.com/geojupyter/jupytergis/pull/478) ([@mfisher87](https://github.com/mfisher87))

### Bugs fixed

- Fix to vector colors notebook [#507](https://github.com/geojupyter/jupytergis/pull/507) ([@arjxn-py](https://github.com/arjxn-py))
- Fix examples in JupyterLite [#506](https://github.com/geojupyter/jupytergis/pull/506) ([@martinRenou](https://github.com/martinRenou))
- Fix COG performances [#503](https://github.com/geojupyter/jupytergis/pull/503) ([@martinRenou](https://github.com/martinRenou))
- Put commandRegistry back in consoleOptions [#499](https://github.com/geojupyter/jupytergis/pull/499) ([@gjmooney](https://github.com/gjmooney))
- Fix "Try it with JupyterLite" button in user guide [#470](https://github.com/geojupyter/jupytergis/pull/470) ([@mfisher87](https://github.com/mfisher87))
- Lazy import jupyter_server [#465](https://github.com/geojupyter/jupytergis/pull/465) ([@martinRenou](https://github.com/martinRenou))
- Fix bump script for jupytergis-lite [#464](https://github.com/geojupyter/jupytergis/pull/464) ([@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Use `dist/` while using lite-artifacts [#491](https://github.com/geojupyter/jupytergis/pull/491) ([@arjxn-py](https://github.com/arjxn-py))
- Separate bot for lite snapshots update [#490](https://github.com/geojupyter/jupytergis/pull/490) ([@arjxn-py](https://github.com/arjxn-py))
- Configure ui-tests for lite deployment [#489](https://github.com/geojupyter/jupytergis/pull/489) ([@arjxn-py](https://github.com/arjxn-py))
- Install JupyterGIS metapackage in Update snapshots workflow [#477](https://github.com/geojupyter/jupytergis/pull/477) ([@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Update README screenshot [#482](https://github.com/geojupyter/jupytergis/pull/482) ([@martinRenou](https://github.com/martinRenou))
- Update `image.jGIS` and file handling logic to load correctly [#481](https://github.com/geojupyter/jupytergis/pull/481) ([@arjxn-py](https://github.com/arjxn-py))
- Convert the Troubleshooting document to MyST [#479](https://github.com/geojupyter/jupytergis/pull/479) ([@jmarokhovsky](https://github.com/jmarokhovsky))
- Update user guide tutorial [#475](https://github.com/geojupyter/jupytergis/pull/475) ([@elifsu-simula](https://github.com/elifsu-simula))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-02-13&to=2025-02-27&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-02-13..2025-02-27&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2025-02-13..2025-02-27&type=Issues) | [@elifsu-simula](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aelifsu-simula+updated%3A2025-02-13..2025-02-27&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-02-13..2025-02-27&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-02-13..2025-02-27&type=Issues) | [@jmarokhovsky](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajmarokhovsky+updated%3A2025-02-13..2025-02-27&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-02-13..2025-02-27&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-02-13..2025-02-27&type=Issues)

## 0.4.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.3.0...142a554f57d7d7ccf1c960d82432f78ea69f3e39))

### Enhancements made

- fix #418 path validation of shapefiles [#453](https://github.com/geojupyter/jupytergis/pull/453) ([@annefou](https://github.com/annefou))
- Add jupytergis-lite metapackage [#451](https://github.com/geojupyter/jupytergis/pull/451) ([@martinRenou](https://github.com/martinRenou))
- Import VectorLayer from QGIS [#424](https://github.com/geojupyter/jupytergis/pull/424) ([@arjxn-py](https://github.com/arjxn-py))
- Time slider [#421](https://github.com/geojupyter/jupytergis/pull/421) ([@gjmooney](https://github.com/gjmooney))
- Widget with toolbar and sidepanel in cell output [#419](https://github.com/geojupyter/jupytergis/pull/419) ([@brichet](https://github.com/brichet))
- Enable Python API in the JupyterLite deployment [#412](https://github.com/geojupyter/jupytergis/pull/412) ([@davidbrochart](https://github.com/davidbrochart))
- Rework add layer toolbar menu [#410](https://github.com/geojupyter/jupytergis/pull/410) ([@gjmooney](https://github.com/gjmooney))
- Add error handling [#391](https://github.com/geojupyter/jupytergis/pull/391) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Support exporting vectorLayer to qgis [#390](https://github.com/geojupyter/jupytergis/pull/390) ([@arjxn-py](https://github.com/arjxn-py))
- Add local file support for `GeoTiff` [#385](https://github.com/geojupyter/jupytergis/pull/385) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Add Heatmap layer [#384](https://github.com/geojupyter/jupytergis/pull/384) ([@gjmooney](https://github.com/gjmooney))
- Support path lib objects [#378](https://github.com/geojupyter/jupytergis/pull/378) ([@gjmooney](https://github.com/gjmooney))
- Extend caching for image, geoJSON & shapeFiles [#339](https://github.com/geojupyter/jupytergis/pull/339) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Pin meta-package dependencies [#460](https://github.com/geojupyter/jupytergis/pull/460) ([@gjmooney](https://github.com/gjmooney))
- Use symlink for readme for pypi [#458](https://github.com/geojupyter/jupytergis/pull/458) ([@gjmooney](https://github.com/gjmooney))
- Fix collab view bug [#450](https://github.com/geojupyter/jupytergis/pull/450) ([@gjmooney](https://github.com/gjmooney))
- Fix a typo in gis_document.py [#448](https://github.com/geojupyter/jupytergis/pull/448) ([@brichet](https://github.com/brichet))
- Fix slider sync issue [#443](https://github.com/geojupyter/jupytergis/pull/443) ([@gjmooney](https://github.com/gjmooney))
- Fix categorized symbology [#430](https://github.com/geojupyter/jupytergis/pull/430) ([@gjmooney](https://github.com/gjmooney))
- Replace input field for selected file path with text [#417](https://github.com/geojupyter/jupytergis/pull/417) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Fix scale indicator in notebooks and symbology overflow [#408](https://github.com/geojupyter/jupytergis/pull/408) ([@gjmooney](https://github.com/gjmooney))
- Create a new file from the Python API [#402](https://github.com/geojupyter/jupytergis/pull/402) ([@brichet](https://github.com/brichet))
- Add optional-chaining check for `symbologyState` [#383](https://github.com/geojupyter/jupytergis/pull/383) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Proper Styling Added for OK Button [#379](https://github.com/geojupyter/jupytergis/pull/379) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Support path lib objects [#378](https://github.com/geojupyter/jupytergis/pull/378) ([@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Continue installing the labextension in the dev install script [#463](https://github.com/geojupyter/jupytergis/pull/463) ([@arjxn-py](https://github.com/arjxn-py))
- Updating version of proj4-list [#459](https://github.com/geojupyter/jupytergis/pull/459) ([@josueggh](https://github.com/josueggh))
- Bump yjs-widgets to >=0.3.9 [#449](https://github.com/geojupyter/jupytergis/pull/449) ([@brichet](https://github.com/brichet))
- Replace broken shapefile from ui tests [#442](https://github.com/geojupyter/jupytergis/pull/442) ([@arjxn-py](https://github.com/arjxn-py))
- Fix link to contribution docs [#440](https://github.com/geojupyter/jupytergis/pull/440) ([@martinRenou](https://github.com/martinRenou))
- Remove test to expect warning on vectorLayer export [#423](https://github.com/geojupyter/jupytergis/pull/423) ([@arjxn-py](https://github.com/arjxn-py))
- Bump dawidd6/action-download-artifact from 7 to 8 in the gha-dependencies group [#422](https://github.com/geojupyter/jupytergis/pull/422) ([@dependabot](https://github.com/dependabot))
- Remove source layer stuff [#413](https://github.com/geojupyter/jupytergis/pull/413) ([@gjmooney](https://github.com/gjmooney))
- Upgrade jupyter-ydoc python to match the npm version [#409](https://github.com/geojupyter/jupytergis/pull/409) ([@brichet](https://github.com/brichet))
- Fix shared document interface [#406](https://github.com/geojupyter/jupytergis/pull/406) ([@brichet](https://github.com/brichet))
- Fix name typo `notebookRenderePlugin` -> `notebookRendererPlugin` [#400](https://github.com/geojupyter/jupytergis/pull/400) ([@mfisher87](https://github.com/mfisher87))
- Move jupyterlab dependency from jupytergis_lab to jupytergis [#382](https://github.com/geojupyter/jupytergis/pull/382) ([@davidbrochart](https://github.com/davidbrochart))

### Documentation improvements

- Add Docker install instructions [#446](https://github.com/geojupyter/jupytergis/pull/446) ([@mfisher87](https://github.com/mfisher87))
- Fix link to contribution docs [#440](https://github.com/geojupyter/jupytergis/pull/440) ([@martinRenou](https://github.com/martinRenou))
- Re-organize docs navigation and add releasing guide [#428](https://github.com/geojupyter/jupytergis/pull/428) ([@mfisher87](https://github.com/mfisher87))
- added simple tutorial to introduce the jupyterGIS GUI. [#393](https://github.com/geojupyter/jupytergis/pull/393) ([@annefou](https://github.com/annefou))
- Restore rich Sphinx contributing doc, link from GitHub-Markdown doc [#392](https://github.com/geojupyter/jupytergis/pull/392) ([@mfisher87](https://github.com/mfisher87))
- Remove Duplicate CONTRIBUTING.md and add CHANGELOG to docs [#381](https://github.com/geojupyter/jupytergis/pull/381) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-01-21&to=2025-02-13&type=c))

[@annefou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aannefou+updated%3A2025-01-21..2025-02-13&type=Issues) | [@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-01-21..2025-02-13&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2025-01-21..2025-02-13&type=Issues) | [@davidbrochart](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2025-01-21..2025-02-13&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2025-01-21..2025-02-13&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-01-21..2025-02-13&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-01-21..2025-02-13&type=Issues) | [@josueggh](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Ajosueggh+updated%3A2025-01-21..2025-02-13&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-01-21..2025-02-13&type=Issues) | [@Meriem-BenIsmail](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMeriem-BenIsmail+updated%3A2025-01-21..2025-02-13&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-01-21..2025-02-13&type=Issues)

## 0.3.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.2.1...5e05c1a0c7e0c373ebbcb8dd5c84e52899e4a680))

### Enhancements made

- Use `interpolate` property to Disable Image Smoothing for `ImageLayers` [#373](https://github.com/geojupyter/jupytergis/pull/373) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Add numerical input next to the slider and handle value 1-10 [#365](https://github.com/geojupyter/jupytergis/pull/365) ([@arjxn-py](https://github.com/arjxn-py))
- Add Path Validation for `ShapefileSource` and `ImageSource`. [#362](https://github.com/geojupyter/jupytergis/pull/362) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Multi band symbology [#360](https://github.com/geojupyter/jupytergis/pull/360) ([@gjmooney](https://github.com/gjmooney))
- Add Proper Styling to Symbology panel's "mode" [#354](https://github.com/geojupyter/jupytergis/pull/354) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Add status bar to map [#348](https://github.com/geojupyter/jupytergis/pull/348) ([@gjmooney](https://github.com/gjmooney))
- Move jupyter-collaboration dependency to jupytergis [#347](https://github.com/geojupyter/jupytergis/pull/347) ([@davidbrochart](https://github.com/davidbrochart))
- QGIS logo added for `.qgz` files [#337](https://github.com/geojupyter/jupytergis/pull/337) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Create layers by path or external URL with separate fields [#335](https://github.com/geojupyter/jupytergis/pull/335) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- visibility icon turns white when layer selected. [#330](https://github.com/geojupyter/jupytergis/pull/330) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Give some padding to the headings in editForm [#329](https://github.com/geojupyter/jupytergis/pull/329) ([@arjxn-py](https://github.com/arjxn-py))
- Use slider to set opacity in layer form [#325](https://github.com/geojupyter/jupytergis/pull/325) ([@arjxn-py](https://github.com/arjxn-py))
- Add Hillshade layer to notebook api [#304](https://github.com/geojupyter/jupytergis/pull/304) ([@gjmooney](https://github.com/gjmooney))
- Support Python 3.12 & Drop support for 3.8 and 3.9 [#303](https://github.com/geojupyter/jupytergis/pull/303) ([@arjxn-py](https://github.com/arjxn-py))
- Add zoom to layer to layer context menu [#294](https://github.com/geojupyter/jupytergis/pull/294) ([@gjmooney](https://github.com/gjmooney))
- Local and external file loading support for geojson, image and shapefile sources [#256](https://github.com/geojupyter/jupytergis/pull/256) ([@arjxn-py](https://github.com/arjxn-py))

### Bugs fixed

- Add numerical input next to the slider and handle value 1-10 [#365](https://github.com/geojupyter/jupytergis/pull/365) ([@arjxn-py](https://github.com/arjxn-py))
- Disable Image Smoothing for `ImageSource` [#364](https://github.com/geojupyter/jupytergis/pull/364) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Fix JupyterGISDoc.setSource [#346](https://github.com/geojupyter/jupytergis/pull/346) ([@davidbrochart](https://github.com/davidbrochart))
- Include files in lite deployment for `local.jGIS` [#345](https://github.com/geojupyter/jupytergis/pull/345) ([@arjxn-py](https://github.com/arjxn-py))
- Register new projections if needed when adding layers [#343](https://github.com/geojupyter/jupytergis/pull/343) ([@gjmooney](https://github.com/gjmooney))
- Move dependencies from root to dependent package + Update JupyterLite in lite build [#333](https://github.com/geojupyter/jupytergis/pull/333) ([@arjxn-py](https://github.com/arjxn-py))
- Try fixing jupyterlite deployment [#332](https://github.com/geojupyter/jupytergis/pull/332) ([@arjxn-py](https://github.com/arjxn-py))
- Add keyboard shortcuts for undo and redo [#320](https://github.com/geojupyter/jupytergis/pull/320) ([@gjmooney](https://github.com/gjmooney))
- Add "identified" style for polygons & linestrings [#319](https://github.com/geojupyter/jupytergis/pull/319) ([@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Bot: missing collaboration package [#368](https://github.com/geojupyter/jupytergis/pull/368) ([@martinRenou](https://github.com/martinRenou))
- Keep extension package name extension-artifacts for 3.12 to fix bot [#366](https://github.com/geojupyter/jupytergis/pull/366) ([@arjxn-py](https://github.com/arjxn-py))
- Support Python 3.12 & Drop support for 3.8 and 3.9 [#303](https://github.com/geojupyter/jupytergis/pull/303) ([@arjxn-py](https://github.com/arjxn-py))
- Add issue linkage to PR checklist [#298](https://github.com/geojupyter/jupytergis/pull/298) ([@mfisher87](https://github.com/mfisher87))

### Documentation improvements

- Add a pretty JupyterLite button to docs [#361](https://github.com/geojupyter/jupytergis/pull/361) ([@mfisher87](https://github.com/mfisher87))
- Fix Lite Deployment Badge via RTD on PR using Custom Action [#356](https://github.com/geojupyter/jupytergis/pull/356) ([@arjxn-py](https://github.com/arjxn-py))

### Other merged PRs

- Bot: Update Python [#367](https://github.com/geojupyter/jupytergis/pull/367) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-01-13&to=2025-01-21&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2025-01-13..2025-01-21&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2025-01-13..2025-01-21&type=Issues) | [@davidbrochart](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2025-01-13..2025-01-21&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-01-13..2025-01-21&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-01-13..2025-01-21&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2025-01-13..2025-01-21&type=Issues) | [@Meriem-BenIsmail](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMeriem-BenIsmail+updated%3A2025-01-13..2025-01-21&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2025-01-13..2025-01-21&type=Issues) | [@simonprovost](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Asimonprovost+updated%3A2025-01-13..2025-01-21&type=Issues) | [@SylvainCorlay](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3ASylvainCorlay+updated%3A2025-01-13..2025-01-21&type=Issues)

## 0.2.1

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.2.0...96cef85ae8edf6948e4e7d3b9b24c5a061e473c2))

### Bugs fixed

- Fix bug when loading geojson layers in notebook and update notebook test [#305](https://github.com/geojupyter/jupytergis/pull/305) ([@gjmooney](https://github.com/gjmooney))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2025-01-10&to=2025-01-13&type=c))

[@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2025-01-10..2025-01-13&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2025-01-10..2025-01-13&type=Issues)

## 0.2.0

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.7...c2372d35a7ce4368d85f484b92bcc83f6c781b61))

### Enhancements made

- Improve logos styling [#286](https://github.com/geojupyter/jupytergis/pull/286) ([@arjxn-py](https://github.com/arjxn-py))
- Add Identify tool [#270](https://github.com/geojupyter/jupytergis/pull/270) ([@gjmooney](https://github.com/gjmooney))
- Show other collaborators' cursors on map [#264](https://github.com/geojupyter/jupytergis/pull/264) ([@gjmooney](https://github.com/gjmooney))
- Speed-up GeoTIFF file handling [#262](https://github.com/geojupyter/jupytergis/pull/262) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Add ability to follow a collaborator's viewport [#257](https://github.com/geojupyter/jupytergis/pull/257) ([@gjmooney](https://github.com/gjmooney))
- Emphasize the hidden layer icon [#243](https://github.com/geojupyter/jupytergis/pull/243) ([@mfisher87](https://github.com/mfisher87))
- Add annotations support [#234](https://github.com/geojupyter/jupytergis/pull/234) ([@gjmooney](https://github.com/gjmooney))

### Bugs fixed

- Fix image layer python API [#297](https://github.com/geojupyter/jupytergis/pull/297) ([@gjmooney](https://github.com/gjmooney))
- Refactor layer tree updates [#284](https://github.com/geojupyter/jupytergis/pull/284) ([@gjmooney](https://github.com/gjmooney))
- Do not rely on collaborative drive for external file reading [#241](https://github.com/geojupyter/jupytergis/pull/241) ([@martinRenou](https://github.com/martinRenou))
- Fix shippping of geojson schema [#239](https://github.com/geojupyter/jupytergis/pull/239) ([@arjxn-py](https://github.com/arjxn-py))
- Fix check-release workflow [#223](https://github.com/geojupyter/jupytergis/pull/223) ([@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Remove redundant dev install instructions, loosen pydantic pin [#295](https://github.com/geojupyter/jupytergis/pull/295) ([@davidbrochart](https://github.com/davidbrochart))
- Temporary PR comment for lite preview [#290](https://github.com/geojupyter/jupytergis/pull/290) ([@brichet](https://github.com/brichet))
- Fix typo in ReadTheDocs PR link automation [#285](https://github.com/geojupyter/jupytergis/pull/285) ([@mfisher87](https://github.com/mfisher87))
- Bump the gha-dependencies group with 4 updates [#283](https://github.com/geojupyter/jupytergis/pull/283) ([@dependabot](https://github.com/dependabot))
- Make prettier output more human readable, improve documentation of linting [#282](https://github.com/geojupyter/jupytergis/pull/282) ([@mfisher87](https://github.com/mfisher87))
- Fix typo and formatting errors in dependabot config [#280](https://github.com/geojupyter/jupytergis/pull/280) ([@mfisher87](https://github.com/mfisher87))
- Bump actions/upload-artifact to v4 [#278](https://github.com/geojupyter/jupytergis/pull/278) ([@trungleduc](https://github.com/trungleduc))
- Build docs and Lite deployment in ReadTheDocs [#275](https://github.com/geojupyter/jupytergis/pull/275) ([@mfisher87](https://github.com/mfisher87))
- Automatically upgrade GitHub Action dependencies with Dependabot [#274](https://github.com/geojupyter/jupytergis/pull/274) ([@mfisher87](https://github.com/mfisher87))
- Add checks for reST content [#273](https://github.com/geojupyter/jupytergis/pull/273) ([@mfisher87](https://github.com/mfisher87))
- Improve layer update logic [#269](https://github.com/geojupyter/jupytergis/pull/269) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Grey out symbology entry for unsupported layers [#255](https://github.com/geojupyter/jupytergis/pull/255) ([@gjmooney](https://github.com/gjmooney))
- Replace @jupyterlab/rjsf with FormComponent from @jupyterlab/ui-components [#252](https://github.com/geojupyter/jupytergis/pull/252) ([@Meriem-BenIsmail](https://github.com/Meriem-BenIsmail))
- Apply pre-commit autofixes [#249](https://github.com/geojupyter/jupytergis/pull/249) ([@mfisher87](https://github.com/mfisher87))
- Update PR preview links [#233](https://github.com/geojupyter/jupytergis/pull/233) ([@martinRenou](https://github.com/martinRenou))
- Fix check-release workflow [#223](https://github.com/geojupyter/jupytergis/pull/223) ([@gjmooney](https://github.com/gjmooney))
- Embed GeoJSON schema in the project to improve build reliability [#165](https://github.com/geojupyter/jupytergis/pull/165) ([@arjxn-py](https://github.com/arjxn-py))

### Documentation improvements

- Remove unnecessary jupyterlab install [#301](https://github.com/geojupyter/jupytergis/pull/301) ([@davidbrochart](https://github.com/davidbrochart))
- Shrink logo and add lite badge to readme [#292](https://github.com/geojupyter/jupytergis/pull/292) ([@gjmooney](https://github.com/gjmooney))
- Configure lerna to use `jlpm` as npm client [#279](https://github.com/geojupyter/jupytergis/pull/279) ([@mfisher87](https://github.com/mfisher87))
- Add checks for reST content [#273](https://github.com/geojupyter/jupytergis/pull/273) ([@mfisher87](https://github.com/mfisher87))
- Set expectation that RTC doesn't work yet in JupyterLite deployment [#260](https://github.com/geojupyter/jupytergis/pull/260) ([@mfisher87](https://github.com/mfisher87))
- Update contributing docs to be more comprehensive (and fix links) [#242](https://github.com/geojupyter/jupytergis/pull/242) ([@mfisher87](https://github.com/mfisher87))
- docs: Add conda-forge install instructions [#228](https://github.com/geojupyter/jupytergis/pull/228) ([@matthewfeickert](https://github.com/matthewfeickert))
- Update README demo link to open `france_hiking.jGIS` [#226](https://github.com/geojupyter/jupytergis/pull/226) ([@mfisher87](https://github.com/mfisher87))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-12-06&to=2025-01-10&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2024-12-06..2025-01-10&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2024-12-06..2025-01-10&type=Issues) | [@davidbrochart](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2024-12-06..2025-01-10&type=Issues) | [@dependabot](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adependabot+updated%3A2024-12-06..2025-01-10&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-12-06..2025-01-10&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-12-06..2025-01-10&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-12-06..2025-01-10&type=Issues) | [@matthewfeickert](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amatthewfeickert+updated%3A2024-12-06..2025-01-10&type=Issues) | [@Meriem-BenIsmail](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AMeriem-BenIsmail+updated%3A2024-12-06..2025-01-10&type=Issues) | [@mfisher87](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Amfisher87+updated%3A2024-12-06..2025-01-10&type=Issues) | [@pre-commit-ci](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Apre-commit-ci+updated%3A2024-12-06..2025-01-10&type=Issues) | [@trungleduc](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atrungleduc+updated%3A2024-12-06..2025-01-10&type=Issues)

## 0.1.7

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.6...52c36a5d1a548724efc055de81f463a34ba1d1fb))

### Enhancements made

- JupyterLite: do not fail on file validation issues [#219](https://github.com/geojupyter/jupytergis/pull/219) ([@martinRenou](https://github.com/martinRenou))
- Open jgis files with json viewer [#210](https://github.com/geojupyter/jupytergis/pull/210) ([@gjmooney](https://github.com/gjmooney))
- Add support for other projections [#199](https://github.com/geojupyter/jupytergis/pull/199) ([@gjmooney](https://github.com/gjmooney))
- Symbology refactor [#193](https://github.com/geojupyter/jupytergis/pull/193) ([@gjmooney](https://github.com/gjmooney))
- Color ramps and classification [#177](https://github.com/geojupyter/jupytergis/pull/177) ([@gjmooney](https://github.com/gjmooney))

### Bugs fixed

- Skip cache when building prod [#222](https://github.com/geojupyter/jupytergis/pull/222) ([@gjmooney](https://github.com/gjmooney))
- CI: Set up caching [#211](https://github.com/geojupyter/jupytergis/pull/211) ([@gjmooney](https://github.com/gjmooney))
- UI-tests fix: Pin Jupyter Lab 4.2 [#203](https://github.com/geojupyter/jupytergis/pull/203) ([@gjmooney](https://github.com/gjmooney))
- Fix focus bug [#202](https://github.com/geojupyter/jupytergis/pull/202) ([@gjmooney](https://github.com/gjmooney))
- Add a min-height to the toolbar separator [#200](https://github.com/geojupyter/jupytergis/pull/200) ([@brichet](https://github.com/brichet))
- Add nodata to geotiff source [#198](https://github.com/geojupyter/jupytergis/pull/198) ([@gjmooney](https://github.com/gjmooney))
- Set collaborative attribute to False in Jupyterlite [#192](https://github.com/geojupyter/jupytergis/pull/192) ([@martinRenou](https://github.com/martinRenou))

### Maintenance and upkeep improvements

- Skip cache when building prod [#222](https://github.com/geojupyter/jupytergis/pull/222) ([@gjmooney](https://github.com/gjmooney))
- Commit gallery in the repo [#221](https://github.com/geojupyter/jupytergis/pull/221) ([@martinRenou](https://github.com/martinRenou))
- Fix update projection and allow exposing maps to ui-tests [#214](https://github.com/geojupyter/jupytergis/pull/214) ([@brichet](https://github.com/brichet))
- Disable docprovider-extension in lite deployment [#213](https://github.com/geojupyter/jupytergis/pull/213) ([@brichet](https://github.com/brichet))
- Update to jupyter-collaboration>=3 [#204](https://github.com/geojupyter/jupytergis/pull/204) ([@brichet](https://github.com/brichet))
- Use appsharing for testing jupyterlite from PRs and galata reports [#188](https://github.com/geojupyter/jupytergis/pull/188) ([@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Fix links to docs and lite deployment [#206](https://github.com/geojupyter/jupytergis/pull/206) ([@martinRenou](https://github.com/martinRenou))
- Build and publish docs to github pages [#205](https://github.com/geojupyter/jupytergis/pull/205) ([@martinRenou](https://github.com/martinRenou))
- first draft of documentation for JupyterGIS [#195](https://github.com/geojupyter/jupytergis/pull/195) ([@annefou](https://github.com/annefou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-10-14&to=2024-12-06&type=c))

[@annefou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aannefou+updated%3A2024-10-14..2024-12-06&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2024-10-14..2024-12-06&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-10-14..2024-12-06&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-10-14..2024-12-06&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-10-14..2024-12-06&type=Issues)

## 0.1.6

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.5...84200c15ed4537cf469482035c2d4eca9ffbfb42))

### Enhancements made

- Add `logoicon` as tab icon [#183](https://github.com/geojupyter/jupytergis/pull/183) ([@arjxn-py](https://github.com/arjxn-py))
- Reactive toolbar w.r.t width [#181](https://github.com/geojupyter/jupytergis/pull/181) ([@arjxn-py](https://github.com/arjxn-py))
- Rename launcher item [#180](https://github.com/geojupyter/jupytergis/pull/180) ([@martinRenou](https://github.com/martinRenou))
- Add JupyterGIS icons in the filebrowser [#179](https://github.com/geojupyter/jupytergis/pull/179) ([@martinRenou](https://github.com/martinRenou))
- Read/write color information for QGIS files [#175](https://github.com/geojupyter/jupytergis/pull/175) ([@gjmooney](https://github.com/gjmooney))

### Bugs fixed

- Remove extra comma from JSON repr, fixing creation of new files [#184](https://github.com/geojupyter/jupytergis/pull/184) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-10-04&to=2024-10-14&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2024-10-04..2024-10-14&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-10-04..2024-10-14&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-10-04..2024-10-14&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-10-04..2024-10-14&type=Issues)

## 0.1.5

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.4...743bc18afaccf544be4508cf8fbb0669f85dd59d))

### Enhancements made

- Add jupytergis_qgis to metapackage [#171](https://github.com/geojupyter/jupytergis/pull/171) ([@martinRenou](https://github.com/martinRenou))
- Animate spinner when fetching band information [#167](https://github.com/geojupyter/jupytergis/pull/167) ([@gjmooney](https://github.com/gjmooney))
- Vector symbology api [#163](https://github.com/geojupyter/jupytergis/pull/163) ([@gjmooney](https://github.com/gjmooney))

### Bugs fixed

- Fix the export path [#168](https://github.com/geojupyter/jupytergis/pull/168) ([@brichet](https://github.com/brichet))

### Maintenance and upkeep improvements

- Exclude notebooks and qgz files from the lite deployment [#172](https://github.com/geojupyter/jupytergis/pull/172) ([@martinRenou](https://github.com/martinRenou))
- Remove terrain logic [#170](https://github.com/geojupyter/jupytergis/pull/170) ([@martinRenou](https://github.com/martinRenou))
- Use file from test directory only in UI tests [#169](https://github.com/geojupyter/jupytergis/pull/169) ([@brichet](https://github.com/brichet))
- Add test for ShapeFiles [#164](https://github.com/geojupyter/jupytergis/pull/164) ([@arjxn-py](https://github.com/arjxn-py))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-09-24&to=2024-10-04&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2024-09-24..2024-10-04&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2024-09-24..2024-10-04&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-09-24..2024-10-04&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-09-24..2024-10-04&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-09-24..2024-10-04&type=Issues)

## 0.1.4

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.3...27f26c221f3c85bdaa7954f57303ee3a0fd5a1e3))

### Enhancements made

- Export to qgis [#154](https://github.com/geojupyter/jupytergis/pull/154) ([@brichet](https://github.com/brichet))

### Bugs fixed

- Hotfix qgis loader for vector tile layer [#160](https://github.com/geojupyter/jupytergis/pull/160) ([@martinRenou](https://github.com/martinRenou))
- Fix the update layers [#159](https://github.com/geojupyter/jupytergis/pull/159) ([@brichet](https://github.com/brichet))

### Maintenance and upkeep improvements

- Cleanup examples [#162](https://github.com/geojupyter/jupytergis/pull/162) ([@martinRenou](https://github.com/martinRenou))
- Update snapshots [#161](https://github.com/geojupyter/jupytergis/pull/161) ([@brichet](https://github.com/brichet))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-09-24&to=2024-09-24&type=c))

[@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2024-09-24..2024-09-24&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-09-24..2024-09-24&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-09-24..2024-09-24&type=Issues)

## 0.1.3

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.2...80c859e448632ddf3de6098611f4ac2ac5df99bc))

### Enhancements made

- Improve gdal initialization [#156](https://github.com/geojupyter/jupytergis/pull/156) ([@martinRenou](https://github.com/martinRenou))
- Vector symbology [#152](https://github.com/geojupyter/jupytergis/pull/152) ([@gjmooney](https://github.com/gjmooney))
- Build the lite deployment even if integration tests don't pass [#148](https://github.com/geojupyter/jupytergis/pull/148) ([@martinRenou](https://github.com/martinRenou))
- Raise an ImportError for the Python API in JupyterLite for now [#147](https://github.com/geojupyter/jupytergis/pull/147) ([@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix update option in main view [#153](https://github.com/geojupyter/jupytergis/pull/153) ([@brichet](https://github.com/brichet))
- Use base URL for accessing gdal assets [#150](https://github.com/geojupyter/jupytergis/pull/150) ([@gjmooney](https://github.com/gjmooney))
- Update geotiff example [#146](https://github.com/geojupyter/jupytergis/pull/146) ([@gjmooney](https://github.com/gjmooney))

### Maintenance and upkeep improvements

- Add ruff for linting and formatting [#151](https://github.com/geojupyter/jupytergis/pull/151) ([@gjmooney](https://github.com/gjmooney))
- Trigger snapshots update [#149](https://github.com/geojupyter/jupytergis/pull/149) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-09-18&to=2024-09-24&type=c))

[@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2024-09-18..2024-09-24&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-09-18..2024-09-24&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-09-18..2024-09-24&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-09-18..2024-09-24&type=Issues)

## 0.1.2

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/@jupytergis/base@0.1.1...2d2366ef0d447e418d6181ac24186a79a6ceeef2))

### Enhancements made

- Add icons [#144](https://github.com/geojupyter/jupytergis/pull/144) ([@martinRenou](https://github.com/martinRenou))
- Add handling for line type in vector layer [#143](https://github.com/geojupyter/jupytergis/pull/143) ([@arjxn-py](https://github.com/arjxn-py))
- Tif layer notebook API [#139](https://github.com/geojupyter/jupytergis/pull/139) ([@gjmooney](https://github.com/gjmooney))

### Bugs fixed

- Add the scale back [#142](https://github.com/geojupyter/jupytergis/pull/142) ([@arjxn-py](https://github.com/arjxn-py))
- Add back ShapeFile Support [#141](https://github.com/geojupyter/jupytergis/pull/141) ([@arjxn-py](https://github.com/arjxn-py))
- Fix jupyterlite issue [#138](https://github.com/geojupyter/jupytergis/pull/138) ([@trungleduc](https://github.com/trungleduc))

### Maintenance and upkeep improvements

- Notebook renderer: Use SharedModelFactory to create shared model [#145](https://github.com/geojupyter/jupytergis/pull/145) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-09-13&to=2024-09-18&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2024-09-13..2024-09-18&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-09-13..2024-09-18&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-09-13..2024-09-18&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-09-13..2024-09-18&type=Issues) | [@trungleduc](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Atrungleduc+updated%3A2024-09-13..2024-09-18&type=Issues)

## 0.1.1

**Although the version number can be misleading, this is the very first of many JupyterGIS releases 📡 🌍**

([Full Changelog](https://github.com/geojupyter/jupytergis/compare/951e5f31e353c7e074680a058be9b9f57d0f7402...1f3698e4e444856de7932e52c7e4b4577ed06220))

### Enhancements made

- Enable min/max values for tif layers [#137](https://github.com/geojupyter/jupytergis/pull/137) ([@gjmooney](https://github.com/gjmooney))
- Console view [#136](https://github.com/geojupyter/jupytergis/pull/136) ([@martinRenou](https://github.com/martinRenou))
- Improve toolbar [#135](https://github.com/geojupyter/jupytergis/pull/135) ([@martinRenou](https://github.com/martinRenou))
- Set Qt offscreen in jupytergis-qgis [#131](https://github.com/geojupyter/jupytergis/pull/131) ([@martinRenou](https://github.com/martinRenou))
- Small context menus improvements + add symbology menu [#129](https://github.com/geojupyter/jupytergis/pull/129) ([@martinRenou](https://github.com/martinRenou))
- More homogeneous CSS with the file browser [#128](https://github.com/geojupyter/jupytergis/pull/128) ([@martinRenou](https://github.com/martinRenou))
- Add symbology panel [#123](https://github.com/geojupyter/jupytergis/pull/123) ([@gjmooney](https://github.com/gjmooney))
- Use extent instead of center position and zoom [#119](https://github.com/geojupyter/jupytergis/pull/119) ([@brichet](https://github.com/brichet))
- Basic export from JGIS to QGIS file [#118](https://github.com/geojupyter/jupytergis/pull/118) ([@brichet](https://github.com/brichet))
- Switch to OpenLayers for the main view [#112](https://github.com/geojupyter/jupytergis/pull/112) ([@gjmooney](https://github.com/gjmooney))
- Terrain: allow to really exaggerate by removing the maximum [#105](https://github.com/geojupyter/jupytergis/pull/105) ([@martinRenou](https://github.com/martinRenou))
- #35 Add shapefile support [#104](https://github.com/geojupyter/jupytergis/pull/104) ([@arjxn-py](https://github.com/arjxn-py))
- Add StateDB to save UI state [#103](https://github.com/geojupyter/jupytergis/pull/103) ([@gjmooney](https://github.com/gjmooney))
- Notebook filters [#100](https://github.com/geojupyter/jupytergis/pull/100) ([@gjmooney](https://github.com/gjmooney))
- Add Scale to the basemap [#96](https://github.com/geojupyter/jupytergis/pull/96) ([@arjxn-py](https://github.com/arjxn-py))
- Add filtering in layers [#92](https://github.com/geojupyter/jupytergis/pull/92) ([@gjmooney](https://github.com/gjmooney))
- Add URL/tiles distinction and PM Tiles support [#91](https://github.com/geojupyter/jupytergis/pull/91) ([@gjmooney](https://github.com/gjmooney))
- Drag and drop layers [#90](https://github.com/geojupyter/jupytergis/pull/90) ([@brichet](https://github.com/brichet))
- Automatically infer source layer from Vector tile [#89](https://github.com/geojupyter/jupytergis/pull/89) ([@martinRenou](https://github.com/martinRenou))
- Reverse the layer order in side panel [#85](https://github.com/geojupyter/jupytergis/pull/85) ([@brichet](https://github.com/brichet))
- Add python API for image and video layers [#83](https://github.com/geojupyter/jupytergis/pull/83) ([@gjmooney](https://github.com/gjmooney))
- Add image and video support [#79](https://github.com/geojupyter/jupytergis/pull/79) ([@gjmooney](https://github.com/gjmooney))
- Allow opening basic QGIS files [#78](https://github.com/geojupyter/jupytergis/pull/78) ([@martinRenou](https://github.com/martinRenou))
- Add color picker for hillshade shadow color [#76](https://github.com/geojupyter/jupytergis/pull/76) ([@gjmooney](https://github.com/gjmooney))
- Add pitch and bearing to map options [#75](https://github.com/geojupyter/jupytergis/pull/75) ([@gjmooney](https://github.com/gjmooney))
- Improve form CSS [#74](https://github.com/geojupyter/jupytergis/pull/74) ([@martinRenou](https://github.com/martinRenou))
- Add keyboard shortcuts to sources panel [#68](https://github.com/geojupyter/jupytergis/pull/68) ([@gjmooney](https://github.com/gjmooney))
- Add support for 3d displays [#64](https://github.com/geojupyter/jupytergis/pull/64) ([@gjmooney](https://github.com/gjmooney))
- Add a source panel [#60](https://github.com/geojupyter/jupytergis/pull/60) ([@brichet](https://github.com/brichet))
- Keyboard shortcuts [#58](https://github.com/geojupyter/jupytergis/pull/58) ([@gjmooney](https://github.com/gjmooney))
- Update minZoom value for buildings example [#50](https://github.com/geojupyter/jupytergis/pull/50) ([@martinRenou](https://github.com/martinRenou))
- Add Context menu to layer tree items [#48](https://github.com/geojupyter/jupytergis/pull/48) ([@gjmooney](https://github.com/gjmooney))
- Attribution controls and navigation controls [#43](https://github.com/geojupyter/jupytergis/pull/43) ([@martinRenou](https://github.com/martinRenou))
- Notebook API [#38](https://github.com/geojupyter/jupytergis/pull/38) ([@martinRenou](https://github.com/martinRenou))
- Vector tile source [#37](https://github.com/geojupyter/jupytergis/pull/37) ([@martinRenou](https://github.com/martinRenou))
- Store map position in schema [#34](https://github.com/geojupyter/jupytergis/pull/34) ([@martinRenou](https://github.com/martinRenou))
- Rework custom raster layer creation [#32](https://github.com/geojupyter/jupytergis/pull/32) ([@martinRenou](https://github.com/martinRenou))
- Add geoJSON source and layer [#30](https://github.com/geojupyter/jupytergis/pull/30) ([@brichet](https://github.com/brichet))
- Rework object properties + format url properly [#29](https://github.com/geojupyter/jupytergis/pull/29) ([@martinRenou](https://github.com/martinRenou))
- Support importing QGIS project [#28](https://github.com/geojupyter/jupytergis/pull/28) ([@davidbrochart](https://github.com/davidbrochart))
- Add layer in the layers tree from the GIS model [#22](https://github.com/geojupyter/jupytergis/pull/22) ([@brichet](https://github.com/brichet))
- Object properties panel [#20](https://github.com/geojupyter/jupytergis/pull/20) ([@martinRenou](https://github.com/martinRenou))
- Use event in main view [#19](https://github.com/geojupyter/jupytergis/pull/19) ([@brichet](https://github.com/brichet))
- Add a layers panel [#17](https://github.com/geojupyter/jupytergis/pull/17) ([@brichet](https://github.com/brichet))
- Add raster layer gallery [#16](https://github.com/geojupyter/jupytergis/pull/16) ([@martinRenou](https://github.com/martinRenou))
- Allow for creating tile layers [#6](https://github.com/geojupyter/jupytergis/pull/6) ([@martinRenou](https://github.com/martinRenou))

### Bugs fixed

- Fix form for vectortilelayer [#126](https://github.com/geojupyter/jupytergis/pull/126) ([@martinRenou](https://github.com/martinRenou))
- fix notebook and qgis ydocs [#122](https://github.com/geojupyter/jupytergis/pull/122) ([@brichet](https://github.com/brichet))
- Add try/except case in the gallery building [#113](https://github.com/geojupyter/jupytergis/pull/113) ([@martinRenou](https://github.com/martinRenou))
- Fix examples schemas [#110](https://github.com/geojupyter/jupytergis/pull/110) ([@martinRenou](https://github.com/martinRenou))
- Fix select bug when creatng mutltiple new layers [#108](https://github.com/geojupyter/jupytergis/pull/108) ([@gjmooney](https://github.com/gjmooney))
- Fix layer removal bug [#101](https://github.com/geojupyter/jupytergis/pull/101) ([@gjmooney](https://github.com/gjmooney))
- Fix the layer order by making a copy of the array before reversing it [#88](https://github.com/geojupyter/jupytergis/pull/88) ([@brichet](https://github.com/brichet))
- Disable form validation at startup if it is invalid [#84](https://github.com/geojupyter/jupytergis/pull/84) ([@brichet](https://github.com/brichet))
- Fix a wrong comparison handling the unused statut of a source [#80](https://github.com/geojupyter/jupytergis/pull/80) ([@brichet](https://github.com/brichet))
- New file fix [#77](https://github.com/geojupyter/jupytergis/pull/77) ([@gjmooney](https://github.com/gjmooney))
- Fix source removal [#70](https://github.com/geojupyter/jupytergis/pull/70) ([@martinRenou](https://github.com/martinRenou))
- Pin reacttrs [#63](https://github.com/geojupyter/jupytergis/pull/63) ([@martinRenou](https://github.com/martinRenou))
- Fix context menu issue [#61](https://github.com/geojupyter/jupytergis/pull/61) ([@gjmooney](https://github.com/gjmooney))
- Fix undo bug [#57](https://github.com/geojupyter/jupytergis/pull/57) ([@gjmooney](https://github.com/gjmooney))
- Fix a typo on the layer tree observer [#56](https://github.com/geojupyter/jupytergis/pull/56) ([@brichet](https://github.com/brichet))
- Fix bot for updating snapshots [#52](https://github.com/geojupyter/jupytergis/pull/52) ([@martinRenou](https://github.com/martinRenou))
- Files sort keys [#49](https://github.com/geojupyter/jupytergis/pull/49) ([@martinRenou](https://github.com/martinRenou))
- Fix opacity step [#42](https://github.com/geojupyter/jupytergis/pull/42) ([@martinRenou](https://github.com/martinRenou))
- Fix thumnbails in script [#27](https://github.com/geojupyter/jupytergis/pull/27) ([@gjmooney](https://github.com/gjmooney))
- Fix new layer in map [#26](https://github.com/geojupyter/jupytergis/pull/26) ([@brichet](https://github.com/brichet))
- Clean the layer panel if there is no GIS widget in the tracker [#23](https://github.com/geojupyter/jupytergis/pull/23) ([@brichet](https://github.com/brichet))
- Fix the collaborative document [#18](https://github.com/geojupyter/jupytergis/pull/18) ([@brichet](https://github.com/brichet))

### Maintenance and upkeep improvements

- Update releaser workflows [#134](https://github.com/geojupyter/jupytergis/pull/134) ([@martinRenou](https://github.com/martinRenou))
- Fix CI [#130](https://github.com/geojupyter/jupytergis/pull/130) ([@martinRenou](https://github.com/martinRenou))
- Some code cleaning [#124](https://github.com/geojupyter/jupytergis/pull/124) ([@brichet](https://github.com/brichet))
- Fix UI tests [#116](https://github.com/geojupyter/jupytergis/pull/116) ([@brichet](https://github.com/brichet))
- Update repo links [#111](https://github.com/geojupyter/jupytergis/pull/111) ([@martinRenou](https://github.com/martinRenou))
- Attempt to fix the bot behavior [#97](https://github.com/geojupyter/jupytergis/pull/97) ([@martinRenou](https://github.com/martinRenou))
- Commands refactor [#86](https://github.com/geojupyter/jupytergis/pull/86) ([@gjmooney](https://github.com/gjmooney))
- Rework tests [#73](https://github.com/geojupyter/jupytergis/pull/73) ([@gjmooney](https://github.com/gjmooney))
- Bump ypywidgets>=0.9.0 [#65](https://github.com/geojupyter/jupytergis/pull/65) ([@davidbrochart](https://github.com/davidbrochart))
- Refactor form building [#55](https://github.com/geojupyter/jupytergis/pull/55) ([@martinRenou](https://github.com/martinRenou))
- Remove OCC from build env [#53](https://github.com/geojupyter/jupytergis/pull/53) ([@martinRenou](https://github.com/martinRenou))
- Fix linting [#45](https://github.com/geojupyter/jupytergis/pull/45) ([@martinRenou](https://github.com/martinRenou))
- Cleanup [#31](https://github.com/geojupyter/jupytergis/pull/31) ([@martinRenou](https://github.com/martinRenou))
- Remove the installation of server extension [#25](https://github.com/geojupyter/jupytergis/pull/25) ([@brichet](https://github.com/brichet))
- Drop YJGIS 'source' root type [#21](https://github.com/geojupyter/jupytergis/pull/21) ([@davidbrochart](https://github.com/davidbrochart))
- Linting [#15](https://github.com/geojupyter/jupytergis/pull/15) ([@martinRenou](https://github.com/martinRenou))
- Add jupyterlab build dependency [#5](https://github.com/geojupyter/jupytergis/pull/5) ([@davidbrochart](https://github.com/davidbrochart))
- Add CI [#2](https://github.com/geojupyter/jupytergis/pull/2) ([@martinRenou](https://github.com/martinRenou))

### Documentation improvements

- Update screenshot to show collaborators [#133](https://github.com/geojupyter/jupytergis/pull/133) ([@martinRenou](https://github.com/martinRenou))
- Add basic README [#132](https://github.com/geojupyter/jupytergis/pull/132) ([@martinRenou](https://github.com/martinRenou))
- Fix examples + fix filters schema + proper file validation error message [#107](https://github.com/geojupyter/jupytergis/pull/107) ([@martinRenou](https://github.com/martinRenou))
- Update JupyterLite examples [#106](https://github.com/geojupyter/jupytergis/pull/106) ([@martinRenou](https://github.com/martinRenou))
- Update Contributing Guide for Developer Installation [#81](https://github.com/geojupyter/jupytergis/pull/81) ([@arjxn-py](https://github.com/arjxn-py))

### Other merged PRs

- Attempt to fix the bot: part 2 [#121](https://github.com/geojupyter/jupytergis/pull/121) ([@martinRenou](https://github.com/martinRenou))
- Attempt to fix bot [#120](https://github.com/geojupyter/jupytergis/pull/120) ([@martinRenou](https://github.com/martinRenou))

### Contributors to this release

([GitHub contributors page for this release](https://github.com/geojupyter/jupytergis/graphs/contributors?from=2024-06-11&to=2024-09-13&type=c))

[@arjxn-py](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Aarjxn-py+updated%3A2024-06-11..2024-09-13&type=Issues) | [@brichet](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Abrichet+updated%3A2024-06-11..2024-09-13&type=Issues) | [@davidbrochart](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Adavidbrochart+updated%3A2024-06-11..2024-09-13&type=Issues) | [@github-actions](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agithub-actions+updated%3A2024-06-11..2024-09-13&type=Issues) | [@gjmooney](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3Agjmooney+updated%3A2024-06-11..2024-09-13&type=Issues) | [@martinRenou](https://github.com/search?q=repo%3Ageojupyter%2Fjupytergis+involves%3AmartinRenou+updated%3A2024-06-11..2024-09-13&type=Issues)
