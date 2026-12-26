"""Round the wall on a motorbike: the engine against the physics its page states.

Every figure of the page's words is asserted here: the start's wall, 10 m across with a grip of 0.7, which holds from about
32 km/h and must press with 1.43 weights; 2.2 g, 24° and 2.5 g at 40 km/h; 2.5 m down in 1.2 s at 25; 61 km/h on a wall four
times as wide; the record's 6.4 g, and 22 on the small wall; what the centre of mass off the wall costs; the grips that fit
Hunt's 2 to 2.5 g; the forces and their turning; the refusals; the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import wall_of_death as e

pytestmark = pytest.mark.unit

START = e.Setup()
RECORD = replace(START, speed_kmh=125.8, diameter_m=37.5)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/wallrider"

#: The page's figures that are a source's: Hunt's usual wall, m, and its speed, about 30 mph; the record's wall and speed
#: (78.15 mph, Wikipedia); the estimate of its load; the load at which Martin passed out on flights; Hunt's least load on a
#: usual wall (Motorcycle News, March 2016).
SOURCED = {"usual_m": 10, "usual_mph": 30, "record_m": 37.5, "record_mph": 78.15, "record_g": 6.4, "faint_g": 7}
LEAST_LOADS_G = (2.0, 2.5)


def _least(**change: float) -> float:
    return e.figures(replace(START, **change)).least_kmh


def test_the_start_s_wall_holds_from_32_km_h_with_a_push_of_1_43_weights():
    assert (START.speed_kmh, START.diameter_m, START.grip, START.height_m) == (40, 10, 0.7, 0.6)
    assert f"{_least():.0f}" == "32" and f"{_least():.1f}" == "31.7"
    there = e.figures(replace(START, speed_kmh=_least() * (1 + 1e-12)))
    assert there.down_s == 0
    assert there.load_g == pytest.approx(1 / 0.7, rel=1e-9) and f"{1 / 0.7:.2f}" == "1.43"
    assert there.lean_deg == pytest.approx(math.degrees(math.atan(0.7)), rel=1e-9) and f"{there.lean_deg:.1f}" == "35.0"


def test_at_40_km_h_the_wall_pushes_with_2_2_g_the_bike_leans_24_degrees_and_the_rider_bears_2_5_g():
    f = e.figures(START)
    assert (f"{f.load_g:.1f}", f"{f.lean_deg:.0f}", f"{f.felt_g:.1f}") == ("2.2", "24", "2.5")
    assert f.down_s == 0


def test_at_25_km_h_he_slides_2_5_m_in_1_2_s():
    f = e.figures(replace(START, speed_kmh=25))
    assert e.WAY_M == 2.5 and f"{f.down_s:.1f}" == "1.2"
    # Friction short of the weight: the rest is what pulls him.
    pull = e.G * (1 - 0.7 * f.load_g)
    assert f.down_s == pytest.approx(math.sqrt(2 * 2.5 / pull), rel=1e-12)
    assert f.felt_g == pytest.approx(f.load_g * math.sqrt(1 + 0.7**2), rel=1e-12)


def test_a_wall_four_times_as_wide_takes_not_quite_twice_the_speed_and_the_same_push():
    assert f"{_least(diameter_m=40):.0f}" == "61"
    assert 1.9 < _least(diameter_m=40) / _least() < 2
    # For a point on the wall it is exactly twice.
    assert _least(diameter_m=40, height_m=0) == pytest.approx(2 * _least(height_m=0), rel=1e-14)
    for diameter in (6, 10, 37.5):
        wall = replace(START, diameter_m=diameter)
        there = e.figures(replace(wall, speed_kmh=e.figures(wall).least_kmh * (1 + 1e-12)))
        assert f"{there.load_g:.2f}" == "1.43" and f"{there.lean_deg:.1f}" == "35.0"


def test_a_larger_wall_or_less_grip_takes_more_speed():
    assert _least(diameter_m=20) > _least() and _least(grip=0.5) > _least()


def test_the_record_of_2016_is_a_push_of_6_4_g_and_would_be_22_on_10_m():
    assert f"{SOURCED['record_mph'] * 1.609344:.1f}" == "125.8" and RECORD.diameter_m == SOURCED["record_m"]
    f = e.figures(RECORD)
    assert f"{f.load_g:.1f}" == str(SOURCED["record_g"])
    assert f"{e.figures(replace(RECORD, diameter_m=10)).load_g:.0f}" == "22"


def test_the_centre_of_mass_off_the_wall_costs_1_6_km_h():
    assert f"{_least(height_m=0):.1f}" == "30.1"
    leasts = [_least(height_m=h) for h in (0, 0.3, 0.6, 0.9)]
    assert leasts == sorted(leasts)


def test_hunt_s_least_loads_read_as_the_wall_s_push_fit_grips_of_0_5_and_0_4_and_38_to_42_km_h():
    grips = [1 / load for load in LEAST_LOADS_G]
    assert grips == [0.5, 0.4]
    assert [f"{_least(grip=grip):.0f}" for grip in grips] == ["38", "42"]


def test_hunt_s_least_loads_read_as_the_rider_s_whole_load_fit_0_58_to_0_44_and_35_to_40_km_h():
    grips = [1 / math.sqrt(load**2 - 1) for load in LEAST_LOADS_G]
    assert [f"{grip:.2f}" for grip in grips] == ["0.58", "0.44"]
    assert [f"{_least(grip=grip):.0f}" for grip in grips] == ["35", "40"]
    for grip, load in zip(grips, LEAST_LOADS_G, strict=True):
        assert e.figures(replace(START, grip=grip, speed_kmh=_least(grip=grip))).felt_g == pytest.approx(load, abs=1e-6)


@pytest.mark.parametrize("speed", [32.0, 60.0, 130.0])
@pytest.mark.parametrize("height", [0.0, 0.6, 0.9])
def test_weight_and_the_pull_outwards_turn_the_bike_equally_hard(speed, height):
    s = e.Setup(speed, 8.0, 0.8, height)
    f = e.figures(s)
    assert f.down_s == 0
    lean = math.radians(f.lean_deg)
    circle = 4 - height * math.cos(lean)
    outwards = (speed / 3.6 / 4) ** 2 * circle
    assert f.load_g == pytest.approx(outwards / e.G, rel=1e-12)
    assert outwards * math.sin(lean) == pytest.approx(e.G * math.cos(lean), rel=1e-12)
    assert f.felt_g == pytest.approx(math.hypot(1, f.load_g), rel=1e-14)
    assert f.grip_needed == pytest.approx(math.tan(lean), rel=1e-12)


def test_he_slides_exactly_where_the_grip_needed_is_more_than_there_is():
    for speed in range(10, 131, 5):
        for diameter in (6, 10, 25, 40):
            for grip in (0.3, 0.7, 1.2):
                f = e.figures(e.Setup(speed, diameter, grip, 0.6))
                assert (f.down_s > 0) == (f.grip_needed > grip) == (speed < f.least_kmh)
                assert f.lean_deg <= math.degrees(math.atan(grip)) + 1e-9


def test_the_least_speed_stays_on_the_page_s_slider():
    assert _least(diameter_m=6, grip=1.2, height_m=0) > 10
    assert _least(diameter_m=40, grip=0.3, height_m=0.9) < 130


def test_a_lap_at_40_km_h_takes_2_8_s():
    assert e.figures(START).lap_s == pytest.approx(math.pi * 10 / (40 / 3.6), rel=1e-14)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_kmh": 9}, "10 to 130 km/h"),
        ({"speed_kmh": math.nan}, "10 to 130 km/h"),
        ({"diameter_m": 41}, "6 to 40 m"),
        ({"grip": 0.2}, "0.3 to 1.2"),
        ({"height_m": 1}, "0 to 0.9 m"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("wallrider")}
    assert list(found) == ["carnival", "equal", "half_right", "record", "least", "slide"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key in ("least", "slide"))
    assert f"{found['carnival'].expected:.1f}" == "30.2"
    assert f"{78 * 1.609344:.1f}" == "125.5"
    assert f"{found['least'].expected:.2f}" == "31.73" and f"{found['slide'].expected:.2f}" == "1.16"


def test_the_german_words_carry_the_sources_figures():
    text = (LOCALES / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["wallrider"]
    assert f"etwa {SOURCED['usual_m']} m" in words["at"]["fair"]
    assert f"rund {SOURCED['usual_mph'] * 1.609344:.0f} km/h" in words["at"]["fair"]
    assert f"Schätzung von {SOURCED['record_g']} g" in words["model"]["record"]
    for said in ("2 bis 2.5 g", "0.5 bis 0.4", "38 bis 42 km/h", "0.58 bis 0.44", "35 bis 40 km/h"):
        assert said in words["model"]["real"]
    page = (LOCALES.parents[4] / "features/experiments/wallrider-page.tsx").read_text(encoding="utf-8")
    assert f"FAINT_G = {SOURCED['faint_g']};" in page
