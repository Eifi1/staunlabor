"""The one red thing's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: Treisman and Gelade's 28.7, 67.1 and
3.8 ms a letter and their ratio of 0.43, what their lines give at 30 letters; the page's 30 things, 60 ms a look
and 400 ms for the rest; 15.5 looks and 1330 ms among red ones, 8.5 and 910 with half of them red, 460 with none;
2200 ms without a T; Wolfe and Horowitz's 20 to 50 ms a thing around the model's 30; the model against drawn searches; the
visitor's run and its line; the refusals; the checks.
"""

from __future__ import annotations

import math
import statistics
from collections import Counter
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import findred_figures
from staunlabor.domain.experiments import visual_search as vs

pytestmark = pytest.mark.unit

PAGE = vs.Search()
HALF = vs.Search(red_share=0.5)
BLUE = vs.Search(red_share=0.0)
#: What Wolfe and Horowitz (2017) give for a T among Ls, ms a thing.
T_AMONG_LS = (20, 50)


def _measured(line: tuple[float, float], letters: int) -> float:
    return line[0] + line[1] * letters


def test_the_page_starts_with_thirty_red_things_and_treisman_s_sixty_milliseconds():
    assert (PAGE.things, PAGE.red_share, PAGE.look_ms, PAGE.start_ms) == (30, 1.0, 60.0, 400.0)
    assert (vs.COLUMNS, vs.ROWS, vs.MOST_THINGS) == (8, 6, 48)


def test_treisman_and_gelade_s_lines_say_what_the_page_tells():
    assert vs.JOINED_THERE == (398.0, 28.7) and vs.JOINED_GONE == (397.0, 67.1) and vs.COLOUR_THERE == (455.0, 3.8)
    assert vs.CARDS == (1, 5, 15, 30)
    assert f"{vs.JOINED_THERE[1] / vs.JOINED_GONE[1]:.2f}" == "0.43"
    # At 30 letters: 1.3 s, 2.4 s, and 0.6 s for the letter of its own colour.
    assert [f"{_measured(line, 30) / 1000:.1f}" for line in (vs.JOINED_THERE, vs.JOINED_GONE, vs.COLOUR_THERE)] == [
        "1.3",
        "2.4",
        "0.6",
    ]
    # Between the model's two assumptions: a letter without the T costs about 60 ms, twice one with it 57.
    assert 55 < 2 * vs.JOINED_THERE[1] < PAGE.look_ms < vs.JOINED_GONE[1] < 70


def test_among_red_things_the_model_looks_at_half_of_them_on_average():
    f = findred_figures(PAGE)
    assert (f.candidates, f.looks, f.looks_gone) == (30, 15.5, 30)
    assert (f.there_ms, f.soonest_ms, f.latest_ms, f.gone_ms) == (1330.0, 460.0, 2200.0, 2200.0)
    assert f"{f.spread_ms:.0f}" == "519"
    assert (f.slope_ms, f.slope_gone_ms) == (30.0, 60.0)
    assert T_AMONG_LS[0] < f.slope_ms < T_AMONG_LS[1]


def test_with_half_of_them_red_the_way_is_half_as_long():
    f = findred_figures(HALF)
    assert (f.candidates, f.looks, f.there_ms, f.looks_gone) == (16, 8.5, 910.0, 15)
    assert (f.slope_ms, f.slope_gone_ms) == (15.0, 30.0)


def test_with_no_other_red_one_look_is_enough_however_many_there_are():
    for things in range(2, vs.MOST_THINGS + 1):
        f = findred_figures(replace(BLUE, things=things))
        assert (f.candidates, f.there_ms, f.latest_ms, f.spread_ms, f.gone_ms) == (1, 460.0, 460.0, 0.0, 460.0)
        assert f.slope_ms == f.slope_gone_ms == 0.0


def test_the_sum_over_the_places_is_the_closed_form_at_every_setting():
    for things in range(2, vs.MOST_THINGS + 1):
        for tenth in range(11):
            f = findred_figures(vs.Search(things=things, red_share=tenth / 10))
            c = f.candidates
            assert 1 <= c <= things and 1 <= f.looks_gone <= things
            assert f.looks == pytest.approx((c + 1) / 2, rel=1e-12)
            assert f.spread_ms == pytest.approx(60 * math.sqrt((c * c - 1) / 12), abs=1e-9)
            assert f.soonest_ms <= f.there_ms <= f.latest_ms


def test_the_slopes_are_those_of_the_times_but_for_the_rounding():
    for share in (0.0, 0.3, 0.5, 1.0):
        few, many = (findred_figures(vs.Search(things=n, red_share=share)) for n in (8, 48))
        assert (many.there_ms - few.there_ms) / 40 == pytest.approx(few.slope_ms, abs=30 / 40)
        assert (many.gone_ms - few.gone_ms) / 40 == pytest.approx(few.slope_gone_ms, abs=60 / 40)


def test_a_field_has_one_t_or_none_and_the_red_ones_asked_for():
    corners: Counter[int] = Counter()
    for seed in range(400):
        for s, red, red_gone in ((PAGE, 30, 30), (HALF, 16, 15), (BLUE, 1, 0)):
            there, gone = vs.field(s, True, seed), vs.field(s, False, seed)
            assert len(there) == len(gone) == 30
            assert len({t.place for t in there}) == 30 and all(0 <= t.place < vs.MOST_THINGS for t in there)
            assert [t.target for t in there] == [True] + [False] * 29 and there[0].red
            assert not any(t.target for t in gone)
            assert (sum(t.red for t in there), sum(t.red for t in gone)) == (red, red_gone)
            assert all(-1 <= t.dx < 1 and -1 <= t.dy < 1 and t.turn in range(4) for t in there)
        corners[vs.field(PAGE, True, seed)[0].place] += 1
    # The T turns up all over the field.
    assert len(corners) > 45
    assert vs.field(PAGE, True, 7) == vs.field(PAGE, True, 7) != vs.field(PAGE, True, 8)


