"""JupyterGIS document migration runner.

Each entry in STEPS is a tuple ``(from_version, to_version, migrate_fn)``
where ``migrate_fn`` takes the parsed document dict and returns a new dict.
Steps must be listed in order and form a contiguous chain.
"""

from typing import Any

from packaging.version import Version

from . import (
    v0_5_to_v0_6,
    v0_6_to_v0_7,
    v0_7_0_to_v0_7_1,
    v0_7_2_to_v0_7_3,
    v0_7_3_to_v0_7_4,
    v0_7_4_to_v0_7_5,
)

STEPS = [
    ("0.5.0", "0.6.0", v0_5_to_v0_6.migrate),
    ("0.6.0", "0.7.0", v0_6_to_v0_7.migrate),
    ("0.7.0", "0.7.1", v0_7_0_to_v0_7_1.migrate),
    ("0.7.1", "0.7.2", lambda doc: doc),
    ("0.7.2", "0.7.3", v0_7_2_to_v0_7_3.migrate),
    ("0.7.3", "0.7.4", v0_7_3_to_v0_7_4.migrate),
    ("0.7.4", "0.7.5", v0_7_4_to_v0_7_5.migrate),
]

DEFAULT_OVERLAY_CONTENT_WIDTH = "100%"
DEFAULT_MAP_PANEL_WIDTH = "25%"


def _is_unset_width(width: Any) -> bool:
    return not isinstance(width, str) or width.strip() == ""


def _normalize_story_overlays(doc: dict[str, Any]) -> dict[str, Any]:
    """Load-time story defaults, without a schema bump.

    Unguided stories become guided, and an unset ``overlayContentWidth``
    becomes 100%. Mirrors ``_normalizeStoryOverlays`` in the TypeScript runner.
    """
    stories = doc.get("stories")
    if not isinstance(stories, dict):
        return doc

    changed = False
    next_stories: dict[str, Any] = {}

    for story_id, story in stories.items():
        if not isinstance(story, dict):
            next_stories[story_id] = story
            continue

        next_story = story
        if story.get("storyType") == "unguided":
            next_story = {**next_story, "storyType": "guided"}
            changed = True
        if _is_unset_width(next_story.get("overlayContentWidth")):
            next_story = {
                **next_story,
                "overlayContentWidth": DEFAULT_OVERLAY_CONTENT_WIDTH,
            }
            changed = True

        next_stories[story_id] = next_story

    return {**doc, "stories": next_stories} if changed else doc


def _normalize_map_panel_widths(doc: dict[str, Any]) -> dict[str, Any]:
    """Load-time default of 25% for the panel width of map story segments.

    Mirrors ``_normalizeMapPanelWidths`` in the TypeScript runner.
    """
    layers = doc.get("layers")
    if not isinstance(layers, dict):
        return doc

    changed = False
    next_layers: dict[str, Any] = {}

    for layer_id, layer in layers.items():
        is_segment = (
            isinstance(layer, dict) and layer.get("type") == "StorySegmentLayer"
        )
        parameters = layer.get("parameters") if is_segment else None
        content = parameters.get("content") if isinstance(parameters, dict) else None
        if (
            not isinstance(content, dict)
            or content.get("contentMode") not in (None, "map")
            or not _is_unset_width(content.get("panelWidth"))
        ):
            next_layers[layer_id] = layer
            continue

        next_layers[layer_id] = {
            **layer,
            "parameters": {
                **parameters,
                "content": {**content, "panelWidth": DEFAULT_MAP_PANEL_WIDTH},
            },
        }
        changed = True

    return {**doc, "layers": next_layers} if changed else doc


def migrate(doc: dict[str, Any], to_version: str | None = None) -> dict[str, Any]:
    """Apply all necessary migration steps to bring *doc* up to *to_version*.

    :param doc: Parsed jGIS document dict.
    :param to_version: Target schema version. Defaults to the current
        ``SCHEMA_VERSION`` if omitted.
    :raises ValueError: If the document's version is newer than the current
        schema version.
    """
    from jupytergis_core.schema import SCHEMA_VERSION

    current = Version(doc.get("schemaVersion", "0.5.0"))
    target = Version(to_version or SCHEMA_VERSION)

    if current > Version(SCHEMA_VERSION):
        raise ValueError(
            f"Newer schema version {current} (supported: {SCHEMA_VERSION})",
        )

    result = dict(doc)
    for _from_v, to_v, fn in STEPS:
        if current < Version(to_v) and Version(to_v) <= target:
            result = fn(result)
            result["schemaVersion"] = to_v
            current = Version(to_v)

    for normalize in (_normalize_story_overlays, _normalize_map_panel_widths):
        result = normalize(result)

    return result
