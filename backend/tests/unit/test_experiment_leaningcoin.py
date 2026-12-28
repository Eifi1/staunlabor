"""The leaning coin that rolls (the page ``leaningcoin``): the figures its texts state, the time loop against the energy, the rolling
condition and the steady circle, the refusals and the checks."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rolling_disc_turn as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
FREE = replace(PAGE, slowing_1_s=0.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/leaningcoin"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def at(run: list[e.Moment], t_s: float) -> e.Moment:
    moment = run[round(t_s / (e.STEP_S * e.SAMPLE_STEPS))]
    assert moment.t_s == pytest.approx(t_s)
    return moment


def energy(setup: e.Setup, m: e.Moment) -> float:
    """Energy by mass, McDonald and McDonald's (26), from what a moment tells: the spin out of the trace, the tilting out of the speed."""
    a = setup.diameter_mm / 2000
    lean = math.radians(m.lean_deg)
    spin = m.trace_m_s / a - m.turn_rad_s * math.sin(lean)
    tilt2 = (m.speed_m_s / a) ** 2 - spin**2
    motion = 1.5 * spin**2 + 1.25 * tilt2 + 0.25 * (m.turn_rad_s * math.cos(lean)) ** 2
    return a**2 * motion / 2 + 9.81 * a * math.cos(lean)


def test_the_steady_circle_is_44_cm_a_quarter_at_half_the_speed_and_half_at_twice_the_lean():
    circle = e.figures(PAGE).circle
    assert (PAGE.diameter_mm, PAGE.speed_m_s, PAGE.lean_deg, PAGE.slowing_1_s) == (31.45, 0.5, 5, 0.3)
    assert f"{100 * circle.radius_m:.0f}" == "44" and circle.holds
    assert f"{100 * e.circle(replace(PAGE, speed_m_s=0.25)).radius_m:.0f}" == "11"
    assert f"{100 * e.circle(replace(PAGE, lean_deg=10)).radius_m:.0f}" == "22"
    assert f"{circle.grip:.2f}" == "0.06"
    # Without spinning mass: tan θ = v²/(g·b), the source's factor 2k + 1 become 1.
    assert f"{100 * 0.25 / 9.81 / math.tan(math.radians(5)):.0f}" == "29"


@pytest.mark.parametrize(("speed", "lean"), [(0.5, 5.0), (0.05, 30.0), (1.0, 1.0), (0.2, 45.0)])
def test_the_circle_answers_the_page_s_formula(speed: float, lean: float):
    setup = replace(PAGE, speed_m_s=speed, lean_deg=lean)
    a, theta = 0.03145 / 2, math.radians(lean)
    circle = e.circle(setup)
    b = circle.radius_m - a * math.sin(theta)
    assert math.tan(theta) == pytest.approx(speed**2 / (9.81 * b) * (1.5 + a * math.sin(theta) / (4 * b)), rel=1e-12)
    assert circle.turn_rad_s * b == pytest.approx(speed, rel=1e-12)


def test_upright_it_needs_0_23_m_s_and_four_times_the_size_twice_the_speed():
    upright = e.figures(PAGE).upright_m_s
    assert f"{upright:.2f}" == "0.23"
    assert f"{math.sqrt(9.81 * 0.35 / 3):.2f}" == "1.07"
    assert e.figures(e.Setup(diameter_mm=60)).upright_m_s == pytest.approx(
        2 * e.figures(e.Setup(diameter_mm=15)).upright_m_s
    )
    # Of the nearly upright circles those below this speed do not hold, those above do.
    nearly = replace(PAGE, lean_deg=0.5)
    assert not e.circle(replace(nearly, speed_m_s=upright * 0.99)).holds
    assert e.circle(replace(nearly, speed_m_s=upright * 1.01)).holds


def test_a_small_lean_stays_small_above_the_upright_speed_and_grows_below_it():
    def most(speed: float) -> float:
        return max(m.lean_deg for m in e.roll(replace(FREE, speed_m_s=speed, lean_deg=0.5)))

    assert most(0.4) < 1 and most(0.2) > 10


def test_on_a_rail_no_speed_helps():
    falls = {speed: e.figures(replace(PAGE, speed_m_s=speed)).rail_s for speed in (0.05, 0.5, 1.0)}
    assert len({round(t, 12) for t in falls.values()}) == 1
    assert f"{falls[0.5]:.2f}" == "0.16"
    rail = e.roll(PAGE, rail=True)
    assert all(m.turn_rad_s == 0 and m.y_m == 0 for m in rail)
    assert rail[-1].lean_deg == pytest.approx(80)


