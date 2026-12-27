"""The wave that does not spread: the engine against the equation and the figures its page states.

Every figure in the page's sentences is asserted here: the lone wave's 4.0 m/s and 14.4 km/h, inside Russell's eight or
nine miles an hour; its 4.2 m at half its height and what is left 30 feet apart; the low wave's 3.6 m/s and 7.7 m; the
28 cm of the meeting instead of 52, the 3.0 m on and the 5.4 m back, the 169 seconds and 644 m of the ride; the 17 cm
the spreading leaves after 67 seconds and the upright front after 1.8; the three heights of the trick. The solutions
are held to their differential equations, the refusals and the checks' figures to their words.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable
from dataclasses import asdict

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import canal_soliton as canal
from staunlabor.domain.experiments import soliton_figures

PAGE = canal.Setup()
#: "at a rate of some eight or nine miles an hour … some thirty feet long and a foot to a foot and a half in height …
#: after a chase of one or two miles I lost it" (J. Scott Russell, Report on Waves, 1845).
MILE_M, FOOT_M = 1609.344, 0.3048
RUSSELL_MPH = (8, 9)
RUSSELL_FEET_LONG = 30
RUSSELL_FEET_HIGH = (1.0, 1.5)
RUSSELL_MILES = (1, 2)

ENDS = [
    canal.Setup(depth, height, share, kind)
    for depth in canal.DEPTH_M
    for height in canal.HEIGHT_M
    for share in canal.SHARE
    for kind in canal.KINDS
]


def _rest(f: Callable[[float, float], float], x: float, t: float, both: tuple[bool, bool], s: canal.Setup) -> float:
    """What is left of the equation, seen from the place that runs at ``c₀``, by differences of fourth order; as a share
    of the terms' size. ``both``: whether the steepening and the spreading are in it."""
    c0, h = canal.calm_speed(s), s.depth_m
    dx, dt = 0.05, 0.02

    def first(g: Callable[[float], float], d: float) -> float:
        return (g(-2 * d) - 8 * g(-d) + 8 * g(d) - g(2 * d)) / (12 * d)

    def third(g: Callable[[float], float], d: float) -> float:
        return (g(-3 * d) - 8 * g(-2 * d) + 13 * g(-d) - 13 * g(d) + 8 * g(2 * d) - g(3 * d)) / (8 * d**3)

    changes = first(lambda d: f(x, t + d), dt)
    steepens = 3 * c0 / (2 * h) * f(x, t) * first(lambda d: f(x + d, t), dx) if both[0] else 0.0
    spreads = c0 * h * h / 6 * third(lambda d: f(x + d, t), dx) if both[1] else 0.0
    return abs(changes + steepens + spreads) / (abs(changes) + abs(steepens) + abs(spreads) + 1e-3)


def test_the_lone_wave_and_the_two_solve_the_equation():
    def lone(x: float, t: float) -> float:
        return canal.crest(PAGE, 0.4, x - canal.lead(PAGE, 0.4) * t)

    def two(x: float, t: float) -> float:
        middle = (canal.lead(PAGE, 0.4) + canal.lead(PAGE, 0.12)) / 2
        return canal.pair(PAGE, x - middle * t, t)

    for x in (-6.0, -2.0, 0.3, 1.0, 4.0):
        assert _rest(lone, x, 0.0, (True, True), PAGE) < 1e-3
        for t in (-20.0, -4.0, 0.0, 3.0, 15.0):
            assert _rest(two, x, t, (True, True), PAGE) < 1e-3


def test_the_spreading_hump_solves_the_equation_without_the_steepening():
    c0, wide = canal.calm_speed(PAGE), canal.width(PAGE, 0.4)

    def hump(x: float, t: float) -> float:
        return 0.4 * canal.spread(x / wide, c0 * 1.2**2 * t / (6 * wide**3))

    for x in (-20.0, -5.0, 0.5, 3.0):
        for t in (1.0, 20.0, 60.0):
            assert _rest(hump, x, t, (False, True), PAGE) < 1e-3
    # It starts as the lone wave's shape, and the sum is fine enough at the far ends too.
    for y in (0.0, 0.7, -2.0, 5.0, -36.0):
        assert canal.spread(y, 0) == pytest.approx(1 / math.cosh(y) ** 2, abs=1e-4)


def test_the_steepening_hump_keeps_its_heights_until_the_front_is_upright():
    steep = canal.Setup(kind="steep")
    places = [i / 100 for i in range(-1000, 1001)]
    before = [canal.steepened(steep, x, 0.999 * canal.breaking_s(steep))[0] for x in places]
    after = [canal.steepened(steep, x, 1.05 * canal.breaking_s(steep))[0] for x in places]
    assert all(b > a for a, b in itertools.pairwise(before))
    assert any(b < a for a, b in itertools.pairwise(after))
    assert canal.steepened(steep, 0.0, 1.0)[1] == 0.4


