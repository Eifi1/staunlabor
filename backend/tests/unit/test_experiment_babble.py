"""The text nobody wrote: the letters a text gives the odds for, drawn one by one, and
every figure the page states about them."""

import math
from collections import Counter

import pytest

from staunlabor.domain.checks import babble as checks
from staunlabor.domain.experiments import letter_babble as engine

LANGUAGES = ("german", "english")
#: By memory, 0 to 8 letters.
MEMORIES = range(9)


@pytest.fixture(scope="module")
def long_runs() -> dict[str, list[str]]:
    """20,000 letters by each memory, as :data:`engine.CURVES` is measured."""
    return {text: [engine.babble(text, memory + 1, 1, 20_000) for memory in MEMORIES] for text in LANGUAGES}


def sides(text: str, order: int) -> float:
    return round(2 ** engine.spread(text, order).bits, 1)


# ── the texts and their tables ───────────────────────────────────────────────


def test_the_texts_are_letters_and_single_spaces_as_long_as_the_page_says() -> None:
    assert {name: len(text) for name, text in engine.TEXTS.items()} == {"german": 36213, "english": 35586, "abra": 12}
    for text in engine.TEXTS.values():
        assert text == " ".join(text.split()) + " "
    letters = set("abcdefghijklmnopqrstuvwxyz ")
    assert set(engine.TEXTS["english"]) == letters
    assert set(engine.TEXTS["german"]) == letters - {"y"} | set("äöü")
    assert len(set(engine.TEXTS["german"])) == 29


def test_the_places_of_the_worked_examples() -> None:
    after_sch = engine.followers("german", 4)["sch"]
    assert (sum(after_sch.values()), after_sch["l"], round(100 * 61 / 231)) == (231, 61, 26)
    after_the = engine.followers("english", 4)["the"]
    assert (sum(after_the.values()), after_the[" "], round(100 * 486 / 821)) == (821, 486, 59)
    for text in LANGUAGES:
        assert list(engine.followers(text, 2)["q"]) == ["u"]


def test_followers_come_the_commonest_first_and_alike_ones_by_the_alphabet() -> None:
    assert list(engine.followers("abra", 2)["a"].items()) == [("b", 2), (" ", 1), ("d", 1), ("k", 1)]
    # Nothing before: as often as it occurs, or, at order 0, every sign once.
    assert engine.followers("abra", 1)[""] == {"a": 5, "b": 2, "r": 2, " ": 1, "d": 1, "k": 1}
    assert engine.followers("abra", 0) == {"": dict.fromkeys(" abdkr", 1)}


def test_the_table_grows_far_beyond_what_the_text_can_fill() -> None:
    assert 29**4 == 707_281
    assert engine.spread("german", 5).groups == 5775
    # Eight letters in a row stand mostly at one place only.
    for text in LANGUAGES:
        table = engine.followers(text, 9)
        assert sum(sum(counts.values()) == 1 for counts in table.values()) / len(table) > 0.8


# ── what the letters before leave open ───────────────────────────────────────


def test_the_die_loses_sides_as_the_memory_grows() -> None:
    assert [sides("german", order) for order in (0, 1, 2, 4, 9)] == [29, 16.9, 8.6, 3.2, 1.2]
    for text in LANGUAGES:
        bits = [engine.spread(text, order).bits for order in range(10)]
        assert bits == sorted(bits, reverse=True)


def test_the_english_tales_beside_shannons_table() -> None:
    assert [round(engine.spread("english", order).bits, 2) for order in (1, 2, 3)] == [4.01, 3.12, 2.32]
    assert round(math.log2(27), 3) == 4.755
    (e,) = (case for case in checks.CASES if case.key == "e")
    assert round(e.measured(), 1) == 13.3


def test_one_word_is_counted_by_hand() -> None:
    assert round(engine.spread("abra", 2).bits, 2) == 0.80
    # From five letters on every place is told from every other: only the word itself is left.
    assert [engine.spread("abra", order).bits > 0 for order in range(10)] == [True] * 6 + [False] * 4
    assert engine.babble("abra", 6, 1, 40) in "abrakadabra " * 5
    assert engine.spread("abra", 6).settled == 1


# ── the die ──────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("text", [*LANGUAGES, "abra"])
@pytest.mark.parametrize("order", range(10))
def test_every_group_written_stands_in_the_text(text: str, order: int) -> None:
    written = engine.babble(text, order, 7, 200)
    assert len(written) == max(0, order - 1) + 200
    twice = engine.TEXTS[text] * (2 if text != "abra" else 3)
    span = max(1, order)
    assert all(written[at : at + span] in twice for at in range(len(written) - span + 1))
    # The beginning is taken from where a word begins.
    if order > 1:
        assert f" {written[: order - 1]}" in f" {twice}"


