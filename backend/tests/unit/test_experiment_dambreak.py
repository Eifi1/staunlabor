"""The wall that is suddenly gone: the engine against the numbers its page states, the shallow-water equations and the sources' formulas.

Every figure in the page's sentences is asserted here: the front's speed with and without friction, the arrival at the pole, the depth where the
wall stood, the stone from the wall's crest, the measured tanks and Johnstown; that no water is lost; the refusals; the check cases.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.dam_break import (
    DEPTH_M,
    DRAG,
    FIELD_M,
    PLACE_M,
    G,
    Setup,
    arrival_s,
    depth_at,
    end_s,
    figures,
    front_speed,
    moment,
    speed_at,
    tip_speed,
)

pytestmark = pytest.mark.unit

LAKE = Setup()
SMOOTH = Setup(drag=0.0)
SETUPS = [Setup(h, d, x) for h in (*DEPTH_M, 20.0) for d in (*DRAG, 0.002, 0.005) for x in (*PLACE_M, 150.0)]
#: Lobovský et al., arXiv:1308.0115, table 1: the fronts' average speeds in tanks, in units of √(g·H), over a dry bed 55 to 600 mm deep.
TANKS = (1.56, 1.34, 1.48, 1.69, 1.54, 1.70, 1.74, 1.21, 1.14, 1.30)
#: Dressler 1952 on Schoklitsch's experiments: "as low as 40 percent of the theoretical result".
SCHOKLITSCH = 0.40
#: Wikipedia, "Johnstown Flood": 60 ft deep near the dam, 14 miles by river, fifty-seven minutes; "Dam failure": 2208 dead.
JOHNSTOWN_DEPTH_M = 60 * 0.3048
JOHNSTOWN_WAY_M = 14 * 1609.344
JOHNSTOWN_S = 57 * 60
JOHNSTOWN_DEAD = 2208


def water_m2(s: Setup, t: float, first: float, last: float, parts: int = 3_000) -> float:
    """The water between two places, for each metre of width, by the midpoint rule."""
    step = (last - first) / parts
    return step * sum(depth_at(s, first + (k + 0.5) * step, t) for k in range(parts))


def test_the_page_starts_with_twenty_metres_of_water_and_a_pole_at_150():
    assert Setup(20.0, 0.005, 150.0) == LAKE


def test_without_friction_the_front_runs_at_28_m_s_twice_as_fast_as_the_dip():
    f = figures(SMOOTH)
    assert (round(f.ideal_front_m_s), round(f.ideal_front_m_s * 3.6)) == (28, 101)
    assert round(f.wave_m_s) == 14
    assert f.ideal_front_m_s == pytest.approx(2 * f.wave_m_s)
    assert round(f.ideal_arrival_s, 1) == 5.4


def test_four_times_the_depth_doubles_the_speed():
    assert figures(Setup(40.0)).wave_m_s == pytest.approx(2 * figures(Setup(10.0)).wave_m_s)


def test_a_stone_from_the_crest_is_slower_than_the_front():
    stone = math.sqrt(2 * G * LAKE.depth_m)
    assert round(stone) == 20
    assert stone < figures(LAKE).ideal_front_m_s


def test_with_friction_the_water_is_at_the_pole_after_eight_seconds():
    f = figures(LAKE)
    assert round(f.arrival_s, 1) == 8.2
    at = moment(LAKE, f.arrival_s)
    assert at.front_m == pytest.approx(LAKE.place_m)
    assert round(at.front_m_s) == 16
    # The average on the way, in units of c, among the tanks' averages.
    mean = LAKE.place_m / f.arrival_s
    assert round(mean) == 18
    assert round(mean / f.wave_m_s, 1) == 1.3
    assert (min(TANKS), max(TANKS)) == (1.14, 1.74)
    assert min(TANKS) < mean / f.wave_m_s < max(TANKS) < 2


def test_experiments_saw_the_front_as_slow_as_two_fifths_of_ritters():
    assert SCHOKLITSCH == 2 / 5


@pytest.mark.parametrize("s", SETUPS)
def test_where_the_wall_stood_the_depth_stays_four_ninths_from_the_first_moment(s: Setup):
    f = figures(s)
    for share in (1e-6, 0.1, 0.5, 1.0):
        t = share * f.end_s
        assert depth_at(s, 0.0, t) == pytest.approx(4 / 9 * s.depth_m)
        assert depth_at(s, 0.0, t) == pytest.approx(f.wall_depth_m)
        assert speed_at(s, 0.0, t) == pytest.approx(f.wall_m_s)
    # As fast there as a small wave on that water.
    assert f.wall_m_s == pytest.approx(math.sqrt(G * f.wall_depth_m))
    assert f.flow_m2_s == pytest.approx(f.wall_m_s * f.wall_depth_m)


def test_the_wall_of_the_start_leaves_8_9_metres_running_at_9_3_and_83_tonnes_a_second():
    f = figures(LAKE)
    assert (round(f.wall_depth_m, 1), round(f.wall_m_s, 1), round(f.flow_m2_s)) == (8.9, 9.3, 83)


@pytest.mark.parametrize("s", SETUPS)
def test_no_water_is_lost(s: Setup):
    t = 0.7 * end_s(s)
    out = figures(s).flow_m2_s * t
    assert water_m2(s, t, 0.0, moment(s, t).front_m) == pytest.approx(out, rel=1e-4)
    assert s.depth_m * -moment(s, t).dip_m - water_m2(s, t, moment(s, t).dip_m, 0.0) == pytest.approx(out, rel=1e-4)


def test_ritters_water_obeys_the_shallow_water_equations():
    t, d = 6.0, 1e-4
    for x in (-60.0, 0.0, 40.0, 120.0):

        def slope(f, x=x):
            return (f(SMOOTH, x + d, t) - f(SMOOTH, x - d, t)) / (2 * d)

        def rate(f, x=x):
            return (f(SMOOTH, x, t + d) - f(SMOOTH, x, t - d)) / (2 * d)

        h, u = depth_at(SMOOTH, x, t), speed_at(SMOOTH, x, t)
        assert rate(depth_at) + u * slope(depth_at) + h * slope(speed_at) == pytest.approx(0, abs=1e-6)
        assert rate(speed_at) + u * slope(speed_at) + G * slope(depth_at) == pytest.approx(0, abs=1e-6)
        # What a wave out of the still lake carries along.
        assert u + 2 * math.sqrt(G * h) == pytest.approx(2 * figures(SMOOTH).wave_m_s)


@pytest.mark.parametrize("s", [s for s in SETUPS if s.drag > 0])
def test_the_blunt_tip_joins_ritters_curve_and_balances_the_grounds_drag(s: Setup):
    t = 0.8 * end_s(s)
    at, v = moment(s, t), tip_speed(s, t)
    # It never grows back to the wall within the run.
    assert 0 < at.join_m < at.front_m < at.ideal_front_m
    beyond = depth_at(s, at.join_m + 1e-6, t)
    assert beyond == pytest.approx(depth_at(s, at.join_m, t), rel=1e-5)
    # ∂h/∂x = −c_D·u²/(g·h).
    x, d = (at.join_m + at.front_m) / 2, 1e-4
    slope = (depth_at(s, x + d, t) - depth_at(s, x - d, t)) / (2 * d)
    u = speed_at(s, x, t)
    assert u == pytest.approx(v * figures(s).wave_m_s)
    assert slope == pytest.approx(-s.drag * u * u / (G * depth_at(s, x, t)), rel=1e-6)


@pytest.mark.parametrize("s", SETUPS)
def test_the_fronts_speed_is_its_places_rate_of_change(s: Setup):
    t, d = 0.5 * end_s(s), 1e-5
    rate = (moment(s, t + d).front_m - moment(s, t - d).front_m) / (2 * d)
    assert moment(s, t).front_m_s == pytest.approx(rate, rel=1e-6)
    assert front_speed(2.0) == 2


@pytest.mark.parametrize("s", SETUPS)
def test_every_pole_is_reached_within_the_run_and_later_with_friction(s: Setup):
    assert arrival_s(s) <= end_s(s)
    assert moment(s, arrival_s(s)).front_m == pytest.approx(s.place_m)
    assert arrival_s(s) >= figures(s).ideal_arrival_s
    assert moment(s, end_s(s)).ideal_front_m == pytest.approx(FIELD_M)
    assert moment(s, end_s(s)).dip_m == pytest.approx(-FIELD_M / 2)


def test_johnstown_was_reached_at_a_quarter_of_ritters_speed():
    ritter = 2 * math.sqrt(G * JOHNSTOWN_DEPTH_M)
    mean = JOHNSTOWN_WAY_M / JOHNSTOWN_S
    assert (round(JOHNSTOWN_DEPTH_M), round(JOHNSTOWN_WAY_M / 1000, 1)) == (18, 22.5)
    assert (round(ritter * 3.6), round(mean * 3.6)) == (96, 24)
    assert round(ritter / mean) == 4
    assert JOHNSTOWN_DEAD > 2000


def test_before_the_break_the_lake_stands_and_the_ground_is_dry():
    at = moment(LAKE, 0.0)
    assert (at.front_m, at.dip_m, at.place_depth_m, at.place_m_s) == (0, 0, 0, 0)
    assert depth_at(LAKE, -5.0, 0.0) == LAKE.depth_m
    assert depth_at(LAKE, 5.0, 0.0) == speed_at(LAKE, 5.0, 0.0) == speed_at(LAKE, -5.0, 0.0) == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"depth_m": 9.0}, "depth_m must be 10 to 50"),
        ({"depth_m": math.nan}, "depth_m must be"),
        ({"drag": 0.02}, "drag must be 0 to 0.01"),
        ({"drag": -0.001}, "drag must be"),
        ({"place_m": 201.0}, "place_m must be 20 to 200"),
    ],
)
def test_refuses_a_lake_outside_its_bounds(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)


@pytest.mark.parametrize("t", [-1.0, 15.0, math.inf, math.nan])
def test_refuses_a_time_outside_the_run(t: float):
    with pytest.raises(ValueError, match="t must be a time"):
        moment(LAKE, t)


def test_every_check_case_holds():
    found = results("dambreak")
    assert [r.key for r in found] == ["front", "dip", "wall", "flow", "pole", "friction"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert not any(r.derived for r in found)
    assert [round(r.expected, 1) for r in found] == [28.0, -70.0, 8.9, 83.0, 0.7, 208.3]
    assert round(found[5].setting["t_s"], 1) == 11.9
