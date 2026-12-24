"""After the best comes the middling (``regression_mean.py``, the page ``regression``): every figure its prose
states; the crowd's draws and picks; what a large crowd does against Python's own normal distribution and
against many drawn crowds; the lot and its doubt; Galton's table against his totals; the refusals."""

from __future__ import annotations

import json
import math
import statistics
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import regression_mean as e

PAGE = e.Crowd()
NORMAL = statistics.NormalDist()
ROOT = Path(__file__).parents[3]
CM = 2.54


def _words() -> dict:
    path = ROOT / "frontend/src/shared/i18n/locales/en.json"
    return json.loads(path.read_text(encoding="utf-8"))["experiments"]["regression"]


# ── the page's crowd ─────────────────────────────────────────────────────────


def test_the_page_starts_with_a_hundred_half_skill_and_no_effect_of_the_words():
    assert (PAGE.people, PAGE.share, PAGE.skill, PAGE.praise, PAGE.blame, PAGE.lot) == (100, 0.1, 0.5, 0.0, 0.0, False)


def test_the_best_ten_fall_and_the_worst_ten_rise_with_nobody_having_done_anything():
    f = e.figures(PAGE)
    assert f.picked == 10
    assert (round(f.best.first, 1), round(f.best.second, 1), round(f.best.change, 1)) == (68.0, 59.3, -8.7)
    assert (round(f.worst.first, 1), round(f.worst.second, 1), round(f.worst.change, 1)) == (36.0, 43.4, 7.4)
    assert (f.best.back, f.worst.back) == (9, 8)
    assert f.best.told is f.best.difference is f.doubt is None


def test_backwards_in_time_the_best_of_the_second_test_had_been_less_good_in_the_first():
    first, second = e.backwards(PAGE)
    assert (round(first, 1), round(second, 1)) == (61.6, 67.1)
    # The words cannot reach back.
    assert e.backwards(replace(PAGE, praise=5.0, blame=-5.0)) == (first, second)


def test_the_crowd_is_as_spread_out_in_the_second_test_as_in_the_first():
    f = e.figures(PAGE)
    assert (round(f.spread_first, 1), round(f.spread_second, 1)) == (9.0, 9.5)
    many = [e.figures(replace(PAGE, people=1000, seed=s)) for s in range(200)]
    assert statistics.mean(m.spread_first for m in many) == pytest.approx(10, abs=0.05)
    assert statistics.mean(m.spread_second for m in many) == pytest.approx(10, abs=0.05)


def test_who_is_picked_are_the_highest_and_the_lowest_scores():
    run = e.tests(PAGE)
    ordered = sorted(run.first)
    assert sorted(run.first[i] for i in run.best) == ordered[-10:]
    assert sorted(run.first[i] for i in run.worst) == ordered[:10]
    assert run.praised == run.best
    assert run.scolded == run.worst


def test_the_seed_draws_the_crowd_and_the_same_seed_the_same():
    assert e.tests(PAGE) == e.tests(PAGE)
    assert e.tests(PAGE).first != e.tests(replace(PAGE, seed=1887)).first


def test_a_drawn_crowd_has_the_correlation_of_its_skill():
    for skill in (0.0, 0.5, 0.9):
        firsts, seconds = [], []
        for seed in range(20):
            run = e.tests(e.Crowd(people=1000, skill=skill, seed=seed))
            firsts += run.first
            seconds += run.second
        assert statistics.correlation(firsts, seconds) == pytest.approx(skill, abs=0.02)


# ── what to expect ───────────────────────────────────────────────────────────


def test_half_skill_keeps_half_of_the_distance_to_the_middle():
    assert e.foreseen(70.0, 0.5) == 60.0
    assert e.foreseen(30.0, 0.5) == 40.0
    assert e.foreseen(70.0, 0.0) == 50.0
    assert e.foreseen(70.0, 1.0) == 70.0


def test_the_best_tenth_of_a_large_crowd_lies_17_5_points_ahead_and_falls_by_8_8():
    f = e.figures(PAGE)
    assert round(f.ahead, 1) == 17.5
    assert round(f.falls, 1) == 8.8
    assert round(e.MEAN + f.ahead, 1) == 67.5
    assert round(e.foreseen(e.MEAN + f.ahead, 0.5), 1) == 58.8


@pytest.mark.parametrize("share", e.SHARES)
def test_the_threshold_and_the_lead_are_those_of_the_normal_distribution(share):
    alpha = NORMAL.inv_cdf(1 - share)
    assert e.threshold(share) == pytest.approx(alpha, rel=1e-9)
    assert e.ahead(share) == pytest.approx(NORMAL.pdf(alpha) / share, rel=1e-9)


