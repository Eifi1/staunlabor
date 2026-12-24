"""Straight out of nothing but circles: the engine against the figures its page states.

Asserted here: the rods keep their lengths in every pose; Watt's pen is 0.1 mm off its line 5 cm from
the middle, 1.3 mm at 8 cm and 4.6 mm at 10 cm; within a millimetre it stays for 15.3 cm, with the
longest rods for 22.6 cm; twice as high is 32 times as far off; the second way through the middle is
tilted; Peaucellier's line is exact, 26.25 cm from O and 46.3 cm long, OC times OP 525 cm²; the pins
a millimetre too far apart make it a circle of 26 m radius, a centimetre 2.5 m; Watt's line turned
into a formula; the refusals; the checks and their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import linkage as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import linkage_figures
from staunlabor.domain.experiments import straight_line_linkage as engine

pytestmark = pytest.mark.unit

WATT = engine.Setup()
CELL = engine.Setup(linkage="peaucellier")
CORNERS = [
    engine.Setup("peaucellier", long_cm=a, short_cm=b, pin_cm=e)
    for a, b, e in itertools.product(engine.LONG_CM, engine.SHORT_CM, (9.0, 10.0, 11.0))
]
BEAMS = [engine.Setup("watt", r, c) for r, c in itertools.product((10.0, 20.0, 30.0), (4.0, 10.0, 20.0))]


def at_height(s: engine.Setup, height: float) -> float:
    """The drive's angle, coming from the middle, at which the pen is ``height`` up."""
    low, high = 0.0, 75.0
    for _ in range(80):
        half = (low + high) / 2
        low, high = (half, high) if engine.joints(s, half)[-1][1] < height else (low, half)
    return low


def fifth_cm(s: engine.Setup, height_cm: float) -> float:
    """``x ≈ y⁵/(4·c·R³)``: Watt's deviation near the middle, as the page states it.

    Derived: with both ends about ``y`` up, each arc has gone ``y²/(2R)`` sideways, one to the left and
    one to the right, so the short rod leans by ``y²/R`` in all and stands shorter by
    ``(y²/R)²/(2c)``. By that much the two ends' heights differ, and so, by ``y/R`` of it, their ways
    sideways; the pen has half of that.
    """
    return height_cm**5 / (4 * s.coupler_cm * s.beam_cm**3)


def test_every_rod_keeps_its_length_all_round_and_the_pen_never_jumps():
    for s in BEAMS:
        way = [engine.joints(s, turn) for turn in range(361)]
        for left, one, two, right, pen in way:
            assert math.dist(left, one) == pytest.approx(s.beam_cm, abs=1e-9)
            assert math.dist(right, two) == pytest.approx(s.beam_cm, abs=1e-9)
            assert math.dist(one, two) == pytest.approx(s.coupler_cm, abs=1e-9)
            assert math.dist(pen, one) == pytest.approx(s.coupler_cm / 2, abs=1e-9)
        assert max(math.dist(p[-1], q[-1]) for p, q in itertools.pairwise(way)) < 0.5
        assert way[0][-1] == pytest.approx(way[-1][-1], abs=1e-9)
    for s in CORNERS:
        for turn in range(0, 360, 5):
            o, q, c, one, two, pen = engine.joints(s, turn)
            assert math.dist(o, q) == s.pin_cm and math.dist(q, c) == pytest.approx(10.0, abs=1e-9)
            for corner in (one, two):
                assert math.dist(o, corner) == pytest.approx(s.long_cm, abs=1e-9)
                assert math.dist(corner, c) == pytest.approx(s.short_cm, abs=1e-9)
                assert math.dist(corner, pen) == pytest.approx(s.short_cm, abs=1e-9)


def test_watt_s_pen_stands_in_the_middle_with_the_long_rods_level_and_the_short_one_upright():
    left, one, two, right, pen = engine.joints(WATT, 0.0)
    assert left == (-20.0, 5.0) and right == (20.0, -5.0)
    assert one == pytest.approx((0.0, 5.0), abs=1e-12) and two == pytest.approx((0.0, -5.0), abs=1e-12)
    assert pen == pytest.approx((0.0, 0.0), abs=1e-12)


