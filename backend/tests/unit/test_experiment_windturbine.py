"""The wheel in the wind against the physics its page states.

Every figure of the page's sentences is asserted here: Betz's 16/27, two thirds and eight ninths;
how little the exact braking matters; the half that is left at a full stop; twice the wind, eight
times the power; the reference turbine beside its report and its table; the year of Rayleigh's
winds and the even wind; Haldenstein's 16 per cent; the tube and its dots; the refusals.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import betz_limit as wind
from staunlabor.domain.experiments import windturbine_figures

pytestmark = pytest.mark.unit

PAGE = wind.Wheel()
BEST = replace(PAGE, rest=wind.BEST_REST)
#: The reference turbine's own curve, kW by m/s (NREL, FLORIS, ``nrel_5MW.yaml``).
TABLE = {3: 40.5, 4: 177.7, 5: 403.9, 6: 737.6, 7: 1187.2, 8: 1771.2, 9: 2518.6, 10: 3448.4, 11: 4562.5, 12: 5000.0}


def test_the_page_starts_with_seven_tenths_of_a_wind_of_8_m_s_left_and_catches_43_per_cent():
    f = windturbine_figures(PAGE)
    assert (PAGE.wind_m_s, PAGE.diameter_m, PAGE.rest, PAGE.mean_m_s) == (8.0, 126.0, 0.7, 6.0)
    assert f"{100 * f.caught_share:.1f}" in ("43.3", "43.4")
    assert f"{f.wind_kw:.0f}" == "3910" and f"{f.caught_kw:.0f}" == "1695" and f"{f.best_kw:.0f}" == "2317"
    assert (f"{f.wheel_m_s:.1f}", f"{f.behind_m_s:.1f}") == ("6.8", "5.6")


def test_a_third_left_is_best_two_thirds_come_through_and_give_eight_ninths():
    f = windturbine_figures(BEST)
    assert wind.through_share(1 / 3) == pytest.approx(2 / 3, rel=1e-15)
    assert wind.given_share(1 / 3) == pytest.approx(8 / 9, rel=1e-15)
    assert f.caught_share == pytest.approx(wind.BETZ, rel=1e-15) and f"{100 * wind.BETZ:.1f}" == "59.3"
    # Of 27 parts of the wind 9 go round, 2 stay in the air and 16 are caught.
    assert [27 * s for s in (f.round_share, f.left_share, f.caught_share)] == pytest.approx([9, 2, 16], rel=1e-12)
    # The tube, a circle of 126 m at the wheel: 103 m across ahead of it, 178 m behind.
    assert (f"{f.ahead_m:.0f}", f"{f.behind_m:.0f}") == ("103", "178")
    assert all(wind.caught_share(r / 1000) <= wind.BETZ for r in range(1001))


def test_braked_too_little_and_too_hard_it_catches_less_but_the_best_is_broad():
    share = {r: wind.caught_share(r / 100) for r in (0, 10, 20, 50, 70, 90, 100)}
    assert share[0] == 0.5 and share[100] == 0.0
    assert share[20] == pytest.approx(0.576) and share[50] == pytest.approx(0.5625) and share[90] < 0.19
    # From a fifth to a half left it stays above 56 per cent.
    assert min(wind.caught_share(r / 100) for r in range(20, 51)) > 0.56
    # With a tenth left, 45 per cent goes round the wheel, and what comes through gives 99 per cent.
    f = windturbine_figures(replace(PAGE, rest=0.1))
    assert f"{100 * f.round_share:.0f}" == "45" and f"{100 * wind.given_share(0.1):.0f}" == "99"
    # At a stop far behind the wheel still turns, but the air would need endless room.
    assert windturbine_figures(replace(PAGE, rest=0.0)).behind_m is None


def test_the_shares_add_up_and_force_times_speed_is_the_energy_lost():
    for rest in (0.0, 0.1, 1 / 3, 0.7, 1.0):
        f = windturbine_figures(replace(PAGE, rest=rest))
        assert f.round_share + f.left_share + f.caught_share == pytest.approx(1, rel=1e-14)
        flow = wind.AIR_KG_M3 * f.circle_m2 * f.wheel_m_s
        push = flow * (PAGE.wind_m_s - f.behind_m_s)
        assert push * f.wheel_m_s / 1000 == pytest.approx(f.caught_kw, rel=1e-13, abs=1e-12)


def test_twice_the_wind_has_eight_times_the_power_twice_the_wheel_four_times():
    f = windturbine_figures(PAGE)
    assert windturbine_figures(replace(PAGE, wind_m_s=16.0)).wind_kw == pytest.approx(8 * f.wind_kw, rel=1e-14)
    assert windturbine_figures(replace(PAGE, diameter_m=252.0)).wind_kw == pytest.approx(4 * f.wind_kw, rel=1e-14)
    assert [f"{wind.wind_w_m2(v):.0f}" for v in (4.0, 8.0)] == ["39", "314"]


def test_the_reference_turbine_keeps_to_its_report_and_its_table():
    f = windturbine_figures(PAGE)
    assert f"{f.machine_kw:.0f}" == "1779" and f"{100 * f.machine_kw / f.wind_kw:.1f}" == "45.5"
    assert f"{100 * wind.MACHINE_SHARE / wind.BETZ:.0f}" == "81"
    assert f"{f.rated_m_s:.1f}" == "11.3" and f.rated_kw == pytest.approx(5000, rel=1e-14)
    assert f"{wind.rated_w_m2():.0f}" == "401"
    circle = wind.machine_circle_m2() / 1000
    rule = {v: wind.machine_w_m2(v) * circle for v in TABLE}
    assert f"{100 * (rule[8] / TABLE[8] - 1):.1f}" == "0.5" and f"{100 * (1 - f.rated_m_s / 11.4):.0f}" == "1"
    # From 7 m/s on within 1.7 per cent; below, the simple rule gives too much, twice as much at 3 m/s.
    assert all(abs(rule[v] / TABLE[v] - 1) < 0.017 for v in range(7, 13))
    assert all(rule[v] > TABLE[v] for v in range(3, 9)) and rule[3] / TABLE[3] > 2
    # Off below 3 and above 25 m/s; held at the generator's power in between, 4 per cent of what a storm brings.
    assert [wind.machine_w_m2(v) for v in (2.9, 25.1)] == [0.0, 0.0]
    assert wind.machine_w_m2(25.0) == wind.rated_w_m2()
    assert f"{100 * wind.rated_w_m2() / wind.wind_w_m2(25.0):.0f}" == "4"


def test_a_year_of_changing_wind_yields_more_than_its_mean_and_a_quarter_of_full_power():
    f = windturbine_figures(PAGE)
    assert f"{100 * f.capacity:.0f}" == "25" and f"{f.year_mwh / 1000:.1f}" == "10.8"
    # The mean wind blowing evenly would yield 6.6 GWh: the changing one brings 1.6 times as much.
    assert f"{f.even_mwh / 1000:.1f}" == "6.6" and f"{f.year_mwh / f.even_mwh:.1f}" == "1.6"
    # A mean of 7 m/s instead of 6 is 17 per cent more wind and 38 per cent more current.
    more = wind.capacity(7.0) / wind.capacity(6.0)
    assert f"{100 * (7 / 6 - 1):.0f}" == "17" and f"{100 * (more - 1):.0f}" == "38"
    # With its own table instead of the rule the year is 1 per cent less.
    assert f"{100 * (1 - _table_year(6.0) / wind.capacity(6.0)):.0f}" == "1"
    # A site with a strong mean wind: more current from even wind than from a changing one.
    assert wind.machine_w_m2(12.0) / wind.rated_w_m2() > wind.capacity(12.0)


def _table_year(mean: float) -> float:
    """The capacity factor of the table's own curve, straight between its entries."""
    step, total = 0.001, 0.0
    for i in range(round(9 / step)):
        v = 3 + (i + 0.5) * step
        low = int(v)
        kw = TABLE[low] + (v - low) * (TABLE[low + 1] - TABLE[low])
        total += kw / 5000 * wind.often(v, mean) * step
    return total + wind.above(12.0, mean) - wind.above(25.0, mean)


