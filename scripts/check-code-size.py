"""Size check for the backend: files, functions and complexity, against a baseline.

Run by `npm run check:size:backend` (so by `npm run check`, the pre-push gate, and by
CI's "Code size" step), from backend/: ``uv run --no-sync python ../scripts/check-code-size.py``.

The limits (Marcel, 2026-12-11; taken from keksdose's script, the same in keksdose and
kurvenschmiede):

- a FILE has at most 600 code lines (target 400);
- a FUNCTION at most 100 code lines (target 50), its nested functions included;
- a function's cyclomatic complexity is at most 15 (ruff's C901, mccabe).

A code line is a line that holds code: blank lines, comments and docstrings do not count,
so the docstrings this codebase writes on purpose cost nothing. Tests and migrations are
not measured; neither are the files in :data:`EXEMPT`, which are long by being lists.

Everything over a limit when the check came in is listed in backend/.code-size-baseline
as ``kind<TAB>value<TAB>path<TAB>name`` (no line numbers, so an edit above a function does
not count as a change), and that list is a ratchet. The check fails when:

- something NEW goes over a limit: split it;
- a listed file or function GREW past its listed value: split it before adding to it;
- a listed entry is no longer over its limit, or no longer exists (it was split, moved
  or renamed): run ``--update``, so the list only ever shrinks.

``--update`` rewrites the baseline from what is measured now. Run it after a split, and
read its diff: a split moves entries (the same value under a new path) or drops them; it
never adds one. Never run it to make a new finding go away.
"""

from __future__ import annotations

import ast
import io
import json
import re
import subprocess
import sys
import tokenize
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "backend" / "staunlabor"
BASELINE = ROOT / "backend" / ".code-size-baseline"

FILE_LIMIT = 600
FUNCTION_LIMIT = 100
COMPLEXITY_LIMIT = 15

# Long by being lists, not logic: what makes a file hard to change is branching, and these
# hold none worth the name. Each with its reason; a file joins only with one.
EXEMPT = {
    # The engine's public names, re-exported one per line for every exhibit's module.
    "staunlabor/domain/experiments/__init__.py",
    # The wire shapes: one class per exhibit, one bounded field per input.
    "staunlabor/domain/schemas/experiments.py",
}


@dataclass(frozen=True)
class Finding:
    kind: str  # "file" | "function" | "complexity"
    value: int
    path: str  # relative to backend/
    name: str  # "" for a file

    @property
    def key(self) -> tuple[str, str, str]:
        return (self.kind, self.path, self.name)

    def line(self) -> str:
        return "\t".join((self.kind, str(self.value), self.path, self.name)).rstrip("\t")


def _sources() -> list[Path]:
    return sorted(p for p in SOURCE.rglob("*.py") if "alembic" not in p.relative_to(SOURCE).parts)


def _code_lines(source: str, tree: ast.Module) -> set[int]:
    """The line numbers that hold code: a token that is not a comment, and not part of a
    docstring (a string standing first in a module, class or function body)."""
    docstrings: set[int] = set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)) and node.body:
            first = node.body[0]
            if (
                isinstance(first, ast.Expr)
                and isinstance(first.value, ast.Constant)
                and isinstance(first.value.value, str)
            ):
                docstrings.update(range(first.lineno, (first.end_lineno or first.lineno) + 1))
    skip = {tokenize.COMMENT, tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.ENDMARKER}
    lines: set[int] = set()
    for token in tokenize.generate_tokens(io.StringIO(source).readline):
        if token.type in skip:
            continue
        lines.update(n for n in range(token.start[0], token.end[0] + 1) if n not in docstrings)
    return lines


def _functions(tree: ast.Module) -> list[tuple[str, ast.FunctionDef | ast.AsyncFunctionDef]]:
    """Every function with its qualified name (``Class.method``, ``outer.inner``); a name
    met twice in one file (a property's getter and setter) is numbered ``#2``, ``#3``."""
    found: list[tuple[str, ast.FunctionDef | ast.AsyncFunctionDef]] = []
    seen: dict[str, int] = {}

    def visit(node: ast.AST, prefix: str) -> None:
        for child in ast.iter_child_nodes(node):
            if isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                name = f"{prefix}{child.name}"
                if not isinstance(child, ast.ClassDef):
                    seen[name] = seen.get(name, 0) + 1
                    found.append((name if seen[name] == 1 else f"{name}#{seen[name]}", child))
                visit(child, f"{name}.")
            else:
                visit(child, prefix)

    visit(tree, "")
    return found


