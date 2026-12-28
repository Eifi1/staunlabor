"""The lasso lies flat in the air (the page ``trickroping``): the figures its texts state, the two loops a hand's speed can hold and
which of them stays, what the rope's mass and length change, the time loop's way, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flat_loop_lasso as engine
from staunlabor.domain.experiments.flat_loop_lasso import Lasso, advance, balance, balance_hz, loop

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/trickroping"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Lasso()
LASSOS = [
    PAGE,
    Lasso(hand_hz=1.9),
    Lasso(hand_hz=2.5),
    Lasso(rope_m=8),
    Lasso(rope_m=3, hand_hz=3.5),
    Lasso(rope_m=8, hand_hz=3.5),
]


def test_the_page_starts_with_a_beginners_rope_at_two_turns_a_second() -> None:
    assert astuple(PAGE) == (4.6, 60, 2, 0.6)
    assert (engine.GRAVITY, engine.PACE_S, engine.SHUT_SHARE, engine.STEP_S) == (9.81, 0.5, 0.1, 0.005)


def test_the_open_loop_has_the_figures_the_page_states() -> None:
    held = balance(PAGE)
    assert f"{100 * held.tipping_share:.0f} {100 * held.open_share:.0f}" == "56 81"
    shown = loop(PAGE, held.open_share)
    assert f"{2 * shown.radius_m:.2f} {shown.angle_deg:.0f}" == "1.19 43"
    # The spoke is between a fifth and a quarter of the circumference.
    assert 1 / 5 < shown.spoke_m / (math.tau * shown.radius_m) < 1 / 4
    fast = Lasso(hand_hz=2.5)
    assert f"{100 * balance(fast).open_share:.0f} {loop(fast, balance(fast).open_share).angle_deg:.0f}" == "85 63"


def test_a_longer_rope_needs_a_slower_hand() -> None:
    assert f"{balance(PAGE).least_hz:.2f} {balance(Lasso(rope_m=8)).least_hz:.2f}" == "1.86 1.41"
    assert f"{100 * balance(PAGE).least_share:.0f}" == "72"
    for rope_m in (1, 3, 4.6, 8):
        # The page's formula: 8.0 times the root of g/S, over 2π.
        least = balance(Lasso(rope_m=rope_m)).least_hz
        assert f"{math.tau * least * math.sqrt(rope_m / engine.GRAVITY):.1f}" == "8.0"


@pytest.mark.parametrize("lasso", LASSOS)
def test_the_two_pulls_are_equal_at_both_sizes_and_nowhere_else(lasso: Lasso) -> None:
    held = balance(lasso)
    for share in (held.tipping_share, held.open_share):
        shown = loop(lasso, share)
        assert shown.spin_n == pytest.approx(shown.carry_n, rel=1e-9)
        assert balance_hz(lasso.rope_m, share) == pytest.approx(lasso.hand_hz)
    for step in range(16, 86):
        shown = loop(lasso, step / 100)
        assert (shown.spin_n > shown.carry_n) == (held.tipping_share < step / 100 < held.open_share)


@pytest.mark.parametrize("lasso", LASSOS)
def test_the_loop_and_its_spoke_make_the_whole_rope(lasso: Lasso) -> None:
    shown = loop(lasso, 0.7)
    assert math.tau * shown.radius_m + shown.spoke_m == pytest.approx(lasso.rope_m)
    assert shown.radius_m / shown.spoke_m == pytest.approx(math.sin(math.radians(shown.angle_deg)))
    assert math.hypot(shown.radius_m, shown.drop_m) == pytest.approx(shown.spoke_m)
    # Tully and McDonald's (3): the spoke's upward pull carries the loop and the eye.
    sine, density = math.sin(math.radians(shown.angle_deg)), lasso.gram_per_m / 1000
    weight = (math.tau + sine) * density * shown.radius_m * 9.81
    assert shown.carry_n * math.cos(math.radians(shown.angle_deg)) == pytest.approx(weight)


def test_the_ropes_mass_changes_only_the_pull() -> None:
    heavy = replace(PAGE, gram_per_m=150)
    assert balance(heavy) == balance(PAGE)
    assert advance(heavy, 0.6, 1) == advance(PAGE, 0.6, 1)
    assert loop(heavy, 0.7).spin_n == pytest.approx(2.5 * loop(PAGE, 0.7).spin_n)


def test_a_loop_begun_above_the_edge_opens_and_one_below_falls_shut() -> None:
    held = balance(PAGE)
    for share in (held.tipping_share + 0.01, 0.6, 0.75, 0.86):
        assert advance(PAGE, share, 20) == pytest.approx(held.open_share, abs=1e-6)
    for share in (0.45, held.tipping_share - 0.01):
        assert advance(PAGE, share, 20) == engine.SHUT_SHARE


def test_a_hand_too_slow_holds_no_loop() -> None:
    slow = Lasso(hand_hz=1.85)
    assert (balance(slow).tipping_share, balance(slow).open_share) == (0, 0)
    assert balance(slow).least_hz > 1.85
    assert advance(slow, 0.86, 60) == engine.SHUT_SHARE


def test_the_two_sizes_meet_at_the_slowest_hand() -> None:
    held = balance(replace(PAGE, hand_hz=balance(PAGE).least_hz * (1 + 1e-9)))
    assert held.tipping_share == pytest.approx(held.least_share, abs=1e-3)
    assert held.open_share == pytest.approx(held.least_share, abs=1e-3)


def test_faster_opens_the_loop_wider_and_lowers_the_edge() -> None:
    held = [balance(replace(PAGE, hand_hz=hz)) for hz in (1.9, 2, 2.5, 3, 3.5)]
    assert [h.open_share for h in held] == sorted(h.open_share for h in held)
    assert [h.tipping_share for h in held] == sorted((h.tipping_share for h in held), reverse=True)


def test_the_time_loop_agrees_with_much_smaller_steps_and_does_not_mind_the_frames() -> None:
    share = 0.6
    for _ in range(20_000):
        shown = loop(PAGE, share)
        share += 1e-4 * share / engine.PACE_S * (shown.spin_n - shown.carry_n) / (shown.spin_n + shown.carry_n)
    assert advance(PAGE, 0.6, 2) == pytest.approx(share, abs=1e-4)
    framed = 0.6
    for _ in range(120):
        framed = advance(PAGE, framed, 1 / 60)
    assert framed == pytest.approx(advance(PAGE, 0.6, 2), abs=1e-8)
    assert advance(PAGE, 0.6, 0) == 0.6


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rope_m": 0.9}, "rope_m must be 1 to 8"),
        ({"gram_per_m": math.nan}, "gram_per_m must be 5 to 500"),
        ({"hand_hz": 3.6}, "hand_hz must be 0.5 to 3.5"),
        ({"start_share": 0.87}, "start_share must be 0.15 to 0.86"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)


def test_a_spoke_cannot_lie_level_and_time_does_not_run_back() -> None:
    for share in (0, 0.87, math.nan):
        with pytest.raises(ValueError, match="leave the spoke sloping"):
            loop(PAGE, share)
        with pytest.raises(ValueError, match="leave the spoke sloping"):
            balance_hz(4.6, share)
    for seconds in (-0.1, 61, math.inf):
        with pytest.raises(ValueError, match="seconds must be 0 to 60"):
            advance(PAGE, 0.6, seconds)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["trickroping"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("model", "least"): ["8.0"],
        ("model", "numbers"): ["4.6", "1.86", "8", "1.41", "2", "81", "1.19", "43", "2.5", "85", "63"],
        ("model", "tilt"): ["45", "7"],
        ("computed", "way"): ["0.5"],
        ("computed", "steps"): ["5", "10"],
        ("sweet", "twice"): ["2", "4.6"],
        ("sweet", "caption"): ["56", "81"],
        ("sweet", "large"): ["1.86", "72"],
        ("sweet", "ropers"): ["4.6", "45", "70", "75"],
    }
    for (part, key), figures in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {figure.replace(".", point) for figure in figures} == found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("trickroping")
    assert [r.key for r in shown] == ["radius", "pull", "tilt", "spoke", "share", "slowest"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["0.614", "3.57", "7", "0.225", "0.725", "1.86"]
    assert f"{shown[0].setting['rope_m']:.2f}" == "4.73"
    # Every case's loop, set up on the page, stays open.
    for r in shown:
        lasso = Lasso(**{name: float(value) for name, value in r.setting.items()})
        assert lasso.start_share > balance(lasso).tipping_share > 0, r.key
