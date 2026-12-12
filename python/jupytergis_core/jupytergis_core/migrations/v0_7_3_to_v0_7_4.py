"""Migration from schema version 0.7.3 to 0.7.4.

Story segments saved an EPSG:3857 ``extent`` and flew to its center. They now
save that center as ``latitude`` and ``longitude``.
"""

import math
from typing import Any

EARTH_RADIUS = 6378137


def migrate(doc: dict[str, Any]) -> dict[str, Any]:
    layers = dict(doc.get("layers", {}))

    for layer_id, layer in layers.items():
        if not isinstance(layer, dict) or layer.get("type") != "StorySegmentLayer":
            continue

        params = layer.get("parameters") or {}
        if not params.get("extent"):
            continue

        extent = params["extent"]
        x = (extent[0] + extent[2]) / 2
        y = (extent[1] + extent[3]) / 2

        layers[layer_id] = {
            **layer,
            "parameters": {
                **{k: v for k, v in params.items() if k != "extent"},
                "latitude": math.degrees(
                    2 * math.atan(math.exp(y / EARTH_RADIUS)) - math.pi / 2,
                ),
                "longitude": math.degrees(x / EARTH_RADIUS),
            },
        }

    return {**doc, "layers": layers}
