"""The engine of the pendulum that always takes the same time against the physics its page states.

Every figure in the page's sentences is asserted here: at 1 m of string 2.106 s for a swing of 50 degrees and 2.010 s for
one of 10, opposed after 22 s; the clock at 50 degrees 68 minutes a day slow, 13 minutes a day faster with a tenth less
swing, 2.8 s at 3 degrees; Huygens' 34 to 29 against 1.180; 64 cm of free string at 50 degrees; the top 1.4 mm of the cheek
and 0.05 mm off the vertical at 3 degrees; a tenth of the error left with cheeks a tenth too small, 7 minutes a day. The
free string against the exact pendulum, the cheeks against the string's length, the path and the energy, the refusals, and
the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cycloidal_pendulum as engine
from staunlabor.domain.experiments import cycloidpendulum_figures, pendulum
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
HUYGENS = replace(PAGE, cheeks=1.0)
CLOCK = replace(PAGE, wide_deg=4.0, narrow_deg=3.0)
SIZES = (0.0, 0.4, 0.9, 1.0, 1.3)


def test_the_page_starts_with_free_strings_of_a_metre():
    assert (PAGE.length_m, PAGE.cheeks, PAGE.wide_deg, PAGE.narrow_deg) == (1.0, 0.0, 50.0, 10.0)


def test_on_free_strings_the_wide_pendulum_takes_longer_and_the_two_are_opposed_after_22_seconds():
    f = cycloidpendulum_figures(PAGE, 60.0)
    assert (f"{f.wide.period_s:.3f}", f"{f.narrow.period_s:.3f}") == ("2.106", "2.010")
    assert f"{f.opposed_s:.0f}" == "22"
    assert f"{f.behind:.2f}" == "1.36"


def test_on_a_free_string_the_period_is_the_exact_pendulums():
    for deg in (1.0, 10.0, 50.0, 70.0):
        assert engine.period_s(PAGE, deg) == pytest.approx(pendulum.period_s(1.0, deg), rel=1e-14)
    # The page's series, 1 + θ₀²/16, good to 0.03 % at 30 degrees.
    small = 2 * math.pi * math.sqrt(1 / G)
    assert engine.period_s(PAGE, 30.0) == pytest.approx(small * (1 + math.radians(30) ** 2 / 16), rel=4e-4)


def test_huygens_ratio_of_34_to_29_is_close_to_the_exact_one():
    assert f"{34 / 29:.3f}" == "1.172"
    assert f"{pendulum.period_factor(90.0):.3f}" == "1.180"


def test_a_clock_loses_68_minutes_a_day_at_50_degrees_and_gains_13_when_its_swing_sags_by_a_tenth():
    wide = cycloidpendulum_figures(PAGE, 0.0).wide
    assert (f"{wide.rate_s_day / 60:.0f}", f"{wide.sag_s_day / 60:.0f}") == ("-68", "13")
    assert f"{cycloidpendulum_figures(CLOCK, 0.0).narrow.sag_s_day:.1f}" == "2.8"
    # A clock's rate does not depend on its pendulum's length.
    long = cycloidpendulum_figures(replace(PAGE, length_m=2.0), 0.0).wide
    assert long.rate_s_day == pytest.approx(wide.rate_s_day)


def test_between_huygens_cheeks_every_swing_takes_the_same_time():
    small = 2 * math.pi * math.sqrt(1 / G)
    for wide, narrow in ((50.0, 10.0), (70.0, 1.0), (4.0, 3.0)):
        f = cycloidpendulum_figures(replace(HUYGENS, wide_deg=wide, narrow_deg=narrow), 600.0)
        assert (f.wide.period_s, f.narrow.period_s) == pytest.approx((small, small), rel=1e-14)
        assert (f.behind, f.opposed_s, f.wide.rate_s_day, f.wide.sag_s_day) == (0.0, None, 0.0, 0.0)


def test_equal_swings_stay_in_step_without_cheeks_too():
    f = cycloidpendulum_figures(replace(PAGE, wide_deg=20.0, narrow_deg=20.0), 600.0)
    assert (f.behind, f.opposed_s) == (0.0, None)


def test_cheeks_a_tenth_too_small_leave_a_tenth_of_the_error_and_too_big_ones_turn_it_round():
    free = cycloidpendulum_figures(PAGE, 60.0).wide.rate_s_day
    tenth = cycloidpendulum_figures(replace(PAGE, cheeks=0.9), 60.0).wide.rate_s_day
    assert f"{tenth / free:.2f}" == "0.10"
    assert f"{tenth / 60:.0f}" == "-7"
    big = cycloidpendulum_figures(replace(PAGE, cheeks=1.1), 60.0)
    assert big.wide.rate_s_day > 0
    assert f"{big.behind:.2f}" == "-0.14"


def test_the_string_keeps_its_length_along_the_cheek_and_leaves_it_as_a_tangent():
    for size in SIZES:
        setup = replace(PAGE, cheeks=size)
        for deg in (-70.0, -20.0, 0.0, 3.0, 50.0, 70.0):
            at = engine.place(setup, deg)
            free = math.hypot(at.bob_x - at.touch_x, at.bob_y - at.touch_y)
            on = [engine.place(setup, deg * i / 4000) for i in range(4001)]
            lying = sum(math.hypot(b.touch_x - a.touch_x, b.touch_y - a.touch_y) for a, b in pairwise(on))
            assert free + lying == pytest.approx(1.0, abs=1e-7)
            assert math.degrees(math.atan2(at.bob_x - at.touch_x, at.bob_y - at.touch_y)) == pytest.approx(deg)


def test_with_huygens_cheeks_64_cm_are_free_at_50_degrees_and_the_bob_runs_on_the_same_cycloid():
    assert f"{100 * cycloidpendulum_figures(HUYGENS, 0.0).wide.free_m:.0f}" == "64"
    for deg in (5.0, 40.0, 70.0):
        at, twice = engine.place(HUYGENS, deg), math.radians(2 * deg)
        assert at.bob_x == pytest.approx(0.25 * (twice + math.sin(twice)))
        assert at.bob_y == pytest.approx(0.25 * (3 + math.cos(twice)))


def test_at_3_degrees_the_cheek_is_used_for_1_4_mm_and_leaves_the_vertical_by_0_05():
    at = engine.place(HUYGENS, 3.0)
    assert (f"{1000 * at.touch_y:.1f}", f"{1000 * at.touch_x:.2f}") == ("1.4", "0.05")
    assert cycloidpendulum_figures(replace(HUYGENS, wide_deg=4.0, narrow_deg=3.0), 0.0).narrow.touch_x_m == at.touch_x


def test_the_way_along_the_path_is_the_pages_formula():
    for size in SIZES:
        setup, theta = replace(PAGE, cheeks=size), math.radians(60)
        bobs = [engine.place(setup, 60 * i / 4000) for i in range(4001)]
        way = sum(math.hypot(b.bob_x - a.bob_x, b.bob_y - a.bob_y) for a, b in pairwise(bobs))
        assert way == pytest.approx((1 - size) * theta + size * math.sin(theta), abs=1e-7)


def test_the_pendulum_comes_back_after_its_period_and_passes_the_middle_after_a_quarter():
    for size in SIZES:
        setup = replace(PAGE, cheeks=size)
        for deg in (10.0, 70.0):
            t = engine.period_s(setup, deg)
            assert engine.angle_deg(setup, deg, 7 * t) == pytest.approx(deg)
            assert engine.angle_deg(setup, deg, t / 4) == pytest.approx(0.0, abs=2e-6)
            assert engine.angle_deg(setup, deg, t / 2) == pytest.approx(-deg)
            assert engine.angle_deg(setup, deg, 0.6 * t) == pytest.approx(-engine.angle_deg(setup, deg, 0.1 * t))


def test_the_free_pendulum_moves_as_the_exact_one():
    for t in (0.1, 0.4, 1.3, 61.0):
        assert engine.angle_deg(PAGE, 50.0, t) == pytest.approx(pendulum.angle_deg(1.0, 50.0, t), abs=1e-7)


def test_the_energy_is_kept_on_the_way_down():
    for size in SIZES:
        setup, h = replace(PAGE, cheeks=size), 1e-5
        for t in (0.1, 0.3):
            a, at, b = (engine.place(setup, engine.angle_deg(setup, 60.0, t + d)) for d in (-h, 0.0, h))
            speed = math.hypot(b.bob_x - a.bob_x, b.bob_y - a.bob_y) / (2 * h)
            fallen = at.bob_y - engine.place(setup, 60.0).bob_y
            assert speed**2 / 2 == pytest.approx(G * fallen, rel=1e-6)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"length_m": 0.0}, "0.25 to 2 m"),
        ({"cheeks": 1.4}, "0 to 1.3 times"),
        ({"wide_deg": 90.0}, "4 to 70 degrees"),
        ({"narrow_deg": math.nan}, "1 to 20 degrees"),
        ({"wide_deg": 5.0, "narrow_deg": 6.0}, "not wider"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_time_before_the_start_and_a_swing_of_naught_are_refused():
    with pytest.raises(ValueError, match="naught or more"):
        cycloidpendulum_figures(PAGE, -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        engine.angle_deg(PAGE, 10.0, math.inf)
    with pytest.raises(ValueError, match="more than naught"):
        engine.period_s(PAGE, 0.0)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("cycloidpendulum")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"free": "2.0102", "same_time": "2.0064", "too_small": "2.0162"}
    assert {key: f"{checked[key].expected:.4f}" for key in said} == said
    assert f"{checked['path'].expected:.3f}" == "0.740"
    assert f"{checked['moment'].expected:.2f}" == "37.87"
    assert f"{checked['four_to_three'].measured:.1f}" == "11.5"
    assert f"{2 * math.pi * math.sqrt(1 / G):.4f}" == "2.0064"
    assert f"{2 * math.pi / 3:.4f} {math.sin(2 * math.pi / 3):.4f}" == "2.0944 0.8660"
    assert f"{math.sqrt(G):.4f} {math.sin(math.pi / 3) * math.cos(3.1316 * 0.25):.4f}" == "3.1316 0.6139"
