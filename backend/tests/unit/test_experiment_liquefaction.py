"""The ground that turns to soup: the engine against the numbers its page states and against the reports they come from.

Every figure in the page's sentences is asserted here: Kawagishi-cho at rest, on the way and at the end; the Old Town that held; a short and a
long earthquake of the same strength; the water table far down; the empty shaft; the water's share; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import liquefaction_figures as figures
from staunlabor.domain.experiments import liquefaction_profile as profile
from staunlabor.domain.experiments.soil_liquefaction import (
    ACCEL_G,
    BLOWS,
    DEPTH_M,
    MAGNITUDE,
    SHAFT_KN,
    SHAFT_M,
    WATER_KN,
    WATER_M,
    WET_KN,
    Setup,
)

pytestmark = pytest.mark.unit

KAWAGISHI = Setup()
OLD_TOWN = Setup(accel_g=0.18, magnitude=7.6, water_m=1.8, blows=22.7, depth_m=7.0)
END = 100.0
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/liquefaction"
#: Boulanger and Idriss, UCD/CGM-14/01 (2014), section A.4, figure A.15: how far the number of even cycles varies for M around 7.5.
CYCLES_VARY = ("two", "three")


def test_at_rest_the_grains_of_kawagishi_cho_carry_54_and_the_water_18_of_71_kilopascals():
    f = figures(KAWAGISHI, 0)
    assert (round(f.load_kpa), round(f.grains_kpa), round(f.water_kpa)) == (71, 54, 18)
    assert (f.share, f.soup_top_m, f.soup_foot_m, f.rise_m) == (0, None, None, 0)
    # By hand: 2 m of damp sand and 1.8 m of wet sand, 1.8 m of water.
    assert f.load_kpa == pytest.approx(2 * 18.1 + 1.8 * 19.6)
    assert f.water_kpa == pytest.approx(1.8 * 9.81)


def test_kawagishi_cho_is_soup_at_3_8_metres_after_6_4_of_16_2_cycles():
    f = figures(KAWAGISHI, 0)
    assert (round(f.cycles_to, 1), round(f.cycles, 1), round(f.safety, 2)) == (6.4, 16.2, 0.73)
    assert (round(f.shear, 3), round(f.shear * f.safety, 3)) == (0.136, 0.099)
    assert figures(KAWAGISHI, f.cycles_to - 0.001).share < 1
    after = figures(KAWAGISHI, f.cycles_to + 0.001)
    assert (after.share, after.grains_kpa, after.water_kpa) == (1, 0, after.load_kpa)


def test_the_soup_begins_deep_down_and_climbs_to_the_water_table():
    tops = [figures(KAWAGISHI, n).soup_top_m for n in (3, 4, 5, 7, 10, END)]
    assert tops == [None, 6.6, 4.9, 3.5, 2.7, 2.1]
    f = figures(KAWAGISHI, END)
    assert (f.soup_foot_m, round(f.rise_m, 1)) == (12.0, 0.9)


def test_the_old_town_would_have_taken_42_cycles_and_its_sand_stays_ground():
    f = figures(OLD_TOWN, END)
    assert (round(f.cycles_to), round(f.cycles), round(f.safety, 1)) == (42, 16, 1.4)
    assert (f.soup_top_m, f.rise_m, round(100 * f.share)) == (None, 0, 34)
    # The same place with the loose sand of Kawagishi-cho.
    loose = figures(replace(OLD_TOWN, blows=6.8), END)
    assert (round(loose.cycles_to, 1), loose.soup_top_m) == (2.7, 1.9)


def test_the_same_jolt_from_a_shorter_earthquake_leaves_the_ground_firm():
    short, longest = (figures(replace(KAWAGISHI, magnitude=m), END) for m in (5.5, 9.0))
    assert (round(short.cycles), round(longest.cycles)) == (3, 49)
    assert (short.soup_top_m, round(100 * short.share)) == (None, 38)
    assert (longest.soup_top_m, longest.soup_foot_m) == (2.1, 12.0)
    # A magnitude of 7.5 counts as 15 cycles; one of 5.25, below the page's slider, as 2.7 (UCD/CGM-14/01, appendix A).
    assert figures(replace(KAWAGISHI, magnitude=7.5), 0).cycles == pytest.approx(15, rel=0.002)
    assert round(15 * 1.8 ** (-1 / 0.34), 1) == 2.7


def test_dry_sand_never_turns_to_soup():
    deep = replace(KAWAGISHI, water_m=6.0)
    f = figures(deep, END)
    assert (f.cycles_to, f.safety, f.share, f.water_kpa, f.rise_m) == (None, None, 0, 0, 0)
    assert f.soup_top_m == 6.1
    assert all(layer.share == 0 for layer in profile(deep, END) if layer.z <= 6)


def test_the_water_takes_the_first_half_in_62_per_cent_of_the_cycles_and_the_rest_in_38():
    whole = figures(KAWAGISHI, 0).cycles_to
    assert figures(KAWAGISHI, 0.5**0.7 * whole).share == pytest.approx(0.5)
    assert round(100 * 0.5**0.7) == 62
    shares = [figures(KAWAGISHI, whole * i / 50).share for i in range(51)]
    assert shares == sorted(shares)
    assert (shares[0], shares[-1]) == (0, 1)


def test_the_factor_of_safety_is_the_reports_strength_over_shear():
    strength = math.exp(6.8 / 14.1 + (6.8 / 126) ** 2 - (6.8 / 23.6) ** 3 + (6.8 / 25.4) ** 4 - 2.8)
    length = 6.9 * math.exp(-7.6 / 4) - 0.058
    load = 1 - math.log(figures(KAWAGISHI, 0).grains_kpa / 101.325) / (18.9 - 2.55 * math.sqrt(6.8))
    assert (round(strength, 3), round(length, 2), round(load, 2)) == (0.097, 0.97, 1.05)
    f = figures(KAWAGISHI, 0)
    assert f.safety == pytest.approx(strength * length * load / f.shear)
    # Sand of 22.7 blows withstands two and a half times as much.
    dense = math.exp(22.7 / 14.1 + (22.7 / 126) ** 2 - (22.7 / 23.6) ** 3 + (22.7 / 25.4) ** 4 - 2.8)
    assert (round(dense, 2), round(dense / strength, 1)) == (0.24, 2.5)


def test_the_jolt_loses_little_on_its_way_down():
    def give(z: float) -> float:
        f = figures(replace(KAWAGISHI, depth_m=z), 0)
        return f.shear * (f.load_kpa - 9.81 * (z - 2)) / f.load_kpa / (0.65 * 0.162)

    assert (round(give(3.8), 2), round(give(12), 2)) == (0.98, 0.88)


def test_the_empty_shaft_is_heavier_than_water_lighter_than_soup_and_floats():
    assert WATER_KN < SHAFT_KN < WET_KN
    high = replace(KAWAGISHI, water_m=0.5)
    assert figures(high, END).rise_m == pytest.approx(1.125)
    # Before the shaking the ground water alone cannot lift it, even up to the surface.
    assert WATER_KN * SHAFT_M < SHAFT_KN * SHAFT_M
    assert figures(replace(high, water_m=0.0), 0).rise_m == 0
    # It never sinks back while the soup climbs, and it stays below its height.
    rises = [figures(high, n / 2).rise_m for n in range(40)]
    assert rises == sorted(rises)
    assert max(figures(Setup(water_m=w / 10), END).rise_m for w in range(61)) == pytest.approx(3 - 36 / 19.6)


def test_the_soup_is_one_layer_at_every_setting():
    places = itertools.product((0.05, 0.162, 0.6), MAGNITUDE, (0.0, 2.0, 6.0), (3.0, 12.0, 32.0), (1, 5, 49))
    for accel, magnitude, water, blows, cycles in places:
        place = Setup(accel, magnitude, water, blows)
        f = figures(place, cycles)
        if f.soup_top_m is not None:
            assert f.soup_top_m > water
            # The cycles counted as the page counts them: no more than the earthquake has.
            layers = profile(place, min(cycles, f.cycles))
            assert all(layer.share == 1 for layer in layers if f.soup_top_m <= layer.z <= f.soup_foot_m)


def test_a_short_earthquake_in_wet_ground_makes_only_a_band_of_soup():
    f = figures(replace(KAWAGISHI, magnitude=5.5, water_m=0.5), END)
    assert (f.soup_top_m, f.soup_foot_m, f.rise_m) == (3.9, 7.2, 0)


def test_the_numbers_of_the_sources_that_the_page_tells():
    # UCD/CGM-14/01, A.4, of 42 motions of M = 7.3 to 7.6: "At any given value of b, the NM=7.5 values varied by factors of 2 to 3."
    words = (LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    told = json.loads(words)["experiments"]["liquefaction"]
    low, high = CYCLES_VARY
    assert f"around magnitude 7.5 this number varies by a factor of {low} to {high}." in told["computed"]["length"]
    assert "observations at 230 places after real earthquakes and from laboratory tests" in told["computed"]["intro"]
    # The database of UCD/CGM-10/02: with traces at the surface, without, and in between.
    assert 115 + 112 + 3 == 230
    # The borehole at Kawagishi-cho (appendix C): depth, m, and blows. Loose above 5 m, denser from 7 m down.
    blows = {
        2.2: 7.1,
        3.3: 4.9,
        4.3: 5.0,
        5.2: 10.3,
        6.2: 12.2,
        7.2: 15.3,
        8.2: 15.3,
        9.2: 18.3,
        10.2: 11.6,
        11.2: 27.5,
    }
    loose = [n for z, n in blows.items() if z < 5.5]
    assert sum(loose) / len(loose) == pytest.approx(KAWAGISHI.blows, abs=0.05)
    assert min(n for z, n in blows.items() if z > 7) > KAWAGISHI.blows


def test_the_steps_of_the_check_cases_as_the_page_tells_them():
    half = figures(KAWAGISHI, 3.9156)
    assert (round(half.grains_kpa), round(3.9156, 1)) == (27, 3.9)
    assert round(0.097 * 0.97 * 1.05 / 0.136, 2) == 0.73
    crust = 0.5 * 18.1
    rest = 12 * 3 - crust
    assert (crust, rest) == (pytest.approx(9.05), pytest.approx(26.95))
    assert rest / WET_KN == pytest.approx(1.375)
    # K is capped at 1.1: just below a high water table the load on the grains is small.
    shallow = figures(replace(KAWAGISHI, water_m=0.0, depth_m=0.5), 0)
    strength = math.exp(6.8 / 14.1 + (6.8 / 126) ** 2 - (6.8 / 23.6) ** 3 + (6.8 / 25.4) ** 4 - 2.8)
    assert (shallow.cycles_to / 15) ** 0.34 * shallow.shear / strength == pytest.approx(1.1)


@pytest.mark.parametrize(
    "wrong",
    [
        {"accel_g": ACCEL_G[0] - 0.01},
        {"accel_g": ACCEL_G[1] + 0.01},
        {"magnitude": MAGNITUDE[0] - 0.1},
        {"magnitude": MAGNITUDE[1] + 0.1},
        {"water_m": WATER_M[0] - 0.1},
        {"water_m": WATER_M[1] + 0.1},
        {"blows": BLOWS[0] - 0.1},
        {"blows": BLOWS[1] + 0.1},
        {"depth_m": DEPTH_M[0] - 0.1},
        {"depth_m": DEPTH_M[1] + 0.1},
        {"blows": math.nan},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


@pytest.mark.parametrize("cycles", [-1.0, math.nan, math.inf])
def test_it_refuses_cycles_that_are_none(cycles):
    with pytest.raises(ValueError, match="naught or more"):
        profile(KAWAGISHI, cycles)


def test_the_check_cases_hold():
    found = results("liquefaction")
    assert [r.key for r in found] == ["grains", "shear", "old_town", "safety", "half", "shaft"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["safety", "shaft"]
