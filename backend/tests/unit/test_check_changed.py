"""The pre-push hook's choice of tests (``scripts/check-changed.py``): what it leaves out
is only GitHub's to find, so a change must bring every test of the exhibits it reaches."""

from __future__ import annotations

from typing import Any

import pytest

from staunlabor.domain import checks
from tests.unit.written_files import load_script

PAGES = "frontend/src/features/experiments/"


@pytest.fixture(scope="module")
def script() -> Any:
    return load_script("check-changed.py")


@pytest.mark.parametrize(
    "path",
    [
        "backend/staunlabor/domain/experiments/bread_crust.py",
        "backend/staunlabor/domain/checks/crust.py",
        "backend/tests/unit/test_experiment_crust.py",
        "frontend/src/shared/i18n/locales/exhibits/crust/fr.json",
        f"{PAGES}crust-page.tsx",
        f"{PAGES}checks/crust.json",
        f"{PAGES}simulate/crust.ts",
        f"{PAGES}simulate/cases/crust.json",
    ],
)
def test_any_file_of_an_exhibit_brings_its_page_its_port_its_engine_and_its_checks(script: Any, path: str) -> None:
    plan = script.planned({path})
    assert plan.exhibits == {"crust"}
    assert "src/features/experiments/crust-page.test.tsx" in plan.vitest
    assert plan.ports == r"\(crust\)"
    assert "tests/unit/test_experiment_crust.py" in plan.pytest
    chosen = "\n".join(plan.pytest)
    assert all(f"[crust-{case.key}]" in chosen for case in checks.cases("crust"))
    assert chosen.count("[crust]") == 2


def test_a_shared_simulation_brings_every_exhibit_that_runs_on_it(script: Any) -> None:
    assert len(script.planned({f"{PAGES}simulate/numerics.ts"}).exhibits) > 20


def test_a_first_exhibit_without_tests_of_its_own_brings_the_files_they_share(script: Any) -> None:
    plan = script.planned({f"{PAGES}cradle-page.tsx"})
    assert "src/features/experiments/exhibits-1.test.tsx" in plan.vitest
    assert plan.ports is None
    assert "tests/unit/test_experiments.py" in plan.pytest


def test_the_site_s_own_tests_run_whatever_changed_and_a_shared_file_is_named(script: Any) -> None:
    plan = script.planned({f"{PAGES}exhibit-frame.tsx"})
    assert plan.exhibits == set()
    assert plan.shared == [f"{PAGES}exhibit-frame.tsx"]
    assert "src/features/site/site.test.tsx" in plan.vitest
    assert "tests/api" in plan.pytest


def test_the_choice_goes_file_by_file_so_that_pytest_collects_each_file_once(script: Any) -> None:
    plan = script.planned({f"{PAGES}crust-page.tsx", f"{PAGES}adder-page.tsx", f"{PAGES}zebra-page.tsx"})
    files = [chosen.split("::")[0] for chosen in plan.pytest]
    turns = [file for i, file in enumerate(files) if i == 0 or files[i - 1] != file]
    assert len(turns) == len(set(turns))
