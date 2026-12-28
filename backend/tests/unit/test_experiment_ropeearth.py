"""One more metre of rope round the Earth (the page ``ropeearth``): the figures its texts state, the rope's length measured along its way,
and the ways the height grows with the rope and the ball."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ropeearth_figures as figures
from staunlabor.domain.experiments.rope_around_earth import COMPANIONS_M, EXTRA_M, RADIUS_M, SERIES_BELOW, Setup, pulled

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/ropeearth"


def shown(ball="earth", extra_m=1.0, lift="point"):
    return figures(Setup(ball, extra_m, lift))


@pytest.mark.parametrize("ball", RADIUS_M)
def test_a_metre_more_gives_the_same_159_cm_round_every_ball(ball):
    here = shown(ball, lift="even")
    assert here.height_m == here.even_m
    assert round(100 * here.even_m, 1) == 15.9
    assert 2 * math.pi * (here.radius_m + here.even_m) - here.girth_m == pytest.approx(1, abs=1e-6)


def test_a_metre_of_height_takes_628_m_and_a_flight_at_10_km_63_km():
    assert shown(extra_m=6.283, lift="even").height_m == pytest.approx(1, abs=1e-4)
    assert round(2 * math.pi, 2) == 6.28
    assert round(2 * math.pi * 10) == 63


def test_the_earths_girth_and_the_ropes_share_of_it():
    earth = shown()
    assert round(earth.girth_m / 1000, -1) == 40080
    assert 1 / earth.girth_m == pytest.approx(1 / 40e6, rel=0.005)
    assert round(100 * shown("football").girth_m, 6) == 69


def test_at_one_point_the_height_grows_with_the_ball():
    heights = [shown(ball).pulled_m for ball in RADIUS_M]
    assert [round(h, 1) for h in heights] == [0.6, 1.4, 78.8, 121.5, 580.5]
    assert heights == sorted(heights)
    assert shown().height_m == shown().pulled_m > COMPANIONS_M["minster"]
    assert round(shown("sun").pulled_m / shown().pulled_m, 1) == 4.8
    assert round(RADIUS_M["sun"] / RADIUS_M["earth"]) == 109


def test_on_the_earth_the_rope_touches_down_after_39_km_and_climbs_by_a_third_of_a_degree():
    earth = shown()
    assert round(earth.touch_m / 1000, 1) == 39.4
    assert 78 < 2 * earth.touch_m / 1000 < 79
    assert round(earth.slope_deg, 2) == 0.35
    assert round(earth.touch_m / earth.radius_m, 5) == 0.00617


def test_a_millimetre_lifts_it_by_more_than_a_metre():
    assert round(shown(extra_m=0.001).pulled_m, 1) == 1.2


@pytest.mark.parametrize("radius", [0.1, 0.5, 3.0, 9.0, 100.0, 1e4])
@pytest.mark.parametrize("extra", [0.001, 0.1, 1.0, 10.0])
def test_the_rope_is_as_long_as_the_girth_and_what_was_added(radius, extra):
    height, touch = pulled(radius, extra)
    straight = math.sqrt(height * (2 * radius + height))
    assert 2 * (straight - touch) == pytest.approx(extra, rel=1e-7)
    # Higher than half the added rope, and than the same rope raised evenly.
    assert height > extra / 2 > extra / (2 * math.pi)


def test_eight_times_the_rope_is_four_times_the_height_and_eight_times_the_ball_twice():
    one = pulled(RADIUS_M["earth"], 1.0).height_m
    assert pulled(RADIUS_M["earth"], 8.0).height_m == pytest.approx(4 * one, rel=1e-4)
    assert pulled(8 * RADIUS_M["earth"], 1.0).height_m == pytest.approx(2 * one, rel=1e-4)


def test_the_direct_way_holds_for_the_earth_and_not_for_a_football():
    def rough(radius):
        return radius ** (1 / 3) * 1.5 ** (2 / 3) / 2

    assert rough(RADIUS_M["earth"]) == pytest.approx(shown().pulled_m, rel=1e-4)
    assert rough(RADIUS_M["football"]) < 0.6 * shown("football").pulled_m


def test_the_series_and_the_difference_meet_where_the_one_takes_over():
    assert SERIES_BELOW == 0.1
    radius = 1.0
    extras = [2 * (t - math.atan(t)) for t in (0.0999, 0.1001)]
    below, above = (pulled(radius, extra).height_m for extra in extras)
    assert below == pytest.approx(math.sqrt(1 + 0.0999**2) - 1, rel=1e-9)
    assert above == pytest.approx(math.sqrt(1 + 0.1001**2) - 1, rel=1e-9)


def test_what_stands_beside_the_rope_is_near_its_height():
    assert COMPANIONS_M["cat"] == 0.25
    assert shown(lift="even").companion == "cat"
    assert shown().companion == "minster"
    assert shown("sun").companion == "eiffel"
    assert shown(extra_m=0.001, lift="even").companion == "die"
    assert shown(extra_m=10.0, lift="even").companion == "person"
    assert shown("moon", 0.1).companion == "house"


def test_what_does_not_exist_is_refused():
    assert EXTRA_M == (0.001, 10.0)
    for extra in (0.0, 11.0, math.nan):
        with pytest.raises(ValueError, match=r"0\.001 to 10"):
            Setup(extra_m=extra)
    with pytest.raises(ValueError, match="football, atomium, moon, earth or sun"):
        Setup("mars")
    with pytest.raises(ValueError, match="even or at one point"):
        Setup(lift="twice")
    for radius, extra in ((0.0, 1.0), (1.0, 0.0), (math.nan, 1.0)):
        with pytest.raises(ValueError, match="more than naught"):
            pulled(radius, extra)


def test_the_texts_state_these_figures():
    told = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["ropeearth"]
    model = {key: text.replace("\u00a0", " ") for key, text in told["model"].items()}
    assert all(figure in model["gap"] for figure in ("15.9 cm", "6.28 m", "25 cm"))
    assert "63 km" in model["flight"]
    assert "121.5 m" in model["height"] and "39.4 km" in model["height"]
    assert all(figure in model["sun"] for figure in ("109 times", "580.5 m", "4.8 times", "1.2 m"))
    assert "0.35°" in told["sweet"]["point"] and "almost 79" in told["sweet"]["point"]
    assert "forty-millionth" in told["computed"]["left_out"]


def test_the_check_cases_hold():
    found = results("ropeearth")
    assert [r.key for r in found] == ["cat", "metre", "belt", "football", "millimetre", "tent"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["football", "millimetre", "tent"]
    # The texts of the cases: a little under a metre from the puzzle's 402 m; 26.9 and 11.0 cm; 1.21 times.
    assert 0.5 < 402 - shown(extra_m=6.0).pulled_m < 1
    # Both causes the text names: the puzzle's Earth of 6400 km gives 401.67 m, which rounds to its 402.
    theirs = pulled(6_400_000.0, 6.0).height_m
    assert (round(theirs, 2), round(theirs)) == (401.67, 402)
    assert round(theirs - shown(extra_m=6.0).pulled_m, 2) == 0.46
    assert [round(girth / (2 * math.pi), 1) for girth in (169, 69)] == [26.9, 11.0]
    assert round((4 / 3) ** (2 / 3), 2) == 1.21
