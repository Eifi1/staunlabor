"""The gears' engine against the geometry its page states.

Every figure in the page's sentences is asserted here: 18 teeth driving 36, half
as fast and twice as strong; the curved flanks turned against each other point by
point, the ratio the same at every contact; pegs that slow the second wheel to
97.1 % of its average and speed it to 103.3 %, for 17 and 17 teeth 93.9 and
106.5 %; 1.61 pairs of teeth in touch; the rubbing, none at the pitch point and
at most 6.3 mm/s; 36 teeth met by two only, 37 by all; 17 as the fewest teeth;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gear_teeth as g
from staunlabor.domain.experiments import gears_figures

pytestmark = pytest.mark.unit

PAGE = g.Pair()
A = g.PRESSURE


def _behind(teeth: int, radius: float) -> float:
    """How far a flank drawn as a string's end lies behind its pitch point at ``radius``."""
    a = math.acos(g.base_mm(teeth) / radius)
    return (math.tan(a) - a) - (math.tan(A) - A)


def _pushed_by_curves(z1: int, z2: int, turned: float) -> tuple[float, float]:
    """The least turn of the second wheel at which no point of the first's flank
    lies inside the second's tooth: over the flank's radii, by golden section."""
    axis = g.pitch_mm(z1) + g.pitch_mm(z2)

    def needed(radius: float) -> float:
        angle = turned - _behind(z1, radius)
        x, y = radius * math.cos(angle) - axis, radius * math.sin(angle)
        far = math.hypot(x, y)
        if not g.base_mm(z2) <= far <= g.tip_mm(z2) + 1e-9:
            return -math.inf
        return math.pi - _behind(z2, far) - math.atan2(y, x) % (2 * math.pi)

    low, high = g.base_mm(z1) + 1e-9, g.tip_mm(z1)
    grid = [low + (high - low) * i / 4000 for i in range(4001)]
    best = max(range(4001), key=lambda i: needed(grid[i]))
    low, high = grid[max(0, best - 1)], grid[min(4000, best + 1)]
    for _ in range(80):
        a, b = low + (high - low) * 0.382, low + (high - low) * 0.618
        low, high = (a, high) if needed(a) < needed(b) else (low, b)
    return needed((low + high) / 2), (low + high) / 2


def test_eighteen_teeth_drive_thirty_six_half_as_fast_and_twice_as_strong():
    assert (PAGE.teeth_1, PAGE.teeth_2, PAGE.flank, PAGE.passed) == (18, 36, "involute", 0.0)
    f = gears_figures(PAGE)
    assert f.speed_ratio == 0.5 and f.torque_ratio == 2.0
    assert g.MODULE_MM == 4.0 and g.PRESSURE_DEG == 20.0 and g.RPM == 4.0
    assert g.pitch_mm(18) == 36.0 and g.pitch_mm(36) == 72.0
    assert f"{g.base_mm(18):.1f}" == "33.8" and f"{g.base_mm(36):.1f}" == "67.7"


def test_the_curved_flanks_turned_against_each_other_keep_the_ratio_at_every_contact():
    for z1, z2 in ((18, 36), (17, 60), (40, 23)):
        before, after = g.reach_mm(z2), g.reach_mm(z1)
        for share in (0.02, 0.2, 0.4, 0.6, 0.8, 0.98):
            s = -before + share * (before + after)
            turned = s / g.base_mm(z1)
            driven, radius = _pushed_by_curves(z1, z2, turned)
            assert driven == pytest.approx(turned * z1 / z2, abs=1e-9)
            # Where they touch lies on the one line through the pitch point.
            on_line = math.hypot(g.pitch_mm(z1) + s * math.sin(A), s * math.cos(A))
            assert radius == pytest.approx(on_line, abs=1e-3)


def test_the_contact_runs_along_one_straight_line_tangent_to_both_base_circles():
    for i in range(40):
        f = gears_figures(g.Pair(18, 36, "involute", i / 40))
        assert f.pace == f.slowest == f.fastest == 1.0 and f.crossing_mm == 36.0
        assert len(f.contacts) in (1, 2)
        for c in f.contacts:
            assert (c.x_mm - 36.0) * math.cos(A) == pytest.approx(c.y_mm * math.sin(A), abs=1e-12)
    # The line's distance from each axis is the base circle's radius.
    assert 36 * math.cos(A) == g.base_mm(18) and 72 * math.cos(A) == g.base_mm(36)


def test_pegs_slow_the_second_wheel_and_speed_it_up_at_every_tooth():
    f = gears_figures(g.Pair(18, 36, "pegs"))
    assert f"{100 * f.slowest:.1f}" == "97.1" and f"{100 * f.fastest:.1f}" == "103.3"
    small = gears_figures(g.Pair(17, 17, "pegs"))
    assert f"{100 * small.slowest:.1f}" == "93.9" and f"{100 * small.fastest:.1f}" == "106.5"
    # More pegs run more smoothly.
    many = gears_figures(g.Pair(60, 60, "pegs"))
    assert many.fastest - many.slowest < f.fastest - f.slowest < small.fastest - small.slowest
    # The rods' thickness is assumed: 5.6 mm.
    assert pytest.approx(5.6) == g.PEG * g.MODULE_MM


