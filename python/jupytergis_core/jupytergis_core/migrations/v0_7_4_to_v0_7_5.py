"""Migration from schema version 0.7.4 to 0.7.5.

A layer comparison saved its two layer ids as ``layers``, left first. It now
saves a list of layer ids for each side of the divider, as ``left`` and
``right``, so that several layers can be compared on each side.
"""

from typing import Any


def migrate(doc: dict[str, Any]) -> dict[str, Any]:
    options = doc.get("options") or {}
    comparison = options.get("comparison")
    if not isinstance(comparison, dict) or "layers" not in comparison:
        return doc

    layers = comparison["layers"]
    rest = {k: v for k, v in comparison.items() if k != "layers"}

    return {
        **doc,
        "options": {
            **options,
            "comparison": {**rest, "left": [layers[0]], "right": [layers[1]]},
        },
    }
