"""The mountain and the plumb line: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, most of them read out of the German sentence itself: the lean at Schiehallion, the
Earth's density that fits and how far the stars' scatter moves it, the best places, the stars' angle; the sum over the columns against the
half ball's exact pull; the lean's proportions; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.plumbline import CASES
from staunlabor.domain.experiments import plumb_line_mountain as engine
from staunlabor.domain.experiments import plumbline_figures as figures

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
START = engine.Setup()
FITS = engine.matching_kg_m3(START)
WEIGHED = replace(START, earth_kg_m3=FITS)
NEWTON = engine.Setup("dome", 4828.0, 45.0, 0.0, 5515.0, 5515.0)
PYRAMID = engine.Setup("pyramid", 146.5, 51.8, 0.25, 2000.0, 5515.0)
FOOT_M = 0.3048


def _words(*path: str) -> str:
    """A German sentence of the page, its hard spaces made plain."""
    at = json.loads((LOCALES / "exhibits/plumbline/de-CH.json").read_text(encoding="utf-8"))["experiments"]["plumbline"]
    for key in path:
        at = at[key]
    return at.replace("\u00a0", " ")


def _says(sentence: str, *told: str) -> None:
    for figure in told:
        assert figure in sentence


def test_the_stand_in_has_schiehallions_stations_and_huttons_pull():
    # 1450 and 1180 feet below the ridge, 42.94 arc seconds of latitude apart (Poynting 1894, p. 15 and 16).
    below = (1 - START.share) * START.height_m
    assert below == pytest.approx((1450 + 1180) / 2 * FOOT_M, abs=0.5)
    assert figures(START).round_arcsec == pytest.approx(42.94, abs=0.1)
    # As dense as the Earth, the hill would pull with one part in 9933 at both stations together.
    assert figures(START).sum_arcsec == pytest.approx(engine.ARCSEC / 9933, rel=1e-3)
    _says(_words("computed", "fitted"), "1083 m", "587 m")


def test_the_numbers_at_schiehallion():
    shown = figures(WEIGHED)
    assert shown.sum_arcsec == pytest.approx(11.6, abs=1e-9)
    assert round(shown.lean_arcsec, 1) == 5.8
    assert round(engine.pull_m(START), -1) == 1340
    assert shown.earth_times == pytest.approx(35_600, abs=50)
    assert round(shown.aside_mm, 3) == 0.086
    assert round(engine.LINE_M, 2) == 3.05
    _says(_words("model", "numbers"), "1340 m", "35 600-mal", "5.8 Bogensekunden", "3600.", "3.05 m", "0.086 mm")
    # "A little over one and a half thousandths of a degree", the card says.
    assert f"{1000 * shown.lean_arcsec / 3600:.1f}" == "1.6"


def test_the_stars_tell_the_roundness_and_the_mountain_together():
    # Maskelyne: 54.6 by the stars less 42.94 by the survey, given as 11.6.
    assert abs(54.6 - 42.94 - engine.MEASURED_ARCSEC) < 0.07
    assert figures(WEIGHED).stars_arcsec == pytest.approx(54.6, abs=0.2)
    _says(_words("model", "measured"), "54.6", "42.9", "11.6")


def test_an_earth_of_the_mountains_rock_would_lean_the_lines_by_twenty_seconds():
    assert round(figures(START).sum_arcsec, 1) == 20.8
    assert 0.5 < 11.6 / figures(START).sum_arcsec < 0.6
    assert 1.7 < FITS / START.rock_kg_m3 < 1.9
    _says(_words("sweet", "core"), "20.8 Bogensekunden", "gut die Hälfte", "fast doppelt")


def test_the_earth_weighed_and_how_sure_it_is():
    assert round(FITS / 1000, 1) == 4.5
    # The scatter of 1.3 arc seconds (Smallwood 2018, after Smallwood 2007), both ways.
    ends = [FITS * math.tan(5.8 / engine.ARCSEC) / math.tan((11.6 + off) / 2 / engine.ARCSEC) for off in (1.3, -1.3)]
    assert [round(end / 1000, 1) for end in ends] == [4.0, 5.0]
    _says(_words("sweet", "sure"), "4.5 g/cm³", "5.515", "1.3 Bogensekunden", "4.0 bis 5.0", "2007", "5.48", "0.25")


def test_the_line_leans_most_between_a_quarter_and_two_fifths_of_the_way_up():
    shares = [round(100 * engine.best_place(each)) for each in (START, PYRAMID, NEWTON)]
    assert shares == [33, 27, 37]
    _says(_words("model", "place"), "33 %", "27 %", "37 %")
    for each in (START, PYRAMID, NEWTON):
        best = engine.best_place(each)
        most = engine.lean_arcsec(replace(each, share=best))
        assert all(engine.lean_arcsec(replace(each, share=i / 20)) <= most * (1 + 1e-6) for i in range(21))


def test_newtons_half_ball_and_the_great_pyramid():
    assert round(figures(NEWTON).lean_arcsec) == 78
    # Newton's own words: less than two minutes.
    assert figures(NEWTON).lean_arcsec < 120
    alone = replace(PYRAMID, slope_deg=math.degrees(math.atan(146.5 / 115.2)), share=1 - 85 / 115.2)
    assert round(figures(alone).sum_arcsec, 2) == 1.66


@pytest.mark.parametrize("height_m", [50.0, 1000.0, 5000.0])
def test_the_sum_meets_the_half_balls_exact_pull(height_m: float):
    # Half a ball's pull at its rim: 2/3·π·a.
    dome = engine.Setup("dome", height_m, share=0.0)
    assert engine.pull_m(dome) == pytest.approx(2 / 3 * math.pi * height_m, rel=1e-4)


def test_the_lean_grows_with_the_mountain_and_falls_with_the_earth():
    lean = engine.lean_arcsec(START)
    assert engine.lean_arcsec(replace(START, height_m=2 * START.height_m)) == pytest.approx(2 * lean, rel=1e-6)
    assert engine.lean_arcsec(replace(START, rock_kg_m3=5000.0)) == pytest.approx(2 * lean, rel=1e-6)
    assert engine.lean_arcsec(replace(START, earth_kg_m3=5000.0)) == pytest.approx(lean / 2, rel=1e-6)


@pytest.mark.parametrize("each", [START, PYRAMID, NEWTON])
def test_on_the_top_the_line_hangs_straight(each: engine.Setup):
    top = figures(replace(each, share=1.0))
    assert (top.lean_arcsec, top.sum_arcsec, top.aside_mm, top.side_m, top.earth_times) == (0, 0, 0, 0, None)
    assert engine.lean_arcsec(replace(each, share=0.97)) > 0


def test_on_the_flat_far_from_everything_the_land_is_the_plain():
    assert engine.land_m(START, 0, 0) == START.height_m
    assert engine.land_m(START, 5000, 0) == 0
    # The pyramid's corner is still its foot; the cone has none there.
    corner = 0.99 * engine.half_width_m(PYRAMID)
    assert engine.land_m(PYRAMID, corner, corner) > 0
    assert engine.land_m(replace(PYRAMID, shape="cone"), corner, corner) == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"shape": "cube"}, "a cone, a pyramid or a dome"),
        ({"height_m": 49.0}, "50 to 5000 m"),
        ({"height_m": math.nan}, "50 to 5000 m"),
        ({"slope_deg": 61.0}, "10 to 60 degrees"),
        ({"share": 1.1}, "between the foot and the top"),
        ({"rock_kg_m3": 900.0}, "1000 to 6000"),
        ({"earth_kg_m3": 12_001.0}, "1000 to 12000"),
    ],
)
def test_what_cannot_be_is_refused(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(START, **change)


def test_the_checks_hold():
    found = results("plumbline")
    assert [result.key for result in found] == [case.key for case in CASES]
    for result in found:
        assert result.deviation <= result.tolerance, result.key
