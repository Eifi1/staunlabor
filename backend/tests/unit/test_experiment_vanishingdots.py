"""The dots that vanish (``vanishingdots``): the study's numbers as the page tells them, what two of them make of the others, three
dots counted, a run by lot and a run read.

Every figure in the page's sentences is asserted here.
"""

from __future__ import annotations

import math
from itertools import product

import pytest

from staunlabor.domain.checks import vanishingdots as checks
from staunlabor.domain.experiments import motion_blind as engine

#: Bonneh and others (2014), figure 3 a and c, corrected, read off: the study's own mean times of the brightest dot in front of
#: the fast pattern, seen and gone, seconds; and how many persons the figure's means are of.
STUDY_SEEN_S = 8.9
STUDY_GONE_S = 1.5
PERSONS = 5
#: Bonneh and others (2010), another picture: six persons, the time without the patch, percent, least, most and mean; one absence,
#: seconds, least and most; and how long a press followed when the patch was truly taken away and put back, seconds.
EARLIER = {"persons": 6, "pct": (18, 55, 39), "gone_s": (0.9, 2.8), "press_s": (0.469, 0.400)}


def fig(pattern: str = "fast", step: int = 7, dots: int = 1, **more: float) -> engine.VanishingdotsFigures:
    return engine.figures(engine.Setup(pattern, step, dots, **more))


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_before_the_fast_pattern_a_brighter_dot_goes_more_often_and_without_a_pattern_less():
    assert (fig(step=1).per_min, fig().per_min) == (6.6, 10.9)
    assert (fig("none", 1).per_min, fig("none").per_min) == (4.8, 2.2)
    rates = [told.per_min for told in engine.study("fast")]
    assert rates == sorted(rates)
    # Two thirds more, where the study's text says doubled.
    assert fig().per_min / fig(step=1).per_min == pytest.approx(5 / 3, abs=0.02)


def test_the_brighter_dot_is_missed_for_less_time_with_every_pattern():
    for pattern in engine.TURNS_PER_S:
        shares = [told.share for told in engine.study(pattern)]
        assert shares == sorted(shares, reverse=True)
    assert (round(100 * fig(step=1).share), round(100 * fig().share)) == (58, 25)


def test_the_brightest_dot_is_gone_for_a_second_or_two():
    f = fig()
    assert (round(f.gone_s, 1), round(f.seen_s, 1)) == (1.4, 4.1)
    assert (STUDY_GONE_S, round(STUDY_SEEN_S)) == (1.5, 9)
    # It comes back sooner than the dimmest.
    assert f.gone_s < fig(step=1).gone_s


@pytest.mark.parametrize("pattern", engine.TURNS_PER_S)
@pytest.mark.parametrize("dots", engine.DOTS)
def test_the_two_mean_times_fill_the_minute(pattern, dots):
    for step in range(1, 8):
        f = fig(pattern, step, dots)
        assert f.per_min * (f.gone_s + f.seen_s) == pytest.approx(60)
        assert f.per_min * f.gone_s / 60 == pytest.approx(f.share)


def test_three_dots_counted_case_by_case():
    p, rate = 0.25, 10.9
    f = fig(dots=3)
    ways = list(product((True, False), repeat=3))
    assert len(ways) == 8
    chance = {way: math.prod(p if gone else 1 - p for gone in way) for way in ways}
    assert sum(any(way) for way in ways) == 7
    assert f.share == pytest.approx(sum(chance[way] for way in ways if any(way)))
    assert f.all_share == pytest.approx(chance[True, True, True])
    # A gap begins when one of three goes while both the others stand.
    assert f.per_min == pytest.approx(3 * rate * 0.75**2)
    assert (round(100 * f.share), round(100 * f.share, 1)) == (58, 57.8)


def test_one_dot_is_the_studys():
    for pattern in engine.TURNS_PER_S:
        for told in engine.study(pattern):
            f = fig(pattern, told.step)
            assert f.share == pytest.approx(told.share)
            assert f.per_min == told.per_min
            assert f.all_share == told.share


def test_the_lots_come_to_the_figures_on_average():
    # Each run starts with every dot in sight, so a little less than the share is missing.
    for setup in (engine.Setup(), engine.Setup(dots=1), engine.Setup("slow", 4, 3)):
        runs = [engine.read(engine.together(engine.minute(setup, seed)), engine.LENGTH_S) for seed in range(3000)]
        share = sum(run.share for run in runs) / len(runs)
        want = engine.figures(setup).share
        assert want - 0.06 < share < want + 0.01


