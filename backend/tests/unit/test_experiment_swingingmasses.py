"""The light weight holds up the heavy one (the page ``swingingmasses``): the figures its texts state, the run against a plain stepping of
the two bodies in x and y with a stiff string, the energy, every ending, the balance, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import swinging_atwood as engine
from staunlabor.domain.experiments.swinging_atwood import Figures, Moment, Setup, at, balance, figures, run

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/swingingmasses"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
HANGING = Setup(angle_deg=0)
ONE_PATH = Setup(heavy_g=166.5)
LOOPS = Setup(heavy_g=239.4)
#: Pujol and others (arXiv:0912.5168): the ball and its two counterweights, g; the start of their Fig. 9; how long it shows, s; the
#: times between its largest angles, s.
BALL_G, LIGHTER_G, HEAVIER_G = 118.0, 180.0, 350.0
MEASURED = Setup(152.5, 87.0, 0.484)
SHOWN_S = 8.0
SWINGS_S = (1.125, 1.119, 1.114, 1.110, 1.156, 1.133, 1.063)


def _shown(s: Setup) -> Figures:
    return figures(s, run(s))


def _stills(s: Setup) -> list[Moment]:
    """The heavy weight's standstills after the start, to the nearest step."""
    return [b for a, b in pairwise(run(s).moments) if a.sink_m_s * b.sink_m_s < 0]


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["swingingmasses"]
    return words


def test_the_page_starts_with_160_g_against_100_g_held_out_level() -> None:
    assert astuple(PAGE) == (160, 90, 0.5)
    assert engine.LIGHT_G == 100


def test_hanging_still_the_heavy_weight_falls_and_pulls_the_light_one_up() -> None:
    shown = _shown(HANGING)
    assert run(HANGING).ending == "pulley"
    assert f"{shown.end_s:.2f} {shown.end_s:.3f} {shown.hanging_s:.2f}" == "0.64 0.637 0.64"
    assert f"{engine.G * 60 / 260:.2f}" == "2.26"
    assert f"{shown.most_pull:.2f} {shown.mean_pull:.2f}" == "1.23 1.23"
    # The tile's time holds for every setting.
    for s in (Setup(110, 0, 0.7), Setup(400, 0, 0.3)):
        assert _shown(replace(s, angle_deg=0)).end_s == pytest.approx(
            _shown(replace(s, angle_deg=90)).hanging_s, rel=1e-5
        )


def test_the_first_swing_goes_as_the_trick_tells_it() -> None:
    r = run(PAGE)
    assert f"{r.moments[0].pull:.2f}" == "0.62"
    passes = next(m for m in r.moments if m.pull > 1.6)
    assert 0.19 < passes.t_s < 0.195
    fastest = max((m for m in r.moments if m.t_s < 0.5), key=lambda m: m.sink_m_s)
    assert fastest.t_s == pytest.approx(passes.t_s, abs=2 * engine.STEP_S)
    lowest, highest = _stills(PAGE)[:2]
    assert f"{lowest.t_s:.2f} {100 * (0.5 - lowest.string_m):.0f} {lowest.pull:.1f}" == "0.32 17 3.5"
    assert abs(math.degrees(lowest.angle_rad)) < 5
    assert f"{highest.t_s:.2f} {100 * (highest.string_m - 0.5):.0f}" == "0.67 3"


def test_the_heavy_weight_stays_between_18_cm_below_and_5_cm_above_its_start() -> None:
    shown = _shown(PAGE)
    assert run(PAGE).ending == "time" and shown.end_s == pytest.approx(15)
    assert f"{100 * shown.deepest_m:.0f} {100 * shown.highest_m:.0f} {shown.most_pull:.1f}" == "18 5 3.6"


@pytest.mark.parametrize("setup", [PAGE, ONE_PATH, LOOPS, Setup(200), Setup(140, 120, 0.3), Setup(110, 20)])
def test_on_average_the_string_pulls_as_hard_as_the_heavy_one_weighs(setup: Setup) -> None:
    assert _shown(setup).mean_pull == pytest.approx(setup.heavy_g / 100, rel=2e-3)


