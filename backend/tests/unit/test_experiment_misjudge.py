"""Equal by eye: the arrowheads' shift against its integrals, the band against
Student's distribution summed here, the visitor's settings, and every figure the page
says."""

from __future__ import annotations

import math
import statistics
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import misjudge as checks
from staunlabor.domain.experiments import size_illusions as e

START = e.Setup()


@pytest.mark.parametrize("wing", [0.02, 0.1, 0.25, 0.35])
@pytest.mark.parametrize("angle", [20, 90, 150, 230, 340])
def test_the_shift_is_the_centre_of_mass_of_the_wings_seen_through_the_window(wing, angle):
    """Bulatov's integrals along the wing itself: a point at u of its length lies u·c along the line and is weighted
    once by its distance from the tip, once by its distance along the line."""
    c, s2, steps = math.cos(math.radians(angle) / 2), 2 * START.sigma**2, 4000
    at = [wing * (k + 0.5) / steps for k in range(steps)]
    weights = [math.exp(-u * u / s2) for u in at]
    summed = sum(u * c * math.exp(-((u * c) ** 2) / s2) * w for u, w in zip(at, weights, strict=True)) / sum(weights)
    assert e.shift(wing, angle, START.sigma) == pytest.approx(summed, rel=1e-5)


def test_the_start_is_the_mean_of_the_four_observers():
    assert START.sigma == pytest.approx(statistics.mean(e.SIGMA_ARCMIN) / e.LINE_ARCMIN, abs=5e-5)
    assert START.weight == pytest.approx(statistics.mean(e.WEIGHTS), abs=0.005)
    # The longest wing the paper tried was 20 minutes of arc: 0.31 lines.
    assert START.wing * e.LINE_ARCMIN == 16 < 20
    f = e.figures(START)
    assert 100 * f.error == pytest.approx(9.8, abs=0.05)
    assert 100 * f.shift == pytest.approx(3.4, abs=0.05)
    assert 100 * START.sigma == pytest.approx(9.1, abs=0.05)
    each = [100 * e.error(0.25, 90, s / 64, a) for s, a in zip(e.SIGMA_ARCMIN, e.WEIGHTS, strict=True)]
    assert min(each) == pytest.approx(7.9, abs=0.05)
    assert max(each) == pytest.approx(13.5, abs=0.05)


def test_the_papers_second_experiment_erred_by_more_than_the_model():
    # Bulatov 2009, Experiment II: wings of 8 minutes of arc at 120 degrees on a line of 64, "about 7 min of arc".
    wing, measured = 8 / e.LINE_ARCMIN, 7 / e.LINE_ARCMIN
    assert 100 * wing == 12.5
    assert round(100 * measured) == 11
    assert 100 * e.error(wing, 120, START.sigma, START.weight) == pytest.approx(6.9, abs=0.05)
    # No observer's own numbers reach it either.
    each = [100 * e.error(wing, 120, s / 64, a) for s, a in zip(e.SIGMA_ARCMIN, e.WEIGHTS, strict=True)]
    assert max(each) == pytest.approx(9.1, abs=0.05)


def test_the_window_grows_with_the_line():
    for by_length in e.SIGMAS_BY_LENGTH:
        assert all(a < b for a, b in pairwise(by_length))
        shares = [100 * s / length for s, length in zip(by_length, e.LENGTHS_ARCMIN, strict=True)]
        # Between 8 and 11 % of the line for all three lengths and observers.
        assert all(8 <= share <= 11 for share in shares), shares


def test_the_error_falls_to_naught_at_upright_wings_and_turns_round_beyond():
    assert e.figures(replace(START, angle_deg=180)).error == pytest.approx(0, abs=1e-12)
    for angle in range(20, 180, 10):
        there, back = (e.error(0.25, a, START.sigma, START.weight) for a in (angle, 360 - angle))
        assert there > 0
        assert back == pytest.approx(-there)
    path = [off for _, off in e.by_angle(START, START.wing)]
    assert all(a > b for a, b in pairwise(path))
    assert e.ANGLES[0] == 20
    assert e.ANGLES[-1] == 340
    assert 180 in e.ANGLES
    assert 100 * e.figures(replace(START, angle_deg=120)).error == pytest.approx(8.2, abs=0.05)


def test_longer_wings_soon_change_nothing():
    path = dict(e.by_wing(START))
    assert path[0.0] == 0
    assert 100 * path[0.05] == pytest.approx(4.7, abs=0.05)
    assert 100 * path[0.1] == pytest.approx(7.9, abs=0.05)
    # From a fifth of the line on the error stays within half a per cent of the line.
    late = [100 * off for wing, off in path.items() if wing >= 0.2]
    assert max(late) - min(late) < 0.5
    assert max(late) == pytest.approx(9.8, abs=0.05)