def test_the_pegs_figures_are_the_extremes_over_a_tooth_and_the_ratio_is_the_angle_s_slope():
    for z1, z2 in ((18, 36), (17, 17), (60, 17), (17, 60)):
        steps = 1500
        found = [gears_figures(g.Pair(z1, z2, "pegs", i / steps)) for i in range(steps + 1)]
        assert min(f.pace for f in found) == pytest.approx(found[0].slowest, abs=3e-4)
        assert max(f.pace for f in found) == pytest.approx(found[0].fastest, abs=3e-4)
        assert max(f.slide_mm_s for f in found) == pytest.approx(found[0].most_slide_mm_s, rel=1e-2)
        # The second wheel never turns back, and passes one tooth for one.
        assert all(a.driven < b.driven for a, b in pairwise(found))
        assert found[-1].driven == pytest.approx(1.0, abs=1e-12)
        jumps = 0
        for a, b in pairwise(found):
            slope = (b.driven - a.driven) * steps
            if abs(b.pace - a.pace) > 5e-3:
                jumps += 1
            else:
                assert slope == pytest.approx((a.pace + b.pace) / 2, abs=1e-5)
        assert jumps == 1


def test_no_two_pegs_ever_overlap():
    thick = g.PEG * g.MODULE_MM
    for z1, z2 in ((18, 36), (17, 17), (60, 17), (17, 60), (60, 60)):
        r1, r2, lean = g.pitch_mm(z1), g.pitch_mm(z2), g.peg_lean(g.Pair(z1, z2))
        for i in range(60):
            passed = i / 60
            driven = gears_figures(g.Pair(z1, z2, "pegs", passed)).driven
            for k1 in range(-4, 5):
                for k2 in range(-4, 5):
                    u = (passed + k1) * 2 * math.pi / z1 - lean
                    w = (driven + k2) * 2 * math.pi / z2 + lean
                    apart = math.hypot(
                        r1 + r2 - r2 * math.cos(w) - r1 * math.cos(u), r2 * math.sin(w) - r1 * math.sin(u)
                    )
                    assert apart >= thick - 1e-9


def test_curved_teeth_rub_too_except_at_the_pitch_point():
    at_pitch = gears_figures(PAGE)
    assert at_pitch.slide_mm_s == 0.0
    assert f"{at_pitch.most_slide_mm_s:.1f}" == "6.3"
    assert all(gears_figures(g.Pair(18, 36, "involute", i / 20)).slide_mm_s > 0 for i in range(1, 20))
    # At most the curved ones rub faster than the pegs do.
    assert f"{gears_figures(g.Pair(18, 36, 'pegs')).most_slide_mm_s:.1f}" == "4.0"


def test_one_pair_of_teeth_or_two_are_in_touch_never_none():
    assert f"{gears_figures(PAGE).contact_ratio:.2f}" == "1.61"
    ratios = [gears_figures(g.Pair(a, b)).contact_ratio for a in range(17, 61) for b in range(17, 61)]
    assert min(ratios) > 1.5 and max(ratios) < 1.8


def test_with_36_teeth_the_same_two_meet_every_other_turn_with_37_all():
    assert gears_figures(PAGE).partners == 2
    assert gears_figures(g.Pair(18, 37)).partners == 37
    assert gears_figures(g.Pair(20, 20)).partners == 1
    for z1, z2 in ((18, 36), (18, 37), (24, 42), (60, 17)):
        met = {turn * z1 % z2 for turn in range(z2)}
        assert gears_figures(g.Pair(z1, z2)).partners == len(met)


def test_below_seventeen_teeth_the_cutter_undercuts():
    assert f"{2 / math.sin(A) ** 2:.1f}" == "17.1" and g.FEWEST == 17
    # No contact asked for lies past the end of either string.
    for z1 in (17, 60):
        for z2 in (17, 60):
            assert g.reach_mm(z2) < g.pitch_mm(z1) * math.sin(A)


def test_a_drawn_tooth_is_two_involutes_between_root_and_tip():
    tooth = g.tooth(18)
    assert len(tooth) == 2 * (g.FLANK_POINTS + 1)
    assert tooth[0][0] == 31.0 and max(r for r, _ in tooth) == 40.0
    for radius, angle in tooth[1 : g.FLANK_POINTS + 1]:
        assert angle == pytest.approx(-_behind(18, radius), abs=1e-12)
    # At the tip the tooth still has some width.
    assert all(
        g.tooth(z)[g.FLANK_POINTS][1] - g.tooth(z)[g.FLANK_POINTS + 1][1] > 0.3 / z for z in range(g.FEWEST, g.MOST + 1)
    )


def test_the_engine_refuses_what_no_exhibit_can_be():
    for teeth in (16, 61, True, 18.5):
        with pytest.raises(ValueError, match="17 to 60 whole teeth"):
            g.Pair(teeth_1=teeth)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="involute or pegs"):
        g.Pair(flank="square")
    for passed in (-1.0, math.nan, 2e6):
        with pytest.raises(ValueError, match="naught to a million teeth"):
            g.Pair(passed=passed)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("gears")}
    assert list(found) == ["speed", "torque", "contact", "hunting", "rubbing", "pegs"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert found["speed"].expected == 0.5 and found["torque"].expected == 3.0
    assert f"{found['contact'].expected:.3f}" == "1.611"
    pitch, path = g.base_pitch_mm(), g.reach_mm(18) + g.reach_mm(36)
    assert f"{path:.2f}" == "19.02" and f"{pitch:.2f}" == "11.81"
    assert found["hunting"].expected == 37.0
    assert f"{found['rubbing'].expected:.2f}" == "6.28"
    assert f"{g.reach_mm(36):.2f}" == "9.99" and f"{2 * math.pi * g.RPM / 60 * 1.5:.3f}" == "0.628"
    assert f"{found['pegs'].expected:.4f}" == "0.9957"
