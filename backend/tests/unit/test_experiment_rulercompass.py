"""What ruler and compass cannot do (``rulercompass``): the halvings done one by one, ruler and paper worked out again from their points,
and which angles can be cut in three against the theorem on ``360°/N`` and against the numbers' degrees.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import itertools
import json
import math
from fractions import Fraction
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import rulercompass as checks
from staunlabor.domain.experiments import angle_trisection as engine
from staunlabor.domain.experiments import rulercompass_can_third, rulercompass_figures, rulercompass_second_point

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
ANGLES = (30, 45, 60, 61, 72, 90)
R = engine.RADIUS_CM
H = engine.CREASE_CM


@pytest.mark.parametrize("angle", ANGLES)
def test_each_step_halves_the_angle_between_the_last_two_lines_and_halves_the_miss(angle):
    before, last = float(angle), 0.0
    miss = None
    for steps in range(1, 9):
        before, last = last, (before + last) / 2
        shown = rulercompass_figures(engine.Setup("halve", angle, steps))
        assert shown.found_deg == pytest.approx(last)
        assert shown.miss_cm == pytest.approx(R * math.radians(last - angle / 3))
        assert not shown.fits
        # Never there, and above and below in turn.
        assert (shown.miss_cm > 0) == (steps % 2 == 1)
        if miss is not None:
            assert shown.miss_cm == pytest.approx(-miss / 2)
        miss = shown.miss_cm


def test_the_halvings_two_figures_never_read_the_same():
    for angle in range(30, 91):
        for steps in range(1, 9):
            shown = rulercompass_figures(engine.Setup("halve", angle, steps))
            assert f"{shown.found_deg:.2f}" != f"{shown.third_deg:.2f}"
            assert f"{10 * abs(shown.miss_cm):.2f}" != "0.00"


@pytest.mark.parametrize("angle", ANGLES)
@pytest.mark.parametrize("mark", [5.0, 7.3, 9.4, 15.0])
def test_the_ruler_goes_through_mark_circle_and_leg(angle, mark):
    shown = rulercompass_figures(engine.Setup("ruler", angle, mark_cm=mark))
    tilt, turn = math.radians(shown.found_deg), math.radians(angle)
    along = R + shown.miss_cm
    # The crossing lies on the circle, and on the straight line from the mark to the leg's point.
    x, y = -mark + along * math.cos(tilt), along * math.sin(tilt)
    assert math.hypot(x, y) == pytest.approx(R)
    leg = (R * math.cos(turn), R * math.sin(turn))
    assert (x + mark) * leg[1] == pytest.approx(y * (leg[0] + mark), abs=1e-9)


@pytest.mark.parametrize("angle", range(30, 91))
def test_ruler_and_paper_fit_at_a_third_of_every_angle_and_nowhere_else(angle):
    fit = rulercompass_figures(engine.Setup(angle_deg=angle))
    for way, name, place, ends in (
        ("ruler", "mark_cm", fit.mark_fit_cm, engine.MARK_CM),
        ("paper", "corner_cm", fit.corner_fit_cm, engine.CORNER_CM),
    ):
        assert ends[0] <= place <= ends[1]
        shown = rulercompass_figures(engine.Setup(way, angle, **{name: place}))
        assert shown.fits
        assert shown.miss_cm == pytest.approx(0, abs=1e-12)
        assert shown.found_deg == pytest.approx(angle / 3)
        # The miss grows all the way from one end to the other for the ruler, and changes its sign once for the paper.
        places = [ends[0] + (ends[1] - ends[0]) * n / 400 for n in range(401)]
        misses = [rulercompass_figures(engine.Setup(way, angle, **{name: one})).miss_cm for one in places]
        assert sum((a < 0) != (b < 0) for a, b in itertools.pairwise(misses)) == 1
        for one, miss in zip(places, misses, strict=True):
            assert (one < place) == (miss < 0) or abs(miss) < 1e-9


def test_a_place_that_counts_as_fitting_reads_as_a_third():
    for angle in range(30, 91):
        for way, name, place in (("ruler", "mark_cm", "mark_fit_cm"), ("paper", "corner_cm", "corner_fit_cm")):
            exact = getattr(rulercompass_figures(engine.Setup(angle_deg=angle)), place)
            for n in range(-3, 4):
                value = max(round(exact, 2) + n / 100, 5.19)
                shown = rulercompass_figures(engine.Setup(way, angle, **{name: value}))
                if shown.fits:
                    assert shown.found_deg == pytest.approx(angle / 3, abs=0.05)


@pytest.mark.parametrize("corner", [5.19, 8.0, 12.0, 19.0])
def test_the_fold_is_a_reflection(corner):
    x, y = rulercompass_second_point(corner)
    # As far from the landed corner as before, and the fold's line half way for both points, square to the corner's way.
    assert math.hypot(x - corner, y - H) == pytest.approx(2 * H)
    away = corner**2 + H**2
    assert corner * (x + 0) / 2 + H * (y + 2 * H) / 2 == pytest.approx(away / 2)
    assert corner * (y - 2 * H) == pytest.approx(H * x)


@pytest.mark.parametrize("angle", ANGLES)
def test_three_equal_triangles_fill_the_angle_where_the_paper_fits(angle):
    corner = rulercompass_figures(engine.Setup(angle_deg=angle)).corner_fit_cm
    second = rulercompass_second_point(corner)
    middle = ((corner + second[0]) / 2, (H + second[1]) / 2)
    directions = [math.degrees(math.atan2(y, x)) for x, y in ((corner, H), middle, second)]
    assert directions == pytest.approx([angle / 3, 2 * angle / 3, angle])
    # Right-angled at the first crease's foot and at the middle, the side opposite the tip as long as the creases are apart.
    assert math.hypot(corner - middle[0], H - middle[1]) == pytest.approx(H)
    assert middle[0] * (corner - middle[0]) + middle[1] * (H - middle[1]) == pytest.approx(0, abs=1e-9)
    assert math.hypot(*second) == pytest.approx(math.hypot(corner, H))


def _phi(n: int) -> int:
    return sum(math.gcd(k, n) == 1 for k in range(1, n + 1))


def test_only_the_multiples_of_nine_degrees_can_be_cut():
    can = [degrees for degrees in range(1, 91) if rulercompass_can_third(degrees)]
    assert can == list(range(9, 91, 9))
    assert len(can) == 10
    for degrees in range(1, 361):
        parts = Fraction(degrees, 360).denominator
        # The theorem on 360°/N, by the reduced fraction's denominator.
        assert rulercompass_can_third(degrees) == (parts % 3 != 0)
        # And by degrees: the third's field is twice as large as the angle's, or three times, which no square roots reach.
        assert _phi(3 * parts) // _phi(parts) == (2 if rulercompass_can_third(degrees) else 3)


def test_sixty_degrees_lead_to_an_equation_no_fraction_satisfies():
    c = math.cos(math.radians(20))
    assert round(c, 4) == 0.9397
    assert 4 * c**3 - 3 * c == pytest.approx(math.cos(math.radians(60)))
    assert math.cos(math.radians(60)) == pytest.approx(0.5)
    assert 8 * c**3 - 6 * c - 1 == pytest.approx(0, abs=1e-12)
    # A fraction could only have a divisor of 1 over a divisor of 8.
    for below in (1, 2, 4, 8):
        for x in (Fraction(1, below), Fraction(-1, below)):
            assert 8 * x**3 - 6 * x - 1 != 0


def test_the_figures_of_the_text():
    last = rulercompass_figures(engine.Setup("halve", 60, 8))
    assert f"{10 * abs(last.miss_cm):.2f}" == "0.07"
    assert not last.exact
    assert rulercompass_figures(engine.Setup("halve", 90)).exact
    assert (engine.RADIUS_CM, engine.CREASE_CM, engine.FITS_CM) == (5, 3, 0.005)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"way": "string"}, "halve, ruler or paper"),
        ({"angle_deg": 29}, "30 to 90 whole"),
        ({"angle_deg": 91}, "30 to 90 whole"),
        ({"angle_deg": 45.5}, "30 to 90 whole"),
        ({"steps": 0}, "1 to 8 halvings"),
        ({"steps": 9}, "1 to 8 halvings"),
        ({"steps": 1.5}, "1 to 8 halvings"),
        ({"mark_cm": 4.9}, "5 to 15 cm"),
        ({"mark_cm": math.nan}, "5 to 15 cm"),
        ({"corner_cm": 5.18}, "5.19 to 19 cm"),
        ({"corner_cm": 19.1}, "5.19 to 19 cm"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"rulercompass": checks.CASES})
    found = {r.key: r for r in results("rulercompass")}
    assert {key: r.expected for key, r in found.items()} == pytest.approx(
        {"ruler": 5, "paper": 75, "series": 18.75, "cubic": 9.396926, "which": 10}, rel=1e-6
    )
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / "exhibits/rulercompass" / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["rulercompass"], words["checks"]["cases"]["rulercompass"]
    point = "," if code in ("es", "fr", "it", "hu") else "."

    def states(line: str, *values: object) -> None:
        for value in values:
            assert str(value).replace(".", point) in line, line

    states(page["model"]["sixty"], 60, 20, 0.9397)
    states(page["model"]["degree"], 1, 2, 4, 8, 20, 3, 60)
    states(page["computed"]["closed"], 0.005, "5 cm", "3 cm")
    states(page["computed"]["degrees"], "9°", 10, 90)
    states(page["computed"]["left_out"], 60, 0.07)
    states(page["sweet"]["some"], 30, 60)
    states(page["sweet"]["caption"], 10, "9°")
    # Wikipedia, "Pierre Wantzel"; T. Hull on Abe's fold.
    states(page["sweet"]["history"], 1837, 1980)
    states(page["play"]["status"]["halve"], "5 cm")
    states(page["play"]["status"]["ruler_misses"], "5 cm")
    states(page["play"]["caption_approach"], 1, 8)
    states(cases["ruler"]["setting"], 60, 9.397)
    states(cases["ruler"]["why"], "5 cm")
    states(cases["paper"]["setting"], 75, 6.434)
    states(cases["paper"]["why"], 75, 25)
    states(cases["series"]["setting"], 60, 4)
    states(cases["series"]["why"], 18.75)
    states(cases["cubic"]["why"], 9.397)
    states(cases["cubic"]["step"], 20, 0.9)
    states(cases["which"]["why"], 10, "9°")
    assert round(checks.CASES[0].setting["mark_cm"], 3) == 9.397
    assert round(checks.CASES[1].setting["corner_cm"], 3) == 6.434
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["status"]) == {
        "halve",
        "ruler_misses",
        "ruler_fits",
        "paper_misses",
        "paper_fits",
        "can",
        "cannot",
    }