def test_watt_s_pen_is_a_tenth_of_a_millimetre_off_at_5_cm_and_4_6_mm_at_10_cm():
    assert WATT.beam_cm == 20.0 and WATT.coupler_cm == 10.0
    assert f"{engine.off_mm(WATT, at_height(WATT, 5.0)):.1f}" == "0.1"
    assert f"{engine.off_mm(WATT, at_height(WATT, 8.0)):.1f}" == "1.3"
    assert f"{engine.off_mm(WATT, at_height(WATT, 10.0)):.1f}" == "4.6"
    assert f"{engine.straight_cm(WATT):.1f}" == "15.3"
    assert f"{engine.straight_cm(engine.Setup(beam_cm=30.0, coupler_cm=20.0)):.1f}" == "22.6"
    # Longer rods, a longer line.
    lengths = [engine.straight_cm(engine.Setup(beam_cm=r)) for r in (10.0, 20.0, 30.0)]
    assert lengths == sorted(lengths)
    lengths = [engine.straight_cm(engine.Setup(coupler_cm=c)) for c in (4.0, 10.0, 20.0)]
    assert lengths == sorted(lengths)


def test_the_fifth_power_is_what_the_pen_does_near_the_middle():
    # Twice as high, 32 times as far off.
    assert fifth_cm(WATT, 2.0) / fifth_cm(WATT, 1.0) == 32.0
    for s in BEAMS:
        height = 0.05 * s.beam_cm
        turn = at_height(s, height)
        assert engine.off_mm(s, turn) / 10 == pytest.approx(fifth_cm(s, height), rel=0.02, abs=1e-12)
    # The formula's own figures: 0.1 mm at 5 cm, 1.0 mm at 8 cm, where the engine has 1.3.
    assert f"{fifth_cm(WATT, 5.0) * 10:.1f}" == "0.1"
    assert f"{fifth_cm(WATT, 8.0) * 10:.1f}" == "1.0"


def test_watt_s_whole_way_is_a_figure_of_eight_that_crosses_in_the_middle():
    back = engine.joints(WATT, 180.0)[-1]
    assert back == pytest.approx((0.0, 0.0), abs=1e-9)
    # The second time through it goes aslant, 28 degrees off the upright.
    before, after = engine.joints(WATT, 179.9)[-1], engine.joints(WATT, 180.1)[-1]
    aslant = math.degrees(math.atan2(before[0] - after[0], before[1] - after[1]))
    assert f"{aslant:.0f}" == "28"
    for turn in range(0, 180, 10):
        x, y = engine.joints(WATT, turn)[-1]
        assert any(math.dist((-x, -y), engine.joints(WATT, t / 10)[-1]) < 0.03 for t in range(1800, 3600)), (
            "the way is the same upside down"
        )
    widest = max(engine.off_mm(WATT, turn) for turn in range(360))
    assert f"{widest / 10:.1f}" == "4.4"


def test_peaucellier_s_pen_never_leaves_its_line():
    assert engine.line_cm(CELL) == 26.25 and engine.power_cm2(CELL) == 525.0
    for s in CORNERS:
        if s.pin_cm == engine.CRANK_CM:
            assert max(abs(engine.off_mm(s, turn)) for turn in range(360)) < 1e-11
            assert engine.radius_cm(s) is None
    assert f"{engine.straight_cm(CELL):.1f}" == "46.3"
    top, bottom = engine.joints(CELL, 90.0)[-1][1], engine.joints(CELL, 270.0)[-1][1]
    assert engine.straight_cm(CELL) == pytest.approx(top - bottom, rel=1e-12)
    # About three times Watt's.
    assert f"{engine.straight_cm(CELL) / engine.straight_cm(WATT):.1f}" == "3.0"


def test_near_times_far_is_always_the_same():
    for s in CORNERS:
        for turn in range(0, 360, 15):
            f = linkage_figures(s, turn)
            assert f.near_cm is not None and f.far_cm is not None
            assert f.near_cm * f.far_cm == pytest.approx(s.long_cm**2 - s.short_cm**2, rel=1e-12)
    # The trick's three rays: 20, 17.5 and 15 cm against 26.25, 30 and 35.
    assert [525.0 / near for near in (20.0, 17.5, 15.0)] == [26.25, 30.0, 35.0]
    f = linkage_figures(CELL, 0.0)
    assert f.near_cm == pytest.approx(20.0) and f.far_cm == pytest.approx(26.25)
    f = linkage_figures(CELL, 90.0)
    assert f.near_cm == pytest.approx(15.0) and f.far_cm == pytest.approx(35.0)


