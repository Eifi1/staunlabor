"""The golf ball with dents (``golf_ball_drag.py``): the two crises, the coefficients, the two flights,
every figure the page's text states, the bounds and the refusals, and the checks."""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import golf_ball_drag as golf

PAGE = golf.Shot()
WOMEN = golf.Shot(speed_m_s=62.59, launch_deg=13.2, spin_rpm=2611.0)
KMH = 3.6
#: Davies's 0.08 lb at 105 feet a second, in SI.
DAVIES_N = 0.08 * 4.4482216152605
DAVIES_M_S = 105 * 0.3048


def test_the_pages_stroke_carries_227_m_with_dents_and_100_m_smooth():
    f = golf.figures(PAGE)
    assert f"{f.dimpled_carry_m:.0f} {f.smooth_carry_m:.0f} {100 * f.share:.0f}" == "227 100 44"
    dimpled = golf.fly(PAGE, "dimpled")
    assert f"{dimpled.moments[-1].t_s:.0f}" == "7"
    assert f"{PAGE.speed_m_s * KMH:.0f} {WOMEN.speed_m_s * KMH:.0f}" == "269 225"


def test_the_women_s_drive_carries_193_m():
    assert f"{golf.fly(WOMEN, 'dimpled').carry_m:.0f}" == "193"


def test_at_launch_the_air_brakes_one_ball_with_3_4_weights_and_the_other_with_5_4():
    f = golf.figures(PAGE)
    assert f"{f.dimpled_drag:.2f} {f.smooth_drag:.2f}" == "0.31 0.50"
    assert f"{f.dimpled_drag_weights:.1f} {f.smooth_drag_weights:.1f} {f.dimpled_lift_weights:.1f}" == "3.4 5.4 2.1"
    assert round(f.reynolds, -3) == 218_000


def test_the_lift_is_worth_more_than_the_smaller_drag():
    still = replace(PAGE, spin_rpm=0.0)
    dimpled, smooth = golf.fly(still, "dimpled").carry_m, golf.fly(still, "smooth").carry_m
    assert f"{dimpled:.0f} {smooth:.0f}" == "124 100"
    assert golf.figures(PAGE).dimpled_carry_m - dimpled > 4 * (dimpled - smooth)
    # Without spin neither ball has any lift, whatever the smooth one is granted.
    assert golf.fly(replace(still, smooth_lift="same"), "smooth") == golf.fly(still, "smooth")


def test_with_the_same_lift_the_smooth_ball_gets_155_m_far():
    f = golf.figures(replace(PAGE, smooth_lift="same"))
    assert f"{f.smooth_carry_m:.0f} {100 * f.share:.0f}" == "155 68"


def test_the_drag_falls_at_62_km_h_with_dents_and_at_456_smooth():
    assert f"{golf.critical_speed_m_s('dimpled') * KMH:.0f}" == "62"
    assert f"{golf.critical_speed_m_s('smooth') * KMH:.0f}" == "456"
    for skin, after in (("smooth", 0.2), ("dimpled", None)):
        v = golf.critical_speed_m_s(skin)  # type: ignore[arg-type]
        assert golf.drag_coefficient(skin, v * 0.999, 0.0) == 0.5  # type: ignore[arg-type]
        fallen = golf.drag_coefficient(skin, v * 1.001, 0.0)  # type: ignore[arg-type]
        assert fallen < 0.3 if after is None else fallen == after


def test_the_pages_flight_is_never_slower_than_88_km_h_and_its_drag_stays_near_0_3():
    flight = golf.fly(PAGE, "dimpled")
    assert 88 < flight.slowest_m_s * KMH < 89
    drags = [golf.drag_coefficient("dimpled", m.speed_m_s, m.spin_rad_s) for m in flight.moments]
    assert min(drags) > 0.255 and max(drags) < 0.32
    factors = [golf.spin_factor(m.speed_m_s, m.spin_rad_s) for m in flight.moments]
    assert f"{min(factors):.2f} {max(factors):.2f}" == "0.08 0.21"
    assert f"{flight.moments[-1].spin_rad_s * 30 / math.pi:.0f}" == "2145"
    # The start lies above the fit's Reynolds numbers for a moment; the rest of the flight within.
    reynolds = [m.speed_m_s * golf.BALL_M / golf.AIR_M2_S for m in flight.moments]
    assert reynolds[0] > golf.FIT_TO and min(reynolds) > golf.FIT_FROM
    assert sum(re > golf.FIT_TO for re in reynolds) < 0.02 * len(reynolds)


