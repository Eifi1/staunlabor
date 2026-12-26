"""Leaning out of the bend: the engine against the physics its page states.

Every figure of the page's words is asserted here: the start's bend, 90 km/h on a radius of 70 m, whose line slants by
42.3°, the bike leaning 48.3° with its rider in line and 42.7° with him 15 cm to the inside, 51.9° with him 10 cm to
the outside; the 98 km/h at the same lean; what neither he nor the mass can change, the grip of 0.91; the tyre's share and
the rider's, and the 16 cm that all but cancel out; the limit at 1.2; the refusals; the checks' figures held to
their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lean_angle as e

pytestmark = pytest.mark.unit

START = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/leanoff"


def _centre(s: e.Setup, lean_deg: float) -> tuple[float, float]:
    """The common centre of mass seen from the tyre's foot, the bike's plane leaning by ``lean_deg``: turned step by step."""
    half, lean = s.tyre_cm / 200, math.radians(lean_deg)
    x, y = 0.0, half
    x, y = x + (s.height_m - half) * math.sin(lean), y + (s.height_m - half) * math.cos(lean)
    aside = e.RIDER_SHARE * s.shift_cm / 100
    return x + aside * math.cos(lean), y - aside * math.sin(lean)


def test_the_start_s_bend_asks_for_42_3_degrees_and_a_grip_of_0_91():
    f = e.figures(START)
    assert (START.speed_kmh, START.radius_m, START.shift_cm, START.tyre_cm, START.height_m) == (90, 70, 15, 16, 0.6)
    assert f"{f.ideal_deg:.1f}" == "42.3" and f"{f.grip_needed:.2f}" == "0.91"
    assert f.grip_needed == pytest.approx(math.tan(math.radians(f.ideal_deg)), rel=1e-14)
    assert f.ridden_kmh == 90


def test_the_tyre_adds_about_6_degrees_and_hanging_off_takes_a_good_5_back():
    f = e.figures(START)
    assert f"{f.inline_deg:.1f}" == "48.3" and f"{f.lean_deg:.1f}" == "42.7"
    assert f"{f.inline_deg - f.ideal_deg:.0f}" == "6"
    assert 5 < f.inline_deg - f.lean_deg < 6
    assert f"{100 * e.RIDER_SHARE * 0.15:.1f}" == "5.0"


def test_pushing_the_bike_down_and_staying_up_oneself_leans_it_further():
    f = e.figures(replace(START, shift_cm=-10))
    assert f"{f.lean_deg:.1f}" == "51.9"


def test_at_the_same_lean_he_rides_98_km_h_and_needs_a_grip_of_1_08_for_it():
    f = e.figures(START)
    assert f"{f.faster_kmh:.0f}" == "98"
    there = e.figures(replace(START, speed_kmh=f.faster_kmh))
    assert there.lean_deg == pytest.approx(f.inline_deg, rel=1e-12)
    assert f"{there.grip_needed:.2f}" == "1.08"


@pytest.mark.parametrize("shift", [-10.0, 0.0, 7.5, 30.0])
@pytest.mark.parametrize("tyre", [0.0, 16.0, 31.0])
@pytest.mark.parametrize("height", [0.5, 0.8])
@pytest.mark.parametrize("speed", [0.0, 60.0, 100.0])
def test_the_line_from_the_centre_of_mass_meets_the_road_at_the_tyre(shift, tyre, height, speed):
    s = e.Setup(speed, 70.0, shift, tyre, height)
    f = e.figures(s)
    x, y = _centre(s, f.lean_deg)
    assert y > 0
    assert x / y == pytest.approx((speed / 3.6) ** 2 / (e.G * 70), abs=1e-12)


def test_the_rider_changes_neither_the_line_nor_the_grip():
    every = [e.figures(replace(START, shift_cm=shift)) for shift in (-10, 0, 15, 30)]
    assert len({(f.ideal_deg, f.grip_needed, f.hold_kmh, f.inline_deg) for f in every}) == 1
    leans = [f.lean_deg for f in every]
    assert leans == sorted(leans, reverse=True)


def test_without_a_tyre_s_width_and_in_line_the_bike_leans_as_the_line_does():
    f = e.figures(replace(START, tyre_cm=0, shift_cm=0))
    assert f.lean_deg == f.inline_deg == f.ideal_deg


def test_wider_tyres_and_a_lower_centre_ask_for_more_lean():
    assert e.figures(replace(START, tyre_cm=20)).inline_deg > e.figures(START).inline_deg
    assert e.figures(replace(START, height_m=0.5)).inline_deg > e.figures(START).inline_deg
    # A tyre of 6 cm, as narrow as an old one, adds 2° where 16 cm add 6°.
    narrow = e.figures(replace(START, tyre_cm=6))
    assert f"{narrow.inline_deg - narrow.ideal_deg:.0f}" == "2"


def test_a_bend_that_asks_for_more_than_1_2_is_shown_at_the_speed_the_tyres_hold():
    f = e.figures(replace(START, speed_kmh=120))
    assert e.GRIP == 1.2 and f"{f.grip_needed:.2f}" == "1.62"
    assert f.ridden_kmh == f.hold_kmh and f"{f.hold_kmh:.0f}" == "103"
    assert f"{f.ideal_deg:.1f}" == "50.2" == f"{math.degrees(math.atan(1.2)):.1f}"
    assert f.faster_kmh == f.hold_kmh
    # 65° of a MotoGP bike: even with a line that slants by only 60° the tyres need 1.7.
    assert f"{math.tan(math.radians(60)):.1f}" == "1.7"


def test_ridden_slowly_the_bike_leans_away_from_a_rider_who_hangs_off():
    f = e.figures(replace(START, speed_kmh=20))
    assert f"{f.lean_deg:.1f}" == "-2.5"


def test_five_centimetres_of_the_rider_take_1_8_degrees():
    f = e.figures(replace(START, shift_cm=5))
    assert f"{f.inline_deg - f.lean_deg:.1f}" == "1.8"


def test_at_the_page_s_ends_the_lean_stays_under_the_road_s_angle():
    for speed in (0, 200):
        for radius in (10, 200):
            for shift in (-10, 30):
                for tyre in (0, 31):
                    for height in (0.5, 0.8):
                        f = e.figures(e.Setup(speed, radius, shift, tyre, height))
                        assert -17 < f.lean_deg < 76


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_kmh": 201}, "0 to 200 km/h"),
        ({"speed_kmh": math.nan}, "0 to 200 km/h"),
        ({"radius_m": 9}, "10 to 200 m"),
        ({"shift_cm": 31}, "10 cm outwards to 30 cm inwards"),
        ({"tyre_cm": -1}, "0 to 31 cm"),
        ({"height_m": 0.4}, "0.5 to 0.8 m"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("leanoff")}
    assert list(found) == ["lean", "wide_tyre", "narrow_tyre", "grip", "hang", "faster"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key in ("hang", "faster"))
    assert f"{found['grip'].expected:.1f}" == "107.8"
    assert f"{found['hang'].expected:.2f}" == "42.74" and f"{found['faster'].expected:.1f}" == "98.2"


#: The page's figures that are a source's: motogp.com's 65°; Carter and colleagues' grip; Evertse's degree for 5 cm.
SOURCED = {"motogp_deg": 65, "grip": 1.2, "shift_cm": 5, "about_deg": 1}


def test_the_german_words_carry_the_sources_figures():
    text = (LOCALES / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    model = json.loads(text)["experiments"]["leanoff"]["model"]
    assert f"{SOURCED['motogp_deg']}°" in model["racing"]
    assert SOURCED["grip"] == e.GRIP and f"{SOURCED['grip']}" in model["grip"]
    assert f"{SOURCED['shift_cm']} cm" in model["real"] and f"etwa {SOURCED['about_deg']}°" in model["real"]
