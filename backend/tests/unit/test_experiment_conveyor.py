"""The suitcase on the belt against the physics its page states.

Every figure in the page's sentences is asserted here: the suitcase of 20 kg at 2 m/s with 40 J of motion, 40 J of heat and 80 J
of the motor's work, whatever the friction; 0.68 s and 0.68 m of sliding, 1.36 m of belt, 59 N; three times as rough, a third of
the time; two belts lose a third, five a sixth; 10 kg of sand a second for 40 W; the half for any course of the force; the moments
against a time loop; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import conveyor_figures, conveyor_moment
from staunlabor.domain.experiments import friction_belt as e

pytestmark = pytest.mark.unit

PAGE = e.Drop()


def test_the_page_s_suitcase_takes_80_j_of_which_40_become_heat():
    f = conveyor_figures(PAGE)
    assert (PAGE.mass_kg, PAGE.speed_m_s, PAGE.friction, PAGE.belts) == (20.0, 2.0, 0.3, 1)
    assert f"{f.motion_j:.1f} {f.heat_j:.1f} {f.motor_j:.1f}" == "40.0 40.0 80.0"
    assert f"{f.slide_s:.2f} {f.case_m:.2f} {f.rub_m:.2f} {f.belt_m:.2f}" == "0.68 0.68 0.68 1.36"
    assert f"{f.force_n:.0f}" == "59"
    assert f.lost == pytest.approx(0.5, rel=1e-12)


def test_on_one_belt_the_half_is_lost_whatever_friction_mass_and_speed():
    for friction, mass, speed in itertools.product((0.1, 0.3, 0.7), (1.0, 20.0, 300.0), (1.0, 3.0)):
        f = conveyor_figures(e.Drop(mass, speed, friction))
        assert f.lost == pytest.approx(0.5, rel=1e-12)
        assert f.belt_m == pytest.approx(2 * f.case_m, rel=1e-12)
        assert f.motor_j == pytest.approx(mass * speed**2, rel=1e-12)


def test_three_times_as_rough_takes_a_third_of_the_time_and_way_for_the_same_heat():
    smooth, rough = conveyor_figures(replace(PAGE, friction=0.1)), conveyor_figures(PAGE)
    assert smooth.slide_s == pytest.approx(3 * rough.slide_s) and smooth.rub_m == pytest.approx(3 * rough.rub_m)
    assert smooth.heat_j == pytest.approx(rough.heat_j)
    assert f"{smooth.slide_s:.2f} {smooth.rub_m:.2f}" == "2.04 2.04"


def test_the_half_holds_for_any_course_of_the_force():
    """The motor's work is ``v·∫F dt = v·m·v``: here with a force that jumps, falls and swells."""
    m, v, dt = 20.0, 2.0, 1e-5
    u = t = motor = heat = 0.0
    while u < v:
        force = 200.0 if t < 0.02 else 30.0 + 25.0 * math.sin(20 * t)
        push = min(force, m * (v - u) / dt)
        motor += push * v * dt
        heat += push * (v - u - push * dt / (2 * m)) * dt
        u += push * dt / m
        t += dt
    assert motor == pytest.approx(80.0, rel=1e-9)
    assert heat == pytest.approx(40.0, rel=1e-9)


def test_belts_in_steps_lose_less_in_the_same_time_and_way_as_the_suitcase_slides_less_far():
    one = conveyor_figures(PAGE)
    shares = []
    for n in range(1, 6):
        f = conveyor_figures(replace(PAGE, belts=n))
        assert f.heat_j == pytest.approx(one.heat_j / n)
        assert f.motor_j == pytest.approx(f.motion_j + f.heat_j)
        assert f.lost == pytest.approx(1 / (n + 1))
        assert (f.slide_s, f.case_m, f.motion_j) == (one.slide_s, one.case_m, one.motion_j)
        assert f.rub_m == pytest.approx(one.rub_m / n)
        shares.append(f"{100 * f.lost:.1f}")
    assert shares == ["50.0", "33.3", "25.0", "20.0", "16.7"]
    five = conveyor_figures(replace(PAGE, belts=5))
    assert f"{five.heat_j:.0f} {five.motor_j:.0f}" == "8 48"
    two = conveyor_figures(replace(PAGE, belts=2))
    assert f"{two.heat_j:.0f} {two.motor_j:.0f}" == "20 60"


def test_ten_kilograms_of_sand_a_second_at_2_m_s_take_40_w():
    """Each second 10 kg are brought to 2 m/s, as one drop of 10 kg."""
    f = conveyor_figures(replace(PAGE, mass_kg=10.0))
    assert f"{f.motor_j:.0f} {f.heat_j:.0f}" == "40 20"


