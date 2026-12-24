"""The ball in the tower (``tuned_mass_damper.py``): the figures its page, its
checks and its docs state, the steady swing against a solution of the two
equations written out here, the best tuning against Den Hartog's and against
Nishihara and Asami's exact one, the gusts against an integral, and the live
swing against the steady one."""

from __future__ import annotations

import cmath
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.experiments import tuned_mass_damper as e

LOCALE = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/de-CH.json"

#: What the texts quote of Taipei 101 and model nothing by. English Wikipedia, "Taipei 101": the tower's
#: height and the ball's width, m, its upper floor, "up to 40%", 1 m on 8 August 2015.
TOWER_M, BALL_M, FLOOR, UP_TO, RECORD_M = 508, 5.5, 92, 0.40, 1.0
#: ESC2016-603: the tower's beat in the typhoon, "up to 7%" slower.
SLOWER = 0.07
#: English Wikipedia, "Millennium Bridge, London": viscous dampers and tuned masses fitted.
VISCOUS, TUNED = 37, 52

PAGE = e.Setup()
BARE = replace(PAGE, ball_t=0.0)
#: The page's ball with exactly the best ropes and pistons.
BEST = replace(PAGE, rope_m=e.rope_for(e.best_tuning(0.01)), damping=e.best_damping(0.01))


def _solved(s: e.Setup, g: float) -> tuple[complex, complex]:
    """The tower's sway and the ball's swing in it, from the 2 × 2 system in
    SI units by Cramer's rule, nothing of the engine's but the setup."""
    m1, m2 = e.HOUSE_T * 1e3, s.ball_t * 1e3
    w1 = 2 * math.pi * 0.15
    w = g * w1
    k1, k2 = m1 * w1**2, m2 * 9.80665 / s.rope_m
    c1 = 2 * s.own * m1 * w1
    c2 = 2 * s.damping * math.sqrt(k2 * m2)
    z2 = k2 + 1j * w * c2
    a, b, d = k1 + 1j * w * c1 + z2 - m1 * w**2, -z2, z2 - m2 * w**2
    det = a * d - b * b
    x1, x2 = k1 * d / det, k1 * z2 / det
    return x1, x2 - x1


def test_the_page_s_tower_and_ball_are_the_sources_figures() -> None:
    # 0.15 Hz: "about 6.7 s"; 660 t are 0.24 % of 275,000 t.
    assert round(1 / e.HOUSE_HZ, 1) == 6.7
    assert round(e.BALL_T / e.BUILDING_SHARE) == 275_000
    # A beam clamped at its foot swings with a quarter of its mass, measured at its tip: 68,750 t; the page takes 66,000.
    beta = 1.8751040687
    sigma = (math.cosh(beta) + math.cos(beta)) / (math.sinh(beta) + math.sin(beta))

    def shape(x: float) -> float:
        return math.cosh(beta * x) - math.cos(beta * x) - sigma * (math.sinh(beta * x) - math.sin(beta * x))

    n = 2000
    mean = sum((shape((i + 0.5) / n) / shape(1.0)) ** 2 for i in range(n)) / n
    assert mean == pytest.approx(0.25, rel=1e-5)
    assert round(e.HOUSE_T / 275_000, 2) == 0.24
    assert e.mass_ratio(PAGE) == pytest.approx(0.01)


def test_the_ball_quiets_the_page_s_tower_from_50_to_10_cm() -> None:
    f = e.figures(PAGE)
    assert f.bare_cm == pytest.approx(50.0)
    assert round(f.house_cm, 1) == 9.8  # type: ignore[arg-type]
    assert round(f.swing_cm) == 81  # type: ignore[arg-type]
    assert round(f.behind_deg) == 92  # type: ignore[arg-type]
    assert round(f.taken, 2) == 0.80  # type: ignore[arg-type]
    assert round(f.worst_cm, 1) == 11.6 and round(f.worst_s, 1) == 7.0  # type: ignore[arg-type]
    assert round(f.ball_s, 1) == 6.7
    assert round(f.best_rope_m, 2) == 11.26  # type: ignore[arg-type]
    assert round(f.best_damping, 3) == 0.061  # type: ignore[arg-type]


