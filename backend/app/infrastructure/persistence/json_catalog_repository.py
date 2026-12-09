import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.domain.exceptions import ConfigurationError, ErrorCode
from app.domain.models import TestTemplate, TestTemplateGroup, TestTemplateItem
from app.domain.ports import CatalogRepositoryPort


def _parse_template(raw: dict[str, Any]) -> TestTemplate:
    groups = tuple(
        TestTemplateGroup(
            id=str(group["id"]),
            label=str(group["label"]),
            score_kind=str(group["score_kind"]),
            items=tuple(
                TestTemplateItem(
                    key=str(item["key"]),
                    label=str(item["label"]),
                    is_total=bool(item.get("is_total", False)),
                    default_cutoff=(
                        float(item["default_cutoff"])
                        if item.get("default_cutoff") is not None
                        else None
                    ),
                    max_score=(
                        float(item["max_score"])
                        if item.get("max_score") is not None
                        else None
                    ),
                )
                for item in group.get("items", [])
            ),
        )
        for group in raw.get("groups", [])
    )
    return TestTemplate(
        code=str(raw["code"]),
        name=str(raw["name"]),
        short_name=str(raw["short_name"]),
        category=str(raw["category"]),
        ui_type=str(raw["ui_type"]),
        has_chart=bool(raw.get("has_chart", False)),
        variants=tuple(str(v) for v in raw.get("variants", [])),
        description=str(raw.get("description", "")),
        groups=groups,
    )


class JsonCatalogRepository(CatalogRepositoryPort):
    def __init__(self, catalog_path: Path | None = None) -> None:
        self._catalog_path = catalog_path or (
            Path(__file__).resolve().parent.parent.parent / "data" / "catalog.json"
        )

    @lru_cache(maxsize=1)
    def _load_cached(self) -> tuple[list[dict[str, Any]], dict[str, TestTemplate]]:
        try:
            with self._catalog_path.open("r", encoding="utf-8") as fh:
                raw_list: list[dict[str, Any]] = json.load(fh)
            templates_map = {str(item["code"]): _parse_template(item) for item in raw_list}
            return raw_list, templates_map
        except Exception as exc:
            raise ConfigurationError(
                ErrorCode.CATALOG_LOAD_FAILED,
                "No se pudo cargar el catálogo interno de tests.",
            ) from exc

    def list_serialized_templates(self) -> list[dict[str, Any]]:
        raw_list, _ = self._load_cached()
        return raw_list

    def get_templates_map(self) -> dict[str, TestTemplate]:
        _, templates_map = self._load_cached()
        return templates_map
