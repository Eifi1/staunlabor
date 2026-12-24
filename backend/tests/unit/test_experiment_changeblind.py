"""The missing window's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: Rensink, O'Regan and Clark's
17.1, 7.3 and 1.4 alternations with their 10.9, 4.7 and 0.9 seconds; the page's 48 windows, five held,
560 ms on show and an 80 ms blink; 5.3 alternations or 3.4 s on average and 10 (6.4 s) at the latest, 9.6 (6.1 s)
for a searcher who forgets; 24 windows, 1.9 s; 128 ms a window; 166 things in a scene of Rensink's; the
blinks, 1.6 a second; the model's closed forms against drawn searches; the street; the refusals; the checks.
"""

from __future__ import annotations

import math
from collections import Counter

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import change_blindness as cb
from staunlabor.domain.experiments import changeblind_figures

pytestmark = pytest.mark.unit

PAGE = cb.Search()
#: The colour photographs of Rensink, O'Regan and Clark's experiment (1997).
PHOTOGRAPHS = 48


def test_the_page_starts_with_48_windows_five_held_and_the_paper_s_timing():
    assert (PAGE.things, PAGE.held, PAGE.shown_ms, cb.BLANK_MS) == (48, 5, 560.0, 80.0)
    assert cb.alternation_ms(PAGE) == 640.0
    assert cb.LIMIT_S == 60.0
    # Three houses, four windows abreast, five storeys.
    assert (cb.HOUSES, cb.COLUMNS, cb.STOREYS, cb.PLACES, cb.LOOKS) == (3, 4, 5, 60, 5)


def test_rensink_s_alternations_are_his_seconds():
    assert PHOTOGRAPHS == 48
    assert cb.MARGINAL == (17.1, 10.9) and cb.CENTRAL == (7.3, 4.7) and cb.NO_BLINK == (1.4, 0.9)
    for alternations, seconds in (cb.MARGINAL, cb.CENTRAL, cb.NO_BLINK):
        assert f"{alternations * 0.64:.1f}" == f"{seconds:.1f}"
    # The blink made the hard ones twelve times as slow, and what nobody names took more than twice as long.
    assert round(cb.MARGINAL[1] / cb.NO_BLINK[1]) == 12
    assert 2 < cb.MARGINAL[1] / cb.CENTRAL[1] < 2.5


def test_the_model_finds_the_window_after_5_3_alternations_and_after_10_at_the_latest():
    f = changeblind_figures(PAGE)
    assert f.mean == 5.3125 and f"{f.mean:.1f}" == "5.3" and f"{f.mean_s:.1f}" == "3.4"
    assert f.latest == 10 and f"{f.latest * 0.64:.1f}" == "6.4"
    assert f.per_thing_ms == 128.0
    assert f"{f.forgetful:.1f}" == "9.6" and f"{f.forgetful_s:.1f}" == "6.1"


def test_half_the_windows_take_little_more_than_half_the_time():
    half = changeblind_figures(cb.Search(things=24))
    assert f"{half.mean_s:.1f}" == "1.9"
    assert 0.5 < half.mean / changeblind_figures(PAGE).mean < 0.56


def test_rensink_s_scenes_stand_for_166_things_in_this_model():
    f = changeblind_figures(PAGE)
    assert f.scene_things == pytest.approx(166.0, abs=1e-9)
    # Back again: 165 things in fives are found after 17 alternations on average.
    groups = 165 // 5
    assert sum(range(1, groups + 1)) / groups == 17.0


def test_the_blinks_stay_under_three_a_second_at_every_setting():
    assert f"{changeblind_figures(PAGE).blinks_per_s:.1f}" == "1.6"
    assert changeblind_figures(cb.Search(shown_ms=1500.0)).blinks_per_s < 1.5625 == 1000 / 640
    # Rensink's own first experiment, a blink every 320 ms, would be over it.
    assert 1000 / (240 + 80) > 3


