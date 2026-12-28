"""The load hangs still (the page ``craneload``): the figures its texts state, the closed forms against a full pendulum stepped under a
trolley, what is left by the wait, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import input_shaping as engine
from staunlabor.domain.experiments.input_shaping import Setup, at, figures, left_share

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/craneload"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
HALF_S = figures(PAGE).half_s
IN_TIME = replace(PAGE, wait_s=HALF_S)
#: What the sources measured. K. Sorensen, W. Singhose and S. Dickerson (IFAC 2005), Section 4.2: "the amplitudes of the oscillations are
#: reduced to less than 20% of the unshaped amplitudes". J. Vaughan, A. Karajgikar and W. Singhose, "A Study of Crane Operator
#: Performance Comparing PD-Control and Input Shaping" (American Control Conference 2011), Section V: "Twelve novice operators", "The
#: crane suspension cable length was set to approximately 5.5m", "(37s vs. 140s)", "average completion time to 32s".
MEASURED = {"left_pct": 20, "novices": 12, "rope_m": 5.5, "by_hand_s": 140, "shaped_s": 32}


def _full_pendulum(s: Setup) -> float:
    """How far the load of a real pendulum, ``θ'' = −(g/L)·sin θ``, gets from its trolley after the last push, m."""
    # The wait is a whole number of steps, or a push would come a little off its time.
    dt = s.wait_s / round(s.wait_s / 5e-4)
    pushes = [(k * s.wait_s, a * s.speed_m_s) for k, a in enumerate(engine.SHARES[s.pushes - 1])]
    f = figures(s)
    theta, spin, most = 0.0, 0.0, 0.0
    for step in range(round(f.end_s / dt)):
        t = step * dt
        while pushes and t >= pushes[0][0] - dt / 2:
            spin -= pushes.pop(0)[1] * math.cos(theta) / s.rope_m
        spin -= engine.G / s.rope_m * math.sin(theta) * dt / 2
        theta += spin * dt
        spin -= engine.G / s.rope_m * math.sin(theta) * dt / 2
        if not pushes and t > f.last_s + dt:
            most = max(most, s.rope_m * abs(math.sin(theta)))
    return most


def test_half_a_swing_depends_on_the_rope_alone() -> None:
    assert [f"{figures(replace(PAGE, rope_m=m)).half_s:.2f}" for m in (5.5, 12)] == ["2.35", "3.47"]
    assert figures(replace(PAGE, rope_m=12)).half_s == pytest.approx(2 * figures(replace(PAGE, rope_m=3)).half_s)
    assert f"{HALF_S:.3f} {HALF_S / 2:.2f}" == "2.352 1.18"


def test_after_one_push_the_load_swings_112_cm_to_each_side() -> None:
    one = replace(PAGE, pushes=1)
    shown = figures(one)
    assert shown.share == 1
    assert f"{shown.one_go_m:.2f} {shown.one_go_m / 1.5:.4f} {shown.lean_deg:.1f}" == "1.12 0.7488 11.8"
    # Backwards first, then forwards; the load, still at first, is under its trolley again at twice its speed.
    assert at(one, HALF_S / 2).ahead_m == pytest.approx(-shown.one_go_m)
    assert at(one, 1.5 * HALF_S).ahead_m == pytest.approx(shown.one_go_m)
    assert at(one, 0).load_m_s == 0
    assert at(one, HALF_S).load_m_s == pytest.approx(3)


def test_two_halves_half_a_swing_apart_leave_nothing() -> None:
    shown = figures(IN_TIME)
    assert shown.left_m == pytest.approx(0, abs=1e-12)
    assert at(IN_TIME, 1).trolley_m_s == 0.75
    before, after = at(IN_TIME, HALF_S - 1e-9), at(IN_TIME, HALF_S)
    assert (before.load_m_s, after.trolley_m_s) == pytest.approx((1.5, 1.5))
    for t in (HALF_S, 3.0, 5.5, 14.0):
        now = at(IN_TIME, t)
        assert now.ahead_m == pytest.approx(0, abs=1e-12)
        assert now.load_m_s == pytest.approx(1.5)
    # As the page's button sets it, to a hundredth of a second: less than a centimetre for every rope and speed.
    for rope in range(20, 121):
        s = Setup(rope / 10, 2.0)
        for pushes in (2, 3):
            assert figures(replace(s, pushes=pushes, wait_s=round(figures(s).half_s, 2))).left_m < 0.01


def test_a_wrong_wait_brings_the_swing_back_with_three_pushes_less() -> None:
    assert [f"{100 * left_share(n, 0.5 * wrong):.0f}" for n in (2, 3) for wrong in (0.9, 1.1)] == ["16", "16", "2", "2"]
    assert left_share(2, 0.5 * 1.03) < 0.05 < left_share(2, 0.5 * 1.04)
    assert left_share(3, 0.5 * 1.14) < 0.05 < left_share(3, 0.5 * 1.15)
    three = replace(IN_TIME, pushes=3)
    assert figures(three).last_s == 2 * figures(IN_TIME).last_s
    for swings in (0, 0.1, 0.37, 0.5, 0.93):
        assert left_share(2, swings) == pytest.approx(abs(math.cos(math.pi * swings)), abs=1e-12)
        assert left_share(3, swings) == pytest.approx(math.cos(math.pi * swings) ** 2, abs=1e-12)


def test_the_trolley_arrives_later_by_half_the_wait() -> None:
    for pushes, wait in ((2, 1.0), (2, HALF_S), (3, 1.7)):
        s = replace(PAGE, pushes=pushes, wait_s=wait)
        behind = at(replace(PAGE, pushes=1), 12).trolley_m - at(s, 12).trolley_m
        assert figures(s).later_s == pytest.approx(behind / PAGE.speed_m_s)
    assert f"{figures(IN_TIME).later_s:.2f}" == "1.18"


def test_braking_is_setting_off_backwards() -> None:
    """Seen from the load that rides along quietly, half the speed taken off twice is a trolley that sets off to the rear."""
    omega = math.sqrt(engine.G / PAGE.rope_m)
    q, slip, dt = 0.0, 0.75, 1e-5
    for _ in range(round(HALF_S / dt)):
        slip -= omega**2 * q * dt
        q += slip * dt
    assert (q, slip - -0.75) == pytest.approx((0, 0), abs=1e-3)


def test_the_full_pendulum_agrees() -> None:
    assert _full_pendulum(replace(PAGE, pushes=1)) == pytest.approx(figures(PAGE).one_go_m, rel=0.01)
    assert _full_pendulum(PAGE) == pytest.approx(figures(PAGE).left_m, rel=0.01)
    # The shortest rope and the highest speed swing widest; a wide swing takes a little longer, so a little is left.
    for rope, speed in ((5.5, 1.5), (2, 2), (12, 2), (2, 0.2)):
        s = Setup(rope, speed, 2, figures(Setup(rope, speed)).half_s)
        assert _full_pendulum(s) / figures(s).one_go_m < 0.01


def test_what_is_left_is_the_swing_after_the_last_push() -> None:
    for s in (PAGE, replace(PAGE, pushes=3), Setup(3, 0.7, 2, 2.35), Setup(12, 2, 3, 5)):
        f = figures(s)
        after = [at(s, f.last_s + k / 2000 * f.period_s) for k in range(2001)]
        assert max(abs(m.ahead_m) for m in after) == pytest.approx(f.left_m, rel=1e-5)
        assert f.end_s == pytest.approx(f.last_s + 2.5 * f.period_s)
        assert all(m.ahead_m == pytest.approx(sum(m.parts_m)) and m.made == s.pushes for m in after)


def test_before_the_first_push_everything_stands_still() -> None:
    now = at(PAGE, -1)
    assert (now.made, now.trolley_m, now.trolley_m_s, now.ahead_m, now.load_m_s) == (0, 0, 0, 0, 0)
    with pytest.raises(ValueError, match="t_s must be a number"):
        at(PAGE, math.inf)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"rope_m": 1.9}, "rope_m must be 2 to 12"),
        ({"speed_m_s": 2.1}, r"speed_m_s must be 0\.2 to 2"),
        ({"pushes": 4}, "pushes must be 1, 2 or 3"),
        ({"wait_s": math.nan}, "wait_s must be 0 to 5"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["craneload"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    m = MEASURED
    stated = {
        ("sweet", "speeds"): ["0.75", "1.5"],
        ("sweet", "price"): ["5.5", "1.18"],
        ("model", "half_numbers"): ["5.5", "2.35", "12", "3.47"],
        ("model", "exact"): ["10", "16", "5", "3"],
        ("model", "three"): ["10", "2", "14", "5"],
        ("model", "real"): [str(m[k]) for k in ("left_pct", "rope_m", "by_hand_s", "shaped_s")],
        ("model", "caption"): ["1.0"],
        ("computed", "tested"): ["1"],
        ("play", "hint"): ["5"],
        ("play", "caption"): ["1"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"
    twelve = {
        "de-CH": "zwölf",
        "en": "twelve",
        "es": "doce",
        "fr": "douze",
        "it": "dodici",
        "hu": "tizenkét",
        "zh": "十二",
    }
    assert m["novices"] == 12 and twelve[code] in words["model"]["real"]


def test_the_checks_hold() -> None:
    shown = results("craneload")
    assert [r.key for r in shown] == ["half", "still", "two", "three", "swing", "later"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["2.35", "0", "0.06", "0.29", "1.12", "1.18"]