def test_every_flight_within_the_bounds_lies_between_the_two_crises_and_lands():
    for speed in golf.SPEED_M_S:
        for launch in golf.LAUNCH_DEG:
            for spin in (0.0, 1000.0, 2500.0, 4000.0):
                for lift in ("none", "same"):
                    shot = golf.Shot(speed, launch, spin, lift)  # type: ignore[arg-type]
                    smooth, dimpled = golf.fly(shot, "smooth"), golf.fly(shot, "dimpled")
                    assert dimpled.slowest_m_s > golf.critical_speed_m_s("dimpled")
                    assert max(m.speed_m_s for m in smooth.moments) < golf.critical_speed_m_s("smooth")
                    assert abs(smooth.moments[-1].z_m) < 1e-6 and abs(dimpled.moments[-1].z_m) < 1e-6
                    # The status line's words hold everywhere: the smooth ball lands first.
                    assert smooth.carry_m < dimpled.carry_m


def test_twice_the_spin_gives_a_third_more_lift():
    ratio = golf.lift_coefficient("dimpled", 60.0, 400.0) / golf.lift_coefficient("dimpled", 60.0, 200.0)
    assert ratio == pytest.approx(2**0.4) and 1.3 < ratio < 1.34
    assert golf.lift_coefficient("smooth", 60.0, 400.0) == 0.0


def test_davies_measured_a_quarter_less_drag_than_the_page_takes(monkeypatch: pytest.MonkeyPatch):
    ours = golf.drag_n("smooth", DAVIES_M_S, 0.0)
    assert f"{DAVIES_N:.2f} {ours:.2f}" == "0.36 0.45"
    assert ours / DAVIES_N == pytest.approx(1.25, abs=0.02)
    assert f"{DAVIES_M_S * KMH:.0f}" == "115"
    monkeypatch.setattr(golf, "BEFORE", 0.5 * DAVIES_N / ours)
    f = golf.figures(PAGE)
    assert f"{f.smooth_carry_m:.0f} {100 * f.share:.0f}" == "111 49"


def test_a_finer_step_moves_no_landing(monkeypatch: pytest.MonkeyPatch):
    coarse = [golf.fly(PAGE, skin).carry_m for skin in ("smooth", "dimpled")]  # type: ignore[arg-type]
    monkeypatch.setattr(golf, "STEP_S", 0.001)
    fine = [golf.fly(PAGE, skin).carry_m for skin in ("smooth", "dimpled")]  # type: ignore[arg-type]
    assert coarse == pytest.approx(fine, abs=1e-5)


def test_the_source_s_figures_the_page_states():
    assert golf.SMOOTH_CRITICAL == 370_000 and golf.DIMPLED_CRITICAL == 50_000
    assert golf.OTHER_DIMPLES_CRITICAL == 80_000 and golf.DENTS == (300, 500)
    # Davies's finding covers the page's stroke and every one its sliders allow.
    assert PAGE.spin_rpm < golf.SPIN_RPM[1] < golf.DAVIES_DOWN_RPM == 5000
    assert golf.SMOOTH_LEAVES_DEG == 87 and golf.DIMPLED_LEAVES_DEG == (105 + 110) / 2
    assert golf.BALL_KG == 0.04593 and golf.BALL_M == 0.04267
    assert golf.STEP_S == 0.01
    # A dent of 0.010 inch.
    assert f"{0.010 * 25.4:.2f}" == "0.25"


def test_what_is_out_of_bounds_is_refused():
    for change, words in (
        ({"speed_m_s": 39.9}, "40 to 80 m/s"),
        ({"speed_m_s": math.nan}, "40 to 80 m/s"),
        ({"launch_deg": 20.1}, "5 to 20 degrees"),
        ({"spin_rpm": -1.0}, "0 to 4000 turns"),
        ({"smooth_lift": "half"}, "no lift or"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold(check_results: Callable[[str], tuple[checks.Result, ...]]):
    found = {r.key: r for r in check_results("golfball")}
    assert list(found) == ["men", "women", "half", "tunnel", "decay", "steps"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["steps"]
    assert f"{100 * found['men'].deviation:.0f} {100 * found['women'].deviation:.0f}" == "9 3"
    assert f"{found['half'].measured:.2f}" == "0.44"
    assert f"{found['steps'].expected:.1f}" == "327.1"
    assert f"{100 * 1.609344:.0f}" == "161"
