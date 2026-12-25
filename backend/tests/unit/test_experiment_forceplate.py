"""The jump on a scale against the physics its page states.

Every figure of the page's sentences is asserted here: the start's readings of 18, 196 and 213 kg, 2.71 m/s, 37.3 cm,
0.55 s; half the dip and less force; that letting go faster does not change the height; the clock that overrates a jump
landed lower; the softer landing; the last 0.02 s; Linthorne's own numbers; the curve integrated by the trapezoid rule as
he does it; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import forceplate_figures, jump_force

pytestmark = pytest.mark.unit

PAGE = jump_force.Setup()
CORNERS = [
    jump_force.Setup(*values)
    for values in itertools.product(
        (30.0,), jump_force.LEAST, jump_force.MOST, jump_force.DEPTH_CM, jump_force.LOWER_CM, jump_force.GIVE_CM
    )
]


def _parts(s: jump_force.Setup) -> list[float]:
    t = jump_force.times(s)
    return [t.dip_s, t.brake_s, t.push_s, t.flight_s, t.landing_s, t.rise_s]


def test_the_scale_shows_18_then_196_then_naught_then_213_kg():
    f = forceplate_figures(PAGE)
    assert f.least_kg == 17.5
    assert f.most_kg == pytest.approx(196.0) and PAGE.most == 2.8
    assert f"{f.landing_kg:.0f}" == "213"
    in_the_air = jump_force.moment(PAGE, f.contact_s + f.flight_s / 2)
    assert in_the_air.part == "flight" and in_the_air.share == 0.0
    assert in_the_air.height_m == pytest.approx(f.height_m + jump_force.TIPTOE_M)


def test_the_jump_is_37_cm_high_and_0_55_s_long():
    f = forceplate_figures(PAGE)
    assert f"{f.takeoff_m_s:.2f}" == "2.71" and f"{f.push_ns:.0f}" == "189"
    assert f"{100 * f.height_m:.1f}" == "37.3" and f"{f.flight_s:.2f}" == "0.55"
    assert f"{f.contact_s:.2f}" == "0.66" and f"{f.total_s:.1f}" == "2.5"
    assert f.flight_ns == pytest.approx(-f.push_ns - f.landing_ns) and f"{f.flight_ns:.1f}" == "-378.8"
    assert f"{f.push_ns:.1f}" == f"{f.landing_ns:.1f}" == "189.4"


def test_the_body_is_slowed_only_once_the_reading_is_above_the_weight():
    t = jump_force.times(PAGE)
    down = [jump_force.moment(PAGE, t.dip_s + t.brake_s * k / 1000) for k in range(1000)]
    assert {m.part for m in down} == {"brake"}
    fastest = min(range(1000), key=lambda k: down[k].speed_m_s)
    assert 0 < fastest < 999 and down[fastest].share == pytest.approx(1.0, abs=0.01)
    assert all(m.share < 1 for m in down[: fastest - 1]) and all(m.share > 1 for m in down[fastest + 2 :])


def test_half_the_dip_gives_23_cm_and_less_force_22():
    assert f"{100 * forceplate_figures(replace(PAGE, depth_cm=13.0)).height_m:.0f}" == "23"
    assert f"{100 * forceplate_figures(replace(PAGE, most=2.2)).height_m:.0f}" == "22"


def test_letting_go_more_makes_the_jump_shorter_in_time_not_higher():
    gentle, quick = (forceplate_figures(replace(PAGE, least=share)) for share in (0.9, 0.1))
    assert gentle.height_m == quick.height_m == forceplate_figures(PAGE).height_m
    assert f"{gentle.contact_s:.1f}" == "1.5" and f"{quick.contact_s:.1f}" == "0.6"


def test_just_before_the_take_off_the_scale_shows_less_than_the_weight_again():
    f = forceplate_figures(PAGE)
    assert f"{f.last_s:.2f}" == "0.02"
    turns = f.contact_s - f.last_s
    assert jump_force.moment(PAGE, turns).share == pytest.approx(1.0)
    fastest = max(jump_force.moment(PAGE, f.contact_s * k / 5000).speed_m_s for k in range(5000))
    assert jump_force.moment(PAGE, turns).speed_m_s == pytest.approx(fastest, abs=1e-5)
    assert fastest > f.takeoff_m_s


def test_a_clock_overrates_a_jump_that_lands_4_cm_lower_by_2_cm():
    f = forceplate_figures(replace(PAGE, lower_cm=4.0))
    assert f"{100 * f.height_m:.1f}" == "37.3" and f"{100 * f.clock_m:.1f}" == "39.3"
    one = forceplate_figures(replace(PAGE, lower_cm=1.0))
    assert f"{100 * (one.clock_m - one.height_m):.1f}" == "0.5"
    assert forceplate_figures(PAGE).clock_m == pytest.approx(forceplate_figures(PAGE).height_m)


def test_knees_that_give_three_times_as_far_take_the_landing_from_279_to_183_kg():
    stiff, soft = (forceplate_figures(replace(PAGE, give_cm=cm)).landing_kg for cm in (15.0, 45.0))
    assert f"{stiff:.0f}" == "279" and f"{soft:.0f}" == "183"


def test_linthorne_s_two_jumps_reckoned_from_their_flight_times():
    dipped, squat = (jump_force.G * t * t / 8 for t in (0.553, 0.524))
    assert f"{100 * dipped:.1f}" == "37.5" and f"{100 * squat:.1f}" == "33.7"
    assert f"{37.5 - 33.7:.1f}" == "3.8"
    # His jumper's mass from impulse and speed; his jump from the figure's 26 cm and 0.45 s.
    assert f"{188 / 2.71:.0f}" == "69"
    assert PAGE.depth_cm == 26.0
    t = jump_force.times(PAGE)
    assert f"{t.dip_s + t.brake_s:.2f}" == "0.45" and f"{t.push_s:.2f}" == "0.21"


@pytest.mark.parametrize("s", [PAGE, *CORNERS], ids=str)
def test_the_curve_integrated_twice_is_the_motion(s: jump_force.Setup):
    """The trapezoid rule on the readings alone, as Linthorne does it: speed, height, the least and greatest reading."""
    parts, f = _parts(s), forceplate_figures(s)
    speed = height = start = area = 0.0
    lowest, before, after = 0.0, [], []
    for k, lasts in enumerate(parts):
        h = lasts / 2000
        # The middles of the slices: a part's ends belong to its neighbours.
        for i in range(2000):
            m = jump_force.moment(s, start + (i + 0.5) * h)
            slower = speed
            speed += jump_force.G * (m.share - 1) * h
            height += (slower + speed) / 2 * h
            area += m.share * h
            lowest = min(lowest, height)
            (before if k < 3 else after).append(m.share)
            assert m.share >= 0 and m.feet_m >= 0
        start += lasts
        if k == 1:
            assert speed == pytest.approx(0, abs=1e-5) and height == pytest.approx(-s.depth_cm / 100, abs=1e-5)
        if k == 2:
            assert speed == pytest.approx(f.takeoff_m_s, abs=1e-5)
            assert height == pytest.approx(jump_force.TIPTOE_M, abs=1e-5)
        if k == 3:
            assert -speed * s.mass_kg == pytest.approx(f.landing_ns, abs=1e-2)
            assert height == pytest.approx(jump_force.TIPTOE_M - s.lower_cm / 100, abs=1e-4)
        if k == 4:
            assert speed == pytest.approx(0, abs=1e-4) and height == pytest.approx(-s.give_cm / 100, abs=1e-4)
    assert speed == pytest.approx(0, abs=1e-4) and height == pytest.approx(0, abs=1e-3)
    assert min(before) * s.mass_kg >= 0 and max(before) * s.mass_kg == pytest.approx(f.most_kg, rel=1e-3)
    assert max(after) * s.mass_kg == pytest.approx(f.landing_kg, rel=1e-4)
    assert lowest >= -max(s.depth_cm, s.give_cm) / 100 - 1e-4
    # Over the whole jump the scale shows the weight on average.
    assert s.mass_kg * area / start == pytest.approx(s.mass_kg, rel=1e-6)
    assert f.mean_kg == pytest.approx(s.mass_kg, rel=1e-12)


def test_the_motion_goes_on_without_a_jerk_from_part_to_part():
    for s in (PAGE, *CORNERS):
        for at in itertools.accumulate(_parts(s)):
            before, after = jump_force.moment(s, at - 1e-9), jump_force.moment(s, at + 1e-9)
            assert before.part != after.part
            assert before.speed_m_s == pytest.approx(after.speed_m_s, abs=1e-6)
            assert before.height_m == pytest.approx(after.height_m, abs=1e-6)


def test_after_the_end_the_body_stands():
    m = jump_force.moment(PAGE, forceplate_figures(PAGE).total_s + 1)
    assert (m.part, m.share, m.speed_m_s, m.height_m, m.feet_m) == ("stand", 1.0, 0.0, 0.0, 0.0)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mass_kg": 29.0}, "30 to 120"),
        ({"least": 1.0}, "0.1 to 0.9"),
        ({"most": 2.0}, "2.2 to 3.2"),
        ({"depth_cm": math.nan}, "10 to 45"),
        ({"lower_cm": -1.0}, "0 to 4"),
        ({"give_cm": 5.0}, "15 to 45"),
    ],
)
def test_it_refuses_what_no_jumper_does(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("at", [-0.1, math.inf])
def test_it_refuses_a_moment_before_the_start(at: float):
    with pytest.raises(ValueError, match="naught or more"):
        jump_force.moment(PAGE, at)


def test_the_checks_hold():
    held = {r.key: r for r in results("forceplate")}
    assert list(held) == ["impulse", "airborne", "down", "clock", "work", "mean"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['impulse'].measured:.0f}" == "189" and f"{held['airborne'].measured:.3f}" == "0.552"
    assert f"{held['down'].measured:.2f}" == "0.45" and f"{held['clock'].measured:.1f}" == "2.0"
    assert f"{held['work'].measured:.1f}" == "24.6"