def _complexities() -> dict[tuple[str, int], int]:
    """ruff's C901 over the measured files, as ``(path, def line) -> complexity``."""
    result = subprocess.run(
        [
            "ruff",
            "check",
            "--select",
            "C901",
            "--config",
            f"lint.mccabe.max-complexity = {COMPLEXITY_LIMIT}",
            "--output-format",
            "json",
            "--no-cache",
            "--exit-zero",
            str(SOURCE),
        ],
        capture_output=True,
        text=True,
        check=True,
        cwd=ROOT / "backend",
    )
    out: dict[tuple[str, int], int] = {}
    for item in json.loads(result.stdout):
        match = re.search(r"\((\d+) > \d+\)", item["message"])
        if item["code"] != "C901" or not match:
            raise SystemExit(f"✖ ruff answered something this check cannot read: {item}")
        path = Path(item["filename"]).resolve().relative_to(ROOT / "backend").as_posix()
        out[(path, item["location"]["row"])] = int(match.group(1))
    return out


def measure() -> list[Finding]:
    complexities = _complexities()
    findings: list[Finding] = []
    for file in _sources():
        path = file.relative_to(ROOT / "backend").as_posix()
        if path in EXEMPT:
            continue
        source = file.read_text(encoding="utf-8")
        tree = ast.parse(source)
        code = _code_lines(source, tree)
        if len(code) > FILE_LIMIT:
            findings.append(Finding("file", len(code), path, ""))
        for name, fn in _functions(tree):
            size = sum(1 for n in code if fn.lineno <= n <= (fn.end_lineno or fn.lineno))
            if size > FUNCTION_LIMIT:
                findings.append(Finding("function", size, path, name))
            # ruff reports a function at the line of its `def`, a decorated one included.
            complexity = complexities.pop((path, fn.lineno), None)
            if complexity is not None:
                findings.append(Finding("complexity", complexity, path, name))
    for (path, row), complexity in complexities.items():
        if path not in EXEMPT:
            raise SystemExit(
                f"✖ ruff found complexity {complexity} at {path}:{row}, where this check sees no function."
            )
    return sorted(findings, key=lambda f: f.key)


def read_baseline() -> dict[tuple[str, str, str], int]:
    entries: dict[tuple[str, str, str], int] = {}
    if not BASELINE.exists():
        return entries
    for raw in BASELINE.read_text(encoding="utf-8").splitlines():
        if not raw.strip() or raw.startswith("#"):
            continue
        kind, value, path, *name = raw.split("\t")
        entries[(kind, path, name[0] if name else "")] = int(value)
    return entries


HEADER = """\
# Over a size limit when scripts/check-code-size.py came in (2026-12-11), as
# kind<TAB>value<TAB>path<TAB>name. A ratchet: an entry may shrink or go, never grow, and
# nothing joins it. Rewritten only by `--update`, after a split; see the script's docstring.
"""

LIMITS = {"file": FILE_LIMIT, "function": FUNCTION_LIMIT, "complexity": COMPLEXITY_LIMIT}
UNITS = {"file": "code lines", "function": "code lines", "complexity": "complexity"}


def main(argv: list[str]) -> int:
    findings = measure()
    if "--update" in argv:
        BASELINE.write_text(HEADER + "".join(f.line() + "\n" for f in findings), encoding="utf-8")
        print(f"✔ backend/.code-size-baseline rewritten: {len(findings)} entries.")
        return 0

    baseline = read_baseline()
    measured = {f.key: f for f in findings}
    problems: list[str] = []
    lowered = 0
    for f in findings:
        what = f"{f.path}{' ' + f.name if f.name else ''}"
        listed = baseline.get(f.key)
        if listed is None:
            problems.append(f"new: {what} has {f.value} {UNITS[f.kind]} (limit {LIMITS[f.kind]}) — split it")
        elif f.value > listed:
            problems.append(f"grew: {what} has {f.value} {UNITS[f.kind]}, listed at {listed} — split it first")
        elif f.value < listed:
            lowered += 1
    for key, listed in baseline.items():
        if key not in measured:
            kind, path, name = key
            problems.append(
                f"gone: {path}{' ' + name if name else ''} ({kind}, listed at {listed}) is no longer over "
                "its limit, or was moved — run --update"
            )

    if problems:
        print("✖ Code size (scripts/check-code-size.py; limits: file 600 code lines, function 100, complexity 15):")
        for p in problems:
            print(f"  {p}")
        return 1
    note = f"; {lowered} listed entries shrank (--update records it)" if lowered else ""
    print(f"✔ Code size: nothing new over a limit, nothing grew ({len(findings)} listed entries{note}).")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
