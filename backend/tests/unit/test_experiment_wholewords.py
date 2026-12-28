"""The word that helps its letter: the engine against what its page states.

Every figure in the page's sentences is asserted here: with the mask after 15 cycles the E in READ stands at 0.76 and is chosen right
in 80 % of cases, alone at 0.45 and in 68 %; in YEAD 80 %, in AEDR 73 %; without the words' way back 68 % everywhere; the averages 79
and 68 % over 48 words; the push of 0.06 and 0.28; the authors' 81, 66, 80, 65 and 78 % and Davis's 11 % as their sources have them;
the visitor's steps of 17 and 51 ms, his three runs, and the 130 flashes after which 15 points stand out.
"""

from __future__ import annotations

import itertools
import json
import re
from collections import Counter
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import wholewords as checks
from staunlabor.domain.experiments import (
    attentionblink_span,
    wholewords_course,
    wholewords_flash,
    wholewords_next_show_ms,
    wholewords_push,
    wholewords_session,
)
from staunlabor.domain.experiments import word_superiority as engine

pytestmark = pytest.mark.unit

Setup = engine.Setup
FOUR = tuple(engine.SHOWN)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/wholewords"


def pct(share: float) -> int:
    return round(100 * share)


def fits(one: str, other: str) -> int:
    return sum(a == b for a, b in zip(one, other, strict=True))


def test_the_letter_in_the_word_is_stronger_and_chosen_right_more_often():
    word, alone = wholewords_flash(Setup()), wholewords_flash(Setup("alone"))
    assert (Setup().mask_at, Setup().feedback) == (15, 0.3)
    assert (round(word.active, 2), round(alone.active, 2)) == (0.76, 0.45)
    assert (pct(word.right), pct(alone.right)) == (80, 68)


def test_without_the_way_back_the_advantage_is_gone():
    shut = [wholewords_flash(Setup(kind, 15, 0.0)) for kind in FOUR]
    assert [pct(f.right) for f in shut] == [68] * 4
    assert all(f.right == pytest.approx(shut[0].right, abs=1e-12) for f in shut)
    # The stronger the way back, the more it helps.
    rights = [wholewords_flash(Setup("word", 15, back)).right for back in (0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3)]
    assert rights == sorted(set(rights))


def test_a_near_word_helps_almost_as_much_and_a_jumble_less():
    assert [pct(wholewords_flash(Setup(kind)).right) for kind in FOUR] == [80, 80, 73, 68]
    near = [w for w in engine.VOCABULARY if fits(w, "YEAD") == 3]
    assert len(near) == 7
    assert {"HEAD", "YEAR"} < set(near)
    assert "YEAD" not in engine.VOCABULARY
    assert "AEDR" not in engine.VOCABULARY
    assert sorted("AEDR") == sorted("READ")


def test_at_every_mask_the_letter_alone_is_never_ahead():
    for mask_at in (1, 3, 8, 15, 25, 40):
        alone = wholewords_flash(Setup("alone", mask_at)).right
        for kind in FOUR[:3]:
            assert wholewords_flash(Setup(kind, mask_at)).right >= alone - 1e-12
    # The status says "no visible difference" where the rounded figures are the same, not only for an early mask.
    assert {pct(wholewords_flash(Setup(kind, 3)).right) for kind in FOUR} == {51}
    assert pct(wholewords_flash(Setup("jumble", 15, 0.05)).right) == 68


def test_the_mask_wipes_every_letter_in_one_cycle_and_the_words_fade_after_it():
    before, after, end = (wholewords_course("READ", 1, "O", 15, 0.3)[k] for k in (15, 16, 40))
    assert min(before.letters) > 0.7
    assert max(after.letters) < 0
    assert before.words[0][0] == "READ"
    assert end.words[0][1] < before.words[0][1] / 2
    assert len(before.words) <= engine.TOLD


def test_nothing_seen_is_a_coin_and_letters_among_signs_reach_no_word():
    course = wholewords_course("#E##", 1, "O", 15, 0.3)
    assert course[0].right == pytest.approx(0.5)
    assert all(m.words == () and m.letters[0] == m.letters[2] == 0 for m in course)


def test_the_48_words_average_79_and_68_percent():
    in_words, alone = engine.over_pairs()
    assert (pct(in_words), pct(alone)) == (79, 68)
    assert round(100 * (in_words - alone)) == 11
    assert len(engine.PAIRS) == len(set(engine.PAIRS)) == 48