def test_repeating_closes_the_band_round_the_wrong_value():
    five, ten = e.figures(START), e.figures(replace(START, tries=10))
    assert 100 * five.band == pytest.approx(5.0, abs=0.05)
    assert 100 * ten.band == pytest.approx(2.9, abs=0.05)
    assert ten.error == five.error
    assert ten.low > 0
    assert ten.high - ten.low == pytest.approx(2 * ten.band)
    bands = [e.band(START.scatter, n) for n in range(2, e.TRIES_MAX + 1)]
    assert all(a > b for a, b in pairwise(bands))
    assert START.scatter == 0.04
    # The ends of the ranges the page's status names.
    assert [round(100 * v, 1) for v in (five.low, five.high, ten.low, ten.high)] == [4.8, 14.7, 6.9, 12.6]
    assert e.T95[START.tries - 2] == 2.776


def test_what_others_measured():
    low, high = e.SEGALL_PCT
    assert (low, high) == (1.4, 20.3)
    # The model's figure for the page's wings, and each of the four observers', lie between the two.
    assert low < 100 * e.figures(START).error < high
    assert e.KNOL_MOST_PCT == 10
    none, all_drawings = e.KNOL_NONE
    assert (all_drawings, none / all_drawings) == (27, pytest.approx(1 / 3))
    assert e.AXELROD_PEOPLE == 59
    assert sorted(e.AXELROD_SIZES, key=e.AXELROD_SIZES.get, reverse=True) == ["arrows", "circles", "rails"]


def _within(t: float, freedom: int) -> float:
    """Student's distribution between −t and t, by Simpson's rule in x = √ν·tan θ, where its density is cos^(ν−1) θ."""
    end, steps = math.atan(t / math.sqrt(freedom)), 2000
    h = end / steps
    heights = [
        math.cos(k * h) ** (freedom - 1) * (1 if k in (0, steps) else 4 if k % 2 else 2) for k in range(steps + 1)
    ]
    scale = math.gamma((freedom + 1) / 2) / (math.sqrt(math.pi) * math.gamma(freedom / 2))
    return 2 * scale * sum(heights) * h / 3


def test_the_table_holds_95_per_cent_of_students_distribution():
    assert len(e.T95) == 9
    for freedom, t in enumerate(e.T95, start=1):
        assert _within(t, freedom) == pytest.approx(0.95, abs=3e-5), freedom


def test_the_visitors_settings_are_averaged():
    one = e.summary((0.07,))
    assert (one.count, one.mean, one.scatter, one.band) == (1, 0.07, None, None)
    errors = (0.08, 0.12, 0.1, 0.06)
    some = e.summary(errors)
    assert some.count == 4
    assert some.mean == pytest.approx(statistics.mean(errors))
    assert some.scatter == pytest.approx(statistics.stdev(errors))
    assert some.band == pytest.approx(3.182 * statistics.stdev(errors) / 2)
    for refused in ((), (0.1,) * 11):
        with pytest.raises(ValueError, match="one to ten"):
            e.summary(refused)


def test_the_rounds_start_too_long_and_too_short_in_turn_and_inside_the_slider():
    assert len(e.ROUNDS) == e.TRIES_MAX == 10
    for k, (length, start) in enumerate(e.ROUNDS):
        assert (start > length) == (k % 2 == 0)
        assert 0.2 < abs(start / length - 1) < 0.32
        assert 100 <= start <= 260
    # No length comes twice, so the last one's number does not help.
    assert len({length for length, _ in e.ROUNDS}) == 10


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"wing": 0.36}, "0 to 0.35"),
        ({"wing": math.nan}, "0 to 0.35"),
        ({"angle_deg": 19}, "20 to 340"),
        ({"angle_deg": 341}, "20 to 340"),
        ({"sigma": 0.02}, "0.03 to 0.15"),
        ({"weight": 0.9}, "one to four"),
        ({"scatter": -0.01}, "20 per cent"),
        ({"tries": 1}, "two to ten"),
        ({"tries": 11}, "two to ten"),
        ({"tries": 2.5}, "two to ten"),
        ({"tries": True}, "two to ten"),
    ],
)
def test_it_refuses_what_is_no_setup(change, says):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_the_checks_hold():
    assert len(checks.CASES) == 6
    # What the page says the tiny wings' rule leaves out.
    short = next(case for case in checks.CASES if case.key == "short")
    assert 100 * (1 - short.measured() / short.expected()) == pytest.approx(0.25, abs=0.005)
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
