"""Two nails, and one is not enough (``picture_hanging.py``): what comes undone and what hangs, both ways of building, the
check cases, and every figure the page's texts state."""

from __future__ import annotations

from collections.abc import Iterator
from itertools import pairwise

import pytest

from staunlabor.domain.checks.picturenails import CASES
from staunlabor.domain.experiments.picture_hanging import (
    MOST_TURNS,
    NAMES,
    Hanging,
    by_halves,
    figures,
    nail_by_nail,
    table,
    unravel,
)
from tests.unit.written_files import words_of

#: What the texts take from the paper: the year of Spivak's puzzle; the lanyard round the authors' fingers, inches.
SPIVAK = 1997
LANYARD_INCHES = 38


def _words(nails: int, turns: int, so_far: str = "") -> Iterator[str]:
    """Every word of so many turns in which no turn stands beside its opposite."""
    if turns == 0:
        yield so_far
        return
    for turn in NAMES[:nails] + NAMES[:nails].upper():
        if so_far[-1:] != turn.swapcase():
            yield from _words(nails, turns - 1, so_far + turn)


def _falls_from_any(nails: int, word: str) -> bool:
    return all(not unravel(word, name)[1] for name in NAMES[:nails])


def test_the_usual_hanging_holds_on_the_other_nail():
    for pulled in "ab":
        assert not figures(Hanging(), pulled).falls
    assert figures(Hanging(), "ab").falls


def test_the_trick_hangs_on_two_nails_and_falls_from_either():
    trick = Hanging(2, "abAB")
    assert by_halves("ab") == nail_by_nail("ab") == trick.word
    shown = figures(trick)
    assert (shown.falls, shown.left, shown.any_one, shown.net) == (False, "abAB", True, (0, 0))
    assert unravel(trick.word, "a") == ([(1, 3)], [])
    assert unravel(trick.word, "b") == ([(0, 2)], [])


def test_the_order_alone_holds_the_picture():
    # The same turns in another order cancel by themselves.
    assert unravel("aAbB", "") == ([(0, 1), (2, 3)], [])
    assert figures(Hanging(2, "abAB")).left != ""


def test_for_two_nails_four_turns_are_the_fewest_and_eight_words_of_108_do_it():
    assert not any(_falls_from_any(2, word) for turns in (1, 2, 3) for word in _words(2, turns))
    four = list(_words(2, 4))
    assert (len(four), sum(_falls_from_any(2, word) for word in four)) == (108, 8)


def test_for_three_nails_ten_turns_are_the_fewest():
    # Without one nail the others' turns must cancel, so each nail has as many one way as the other: an even number.
    for turns in (1, 2, 3, 4, 5, 6, 8):
        assert not any(_falls_from_any(3, word) for word in _words(3, turns))
    assert len(by_halves("abc")) == 10
    assert _falls_from_any(3, by_halves("abc"))


def test_both_ways_of_building_fall_from_any_nail_and_have_the_papers_turns():
    for row in table():
        n = row["nails"]
        for word in (nail_by_nail(NAMES[:n]), by_halves(NAMES[:n])):
            assert unravel(word, "")[0] == []
            assert _falls_from_any(n, word)
        assert row["nail_by_nail"] == 2**n + 2 ** (n - 1) - 2
        # The paper: b more nails than the last power of two, 2^a, make (2^a)^2 + b(2^(a+2) - 2^a) turns.
        a = n.bit_length() - 1
        assert row["by_halves"] == 4**a + (n - 2**a) * (2 ** (a + 2) - 2**a)
    long = [row["nail_by_nail"] for row in table()]
    assert all(more > 2 * less for less, more in pairwise(long))
    assert [row["by_halves"] for row in table() if row["nails"] in (2, 4, 8)] == [4, 16, 64]
    assert len(by_halves(NAMES + "ijklmnop")) == 16**2


def test_the_pages_other_buttons_fall_when_they_say():
    two = figures(Hanging(3, "abcABC")).felled
    assert two == ("ab", "ac", "bc", "abc")
    three = figures(Hanging(4, "abcdABCD")).felled
    assert three == ("abc", "abd", "acd", "bcd", "abcd")


def test_a_fallen_picture_never_hangs_again_when_more_nails_go():
    for word in ("abcACB", "abcABC", by_halves("abc"), "abacAB"):
        felled = figures(Hanging(3, word)).felled
        for some in felled:
            for name in "abc":
                assert "".join(sorted(set(some + name))) in felled


@pytest.mark.parametrize(
    ("nails", "word", "says"),
    [
        (1, "a", "two to four"),
        (5, "a", "two to four"),
        (2, "a" * (MOST_TURNS + 1), "at most 24"),
        (2, "abc", "one of the nails"),
        (2, "abB", "straight back"),
    ],
)
def test_what_is_no_hanging_is_refused(nails: int, word: str, says: str):
    with pytest.raises(ValueError, match=says):
        Hanging(nails, word)


def test_only_a_nail_that_is_there_can_be_pulled():
    with pytest.raises(ValueError, match="that is there"):
        figures(Hanging(), "c")


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_engine_meets_its_checks(case):
    assert case.measured() == case.expected()
    word = str(case.setting["word"])
    # What "Set it up" sets hangs before a nail is pulled.
    assert not figures(Hanging(int(case.setting["nails"]), word)).falls


def test_the_texts_state_the_engines_figures():
    words = words_of("en")["experiments"]
    page, checks = words["picturenails"], words["checks"]["cases"]["picturenails"]
    search = page["computed"]["search"]
    assert "108 words" in search
    assert "8 of them" in search
    assert "fewer than four" in search
    assert "ten turns are the fewest" in search
    assert str(SPIVAK) in page["model"]["rings"]
    assert 0.9 < LANYARD_INCHES * 0.0254 < 1
    assert "just under a metre" in page["sweet"]["try"]
    assert f"{MOST_TURNS} turns" in page["computed"]["left_out"]
    assert "6 turns fewer" in checks["four_short"]["why"]
    assert len(nail_by_nail("abcd")) - len(by_halves("abcd")) == 6
