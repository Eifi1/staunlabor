"""The Catherine wheel (the page ``firewheel``): the closed solution against small steps, the balance, the figures the page's texts state,
the wheels that do not start or never stop, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rocket_wheel as engine
from staunlabor.domain.experiments.rocket_wheel import Setup, figures, moment

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/firewheel"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
MOTOR = replace(PAGE, thrust_n=4.74, burn_s=1.86)
VACUUM = replace(PAGE, air_kg_m3=0.0)
SETUPS = (
    PAGE,
    replace(PAGE, rockets=1),
    MOTOR,
    VACUUM,
    replace(PAGE, friction_mnm=0.0),
    Setup(1, 2.0, 5.0, 0.7, 25.0, 90.0, 1.0),
)
#: Guinness World Records: the largest wheel's diameter, m, the year it was lit in and how often it turned.
RECORD_M, RECORD_YEAR, RECORD_TURNS = 32.044, 2011, 4
#: The page's (``firewheel-page.tsx``, ``firewheel-views.tsx``): the drawing's slowness and the time a trail of light shows, s.
SLOWER, TRAIL_S = 20, 1 / 20


def stepped(s: Setup, until: float, steps: int = 20_000) -> float:
    """rad/s after ``until`` seconds, the same balance written out anew and stepped by the midpoint rule."""
    bar = 500 * math.pi * (s.bar_mm / 2000) ** 2 * 2 * s.radius_m
    powder = s.thrust_n * s.burn_s / (8.82 / 0.0108)
    drag = 0.5 * s.air_kg_m3 * 1.15

    def change(t: float, omega: float) -> float:
        burnt = min(t / s.burn_s, 1.0) * s.rockets * powder
        inertia = (bar / 3 + 2 * 0.0094 + 2 * powder - burnt) * s.radius_m**2
        push = s.rockets * s.thrust_n * s.radius_m if t < s.burn_s else 0.0
        rockets = 2 * drag * math.pi * 0.009**2 * (omega * s.radius_m) ** 2 * s.radius_m
        strips = 2 * drag * s.bar_mm / 1000 * omega**2 * s.radius_m**4 / 4
        return (push - rockets - strips - s.friction_mnm / 1000) / inertia

    dt, omega = until / steps, 0.0
    for i in range(steps):
        t = i * dt
        middle = omega + change(t, omega) * dt / 2
        omega += change(t + dt / 2, middle) * dt
    return omega


@pytest.mark.parametrize("setup", SETUPS)
@pytest.mark.parametrize("share", [0.1, 0.5, 1.0, 1.3])
def test_the_closed_solution_is_the_balance_stepped(setup: Setup, share: float) -> None:
    t = share * setup.burn_s
    assert 2 * math.pi * moment(setup, t).turns_s == pytest.approx(stepped(setup, t), rel=2e-3)


@pytest.mark.parametrize("setup", SETUPS)
def test_the_speed_runs_on_without_a_jump_where_the_rockets_go_out(setup: Setup) -> None:
    before, after = (moment(setup, setup.burn_s + by).turns_s for by in (-1e-9, 0.0))
    assert before == pytest.approx(after, rel=1e-6)
    assert after == pytest.approx(figures(setup).out_turns_s, rel=1e-12)


def test_at_the_top_speed_air_and_pin_hold_the_rockets() -> None:
    shown = figures(PAGE)
    omega = 2 * math.pi * shown.top_turns_s
    assert shown.air_nms2 * omega**2 + 0.005 == pytest.approx(shown.push_nm)
    assert shown.out_turns_s == pytest.approx(shown.top_turns_s, rel=1e-4)


def test_the_top_speed_has_no_mass_in_it(monkeypatch: pytest.MonkeyPatch) -> None:
    light, soon = figures(PAGE), moment(PAGE, 2.0).turns_s
    monkeypatch.setattr(engine, "CASE_KG", 0.1)
    assert figures(PAGE).top_turns_s == light.top_turns_s
    assert moment(PAGE, 2.0).turns_s < soon / 2
    # The friction is a setting of its own: a pin that brakes more, as under a heavier wheel, holds the wheel at a lower speed.
    assert 0.8 < figures(replace(PAGE, friction_mnm=50.0)).top_turns_s / light.top_turns_s < 0.9


def test_the_wheel_stands_when_the_figures_say_so() -> None:
    for setup in (PAGE, VACUUM):
        stop = figures(setup).stop_s
        assert moment(setup, stop - 0.05).turns_s > 0
        assert moment(setup, stop + 0.001).turns_s == 0
    assert f"{figures(PAGE).stop_s:.1f}" == "15.8"


def test_a_push_no_larger_than_the_friction_does_not_start_the_wheel() -> None:
    for friction in (180.0, 200.0):
        stuck = replace(PAGE, friction_mnm=friction)
        assert (figures(stuck).out_turns_s, figures(stuck).top_turns_s, figures(stuck).stop_s) == (0, 0, 0)
        # The pin holds against no more than the push.
        assert moment(stuck, 1.0).pin_nm == pytest.approx(0.18)
        assert moment(stuck, 9.0).pin_nm == 0


def test_without_friction_the_wheel_never_stands() -> None:
    free = replace(VACUUM, friction_mnm=0.0)
    assert figures(free).stop_s == 0
    assert moment(free, 100.0).turns_s == moment(free, 8.0).turns_s
    airy = replace(PAGE, friction_mnm=0.0)
    assert 0 < moment(airy, 1000.0).turns_s < 0.1


def test_the_answers_figures() -> None:
    shown = figures(PAGE)
    assert f"{shown.top_turns_s:.1f}" == "10.9"
    assert f"{3.6 * shown.top_m_s:.0f}" == "74"
    assert moment(PAGE, 2.0).turns_s > 0.9 * shown.top_turns_s
    assert f"{1000 * shown.push_nm:.0f}" == "180"
    assert f"{shown.out_w:.0f}" == "12"


def test_one_rocket_leaves_a_good_two_thirds_and_twice_the_speed_takes_four_times_the_thrust() -> None:
    one = figures(replace(PAGE, rockets=1)).top_turns_s
    assert f"{one:.1f}" == "7.6"
    assert 2 / 3 < one / figures(PAGE).top_turns_s < 0.7
    assert figures(replace(PAGE, thrust_n=1.2)).top_turns_s / figures(PAGE).top_turns_s == pytest.approx(2, rel=0.02)


def test_the_larger_wheel_and_the_bar() -> None:
    large = figures(replace(PAGE, radius_m=0.6))
    assert (f"{large.top_turns_s:.1f}", f"{3.6 * large.top_m_s:.0f}") == ("4.1", "56")
    bare = figures(replace(PAGE, bar_mm=0.0))
    assert f"{bare.top_turns_s:.1f}" == "21.6"
    assert 1 - bare.air_nms2 / figures(PAGE).air_nms2 == pytest.approx(0.75, abs=0.01)
    # With no bar at all the size does not matter to the rim's speed.
    free = [figures(Setup(radius_m=r, bar_mm=0.0, friction_mnm=0.0)).top_m_s for r in (0.1, 1.0)]
    assert free[0] == pytest.approx(free[1])


def test_without_air_and_with_the_tested_motors() -> None:
    out = figures(VACUUM)
    assert f"{out.out_turns_s:.0f}" == "84"
    assert f"{3.6 * out.out_m_s:.0f}" == "570"
    assert out.top_turns_s == 0
    assert f"{figures(MOTOR).out_turns_s:.0f}" == "44"
    assert f"{engine.EXHAUST_M_S:.0f}" == "817"
    assert f"{figures(MOTOR).powder_g:.1f}" == "10.8"


def test_two_trails_close_to_a_ring_at_ten_turns_a_second() -> None:
    assert 2 * 10 * TRAIL_S == 1
    assert SLOWER == 20


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"rockets": 3}, "rockets must be 1 or 2"),
        ({"thrust_n": 0.0}, "thrust_n must be 0.1 to 5"),
        ({"burn_s": 13.0}, "burn_s must be 1 to 12"),
        ({"radius_m": 1.1}, "radius_m must be 0.1 to 1"),
        ({"bar_mm": -1.0}, "bar_mm must be 0 to 30"),
        ({"friction_mnm": math.nan}, "friction_mnm must be 0 to 200"),
        ({"air_kg_m3": 2.0}, "air_kg_m3 must be 0 to 1.3"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        Setup(**change)  # type: ignore[arg-type]


@pytest.mark.parametrize("t", [-1.0, math.inf, math.nan])
def test_a_time_before_the_lighting_or_without_end_is_refused(t: float) -> None:
    with pytest.raises(ValueError, match="t must be a time"):
        moment(PAGE, t)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["firewheel"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["10.9", "74", "2"],
        ("sweet", "half"): ["7.6"],
        ("sweet", "size"): ["4.1", "56", f"{RECORD_M:.0f}", str(RECORD_YEAR)],
        ("sweet", "work"): ["12", "84", "570"],
        ("model", "push"): ["0.3", "30", "0.18", "180"],
        ("model", "bar"): ["10", "21.6"],
        ("computed", "figures"): ["8.82", "10.8", "817", "9.4", "18", "0.3", "8", "1.15", "4.74", "1.86", "44"],
        ("play", "caption"): ["10"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(r"\d+(?:[.,]\d+)?", words[part][key], flags=re.ASCII))
        assert found == {number.replace(".", point) for number in numbers}, (part, key)
    assert (engine.IMPULSE_NS, engine.POWDER_KG, engine.CASE_KG, engine.DRAG) == (8.82, 0.0108, 0.0094, 1.15)
    four = {
        "de-CH": "viermal",
        "en": "four",
        "es": "cuatro",
        "fr": "quatre",
        "it": "quattro",
        "hu": "négyszer",
        "zh": "四圈",
    }
    assert RECORD_TURNS == 4
    assert four[code] in words["sweet"]["size"]


def test_the_checks_hold() -> None:
    shown = {r.key: r for r in results("firewheel")}
    assert list(shown) == ["torque", "air", "vacuum", "one", "bar", "coast"]
    for r in shown.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{shown['air'].expected:.0f}" == "164"
    assert f"{shown['one'].expected:.2f}" == "0.71"
    assert f"{shown['coast'].expected:.0f}" == "71"
    assert f"{100 * float(shown['bar'].setting['radius_m']):.1f}" == "30.5"
