"""An error that gives itself away: Hamming's code against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: the checks over
1, 3, 5, 7; 2, 3, 6, 7 and 4, 5, 6, 7; Wikipedia's 1011 sent as 0110011 and
Hamming's symbol 12, 1100, as 0111100; 16 messages, 128 words, 112 meaning
nothing; Hamming's example, position 5 flipped in symbol 12, circles 1 and 4
odd, 101; every position's circles its number's 1s (5 = 101, 7 = 111, 2 = 010),
eight answers from three checks; three checks for four bits (8 ≥ 8), four for
eleven, five for 26, 57.1 % of the line message; two flips mended into three
wrong bits for all 21 pairs, the checking number ``i ⊕ j``; 7 of the 35
three-flip patterns and 15 of all 127 unseen; the eighth bit, the eighth
itself mended, all 28 pairs found and none mended, half the line; at 2 %
92.2 against 99.2 in a hundred, at MacKay's 10 % 65.6 against 85.0, a block
wrong 0.1497 and 6.69 % of the message's bits; the seven better than the four
below a half; MacKay's leading orders 21p² and 9p²; the ISBN's 93 and 7, the
swapped digits' 7, every single wrong digit noticed; the IBAN's 1 and the
swapped one's 49; 128 and 256 patterns; the text over the line; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

from itertools import combinations
from math import comb

import pytest

from staunlabor.domain.checks import hamming as hamming_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hamming_code as h
from staunlabor.domain.experiments import hamming_cousins, hamming_figures, hamming_send
from staunlabor.domain.experiments.secretary import _draw as secretary_draw
from tests.unit.written_files import load_script

pytestmark = pytest.mark.unit

WIKI = h.Line()
SYMBOL_12 = h.Line(message=12)


def _bits(word: tuple[int, ...]) -> str:
    return "".join(map(str, word))


def test_each_check_takes_the_positions_whose_number_has_its_bit():
    takes = {c: [i for i in range(1, 8) if i & c] for c in h.CHECKS}
    assert takes == {1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7]}
    assert h.DATA == (3, 5, 6, 7)
    for message in range(16):
        assert h.circles(h.encode(message)) == (0, 0, 0), "every circle even as sent"


def test_wikipedias_1011_and_hammings_symbol_12_travel_as_the_sources_print_them():
    assert WIKI.message == 0b1011 and h.data_bits(11) == (1, 0, 1, 1)
    assert _bits(h.encode(11)) == "0110011"
    assert h.data_bits(12) == (1, 1, 0, 0) and _bits(h.encode(12)) == "0111100"
    words = {h.encode(m) for m in range(16)}
    assert len(words) == 16 and 2**7 == 128 and 2**7 - len(words) == 112


def test_hammings_example_position_5_flipped_turns_circles_1_and_4_odd():
    played = h.play(SYMBOL_12, (5,))
    assert _bits(played.received) == "0111000"
    assert played.heard.circles == (1, 0, 1) and played.heard.syndrome == 5
    assert format(played.heard.syndrome, "03b") == "101"
    assert played.outcome == "mended" and played.heard.message == 12 and played.wrong_bits == 0


def test_every_position_lies_in_the_circles_of_its_numbers_1s():
    for position in range(1, 8):
        heard = h.receive(h.flipped(h.encode(0), (position,)))
        odd = tuple(int(bool(position & c)) for c in h.CHECKS)
        assert heard.circles == odd and heard.syndrome == position
    assert h.receive(h.flipped(h.encode(0), (5,))).circles == (1, 0, 1)
    assert h.receive(h.flipped(h.encode(0), (7,))).circles == (1, 1, 1)
    assert h.receive(h.flipped(h.encode(0), (2,))).circles == (0, 1, 0)
    # Seven positions and "nothing flipped": eight answers, as many as three checks give.
    assert len({h.syndrome(h.flipped(h.encode(0), (p,))) for p in range(1, 8)} | {0}) == 8 == 2**3


def test_every_single_flip_of_every_message_is_mended():
    for message in range(16):
        for extra in (False, True):
            line = h.Line(message=message, extra=extra)
            for position in range(1, 9 if extra else 8):
                played = h.play(line, (position,))
                assert played.outcome == "mended" and played.heard.message == message


def test_four_bits_need_three_checks_eleven_four_and_twenty_six_five():
    assert h.least_checks(4) == 3 and 2**3 >= 4 + 3 + 1 == 8
    assert h.least_checks(11) == 4 and h.least_checks(26) == 5
    assert f"{100 * h.chances(0.0).rate:.1f}" == "57.1"
    assert h.chances(0.0, True).rate == 0.5


def test_two_flips_are_mended_into_three_wrong_bits_for_all_21_pairs():
    pairs = list(combinations(range(1, 8), 2))
    assert len(pairs) == 21
    for message in range(16):
        line = h.Line(message=message)
        for i, j in pairs:
            played = h.play(line, (i, j))
            assert played.heard.syndrome == i ^ j and played.heard.mend not in (i, j)
            assert played.outcome == "wrong" and played.wrong_bits == 3
    # Wikipedia's bits 4 and 5: one circle odd.
    assert sum(h.play(WIKI, (4, 5)).heard.circles) == 1


def test_seven_of_the_35_three_flip_patterns_and_15_of_all_127_go_unseen():
    rows = h.tally()
    assert [t.patterns for t in rows] == [comb(7, w) for w in range(8)]
    assert rows[3].patterns == 35 and rows[3].unseen == 7
    assert sum(t.unseen for t in rows) == 15 and sum(t.patterns for t in rows[1:]) == 127
    assert h.play(WIKI, (1, 2, 3)).outcome == "unseen"
    assert rows[0].right == 1 and rows[1].right == 7 and all(t.right == 0 for t in rows[2:])


def test_with_the_eighth_bit_the_eighth_is_mended_and_all_28_pairs_are_found_and_none_mended():
    line = h.Line(extra=True)
    eighth = h.play(line, (8,))
    assert eighth.heard.syndrome == 0 and eighth.heard.overall == 1 and eighth.heard.mend == 8
    assert eighth.outcome == "mended"
    pairs = list(combinations(range(1, 9), 2))
    assert len(pairs) == 28
    assert all(h.play(line, pair).outcome == "refused" for pair in pairs)
    assert all(h.play(line, pair).heard.message is None for pair in pairs)
    assert h.tally(True)[2].refused == 28


def test_the_chances_at_two_percent_and_at_mackays_tenth():
    two = h.chances(0.02)
    assert f"{100 * two.bare:.1f}" == "92.2" and f"{100 * two.right:.1f}" == "99.2"
    tenth = h.chances(h.MACKAY_NOISE)
    assert h.MACKAY_NOISE == 0.1
    assert f"{100 * tenth.bare:.1f}" == "65.6" and f"{100 * tenth.right:.1f}" == "85.0"
    assert f"{tenth.wrong:.4f}" == "0.1497" and f"{tenth.wrong:.3f}" == "0.150"
    assert f"{100 * tenth.bit_error:.2f}" == "6.69"
    assert tenth.right + tenth.wrong == pytest.approx(1.0, abs=1e-15)


def test_the_chances_are_the_binomial_sums_of_none_or_one_flip():
    for p in (0.0, 0.001, 0.02, 0.1, 0.3, 0.5):
        c = h.chances(p)
        assert c.right == pytest.approx((1 - p) ** 7 + 7 * p * (1 - p) ** 6, rel=1e-12, abs=1e-15)
        assert c.bare == pytest.approx((1 - p) ** 4, rel=1e-12)
        e = h.chances(p, True)
        assert e.right == pytest.approx((1 - p) ** 8 + 8 * p * (1 - p) ** 7, rel=1e-12, abs=1e-15)
        assert e.right + e.refused + e.wrong == pytest.approx(1.0, abs=1e-12)


def test_below_a_half_the_seven_always_do_better_than_the_four_and_at_a_half_as_well():
    for k in range(1, 500):
        p = k / 1000
        assert h.chances(p).right > h.chances(p).bare, p
    assert h.chances(0.5).right == pytest.approx(h.chances(0.5).bare, rel=1e-12)


def test_mackays_leading_orders_21p2_for_a_block_and_9p2_for_a_bit():
    p = 1e-4
    assert h.chances(p).wrong / (21 * p**2) == pytest.approx(1, rel=1e-3)
    assert h.chances(p).bit_error / (9 * p**2) == pytest.approx(1, rel=1e-3)


def test_the_isbn_and_iban_examples_and_what_their_checks_notice():
    c = hamming_cousins()
    assert (c.isbn_sum, c.isbn_digit, c.swapped_digit) == (93, 7, 7)
    assert (c.iban, c.iban_swapped) == (1, 49)
    full = h.ISBN_EXAMPLE + str(c.isbn_digit)
    for place in range(13):
        for digit in "0123456789":
            if digit == full[place]:
                continue
            typo = full[:place] + digit + full[place + 1 :]
            total = sum(int(d) * (3 if i % 2 else 1) for i, d in enumerate(typo))
            assert total % 10 != 0, typo
    assert h.iban_remainder("GB82 WEST 1234 5698 7654 32".replace(" ", "")) == 1


def test_every_pattern_is_counted_128_or_256_of_them():
    assert sum(t.patterns for t in h.tally()) == 128
    assert sum(t.patterns for t in h.tally(True)) == 256


def test_the_noise_is_mulberry32_as_the_secretarys():
    for seed in (0, 1948, 1950, 2**32 - 1):
        for index in (0, 1, 2, 671, 10**6):
            assert h.draw(seed, index) == secretary_draw(seed, index)


def test_the_page_s_start_is_wikipedias_message_on_a_line_flipping_two_percent():
    assert (WIKI.message, WIKI.extra, WIKI.noise, WIKI.seed) == (11, False, 0.02, 1948)
    f = hamming_figures(WIKI, ())
    assert f.played.outcome == "clean" and f.least_checks == 3
    assert "(1950)" in hamming_checks._CITE_HAMMING


def test_the_samples_arrive_a_few_letters_wrong_bare_and_none_coded_on_the_start_line():
    # The seven languages' samples, as the browser cases spell them.
    writer = load_script("write-experiments-cases.py")
    for text in writer.HAMMING_TEXTS[: writer.HAMMING_SAMPLES]:
        sent = hamming_send(text, WIKI.noise, WIKI.seed)
        assert sent.bytes <= h.MOST_BYTES
        assert 0 < len(sent.bare_wrong) < len(sent.characters) and sent.coded_wrong == (), text
        assert sent.mended > 0


def test_a_text_without_noise_arrives_as_sent_and_its_flips_are_the_draws_below_p():
    sent = h.send("Grüezi", 0.0, 7)
    assert sent.bare == sent.coded == sent.shown == tuple("Grüezi")
    assert sent.bytes == 7 and sent.bare_bits == 56 and sent.coded_bits == 98
    noisy = h.send("Grüezi", 0.1, 1950)
    assert noisy.bare_flips == sum(h.draw(1950, k) < 0.1 for k in range(56))
    assert noisy.coded_flips == sum(h.draw(1950, k) < 0.1 for k in range(98))
    assert set(noisy.coded_wrong) <= set(range(len(noisy.characters)))


def test_a_text_is_cut_at_48_bytes_by_whole_characters_and_shown_without_control_characters():
    assert h.clean_text("x" * 60) == "x" * 48
    assert h.clean_text("ü" * 30) == "ü" * 24
    assert h.clean_text("\ud800a") == "�a"
    assert h.send("a\tb\u0085", 0.0, 1).shown == ("a", "·", "b", "·")
    assert h.send("", 0.02, 1).characters == () and h.send("", 0.02, 1).bytes == 0
    # A byte that cannot begin a character is shown broken.
    assert h._shown(bytes([0x80])) == h.BROKEN and h._shown("é".encode()) == "é"


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="a message is a whole number from 0 to 15"):
        h.Line(message=16)
    with pytest.raises(ValueError, match="the eighth bit goes along or not"):
        h.Line(extra=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match=r"from naught to 0\.5"):
        h.Line(noise=0.6)
    with pytest.raises(ValueError, match="a seed is a whole number"):
        h.Line(seed=-1)
    with pytest.raises(ValueError, match="seven or eight bits"):
        h.circles((0, 1))
    with pytest.raises(ValueError, match="a position of the word, each once"):
        h.flipped(h.encode(0), (8,))
    with pytest.raises(ValueError, match="a position of the word, each once"):
        h.play(WIKI, (3, 3))
    with pytest.raises(ValueError, match="twelve digits"):
        h.isbn_check("97803064061")
    with pytest.raises(ValueError, match="5 to 34 letters and digits"):
        h.iban_remainder("GB82 WEST")
    with pytest.raises(ValueError, match="the message's bits"):
        h.least_checks(0)


def test_the_six_checks_hold():
    found = results("hamming")
    keys = ["hamming_1950", "tables", "two_flips", "eighth_bit", "block_error", "seven_percent"]
    assert [r.key for r in found] == keys
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("hamming")}
    assert found["hamming_1950"].expected == 5.0 and found["hamming_1950"].setting["message"] == 12.0
    assert found["hamming_1950"].setting["flips"] == "5"
    assert found["tables"].expected == 16.0 and found["tables"].setting["extra"] == 1.0
    assert found["two_flips"].expected == 21.0 and found["two_flips"].setting["flips"] == "4,5"
    assert found["eighth_bit"].expected == 28.0 and found["eighth_bit"].setting["extra"] == 1.0
    assert f"{found['block_error'].expected:.4f}" == "0.1497" and found["block_error"].setting["noise"] == 0.1
    assert found["seven_percent"].expected == 0.07 and f"{100 * found['seven_percent'].measured:.2f}" == "6.69"
    assert found["seven_percent"].tolerance == pytest.approx(0.005 / 0.07)
