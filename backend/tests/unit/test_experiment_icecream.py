"""Why ice cream is creamy: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the parts of a litre, the water that stays liquid, the crystals fresh, after weeks at rest and
after weeks of warm days, what an hour of warmth counts for, the measurement the growth is fitted to and where the model misses it, the curve's own
table, the refusals, the check cases.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import icecream_figures as figures
from staunlabor.domain.experiments.ice_cream import (
    DAYS,
    FELT_UM,
    HOLD_H,
    MEASURED,
    OVERRUN,
    RAMP_H,
    SLOWER,
    START_UM,
    SUCROSE_K,
    SUGAR,
    WARM_C,
    Setup,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
CORNERS = [Setup(*corner) for corner in itertools.product(SUGAR, OVERRUN, START_UM, WARM_C, (0.0, 14.6, 28.0))]
#: Guelph's freezing curve for the page's mix: % of the water frozen, and the temperature, °C.
GUELPH = ((10, -3.06), (20, -3.45), (30, -4.01), (40, -4.76), (50, -5.87), (60, -7.63), (70, -10.79), (75, -13.16))
#: Mo and others 2018: the usual make-up by volume, %, as the engine's table has the sizes.
USUAL_AIR, USUAL_ICE = 50, 30
#: Mo and others 2019 slowed the diffusion by this for their own ice cream.
THEIR_SLOWING = 1.2


#: Warren and Hartel 2014, as Gallagher 2024 has it: the crystals' mean size in ice creams from shops in the United States, µm.
SHOPS_UM = (26.0, 67.0)


def test_the_page_names_the_shops_crystals_and_a_day_of_the_experiment():
    assert START_UM[0] < SHOPS_UM[0] < SHOPS_UM[1] < START_UM[1]
    assert (HOLD_H, RAMP_H, 2 * (HOLD_H + RAMP_H)) == (9.5, 2.5, 24)


def test_half_the_size_makes_eight_times_as_many():
    assert figures(replace(PAGE, start_um=25.0)).millions == pytest.approx(
        8 * figures(replace(PAGE, start_um=50.0)).millions
    )


def test_a_litre_is_nearly_half_air_and_little_more_than_a_quarter_ice():
    cold = figures(PAGE)
    assert [round(100 * part) for part in (cold.air, cold.ice, cold.rest)] == [48, 28, 24]
    assert cold.air + cold.ice + cold.rest == pytest.approx(1)
    assert cold.litre_g == pytest.approx(552, abs=0.5)
    assert 100 * cold.air == pytest.approx(USUAL_AIR, abs=3)
    assert 100 * cold.ice == pytest.approx(USUAL_ICE, abs=3)


def test_without_its_air_the_same_ice_cream_is_nearly_twice_as_dense():
    cold = figures(PAGE)
    assert cold.litre_g / (1 - cold.air) == pytest.approx(1.9 * cold.litre_g, rel=0.03)


def test_the_air_follows_what_is_beaten_in():
    assert round(100 * figures(replace(PAGE, overrun=10.0)).air) == 5
    assert round(100 * figures(replace(PAGE, overrun=120.0)).air) == 52
    assert figures(replace(PAGE, overrun=10.0)).litre_g == pytest.approx(1004, abs=0.5)
    # The mix alone, before any air is beaten in.
    assert 2 * figures(PAGE).litre_g == pytest.approx(1104, abs=0.6)


def test_a_part_of_the_water_stays_liquid_the_more_sugar_the_more():
    assert round(100 * (1 - figures(PAGE).frozen)) == 22
    assert round(100 * (1 - figures(replace(PAGE, sugar=8.0)).frozen)) == 17
    assert round(100 * (1 - figures(replace(PAGE, sugar=20.0)).frozen)) == 33
    assert round(100 * figures(replace(PAGE, days=0.7)).frozen) == 42
    assert figures(PAGE).freezing_c == pytest.approx(-2.7, abs=0.05)


@pytest.mark.parametrize(("percent", "celsius"), GUELPH)
def test_the_freezing_curve_is_the_sources(percent: int, celsius: float):
    if celsius > WARM_C[1]:
        # Warmer than the page goes: the same sum by hand, on the engine's table.
        place = 100 * 22.18 / (60 * (1 - percent / 100)) / 3
        row = int(place)
        lowering = SUCROSE_K[row] + (SUCROSE_K[row + 1] - SUCROSE_K[row]) * (place - row)
        assert -lowering - 12 * 2.37 / (60 * (1 - percent / 100)) == pytest.approx(celsius, abs=0.02)
    else:
        warm = figures(replace(PAGE, warm_c=celsius, days=0.7))
        assert (warm.temperature_c, 100 * warm.frozen) == (celsius, pytest.approx(percent, abs=0.4))


def test_thirty_six_million_crystals_in_a_gram_a_third_of_them_after_four_calm_weeks():
    fresh, calm = figures(PAGE), figures(replace(PAGE, warm_c=-15.0, days=28.0))
    assert fresh.millions == pytest.approx(36, abs=0.5)
    assert calm.cold_um == pytest.approx(43, abs=0.5)
    assert calm.millions == pytest.approx(12, abs=0.5)
    assert calm.cold_um < FELT_UM
    assert (calm.felt_days or 0) == pytest.approx(51, abs=0.5)
    assert calm.course == pytest.approx(calm.steady)


def test_warm_days_make_large_crystals_of_the_same_ice():
    fresh, week, end = figures(PAGE), figures(replace(PAGE, days=7.0)), figures(replace(PAGE, days=28.0))
    assert (week.ice, week.frozen) == (fresh.ice, fresh.frozen)
    assert week.cold_um == pytest.approx(82, abs=0.5)
    assert week.millions == pytest.approx(1.8, abs=0.05)
    assert end.cold_um == pytest.approx(128, abs=0.5)
    assert end.millions == pytest.approx(0.46, abs=0.005)
    assert fresh.steady[28] == pytest.approx(43, abs=0.5)
    assert (fresh.felt_days or 0) == pytest.approx(1.3, abs=0.05)
    assert figures(replace(PAGE, start_um=50.0)).felt_days is None
    # The same ice, cut into N crystals of one size: the number goes against the cube.
    assert fresh.millions / week.millions == pytest.approx((week.cold_um / fresh.cold_um) ** 3)


def test_an_hour_at_five_below_counts_for_almost_four_cold_days():
    assert figures(PAGE).warm_hour == pytest.approx(90, abs=0.5)
    assert figures(PAGE).warm_hour / 24 == pytest.approx(3.7, abs=0.05)
    assert figures(replace(PAGE, warm_c=-10.0)).warm_hour == pytest.approx(6.5, abs=0.05)
    assert figures(replace(PAGE, warm_c=-15.0)).warm_hour == 1


def test_the_measurement_is_met_after_a_week_and_missed_by_a_tenth_after_two():
    lab = replace(PAGE, start_um=45.0)
    assert figures(replace(lab, days=7.0)).cold_um == pytest.approx(85)
    assert figures(replace(lab, days=14.0)).cold_um == pytest.approx(104, abs=0.5)
    assert figures(replace(lab, days=14.0)).cold_um / dict(MEASURED)[14] == pytest.approx(1.1, abs=0.005)
    assert pytest.approx(3.0, abs=0.05) == SLOWER
    assert SLOWER > 2 * THEIR_SLOWING


def test_within_a_day_ice_melts_and_comes_back_and_the_crystals_only_grow_fewer():
    hours = [figures(replace(PAGE, days=2 + hour / 24)) for hour in range(24)]
    assert min(h.temperature_c for h in hours) == -15
    assert max(h.temperature_c for h in hours) == -5
    assert all(b.millions < a.millions for a, b in itertools.pairwise(hours))
    assert hours[13].size_um < hours[9].size_um < hours[23].size_um
    # Nothing jumps where one part of the day passes into the next.
    for hour in (9.5, 12.0, 21.5, 24.0):
        before, after = (figures(replace(PAGE, days=2 + (hour + off) / 24)) for off in (-1e-7, 1e-7))
        assert before.size_um == pytest.approx(after.size_um, rel=1e-6)
        assert before.millions == pytest.approx(after.millions, rel=1e-6)


@pytest.mark.parametrize("setup", CORNERS)
def test_at_every_corner_of_the_sliders_the_parts_make_a_litre_and_the_crystals_their_ice(setup: Setup):
    shown = figures(setup)
    assert min(shown.air, shown.ice, shown.rest) > 0
    assert 0 < shown.frozen < 1
    grams = shown.millions * 1e6 * math.pi / 6 * (shown.size_um / 1e4) ** 3 * 0.917
    assert grams == pytest.approx((72 - setup.sugar) / 100 * shown.frozen)
    assert setup.start_um - 1e-9 <= shown.cold_um < 160
    assert (len(shown.course), shown.course[0]) == (DAYS[1] + 1, pytest.approx(setup.start_um))
    assert all(warm >= calm for warm, calm in zip(shown.course, shown.steady, strict=True))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"sugar": 7.0}, "8 to 20"),
        ({"overrun": 121.0}, "10 to 120"),
        ({"start_um": float("nan")}, "20 to 70"),
        ({"warm_c": -4.0}, "-15 to -5"),
        ({"days": 29.0}, "0 to 28"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_every_check_case_holds():
    held = {r.key: r for r in results("icecream")}
    assert set(held) == {"start", "curve", "litre", "number", "weeks", "air"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['number'].measured:.1f} {held['weeks'].measured:.0f} {held['air'].expected:.1f}" == "7.8 104 48.2"
    assert f"{held['litre'].measured:.0f}" == "552"
