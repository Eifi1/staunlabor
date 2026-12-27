"""The banked curve: the engine against the physics its page states.

Every figure of the page's words is asserted here: the start's bend, 100 m and 15°, which fits 58 km/h and holds from 45.6 to
69.3 with a grip of 0.1, 35.6 on a flat road; the slips at 80 km/h and standing still; an ordinary road's 8 %; Wikipedia's railway
curve; the velodromes' bends; the plumb line's two grips; the forces and their balance; the refusals; the checks' figures held to
their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import banked_curve as e

pytestmark = pytest.mark.unit

START = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bankedcurve"

#: The page's figures that are a source's: the steepest cross slope of a German road, percent (German Wikipedia, "Querneigung");
#: Wikipedia's railway curve ("Cant deficiency"): radius, m, cant and width, mm; the bends of a 250 m cycling track, m (Stanoev and
#: others, arXiv:2207.13556, after the UCI), its tilt, degrees (Wikipedia, "Velodrome"), and the speeds at which the riders stand
#: square to it (German Wikipedia, "Radrennbahn"); OpenStax's grips of rubber on dry and wet concrete and of shoes on ice.
SLOPE_PERCENT = 8
RAIL = {"radius_m": 1746.4, "cant_mm": 152.4, "width_mm": 1511.3}
TRACK = {"radii_m": (19, 25), "tilt_deg": 45, "square_kmh": (40, 50)}
GRIPS = {"dry": 1.0, "wet": 0.7, "ice": 0.1}


def _at(**change: float) -> e.CurveFigures:
    return e.figures(replace(START, **change))


def test_the_start_s_bend_fits_58_km_h_and_holds_from_45_6_to_69_3():
    assert (START.speed_kmh, START.radius_m, START.bank_deg, START.grip) == (60, 100, 15, GRIPS["ice"])
    f = e.figures(START)
    assert f"{f.neutral_kmh:.1f}" == "58.4" and f"{f.neutral_kmh:.0f}" == "58"
    assert f"{f.slowest_kmh:.1f}" == "45.6" and f"{f.fastest_kmh:.1f}" == "69.3"
    assert f.edge_s == 0


def test_a_flat_road_with_the_same_grip_holds_only_up_to_35_6_km_h():
    f = _at(bank_deg=0)
    # Rounded down, so that the figure shown does hold.
    assert math.floor(f.fastest_kmh * 10) / 10 == 35.6
    assert f.fastest_kmh == pytest.approx(3.6 * math.sqrt(0.1 * 100 * e.G), rel=1e-12)
    assert f.neutral_kmh == f.slowest_kmh == 0


def test_at_80_km_h_the_car_is_at_the_outer_edge_in_2_1_s_and_standing_at_the_inner_in_1_8():
    fast, still = _at(speed_kmh=80), _at(speed_kmh=0)
    assert e.WAY_M == 2.5
    assert f"{fast.edge_s:.1f}" == "2.1" and fast.grip_needed > 0
    assert f"{still.edge_s:.1f}" == "1.8" and still.grip_needed < 0


def test_at_the_fitting_speed_the_load_is_square_to_the_road_and_no_grip_is_needed():
    for radius in (15, 100, 2000):
        for bank in (1, 15, 30):
            bend = replace(START, radius_m=radius, bank_deg=bank, grip=0.01)
            f = e.figures(replace(bend, speed_kmh=min(250, e.figures(bend).neutral_kmh)))
            if f.neutral_kmh <= 250:
                assert f.lean_deg == pytest.approx(bank, rel=1e-12)
                assert f.grip_needed == pytest.approx(0, abs=1e-12) and f.edge_s == 0


def test_twice_the_speed_pulls_four_times_as_hard_outwards():
    slow, fast = (math.tan(math.radians(_at(speed_kmh=kmh).lean_deg)) for kmh in (40, 80))
    assert fast == pytest.approx(4 * slow, rel=1e-12)


def test_an_ordinary_road_s_8_percent_fits_45_km_h_and_takes_a_third_off_the_tyres_at_80():
    tilt = math.degrees(math.atan(SLOPE_PERCENT / 100))
    assert f"{tilt:.1f}" == "4.6"
    road = e.Setup(80, 200, tilt, 0.5)
    f, flat = e.figures(road), e.figures(replace(road, bank_deg=0))
    assert f"{f.neutral_kmh:.0f}" == "45"
    assert (f"{f.grip_needed:.2f}", f"{flat.grip_needed:.2f}") == ("0.17", "0.25")
    assert f.grip_needed / flat.grip_needed == pytest.approx(2 / 3, abs=0.01)


def test_a_standing_car_stays_on_8_percent_with_a_grip_of_0_1_but_not_on_15_degrees():
    tilt = math.degrees(math.atan(SLOPE_PERCENT / 100))
    assert _at(speed_kmh=0, radius_m=200, bank_deg=tilt).edge_s == 0
    assert _at(speed_kmh=0).edge_s > 0


def test_the_railway_curve_fits_150_km_h_and_lacks_119_mm_at_201():
    tilt = math.degrees(math.asin(RAIL["cant_mm"] / RAIL["width_mm"]))
    f = e.figures(e.Setup(201.168, RAIL["radius_m"], tilt, 0.1))
    assert f"{f.neutral_kmh:.0f}" == "150"
    assert f"{RAIL['width_mm'] * math.sin(math.radians(f.lean_deg)) - RAIL['cant_mm']:.0f}" == "119"


def test_the_velodromes_bends_fit_49_to_56_km_h():
    fits = [_at(radius_m=r, bank_deg=TRACK["tilt_deg"]).neutral_kmh for r in TRACK["radii_m"]]
    assert [f"{kmh:.0f}" for kmh in fits] == ["49", "56"]


def test_the_plumb_line_s_flat_road_needs_a_grip_of_0_27_and_the_tilted_one_none():
    fit = e.figures(START).neutral_kmh
    assert f"{_at(bank_deg=0, speed_kmh=fit).grip_needed:.2f}" == "0.27"
    assert f"{abs(_at(speed_kmh=fit).grip_needed):.2f}" == "0.00"


@pytest.mark.parametrize("speed", [0.0, 35.0, 90.0, 250.0])
@pytest.mark.parametrize("bank", [0.0, 12.0, 45.0])
def test_the_road_s_push_and_the_grip_needed_carry_the_weight_and_bend_the_way(speed, bank):
    f = e.figures(e.Setup(speed, 150, bank, 0.3))
    tilt = math.radians(bank)
    outwards = (speed / 3.6) ** 2 / 150 / e.G
    push = math.cos(tilt) + outwards * math.sin(tilt)
    grip = f.grip_needed * push
    assert push * math.cos(tilt) - grip * math.sin(tilt) == pytest.approx(1, rel=1e-12)
    assert push * math.sin(tilt) + grip * math.cos(tilt) == pytest.approx(outwards, abs=1e-12)
    assert f.felt_g == pytest.approx(math.hypot(push, grip), rel=1e-12)
    assert f.grip_needed == pytest.approx(math.tan(math.radians(f.lean_deg) - tilt), abs=1e-12)


def test_the_pull_sideways_is_the_load_s_part_along_the_road_less_the_friction():
    f = _at(speed_kmh=80)
    aside = math.radians(f.lean_deg - 15)
    pull = e.G * f.felt_g * (abs(math.sin(aside)) - 0.1 * math.cos(aside))
    assert f.edge_s == pytest.approx(math.sqrt(2 * 2.5 / pull), rel=1e-12)


def test_the_car_slips_exactly_outside_the_two_speeds():
    for speed in range(0, 251, 7):
        for radius in (15, 100, 700, 2000):
            for bank in (0, 4, 15, 45):
                for grip in (0.01, 0.1, 0.7, 0.9):
                    f = e.figures(e.Setup(speed, radius, bank, grip))
                    assert (
                        (f.edge_s > 0) == (abs(f.grip_needed) > grip) == (not f.slowest_kmh <= speed <= f.fastest_kmh)
                    )


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_kmh": -1}, "0 to 250 km/h"),
        ({"speed_kmh": math.nan}, "0 to 250 km/h"),
        ({"radius_m": 14}, "15 to 2000 m"),
        ({"bank_deg": 46}, "0 to 45 degrees"),
        ({"grip": 0}, "0.01 to 0.9"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(START, **change)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bankedcurve")}
    assert list(found) == ["highway", "timid", "train", "deficiency", "fastest", "slip"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key in ("fastest", "slip"))
    assert f"{found['fastest'].expected:.2f}" == "69.32" and f"{found['slip'].expected:.2f}" == "2.08"
    # The same problem's first part: 16.2 m/s.
    assert f"{e.figures(START).neutral_kmh / 3.6:.1f}" == "16.2"


def test_the_german_words_carry_the_sources_figures():
    text = (LOCALES / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["bankedcurve"]
    model, play = words["model"], words["play"]
    assert f"bis auf {SLOPE_PERCENT} % steigen, das sind 4.6°" in model["road"]
    assert f"{RAIL['radius_m']:.0f} m Radius und {RAIL['cant_mm']:.0f} mm" in model["rail"]
    assert f"{TRACK['radii_m'][0]} bis {TRACK['radii_m'][1]} m Radius" in model["track"]
    assert f"um {TRACK['tilt_deg']}°" in model["track"]
    assert f"{TRACK['square_kmh'][0]} bis {TRACK['square_kmh'][1]} km/h" in model["track"]
    assert f"{RAIL['radius_m']:.0f} m" in play["radius_hint"]
    for grip in GRIPS.values():
        assert str(grip) in play["grip_hint"]
