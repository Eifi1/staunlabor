"""A gram more or less (``just_noticeable.py``, the page ``weber``): every figure its prose states, the
model against its own quadratic and against drawn runs, and what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import just_noticeable as engine
from staunlabor.domain.experiments.just_noticeable import Answer, Hand, figures

PAGE = Hand()


def _right(weight: float, more: float) -> int:
    return round(100 * figures(Hand(weight_g=weight, more_g=more)).right)


def test_five_grams_are_felt_on_a_hundred_and_not_on_a_thousand() -> None:
    assert _right(100, 5) == 80
    assert _right(1000, 5) == 54
    # The same share instead of the same amount.
    assert _right(1000, 50) == 83
    assert figures(PAGE).noticeable_g == pytest.approx(3.9, abs=0.05)
    assert figures(Hand(weight_g=1000)).noticeable_g == pytest.approx(35.0, abs=0.05)


def test_the_share_is_the_same_for_heavy_things_and_grows_for_light_ones() -> None:
    share = {g: 100 * figures(Hand(weight_g=g)).noticeable_share for g in (10, 100, 200, 1000, 2000)}
    assert {g: round(s, 1) for g, s in share.items()} == {10: 18.5, 100: 3.9, 200: 3.6, 1000: 3.5, 2000: 3.5}
    assert 100 * figures(PAGE).fraction == pytest.approx(3.5, abs=0.05)


def test_a_kilogram_takes_nearly_nine_times_the_grams() -> None:
    assert figures(Hand(weight_g=1000)).noticeable_g / figures(PAGE).noticeable_g == pytest.approx(8.9, abs=0.05)
    # In the run's own example (`weber-run.tsx`) the lower line is 12 per cent longer.
    upper, lower = 220, 246.4
    assert round(100 * (lower / upper - 1), 6) == 12


def test_the_two_spreads_are_the_lifting_studys_rounded() -> None:
    spread, floor = engine.fitted()
    assert engine.LIFTED_BY == 9
    assert (round(spread, 3), round(floor, 1)) == (PAGE.spread, PAGE.floor_g) == (0.036, 1.9)
    for size, share in ((engine.LIGHT_G, engine.LIGHT_SHARE), (engine.HEAVY_G, engine.HEAVY_SHARE)):
        assert engine.chance(size, share * size, spread, floor) == pytest.approx(engine.LIFTED_RIGHT, abs=1e-9)
        assert engine.chance(size, share * size, PAGE.spread, PAGE.floor_g) == pytest.approx(0.85, abs=0.005)


def test_the_tricks_chart_says_what_must_be_added_for_85_in_100() -> None:
    more = {g: engine.noticeable(g, PAGE.spread, PAGE.floor_g, engine.LIFTED_RIGHT) for g in (10, 100, 1000)}
    assert {g: round(m, 1) for g, m in more.items()} == {10: 2.9, 100: 6.1, 1000: 54.3}


@pytest.mark.parametrize("size", [1.0, 10.0, 137.0, 5000.0])
@pytest.mark.parametrize("spread, floor", [(0.005, 0.0), (0.036, 1.9), (0.3, 20.0)])
def test_the_noticeable_difference_is_told_rightly_as_often_as_asked(size: float, spread: float, floor: float) -> None:
    for share in (0.55, engine.NOTICED, 0.95):
        more = engine.noticeable(size, spread, floor, share)
        assert engine.chance(size, more, spread, floor) == pytest.approx(share, abs=1e-9)


def test_the_short_formulas_hold_where_the_page_says() -> None:
    z = engine.normal_point(0.75)
    assert round(z, 3) == 0.674
    # ΔI ≈ z·√2·√(w²I² + s²): up to two per cent low at the page's start, and Weber's fraction from it.
    for grams in (10, 100, 1000):
        rule = z * math.sqrt(2) * engine.scatter(grams, PAGE.spread, PAGE.floor_g)
        assert 0.98 < rule / figures(Hand(weight_g=grams)).noticeable_g < 1
    assert round(rule, 1) == 34.4
    assert round(100 * z * math.sqrt(2) * PAGE.spread, 1) == 3.4


def test_fechners_steps_are_even_only_far_from_the_threshold() -> None:
    def steps(first: float, last: float, floor: float) -> int:
        return len(engine.ladder(first, last, PAGE.spread, floor)) - 1

    assert (steps(100, 1000, 1.9), steps(10, 100, 1.9)) == (65, 35)
    assert (steps(100, 1000, 0), steps(10, 100, 0)) == (67, 67)
    assert figures(PAGE).tenfold == 65
    # The first steps from 100 g, and one near 1000 g.
    assert [round(x, 1) for x in engine.ladder(100, 1000, 0.036, 1.9)[:3]] == [100, 103.9, 108.0]


def test_stevens_exponents_as_the_page_uses_them() -> None:
    # Twice the weight at his 1.45 for lifted weights; twice the length at 1.
    assert round(2**1.45, 1) == 2.7


def test_the_lines_need_seven_per_cent_in_the_mean() -> None:
    assert 100 * engine.noticeable(1, engine.LINE_SPREAD, 0) == pytest.approx(6.9, abs=0.05)
    assert 100 * engine.STEPS[0] == 24
    assert round(100 * engine.STEPS[-1], 1) == 1.1
    assert engine.LONG / engine.SHORT == 4
    # An edge of the drawing's 400 units on a phone 340 pixels wide: the smallest difference of a short line.
    assert engine.SHORT * engine.STEPS[-1] * 340 / 400 == pytest.approx(0.5, abs=0.05)


def test_a_course_mixes_short_and_long_evenly() -> None:
    for count in engine.COUNTS:
        course = engine.course(engine.EXHIBIT_SEED, count)
        assert len(course) == engine.PRACTICE + count
        assert sum(course[engine.PRACTICE :]) == count // 2
    assert engine.course(1, 40) != engine.course(2, 40)


def test_a_pair_differs_by_its_step_and_fits_the_drawing() -> None:
    uppers = 0
    for index in range(200):
        for long in (False, True):
            step = index % len(engine.STEPS)
            p = engine.pair(7, index, long, step)
            longer, size = max(p.upper, p.lower), min(p.upper, p.lower)
            assert longer / size - 1 == pytest.approx(engine.STEPS[step])
            assert p.upper_longer == (p.upper > p.lower)
            assert longer <= 360 and size >= 54
            assert abs(p.upper_at) <= 1 and abs(p.lower_at) <= 1
            uppers += p.upper_longer
    assert 160 < uppers < 240


def test_two_right_go_down_and_one_wrong_goes_up() -> None:
    def after(marks: str) -> int:
        # The other length's answers in between change nothing.
        answers = [a for m in marks for a in (Answer(False, 0, m == "+"), Answer(True, 0, False))]
        return engine.step_after(answers, False)

    assert [after(m) for m in ("", "+", "++", "+++", "++++")] == [0, 0, 1, 1, 2]
    assert [after(m) for m in ("-", "++-", "+++-", "++++-+", "++++-++")] == [0, 0, 0, 1, 2]
    assert after("+" * 60) == len(engine.STEPS) - 1


def test_the_models_runs_say_how_much_a_run_can_tell() -> None:
    decided = {}
    truth = engine.noticeable(1, engine.LINE_SPREAD, 0)
    held = bounded = 0
    for count in engine.COUNTS:
        runs = [engine.compare(engine.take(engine.LINE_SPREAD, seed, count)) for seed in range(RUNS)]
        line = math.log(engine.DECIDED)
        decided[count] = (sum(r.for_share >= line for r in runs) / RUNS, sum(r.for_share <= -line for r in runs) / RUNS)
        for fit in (f for r in runs for f in (r.short, r.long)):
            if fit.low is not None and fit.high is not None:
                bounded += 1
                held += fit.low <= truth <= fit.high
    # "About a third", "just under two thirds", and wrongly "at most two in a hundred".
    assert decided[40][0] == pytest.approx(1 / 3, abs=0.02)
    assert 0.6 < decided[80][0] < 2 / 3
    assert max(wrong for _, wrong in decided.values()) <= 0.02
    assert held / bounded > 0.93


#: Drawn runs of each length. A thousand give 34.0 and 63.8 % for the share, 0.8 and 0.6 % for the amount.
RUNS = 300


def test_the_fit_knows_when_the_answers_say_nothing() -> None:
    perfect = [Answer(long, min(i // 2, 9), True) for i in range(20) for long in (False, True)]
    found = engine.compare(perfect)
    assert found.short.share is None and found.short.low is None and found.short.high is not None
    guessed = [Answer(long, 0, i % 2 == 0) for i in range(20) for long in (False, True)]
    lost = engine.compare(guessed)
    assert lost.long.share is None and lost.long.high is None and lost.long.low is not None
    empty = engine.compare([])
    assert empty.short == engine.Fit(count=0, right=0, share=None, low=None, high=None)
    assert empty.for_share == 0


def test_an_eye_that_goes_by_the_amount_is_found_out() -> None:
    # The long lines told apart at a quarter of the short ones' share: the same amount for both.
    answers = [Answer(False, 2, i % 4 != 0) for i in range(60)] + [Answer(True, 6, i % 4 != 0) for i in range(60)]
    assert engine.compare(answers).for_share < -math.log(engine.DECIDED)
    alike = [Answer(long, 3, i % 4 != 0) for i in range(60) for long in (False, True)]
    assert engine.compare(alike).for_share > math.log(engine.DECIDED)


@pytest.mark.parametrize(
    "bad",
    [
        {"weight_g": 0.5},
        {"weight_g": 5001},
        {"weight_g": math.nan},
        {"more_g": 0},
        {"more_g": 1001},
        {"spread": 0.004},
        {"spread": 0.31},
        {"floor_g": -0.1},
        {"floor_g": 21},
    ],
)
def test_a_hand_out_of_bounds_is_refused(bad: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        Hand(**bad)


def test_other_nonsense_is_refused() -> None:
    for share in (0.0, 1.0):
        with pytest.raises(ValueError, match="between"):
            engine.normal_point(share)
    with pytest.raises(ValueError, match="one half"):
        engine.noticeable(100, 0.036, 1.9, 0.5)
    with pytest.raises(ValueError, match="never gets there"):
        engine.noticeable(100, 1.5, 0)
    for first, last in ((0, 10), (10, 10), (1, 1001)):
        with pytest.raises(ValueError, match="the steps lead"):
            engine.ladder(first, last, 0.036, 1.9)
    with pytest.raises(ValueError, match="never end"):
        engine.ladder(1, 10, 0.001, 0)
    for count in (0, 41, 202):
        with pytest.raises(ValueError, match="in twos"):
            engine.course(1, count)
    for seed in (-1, 2**32):
        with pytest.raises(ValueError, match="32 bits"):
            engine.course(seed, 40)
    with pytest.raises(ValueError, match="no such step"):
        engine.pair(1, 0, False, 10)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("weber")}
    assert list(found) == ["equation", "lines", "light", "doubled", "steps", "stairs"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert round(found["equation"].expected, 1) == 96.6
    assert round(found["lines"].measured, 1) == 81.0
    assert round(found["light"].measured, 1) == 85.4
    assert found["steps"].measured == 67 and round(found["steps"].expected) == 68
    assert round(found["stairs"].measured, 1) == 70.2
