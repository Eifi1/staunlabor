"""The tests of what the branch changes: the pre-push hook's half of the suite.

The whole suite is 46,000 tests, near two hours on a laptop with 1245 exhibits, and
GitHub runs all of it on every pull request. Before a push this runs

* every test of an exhibit the branch touches: its page, its port, its engine, its
  check cases and the cases its port is held to. An engine module, a check helper or a
  simulation touches every exhibit that imports it (the walk is the checks'
  fingerprint's own);
* the site's own tests, exhibits or none: the accounts, the API, the catalogues, the
  layout, and every test file the branch itself changes.

What it deliberately leaves to GitHub: the pages of exhibits the branch does not touch,
also when a part they share changes (it says so), the four files that go through every
exhibit there is (``EVERY_EXHIBIT``), and the coverage.

    cd backend && uv run python ../scripts/check-changed.py            # run them
    cd backend && uv run python ../scripts/check-changed.py --list     # only say which
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
import tempfile
from collections.abc import Iterable
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "backend"), str(ROOT / "scripts")]

from staunlabor.domain import checks  # noqa: E402

FRONTEND = ROOT / "frontend"
BACKEND = ROOT / "backend"
PAGES = "frontend/src/features/experiments/"
WORDS = "frontend/src/shared/i18n/locales/exhibits/"
#: They draw or replay every exhibit, minutes each; run here only with the list itself.
EVERY_EXHIBIT = ("experiments.test.tsx", "questions.test.tsx", "simulate.test.ts", "routes-")
#: What those files are about, beside the exhibits.
THE_LIST = re.compile(r"/(overview|exhibits-page|exhibit-cards|exhibit-preview|questions-page|random)[\w-]*\.tsx?$")
#: The first exhibits' tests stand together in these.
FIRST_PAGES = ("exhibits-1.test.tsx", "exhibits-2.test.tsx")


@dataclass
class Plan:
    """What the branch touches and the tests that follow from it."""

    exhibits: set[str] = field(default_factory=set)
    #: Changed files no exhibit owns.
    shared: list[str] = field(default_factory=list)
    vitest: list[str] = field(default_factory=list)
    #: The ports' describes by their exhibit's name; ``None``: every one.
    ports: str | None = ""
    pytest: list[str] = field(default_factory=list)


def _git(*args: str) -> list[str]:
    done = subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True)
    return done.stdout.splitlines()


def changed() -> set[str]:
    """Every path the branch differs in from main, the working tree included."""
    base = _git("merge-base", "HEAD", "origin/main")[0]
    return {*_git("diff", "--name-only", base), *_git("ls-files", "--others", "--exclude-standard")}


@cache
def _imports(module: str) -> frozenset[str]:
    return frozenset(checks._imports(checks._source(module), module.rpartition(".")[0]))


def _modules(exhibit: str) -> set[str]:
    """The modules the exhibit's fingerprint covers, by the same walk."""
    todo = {f"{checks._CHECKS}.{checks._NAMED_APART.get(exhibit, exhibit)}"}
    seen: set[str] = set()
    while todo:
        module = todo.pop()
        seen.add(module)
        todo |= _imports(module) - seen
    return seen


def _walks() -> dict[str, set[str]]:
    """Each engine and check module's path → the exhibits whose cases stand on it."""
    users: dict[str, set[str]] = {}
    for exhibit in checks.exhibits():
        for module in _modules(exhibit):
            users.setdefault("backend/" + module.replace(".", "/") + ".py", set()).add(exhibit)
    return users


def _simulation_users(names: Iterable[str]) -> dict[str, set[str]]:
    """Each simulation's path → the exhibits whose own files import it, directly or
    through another simulation."""
    folder = ROOT / PAGES
    imported: dict[str, set[str]] = {}
    for file in (folder / "simulate").glob("*.ts"):
        found = re.findall(r'from "\./([\w-]+)"', file.read_text(encoding="utf-8"))
        imported[file.stem] = set(found)
    known = set(names)
    users: dict[str, set[str]] = {}
    for file in folder.glob("*.ts*"):
        exhibit = file.stem.split("-")[0]
        if exhibit not in known or ".test." in file.name:
            continue
        todo = set(re.findall(r'simulate/([\w-]+)"', file.read_text(encoding="utf-8")))
        seen: set[str] = set()
        while todo:
            one = todo.pop()
            seen.add(one)
            todo |= imported.get(one, set()) - seen
        for one in seen:
            users.setdefault(f"{PAGES}simulate/{one}.ts", set()).add(exhibit)
    return users


def _named(path: str, names: set[str]) -> str | None:
    """The exhibit whose own file this is, by the file's name."""
    if path.startswith(WORDS):
        return path.removeprefix(WORDS).split("/")[0]
    if path.startswith(PAGES):
        own = re.split(r"[-.]", Path(path).name)[0]
        return own if own in names else None
    test = re.fullmatch(r"backend/tests/unit/test_experiment_(\w+)\.py", path)
    return test.group(1) if test and test.group(1) in names else None


def _touched(paths: set[str], plan: Plan) -> None:
    names = set(checks.exhibits())
    users = _walks()
    for path, exhibits in _simulation_users(names).items():
        users.setdefault(path, set()).update(exhibits)
    for path in sorted(paths):
        own = _named(path, names)
        found = users.get(path, set()) | ({own} if own else set())
        plan.exhibits |= found
        if not found and path.startswith(("frontend/src/", "backend/staunlabor/")):
            plan.shared.append(path)