def test_pins_a_millimetre_too_far_apart_make_the_line_a_circle_of_26_metres():
    slightly = engine.Setup("peaucellier", pin_cm=10.1)
    radius = engine.radius_cm(slightly)
    assert radius is not None and f"{radius / 100:.0f}" == "26"
    # At the end of its way the pen is a good millimetre off.
    assert f"{engine.off_mm(slightly, 90.0):.1f}" == "1.0"
    assert engine.off_mm(slightly, 90.0) > 1.0
    wide, close = (engine.radius_cm(engine.Setup("peaucellier", pin_cm=e)) for e in (11.0, 9.0))
    assert wide is not None and close is not None
    assert f"{wide / 100:.1f}" == "2.5" and f"{close / 100:.1f}" == "2.8"
    # Too far apart it bends away from O, too close towards it: the ends right or left of the line.
    assert engine.off_mm(engine.Setup("peaucellier", pin_cm=11.0), 90.0) > 0
    assert engine.off_mm(engine.Setup("peaucellier", pin_cm=9.0), 90.0) < 0


def test_the_pen_with_wrong_pins_runs_on_the_circle_whose_radius_the_page_names():
    for s in CORNERS:
        radius = engine.radius_cm(s)
        if radius is None:
            continue
        middle = engine.line_cm(s) + math.copysign(radius, s.pin_cm - engine.CRANK_CM)
        for turn in range(0, 360, 20):
            assert math.dist(engine.joints(s, turn)[-1], (middle, 0.0)) == pytest.approx(radius, rel=1e-10)


def test_the_straight_stretch_ends_where_the_pen_is_a_millimetre_off():
    assert engine.SLACK_MM == 1.0
    s = engine.Setup("peaucellier", pin_cm=11.0)
    radius = engine.radius_cm(s)
    assert radius is not None
    # A chord of the pen's circle, 1 mm from its top.
    assert engine.straight_cm(s) == pytest.approx(2 * math.sqrt(2 * radius * 0.1 - 0.01), rel=1e-9)
    half = engine.straight_cm(WATT) / 2
    assert engine.off_mm(WATT, at_height(WATT, half)) == pytest.approx(1.0, rel=1e-6)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for change in (
        {"linkage": "hart"},
        {"beam_cm": 9.9},
        {"coupler_cm": 20.1},
        {"long_cm": math.nan},
        {"short_cm": 13.0},
        {"pin_cm": 8.0},
    ):
        with pytest.raises(ValueError, match=r"linkage|cell|pins"):
            engine.Setup(**change)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="angle is a number"):
        engine.joints(WATT, math.inf)


def test_watt_s_figures_name_no_circle_and_no_product():
    f = linkage_figures(WATT, 30.0)
    assert f.radius_cm is None and f.near_cm is None and f.far_cm is None


def test_the_six_checks_hold():
    found = results("linkage")
    assert [r.key for r in found] == ["product", "line", "compass", "eight", "fifth", "stroke"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("linkage")}
    assert found["product"].expected == 525.0 and found["line"].expected == 26.25
    assert f"{found['compass'].expected:.1f}" == "512.2"
    assert f"{525 / 20.5:.2f}" == "25.61" and 525 / 0.5 == 1050
    assert f"{found['eight'].expected:.2f}" == "12.50"
    assert f"{math.sqrt(425):.3f}" == "20.616"
    assert f"{found['fifth'].expected:.4f}" == "0.0087" and f"{found['fifth'].measured:.4f}" == "0.0090"
    assert f"{engine.joints(WATT, 13.0)[-1][1]:.4f}" == "3.0854"
    assert f"{found['stroke'].expected:.1f}" == "46.3" and f"{found['stroke'].expected / 2:.2f}" == "23.15"


def test_the_years_and_the_oblivion_are_kempe_s():
    quote = checks.CASES[0].sources[1].quote
    assert "In 1864, eighty years after Watt's discovery" in quote
    assert 1864 - 80 == 1784
    assert "1877" in checks.CASES[0].sources[0].cite