@pytest.mark.parametrize(
    "drop",
    [PAGE, e.Drop(300.0, 3.0, 0.1, 5), e.Drop(1.0, 1.0, 0.7, 5), e.Drop(20.0, 2.0, 0.3, 3)],
    ids=["page", "smooth", "slow", "three"],
)
def test_the_moments_are_those_of_a_time_loop(drop: e.Drop):
    f = conveyor_figures(drop)
    steps = 40_000
    dt = f.end_s / steps
    x = u = belt_way = 0.0
    k = 1
    for i in range(1, steps + 1):
        runs = k * f.step_m_s
        push = min(drop.friction * e.G0, (runs - u) / dt)
        x += (u + push * dt / 2) * dt
        if push > 0:
            belt_way += runs * dt * min(1.0, push / (drop.friction * e.G0))
        u += push * dt
        if k < drop.belts and x >= f.ends_m[k - 1]:
            k += 1
        if i % 5000 == 0:
            now = conveyor_moment(drop, i * dt)
            assert now.x_m == pytest.approx(x, abs=2e-3)
            assert now.speed_m_s == pytest.approx(u, abs=5e-3)
            assert now.motor_j == pytest.approx(now.motion_j + now.heat_j, rel=1e-9)
    assert belt_way == pytest.approx(f.belt_m, rel=1e-3)


def test_the_drop_the_ride_and_the_end():
    first = conveyor_moment(PAGE, 0.0)
    assert (first.belt, first.x_m, first.speed_m_s, first.motor_j, first.slides) == (1, 0.0, 0.0, 0.0, True)
    for n in range(1, 6):
        drop = replace(PAGE, belts=n)
        f = conveyor_figures(drop)
        last = conveyor_moment(drop, f.end_s + 10)
        assert last.belt == n and not last.slides
        assert last.x_m == pytest.approx(f.ends_m[-1]) and last.speed_m_s == pytest.approx(2.0)
        assert last.slid_s == pytest.approx(f.slide_s)
        assert last.heat_j == pytest.approx(f.heat_j) and last.motor_j == pytest.approx(f.motor_j)
        assert conveyor_moment(drop, f.there_s).heat_j == pytest.approx(f.heat_j)
        assert conveyor_moment(drop, f.there_s - 0.01).slides and not conveyor_moment(drop, f.there_s + 0.01).slides
        assert last.rubbed_m * n == pytest.approx(f.rub_m)
        # Every belt has room for the slide and at least 0.8 m of ride after it, and the track is 3 m at the least.
        assert len(f.ends_m) == n and f.ends_m[-1] >= 3.0 - 1e-12
        assert all(b - a > 0.8 for a, b in itertools.pairwise((0.0, *f.ends_m)))


def test_the_engine_refuses_what_no_exhibit_can_be():
    for change, words in (
        ({"mass_kg": 0.5}, "1 to 300 kg"),
        ({"speed_m_s": math.nan}, "1 to 3 m/s"),
        ({"friction": 0.0}, r"0\.1 to 0\.7"),
        ({"belts": 6}, "1 to 5 whole belts"),
        ({"belts": 1.5}, "1 to 5 whole belts"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]
    for at in (-0.1, math.nan):
        with pytest.raises(ValueError, match="counts from the drop"):
            conveyor_moment(PAGE, at)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("conveyor")}
    assert list(found) == ["crate", "heat", "time", "rub", "twice", "steps"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, False, True]
    assert [f"{r.expected:.3f}" for r in found.values()] == ["432.000", "40.000", "0.437", "0.680", "4.079", "10.000"]


def test_the_sources_say_what_the_page_takes_from_them():
    """The friction of wood and rubber, the crate's two answers, and the luggage belts' speeds with steps that grow."""
    quotes = " ".join(source.quote for r in results("conveyor") for source in r.sources)
    for words in (
        "Rubber on dry concrete 1.0 0.7",
        "Wood on wood 0.5 0.3",
        "216 J",
        "432 J",
        "0.5 m/s",
        "7.6 m/s",
        "six",
    ):
        assert words in quotes
    # US patent 5,056,647: the belt at the terminal, the accelerating belts it gives a speed for, the fast belt; feet a minute.
    speeds = [100, 217, 319, 470, 691, 1017, 1500]
    assert f"{speeds[0] * 0.3048 / 60:.1f} {speeds[-1] * 0.3048 / 60:.1f}" == "0.5 7.6"
    steps = [after - before for before, after in itertools.pairwise(speeds[1:])]
    assert steps == sorted(steps) and steps[0] < steps[-1]