def test_the_lone_wave_runs_at_russell_s_pace():
    f = soliton_figures(canal.Setup(kind="alone"))
    assert (f"{f.speed_m_s:.1f}", f"{3.6 * f.speed_m_s:.1f}") == ("4.0", "14.4")
    assert RUSSELL_MPH[0] < f.speed_m_s * 3600 / MILE_M < RUSSELL_MPH[1]
    assert [f"{mph * MILE_M / 1000:.0f}" for mph in RUSSELL_MPH] == ["13", "14"]
    assert RUSSELL_FEET_HIGH[0] * FOOT_M < PAGE.height_m < RUSSELL_FEET_HIGH[1] * FOOT_M
    assert [f"{100 * feet * FOOT_M:.0f}" for feet in RUSSELL_FEET_HIGH] == ["30", "46"]
    assert [f"{miles * MILE_M / 1000:.1f}" for miles in RUSSELL_MILES] == ["1.6", "3.2"]
    # Thirty feet from end to end: there some 3 cm of the 40 are left.
    assert f"{RUSSELL_FEET_LONG * FOOT_M:.0f}" == "9"
    assert f"{100 * canal.crest(PAGE, 0.4, RUSSELL_FEET_LONG * FOOT_M / 2):.0f}" == "3"
    assert (f"{f.length_m:.1f}", f"{f.run_s:.0f}", f"{f.ride_m:.0f}", f.end_m) == ("4.2", "67", "269", 0.4)


def test_the_tall_wave_passes_the_low_one_as_the_page_says():
    f = soliton_figures(PAGE)
    assert (f"{f.low_m:.2f}", f"{f.low_speed_m_s:.1f}", f"{f.low_length_m:.1f}") == ("0.12", "3.6", "7.7")
    assert f"{f.speed_m_s - f.low_speed_m_s:.2f}" == "0.40"
    assert (f"{f.meeting_m:.2f}", f.one_crest) == ("0.28", True)
    assert (f"{f.jump_m:.1f}", f"{f.setback_m:.1f}") == ("3.0", "5.4")
    assert (f"{f.run_s:.0f}", f"{f.ride_m:.0f}") == ("169", "644")


@pytest.mark.parametrize("s", [e for e in ENDS if e.kind == "two"])
def test_both_waves_come_out_as_they_went_in_only_shifted(s: canal.Setup):
    f = soliton_figures(s)
    half = f.run_s / 2
    way = (f.speed_m_s - f.low_speed_m_s) * half / 2
    for sign in (-1, 1):
        tall = sign * (way + f.jump_m / 2)
        low = -sign * (way + f.setback_m / 2)
        assert canal.pair(s, tall, sign * half) == pytest.approx(s.height_m, rel=2e-3)
        assert canal.pair(s, low, sign * half) == pytest.approx(f.low_m, rel=2e-3)
        # Both are in sight at both ends of the ride.
        assert max(abs(tall), abs(low)) < canal.seen(s)[1]
    assert canal.pair(s, 0.0, 0.0) == pytest.approx(f.meeting_m, rel=1e-12)
    # No water is lost: the pair's area is that of the two, 2·H·Δ each.
    back, ahead = canal.seen(s)
    n = 4000
    step = 3 * (back + ahead) / n
    area = sum(canal.pair(s, (i + 0.5 - n / 2) * step, 0.0) for i in range(n)) * step
    both = 2 * s.height_m * canal.width(s, s.height_m) + 2 * f.low_m * canal.width(s, f.low_m)
    assert area == pytest.approx(both, rel=1e-6)


def _crests(s: canal.Setup, after_s: float) -> int:
    water = [canal.pair(s, -30 + 0.05 * j, after_s) for j in range(1201)]
    return sum(a < b >= c for a, b, c in zip(water, water[1:], water[2:], strict=False))


def test_from_40_percent_on_there_are_two_crests_all_the_time_and_just_above_a_third_only_at_the_moment():
    for share, always in ((0.35, False), (0.4, True), (0.8, True)):
        s = canal.Setup(share=share)
        assert _crests(s, 0.0) == 2
        assert all(_crests(s, 0.4 * k) == 2 for k in range(-25, 26)) is always
    assert _crests(canal.Setup(share=0.35), 3.0) == 1


def test_at_the_meeting_one_crest_stands_only_if_the_tall_wave_is_three_times_as_high():
    for share, one in ((0.2, True), (0.32, True), (0.35, False), (0.8, False)):
        s = canal.Setup(share=share)
        assert soliton_figures(s).one_crest is one
        assert (canal.pair(s, 0.0, 0.0) > canal.pair(s, 0.1, 0.0)) is one
    # Never is the water higher than the tall wave alone.
    for share in canal.SHARE:
        s = canal.Setup(share=share)
        run = canal.run_s(s)
        highest = max(canal.pair(s, x / 4, run * (i / 40 - 0.5)) for x in range(-120, 121) for i in range(41))
        assert highest <= s.height_m + 1e-9


