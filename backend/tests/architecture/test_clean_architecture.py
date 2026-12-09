import ast
from pathlib import Path
import tokenize

BACKEND_ROOT = Path(__file__).resolve().parent.parent.parent
APP_ROOT = BACKEND_ROOT / "app"
API_ROOT = BACKEND_ROOT / "api"

FORBIDDEN_IN_DOMAIN = {
    "fastapi",
    "starlette",
    "pydantic",
    "supabase",
    "postgrest",
    "google",
    "docx",
    "matplotlib",
    "jwt",
    "dotenv",
}


def _iter_python_files(root: Path) -> list[Path]:
    return sorted(p for p in root.rglob("*.py") if "__pycache__" not in p.parts)


def _module_name_from_path(path: Path) -> str:
    rel = path.relative_to(BACKEND_ROOT).with_suffix("")
    parts = list(rel.parts)
    if parts[-1] == "__init__":
        parts = parts[:-1]
    return ".".join(parts)


def _extract_imported_modules(path: Path) -> set[str]:
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    imports: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imports.add(alias.name)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imports.add(node.module)
    return imports


def test_domain_layer_has_zero_framework_or_outer_layer_dependencies():
    violations: list[str] = []
    for path in _iter_python_files(APP_ROOT / "domain"):
        for mod in _extract_imported_modules(path):
            top = mod.split(".")[0]
            if top in FORBIDDEN_IN_DOMAIN:
                violations.append(f"{path.name}: imports {mod}")
            if mod.startswith(("app.application", "app.infrastructure", "app.presentation")):
                violations.append(f"{path.name}: imports outer layer {mod}")
    assert violations == []


def test_application_layer_depends_only_on_domain_and_stdlib():
    violations: list[str] = []
    for path in _iter_python_files(APP_ROOT / "application"):
        for mod in _extract_imported_modules(path):
            top = mod.split(".")[0]
            if top in FORBIDDEN_IN_DOMAIN:
                violations.append(f"{path.name}: imports {mod}")
            if mod.startswith(("app.infrastructure", "app.presentation")):
                violations.append(f"{path.name}: imports outer layer {mod}")
    assert violations == []


def test_infrastructure_layer_never_imports_presentation_or_fastapi():
    violations: list[str] = []
    for path in _iter_python_files(APP_ROOT / "infrastructure"):
        for mod in _extract_imported_modules(path):
            top = mod.split(".")[0]
            if top in {"fastapi", "starlette"} or mod.startswith("app.presentation"):
                violations.append(f"{path.name}: imports {mod}")
    assert violations == []


def test_controllers_never_bypass_use_cases_to_access_infrastructure_or_orm():
    violations: list[str] = []
    controllers_dir = APP_ROOT / "presentation" / "controllers"
    for path in _iter_python_files(controllers_dir):
        if path.name != "__init__.py":
            assert path.name.endswith("_controller.py")
        source = path.read_text(encoding="utf-8")
        assert ".table(" not in source
        assert ".rpc(" not in source
        for mod in _extract_imported_modules(path):
            if mod.startswith("app.infrastructure") or mod.split(".")[0] in {"supabase", "google", "docx"}:
                violations.append(f"{path.name}: imports {mod}")
    assert violations == []


def test_schemas_follow_naming_convention():
    schemas_dir = APP_ROOT / "presentation" / "schemas"
    for path in _iter_python_files(schemas_dir):
        if path.name != "__init__.py":
            assert path.name.endswith("_schemas.py")


def test_production_code_contains_zero_select_star_queries():
    for path in _iter_python_files(APP_ROOT):
        content = path.read_text(encoding="utf-8")
        assert '.select("*")' not in content
        assert ".select('*')" not in content


def test_production_code_contains_zero_comments_and_zero_docstrings():
    for root in (APP_ROOT, API_ROOT):
        for path in _iter_python_files(root):
            with path.open("rb") as fh:
                comments = [
                    tok
                    for tok in tokenize.tokenize(fh.readline)
                    if tok.type == tokenize.COMMENT
                ]
            assert comments == [], f"Found comments in {path}: {comments}"

            tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
            assert ast.get_docstring(tree, clean=False) is None, f"Module docstring in {path}"
            for node in ast.walk(tree):
                if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
                    assert ast.get_docstring(node, clean=False) is None, (
                        f"Docstring in {path}:{node.name}"
                    )


def test_no_circular_imports_across_app_modules():
    graph: dict[str, set[str]] = {}
    for path in _iter_python_files(APP_ROOT):
        mod_name = _module_name_from_path(path)
        deps = {m for m in _extract_imported_modules(path) if m.startswith("app.")}
        graph[mod_name] = deps

    visiting: set[str] = set()
    visited: set[str] = set()

    def dfs(node: str, stack: list[str]) -> None:
        if node in visited:
            return
        assert node not in visiting, f"Circular import detected: {' -> '.join(stack + [node])}"
        visiting.add(node)
        for dep in graph.get(node, ()):
            dfs(dep, stack + [node])
        visiting.remove(node)
        visited.add(node)

    for module in graph:
        dfs(module, [])