def test_the_same_seed_writes_the_same_and_another_one_does_not() -> None:
    assert engine.babble("german", 4, 1, 300) == engine.babble("german", 4, 1, 400)[:303]
    assert engine.babble("german", 4, 1, 300) != engine.babble("german", 4, 2, 300)


def test_in_the_long_run_groups_come_as_often_as_in_the_text(long_runs: dict[str, list[str]]) -> None:
    text = engine.TEXTS["english"]
    written = long_runs["english"][3]
    for group in ("the ", " and", "ing "):
        share = written.count(group) / len(written)
        assert share == pytest.approx(text.count(group) / len(text), rel=0.15)


def test_a_chance_of_one_is_refused() -> None:
    with pytest.raises(ValueError, match="a chance lies"):
        engine._drawn({"a": 2}, 1.0)


# ── known words and copied passages ──────────────────────────────────────────


@pytest.mark.parametrize("text", LANGUAGES)
def test_the_curves_are_what_the_long_runs_give(long_runs: dict[str, list[str]], text: str) -> None:
    curves = engine.CURVES[text]
    for memory, written in zip(MEMORIES, long_runs[text], strict=True):
        copied = sum(to - at for at, to in engine.copied(text, written)) / len(written)
        assert curves["bits"][memory] == round(engine.spread(text, memory + 1).bits, 3)
        assert curves["known"][memory] == round(engine.known_share(text, written) or 0, 3)
        assert curves["copied"][memory] == round(copied, 3)


def test_words_first_then_copies_as_the_page_tells_it() -> None:
    german, english = (engine.CURVES[text] for text in LANGUAGES)
    # Three letters: two words in three known, three in four. Without memory hardly any.
    assert german["known"][3] == pytest.approx(2 / 3, abs=0.02)
    assert english["known"][3] == pytest.approx(3 / 4, abs=0.02)
    assert max(german["known"][0], english["known"][0]) < 0.1
    for curves in (german, english):
        # Four letters: some nine in ten, almost nothing copied.
        assert curves["known"][4] == pytest.approx(0.9, abs=0.04)
        assert curves["copied"][4] < 0.02
        assert all(share == 0 for share in curves["copied"][:4])
        # From five on it grows; six: over a quarter; eight: almost nine tenths.
        assert 0.05 < curves["copied"][5] < 0.15
        assert 0.25 < curves["copied"][6] < 0.35
        assert 0.85 < curves["copied"][8] < 0.9


def test_the_words_the_page_names_were_drawn_and_are_not_in_the_text(long_runs: dict[str, list[str]]) -> None:
    named = {
        "german": ("müdiglink", "hänselbst", "wünschläger", "spielt"),
        "english": ("anxietly", "unhapped", "thatever", "spoken"),
    }
    for text, words in named.items():
        drawn, known = set(long_runs[text][3].split()), set(engine.TEXTS[text].split())
        assert drawn.issuperset(words)
        assert known.isdisjoint(words)


def test_known_words_are_whole_and_copied_passages_twenty_signs_long() -> None:
    assert engine.known_share("abra", "abra") is None
    assert engine.known_share("abra", "abra abrakadabra abrak") == 0.5
    text = engine.TEXTS["english"]
    passage = text[100:130]
    assert engine.copied("english", passage) == ((0, 30),)
    assert engine.copied("english", text[100:119]) == ()
    assert engine.copied("english", f"zzz{text[100:120]}zzz{passage}") == ((3, 23), (26, 56))


# ── what the page tells beside it ────────────────────────────────────────────


def test_markovs_count_gives_his_two_shares() -> None:
    pairs = engine.MARKOV
    assert sum(pairs.values()) == 20_000
    # In a long row a vowel follows a consonant as often as a consonant a vowel.
    change = pairs["mixed"] / 2
    assert round(100 * pairs["vowels"] / (pairs["vowels"] + change)) == 13
    assert round(100 * change / (pairs["consonants"] + change)) == 66


# ── the inputs ───────────────────────────────────────────────────────────────


def test_the_page_opens_with_three_letters_of_memory() -> None:
    assert engine.Task() == engine.Task(text="german", order=4, seed=1)
    assert Counter(engine.babble("german", 4, 1, 300))[" "] > 30


@pytest.mark.parametrize(
    ("asked", "words"),
    [
        ({"text": "french"}, "the texts are"),
        ({"order": -1}, "the order is"),
        ({"order": 10}, "the order is"),
        ({"seed": -1}, "the seed is"),
        ({"seed": 2**32}, "the seed is"),
    ],
)
def test_what_the_page_cannot_ask_is_refused(asked: dict[str, object], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        engine.Task(**asked)  # type: ignore[arg-type]