def test_the_drawn_searches_look_at_red_things_only_and_take_the_mean():
    lengths = []
    for seed in range(3000):
        things = vs.field(HALF, True, seed)
        seen = vs.way(things, seed)
        assert things[seen[-1]].target and not any(things[i].target for i in seen[:-1])
        assert len(set(seen)) == len(seen) and all(things[i].red for i in seen)
        lengths.append(len(seen))
    # One search strays by 4.6 looks, so 3000 fix the mean to 0.08.
    assert statistics.fmean(lengths) == pytest.approx(8.5, abs=0.3)
    assert (min(lengths), max(lengths)) == (1, 16)
    # Without a T every red one is looked at; among blue ones only, a single look.
    assert len(vs.way(vs.field(HALF, False, 1), 1)) == 15
    assert len(vs.way(vs.field(BLUE, False, 1), 1)) == len(vs.way(vs.field(BLUE, True, 1), 1)) == 1


def test_a_run_has_every_size_as_often_with_a_t_as_without():
    assert (vs.SIZES, vs.REPEATS, vs.PRACTICE, vs.FEWEST) == ((6, 18, 30), (4, 8), 2, 6)
    for repeats, count in zip(vs.REPEATS, (24, 48), strict=True):
        run = vs.session(3, repeats)
        assert len(run) == vs.PRACTICE + count
        assert [t.there for t in run[: vs.PRACTICE]] == [True, False]
        kinds = Counter((t.things, t.there) for t in run[vs.PRACTICE :])
        assert set(kinds.values()) == {repeats} and len(kinds) == 6
        assert len({t.seed for t in run}) == len(run)
    assert vs.session(3, 4) != vs.session(4, 4)


def _sat(s: vs.Search, seed: int, repeats: int) -> list[vs.Answer]:
    """The model's own answers to a run."""
    out = []
    for trial in vs.session(seed, repeats)[vs.PRACTICE :]:
        things = vs.field(replace(s, things=trial.things), trial.there, trial.seed)
        ms = s.start_ms + s.look_ms * len(vs.way(things, trial.seed))
        out.append(vs.Answer(trial.things, trial.there, True, ms))
    return out


def test_the_line_through_a_run_finds_the_model_s_slopes():
    for s, there, gone in ((PAGE, 30.0, 60.0), (HALF, 15.0, 30.0), (BLUE, 0.0, 0.0)):
        slopes, held = [], 0
        for seed in range(300):
            answers = _sat(s, seed, 4)
            line = vs.fit(answers, True)
            assert line is not None
            slopes.append(line.slope_ms)
            held += abs(line.slope_ms - there) <= 2 * line.error_ms + 1e-9
            without = vs.fit(answers, False)
            assert without is not None
            assert without.slope_ms == pytest.approx(gone, abs=1e-9)
            assert without.error_ms == pytest.approx(0.0, abs=1e-9)
        assert statistics.fmean(slopes) == pytest.approx(there, abs=1.5)
        # Twice the standard error holds the slope in about nine runs of ten.
        assert held / 300 > 0.85


def test_the_line_is_the_textbook_s_and_leaves_wrong_answers_out():
    times = [(6, 500.0), (6, 560.0), (18, 800.0), (18, 900.0), (30, 1200.0), (30, 1100.0)]
    answers = [vs.Answer(n, True, True, ms) for n, ms in times]
    line = vs.fit([*answers, vs.Answer(30, True, False, 9000.0), vs.Answer(6, False, True, 50.0)], True)
    assert line is not None
    known = statistics.linear_regression([n for n, _ in times], [ms for _, ms in times])
    assert line.slope_ms == pytest.approx(known.slope, rel=1e-12)
    assert line.start_ms == pytest.approx(known.intercept, rel=1e-12)
    left = sum((ms - known.intercept - known.slope * n) ** 2 for n, ms in times)
    assert line.error_ms == pytest.approx(math.sqrt(left / 4 / (4 * 144)), rel=1e-12)
    assert vs.fit(answers[:5], True) is None and vs.fit(answers, False) is None
    assert vs.fit([vs.Answer(6, True, True, 500.0 + i) for i in range(8)], True) is None


def test_the_engine_refuses_what_the_page_cannot_show():
    for things in (1, 49, 20.0, True):
        with pytest.raises(ValueError, match="2 to 48 things"):
            vs.Search(things=things)  # type: ignore[arg-type]
    for share in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="naught to 1"):
            vs.Search(red_share=share)
    for look_ms in (9.0, 151.0, math.inf):
        with pytest.raises(ValueError, match="10 to 150 ms"):
            vs.Search(look_ms=look_ms)
    for start_ms in (199.0, 801.0, math.nan):
        with pytest.raises(ValueError, match="200 to 800 ms"):
            vs.Search(start_ms=start_ms)
    for seed in (-1, 2**32, 1.0, True):
        with pytest.raises(ValueError, match="32 bits"):
            vs.field(PAGE, True, seed)  # type: ignore[arg-type]
    for repeats in (0, 21, True):
        with pytest.raises(ValueError, match="1 to 20 times"):
            vs.session(1, repeats)


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("findred")}
    assert list(found) == ["half", "ratio", "guided", "all_red", "pops", "spread"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert found["ratio"].expected == 0.43 and f"{found['ratio'].measured:.3f}" == "0.428"
    assert found["all_red"].expected == 1330.0 and found["pops"].expected == 460.0
    assert found["pops"].setting["things"] == 48 and f"{found['spread'].expected:.0f}" == "519"