def test_the_normal_distribution_is_pythons():
    for x in (-9.0, -3.0, -0.5, 0.0, 1.0, 2.5, 9.0):
        assert e.normal_cdf(x) == pytest.approx(NORMAL.cdf(x), abs=1e-14)


def test_a_score_of_70_is_followed_by_a_lower_one_88_times_in_100_and_60_72_times():
    assert round(100 * e.less(70.0, 0.5)) == 88
    assert round(100 * e.less(60.0, 0.5)) == 72
    assert round(100 * e.less(e.MEAN + e.figures(PAGE).ahead, 0.5)) == 84
    assert e.less(50.0, 0.5) == 0.5
    assert e.less(70.0, 1.0) == 0.0
    # A crowd drawn to see it: those between 69 and 71.
    lower = [
        b < a
        for seed in range(150)
        for run in (e.tests(e.Crowd(people=1000, seed=seed)),)
        for a, b in zip(run.first, run.second, strict=True)
        if 69 < a < 71
    ]
    assert statistics.mean(lower) == pytest.approx(0.876, abs=0.02)


def test_in_1000_crowds_both_ends_moved_to_the_middle_in_998():
    crowds = [e.figures(replace(PAGE, seed=s)) for s in range(1000)]
    assert sum(f.best.change < 0 < f.worst.change for f in crowds) == 998
    assert statistics.mean(f.best.change for f in crowds) == pytest.approx(-8.6, abs=0.3)


def test_scolding_that_costs_3_points_still_seems_to_help_in_983_of_1000_crowds():
    assert sum(e.figures(replace(PAGE, blame=-3.0, seed=s)).worst.change > 0 for s in range(1000)) == 983


def test_all_skill_nothing_changes_and_all_luck_the_best_start_again_from_the_middle():
    still = e.figures(replace(PAGE, skill=1.0))
    assert (still.best.change, still.worst.change, still.best.back, still.worst.back) == (0.0, 0.0, 0, 0)
    luck = e.figures(e.Crowd(people=1000, skill=0.0))
    assert luck.best.second == pytest.approx(50, abs=2.5)
    assert luck.falls == luck.ahead


# ── words and the lot ────────────────────────────────────────────────────────


def test_a_word_moves_only_those_spoken_to():
    plain, spoken = e.tests(PAGE), e.tests(replace(PAGE, praise=2.0, blame=-3.0))
    for i in range(100):
        word = 2.0 if i in spoken.best else -3.0 if i in spoken.worst else 0.0
        assert spoken.second[i] - plain.second[i] == pytest.approx(word, abs=1e-12)
    assert spoken.first == plain.first


def test_the_lot_speaks_to_half_of_each_group():
    for people, share, half in ((100, 0.05, 2), (100, 0.1, 5), (1000, 0.25, 125)):
        run = e.tests(e.Crowd(people=people, share=share, lot=True))
        assert (len(run.praised), len(run.scolded)) == (half, half)
        assert set(run.praised) <= set(run.best)
        assert set(run.scolded) <= set(run.worst)


def test_by_lot_the_two_halves_show_what_the_words_did():
    f = [e.figures(e.Crowd(people=1000, praise=3.0, blame=-3.0, lot=True, seed=s)) for s in range(500)]
    assert statistics.mean(x.best.difference for x in f) == pytest.approx(3, abs=0.3)
    assert statistics.mean(x.worst.difference for x in f) == pytest.approx(-3, abs=0.3)
    # While both groups go on moving to the middle.
    assert statistics.mean(x.worst.change for x in f) > 0


def test_the_doubt_is_how_far_the_halves_differ_without_an_effect():
    for crowd in (e.Crowd(people=1000, lot=True), e.Crowd(lot=True, share=0.25, skill=0.8)):
        found = [e.figures(replace(crowd, seed=s)).best.difference for s in range(1500)]
        assert statistics.pstdev(found) == pytest.approx(e.doubt(crowd), rel=0.06)
        assert statistics.mean(abs(d) < e.doubt(crowd) for d in found) == pytest.approx(0.68, abs=0.04)
    assert round(e.doubt(e.Crowd(lot=True)), 1) == 5.6
    assert round(e.doubt(e.Crowd(people=1000, lot=True)), 1) == 1.8


# ── Galton ───────────────────────────────────────────────────────────────────