def _frontend(paths: set[str], plan: Plan) -> None:
    names = set(checks.exhibits())
    the_list = any(THE_LIST.search(path) for path in paths)
    without_a_page_test = False
    for exhibit in plan.exhibits:
        without_a_page_test |= not (ROOT / PAGES / f"{exhibit}-page.test.tsx").exists()
    for file in sorted((FRONTEND / "src").rglob("*.test.ts*")):
        path = file.relative_to(ROOT).as_posix()
        owner = _named(path, names)
        if owner is not None:
            wanted = owner in plan.exhibits
        elif file.name in FIRST_PAGES:
            wanted = without_a_page_test
        elif file.name.startswith(EVERY_EXHIBIT):
            wanted = the_list and file.name != "simulate.test.ts"
        else:
            wanted = True
        if wanted or (path in paths and file.name != "simulate.test.ts"):
            plan.vitest.append(file.relative_to(FRONTEND).as_posix())
    # A port's describe names its exhibit in brackets; the first exhibits' do not.
    described = set(
        re.findall(r'^describe\(".*\((\w+)\)', (ROOT / PAGES / "simulate/simulate.test.ts").read_text(), re.M)
    )
    whole = plan.exhibits - described
    plan.ports = None if whole else "|".join(rf"\({name}\)" for name in sorted(plan.exhibits))


def _backend(plan: Plan) -> None:
    from tests.unit.test_experiments_browser import WRITERS

    heavy = {"test_checks.py", "test_checks_file.py", "test_experiments.py", "test_experiments_browser.py"}
    unit = BACKEND / "tests" / "unit"
    others = [f for f in unit.glob("test_*.py") if not f.name.startswith("test_experiment_") and f.name not in heavy]
    plan.pytest = ["tests/api", *(f"tests/unit/{f.name}" for f in sorted(others))]
    if not plan.exhibits:
        return
    first = False
    for exhibit in sorted(plan.exhibits):
        if (unit / f"test_experiment_{exhibit}.py").exists():
            plan.pytest.append(f"tests/unit/test_experiment_{exhibit}.py")
        else:
            first = True
        meets = "tests/unit/test_checks.py::test_the_engine_meets_every_limiting_case_within_its_tolerance"
        plan.pytest += [f"{meets}[{exhibit}-{case.key}]" for case in checks.cases(exhibit)]
        answers = "tests/unit/test_checks_file.py::test_the_pages_checks_are_what_the_engine_and_the_cases_answer"
        plan.pytest.append(f"{answers}[{exhibit}]")
    if first:
        plan.pytest.append("tests/unit/test_experiments.py")
    # The first exhibits' cases are worked out with the first writer's.
    writers = {name if name in WRITERS else WRITERS[0] for name in plan.exhibits}
    held = "tests/unit/test_experiments_browser.py::test_the_browser_s_cases_are_what_the_engine_answers"
    plan.pytest += [f"{held}[{name}]" for name in sorted(writers)]
    # File by file: pytest collects a file anew each time the list comes back to it, and 269
    # exhibits' lists, dealt by exhibit, took 4 GB a worker before the first test ran.
    plan.pytest.sort(key=lambda chosen: chosen.split("::")[0])


def planned(paths: set[str]) -> Plan:
    plan = Plan()
    _touched(paths, plan)
    _frontend(paths, plan)
    _backend(plan)
    return plan


def _say(plan: Plan) -> None:
    print(f"{len(plan.exhibits)} exhibits touched: {', '.join(sorted(plan.exhibits)) or 'none'}")
    print(f"{len(plan.vitest)} frontend test files, {len(plan.pytest)} backend selections")
    if plan.shared:
        print(f"{len(plan.shared)} shared files changed; the other exhibits' pages with them are GitHub's to test:")
        print("".join(f"  {path}\n" for path in plan.shared[:12]), end="")
    sys.stdout.flush()


def run(plan: Plan) -> int:
    """Every part run even after a red one, so one push shows all there is to mend."""
    codes = []
    if plan.vitest:
        codes.append(subprocess.run(["npx", "vitest", "run", *plan.vitest], cwd=FRONTEND).returncode)
    if plan.exhibits:
        chosen = ["-t", plan.ports] if plan.ports else []
        ports = "src/features/experiments/simulate/simulate.test.ts"
        codes.append(subprocess.run(["npx", "vitest", "run", ports, *chosen], cwd=FRONTEND).returncode)
    # Through a file: a series' cases are more arguments than a command line holds.
    with tempfile.NamedTemporaryFile("w", suffix=".txt", encoding="utf-8") as selection:
        selection.write("\n".join(plan.pytest) + "\n")
        selection.flush()
        python = [sys.executable, "-m", "pytest", "-q", "-n", "auto", "--dist", "worksteal", f"@{selection.name}"]
        codes.append(subprocess.run(python, cwd=BACKEND, env=os.environ).returncode)
    return max(codes)


if __name__ == "__main__":
    the_plan = planned(changed())
    _say(the_plan)
    sys.exit(0 if "--list" in sys.argv[1:] else run(the_plan))
