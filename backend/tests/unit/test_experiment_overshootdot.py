"""The dot that runs on (``overshootdot``): the study's figures as the page tells them, the run's twelve passes, the mean
with its range, the model that points in the reader's place, and the rule beside the laboratory.

Every figure in the page's sentences is asserted here.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import overshootdot as checks
from staunlabor.domain.experiments import representational_momentum as engine

#: Merz (2022), table 2, the same nine pixel steps at the persons' own computers, minutes of arc.
ONLINE = (2.39, 4.85, 5.10, 8.04, 6.72, 11.56, 18.10, 23.87, 26.35)
#: The same study's means over four comparable speeds, in the laboratory and at home, how many persons took part in each, and
#: how far below the end the laboratory's pointed, continuous motion.
MATCHED = (28.02, 8.28)
PERSONS = (27, 31)
TOO_LOW = 5.04


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_in_the_laboratory_the_shift_grew_with_every_speed_and_the_time_shrank():
    rows = engine.laboratory()
    assert [r.shift_arcmin for r in rows] == sorted(r.shift_arcmin for r in rows)
    assert [r.lead_ms for r in rows] == sorted((r.lead_ms for r in rows), reverse=True)
    # The page's sentences: 6 to 62 minutes of arc, about a tenth of a degree and a whole one; 50 to 15 ms.
    assert (round(rows[0].shift_arcmin), round(rows[-1].shift_arcmin)) == (6, 62)
    assert (round(rows[0].speed_deg_s), round(rows[-1].speed_deg_s)) == (2, 69)
    assert (round(rows[0].lead_ms), round(rows[-1].lead_ms)) == (50, 15)
    # 35 times as fast, ten times as far.
    assert round(rows[-1].speed_deg_s / rows[0].speed_deg_s) == 35
    assert round(rows[-1].shift_arcmin / rows[0].shift_arcmin) == 10
    # The page's trick: at 20 degrees a second the time has about halved.
    assert round(rows[3].speed_deg_s) == 20
    assert round(rows[3].lead_ms) == 26


def test_the_spread_between_the_persons_is_as_large_as_the_shift():
    # At the six slowest speeds the standard deviation is the larger of the two.
    larger = [r.spread_arcmin > r.shift_arcmin for r in engine.laboratory()]
    assert larger == [True] * 6 + [False] * 3


def test_at_home_the_persons_pointed_too_far_as_well():
    # The study's own mean of the nine steps.
    assert sum(ONLINE) / len(ONLINE) == pytest.approx(11.89, abs=0.005)
    assert min(ONLINE) > 0
    # Just under a third as far as in the laboratory, at comparable speeds.
    assert 0.29 < MATCHED[1] / MATCHED[0] < 1 / 3
    assert PERSONS == (27, 31)
    assert round(TOO_LOW) == 5


def test_the_cases_words_give_the_studys_screen_in_the_pages_units():
    # 45 cm from 47.3 cm; 10 of 1680 pixels, 60 times a second; 450 pixels; the shifts in degrees.
    assert round(45 / 47.3, 2) == 0.95
    assert round(100 * 10 * 60 / 1680, 1) == 35.7
    assert round(100 * 450 / 1680, 1) == 26.8
    assert (round(5.94 / 60, 3), round(62.22 / 60, 3)) == (0.099, 1.037)
    assert (engine.BEFORE_MS, engine.AFTER_MS) == (600, 500)


def test_a_run_has_every_speed_twice_each_way_inside_the_picture():
    for seed in range(200):
        passes = engine.plan(seed)
        assert len(passes) == 12
        for speed in engine.RUN_SPEEDS:
            assert sorted(p.heading for p in passes if p.speed_pct_s == speed) == [-1, -1, 1, 1]
        for p in passes:
            begin = p.end_pct - p.heading * engine.WAY_PCT
            assert 10 <= begin <= 90
            assert 15 <= p.end_pct <= 85
    assert engine.plan(1) != engine.plan(2)


def test_the_slowest_dot_is_seen_for_longer_than_the_fastest():
    assert [engine.way_ms(engine.WAY_PCT, v) for v in engine.RUN_SPEEDS] == [1800, 900, 450]


def test_an_aim_always_off_to_one_side_falls_out_of_the_mean():
    for seed in range(20):
        shifts = [engine.shift_pct(p.heading, p.end_pct, p.end_pct + 1.3) for p in engine.plan(seed)]
        assert engine.tally(shifts).mean == pytest.approx(0, abs=1e-12)
        assert engine.shift_pct(-1, 40, 38) == 2


@pytest.mark.parametrize("count", engine.T95)
def test_the_factors_leave_five_percent_outside(count):
    freedom = count - 1
    norm = math.gamma((freedom + 1) / 2) / math.sqrt(freedom * math.pi) / math.gamma(freedom / 2)
    steps, end = 20_000, engine.T95[count]
    inside = 2 * sum(
        norm * (1 + ((i + 0.5) * end / steps) ** 2 / freedom) ** (-(freedom + 1) / 2) * end / steps
        for i in range(steps)
    )
    assert inside == pytest.approx(0.95, abs=1e-4)


def test_the_mean_stands_with_its_range():
    of_four = engine.tally([1, 2, 3, 4])
    assert of_four.mean == 2.5
    assert of_four.band == pytest.approx(3.182 * math.sqrt(5 / 3) / 2)
    for wrong in ([], [1.0], [1.0] * 5):
        with pytest.raises(ValueError, match="4 pointings"):
            engine.tally(wrong)


def test_the_model_points_ahead_by_the_speed_times_the_time():
    still = engine.Setup(scatter_pct=0.0)
    passes = engine.plan(3)
    for p, pointed in zip(passes, engine.answers(still, passes, 9), strict=True):
        assert engine.shift_pct(p.heading, p.end_pct, pointed) == pytest.approx(p.speed_pct_s * 0.03)
    # The model's scatter is normal: a spread of 1 and a mean of naught over many draws.
    page = engine.Setup(run_on_ms=0.0)
    off = [
        engine.shift_pct(p.heading, p.end_pct, at)
        for seed in range(400)
        for p, at in zip(engine.plan(seed), engine.answers(page, engine.plan(seed), seed + 1000), strict=True)
    ]
    mean = sum(off) / len(off)
    assert mean == pytest.approx(0, abs=0.05)
    assert math.sqrt(sum((x - mean) ** 2 for x in off) / len(off)) == pytest.approx(1, abs=0.04)


def test_the_model_never_points_outside_the_picture():
    wild = engine.Setup(run_on_ms=60.0, scatter_pct=3.0)
    for seed in range(300):
        assert all(0 < x < 100 for x in engine.answers(wild, engine.plan(seed), seed))


def test_no_single_time_fits_the_slow_and_the_fast_dot():
    # The page's start: 30 ms put the slow dot too near and the fast one too far.
    slow, middle, fast = (engine.figures(engine.Setup(speed_pct_s=v)) for v in engine.RUN_SPEEDS)
    assert [round(f.speed_deg_s, 1) for f in (slow, middle, fast)] == [5.7, 11.3, 22.6]
    assert [round(f.ahead_arcmin) for f in (slow, middle, fast)] == [10, 20, 41]
    assert [round(f.laboratory_arcmin or 0) for f in (slow, middle, fast)] == [17, 29, 32]
    assert [f.ahead_pct for f in (slow, middle, fast)] == [0.75, 1.5, 3.0]


def test_the_overviews_cross_stands_as_far_ahead_as_the_laboratorys():
    # The preview's dot goes from 12 to 66 % of the width in 1.3 s; its cross stands 2 % ahead.
    f = engine.figures(engine.Setup(speed_pct_s=(66 - 12) / 1.3))
    assert round((f.laboratory_arcmin or 0) / 60 / f.width_deg * 100) == 2


def test_the_laboratory_is_silent_beyond_its_speeds():
    slow = engine.figures(engine.Setup(widths_away=6.0, speed_pct_s=3.0))
    assert (slow.laboratory_arcmin, slow.laboratory_ms) == (None, None)
    assert engine.figures(engine.Setup(widths_away=0.8, speed_pct_s=130.0)).laboratory_arcmin is None


def test_a_picture_two_and_a_half_widths_away_spans_23_degrees():
    assert round(engine.figures(engine.Setup()).width_deg) == 23
    # One minute of arc is a sixtieth of a degree: the page's 29 minutes are half of one.
    assert engine.figures(engine.Setup()).laboratory_ms == pytest.approx(42.75, abs=0.01)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"widths_away": 0.7}, "one sits 0.8 to 6"),
        ({"speed_pct_s": 131.0}, "the dot goes 3 to 130"),
        ({"run_on_ms": -1.0}, "it runs on for 0 to 60"),
        ({"scatter_pct": math.nan}, "a pointing scatters by 0 to 3"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        engine.Setup(**change)