def test_the_page_s_run_slows_and_curls_up():
    run = e.roll(PAGE)
    assert [f"{at(run, t).lean_deg:.0f}" for t in (2, 3, 4)] == ["13", "24", "36"]
    assert f"{at(run, 3).speed_m_s:.2f}" == "0.22"
    assert run[-1].t_s == 6 and len(run) == 1201
    assert f"{max(m.grip for m in run):.2f}" == "0.46"
    assert f"{run[-1].heading_rad / math.tau:.1f}" == "12.3" and f"{run[-1].lean_deg:.1f}" == "38.5"
    # The bend's radius: tighter from second to second.
    bends = [at(run, t).trace_m_s / at(run, t).turn_rad_s for t in (1, 2, 3, 4, 5, 6)]
    assert bends == sorted(bends, reverse=True)


def test_past_the_page_s_6_s_the_slowed_coin_circles_at_just_under_60_degrees_and_does_not_go_down(
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr(e, "RUN_S", 30.0)
    run = e.roll(PAGE)
    assert run[-1].t_s == 30 and max(m.lean_deg for m in run) < 60
    late = [m for m in run if m.t_s >= 25]
    assert min(m.lean_deg for m in late) > 56 and max(m.speed_m_s for m in late) < 0.025


def test_let_go_straight_it_swings_about_a_greater_lean_some_seven_times_a_second():
    lean = [m.lean_deg for m in e.roll(FREE)]
    assert min(lean) >= 5 - 1e-6 and 7.5 < max(lean) < 7.6
    tops = [k for k in range(1, len(lean) - 1) if lean[k - 1] < lean[k] >= lean[k + 1]]
    assert len(tops) / 6 == pytest.approx(7, abs=0.5)


@pytest.mark.parametrize("speed", [0.1, 0.25, 0.5, 1.0])
def test_without_slowing_the_energy_stays_and_with_it_falls(speed: float):
    setup = replace(FREE, speed_m_s=speed)
    run = e.roll(setup)
    for m in run[::50]:
        assert energy(setup, m) == pytest.approx(energy(setup, run[0]), rel=1e-6)
    slowed = [energy(setup, m) for m in e.roll(replace(setup, slowing_1_s=0.3))[::50]]
    assert all(after < before for before, after in itertools.pairwise(slowed))


def test_the_trace_runs_where_the_heading_points():
    run = e.roll(PAGE)
    for before, after in itertools.pairwise(run[:401]):
        long = math.hypot(after.x_m - before.x_m, after.y_m - before.y_m)
        assert long == pytest.approx(0.005 * (before.trace_m_s + after.trace_m_s) / 2, rel=2e-3)
        toward = math.atan2(after.y_m - before.y_m, after.x_m - before.x_m)
        middle = (before.heading_rad + after.heading_rad) / 2
        assert math.remainder(toward - middle, math.tau) == pytest.approx(0, abs=2e-3)


def test_a_slow_coin_goes_down():
    run = e.roll(replace(PAGE, speed_m_s=0.05))
    assert run[-1].lean_deg == pytest.approx(80) and run[-1].t_s < 0.2


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"diameter_mm": 14}, "diameter_mm must be 15 to 100"),
        ({"speed_m_s": 1.1}, r"speed_m_s must be 0\.05 to 1"),
        ({"lean_deg": 0}, r"lean_deg must be 0\.5 to 45"),
        ({"slowing_1_s": math.nan}, "slowing_1_s must be 0 to 1"),
    ],
)
def test_the_engine_refuses_what_it_cannot_roll(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_five_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("leaningcoin")}
    assert list(found) == ["upright", "swing", "circle", "limit", "rail"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, True, False, True]
    assert f"{found['upright'].expected:.2f}" == "0.23" and f"{found['swing'].expected:.3f}" == "0.143"
    assert f"{found['rail'].expected:.3f}" == "0.157" and found["circle"].expected == 0.2
    a, lean = 0.03145 / 2, math.radians(10)
    assert f"{0.2 * math.sqrt(9.81 * math.tan(lean) / (a * math.sin(lean) / 4 + 0.3)):.2f}" == "0.48"
    assert f"{math.degrees(math.atan(math.sqrt(39 + 18 * math.sqrt(5)) / 3)):.1f}" == "71.4"
    # The source's (5) at k = 1/4, the full disc, not at the 1/2 its text names.
    k = 0.25
    tangent = math.sqrt((2 * k + 1) * (6 * k + 5 + 2 * math.sqrt(6 * (k + 1) * (2 * k + 1)))) / (2 * k + 1)
    assert tangent == pytest.approx(math.sqrt(39 + 18 * math.sqrt(5)) / 3)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    page = words(code)["leaningcoin"]
    figures = {
        ("model", "rail"): ("5°", "0.16 s"),
        ("model", "circle_numbers"): ("0.5 m/s", "44 cm", "29 cm"),
        ("model", "upright_numbers"): ("0.23 m/s", "70 cm", "1.07 m/s", "0.22 m/s", "13°", "24°", "36°"),
        ("model", "left_out"): ("6 s", "25 s", "60°"),
        ("computed", "grip"): ("0.06", "0.46"),
        ("sweet", "numbers"): ("44 cm", "11 cm", "0.25 m/s", "22 cm"),
    }
    for (part, key), numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in page[part][key], (part, key, number)
