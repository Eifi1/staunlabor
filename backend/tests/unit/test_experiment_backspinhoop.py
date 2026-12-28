"""The hoop that comes back (the page ``backspinhoop``): the figures its texts state, what the spin and the floor do and do not
change, the body at any moment against a plain stepping of the equations, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import backspin_hoop as engine
from staunlabor.domain.experiments.backspin_hoop import Throw, moment, outcome

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/backspinhoop"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Throw()
DISC, BALL = replace(PAGE, inertia=0.5), replace(PAGE, inertia=0.4)
#: What Akbar et al. measured for PVC on wood, dry; the page rounds it.
PVC_ON_WOOD = 0.296
THROWS = [
    PAGE,
    DISC,
    BALL,
    replace(PAGE, spin_per_s=0),
    replace(PAGE, spin_per_s=4),
    replace(PAGE, speed_m_s=0),
    Throw(5, 1.3, 0.1, 0.5),
    Throw(1.5, 5, 0.6, 0.4),
]


def _two(*values: float | None) -> str:
    return " ".join("-" if v is None else f"{v:.2f}" for v in values)


def test_the_page_starts_with_a_hoop_thrown_with_two_turns_a_second() -> None:
    assert astuple(PAGE) == (3, 2, 0.3, 1)
    assert engine.RADIUS_M == 0.4
    assert round(PVC_ON_WOOD, 1) == PAGE.friction


def test_the_hoop_slides_out_stops_and_rolls_home() -> None:
    shown = outcome(PAGE)
    assert _two(shown.rim_m_s, shown.out_m, shown.roll_m_s, shown.grips_s) == "5.03 1.53 -1.01 1.36"
    assert _two(shown.home_s, shown.home_m_s) == "2.70 -1.01"
    # The moment it stands still: 3 m/s are gone from both, and half of what the rim has left is the speed home.
    stops_s = 3 / (0.3 * 9.80665)
    assert f"{stops_s:.2f}" == "1.02"
    there = moment(PAGE, stops_s)
    assert there.speed_m_s == pytest.approx(0, abs=1e-12)
    assert there.x_m == pytest.approx(shown.out_m)
    assert f"{there.rim_m_s:.2f}" == "2.03"
    assert shown.roll_m_s == pytest.approx(-there.rim_m_s / 2)


def test_the_spin_does_not_change_how_far_it_goes_if_it_comes_back() -> None:
    for spin in (1.2, 1.5, 2, 3, 4, 5):
        assert outcome(replace(PAGE, spin_per_s=spin)).out_m == pytest.approx(outcome(PAGE).out_m)
    # One curve until it rolls.
    for spin in (0.5, 1.19, 4):
        other = replace(PAGE, spin_per_s=spin)
        t = 0.9 * min(outcome(other).grips_s, outcome(PAGE).grips_s)
        assert moment(other, t).x_m == pytest.approx(moment(PAGE, t).x_m)


def test_from_how_many_turns_on_it_comes_back() -> None:
    assert _two(*(outcome(t).needed_per_s for t in (PAGE, DISC, BALL))) == "1.19 2.39 2.98"
    for body in (PAGE, DISC, BALL):
        needed = outcome(body).needed_per_s
        less, more = (outcome(replace(body, spin_per_s=by * needed)) for by in (0.99, 1.01))
        assert (less.home_s, less.out_m, less.home_m_s) == (None, None, None)
        assert less.roll_m_s > 0 > more.roll_m_s
        assert more.home_s is not None
        assert outcome(replace(body, spin_per_s=needed)).roll_m_s == pytest.approx(0, abs=1e-12)
    # For the hoop: its rim faster than itself.
    assert outcome(PAGE).needed_per_s * math.tau * engine.RADIUS_M == pytest.approx(PAGE.speed_m_s)


def test_the_disc_and_the_ball_roll_on_after_the_same_throw() -> None:
    assert _two(outcome(DISC).roll_m_s, outcome(BALL).roll_m_s) == "0.32 0.71"


def test_with_four_turns_it_is_home_still_slipping() -> None:
    fast = outcome(replace(PAGE, spin_per_s=4))
    assert fast.home_s is not None
    assert fast.home_s < fast.grips_s
    assert fast.home_m_s == -PAGE.speed_m_s
    assert moment(replace(PAGE, spin_per_s=4), fast.home_s).x_m == pytest.approx(0, abs=1e-12)
    # Half a turn a second: it rolls away.
    assert outcome(replace(PAGE, spin_per_s=0.5)).roll_m_s > 0


def test_it_never_comes_back_faster_than_it_was_thrown() -> None:
    for inertia in (0.4, 0.5, 1):
        for speed in (0.5, 1, 3, 5):
            for tenths in range(51):
                shown = outcome(Throw(speed, tenths / 10, 0.3, inertia))
                assert shown.home_m_s is None or -speed <= shown.home_m_s < 0


def test_a_rougher_floor_shortens_the_way_and_not_the_speed_home() -> None:
    rough, page = outcome(replace(PAGE, friction=0.6)), outcome(PAGE)
    assert _two(rough.out_m, rough.roll_m_s) == "0.76 -1.01"
    assert rough.home_s == pytest.approx((page.home_s or 0) / 2)


def test_twice_as_fast_gets_four_times_as_far() -> None:
    slow, fast = (outcome(Throw(speed_m_s=v, spin_per_s=5)).out_m for v in (2, 4))
    assert fast == pytest.approx(4 * (slow or 0))


@pytest.mark.parametrize("thrown", THROWS)
def test_the_closed_forms_agree_with_small_steps(thrown: Throw) -> None:
    v, w = thrown.speed_m_s, math.tau * engine.RADIUS_M * thrown.spin_per_s
    x = way = t = 0.0
    dt, until = 1e-4, 2.0
    while t < until:
        # Friction against the lowest point's motion, no more than stops it within the step.
        most = (v + w) / (1 + 1 / thrown.inertia)
        push = min(thrown.friction * 9.80665 * dt, most)
        x, way = x + (v - push / 2) * dt, way + (w - push / thrown.inertia / 2) * dt
        v, w, t = v - push, w - push / thrown.inertia, t + dt
    now = moment(thrown, t)
    assert (now.x_m, now.speed_m_s, now.rim_m_s) == pytest.approx((x, v, w), abs=2e-3)
    assert now.turns == pytest.approx(way / (math.tau * engine.RADIUS_M), abs=2e-3)


@pytest.mark.parametrize("thrown", THROWS)
def test_the_angular_momentum_about_the_floor_stays(thrown: Throw) -> None:
    end = outcome(thrown)
    start = thrown.speed_m_s - thrown.inertia * end.rim_m_s
    for t in (0.3 * end.grips_s, end.grips_s, end.grips_s + 2):
        now = moment(thrown, t)
        assert now.speed_m_s - thrown.inertia * now.rim_m_s == pytest.approx(start, abs=1e-9)


def test_home_is_where_it_was_thrown() -> None:
    for thrown in (PAGE, replace(PAGE, spin_per_s=1.3), Throw(2, 4, 0.2, 0.5)):
        assert moment(thrown, outcome(thrown).home_s or 0).x_m == pytest.approx(0, abs=1e-9)


def test_only_set_down_it_leaves_backwards_and_nothing_stays_nothing() -> None:
    down = outcome(replace(PAGE, speed_m_s=0))
    assert _two(down.roll_m_s, down.home_s) == "-2.51 -"
    still = outcome(Throw(0, 0))
    assert (still.grips_s, still.roll_m_s, still.home_s) == (0, 0, None)
    assert moment(Throw(0, 0), 3).x_m == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": -1}, "speed_m_s must be 0 to 5"),
        ({"spin_per_s": 6}, "spin_per_s must be 0 to 5"),
        ({"friction": 0}, "friction must be 0.1 to 0.6"),
        ({"inertia": math.nan}, "inertia must be 0.4 to 1"),
        ({"speed_m_s": math.inf}, "speed_m_s must be 0 to 5"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)


@pytest.mark.parametrize("t_s", [-1, math.nan, math.inf])
def test_a_moment_is_after_the_throw(t_s: float) -> None:
    with pytest.raises(ValueError, match="t_s must be nought or more"):
        moment(PAGE, t_s)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8")
    words = json.loads(text)["experiments"]["backspinhoop"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["1.02", "3", "5.03", "2.03", "1.01"],
        ("sweet", "same"): ["1.53"],
        ("sweet", "caption"): ["0.5", "1.19", "2", "4"],
        ("sweet", "mass"): ["2.39", "2.98", "1.19"],
        ("model", "bodies"): ["3", "1.19", "2.39", "2.98", "2", "0.32", "0.71"],
        ("model", "smooth"): ["0.6", "0.3", "0.76", "1.53", "1.01"],
        ("computed", "values"): ["40", "60", "90", "0.3", str(PVC_ON_WOOD)],
        ("at", "throw"): ["80", "3"],
    }
    for (part, key), figures in stated.items():
        found = sorted(re.findall(rf"\d+(?:{re.escape(point)}\d+)?", words[part][key]))
        wanted = {figure.replace(".", point) for figure in figures}
        assert set(found) == wanted, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("backspinhoop")
    assert [r.key for r in shown] == ["wheel", "grips", "disc", "ball", "out", "home"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["2.51", "0.854", "1.68", "0.707", "1.53", "-1.01"]
