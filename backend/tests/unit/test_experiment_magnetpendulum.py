"""Which magnet wins (the page ``magnetpendulum``): the figures its texts state, the ways of the balls against finer steps, the
three-fold symmetry of the magnets, what "caught" means, the balls that balance, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import magnet_pendulum as engine
from staunlabor.domain.experiments.magnet_pendulum import Figures, Setup, at, figures, path, run, winner

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/magnetpendulum"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
A, B, C = 0, 1, 2
#: Motter and others 2013, Fig. 4(c): the slopes they write beside their four rows of points, from the coarsest to the finest.
PAPER_THETA = (0.70, 0.85, 0.86, 0.87)
#: The page's precision: so many starts over a square of twice this half width, cm, moved by each of these, mm.
STARTS, SQUARE_CM, NUDGES_MM = 400, 20.0, (10.0, 1.0, 0.1, 0.01)


def _shown(s: Setup) -> Figures:
    return figures(s, run(s))


def _doubtful(damping: float) -> list[int]:
    """How many of the starts end elsewhere when moved to the left or the right by each of `NUDGES_MM`, 3 cm over the magnets."""
    counts = [0] * len(NUDGES_MM)
    for i in range(1, STARTS + 1):
        x, y = (SQUARE_CM / engine.CM * (2 * (i * step % 1) - 1) for step in engine.SPREAD)
        ends = winner(x, y, damping, 0.3)
        for k, nudge in enumerate(NUDGES_MM):
            e = nudge / 10 / engine.CM
            counts[k] += any(winner(x + side, y, damping, 0.3) != ends for side in (-e, e))
    return counts


def test_the_page_starts_with_the_papers_numbers() -> None:
    assert astuple(PAGE) == (12, 5.6, 0.2, 3, 1)
    assert (engine.OMEGA, PAGE.damping, PAGE.height_cm / engine.CM) == (0.5, 0.2, 0.3)
    assert f"{engine.TAU_S:.3f} {math.tau / engine.OMEGA * engine.TAU_S:.2f}" == "0.226 2.84"
    # The magnets stand a unit from each other, 0.577 from the middle.
    for (x, y), (p, q) in ((engine.MAGNETS[i], engine.MAGNETS[j]) for i, j in ((A, B), (B, C), (C, A))):
        assert math.hypot(x - p, y - q) == pytest.approx(1)
        assert f"{math.hypot(x, y):.3f}" == "0.577"


def test_a_magnet_pulls_sideways_with_at_most_0_86_of_the_weight() -> None:
    most = max(s / (s * s + 0.09) ** 1.5 for s in (k / 1000 for k in range(1, 2000)))
    metres_s2 = most * engine.SPACING_M / engine.TAU_S**2
    assert f"{metres_s2 / engine.G:.2f}" == "0.86"


def test_a_millimetre_to_the_side_ends_above_another_magnet() -> None:
    shown = _shown(PAGE)
    assert (shown.winner, shown.twin) == (A, B)
    assert shown.caught_s and shown.rest_s and shown.parted_s
    assert f"{shown.caught_s:.1f} {shown.rest_s:.1f} {shown.parted_s:.1f}" == "2.3 10.0 2.0"
    assert shown.changes == 6
    tenth = _shown(replace(PAGE, nudge_mm=0.1))
    assert (tenth.winner, tenth.twin) == (A, A)


def test_the_ball_rests_five_millimetres_inside_its_magnet() -> None:
    shown = _shown(PAGE)
    assert f"{100 * engine.SPACING_M / math.sqrt(3) - shown.rest_cm:.1f}" == "0.5"
    last = run(PAGE)[0].moments[-1]
    assert abs(last.y_cm) < 0.001 and last.x_cm > 5


def test_a_caught_ball_never_leaves_and_its_energy_only_falls() -> None:
    for start in ((12, 5.6), (-17.3, 9.9), (3.3, -19.1), (-10, -40)):
        ball = path(*start, 0.2, 3.0)
        assert ball.caught_s is not None and ball.winner is not None
        place = engine.MAGNETS[ball.winner]
        for m in ball.moments:
            if m.t_s >= ball.caught_s:
                assert engine._nearest(m.x_cm / 10, m.y_cm / 10) == ball.winner
                assert math.hypot(m.x_cm / 10 - place[0], m.y_cm / 10 - place[1]) < 0.7
        speed = engine.CM / engine.TAU_S
        energies = [
            engine._energy(m.x_cm / 10, m.y_cm / 10, m.vx_cm_s / speed, m.vy_cm_s / speed, 0.09) for m in ball.moments
        ]
        assert all(b <= a + 1e-7 for a, b in pairwise(energies))


def test_the_map_agrees_with_the_whole_way() -> None:
    for x, y in ((12.0, 5.6), (12.1, 5.6), (-17.3, 9.9), (5.0, 1.0), (-10.0, 0.0)):
        assert winner(x / 10, y / 10, 0.2, 0.3) == path(x, y, 0.2, 3.0).winner


def test_the_three_magnets_are_alike() -> None:
    """A third of a turn sends A's start to C's: away from the borders the magnet turns with it."""
    cos, sin = -0.5, math.sqrt(3) / 2
    turned = {A: C, C: B, B: A}
    for x, y in ((0.5, 0.1), (0.9, 0.05), (-0.4, 0.9), (-1.0, -4.0)):
        ends = winner(x, y, 0.2, 0.3)
        assert ends is not None
        assert winner(cos * x - sin * y, sin * x + cos * y, 0.2, 0.3) == turned[ends]


def test_finer_steps_send_the_pages_balls_to_the_same_magnets(monkeypatch: pytest.MonkeyPatch) -> None:
    setups = (PAGE, replace(PAGE, nudge_mm=0.1), Setup(5, 1), Setup(-10, -40))
    before = [_shown(s) for s in setups]
    monkeypatch.setattr(engine, "STEP", engine.STEP / 4)
    for one, s in zip(before, setups, strict=True):
        finer = _shown(s)
        assert (finer.winner, finer.twin) == (one.winner, one.twin)
        assert finer.caught_s == pytest.approx(one.caught_s, abs=0.02)


def test_a_ball_can_balance_between_two_magnets() -> None:
    between = _shown(Setup(-10, 0))
    assert (between.winner, between.caught_s, between.rest_s, between.half_s) == (None, None, None, None)
    assert f"{between.rest_cm:.2f}" == "0.77"
    middle = _shown(Setup(0, 0))
    assert middle.winner is None and middle.rest_cm == 0 and middle.twin is not None
    assert middle.parted_s is not None
    # A thousandth of a millimetre beside the line is enough.
    assert winner(-1.0, 1e-4, 0.2, 0.3) is not None
    both = _shown(Setup(-0.1, 0))
    assert (both.winner, both.twin) == (None, None)


def test_higher_up_the_middle_becomes_a_fourth_place() -> None:
    def pulled_out(d: float) -> bool:
        return engine._pulls(1e-4, 0.0, 0.0, 0.0, 0.0, d * d)[0] > 0

    assert pulled_out(0.25) and pulled_out(0.3) and pulled_out(0.35)
    assert not pulled_out(0.4)


def test_the_shares_of_doubtful_starts() -> None:
    counts = _doubtful(0.2)
    assert [100 * n / STARTS for n in counts] == [79, 41.75, 11.5, 2.5]
    # Ten times as exact leaves more than a quarter of the doubts, not a tenth: θ under 1, as in the paper.
    theta = math.log10(counts[1] / counts[2])
    assert 0.5 < theta < PAPER_THETA[0] < min(PAPER_THETA[1:])


def test_friction_makes_the_pendulum_more_predictable() -> None:
    millimetre = NUDGES_MM.index(1.0)
    assert 100 * _doubtful(0.4)[millimetre] / STARTS == 9.5
    assert 100 * _doubtful(0.15)[millimetre] / STARTS == 59.25


def test_a_moment_lies_between_two_steps() -> None:
    ball = run(PAGE)[0]
    assert at(ball, -1) == ball.moments[0]
    assert at(ball, 99) == ball.moments[-1]
    a, b = ball.moments[100], ball.moments[101]
    between = at(ball, (a.t_s + b.t_s) / 2)
    assert between.x_cm == pytest.approx((a.x_cm + b.x_cm) / 2, abs=0.05)
    assert at(ball, a.t_s) == a
    with pytest.raises(ValueError, match="t_s must be a number"):
        at(ball, math.nan)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"x_cm": 41}, "x_cm must be -40 to 40"),
        ({"y_cm": math.nan}, "y_cm must be -40 to 40"),
        ({"damping": 0.1}, "damping must be 0.15 to 0.4"),
        ({"height_cm": 4}, "height_cm must be 2.5 to 3.5"),
        ({"nudge_mm": 0}, "nudge_mm must be 0.01 to 10"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["magnetpendulum"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("model", "pulls"): ["1", "2.0", "2", "0.1"],
        ("model", "caught"): ["2.3", "1", "10.0", "5"],
        ("model", "smooth"): ["1", "0.1", "41.8", "11.5", "2013", "0.70", "0.85", "0.87"],
        ("computed", "units"): ["0.5", "0.2", "0.3", "10", "2", "3", "0.86"],
        ("computed", "time"): ["0.226", "2.84"],
        ("sweet", "price"): ["400", "1", "79", "41.8", "0.1", "11.5", "0.01", "2.5"],
        ("sweet", "friction"): ["0.4", "1", "9.5", "0.15", "59.3"],
        ("play", "caption_share"): ["400", "40"],
        ("play", "parted"): ["2"],
        ("play", "damping_hint"): ["0.2"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("magnetpendulum")
    assert [r.key for r in shown] == ["settle", "band", "three", "half", "rest", "balance"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["21.2", "1", "3", "0.782", "5.28", "0.77"]
