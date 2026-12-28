"""Sweden still rising: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the land and the sea when the ice had gone, the shores' heights today, the rise then, now
and later, what is left, the halving, the range the decay time leaves, the other places, the viscosity; the measured heights and what the fact
sheet says otherwise; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import risingland_figures as figures
from staunlabor.domain.experiments.postglacial_rebound import (
    DECAY,
    ICE_GONE_YEARS,
    RATE,
    SEA_M,
    YEARS,
    Setup,
    left_m,
    sea_m,
    shore_m,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
#: The highest shore ever measured, on Skuleberget, and the mountain's top, m (fact sheet L4; Wikipedia, "Skuleberget").
HIGHEST_M = 286.0
TOP_M = 295.0
#: The same site's fact sheet L1: the ice's thickness, how deep it pressed the land and how much came back while it melted, m.
ICE_M, DENT_M, MELTING_M = 3000.0, 800.0, 500.0


def test_when_the_ice_had_gone_the_land_lay_deep_and_the_sea_a_little_lower():
    then = figures(PAGE)
    assert (round(then.land_m), round(then.sea_m), round(then.shore_m)) == (-329, -32, 297)
    assert round(then.left_m) == 366
    assert round(then.rise_mm_a) == 80 and round(then.rise_mm_a / 8) == 10
    assert then.sea_mm_a == pytest.approx(10.4, abs=0.05)
    assert then.oldest_m == 0
    # The estimates leave 300 m for the time since; ice of 3 km, 917 kg/m³ against the mantle's 3370, would make a dent of 816 m.
    assert then.left_m == pytest.approx(DENT_M - MELTING_M, rel=0.25)
    dent = ICE_M * 917 / 3370
    assert dent == pytest.approx(DENT_M, rel=0.03)


def test_the_computed_shore_is_near_the_measured_one_within_what_the_decay_time_leaves():
    computed = figures(PAGE).shore_m
    assert round(computed - HIGHEST_M) == 11
    ends = [round(shore_m(replace(PAGE, decay=decay), -ICE_GONE_YEARS)) for decay in (4200.0, 4900.0)]
    assert ends == [343, 262]
    assert ends[1] < HIGHEST_M < ends[0]
    assert TOP_M - HIGHEST_M == 9


def test_today_eight_millimetres_a_year_leave_thirty_six_metres():
    now = figures(replace(PAGE, years=0.0))
    assert now.rise_mm_a == pytest.approx(8.0)
    assert now.left_m == pytest.approx(36.4)
    assert (now.land_m, now.sea_m, now.shore_m, now.sea_mm_a) == (0, 0, 0, 0)
    # The fact sheet has "over 100 m" left, SGU 10 to 15 m a century at the start: the page names both beside its own.
    assert now.left_m < 100 and figures(PAGE).rise_mm_a / 10 < 10


def test_old_shores_stand_the_higher_the_older_they_are():
    heights = [round(shore_m(PAGE, -years)) for years in (1000.0, 2000.0, 4000.0, 6000.0, 8000.0)]
    assert heights == [9, 20, 51, 99, 167]


def test_the_rise_halves_every_three_thousand_years():
    now = figures(replace(PAGE, years=0.0))
    assert round(now.half_years) == 3154
    assert figures(replace(PAGE, years=now.half_years)).rise_mm_a == pytest.approx(4.0)
    lefts = [round(left_m(PAGE, k * now.half_years)) for k in range(-3, 3)]
    assert lefts == [291, 146, 73, 36, 18, 9]
    later = figures(replace(PAGE, years=10000.0))
    assert later.rise_mm_a == pytest.approx(0.89, abs=0.005)
    assert round(later.left_m) == 4 and round(later.land_m) == 32


def test_the_remaining_rise_is_the_pace_times_the_decay_time_at_any_moment():
    for years in (-9000.0, -100.0, 0.0, 5000.0):
        slope = (left_m(PAGE, years - 0.5) - left_m(PAGE, years + 0.5)) * 1000
        assert figures(replace(PAGE, years=years)).rise_mm_a == pytest.approx(slope, rel=1e-6)
        assert left_m(PAGE, years) == pytest.approx(slope / 1000 * PAGE.decay, rel=1e-6)


def test_stockholm_rises_half_as_fast_and_in_the_south_the_sea_came_back():
    stockholm, south = Setup(rate=3.8), Setup(rate=0.1)
    assert round(figures(stockholm).shore_m) == 124
    assert round(shore_m(stockholm, -1100.0), 1) == 4.7
    assert round(figures(south).shore_m) == -28
    assert figures(south).sea_mm_a > figures(south).rise_mm_a
    assert shore_m(south, -5000.0) == pytest.approx(0.9, abs=0.05)


def test_the_souths_oldest_shore_hangs_on_the_seas_own_rise_today():
    # 0.8 mm: SMHI's figure for southern Scania without today's rise of the sea ("Landhöjning och vattenstånd"), which the 0.1 contains.
    assert abs(figures(Setup(rate=0.8)).shore_m) < 1
    more = Setup(rate=PAGE.rate + 1)
    assert round(figures(more).shore_m) == 338 and round(left_m(more, 0.0)) == 41


def test_the_sea_follows_the_north_sea_study():
    # Rates of the North Sea's residual rise, mm a year, as printed; 74 % of the world's, 26.3 m against 37.7 in all.
    rates = [(5000, 0.0), (7000, 1.0), (8300, 8.1), (9000, 5.7), (10300, 8.9)]
    lower, table = 0.0, dict(SEA_M)
    for (late, slow), (early, fast) in itertools.pairwise(rates):
        lower += (early - late) / 1000 * (slow + fast) / 2 * 37.7 / 26.3
        assert table[early] == pytest.approx(lower, abs=0.05)
    assert table[11000] == 37.7
    assert sea_m(-11000.0) == -37.7 and sea_m(500.0) == 0
    # The older curves from far away have 45 to 55 m: shared out alike the sea stood 6 to 15 m lower still 10,500 years ago.
    more = [-sea_m(-ICE_GONE_YEARS) * (total / 37.7 - 1) for total in (45, 55)]
    assert [round(value) for value in more] == [6, 15]


def test_the_mantle_is_as_stiff_as_ten_to_the_twenty_one():
    assert figures(PAGE).viscosity_pa_s == pytest.approx(7.6e20, abs=5e18)


@pytest.mark.parametrize("setup", [Setup(*corner) for corner in itertools.product((*YEARS, 0.0), RATE, DECAY)])
def test_at_the_sliders_ends_land_sea_and_shore_add_up(setup: Setup):
    now = figures(setup)
    assert now.shore_m == pytest.approx(now.sea_m - now.land_m, abs=1e-9)
    assert now.left_m > 0 and now.rise_mm_a > 0
    assert now.oldest_m == pytest.approx(shore_m(setup, -ICE_GONE_YEARS) - now.shore_m, abs=1e-9)
    # No shore stands higher than the drawing's highest hill.
    assert shore_m(setup, -ICE_GONE_YEARS) < 520


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"years": -10501.0}, "-10500 to 10000"),
        ({"years": math.nan}, "-10500 to 10000"),
        ({"rate": 0.0}, "0.1 to 10"),
        ({"decay": 6000.0}, "4000 to 5500"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_a_sea_older_than_the_study_is_refused():
    for years in (-11001.0, math.nan):
        with pytest.raises(ValueError, match="11000 years back"):
            sea_m(years)


def test_every_check_case_holds():
    held = {r.key: r for r in results("risingland")}
    assert set(held) == {"highest", "left", "harbour", "viscosity", "half", "later"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['highest'].measured:.0f} {held['left'].measured:.1f}" == "297 42.6"
    assert f"{held['harbour'].measured:.1f} {held['viscosity'].measured:.3f}" == "4.7 0.883"
    assert f"{held['half'].expected:.0f} {held['later'].expected:.2f}" == "3154 0.89"