def test_the_sources_figures_fit_the_model_and_the_texts() -> None:
    # A steel ball of 5.5 m, 7.85 t/m³, weighs what the source says.
    assert math.pi / 6 * BALL_M**3 * 7.85 == pytest.approx(e.BALL_T, rel=0.05)
    # The model's gusts, 44 % less, are near the "up to 40 %", and the record swing beyond the page's 81 cm.
    assert 1 - e.gust_share(PAGE) == pytest.approx(UP_TO, abs=0.05)
    assert 100 * RECORD_M > 81
    # A tower 7 % slower is off the ball's beat by more than the best tuning's 1 %.
    assert 1 - e.best_tuning(0.01) < SLOWER
    # The German page says what the sources say.
    texts = json.loads(LOCALE.read_text(encoding="utf8"))["experiments"]["damper"]
    for figure in (f"{TOWER_M} m", f"{FLOOR}. Stock", f"{BALL_M} m"):
        assert figure in texts["at"]["ball"]
    assert f"bis zu {100 * UP_TO:.0f} %" in texts["model"]["gusts"]
    assert f"{RECORD_M:.0f} m weit" in texts["model"]["real"] and f"{100 * SLOWER:.0f} %" in texts["model"]["real"]
    assert f"{VISCOUS} zähe" in texts["model"]["elsewhere"] and f"{TUNED} mit" in texts["model"]["elsewhere"]


def test_the_ball_is_a_quarter_behind_only_in_the_tower_s_beat() -> None:
    behind = {s: e.figures(replace(PAGE, wind_s=s)).behind_deg for s in (PAGE.wind_s, 7.0)}
    assert behind[PAGE.wind_s] == pytest.approx(90, abs=3)
    assert behind[7.0] == pytest.approx(50, abs=1)


def test_out_of_tune_or_badly_braked_the_ball_helps_little() -> None:
    # Ropes of 20 m: the ball takes 9.0 s, and the worst wind still sways the tower 41 cm.
    slow = e.figures(replace(PAGE, rope_m=20.0))
    assert round(slow.ball_s, 1) == 9.0 and round(slow.worst_cm) == 41  # type: ignore[arg-type]
    # A fifth longer than the best: 24 or 25 cm, twice the best.
    assert e.figures(replace(BEST, rope_m=1.2 * BEST.rope_m)).worst_cm == pytest.approx(24.55, abs=0.01)
    # No pistons: 2 cm at the tower's own beat, 53 cm at 7.0 s, more than without a ball.
    free = e.figures(replace(PAGE, damping=0.0))
    assert round(free.house_cm, 1) == 2.0 and round(free.worst_cm) == 53  # type: ignore[arg-type]
    assert round(free.worst_s, 1) == 7.0  # type: ignore[arg-type]
    assert free.taken == 0 and free.behind_deg == pytest.approx(180)
    # Ten times the best damping, nearly jammed: 35 cm.
    assert round(e.figures(replace(PAGE, damping=0.6)).worst_cm) == 35  # type: ignore[arg-type]


def test_five_times_the_ball_halves_what_is_left() -> None:
    big = replace(PAGE, ball_t=3300.0, rope_m=e.rope_for(e.best_tuning(0.05)), damping=e.best_damping(0.05))
    assert round(e.figures(big).worst_cm, 1) == 5.9  # type: ignore[arg-type]
    assert round(e.figures(big).best_rope_m, 1) == 12.2  # type: ignore[arg-type]


@pytest.mark.parametrize("g", [0.5, 0.9, 0.96, 1.0, 1.03, 1.7])
@pytest.mark.parametrize(
    "s", [PAGE, BEST, replace(PAGE, ball_t=3300.0, rope_m=6.0, damping=0.4, own=0.03), replace(PAGE, own=0.0)]
)
def test_the_steady_swing_solves_the_two_equations(s: e.Setup, g: float) -> None:
    both = e.answers(s, g)
    assert both is not None
    x, r = _solved(s, g)
    assert both[0] == pytest.approx(x, rel=1e-9)
    assert both[1] - both[0] == pytest.approx(r, rel=1e-9)


