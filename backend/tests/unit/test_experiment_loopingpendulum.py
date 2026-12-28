"""The mug catches itself (the page ``loopingpendulum``): the figures its texts state, the run against a plain stepping of the two
bodies in x and y with a stiff string, the energy, every ending, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import looping_pendulum as engine
from staunlabor.domain.experiments.looping_pendulum import Figures, Moment, Setup, at, figures, run

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/loopingpendulum"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
STRAIGHT = Setup(below_deg=90)
SLIPPERY = Setup(mu=0)
TRIAL = Setup(100, 22.6, 0.585, 12.5, 0.34)


def _shown(s: Setup) -> Figures:
    return figures(s, run(s))


def _stop(s: Setup) -> Moment:
    r = run(s)
    assert r.stop is not None
    return r.moments[r.stop]


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["loopingpendulum"]
    return words


def test_the_page_starts_with_a_mug_thirty_times_as_heavy_as_the_nut() -> None:
    assert astuple(PAGE) == (300, 0, 0.6, 7, 0.34)
    assert PAGE.mug_g / 1000 / engine.NUT_KG == pytest.approx(30)
    assert engine.FLOOR_SHARE * PAGE.string_m == pytest.approx(0.54)


def test_the_mug_stops_seven_centimetres_above_the_floor_before_one_whole_turn() -> None:
    shown = _shown(PAGE)
    assert shown.ending == "held"
    assert shown.stop_s is not None and f"{shown.stop_s:.2f}" == "0.35"
    assert f"{100 * shown.deepest_m:.0f} {54 - 100 * shown.deepest_m:.0f}" == "47 7"
    assert 0.9 < shown.stop_turns < 1
    assert f"{shown.pull_weights:.0f} {shown.grip:.1f} {shown.turns:.1f} {shown.end_s:.2f}" == "61 7.2 5.7 0.60"
    # Held to the end: it never moves again.
    r = run(PAGE)
    assert r.stop is not None
    assert {m.sink_m_s for m in r.moments[r.stop :]} == {0.0}


def test_the_mug_slows_from_when_the_string_holds_more_than_it_weighs() -> None:
    shown, r = _shown(PAGE), run(PAGE)
    assert shown.brake_s is not None and 0.28 < shown.brake_s < 0.3
    then = at(r, shown.brake_s)
    pull, grip = then.nut_pull_n / (engine.NUT_KG * engine.G), math.exp(0.34 * then.angle_rad)
    assert f"{pull:.1f} {grip:.2f} {pull * grip:.0f}" == "11.3 2.73 31"
    fastest = max(r.moments, key=lambda m: m.sink_m_s)
    assert fastest.t_s == pytest.approx(shown.brake_s, abs=2 * engine.STEP_S)
    # The trick's chart ends at 100 N and 0.03 s after the stop: nothing of it is cut off.
    assert shown.stop_s is not None
    assert max(m.holds_n for m in r.moments if m.t_s <= shown.stop_s + 0.03) < 100
    # While it slows the string halves and the nut whirls three and a half times as often.
    stop = _stop(PAGE)
    assert f"{100 * then.free_m:.1f} {100 * stop.free_m:.1f}" == "23.5 11.5"
    assert f"{then.spin_rad_s / math.tau:.1f} {stop.spin_rad_s / math.tau:.1f}" == "3.3 11.6"


def test_most_of_the_energy_becomes_heat_at_the_pencil() -> None:
    shown = _shown(PAGE)
    assert f"{shown.given_j:.2f} {shown.heat_j:.2f} {shown.nut_j:.2f} {shown.nut_m_s:.1f}" == "1.38 0.99 0.36 8.4"
    assert f"{100 * shown.heat_j / shown.given_j:.0f}" == "71"
    assert 0 < shown.air_j < 0.04
    assert f"{0.3 * engine.G:.3f} {shown.deepest_m:.3f}" == "2.943 0.470"


@pytest.mark.parametrize(
    "setup", [PAGE, STRAIGHT, SLIPPERY, TRIAL, Setup(100, 30, 0.3, 4, 0.6), Setup(600, 45, 0.8, 20, 0.2)]
)
def test_the_energy_adds_up(setup: Setup) -> None:
    shown = _shown(setup)
    spent = shown.nut_j + shown.mug_j + shown.heat_j + shown.air_j
    assert spent == pytest.approx(shown.given_j, rel=1e-5)


def test_neither_whirl_nor_friction_will_do_alone() -> None:
    straight = _shown(STRAIGHT)
    assert (straight.ending, straight.stop_s, straight.brake_s) == ("floor", None, None)
    assert f"{straight.end_s:.2f} {straight.turns:.1f}" == "0.37 0.5"
    slippery, r = _shown(SLIPPERY), run(SLIPPERY)
    assert f"{54 - 100 * slippery.deepest_m:.0f} {slippery.pull_weights:.0f} {slippery.grip:g}" == "1 716 1"
    assert slippery.heat_j == 0 and slippery.alone_turns is None
    assert r.stop is not None
    assert f"{100 * min(m.drop_m for m in r.moments[r.stop :]):.0f}" == "7"
    assert slippery.ending == "pencil"


def test_a_heavier_mug_sinks_further_but_not_much() -> None:
    drops = [_shown(replace(PAGE, mug_g=g)) for g in (100, 200, 300, 400, 500, 600)]
    assert {d.ending for d in drops} == {"held"}
    assert all(a.deepest_m < b.deepest_m for a, b in pairwise(drops))
    assert f"{100 * drops[0].deepest_m:.0f} {100 * drops[-1].deepest_m:.0f}" == "38 50"


def test_the_nuts_mere_weight_holds_from_1_6_turns() -> None:
    alone = _shown(PAGE).alone_turns
    assert alone is not None and f"{alone:.1f}" == "1.6"
    assert engine.NUT_KG * math.exp(0.34 * math.tau * alone) == pytest.approx(0.3)
    assert f"{math.exp(0.34 * math.tau):.1f}" == "8.5"


def test_the_run_agrees_with_what_was_measured() -> None:
    trial = _shown(TRIAL)
    assert trial.stop_s is not None and f"{trial.deepest_m:.2f} {trial.stop_s:.2f}" == "0.38 0.39"


def test_a_plain_stepping_in_x_and_y_gives_the_same_run() -> None:
    """The nut in x and y, the string a stiff spring, the pencil a point, no friction and no air: another way to the same."""
    nut, mug, g, spring, dt = 0.01, 0.3, engine.G, 4e5, 1e-6
    x, y, vx, vy, drop, sink = -0.6, 0.0, 0.0, 0.0, 0.0, 0.0
    for _ in range(round(0.3 / dt)):
        long = math.hypot(x, y)
        pull = max(0.0, spring * (long + drop - 0.6))
        vx += -pull * x / long / nut * dt
        vy += (-pull * y / long / nut - g) * dt
        sink += (g - pull / mug) * dt
        x, y, drop = x + vx * dt, y + vy * dt, drop + sink * dt
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(engine, "BODY_AIR", 0.0)
        patch.setattr(engine, "STRING_AIR", 0.0)
        # A pencil as thin as a point, past the page's bounds.
        thin = replace(SLIPPERY)
        object.__setattr__(thin, "rod_mm", 1e-6)
        then = at(run(thin), 0.3)
    assert then.drop_m == pytest.approx(drop, rel=1e-3)
    assert then.free_m == pytest.approx(math.hypot(x, y), rel=1e-3)


def test_finer_steps_change_nothing_one_sees(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = [_shown(s) for s in (PAGE, SLIPPERY, TRIAL)]
    monkeypatch.setattr(engine, "STEP_S", engine.STEP_S / 4)
    monkeypatch.setattr(engine, "STEP_RAD", engine.STEP_RAD / 4)
    for before, s in zip(coarse, (PAGE, SLIPPERY, TRIAL), strict=True):
        after = _shown(s)
        assert after.ending == before.ending
        assert (after.deepest_m, after.end_s) == pytest.approx((before.deepest_m, before.end_s), rel=1e-4)


@pytest.mark.parametrize(
    ("setup", "ending"),
    [
        (PAGE, "held"),
        (STRAIGHT, "floor"),
        (SLIPPERY, "pencil"),
        (Setup(100, 30, 0.3, 4, 0.6), "loose"),
        (Setup(100, 20, 0.8, 4, 0.34), "time"),
    ],
)
def test_every_ending_has_a_setting(setup: Setup, ending: str) -> None:
    r = run(setup)
    assert r.ending == ending
    assert all(a.t_s < b.t_s for a, b in pairwise(r.moments))
    assert r.moments[-1].t_s <= engine.LONGEST_S + 1e-9
    assert all(m.free_m >= engine.NEAR_M - 1e-6 for m in r.moments)


def test_a_moment_lies_between_two_steps() -> None:
    r = run(PAGE)
    assert at(r, -1) == r.moments[0]
    assert at(r, 9) == r.moments[-1]
    a, b = r.moments[100], r.moments[101]
    assert at(r, (a.t_s + b.t_s) / 2).drop_m == pytest.approx((a.drop_m + b.drop_m) / 2)
    with pytest.raises(ValueError, match="t_s must be a number"):
        at(r, math.nan)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"mug_g": 99}, "mug_g must be 100 to 600"),
        ({"below_deg": 91}, "below_deg must be 0 to 90"),
        ({"string_m": 0.2}, "string_m must be 0.3 to 0.8"),
        ({"rod_mm": 21}, "rod_mm must be 4 to 20"),
        ({"mu": math.nan}, "mu must be 0 to 0.6"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    words = _words(code)
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("at", "string"): ["300", "10"],
        ("sweet", "both"): ["0.3", "11.3", "2.73", "31", "30", "0.35", "47", "7", "61", "7.2"],
        ("sweet", "slippery"): ["1", "716", "7", "0.37"],
        ("sweet", "heavier"): ["100", "38", "600", "50"],
        ("model", "pirouette_numbers"): ["23.5", "11.5", "3.3", "11.6"],
        ("model", "capstan_numbers"): ["0.34", "8.5", "1.6"],
        ("model", "energy_numbers"): ["1.38", "0.99", "71", "0.36", "8.4"],
        ("model", "measured"): ["100", "10", "0.37", "0.40", "0.38", "0.39", "0.34"],
        ("computed", "solved"): ["1", "4"],
        ("play", "mug_g_hint"): ["10"],
        ("play", "mu_hint"): ["0.34", "0"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("loopingpendulum")
    assert [r.key for r in shown] == ["drop", "stop", "wound", "straight", "alone", "energy"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["0.37", "0.38", "5.49", "0.448", "1.59", "1.38"]
