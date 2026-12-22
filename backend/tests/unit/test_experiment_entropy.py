"""How much is in a message: Shannon's entropy and Huffman's code against the figures the page states.

Every figure in the page's catalogue sentences is asserted here: a coin's 1
bit, a die's 2.58, 26 letters' 4.70, German's 4.06, English's 4.11; the words
of German 4.10 bits on average against 5, 18 % less, 0.04 above the entropy;
its e 2.52 and 3 bits, its q 12.29 and 11; Shannon's 0, 10, 110, 111 and 1.75
against 2; Huffman's 3.42 against 3.35 in twelve steps, some of his words of
another length; the die's 2.67; MacKay's 27 words' lengths; Kraft's sum 1; the
sum of the nodes' weights; the bent coin's 0.469 and 1, 0.645, 0.533, 0.470
and 0.476, the 256 outcomes; Shannon's 4.70, 4.14, 3.56, 3.3, 1.3, 0.6 and
some 75 %; UTF-8's 8, 16 and 24 bits; the samples and what their trees cost;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from collections import Counter

import pytest

from staunlabor.domain.checks import entropy as entropy_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import entropy as e
from staunlabor.domain.experiments import entropy_blocks, entropy_code_of, entropy_text_figures
from tests.unit.written_files import load_script

pytestmark = pytest.mark.unit

GERMAN = entropy_code_of(e.TABLES["german"])
ENGLISH = entropy_code_of(e.TABLES["english"])
SHANNON = entropy_code_of(e.TABLES["shannon"])
HUFFMAN = entropy_code_of(e.TABLES["huffman"])
COIN = entropy_code_of(e.TABLES["coin"])
DIE = entropy_code_of(e.TABLES["die"])
SENTENCE = "this is an example of a huffman tree"


def _word(code: e.Code, symbol: str) -> str:
    return code.words[code.symbols.index(symbol)]


def _samples() -> tuple[str, ...]:
    writer = load_script("write-experiments-cases.py")
    return tuple(writer.ENTROPY_TEXTS[: writer.ENTROPY_SAMPLES])


def test_a_fair_coin_holds_one_bit_and_a_die_2_58():
    assert COIN.entropy == COIN.mean == 1.0 and COIN.ideal == (1.0, 1.0)
    assert f"{DIE.entropy:.2f}" == "2.58" and DIE.entropy == pytest.approx(math.log2(6), rel=1e-15)
    assert f"{DIE.mean:.2f}" == "2.67" and DIE.even == 3


def test_german_letters_hold_4_06_bits_equal_ones_4_70_and_english_with_the_space_4_11():
    assert f"{e.entropy_of((1.0,) * 26):.2f}" == "4.70"
    assert f"{GERMAN.entropy:.2f}" == "4.06" and len(GERMAN.symbols) == 26 and GERMAN.total == 10_000
    assert f"{ENGLISH.entropy:.2f}" == "4.11" and len(ENGLISH.symbols) == 27


def test_huffman_writes_german_letters_in_4_10_bits_18_percent_less_than_five():
    assert GERMAN.even == 5 and f"{GERMAN.mean:.2f}" == "4.10"
    assert f"{100 * (1 - GERMAN.mean / GERMAN.even):.0f}" == "18"
    assert f"{GERMAN.mean - GERMAN.entropy:.2f}" == "0.04"


def test_the_german_e_carries_2_52_bits_and_gets_3_and_the_q_12_29_and_11():
    assert GERMAN.symbols[0] == "e" and GERMAN.weights[0] == 1740
    assert f"{GERMAN.ideal[0]:.2f}" == "2.52" and len(_word(GERMAN, "e")) == 3
    q = GERMAN.symbols.index("q")
    assert GERMAN.weights[q] == 2 and f"{GERMAN.ideal[q]:.2f}" == "12.29" and len(GERMAN.words[q]) == 11


def test_shannons_four_letters_get_his_own_words_and_meet_the_entropy():
    assert SHANNON.words == ("0", "10", "110", "111")
    assert SHANNON.entropy == SHANNON.mean == 1.75 and SHANNON.even == 2
    assert SHANNON.ideal == (1.0, 2.0, 3.0, 3.0)


def test_huffmans_thirteen_messages_take_3_42_bits_in_twelve_steps_some_words_of_another_length():
    assert f"{HUFFMAN.mean:.2f}" == "3.42" and f"{HUFFMAN.entropy:.2f}" == "3.35"
    assert len(HUFFMAN.merges) == 12
    # His Table II's lengths: the same mean, some words longer or shorter than here.
    printed = (2, 3, 3, 3, 3, 4, 5, 5, 5, 5, 5, 6, 6)
    assert sum(w * n for w, n in zip(HUFFMAN.weights, printed, strict=True)) == 342
    assert tuple(len(w) for w in HUFFMAN.words) != printed


def test_mackays_english_words_have_the_lengths_he_prints():
    printed = dict(
        zip(
            "abcdefghijklmnopqrstuvwxyz ",
            (4, 6, 5, 5, 4, 6, 6, 5, 4, 10, 7, 5, 6, 4, 4, 6, 9, 5, 4, 4, 5, 8, 7, 7, 6, 10, 2),
            strict=True,
        )
    )
    assert {s: len(w) for s, w in zip(ENGLISH.symbols, ENGLISH.words, strict=True)} == printed


def test_every_code_fills_the_budget_lies_within_a_bit_of_the_entropy_and_has_no_word_begin_another():
    codes = [entropy_code_of(t) for t in e.TABLES.values()] + [entropy_code_of(e.tally(s)) for s in _samples()]
    for code in codes:
        assert code.kraft == 1.0
        assert code.entropy <= code.mean + 1e-12 and code.mean < code.entropy + 1
        for i, a in enumerate(code.words):
            assert not any(b.startswith(a) for j, b in enumerate(code.words) if i != j)
        # The nodes' weights over the whole are the mean of the words' lengths.
        by_words = sum(w * len(word) for w, word in zip(code.weights, code.words, strict=True)) / code.total
        assert code.mean == pytest.approx(by_words, rel=1e-15)


def test_the_commoner_a_character_the_shorter_its_word():
    for code in (GERMAN, ENGLISH, HUFFMAN):
        pairs = list(zip(code.weights, map(len, code.words), strict=True))
        assert all(m <= n for w, m in pairs for v, n in pairs if w > v)


def test_no_other_word_lengths_do_better_for_a_small_table():
    # Every set of lengths a prefix code can have (Kraft), for five characters.
    weights = (8, 5, 3, 2, 1)
    best = min(
        sum(w * n for w, n in zip(weights, (a, b, c, d, f), strict=True))
        for a in range(1, 5)
        for b in range(1, 5)
        for c in range(1, 5)
        for d in range(1, 5)
        for f in range(1, 5)
        if sum(2.0**-n for n in (a, b, c, d, f)) <= 1
    )
    assert sum(m.weight for m in e.merges_of(weights)) == best


def test_ties_take_characters_before_nodes_and_the_words_stay_as_even_as_they_can():
    assert [len(w) for w in entropy_code_of(tuple((ch, 1) for ch in "abcdef")).words] == [3, 3, 3, 3, 2, 2]
    # MacKay's exercise 5.22: a third, a third, a sixth, a sixth may be coded evenly.
    assert [len(w) for w in entropy_code_of((("a", 2), ("b", 2), ("c", 1), ("d", 1))).words] == [2, 2, 2, 2]


def test_the_bent_coins_tosses_in_blocks():
    found = entropy_blocks(0.9, 3)
    assert f"{found.entropy:.3f}" == "0.469"
    said = {n: f"{found.per_toss[n - 1]:.3f}" for n in (1, 2, 3, 6, 8)}
    assert said == {1: "1.000", 2: "0.645", 3: "0.533", 6: "0.470", 8: "0.476"}
    assert (found.words, found.shortest, found.longest) == (8, 1, 5)
    assert entropy_blocks(0.9, 8).words == 256
    # MacKay's exercise 5.21: 1.29, 1.598 and 1.9702 bits for two, three and four tosses.
    assert [round(n * found.per_toss[n - 1], 10) for n in (2, 3, 4)] == [1.29, 1.598, 1.9702]


def test_the_bits_a_toss_stay_between_the_entropy_and_an_nth_above_it():
    for k in range(50, 100):
        found = entropy_blocks(k / 100, 1)
        for n, bits in enumerate(found.per_toss, start=1):
            assert found.entropy - 1e-12 <= bits < found.entropy + 1 / n, (k, n)
    assert entropy_blocks(0.5, 4).per_toss == (1.0,) * 8


def test_the_rows_of_tosses_are_all_there_and_the_likeliest_first():
    chances = e.outcomes(0.9, 5)
    assert len(chances) == 32 and math.fsum(chances) == pytest.approx(1.0, abs=1e-15)
    assert list(chances) == sorted(chances, reverse=True) and chances[0] == pytest.approx(0.9**5)


def test_shannons_figures_for_english_are_the_ones_the_page_tells():
    assert e.CONTEXTS == (4.70, 4.14, 3.56, 3.3)
    assert e.CONTEXTS[0] == pytest.approx(math.log2(26), abs=0.005)
    assert e.GUESSED[-1] == (100, 1.3, 0.6) and [g[0] for g in e.GUESSED[:15]] == list(range(1, 16))
    assert all(lower < upper for _, upper, lower in e.GUESSED)
    # "Something of the order of one bit per letter, … redundancy of roughly 75%".
    assert 0.70 < 1 - 1 / e.CONTEXTS[0] < 0.80


def test_wikipedias_sentence_takes_135_bits_against_288():
    code = entropy_code_of(e.tally(SENTENCE))
    found = entropy_text_figures(SENTENCE, code)
    assert (found.characters, found.kinds, found.utf8, found.huffman) == (36, 16, 288, 135)
    assert found.least < found.huffman < found.even == 144
    # Its table of frequencies: the space 7, a and e 4, f 3, six twice, six once.
    assert Counter(code.weights) == {7: 1, 4: 2, 3: 1, 2: 6, 1: 6}


def test_a_text_is_written_in_bits_without_gaps_and_read_back():
    for text in (*_samples(), SENTENCE, "aaaa", "😀 ok\t😀"):
        code = entropy_code_of(e.tally(text))
        bits = e.encode(text, code)
        assert len(bits) == entropy_text_figures(text, code).huffman
        assert e.decode(bits, code.total, code) == e.clean_text(text)


def test_the_samples_save_much_of_utf8_and_their_trees_cost_a_good_part_of_it_or_all():
    shares = []
    for text in _samples():
        assert text == e.clean_text(text) and len(text) < e.MOST_CHARACTERS
        found = entropy_text_figures(text, entropy_code_of(e.tally(text)))
        assert found.least <= found.huffman < found.even < found.utf8
        shares.append(found.table / (found.utf8 - found.huffman))
    assert min(shares) > 0.25 and max(shares) > 1
    # In German's sample the e is the commonest character, as in the language.
    assert e.tally(_samples()[0])[0][0] == "e"


def test_the_tree_costs_a_bit_a_node_and_a_character_and_the_characters_bytes():
    text = "aé四"
    found = entropy_text_figures(text, entropy_code_of(e.tally(text)))
    assert [8 * len(ch.encode()) for ch in ("a", "z", "ä", "é", "四")] == [8, 8, 16, 16, 24]
    assert found.utf8 == 48 and found.table == (3 + 2) + 48


def test_one_character_again_and_again_needs_no_bit():
    code = entropy_code_of(e.tally("aaaa"))
    assert code.words == ("",) and code.entropy == code.mean == 0.0 and code.even == 0 and code.merges == ()
    assert entropy_text_figures("aaaa", code).huffman == 0 and e.decode("", 4, code) == "aaaa"


def test_a_text_is_cut_at_120_characters_and_half_a_pair_counted_as_broken():
    assert len(e.clean_text("x" * 500)) == e.MOST_CHARACTERS == 120
    assert e.clean_text("a\ud800b") == "a�b"
    assert e.tally("") == () and e.tally("bab a")[:2] == (("a", 2), ("b", 2))


def test_the_pages_start_is_a_text_and_mackays_coin_three_tosses_to_a_word():
    start = e.Choice()
    assert (start.source, start.share, start.block) == ("text", 0.9, 3)
    assert set(e.TABLES) == set(e.SOURCES) - {"text"}
    for table in e.TABLES.values():
        weights = [w for _, w in table]
        assert weights == sorted(weights, reverse=True)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="the page takes one of text, german"):
        e.Choice(source="morse")
    for share in (0.4, 1.0, math.nan):
        with pytest.raises(ValueError, match=r"from 0\.5 to 0\.99"):
            e.Choice(share=share)
    for block in (0, 9, True):
        with pytest.raises(ValueError, match="1 to 8 tosses"):
            e.Choice(block=block)
    with pytest.raises(ValueError, match="at least one character"):
        e.merges_of(())
    with pytest.raises(ValueError, match="above naught"):
        e.merges_of((1.0, 0.0))
    with pytest.raises(ValueError, match="no word for a character"):
        e.encode("E", SHANNON)
    with pytest.raises(ValueError, match="end within a word"):
        e.decode("11", 1, SHANNON)


def test_the_six_checks_hold():
    found = results("entropy")
    keys = ["four_letters", "huffman_1952", "sentence", "german", "english", "three_tosses"]
    assert [r.key for r in found] == keys
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("entropy")}
    assert found["four_letters"].expected == 7 / 4 and found["four_letters"].setting == {"source": "shannon"}
    assert found["huffman_1952"].expected == 3.42 and found["huffman_1952"].setting == {"source": "huffman"}
    assert found["sentence"].expected == 135 and found["sentence"].setting == {"source": "text", "text": SENTENCE}
    assert found["german"].expected == 4.0629 and f"{found['german'].measured:.4f}" == "4.0629"
    assert f"{math.log2(26):.4f}" == "4.7004"
    assert found["english"].expected == 4.15 and f"{found['english'].measured:.2f}" == "4.15"
    assert found["three_tosses"].setting == {"share": 0.9, "block": 3.0}
    assert found["three_tosses"].expected == pytest.approx(1.598, abs=1e-12)
    assert f"{3 * entropy_blocks(0.9, 3).entropy:.4f}" == "1.4070"
    assert entropy_checks._SENTENCE == SENTENCE
