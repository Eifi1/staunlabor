"""The right gear's engine against the physics its page states.

Every figure in the page's words is asserted here: 2.24 to 9.60 m a turn, 4.28 times as far, the overlap from 3.30 to
6.53 m, two pairs that are one gear; the legs' best 74 rpm and 181 W at 2.5 l/min and how flat that top is; the right
gear on the flat, at 5 % and at 10 %, the start's too hard one; the force times the way; and the sources' figures.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.bicyclegears import CASES
from staunlabor.domain.experiments import bicycle_gearing as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bicyclegears"
START = e.Setup()


def name(at: int) -> str:
    return f"{e.RINGS[at // 10]}/{e.SPROCKETS[at % 10]}"


def test_a_turn_of_the_pedals_carries_2_2_to_9_6_metres():
    ways = [r.development_m for r in e.figures(START).rides]
    assert (len(ways), f"{min(ways):.2f}", f"{max(ways):.2f}") == (20, "2.24", "9.60")
    assert f"{max(ways) / min(ways):.2f}" == "4.28"
    # The rear wheel's turns for one of the pedals: a little over one, and four and a half.
    assert e.development_m(34, 32) / (math.pi * e.WHEEL_M) == pytest.approx(1.0625)
    assert 4.5 <= e.development_m(50, 11) / (math.pi * e.WHEEL_M) < 4.6


def test_the_two_rings_overlap_and_two_pairs_are_one_gear():
    ways = [r.development_m for r in e.figures(START).rides]
    assert (f"{min(ways[10:]):.2f}", f"{max(ways[:10]):.2f}") == ("3.30", "6.53")
    assert e.development_m(34, 17) == e.development_m(50, 25)
    assert len({round(way, 9) for way in ways}) == 19


def test_the_legs_give_most_at_74_turns_and_181_watts():
    line = e.legs(2.5)
    assert (f"{line.best_rpm:.0f}", f"{line.best_w:.0f}") == ("74", "181")
    power = [n * (line.b - line.a * n) for n in range(200)]
    assert power.index(max(power)) == 74
    # At twice the best cadence no force is left; 15 % beside the best a good 2 % is lost.
    assert line.b - line.a * 2 * line.best_rpm == pytest.approx(0, abs=1e-12)
    off = 0.85 * line.best_rpm
    assert 0.02 < 1 - off * (line.b - line.a * off) / line.best_w < 0.025


def test_the_best_cadence_rises_with_the_effort():
    best = [e.legs(oxygen / 10).best_rpm for oxygen in range(15, 41)]
    assert best == sorted(best)
    assert (f"{best[0]:.0f}", f"{best[-1]:.0f}") == ("65", "81")


def test_on_the_flat_50_15_is_right_and_at_5_percent_it_all_but_stands():
    flat = e.figures(e.Setup(slope_pct=0, sprocket=15))
    assert (name(flat.best), flat.best == flat.chosen) == ("50/15", True)
    assert f"{flat.rides[flat.best].speed_kmh:.1f}" == "32.5"
    uphill = e.figures(e.Setup(slope_pct=5, sprocket=15))
    assert uphill.rides[uphill.chosen].cadence_rpm == 0


def test_at_5_percent_34_25_is_right_and_the_start_s_gear_is_too_hard():
    f = e.figures(START)
    right, mine = f.rides[f.best], f.rides[f.chosen]
    assert (name(f.best), name(f.chosen)) == ("34/25", "50/22")
    assert (f"{right.speed_kmh:.1f}", f"{right.cadence_rpm:.0f}", f"{right.pedal_n:.0f}") == ("13.4", "78", "131")
    assert (f"{mine.speed_kmh:.1f}", f"{mine.cadence_rpm:.0f}", f"{mine.pedal_n:.0f}") == ("9.8", "34", "212")
    # The neighbours are as good to 1 %.
    assert f.rides[3].speed_kmh > 0.99 * right.speed_kmh


def test_at_10_percent_the_easiest_gear_is_right_and_still_too_hard():
    f = e.figures(replace(START, slope_pct=10))
    assert name(f.best) == "34/32"
    assert f"{f.rides[f.best].cadence_rpm:.0f}" == "49"
    # Far from the flat top every sprocket counts: the next one is almost a fifth slower.
    assert (name(1), f"{f.rides[0].speed_kmh:.1f}", f"{f.rides[1].speed_kmh:.1f}") == ("34/28", "6.6", "5.4")
    assert (START.oxygen_l, START.mass_kg) == (2.5, 80)
    trick = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["bicyclegears"]["sweet"]
    said = trick["flat_top"].replace("\u00a0", " ")
    assert "Auf 10 % sind es bei 2.5 L/min und 80 kg mit 34/32 noch 6.6 km/h, mit 34/28 nur 5.4" in said
    steepest = e.figures(e.Setup(20.0, 2.5))
    assert all(r.cadence_rpm == 0 for r in steepest.rides)


@pytest.mark.parametrize("slope", [0, 2.5, 5, 8, 12, 20])
@pytest.mark.parametrize("oxygen", [1.5, 2.5, 4.0])
def test_legs_and_road_are_in_balance_in_every_gear_that_moves(slope: float, oxygen: float):
    setup = e.Setup(slope, oxygen)
    line = e.legs(oxygen)
    for r in e.figures(setup).rides:
        v = r.speed_kmh / 3.6
        if r.cadence_rpm == 0:
            assert e.road_n(setup, 0) * r.development_m / 60 / e.CHAIN >= line.b
            continue
        assert e.CHAIN * r.crank_w == pytest.approx(e.road_n(setup, v) * v, rel=1e-9)
        assert r.crank_w <= line.best_w * (1 + 1e-12)
        # Force times way: the pedal's circle and the bicycle's way, with the chain's share.
        work = r.pedal_n * 2 * math.pi * e.CRANK_M * e.CHAIN
        assert work == pytest.approx(e.road_n(setup, v) * r.development_m, rel=1e-9)


def test_the_right_gear_gets_no_higher_as_the_road_gets_steeper():
    ways = []
    for half in range(41):
        f = e.figures(replace(START, slope_pct=half / 2))
        ways.append(f.rides[f.best].development_m)
    assert ways == sorted(ways, reverse=True)


def test_the_climb_is_the_largest_share_uphill_and_the_air_on_the_flat():
    weight = START.mass_kg * e.G
    climb, tyres = weight * math.sin(math.atan(0.05)), weight * e.ROLLING
    assert climb > e.road_n(START, 13.4 / 3.6) / 2
    flat = replace(START, slope_pct=0)
    assert e.road_n(flat, 32.5 / 3.6) - tyres > 2 * tyres


def test_the_gain_is_the_bicycle_s_way_over_the_pedal_s():
    f = e.figures(START)
    assert f"{2 * math.pi * e.CRANK_M:.2f}" == "1.07"
    assert f.gain == pytest.approx(f.rides[f.chosen].development_m / (2 * math.pi * 0.17))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"slope_pct": 21}, "0 to 20 %"),
        ({"slope_pct": math.nan}, "0 to 20 %"),
        ({"oxygen_l": 1.4}, "1.5 to 4 litres"),
        ({"mass_kg": 131}, "50 to 130 kg"),
        ({"ring": 40}, "no such gear"),
        ({"sprocket": 14}, "no such gear"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_a_gear_that_carries_nowhere_is_refused():
    with pytest.raises(ValueError, match="forward"):
        e.ride(START, 0)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bicyclegears")}
    assert list(found) == ["lowest", "range", "optimum", "flat", "climb", "pedal"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key == "pedal")
    assert f"{found['lowest'].expected:.3f}" == "2.243"
    assert (found["optimum"].expected, f"{found['optimum'].measured:.1f}") == (82.24, "80.2")
    assert f"{found['flat'].expected:.1f}" == "32.4" and f"{found['climb'].expected:.2f}" == "9.36"
    assert f"{found['pedal'].expected:.1f}" == "130.5"
    asked = {case.key: case.setting for case in CASES}
    assert f"{asked['optimum']['oxygen_l']:.2f}" == "3.87"
    # The example's 175 W reach the wheel, 186 W leave the legs on the flat.
    example = e.figures(e.Setup(0, 2.56, 90, 50, 15))
    assert f"{example.rides[example.chosen].crank_w:.0f}" == "186"
    assert f"{e.CHAIN * example.rides[example.chosen].crank_w:.0f}" == "175"
    uphill = e.figures(e.Setup(7, 2.56, 90, 34, 32))
    assert f"{e.CHAIN * uphill.rides[uphill.chosen].crank_w:.0f}" == "175"


#: The page's figures that are a source's: Dunst and colleagues' riders and cadences, Lucía and colleagues' races.
SOURCED = {"riders": 14, "cadences": (60, 90, 120), "racers": 7, "flat_rpm": 89.3, "pass_rpm": 71.0}


def test_the_german_words_carry_the_sources_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["bicyclegears"]["model"]
    legs, racers = words["legs_intro"], words["racers"]
    assert f"{SOURCED['riders']} Profis" in legs and "60, 90 und 120" in legs
    assert SOURCED["cadences"] == tuple(rpm for rpm, _, _ in e.OXYGEN)
    assert SOURCED["racers"] == 7 and "Sieben Profis" in racers
    assert f"auf {SOURCED['flat_rpm']:.0f} " in racers and f"auf {SOURCED['pass_rpm']:.0f}." in racers