@pytest.mark.parametrize("mu", [0.002, 0.01, 0.05])
def test_every_curve_goes_through_two_points_equally_high_at_the_best_ropes(mu: float) -> None:
    f = e.best_tuning(mu)
    s = replace(PAGE, ball_t=mu * e.HOUSE_T, rope_m=e.rope_for(f), own=0.0)
    for g in e.fixed_points(mu, f):
        for damping in (0.0, 0.05, 0.3, 0.6):
            assert e.sway(replace(s, damping=damping), g) == pytest.approx(math.sqrt(1 + 2 / mu), rel=1e-9)
    # With other ropes they are still common to all, but no longer equally high.
    off = replace(s, rope_m=e.rope_for(0.9 * f))
    low, high = e.fixed_points(mu, 0.9 * f)
    heights = [e.sway(replace(off, damping=0.1), g) for g in (low, high)]
    assert heights == pytest.approx([e.sway(replace(off, damping=0.5), g) for g in (low, high)])
    assert heights[1] != pytest.approx(heights[0], rel=0.1)


def test_the_trick_s_numbers() -> None:
    # A tower without damping of its own, a ball of one hundredth: the points at 0.959 and 1.030, 14.2 times the lean.
    assert [round(g, 3) for g in e.fixed_points(0.01, e.best_tuning(0.01))] == [0.959, 1.030]
    assert round(math.sqrt(1 + 2 / 0.01), 1) == 14.2
    peak = e.worst(replace(BEST, own=0.0))
    assert peak is not None and peak[1] == pytest.approx(14.18, abs=0.01)


@pytest.mark.parametrize("mu", [0.01, 0.05])
def test_the_simple_rules_are_nearly_the_exact_optimum(mu: float) -> None:
    # Nishihara and Asami as Habib et al. (arXiv:1604.03868, Eq. 2) write them.
    root = math.sqrt(4 + 3 * mu)
    f = (
        2
        / (1 + mu)
        * math.sqrt(2 * (16 + 23 * mu + 9 * mu**2 + 2 * (2 + mu) * root) / (3 * (64 + 80 * mu + 27 * mu**2)))
    )
    zeta = math.sqrt((8 + 9 * mu - 4 * root) / (1 + mu)) / 4
    assert e.best_tuning(mu) == pytest.approx(f, rel=1e-3)
    assert e.best_damping(mu) == pytest.approx(zeta, rel=1e-2)
    s = replace(PAGE, ball_t=mu * e.HOUSE_T, own=0.0)
    exact = e.worst(replace(s, rope_m=e.rope_for(f), damping=zeta))
    simple = e.worst(replace(s, rope_m=e.rope_for(e.best_tuning(mu)), damping=e.best_damping(mu)))
    assert exact is not None and simple is not None
    assert exact[1] <= simple[1] < 1.001 * exact[1]


def test_the_worst_beat_is_found_among_all(  # a sweep a hundred times finer, thin peaks included
) -> None:
    for s in (PAGE, BARE, replace(PAGE, rope_m=5.0, damping=0.001), replace(PAGE, damping=0.6), replace(PAGE, own=0.0)):
        peak = e.worst(s)
        assert peak is not None
        seen = max(e.sway(s, 0.4 + i * 5e-5) or 0 for i in range(32_001))
        assert seen <= peak[1] * (1 + 1e-9)
        assert peak[1] == pytest.approx(seen, rel=0.01)
    assert e.worst(replace(PAGE, own=0.0, damping=0.0)) is None
    assert e.worst(replace(BARE, own=0.0)) is None