def test_without_either_half_of_the_balance_the_hump_does_not_last():
    spread, steep = (soliton_figures(canal.Setup(kind=kind)) for kind in ("spread", "steep"))
    assert (f"{spread.end_m:.2f}", f"{spread.run_s:.0f}") == ("0.17", "67")
    assert (f"{steep.run_s:.1f}", f"{steep.ride_m:.0f}", steep.end_m) == ("1.8", "7", 0.4)
    # The highest water of the spreading hump is its first crest.
    s = canal.Setup(kind="spread")
    back, ahead = canal.seen(s)
    points = [canal.surface(s, -back + (back + ahead) * i / 600, spread.run_s) for i in range(601)]
    top = max(height for _, height in points)
    assert spread.end_m * 0.99 < top <= spread.end_m + 1e-9
    assert min(height for _, height in points) < -0.1


def test_the_higher_the_faster_and_the_shorter():
    waves = [soliton_figures(canal.Setup(height_m=height)) for height in (0.1, 0.2, 0.4)]
    assert [f"{3.6 * f.speed_m_s:.1f}" for f in waves] == ["12.9", "13.4", "14.4"]
    assert [f"{f.length_m:.1f}" for f in waves] == ["8.5", "6.0", "4.2"]
    assert waves[0].length_m == pytest.approx(2 * waves[2].length_m)
    assert f"{3.6 * canal.calm_speed(PAGE):.1f}" == "12.4"
    # The width: from the crest to where 42 % of the height is left; the spreading's sum of 400 waves.
    assert f"{100 * canal.crest(PAGE, 0.4, canal.width(PAGE, 0.4)) / 0.4:.0f}" == "42"
    assert canal.WAVES == 400


def test_too_wide_a_hump_steepens_and_too_narrow_a_one_spreads():
    """The steepest terms of the equation for 0.4·sech²(x/Δ) of another width: their ratio goes with the width squared."""
    c0, wide = canal.calm_speed(PAGE), canal.width(PAGE, 0.4)

    def steeper(d: float) -> float:
        z = [i / 1000 for i in range(4000)]
        slope = [-2 * math.tanh(v) / math.cosh(v) ** 2 for v in z]
        third = [8 * math.tanh(v) * (3 / math.cosh(v) ** 2 - 1) / math.cosh(v) ** 2 for v in z]
        steepens = max(abs(3 * c0 / 2.4 * 0.16 * a / math.cosh(v) ** 2 / d) for a, v in zip(slope, z, strict=True))
        spreads = max(abs(c0 * 1.44 / 6 * 0.4 * b / d**3) for b in third)
        return steepens / spreads

    assert steeper(2 * wide) == pytest.approx(4 * steeper(wide))
    assert steeper(wide / 2) == pytest.approx(steeper(wide) / 4)


@pytest.mark.parametrize("s", ENDS)
def test_the_surface_is_finite_everywhere_in_sight(s: canal.Setup):
    back, ahead = canal.seen(s)
    run = canal.run_s(s)
    for t in (0.0, run / 3, run):
        for i in range(21):
            x, height = canal.surface(s, -back + (back + ahead) * i / 20, t)
            assert math.isfinite(x)
            assert -s.height_m < height <= s.height_m * (1 + 1e-4)


def test_what_no_canal_is_is_refused():
    for change, words in (
        ({"depth_m": 0.7}, "depth, m, must be 0.8 to 2.5"),
        ({"height_m": 0.5}, "height, m, must be 0.1 to 0.4"),
        ({"height_m": math.nan}, "height, m"),
        ({"share": 1.0}, "share must be 0.2 to 0.8"),
        ({"kind": "three"}, "alone, two, spread or steep"),
    ):
        with pytest.raises(ValueError, match=words):
            canal.Setup(**{**asdict(PAGE), **change})


def test_the_checks_agree_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("soliton")}
    assert list(by_key) == ["russell", "length", "balance", "meeting", "jump", "breaking"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert (f"{by_key['russell'].expected:.2f}", f"{by_key['russell'].measured:.2f}") == ("3.96", "4.00")
    assert f"{100 * by_key['russell'].deviation:.0f}" == "1"
    assert f"{by_key['length'].measured:.2f}" == "4.23"
    assert f"{by_key['balance'].measured:.3f}" == "4.003"
    assert f"{by_key['meeting'].measured:.2f}" == "0.28"
    assert f"{by_key['jump'].measured:.2f}" == "2.95"
    assert f"{by_key['breaking'].measured:.2f}" == "1.82"
