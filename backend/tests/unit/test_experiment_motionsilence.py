"""The engine of the dots whose change the turning hides against the figures its page states.

Every figure in the page's sentences is asserted here: the start (24 dots, a round of 4 s, 180° a second) above its
threshold of 130° a second, 0.36 turns, 14.6° a second for the eye; the thresholds with 10 dots and with a round of 12 s;
the 46 ms and the 1.1 % of its round for which a dot covers one place, a new dot there twelve times a second; the seat 4.4 widths of the
ring away; the thresholds measured farther out; the match's ends.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import motionsilence as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import motion_silencing as engine
from staunlabor.domain.experiments import (
    motionsilence_factor,
    motionsilence_figures,
    motionsilence_passages,
    motionsilence_starts,
)

pytestmark = pytest.mark.unit

PAGE = engine.Ring()


def threshold(**changes: float) -> float:
    return motionsilence_figures(replace(PAGE, **changes)).threshold_deg_s


def test_the_page_starts_above_its_threshold():
    assert (PAGE.dots, PAGE.period_s, PAGE.speed_deg_s) == (24, 4.0, 180.0)
    f = motionsilence_figures(PAGE)
    assert f.silenced and f.index == pytest.approx(1.38, abs=0.005)
    assert round(f.threshold_deg_s) == 130
    assert round(f.threshold_turns_s, 2) == 0.36
    assert round(f.threshold_eye_deg_s, 1) == 14.6
    assert round(f.eye_deg_s, 1) == 20.2


def test_the_fit_gives_the_papers_example_in_the_rings_own_degrees():
    """The paper leaves open which degrees its fit is in: only the ring's own give its 14.57 at the eye."""
    in_rings = math.radians(threshold()) * 6.42
    assert in_rings == pytest.approx(14.57, rel=0.005)
    assert threshold() / 14.57 > 8


def test_fewer_dots_and_a_quicker_change_ask_for_more_turning():
    by_dots = [threshold(dots=n) for n in range(10, 25)]
    assert by_dots == sorted(by_dots, reverse=True)
    by_period = [threshold(period_s=t) for t in (2, 3, 4, 6, 12)]
    assert by_period == sorted(by_period, reverse=True)
    assert round(threshold(dots=10)) == 183
    assert round(threshold(period_s=12)) == 97
    assert round(threshold(period_s=2)) == 158
    # With ten dots the page's 180° a second is not enough, by a little.
    assert not motionsilence_figures(replace(PAGE, dots=10)).silenced


def test_every_threshold_lies_on_the_slider_and_at_most_at_the_top_speed_measured():
    every = [threshold(dots=n, period_s=t) for n in range(10, 25) for t in (2, 12)]
    assert (round(min(every)), round(max(every))) == (97, 221)
    assert max(every) < engine.SPEED_DEG_S[1]
    # 29.1° a second for the eye, the fastest shown, in the ring's own degrees: 259.7.
    assert math.degrees(29.1 / engine.RING_DEG) == pytest.approx(engine.SPEED_DEG_S[1], abs=0.5)


def test_a_dot_covers_one_place_for_a_glimpse():
    f = motionsilence_figures(PAGE)
    assert f.stay_s is not None and f.replace_s is not None
    assert round(1000 * f.stay_s) == 46
    assert round(100 * f.stay_share, 1) == 1.1
    assert 1 / f.replace_s == pytest.approx(12)
    # By hand: the dot's 0.92° on a circle of 2π · 6.42°, at half a turn a second.
    assert f.stay_s == pytest.approx(0.92 / (2 * math.pi * 6.42) / 0.5)


def test_a_ring_that_stands_replaces_nothing():
    f = motionsilence_figures(replace(PAGE, speed_deg_s=0))
    assert (f.index, f.silenced, f.replace_s, f.stay_s, f.stay_share) == (0, False, None, None, 1)
    assert motionsilence_figures(engine.Ring(10, 2.0, 1.0)).stay_share == 1