def test_gusts_sway_the_tower_44_percent_less() -> None:
    assert round(1 - e.gust_share(PAGE), 2) == 0.44  # type: ignore[operator]
    assert e.gust_share(BARE) == 1
    # Without pistons nothing eats the ball's swing: gusts sway the tower as far as without a ball.
    assert e.gust_share(replace(PAGE, damping=0.0)) == pytest.approx(1)
    assert e.gust_share(replace(PAGE, own=0.0)) is None
    for s in (PAGE, replace(PAGE, ball_t=3300.0, rope_m=9.0, damping=0.2, own=0.03)):
        n, top = 200_000, 60.0
        square = sum((e.sway(s, (i + 0.5) * top / n) or 0) ** 2 for i in range(n)) * top / n
        assert e.gust_share(s) == pytest.approx(math.sqrt(square * 4 * s.own / math.pi), rel=1e-4)


def test_free_pistons_in_the_wind_s_beat_hold_the_tower_still() -> None:
    s = replace(PAGE, own=0.0, damping=0.0, rope_m=e.rope_for(1.0))
    f = e.figures(s)
    assert f.house_cm == pytest.approx(0, abs=1e-9)
    assert f.swing_cm == pytest.approx(100.0)
    assert round(s.rope_m, 2) == 11.04


def test_the_live_swing_keeps_to_the_steady_one_and_settles_on_it() -> None:
    for s in (PAGE, BARE, replace(PAGE, wind_s=8.0, rope_m=15.0, damping=0.3)):
        start = e.steady(s)
        assert start is not None
        after = e.step(s, start, 3 * s.wind_s)
        assert after[:4] == pytest.approx(start[:4], abs=1e-6)
        assert after[4] == pytest.approx(6 * math.pi)
    settled = e.step(PAGE, e.REST, 600.0)
    lean = cmath.exp(1j * settled[4])
    x, r = _solved(PAGE, 1.0)
    assert settled[0] == pytest.approx((x * lean).imag, abs=1e-3)
    assert settled[1] == pytest.approx((r * lean).imag, abs=1e-2)
    assert e.steady(replace(BARE, own=0.0)) is None


def test_a_minute_after_the_ball_is_hung_the_tower_sways_10_cm() -> None:
    y = e.steady(BARE)
    assert y is not None
    y = e.step(PAGE, y, 8 * PAGE.wind_s)
    widest = 0.0
    for _ in range(50):
        y = e.step(PAGE, y, PAGE.wind_s / 50)
        widest = max(widest, abs(y[0]))
    assert 9 * PAGE.wind_s == pytest.approx(60)
    assert 9.5 < widest < 10.5


def test_the_ball_pulls_the_tower_towards_where_it_hangs() -> None:
    # The pull per mass, ω₂²·r + 2ζ₂ω₂·r', is ω² times the ball's place in space.
    s = PAGE
    y = e.steady(s)
    assert y is not None
    w, w2 = 2 * math.pi / s.wind_s, 2 * math.pi * e.HOUSE_HZ * e.tuning(s)
    for _ in range(7):
        y = e.step(s, y, 0.9)
        pull = w2**2 * y[1] + 2 * s.damping * w2 * y[3]
        assert pull == pytest.approx(w**2 * (y[0] + y[1]), abs=1e-6)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"ball_t": -1.0}, "3300 t"),
        ({"ball_t": math.nan}, "3300 t"),
        ({"rope_m": 1.0}, "2 to 30 m"),
        ({"damping": 0.7}, "to 0.6"),
        ({"own": 0.06}, "to 0.05"),
        ({"wind_s": 2.0}, "3 to 15 s"),
    ],
)
def test_it_refuses_what_lies_outside(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        e.Setup(**change)


def test_it_refuses_an_endless_run() -> None:
    with pytest.raises(ValueError, match="an hour"):
        e.step(PAGE, e.REST, 3601.0)


def test_the_ball_pulls_the_tower_with_the_weight_of_48_tonnes() -> None:
    both = e.answers(PAGE, 1.0)
    assert both is not None
    place_m = abs(both[1]) * e.LEAN_CM / 100
    pull_n = PAGE.ball_t * 1000 * (2 * math.pi * e.HOUSE_HZ) ** 2 * place_m
    assert round(pull_n, -4) == 470_000
    assert round(pull_n / 9.80665 / 1000) == 48