@pytest.mark.parametrize("setup", [PAGE, HANGING, LOOPS, Setup(400), Setup(110, 120, 0.7), Setup(300, 120)])
def test_the_string_is_never_slack_and_the_energy_stays(setup: Setup) -> None:
    ratio = setup.heavy_g / 100
    moments = run(setup).moments
    assert min(m.pull for m in moments) > 0

    def energy(m: Moment) -> float:
        across = m.string_m * m.spin_rad_s
        height = m.string_m * (ratio - math.cos(m.angle_rad))
        return ((ratio + 1) * m.sink_m_s**2 + across**2) / 2 + engine.G * height

    for m in moments[:: len(moments) // 50]:
        assert energy(m) == pytest.approx(energy(moments[0]), abs=1e-5)
        formula = ratio / (ratio + 1) * (1 + math.cos(m.angle_rad) + m.string_m * m.spin_rad_s**2 / engine.G)
        assert m.pull == pytest.approx(formula)


def test_the_wider_the_swing_the_heavier_the_weight_in_balance() -> None:
    assert [f"{100 * balance(a):.0f}" for a in (0, 20, 45, 90, 120)] == ["100", "103", "116", "167", "214"]
    every = [balance(a) for a in range(0, 121, 10)]
    assert all(a < b for a, b in pairwise(every))
    # The trick's chart ends at 220 g.
    assert every[-1] < 2.2
    # The rule for small swings: 162 g at 90°.
    assert f"{100 * (1 + (math.pi / 2) ** 2 / 4):.0f}" == "162"
    assert f"{math.radians(20):.3f} {math.radians(20) ** 2 / 4:.3f} {balance(20):.3f}" == "0.349 0.030 1.031"


def test_in_balance_the_light_weight_keeps_to_one_path_and_otherwise_it_wanders() -> None:
    def turns(s: Setup) -> list[float]:
        return [b.string_m for a, b in pairwise(run(s).moments) if a.spin_rad_s * b.spin_rad_s < 0]

    assert max(abs(r - 0.5) for r in turns(ONE_PATH)) < 5e-4
    assert max(abs(r - 0.5) for r in turns(PAGE)) > 0.02
    # Often it holds all the same.
    assert {run(Setup(g)).ending for g in (145, 155, 160, 175, 190, 200)} == {"time"}


def test_the_loops_close_after_5_8_seconds() -> None:
    first = max((m for m in run(LOOPS).moments if 1 < m.t_s < 7), key=lambda m: m.angle_rad)
    assert f"{first.t_s:.1f} {first.string_m:.3f} {math.degrees(first.angle_rad):.1f}" == "5.8 0.500 90.0"


def test_a_heavier_weight_brings_the_light_one_nearer_and_is_thrown_back() -> None:
    double = _shown(Setup(200))
    assert run(Setup(200)).ending == "time"
    assert f"{50 - 100 * double.deepest_m:.0f} {double.most_pull:.0f}" == "10 14"
    assert run(Setup(400)).ending == "pulley"
    assert f"{_shown(Setup(400)).end_s:.1f}" == "2.3"


def test_longer_string_gives_the_same_path_larger_and_slower() -> None:
    short, long = run(replace(PAGE, string_m=0.35)), run(replace(PAGE, string_m=0.7))
    for t in (0.3, 1.1, 4.0):
        a, b = at(short, t), at(long, t * math.sqrt(2))
        assert (b.string_m / 2, b.angle_rad) == pytest.approx((a.string_m, a.angle_rad), abs=1e-4)


def test_the_machine_that_was_built_swung_faster_than_the_model() -> None:
    assert f"{LIGHTER_G / BALL_G:.3f}" == "1.525" and MEASURED.heavy_g == pytest.approx(100 * 1.525)
    assert 2.9 < HEAVIER_G / BALL_G < 3
    r = run(MEASURED)
    assert r.moments[-1].t_s > SHOWN_S
    back = next(b.t_s for a, b in pairwise(r.moments) if a.spin_rad_s > 0 >= b.spin_rad_s)
    assert f"{back:.2f}" == "1.35"
    assert f"{min(SWINGS_S):.1f} {max(SWINGS_S):.1f}" == "1.1 1.2"


def test_a_plain_stepping_in_x_and_y_gives_the_same_run() -> None:
    """The light weight in x and y, the string a stiff spring over two points: another way to the same."""
    light, heavy, g, spring, dt = 0.1, 0.16, engine.G, 4e5, 2e-6
    x, y, vx, vy, sunk, sink = -0.5, 0.0, 0.0, 0.0, 0.0, 0.0
    for _ in range(round(0.6 / dt)):
        long = math.hypot(x, y)
        pull = max(0.0, spring * (long + sunk - 0.5))
        vx += -pull * x / long / light * dt
        vy += (-pull * y / long / light - g) * dt
        sink += (g - pull / heavy) * dt
        x, y, sunk = x + vx * dt, y + vy * dt, sunk + sink * dt
    then = at(run(PAGE), 0.6)
    assert then.string_m == pytest.approx(math.hypot(x, y), rel=1e-3)
    assert then.angle_rad == pytest.approx(math.atan2(-x, -y), rel=1e-3)


def test_finer_steps_change_nothing_one_sees(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = (PAGE, LOOPS, Setup(400))
    coarse = [at(run(s), 6.0) for s in settings]
    monkeypatch.setattr(engine, "STEP_S", engine.STEP_S / 4)
    monkeypatch.setattr(engine, "STEP_RAD", engine.STEP_RAD / 4)
    for before, s in zip(coarse, settings, strict=True):
        after = at(run(s), 6.0)
        assert (after.string_m, after.angle_rad) == pytest.approx((before.string_m, before.angle_rad), abs=1e-3)


@pytest.mark.parametrize(
    ("setup", "ending"),
    [
        (PAGE, "time"),
        (HANGING, "pulley"),
        (Setup(160, 45), "pulley"),
        (Setup(120), "top"),
        (Setup(110, 120, 0.7), "top"),
    ],
)
def test_every_ending_has_a_setting(setup: Setup, ending: str) -> None:
    r = run(setup)
    assert r.ending == ending
    assert all(a.t_s < b.t_s for a, b in pairwise(r.moments))
    assert r.moments[-1].t_s <= engine.LONGEST_S + 1e-9
    nearest, furthest = engine.NEAR_M - 1e-4, engine.ROPE_M - engine.TOP_M + 1e-4
    assert all(nearest <= m.string_m <= furthest for m in r.moments)


def test_a_moment_lies_between_two_steps() -> None:
    r = run(PAGE)
    assert at(r, -1) == r.moments[0]
    assert at(r, 99) == r.moments[-1]
    a, b = r.moments[100], r.moments[101]
    assert at(r, (a.t_s + b.t_s) / 2).pull == pytest.approx((a.pull + b.pull) / 2)
    with pytest.raises(ValueError, match="t_s must be a number"):
        at(r, math.nan)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"heavy_g": 109}, "heavy_g must be 110 to 400"),
        ({"angle_deg": 121}, "angle_deg must be 0 to 120"),
        ({"string_m": math.nan}, "string_m must be 0.3 to 0.7"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)
    with pytest.raises(ValueError, match="angle_deg must be 0 to 120"):
        balance(-1)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    words = _words(code)
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("at", "string"): ["160", "100"],
        ("sweet", "numbers"): ["0.62", "0.19", "1.6", "3.5", "0.32", "17", "0.67", "3"],
        ("sweet", "wider"): ["100", "20", "103", "45", "116", "90", "167", "120", "214"],
        ("sweet", "balance_caption"): ["100", "90"],
        ("model", "hanging"): ["1784", "160", "100", "2.26", "0.64"],
        ("model", "pull_numbers"): ["160", "100", "90", "0.62", "1.23", "1.6"],
        ("model", "small"): ["90", "162", "167"],
        ("model", "close"): ["200", "10", "14", "400", "2.3"],
        ("model", "paths"): ["166.5", "90", "239.4", "5.8"],
        ("model", "measured"): ["8", "118", "180", "1.1", "1.2", "1.35"],
        ("computed", "solved"): ["2", "4", "10", "15"],
        ("play", "heavy_g_hint"): ["100"],
        ("play", "angle_deg_hint"): ["0", "90"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("swingingmasses")
    assert [r.key for r in shown] == ["hanging", "one_path", "loops", "taut", "mean", "small"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.4g}" for r in shown] == ["0.6375", "1.665", "0.5", "1.231", "1.6", "1.03"]
