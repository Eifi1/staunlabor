"""The line behind the bar: the rule against the two lines drawn point by point, a setting read back, the rounds,
and every figure the page says."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import brokenline as checks
from staunlabor.domain.experiments import poggendorff as e
from staunlabor.domain.experiments.size_illusions import TRIES_MAX, summary

START = e.Setup()

#: Talasli and Inan (2015), Experiment 2: "the left transversal made contact with the brick wall at 20 mm above the floor-line; (d) the right
#: transversal at the starting point made contact with the brick wall at 15 mm above the floor-line"; "instructed to press the up-arrow key".
LEFT_MM, STARTED_MM = 20, 15


def _share(angle: float, turn: float = 7.0) -> float:
    return 100 * e.figures(e.Setup(angle_deg=angle, turn_deg=turn)).share


@pytest.mark.parametrize("angle", [30, 45, 58.5, 70])
@pytest.mark.parametrize("turn", [-5, 0, 7, 15])
def test_the_hidden_line_ends_where_a_line_walked_across_the_bar_ends(angle, turn):
    """Walked along each direction until the bar's far edge."""
    f = e.figures(e.Setup(angle, 80, turn))

    def walked(direction: float) -> float:
        length = 80 / math.sin(math.radians(direction))
        return length * math.cos(math.radians(direction))

    assert f.height == pytest.approx(walked(angle))
    assert f.expected == pytest.approx(walked(angle + turn))
    assert f.offset == pytest.approx(f.height - f.expected, abs=1e-12)
    assert f.share == pytest.approx(f.offset / 80, abs=1e-12)


def test_a_setting_reads_back_as_the_turn_that_made_it():
    for angle, width, turn in ((45, 60, 7), (30, 100, -5), (70, 20, 15), (52, 71, 0)):
        f = e.figures(e.Setup(angle, width, turn))
        r = e.reading(angle, width, f.expected)
        assert r.turn_deg == pytest.approx(turn, abs=1e-9)
        assert r.offset == pytest.approx(f.offset, abs=1e-9)
    # Set level with the near piece, the hidden line goes straight across.
    assert e.reading(45, 60, 0).turn_deg == pytest.approx(45)


def test_the_start_is_the_middle_of_what_was_measured():
    assert START.turn_deg == (6 + 8) / 2
    assert "6-8deg" in checks._TURN.quote
    # What the turn of the visible piece itself comes to, in the same paper.
    assert "∼1deg" in checks._TURN.quote
    f = e.figures(START)
    assert f.height == pytest.approx(60)
    assert f.expected == pytest.approx(46.9, abs=0.05)
    assert f.offset == pytest.approx(13.1, abs=0.05)
    assert 100 * f.share == pytest.approx(21.9, abs=0.05)
    # At 6 and at 8 degrees.
    assert _share(45, 6) == pytest.approx(19.0, abs=0.05)
    assert _share(45, 8) == pytest.approx(24.6, abs=0.05)


def test_the_offset_grows_with_the_width_and_with_a_steeper_line():
    wide = e.figures(replace(START, width=100)).offset
    assert wide == pytest.approx(5 * e.figures(replace(START, width=20)).offset)
    line = [share for _, share in e.by_angle(7.0)]
    assert all(a > b for a, b in pairwise(line))
    assert (e.ANGLES[0], e.ANGLES[-1]) == (30, 70)
    assert _share(30) == pytest.approx(40.5, abs=0.05)
    assert _share(60) == pytest.approx(15.3, abs=0.05)
    assert _share(70) == pytest.approx(13.3, abs=0.05)


def test_square_to_the_bar_the_rule_would_be_wrong():
    # By symmetry nothing can be off there; the rule would still give an eighth of the width.
    assert 100 * math.tan(math.radians(7)) == pytest.approx(12.3, abs=0.05)
    with pytest.raises(ValueError, match="30 to 70"):
        e.Setup(angle_deg=90)


def test_what_others_measured():
    model = e.figures(replace(START, width=checks.WALL_MM)).offset
    assert model == pytest.approx(15.3, abs=0.05)
    assert (checks.WALL_MM, checks.SMALL_MM, checks.LARGE_MM) == (70, 16.6, 22.7)
    # Their two walls in turns: 7.7 and 11 degrees.
    turns = [e.reading(45, 70, 70 - mm).turn_deg for mm in (checks.SMALL_MM, checks.LARGE_MM)]
    assert turns == [pytest.approx(7.7, abs=0.05), pytest.approx(11.0, abs=0.05)]
    # Their piece started far below its right place, three times as far as any setting was off.
    below = LEFT_MM + e.figures(replace(START, width=checks.WALL_MM)).height - STARTED_MM
    assert below == pytest.approx(75) and below > 3 * checks.LARGE_MM
    # Melmoth's 7.1 degrees are two orientations' sum, seen from the pointer's far end.
    assert pytest.approx(3.55) == checks.FROM_START
    assert e.reading(45, checks.GAP, checks._landed()).turn_deg == pytest.approx(5.5, abs=0.05)
    assert checks.SCATTER == 2.7
    assert "nine observers of 2.7°" in checks._SCATTER.quote
    # 40 people in two groups, each mean known to a tenth of itself.
    assert 7.3 / math.sqrt(40 / 2) == pytest.approx(1.6, abs=0.05)


def test_three_settings_tell_seven_degrees_from_chance_and_two_do_not():
    def band(n: int) -> float:
        half = checks.SCATTER * math.sqrt((n - 1) / 2)
        return summary((7 - half, 7 + half, *([7.0] * (n - 2)))).band

    assert band(3) == pytest.approx(6.7, abs=0.05)
    assert band(3) < 7 < band(2)
    assert band(10) == pytest.approx(1.9, abs=0.05)


def test_the_rounds_can_be_set_and_start_off_on_both_sides():
    assert len(e.ROUNDS) == TRIES_MAX == 10
    for k, (angle, width, start) in enumerate(e.ROUNDS):
        f = e.figures(e.Setup(angle, width, 7))
        # The slider runs from 0 to 140.
        assert 0 < f.expected < f.height < 130
        assert 0 <= start <= 140
        # Too high and too low in turn, the low ones below what the eye expects too.
        assert start > f.height + 14 if k % 2 == 0 else start < f.expected - 14


def test_refuses_what_it_cannot_draw():
    for change in ({"angle_deg": 29}, {"angle_deg": math.nan}):
        with pytest.raises(ValueError, match="30 to 70"):
            e.Setup(**change)
    for width in (19, 101, math.nan):
        with pytest.raises(ValueError, match="20 to 100"):
            e.Setup(width=width)
    for turn in (-6, 16, math.nan):
        with pytest.raises(ValueError, match="-5 to 15"):
            e.Setup(turn_deg=turn)
    with pytest.raises(ValueError, match="30 to 70"):
        e.reading(71, 60, 50)
    for width, height in ((0, 10), (60, -1), (math.inf, 1), (60, math.nan)):
        with pytest.raises(ValueError, match="above naught"):
            e.reading(45, width, height)


def test_every_check_case_holds():
    for case in checks.CASES:
        want, got = case.expected(), case.measured()
        assert abs(got - want) <= case.tolerance * abs(want), case.key
    values = {case.key: round(case.expected(), 2) for case in checks.CASES}
    assert values == {"bricks": 16.6, "large": 10.95, "pointer": 5.47, "steep": 40.5, "small": 1.75, "tries": 6.71}