def test_the_table_has_galtons_totals():
    assert [sum(row) for row in e.CHILDREN] == [4, 19, 43, 68, 183, 219, 211, 78, 66, 23, 14]
    columns = [sum(column) for column in zip(*e.CHILDREN, strict=True)]
    assert columns == [5, 7, 32, 59, 48, 117, 138, 120, 167, 99, 64, 41, 17, 14]
    assert e.galton().children == 928


def test_galtons_children_keep_0_65_and_the_parents_0_33():
    s = e.galton()
    assert (round(s.child, 2), round(s.parent, 2)) == (0.65, 0.33)
    assert s.child == pytest.approx(e.GALTON_CHILD, rel=0.05)
    assert s.parent == pytest.approx(e.GALTON_PARENT, rel=0.05)
    # Both means lie within a quarter of an inch of his 68¼.
    assert abs(s.mean_child_in - e.GALTON_MIDDLE_IN) < 0.25
    assert abs(s.mean_parent_in - e.GALTON_MIDDLE_IN) < 0.25


def test_where_the_open_ends_are_put_hardly_moves_the_slopes(monkeypatch):
    monkeypatch.setattr(e, "CHILD_IN", (60.2, *e.CHILD_IN[1:-1], 75.2))
    monkeypatch.setattr(e, "PARENT_IN", (74.5, *e.PARENT_IN[1:-1], 62.5))
    s = e.galton()
    assert s.child == pytest.approx(2 / 3, rel=0.07)
    assert s.parent == pytest.approx(1 / 3, rel=0.07)


def test_the_tall_parents_children_are_less_tall_and_the_short_parents_less_short():
    # The rows with both their ends closed, as the page draws them: the children's mean and their number.
    rows = {
        p: (sum(k * m for k, m in zip(e.CHILD_IN, row, strict=True)) / sum(row), sum(row))
        for p, row in list(zip(e.PARENT_IN, e.CHILDREN, strict=True))[1:-1]
    }
    assert len(rows) == 9
    assert (round(71.5 * CM, 1), round(rows[71.5][0] * CM, 1), rows[71.5][1]) == (181.6, 178.1, 43)
    assert (round(64.5 * CM, 1), round(rows[64.5][0] * CM, 1), rows[64.5][1]) == (163.8, 166.0, 23)
    assert round(e.GALTON_MIDDLE_IN * CM, 1) == 173.4


# ── the checks, the words, the refusals ──────────────────────────────────────


def test_the_checks_hold():
    found = {r.key: r for r in results("regression")}
    assert list(found) == ["tenth_back", "guessing", "best_tenth", "fifty", "children", "parents"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert found["tenth_back"].measured == pytest.approx(98)
    assert round(found["guessing"].measured, 1) == 49.6
    assert round(found["best_tenth"].expected, 2) == 67.55
    assert (round(found["fifty"].expected, 1), round(found["fifty"].measured, 1)) == (10.3, 11.0)


def test_the_words_carry_these_figures():
    words = _words()
    text = json.dumps(words, ensure_ascii=False)
    for figure in ("17.5", "8.8", "88", "72", "998", "983", "61.6", "67.1", "181.6", "178.1", "163.8", "166.0"):
        assert figure in text, figure
    assert "928" in words["sweet"]["galton"]
    assert "173.4" in words["sweet"]["galton"]
    assert f"{e.GALTON_WOMEN:.2f}" == "1.08" in words["sweet"]["galton"]


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"people": 99}, "a crowd is one of"),
        ({"share": 0.2}, "the share picked"),
        ({"skill": -0.1}, "the skill's share"),
        ({"skill": math.nan}, "the skill's share"),
        ({"praise": 5.1}, "a word moves"),
        ({"blame": math.nan}, "a word moves"),
        ({"seed": -1}, "a seed"),
        ({"seed": 2**32}, "a seed"),
        ({"seed": 1.5}, "a seed"),
    ],
)
def test_a_crowd_the_model_does_not_know_is_refused(change, message):
    crowd = replace(PAGE, **change)
    for of in (e.tests, e.figures, e.backwards, e.doubt):
        with pytest.raises(ValueError, match=message):
            of(crowd)


def test_scores_and_shares_that_are_none_are_refused():
    with pytest.raises(ValueError, match="a finite number"):
        e.foreseen(math.inf, 0.5)
    with pytest.raises(ValueError, match="a finite number"):
        e.less(math.nan, 0.5)
    with pytest.raises(ValueError, match="the skill's share"):
        e.less(60.0, 1.5)
    with pytest.raises(ValueError, match="a share lies between"):
        e.threshold(0.0)