def test_rayleigh_s_winds_fill_the_year_and_their_mean_is_the_mean():
    step = 0.01
    speeds = [(i + 0.5) * step for i in range(6000)]
    for mean in (4.0, 6.0, 10.0):
        assert sum(wind.often(v, mean) for v in speeds) * step == pytest.approx(1, abs=1e-4)
        assert sum(v * wind.often(v, mean) for v in speeds) * step == pytest.approx(mean, rel=1e-3)
    # All the wind's power in the year is 6/π times the mean wind's: 1.9 times.
    cubes = sum(v**3 * wind.often(v, 6.0) for v in speeds) * step / 6.0**3
    assert cubes == pytest.approx(6 / math.pi, rel=1e-4) and f"{cubes:.1f}" == "1.9"


def test_haldenstein_s_wheel_ran_16_per_cent_of_2025_reckoned_at_full_power():
    assert (wind.HALDENSTEIN_KW, wind.HALDENSTEIN_KWH) == (3000.0, 4_271_000.0)
    assert f"{wind.HALDENSTEIN_KWH / 1e6:.2f}" == "4.27"
    assert f"{100 * wind.HALDENSTEIN_KWH / (wind.HALDENSTEIN_KW * wind.HOURS):.0f}" == "16"


def test_the_drawing_s_tube_has_betz_s_speeds_loses_no_air_and_its_dots_crowd_where_it_slows():
    for rest in (0.1, 1 / 3, 1.0):
        assert wind.speed_share(rest, -1e9) == pytest.approx(1)
        assert wind.speed_share(rest, 0.0) == pytest.approx((1 + rest) / 2)
        assert wind.speed_share(rest, 1e9) == pytest.approx(rest)
        for x in (-5.0, 0.0, 2.0):
            # As much air passes everywhere, so the tube's width follows from the speed: narrower ahead,
            # as wide as the wheel at the wheel, wider behind.
            wide = math.sqrt(wind.through_share(rest) / wind.speed_share(rest, x))
            assert math.copysign(1, x) * (wide - 1) >= 0 if x else wide == pytest.approx(1)
    even = wind.marks(1.0, 0.0)
    assert even == pytest.approx([-wind.REACH + wind.GAP * i for i in range(len(even))])
    slow = wind.marks(0.1, 0.25)
    assert slow == sorted(slow) and slow[1] - slow[0] > 4 * (slow[-1] - slow[-2])


def test_the_check_cases_hold():
    checked = results("windturbine")
    assert len(checked) == 6 and all(r.deviation <= r.tolerance for r in checked)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"wind_m_s": -1.0}, "the wind in m/s is 0 to 40"),
        ({"diameter_m": 0.0}, "the wheel in metres is 1 to 300"),
        ({"rest": 1.1}, "what is left of the wind"),
        ({"rest": math.nan}, "what is left of the wind"),
        ({"mean_m_s": math.inf}, "the year's wind in m/s is 1 to 15"),
    ],
)
def test_refuses_what_is_no_wheel_in_the_wind(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_refuses_a_shift_of_a_whole_gap():
    with pytest.raises(ValueError, match="the shift"):
        wind.marks(0.5, 1.0)