def test_the_mean_is_the_sum_over_every_place_in_the_row():
    for things in range(12, 55):
        for held in range(1, 11):
            s = cb.Search(things=things, held=held)
            listed = sum(math.ceil(r / held) for r in range(1, things + 1)) / things
            assert cb.mean_alternations(s) == pytest.approx(listed, rel=1e-12)
            f = changeblind_figures(s)
            assert f.latest == math.ceil(things / held) and f.mean <= f.latest
            # Whoever forgets takes longer at every setting.
            assert f.forgetful > f.mean
            assert cb.found_by(s, f.latest) == 1.0 and cb.found_by(s, f.latest - 1) < 1.0


def test_the_chance_of_the_find_sums_to_the_mean():
    """The mean is the sum over ``k`` from 0 of the chance not to have found it yet."""
    for s in (PAGE, cb.Search(things=54, held=1), cb.Search(things=12, held=10)):
        still = math.fsum(1 - cb.found_by(s, k) for k in range(100))
        assert still == pytest.approx(cb.mean_alternations(s), rel=1e-12)
        blind = math.fsum(1 - cb.found_by_chance(s, k) for k in range(5000))
        assert blind == pytest.approx(s.things / s.held, rel=1e-9)


def test_the_drawn_searches_end_with_the_find_and_take_the_mean():
    lengths = []
    for seed in range(4000):
        groups = cb.sitting(PAGE, seed)
        missing = cb.street(PAGE, seed).missing
        assert missing in groups[-1] and all(missing not in g for g in groups[:-1])
        seen = [i for g in groups for i in g]
        assert len(set(seen)) == len(seen)
        lengths.append(len(groups))
    # The rank is even over the row: its spread is under 3 alternations, so 4000 fix the mean to 0.05.
    assert sum(lengths) / len(lengths) == pytest.approx(5.3125, abs=0.15)
    assert max(lengths) == 10


def test_a_street_has_its_windows_on_places_of_their_own_any_of_them_missing():
    gone: Counter[int] = Counter()
    for seed in range(3000):
        s = cb.street(PAGE, seed)
        assert len(s.places) == len(s.looks) == len(set(s.places)) == 48
        assert list(s.places) == sorted(s.places) and s.places[0] >= 0 and s.places[-1] < cb.PLACES
        assert set(s.looks) <= set(range(cb.LOOKS))
        gone[s.places[s.missing]] += 1
    # Every place of the street loses its window now and then: 50 times in 3000 on average.
    assert len(gone) == cb.PLACES and min(gone.values()) > 20 and max(gone.values()) < 90
    assert cb.street(PAGE, 7) == cb.street(PAGE, 7) != cb.street(PAGE, 8)


def test_the_engine_refuses_what_the_page_cannot_show():
    for things in (11, 55, 20.0, True):
        with pytest.raises(ValueError, match="12 to 54 windows"):
            cb.Search(things=things)  # type: ignore[arg-type]
    for held in (0, 11, 2.5, True):
        with pytest.raises(ValueError, match="holds 1 to 10"):
            cb.Search(held=held)  # type: ignore[arg-type]
    for shown_ms in (559.0, 1501.0, math.nan):
        with pytest.raises(ValueError, match="560 to 1500 ms"):
            cb.Search(shown_ms=shown_ms)
    for seed in (-1, 2**32, 1.0, True):
        with pytest.raises(ValueError, match="32 bits"):
            cb.street(PAGE, seed)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("changeblind")}
    assert list(found) == ["marginal", "central", "rate", "mean", "forgets", "blinks"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert f"{found['marginal'].measured:.2f}" == "10.94" and f"{found['central'].measured:.2f}" == "4.67"
    assert found["rate"].expected == 128.0
    assert f"{found['mean'].expected:.2f}" == "2.92" and found["mean"].setting["things"] == 24
    assert found["forgets"].expected == pytest.approx(12.0, rel=1e-12) and found["forgets"].setting["held"] == 4
    assert found["blinks"].expected == 1.5625
