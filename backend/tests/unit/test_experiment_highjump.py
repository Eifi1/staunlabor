"""Backwards over the bar (``fosbury_flop.py``): every figure the page's prose states, the flight's turn against its angular
momentum, the clear height against a finer look at the same flight, the ways a jump fails, and the refusals.

What was measured on real jumpers stands here as its source prints it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import highjump as checks
from staunlabor.domain.experiments import fosbury_flop as engine

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Jump()
BOARD = engine.Jump(bend_deg=0.0, knee_deg=0.0)
#: The means of the successful attempts in the final of 2018 (Nicholson and others 2024): the centre's peak, the bar, the pelvis, m;
#: upwards at take-off, m/s; how far the centre rose, m.
MEASURED = {"peak": 2.33, "bar": 2.25, "pelvis": 2.47, "up": 4.62, "rise": 0.97}
#: How much more effective the flop is over the bar than the dive straddle, m (Dapena 2002).
OVER_STRADDLE_M = (0.05, 0.07)


def _over(**change: float) -> float:
    return engine.figures(replace(PAGE, **change)).over_m


def _bar(height: float) -> float:
    """The highest bar in whole centimetres, as the page gives it."""
    return math.floor(100 * height) / 100


def test_the_page_s_jump_clears_2_31_m_with_the_centre_at_2_32() -> None:
    f = engine.figures(PAGE)
    assert round(f.peak_m, 2) == 2.32
    assert _bar(f.clear_m) == 2.31
    assert round(-100 * f.over_m) == 1
    assert f.cleared
    assert f.hit_s is None
    assert round(100 * f.hips_m) == 14
    assert round(f.turn_deg_s, -1) == 200
    assert round(-f.start_s, 2) == 0.45
    # The rise that was measured.
    assert round(f.peak_m - engine.TAKEOFF_M, 2) == MEASURED["rise"]


def test_straight_as_a_board_the_same_leap_clears_11_cm_less_and_upright_1_24_m() -> None:
    f = engine.figures(PAGE)
    assert _bar(f.board_m) == 2.20
    assert round(100 * (f.clear_m - f.board_m)) == 11
    assert f.board_m == engine.figures(replace(BOARD, unbend_s=0.3)).clear_m
    assert round(100 * (f.peak_m - f.board_m)) == 12
    assert _bar(f.upright_m) == 1.24


def test_a_board_needs_four_point_six_metres_a_second_for_the_same_bar() -> None:
    clear = _bar(engine.figures(PAGE).clear_m)
    assert (
        engine.figures(replace(BOARD, speed_m_s=4.55)).clear_m
        < clear
        < engine.figures(replace(BOARD, speed_m_s=4.6)).clear_m
    )


def test_more_bend_brings_ever_less_and_beyond_80_degrees_nothing() -> None:
    clear = [round(-100 * _over(bend_deg=bend)) for bend in (0.0, 40.0, 60.0, 80.0, 100.0)]
    assert clear == [8, 3, 2, 1, 1]
    # Both curves of the trick fall a little again at the very end.
    for knee in (0.0, 70.0):
        assert _over(knee_deg=knee, bend_deg=100.0) < _over(knee_deg=knee, bend_deg=90.0)
    assert _over(bend_deg=100.0) < _over(bend_deg=80.0)
    # The hips keep rising over the centre.
    hips = [engine.figures(replace(PAGE, bend_deg=bend)).hips_m for bend in (0.0, 40.0, 80.0, 100.0)]
    assert hips == sorted(hips)


def test_folding_too_early_sits_on_the_bar_and_too_late_hits_it_with_the_heels() -> None:
    early, late = engine.figures(replace(PAGE, unbend_s=-0.1)), engine.figures(replace(PAGE, unbend_s=0.3))
    assert (early.part, late.part) == (4, 7)
    assert [round(-100 * f.over_m) for f in (early, late)] == [25, 24]
    # Against the page's jump: what beginning at the wrong moment costs.
    assert [round(100 * (_over() - f.over_m)) for f in (early, late)] == [24, 23]
    assert not early.cleared
    assert not late.cleared
    for good in (0.05, 0.1, 0.15):
        assert _over(unbend_s=good) == pytest.approx(_over(), abs=0.001)
    for bad in (0.0, 0.2):
        assert round(-100 * _over(unbend_s=bad)) == 7


def test_with_a_low_leap_the_centre_passes_1_cm_below_the_bar() -> None:
    f = engine.figures(replace(PAGE, speed_m_s=3.4))
    assert round(100 * f.over_m) == 1
    assert f.clear_m > f.peak_m


def test_the_measured_jumpers_centre_peaked_8_cm_above_the_bar_and_14_below_the_pelvis() -> None:
    assert round(100 * (MEASURED["peak"] - MEASURED["bar"])) == 8
    assert round(100 * (MEASURED["pelvis"] - MEASURED["peak"])) == 14
    # The paper's speed upwards would lift the centre by 1.09 m; the page's own is chosen for the measured rise.
    assert round(MEASURED["up"] ** 2 / (2 * G), 2) == 1.09


def test_the_flop_s_lead_over_the_straddle_is_less_than_the_bend_brings_here() -> None:
    f = engine.figures(PAGE)
    assert f.clear_m - f.board_m > max(OVER_STRADDLE_M)


def test_at_least_18_percent_of_the_body_are_always_below_the_bar() -> None:
    f = engine.figures(PAGE)
    moments = [f.start_s + k * (f.end_s - f.start_s) / 1000 for k in range(1001)]
    least = min(engine.pose(PAGE, f.turns, t).below for t in moments)
    assert round(100 * least) == 18


@pytest.mark.parametrize("jump", [PAGE, replace(PAGE, unbend_s=-0.2), engine.Jump(100.0, 100.0, 0.3, 4.8, 20.0, 260.0)])
def test_the_angular_momentum_stays_the_same_all_the_way(jump) -> None:
    f = engine.figures(jump)
    times = [f.start_s * (1 - k / engine.RISE_STEPS) for k in range(engine.RISE_STEPS + 1)]
    times += [engine.AFTER_S * k / engine.FALL_STEPS for k in range(1, engine.FALL_STEPS + 1)]
    assert f.turns[0] == pytest.approx(math.pi / 2, abs=1e-12)
    assert f.turns[engine.RISE_STEPS] == pytest.approx(0, abs=1e-12)

    def pieces(k: int) -> list[tuple[float, float, float, float, float]]:
        """Every piece in the room: mass, place, turn, radius of gyration."""
        body, turn = engine._body(*engine._bends(jump, times[k])), f.turns[k]
        c, s = math.cos(turn), math.sin(turn)
        return [(m, x * c - y * s, x * s + y * c, own + turn, r) for m, x, y, own, r in body.pieces]

    momenta = []
    for k in range(1, len(times)):
        a, b = pieces(k - 1), pieces(k)
        turned = sum(
            m * (x * y2 - y * x2 + r * r * (w2 - w)) for (m, x, y, w, r), (_, x2, y2, w2, _) in zip(a, b, strict=True)
        )
        momenta.append(turned / (times[k] - times[k - 1]))
    assert max(momenta) < 0
    assert max(momenta) - min(momenta) < 0.01 * abs(min(momenta))


def test_the_clear_height_holds_in_a_look_at_moments_between_the_steps() -> None:
    f = engine.figures(PAGE)
    lowest = math.inf
    for k in range(9000):
        t = f.start_s + k * (engine.AFTER_S - f.start_s) / 9000
        back = engine.pose(PAGE, f.turns, t).back
        for (x, y), (x2, y2) in itertools.pairwise(back):
            if (x < 0) != (x2 < 0):
                lowest = min(lowest, y + x / (x - x2) * (y2 - y))
    assert lowest == pytest.approx(f.clear_m, abs=1e-3)


def test_the_first_touch_comes_when_the_first_place_below_the_bar_passes() -> None:
    f = engine.figures(replace(PAGE, bar_cm=245.0))
    assert f.hit_s is not None
    assert f.start_s < f.hit_s < f.worst_s


def test_the_body_reaches_12_cm_below_the_hips() -> None:
    assert engine.HALF_THICK_M[4] == 0.12


def test_the_table_s_masses_make_a_whole_body() -> None:
    assert sum(engine.SHARES_PCT) + engine.ARM_PCT == pytest.approx(100, abs=1e-9)


def test_every_check_holds() -> None:
    for case in checks.CASES:
        expected = case.expected()
        assert abs(case.measured() - expected) <= case.tolerance * abs(expected), case.key


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"bend_deg": 101.0}, "body bends"),
        ({"knee_deg": -1.0}, "knees bend"),
        ({"unbend_s": 0.31}, "0.2 s before"),
        ({"speed_m_s": 3.3}, "3.4 to 4.8"),
        ({"speed_m_s": math.nan}, "3.4 to 4.8"),
        ({"peak_cm": 21.0}, "at most 20 cm"),
        ({"bar_cm": 149.0}, "150 to 260"),
    ],
)
def test_refuses_a_jump_out_of_bounds(change, says) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("t", [-0.5, 0.61, math.nan])
def test_refuses_a_moment_outside_the_flight(t) -> None:
    with pytest.raises(ValueError, match="between take-off"):
        engine.pose(PAGE, engine.figures(PAGE).turns, t)