def test_a_lot_never_runs_out_of_whiles():
    for step in (1, 7):
        for seed in range(500):
            for spans in engine.minute(engine.Setup("fast", step), seed):
                assert 2 * len(spans) < engine.WHILES / 2
                assert all(0 < start <= end <= engine.LENGTH_S for start, end in spans)


def test_spans_that_touch_or_overlap_are_one_gap():
    dots = [((1.0, 2.0), (5.0, 6.0)), ((1.5, 3.0),), ((3.0, 4.0), (5.2, 5.4))]
    assert engine.together(dots) == ((1.0, 4.0), (5.0, 6.0))
    assert engine.together([(), ()]) == ()


def test_a_run_is_read_as_the_study_reads_its_minutes():
    told = engine.read([(2.0, 4.0), (10.0, 11.0)], 20.0)
    assert (told.share, told.count, told.per_min, told.gone_s) == (0.15, 2, 6.0, 1.5)
    nothing = engine.read([], 30.0)
    assert (nothing.share, nothing.count, nothing.gone_s) == (0, 0, None)
    assert (engine.LENGTH_S, engine.LEAST_S) == (30, 10)


def test_the_pattern_turns_as_in_the_study():
    assert round(fig().turn_s, 1) == 2.7
    assert round(fig("slow").turn_s) == 43
    assert fig("static").turn_s is None and fig("none").turn_s is None
    assert engine.TURNS_PER_S["fast"] == 0.37
    # Past the dots: the circle through them, once a turn.
    assert fig().past_deg_s == pytest.approx(2 * math.pi * 5.45 / fig().turn_s)
    assert fig("static").past_deg_s == 0


def test_the_seat_gives_the_studys_angles():
    # 15 degrees at 70 cm are 18.4 cm; the study's screen, 25 degrees, would be 31 cm.
    wide = 2 * 70 * math.tan(math.radians(7.5))
    assert round(wide, 1) == 18.4
    assert fig(wide_cm=wide).away_cm == pytest.approx(70)
    assert (engine.PICTURE_DEG, engine.OUT_DEG) == (15, 5.45)
    # A dot and its empty disc stand inside the picture.
    assert engine.OUT_DEG + engine.CLEAR_DEG / 2 < engine.PICTURE_DEG / 2
    assert engine.DOT_DEG[1] < engine.CLEAR_DEG


def test_the_brightness_steps_are_the_studys():
    assert round(10**engine.STEP_DECADES, 1) == 1.4
    assert all(len(row) == engine.STEPS[1] for table in (engine.SHARES_PCT, engine.RATES) for row in table.values())


def test_what_the_page_tells_of_the_two_studies():
    assert PERSONS == 5
    assert EARLIER["persons"] == 6
    assert EARLIER["pct"] == (18, 55, 39)
    assert EARLIER["gone_s"] == (0.9, 2.8)
    # About half a second, for the beginning as for the end: the length changes by less than a tenth.
    late, back = EARLIER["press_s"]
    assert 0.35 < back < late < 0.5
    assert late - back < 0.1


@pytest.mark.parametrize(
    ("bad", "says"),
    [
        ({"pattern": "backwards"}, "fast or slow"),
        ({"step": 0}, "step 1 to 7"),
        ({"step": 8}, "step 1 to 7"),
        ({"dots": 2}, "one dot or three"),
        ({"wide_cm": 3.9}, "picture is 4 to 40"),
        ({"dot_deg": math.nan}, "a dot is 0.3 to 1.2"),
    ],
)
def test_a_setting_outside_the_bounds_is_refused(bad, says):
    with pytest.raises(ValueError, match=says):
        engine.Setup(**bad)


def test_a_run_that_cannot_be_is_refused():
    with pytest.raises(ValueError, match="at least 10 s"):
        engine.read([], 9.9)
    for spans in ([(3.0, 5.0), (4.0, 6.0)], [(3.0, 31.0)], [(5.0, 4.0)], [(-1.0, 2.0)]):
        with pytest.raises(ValueError, match="in order inside the run"):
            engine.read(spans, 30.0)