def test_the_seat_is_some_four_and_a_half_widths_of_the_ring_away():
    f = motionsilence_figures(PAGE)
    assert round(f.distance_widths, 1) == 4.4
    assert math.degrees(math.atan(0.5 / f.distance_widths)) == pytest.approx(6.42)


def test_the_passages_follow_one_another_with_the_ground_between():
    seen = motionsilence_passages(PAGE, 5, 3.0)
    begin = motionsilence_starts(24, 5)
    assert len(seen) == 36
    assert [p.dot for p in seen[:26]] == [*range(24), 0, 1]
    for before, after in itertools.pairwise(seen):
        assert before.to_s < after.from_s
    assert seen[-1].to_s <= 3.0
    # After two seconds the first dot is back, half a round of colours on.
    assert seen[24].cycle == pytest.approx((begin[0] + 0.5) % 1)


def test_the_starts_are_drawn_evenly_and_by_the_seed():
    many = [s for seed in range(200) for s in motionsilence_starts(24, seed)]
    assert min(many) >= 0 and max(many) < 1
    assert sum(many) / len(many) == pytest.approx(0.5, abs=0.02)
    assert motionsilence_starts(24, 5) != motionsilence_starts(24, 6)


def test_the_match_goes_from_twice_as_fast_to_sixteen_times_as_slow():
    assert (motionsilence_factor(-4), motionsilence_factor(0), motionsilence_factor(16)) == (0.5, 1, 16)
    assert motionsilence_factor(1) == pytest.approx(1.19, abs=0.005)
    # The quickest standing change is once a second: far below three flashes a second (WCAG 2.3.1).
    assert engine.PERIOD_S[0] * motionsilence_factor(engine.MATCH_STEPS[0]) == 1


def test_the_other_measurements_the_page_tells():
    """Turi & Burr 2013: about 0.2 turns a second, 72° a second; Choi et al. 2016: 240, 165, 115 and 98 at 4° to 13°."""
    assert 0.2 * 360 == 72 < threshold()
    measured = {4: 240.3, 7: 165.0, 10: 115.0, 13: 97.8}
    assert list(measured.values()) == sorted(measured.values(), reverse=True)
    assert (round(measured[4]), round(measured[13])) == (240, 98)
    # The page's fit for fifteen dots lies by the value at 7°.
    assert threshold(dots=15) == pytest.approx(measured[7], rel=0.01)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"dots": 9}, "10 to 24"),
        ({"dots": 24.0}, "10 to 24"),
        ({"dots": True}, "10 to 24"),
        ({"period_s": 1.9}, "2 to 12"),
        ({"period_s": math.nan}, "2 to 12"),
        ({"speed_deg_s": -1}, "0 to 260"),
        ({"speed_deg_s": 261}, "0 to 260"),
    ],
)
def test_the_ring_refuses_what_was_not_measured(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_helpers_refuse_nonsense():
    for seed in (-1, 2**32, 1.5, True):
        with pytest.raises(ValueError, match="32 bits"):
            motionsilence_starts(24, seed)
    for look in (0, 11, math.nan):
        with pytest.raises(ValueError, match="10 s"):
            motionsilence_passages(PAGE, 1, look)
    with pytest.raises(ValueError, match="stands"):
        motionsilence_passages(replace(PAGE, speed_deg_s=0), 1, 3)
    for step in (-5, 17, 0.5, True):
        with pytest.raises(ValueError, match="-4 to 16"):
            motionsilence_factor(step)


def test_the_checks_agree_with_their_sources():
    for case in results("motionsilence"):
        assert case.deviation <= case.tolerance, case.key
    assert [c.key for c in checks.CASES] == ["example", "fifteen", "seat", "index", "next_dot", "quicker"]


def test_a_ring_ten_centimetres_wide_is_looked_at_from_44():
    assert round(10 * motionsilence_figures(PAGE).distance_widths) == 44
