import json
from functools import lru_cache
from pathlib import Path
from typing import Any

CATALOG_PATH = Path(__file__).resolve().parent.parent / "data" / "catalog.json"


@lru_cache
def load_catalog() -> list[dict[str, Any]]:
    """Load the built-in test template catalog from disk."""
    with CATALOG_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def get_template_by_code(code: str) -> dict[str, Any] | None:
    """Return a test template dictionary matching `code`."""
    for tpl in load_catalog():
        if tpl["code"] == code:
            return tpl
    return None


def get_templates_map() -> dict[str, dict[str, Any]]:
    """Return a dict mapping template code -> template definition."""
    return {tpl["code"]: tpl for tpl in load_catalog()}