def test_the_pairs_are_known_words_apart_in_one_letter_six_for_each_place():
    places = Counter()
    for one, other in itertools.batched(engine.PAIRS, 2, strict=True):
        assert {one, other} <= set(engine.VOCABULARY)
        assert fits(one, other) == 3
        places[next(i for i in range(4) if one[i] != other[i])] += 1
    assert places == {0: 6, 1: 6, 2: 6, 3: 6}


def test_the_vocabulary_has_766_words_of_four_letters_each_once():
    assert len(engine.VOCABULARY) == len(set(engine.VOCABULARY)) == 766
    assert all(len(w) == 4 and set(w) <= set(engine.LETTERS) for w in engine.VOCABULARY)


def test_every_letter_has_strokes_of_its_own():
    assert len(engine.LETTERS) == 26
    assert len({frozenset(strokes) for strokes in engine.LETTERS.values()}) == 26
    # The check by hand: six of the E's fourteen strokes are there, eight are missing.
    assert (len(engine.LETTERS["E"]), engine.STROKES - len(engine.LETTERS["E"])) == (6, 8)
    assert all(0 <= k < engine.STROKES for strokes in engine.LETTERS.values() for k in strokes)


def test_two_letters_swapped_push_as_little_as_two_wrong_ones():
    pushes = [round(wholewords_push(text, "READ"), 2) for text in ("READ", "YEAD", "RAED", "ROUD", "DAER")]
    assert pushes == [0.28, 0.17, 0.06, 0.06, -0.16]


def test_a_run_has_every_pair_once_and_eight_of_each_kind():
    runs = [wholewords_session(1886 + k, k) for k in range(3)]
    for trials in runs:
        assert sorted(t.pair for t in trials) == list(range(24))
        assert Counter(t.kind for t in trials) == {"word": 8, "jumble": 8, "alone": 8}
        assert set(Counter((t.kind, t.pair // 6) for t in trials).values()) == {2}
        assert [t.pair for t in trials] != list(range(24))
    # After three runs every pair has come in every kind.
    assert len({(t.pair, t.kind) for trials in runs for t in trials}) == 72


def test_the_next_flash_is_17_ms_shorter_or_51_longer_and_settles_at_three_in_four():
    assert (wholewords_next_show_ms(100, True), wholewords_next_show_ms(100, False)) == (83, 151)
    assert (wholewords_next_show_ms(17, True), wholewords_next_show_ms(290, False)) == (17, 300)
    shorter, longer = engine.STEP_MS
    assert 0.75 * shorter == pytest.approx(0.25 * longer)


def test_fifteen_points_stand_out_after_some_130_flashes_of_each_kind():
    def apart(count: int) -> bool:
        return attentionblink_span(round(0.65 * count), count)[1] < attentionblink_span(round(0.8 * count), count)[0]

    assert not apart(24)
    assert not apart(120)
    assert apart(130)


def test_the_quotes_have_the_figures_the_page_gives():
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in (
        "81% correct",
        "66% correct",
        "[Word] .80",
        "signs] .65",
        ".78 .73",
        ".80 .78 .66",
        ".80 .78 .67",
        "a .8 activation",
    ):
        assert figure in quotes
    assert "15 cycles" in quotes


def test_the_jumbled_text_cost_11_percent_as_davis_has_it():
    # Matt Davis on Rayner and others (2006), https://www.mrc-cbu.cam.ac.uk/people/matt-davis/cmabridge/
    davis = "a recent paper showed an 11% slowing when people read words with reordered internal letters"
    slowing = re.search(r"\d+(?=% slowing)", davis)
    words = LOCALES / "en.json"
    cambridge = json.loads(words.read_text(encoding="utf-8"))["experiments"]["wholewords"]["sweet"]["cambridge"]
    assert slowing is not None
    assert f"{slowing[0]}% more slowly" in cambridge


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"kind": "sentence"}, "a near-word"),
        ({"mask_at": 0}, "1 to 40"),
        ({"mask_at": 41}, "1 to 40"),
        ({"feedback": 0.31}, "0 to 0.3"),
        ({"feedback": float("nan")}, "0 to 0.3"),
    ],
)
def test_it_refuses_what_it_cannot_reckon(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)
    with pytest.raises(ValueError, match="counted from 0"):
        wholewords_session(1, -1)


def test_every_check_holds_and_deviates_as_the_page_says():
    found = {r.key: r for r in results("wholewords")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [round(100 * found[k].deviation) for k in ("in_words", "by_itself", "near", "settles")] == [2, 3, 3, 1]
    assert found["in_words"].measured < found["in_words"].expected
    assert found["by_itself"].measured > found["by_itself"].expected
    assert found["near"].measured > found["near"].expected
    assert round(found["by_hand"].expected, 3) == 0.448
