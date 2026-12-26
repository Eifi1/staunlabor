"""Ball, cone and cylinder (``archimedes``): the slices against Pythagoras and the lever's law, the volumes against slices summed one by
one and against the sources' formulas.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import archimedes as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import archimedes_figures, archimedes_shares
from staunlabor.domain.experiments import ball_cone_cylinder as engine

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
R = engine.RADIUS_CM
CUTS = (0.0, 5.0, 20.0, 33.3, 50.0, 71.0, 100.0)
STRETCHES = (40.0, 100.0, 150.0, 200.0)


def _slices(way: str, along: float, length: float) -> tuple[float, float, float]:
    """The three slices' areas from the solids' outlines: the ellipse, the straight sides."""
    middle = length / 2
    ball = math.pi * R**2 * (1 - ((along - middle) / middle) ** 2)
    if way == "slices":
        return ball, math.pi * (R * (along - middle) / middle) ** 2, math.pi * R**2
    return ball, math.pi * (2 * R * along / length) ** 2, math.pi * (2 * R) ** 2


@pytest.mark.parametrize("way", ["slices", "lever"])
@pytest.mark.parametrize("stretch", STRETCHES)
@pytest.mark.parametrize("cut", CUTS)
def test_the_shares_are_those_of_the_solids_own_outlines(way, stretch, cut):
    shown = archimedes_figures(engine.Setup(way, cut, stretch))
    assert shown.length_cm == pytest.approx(2 * R * stretch / 100)
    assert shown.along_cm == pytest.approx(shown.length_cm * cut / 100)
    ball, cone, cylinder = _slices(way, shown.along_cm, shown.length_cm)
    assert shown.ball_pct == pytest.approx(100 * ball / cylinder, abs=1e-9)
    assert shown.cone_pct == pytest.approx(100 * cone / cylinder, abs=1e-9)
    assert (shown.ball_pct, shown.cone_pct) == archimedes_shares(way, cut)


@pytest.mark.parametrize("cut", CUTS)
def test_ball_and_double_cone_together_always_make_the_cylinder(cut):
    assert sum(archimedes_shares("slices", cut)) == pytest.approx(100)
    shown = archimedes_figures(engine.Setup("slices", cut))
    assert shown.ball_cm3 + shown.cone_cm3 == pytest.approx(shown.cylinder_cm3)


@pytest.mark.parametrize("stretch", STRETCHES)
@pytest.mark.parametrize("cut", CUTS)
def test_the_lever_is_level_for_every_slice_and_for_all_up_to_the_cut(cut, stretch):
    shown = archimedes_figures(engine.Setup("lever", cut, stretch))
    assert (shown.ball_pct + shown.cone_pct) * shown.length_cm == pytest.approx(100 * shown.along_cm)
    # The cylinder's part up to the cut pulls at its own middle, the two others at the lever's far end.
    left = (shown.ball_cm3 + shown.cone_cm3) * shown.length_cm
    assert left == pytest.approx(shown.cylinder_cm3 * shown.along_cm / 2)


@pytest.mark.parametrize("way", ["slices", "lever"])
@pytest.mark.parametrize("cut", CUTS[1:])
def test_the_volumes_are_the_slices_summed(way, cut):
    shown = archimedes_figures(engine.Setup(way, cut, 150))
    many = 2000
    thick = shown.along_cm / many
    summed = [0.0, 0.0, 0.0]
    for n in range(many):
        for i, area in enumerate(_slices(way, (n + 0.5) * thick, shown.length_cm)):
            summed[i] += area * thick
    assert (shown.ball_cm3, shown.cone_cm3, shown.cylinder_cm3) == pytest.approx(summed, rel=1e-5)


def test_the_whole_solids_stand_as_two_to_one_to_three():
    for stretch in STRETCHES:
        shown = archimedes_figures(engine.Setup("slices", 100, stretch))
        assert shown.cylinder_cm3 / shown.ball_cm3 == pytest.approx(3 / 2)
        assert shown.cylinder_cm3 / shown.cone_cm3 == pytest.approx(3)
        # Archimedes' pair: one cone and the ball are half the wide cylinder, and that cone is two balls.
        wide = archimedes_figures(engine.Setup("lever", 100, stretch))
        assert wide.ball_cm3 == pytest.approx(shown.ball_cm3)
        assert wide.cylinder_cm3 / (wide.ball_cm3 + wide.cone_cm3) == pytest.approx(2)
        assert wide.cylinder_cm3 / wide.cone_cm3 == pytest.approx(3)
        assert wide.cone_cm3 / wide.ball_cm3 == pytest.approx(2)
        # A sixth of the wide cylinder; both wide solids are four times those side by side.
        assert wide.cylinder_cm3 / wide.ball_cm3 == pytest.approx(6)
        assert wide.cylinder_cm3 / shown.cylinder_cm3 == pytest.approx(4)
        assert wide.cone_cm3 / shown.cone_cm3 == pytest.approx(4)


def test_a_ball_of_ten_centimetres():
    shown = archimedes_figures(engine.Setup("slices", 100))
    assert [round(v) for v in (shown.ball_cm3, shown.cone_cm3, shown.cylinder_cm3)] == [4189, 2094, 6283]
    assert shown.ball_cm3 == pytest.approx(4 / 3 * math.pi * R**3)
    # As many slim pyramids from the middle: the volume is a third of the surface times the radius.
    assert 3 * shown.ball_cm3 / R / (math.pi * R**2) == pytest.approx(4)


def test_the_start_and_the_middle():
    start = archimedes_figures(engine.Setup())
    assert (start.along_cm, start.ball_pct, start.cone_pct) == pytest.approx((6, 84, 16))
    assert archimedes_shares("slices", 50) == (100, 0)
    assert archimedes_shares("slices", 0) == archimedes_shares("slices", 100) == (0, 100)
    assert archimedes_shares("lever", 0) == (0, 0)
    assert archimedes_shares("lever", 100) == (0, 100)
    assert archimedes_shares("lever", 20) == (16, 4)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"way": "ball"}, "slices or lever"),
        ({"cut_pct": -1}, "0 to 100 per cent"),
        ({"cut_pct": 101}, "0 to 100 per cent"),
        ({"cut_pct": math.nan}, "0 to 100 per cent"),
        ({"stretch_pct": 39}, "40 to 200 per cent"),
        ({"stretch_pct": 201}, "40 to 200 per cent"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"archimedes": checks.CASES})
    found = {r.key: r for r in results("archimedes")}
    assert {key: r.expected for key, r in found.items()} == pytest.approx(
        {"ball": 1.5, "cone": 3, "slice": 84, "lever": 20, "cap": 654.498, "long": 6283.185}, rel=1e-6
    )
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / "exhibits/archimedes" / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["archimedes"], words["checks"]["cases"]["archimedes"]
    point = "," if code in ("es", "fr", "it", "hu") else "."

    def states(line: str, *values: object) -> None:
        for value in values:
            assert str(value).replace(".", point) in line, line

    states(page["computed"]["shape"], 10, 4189, 2094, 6283)
    states(page["computed"]["stretch"], 40, 200)
    # Wikipedia, "Cavalieri's principle": the book and Zu's century.
    states(page["sweet"]["later"], 1635, "V" if code in ("es", "fr", "it") else 5)
    # The introduction to the translation of 1909: the manuscript found.
    states(page["sweet"]["letter"], 1906)
    states(cases["ball"]["why"], 1.5)
    states(cases["cone"]["why"], 3)
    states(cases["slice"]["why"], 84)
    states(cases["slice"]["setting"], 30, 4, 10)
    states(cases["lever"]["why"], 20)
    states(cases["lever"]["setting"], 4, 20)
    states(cases["cap"]["why"], 654.5)
    states(cases["cap"]["setting"], 25, 5)
    states(cases["long"]["setting"], 30, 20)
    states(cases["long"]["why"], 6283)
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["status"]) == {"slices", "lever", "flat", "tall"}
