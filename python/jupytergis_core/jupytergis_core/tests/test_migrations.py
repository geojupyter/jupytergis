"""Migration tests.

Each document in ``test-fixtures/migrations/before/``, whatever its schema
version, is migrated to the latest version and must be JSON-equal to the file of
the same name in ``test-fixtures/migrations/after/`` — the same source of truth
as the JS migration tests. Expected files leave ``schemaVersion`` out, so that a
schema bump does not change them.
"""

import json
import uuid
from pathlib import Path
from unittest.mock import patch

import pytest

from jupytergis_core.migrations import migrate
from jupytergis_core.schema import SCHEMA_VERSION

FIXTURES_ROOT = (
    Path(__file__).parents[4] / "packages" / "schema" / "test-fixtures" / "migrations"
)

FIXTURES = sorted((FIXTURES_ROOT / "before").glob("*.jGIS"))


class _FixedUUID:
    """Fake UUID whose str() always returns 'test-uuid'."""

    def __str__(self) -> str:
        return "test-uuid"


def test_has_fixtures() -> None:
    assert FIXTURES


@pytest.mark.parametrize("before", FIXTURES, ids=lambda path: path.name)
def test_migrates_to_the_latest_version(before: Path) -> None:
    doc = json.loads(before.read_text())
    expected = json.loads((FIXTURES_ROOT / "after" / before.name).read_text())

    # Stub UUID so grammar migration fixtures contain deterministic rule ids.
    with patch.object(uuid, "uuid4", return_value=_FixedUUID()):
        migrated = migrate(doc)

    assert migrated.pop("schemaVersion") == SCHEMA_VERSION
    assert migrated == expected
