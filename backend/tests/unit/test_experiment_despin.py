"""The engine of the two weights that stop a satellite, against what its page states.

Every figure in the page's sentences is asserted here: 4 m of cord for the page's satellite, from 30, 60 or 120 rpm;
4.5 m from the axis and 20.25 kg·m² there and at the start; 1.27 s until the cords are off with 7.0 rpm left, 1.51 s
until the satellite stands still and the weights leave at 28.3 m/s; 15.0 rpm left with 3 m, 12.0 backwards with 5 m,
1.3 backwards with 10 cm too much; S-30's 100.8 for Fedor's 100 rpm; Dawn's 4.13 s for JPL's 4. The closed forms are
held to the two conservation laws and to Fedor's own equation for the cord, and the refusals are refused.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import despin as page_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import yoyo_despin as e

pytestmark = pytest.mark.unit

START = e.Setup()
PAGE = replace(START, cord_m=4.0)
S30 = e.Setup(**{key: float(value) for key, value in page_checks._S30_SETTING.items()})
DAWN = e.Setup(**{key: float(value) for key, value in page_checks._DAWN.items()})
SETUPS = [
    START,
    PAGE,
    S30,
    DAWN,
    replace(PAGE, cord_m=15.0),
    replace(PAGE, cord_m=0.5, weight_kg=3.0, inertia_kg_m2=2.0, radius_m=1.0),
]


def test_three_metres_are_too_short_four_stop_it_five_turn_it_backwards():
    assert START.cord_m == 3.0
    f = e.figures(START)
    assert f"{f.left_rpm:.1f}" == "15.0" and f.ends == "onward"
    f = e.figures(PAGE)
    assert f.stop_cord_m == 4.0 and f.left_rpm == pytest.approx(0, abs=1e-9) and f.ends == "still"
    f = e.figures(replace(PAGE, cord_m=5.0))
    assert f"{f.left_rpm:.1f}" == "-12.0" and f.ends == "backwards"
    assert f"{e.figures(replace(PAGE, cord_m=4.1)).left_rpm:.1f}" == "-1.3"


@pytest.mark.parametrize("spin", [15.0, 30.0, 60.0, 120.0, 600.0])
def test_the_same_cord_stops_it_from_any_spin(spin: float):
    f = e.figures(replace(PAGE, spin_rpm=spin))
    assert f.stop_cord_m == 4.0 and f.ends == "still"
    assert f.momentum_share == pytest.approx(1, rel=1e-12) and f.energy_share == pytest.approx(1, rel=1e-12)


def test_twice_the_spin_is_the_same_film_twice_as_fast():
    once, twice = e.figures(START), e.figures(replace(START, spin_rpm=120.0))
    assert twice.release_s == pytest.approx(once.release_s / 2, rel=1e-12)
    for share in (0.2, 0.7, 0.95, 1.3):
        slow = e.moment(START, share * once.release_s)
        fast = e.moment(replace(START, spin_rpm=120.0), share * twice.release_s)
        assert (fast.x_m, fast.y_m, fast.angle_rad) == pytest.approx((slow.x_m, slow.y_m, slow.angle_rad), rel=1e-9)
        assert fast.spin_rpm == pytest.approx(2 * slow.spin_rpm, rel=1e-9)


def test_the_weights_out_there_are_as_hard_to_turn_as_everything_was_and_circle_as_fast():
    f = e.figures(PAGE)
    both = 2 * PAGE.weight_kg
    assert both == 1.0 and f.reach_m == 4.5 == PAGE.cord_m + PAGE.radius_m
    assert both * f.reach_m**2 == 20.25 == PAGE.inertia_kg_m2 + both * PAGE.radius_m**2
    assert both * PAGE.radius_m**2 == 0.25
    # Their rate about the axis is the satellite's 60 rpm.
    assert f.weight_m_s / f.reach_m / e.RPM == pytest.approx(60, rel=1e-12)
    assert f"{f.weight_m_s:.1f}" == "28.3"


def test_unwound_after_1_27_seconds_with_7_rpm_left_still_after_1_51():
    f = e.figures(PAGE)
    assert (f"{f.unwind_s:.2f}", f"{f.release_s:.2f}") == ("1.27", "1.51")
    assert f"{f.unwound_rpm:.1f}" == "7.0" and f"{f.unwound_rpm:.2f}" == "7.03"
    assert e.moment(PAGE, f.unwind_s).spin_rpm == pytest.approx(f.unwound_rpm, rel=1e-9)


@pytest.mark.parametrize("s", SETUPS)
def test_momentum_and_energy_are_kept_to_the_end(s: e.Setup):
    f, both, h = e.figures(s), 2 * s.weight_kg, 1e-6
    start = s.spin_rpm * e.RPM
    whole = s.inertia_kg_m2 + both * s.radius_m**2
    swing = f.release_s - f.unwind_s
    for t in (0.4 * f.unwind_s, f.unwind_s + 0.3 * swing, f.unwind_s + 0.8 * swing, 1.2 * f.release_s):
        now, before, after = e.moment(s, t), e.moment(s, t - h), e.moment(s, t + h)
        vx, vy = (after.x_m - before.x_m) / (2 * h), (after.y_m - before.y_m) / (2 * h)
        spin = now.spin_rpm * e.RPM
        assert (after.angle_rad - before.angle_rad) / (2 * h) == pytest.approx(spin, abs=1e-5 * start)
        momentum = s.inertia_kg_m2 * spin + both * (now.x_m * vy - now.y_m * vx)
        assert momentum == pytest.approx(whole * start, rel=1e-5)
        assert s.inertia_kg_m2 * spin**2 + both * (vx**2 + vy**2) == pytest.approx(whole * start**2, rel=1e-5)


@pytest.mark.parametrize("s", SETUPS)
def test_the_cord_is_as_long_as_fedor_s_equation_wants_for_the_spin_left(s: e.Setup):
    r = e.figures(s).left_rpm / s.spin_rpm
    ratio = s.inertia_kg_m2 / (2 * s.weight_kg * s.radius_m**2)
    assert s.cord_m / s.radius_m + 1 == pytest.approx(
        ((1 - r) * ratio + 1) / math.sqrt((1 - r * r) * ratio + 1), rel=1e-9
    )


@pytest.mark.parametrize("s", SETUPS)
def test_the_run_has_no_jump_where_one_phase_meets_the_next(s: e.Setup):
    f = e.figures(s)
    assert [e.moment(s, t).phase for t in (0.0, 0.5 * f.unwind_s)] == ["wound", "unwinding"]
    for t, phases in ((f.unwind_s, ("unwinding", "swinging")), (f.release_s, ("swinging", "released"))):
        before, after = e.moment(s, t * (1 - 1e-9)), e.moment(s, t * (1 + 1e-9))
        assert (before.phase, after.phase) == phases
        assert math.dist((before.x_m, before.y_m), (after.x_m, after.y_m)) < 1e-4
        assert before.spin_rpm == pytest.approx(after.spin_rpm, abs=1e-3 * s.spin_rpm)
    # At the release the cord points straight out: the weight is a cord and a radius from the axis.
    end = e.moment(s, f.release_s)
    assert math.hypot(end.x_m, end.y_m) == pytest.approx(s.cord_m + s.radius_m, rel=1e-9)


def test_dawn_s_cables_come_off_after_about_four_seconds_and_leave_it_at_3_rpm_backwards():
    f = e.figures(DAWN)
    assert (DAWN.spin_rpm, DAWN.cord_m, DAWN.weight_kg) == (46.0, 12.15, 1.44)
    assert f"{f.unwind_s:.2f}" == "4.13" and f"{f.left_rpm:.1f}" == "-3.0"
    assert f"{100 * (f.unwind_s / 4 - 1):.1f}" == "3.4"
    # The time does not hang on the moment of inertia that was inferred.
    assert e.figures(replace(DAWN, inertia_kg_m2=300.0)).unwind_s == f.unwind_s
    assert "12.15 meters" in page_checks._CABLES.quote and "1.44-kilogram" in page_checks._CABLES.quote
    assert "46 rpm" in page_checks._BACKWARDS.quote and "3 rpm" in page_checks._BACKWARDS.quote
    assert "122 cm" in page_checks._STAR_48.quote and DAWN.radius_m == 1.22 / 2


def test_s_30_comes_to_100_8_and_an_error_at_the_start_stays_the_same_share():
    f = e.figures(S30)
    assert f"{f.left_rpm:.1f}" == "100.8" and S30.spin_rpm == 450.0
    assert (f"{S30.cord_m:.2f}", f"{2000 * S30.weight_kg:.1f}") == ("5.23", "68.5")
    assert (f"{S30.inertia_kg_m2:.2f}", f"{S30.radius_m:.3f}") == ("3.39", "0.381")
    assert 15 * math.pi / e.RPM == pytest.approx(450) and 10 * math.pi / 3 / e.RPM == pytest.approx(100)
    fast = replace(S30, spin_rpm=567.0)
    assert math.isclose(fast.spin_rpm, 450 * 1.26)
    assert math.isclose(450 * 189 / 150, S30.spin_rpm * 1.26) and f"{100 * (189 / 150 - 1):.0f}" == "26"
    assert e.figures(fast).left_rpm / f.left_rpm == pytest.approx(1.26, rel=1e-12)


def test_the_sources_say_what_the_page_says():
    assert "regardless of the initial spin rate" in page_checks._REGARDLESS.quote
    assert "After 4 seconds" in page_checks._FOUR_SECONDS.quote
    assert "189 rpm instead of 150 rpm" in page_checks._PERCENTAGE.quote
    assert (e.STILL_RPM, e.SWING_STEPS) == (0.05, 60)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"spin_rpm": 14.0}, "the spin"),
        ({"cord_m": 16.0}, "a cord"),
        ({"weight_kg": 0.02}, "a weight"),
        ({"inertia_kg_m2": math.nan}, "the moment of inertia"),
        ({"radius_m": 1.1}, "the radius"),
    ],
)
def test_what_cannot_be_is_refused(wrong: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **wrong)
    with pytest.raises(ValueError, match="naught or later"):
        e.moment(PAGE, -1.0)


def test_the_checks_hold_and_say_their_figures():
    told = {r.key: r for r in results("despin")}
    assert all(r.deviation <= r.tolerance for r in told.values())
    assert {k: f"{r.measured:.2f}" for k, r in told.items()} == {
        "stop_cord": "4.00",
        "unwound": "7.03",
        "s30": "100.83",
        "too_fast": "127.05",
        "dawn": "4.13",
        "speed": "28.27",
    }
