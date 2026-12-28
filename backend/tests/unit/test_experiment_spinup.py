"""Half of it stays in the rubbing (the page ``spinup``): the figures its texts state, what the pressing force does and does not
change, the discs at any moment against a plain stepping of the equations, the status line's cases, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import disc_coupling as engine
from staunlabor.domain.experiments.disc_coupling import Discs, moment, outcome

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spinup"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Discs()
PAIRS = [
    PAGE,
    Discs(second_kg=6),
    Discs(second_kg=0.2, press_n=200),
    Discs(second_rpm=300),
    Discs(second_rpm=-600),
    Discs(first_rpm=110, second_rpm=480, second_kg=20),
]


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["spinup"]
    return words


def test_the_page_starts_with_two_equal_discs_one_at_rest() -> None:
    assert astuple(PAGE) == (2, 600, 0, 20)
    assert (engine.FIRST_KG, engine.RADIUS_M, engine.GRIP) == (2, 0.15, 0.25)
    assert outcome(PAGE).torque_nm == pytest.approx(0.5)


def test_half_the_speed_is_left_and_half_the_energy_is_heat() -> None:
    shown = outcome(PAGE)
    assert shown.common_rpm == pytest.approx(300)
    assert shown.share == pytest.approx(0.5)
    assert f"{shown.time_s:.2f} {shown.slipped:.1f} {shown.heat_j:.1f}" == "1.41 7.1 22.2"
    # The first gives three times what the second gets.
    assert f"{-shown.first_change_j:.1f} {shown.second_change_j:.1f}" == "33.3 11.1"
    assert -shown.first_change_j == pytest.approx(3 * shown.second_change_j)
    there = moment(PAGE, shown.time_s)
    assert f"{there.first_turns:.1f} {there.second_turns:.1f}" == "10.6 3.5"


def test_the_press_changes_the_time_and_the_slip_but_not_the_heat() -> None:
    weak, page, firm = (outcome(replace(PAGE, press_n=n)) for n in (10, 20, 40))
    assert [f"{o.time_s:.2f}" for o in (weak, page, firm)] == ["2.83", "1.41", "0.71"]
    assert f"{firm.slipped:.1f}" == "3.5"
    for other in (weak, firm):
        assert other.heat_j == pytest.approx(page.heat_j)
        assert other.common_rpm == pytest.approx(page.common_rpm)
    # The trick's triangles: half the first power times the time is the heat.
    for run in (weak, page, firm):
        assert run.power_w * run.time_s / 2 == pytest.approx(run.heat_j)


@pytest.mark.parametrize(("second_kg", "share"), [(2, "50.0"), (6, "75.0"), (0.2, "9.1")])
def test_the_share_is_the_second_discs_share_of_the_inertia(second_kg: float, share: str) -> None:
    shown = outcome(Discs(second_kg=second_kg))
    assert f"{100 * shown.share:.1f}" == share
    assert shown.share == pytest.approx(second_kg / (engine.FIRST_KG + second_kg))


def test_a_resting_disc_never_gets_as_much_as_becomes_heat() -> None:
    light = outcome(Discs(second_kg=0.2))
    assert f"{light.heat_j:.1f} {light.second_change_j:.1f}" == "4.0 3.7"
    for kg in (0.2, 1, 2, 5, 20):
        shown = outcome(Discs(second_kg=kg))
        # One plus the ratio of the inertias: towards one for a very heavy first disc, as a motor that keeps its speed.
        assert shown.heat_j / shown.second_change_j == pytest.approx(1 + kg / engine.FIRST_KG)


def test_a_smaller_difference_of_speeds_makes_less_heat() -> None:
    along, against = outcome(Discs(second_rpm=300)), outcome(Discs(second_rpm=-600))
    assert along.heat_j == pytest.approx(outcome(PAGE).heat_j / 4)
    assert f"{along.heat_j:.1f}" == "5.6"
    assert (against.common_rpm, against.share) == (pytest.approx(0), pytest.approx(1))
    assert f"{against.heat_j:.1f}" == "88.8"


def test_the_steel_hardly_gets_warmer() -> None:
    assert engine.STEEL_J_KG_K == 466
    assert f"{outcome(PAGE).warming_k:.3f}" == "0.012"


@pytest.mark.parametrize("discs", PAIRS)
def test_the_closed_forms_agree_with_small_steps(discs: Discs) -> None:
    end = outcome(discs)
    inertias = [0.5 * kg * engine.RADIUS_M**2 for kg in (engine.FIRST_KG, discs.second_kg)]
    speeds = [rpm * math.pi / 30 for rpm in (discs.first_rpm, discs.second_rpm)]
    torque = 2 / 3 * engine.GRIP * discs.press_n * engine.RADIUS_M * (1 if speeds[0] > speeds[1] else -1)
    angles, heat, steps = [0.0, 0.0], 0.0, 1000
    dt = 0.6 * end.time_s / steps
    for _ in range(steps):
        after = [speeds[0] - torque / inertias[0] * dt, speeds[1] + torque / inertias[1] * dt]
        turned = [(a + b) / 2 * dt for a, b in zip(speeds, after, strict=True)]
        angles = [a + b for a, b in zip(angles, turned, strict=True)]
        heat += torque * (turned[0] - turned[1])
        speeds = after
    now = moment(discs, 0.6 * end.time_s)
    assert [now.first_rpm, now.second_rpm] == pytest.approx([w * 30 / math.pi for w in speeds], abs=1e-6)
    assert [now.first_turns, now.second_turns] == pytest.approx([a / math.tau for a in angles], abs=1e-6)
    assert now.heat_j == pytest.approx(heat)


@pytest.mark.parametrize("discs", PAIRS)
def test_no_energy_and_no_angular_momentum_goes_missing(discs: Discs) -> None:
    end = outcome(discs)
    momentum = engine.FIRST_KG * discs.first_rpm + discs.second_kg * discs.second_rpm
    for part in (-0.2, 0, 0.3, 0.9, 1, 1.2):
        now = moment(discs, part * end.time_s)
        assert now.first_j + now.second_j + now.heat_j == pytest.approx(end.before_j)
        assert engine.FIRST_KG * now.first_rpm + discs.second_kg * now.second_rpm == pytest.approx(momentum, abs=1e-6)
    assert end.first_change_j + end.second_change_j + end.heat_j == pytest.approx(0, abs=1e-9)


def test_a_lighter_second_disc_loses_less_at_the_same_difference_so_the_page_says_with_the_same_discs() -> None:
    light = Discs(second_kg=0.2)
    assert light.first_rpm - light.second_rpm == PAGE.first_rpm - PAGE.second_rpm
    assert outcome(light).heat_j < outcome(PAGE).heat_j
    # With the same two discs the heat goes with the square of the difference alone.
    for second in (-600, -100, 300, 500):
        share = ((600 - second) / 600) ** 2
        assert outcome(replace(PAGE, second_rpm=second)).heat_j == pytest.approx(share * outcome(PAGE).heat_j)


def test_a_grip_that_changes_on_the_way_loses_the_same_energy() -> None:
    # The torque falls to a third as the slip runs out: another time, the same heat.
    first, second, inertia, time, heat, dt = 20 * math.pi, 0.0, 0.0225, 0.0, 0.0, 1e-4
    while first - second > 1e-3:
        torque = 0.5 * (1 + 2 * (first - second) / (20 * math.pi)) / 3
        heat += torque * (first - second) * dt
        first, second, time = first - torque / inertia * dt, second + torque / inertia * dt, time + dt
    assert time > 1.2 * outcome(PAGE).time_s
    assert heat == pytest.approx(outcome(PAGE).heat_j, rel=1e-3)


def test_before_the_touch_and_after_the_rubbing_the_discs_turn_evenly() -> None:
    end = outcome(PAGE)
    before = moment(PAGE, -0.1)
    assert (before.first_rpm, before.second_rpm, before.heat_j) == (600, 0, 0)
    assert before.first_turns == pytest.approx(-1)
    there, later = moment(PAGE, end.time_s), moment(PAGE, end.time_s + 0.2)
    assert later.first_turns - there.first_turns == pytest.approx(1)
    assert later.second_turns - there.second_turns == pytest.approx(1)


def test_equal_speeds_rub_nothing() -> None:
    same = Discs(first_rpm=300, second_rpm=300)
    shown = outcome(same)
    assert (shown.time_s, shown.heat_j, shown.share, shown.slipped) == (0, 0, 0, 0)
    assert moment(same, 0.5).first_rpm == pytest.approx(300)
    assert moment(same, 0.5).heat_j == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"second_kg": 0.1}, "second_kg must be 0.2 to 20"),
        ({"first_rpm": 0}, "first_rpm must be 100 to 600"),
        ({"second_rpm": -601}, "second_rpm must be -600 to 600"),
        ({"press_n": math.nan}, "press_n must be 5 to 400"),
        ({"press_n": math.inf}, "press_n must be 5 to 400"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)


def test_a_moment_is_a_number() -> None:
    with pytest.raises(ValueError, match="t_s must be a number"):
        moment(PAGE, math.nan)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    words = _words(code)
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["10.6", "3.5", "33.3", "11.1", "22.2"],
        ("sweet", "caption"): ["10", "20", "40", "22.2"],
        ("sweet", "less"): ["5.6"],
        ("model", "numbers"): ["50", "6", "75", "0.2", "9.1", "4.0", "3.7"],
        ("model", "grip"): ["0.71", "1.41", "3.5", "7.1", "22.2"],
        ("model", "warm"): ["22.2", "0.012"],
        ("play", "press_n_hint"): ["0.25", "20", "0.5"],
    }
    for (part, key), figures in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {figure.replace(".", point) for figure in figures} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("spinup")
    assert [r.key for r in shown] == ["common", "lost", "time", "heat", "torque", "against"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.4g}" for r in shown] == ["150", "0.75", "0.7069", "5.552", "0.5", "88.83"]
