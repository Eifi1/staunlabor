"""The code with a hole in it: its engine against what its page states.

Every figure in the page's sentences is asserted here: 25 x 25 modules, 359 of them for 44 bytes; the levels' 34, 28,
22 and 16 bytes of text with 10, 16, 22 and 28 checks, which mend 4, 8, 11 and 14 wrong bytes or 7, 13, 19 and 25 lost
ones; the blot that covers 15 % of the picture at the page's place and still leaves it readable, 31 % once the reader
knows where it lies, and 26 and 37 % at better places; a corner whose loss ends it at 3.4 %
from its middle and under 1 % at its edge; the line's rule; and the
sources' own examples: Wikipedia's check bytes and generator, the standard's symbol 1-M and format words.
"""

from __future__ import annotations

import random
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import error_correcting_qr as qr
from staunlabor.domain.experiments import qrcode_figures

pytestmark = pytest.mark.unit

PAGE = qr.Setup()
#: Denso Wave: "QR Code" of 1994; Reed and Solomon's article of 1960; the compact disc of 1982 (Wikipedia).
QR_YEAR, REED_SOLOMON_YEAR, DISC_YEAR = 1994, 1960, 1982
#: How far a free reading program got at the page's place and at another, modules.
ZXING_START, ZXING_ELSEWHERE = 5.4, 6.1


def test_the_page_starts_with_a_code_that_is_read_under_its_blot():
    f = qrcode_figures(PAGE)
    assert (PAGE.text, PAGE.level, PAGE.known) == ("staunlabor.app", "H", False)
    assert f.outcome == "read" and f.text == "staunlabor.app"
    assert (f.wrong, f.limit, f.hit) == (12, 14, 17)
    assert (QR_YEAR, REED_SOLOMON_YEAR, DISC_YEAR) == (1994, 1960, 1982)


def test_the_size_has_359_modules_for_44_bytes_and_seven_bits():
    assert qr.SIDE == 25 and qr.SIDE**2 == 625
    assert qr.DATA_MODULES == 359 == 8 * qr.CODEWORDS + qr.REMAINDER_BITS


def test_the_levels_carry_and_mend_what_the_standard_s_table_says():
    rows = {level: (room, 44 - room, qr.limit(level, False), qr.limit(level, True)) for level, (room, _) in LEVELS}
    assert rows == {"L": (34, 10, 4, 7), "M": (28, 16, 8, 13), "Q": (22, 22, 11, 19), "H": (16, 28, 14, 25)}
    assert pytest.approx(0.318, abs=5e-4) == 14 / 44 and pytest.approx(0.568, abs=5e-4) == 25 / 44


LEVELS = tuple(qr.LEVELS.items())


def test_wikipedia_s_message_gets_wikipedia_s_check_bytes():
    data = [0x41, 0x17, 0x77, 0x77, 0x72, 0xE7, 0x76, 0x96, 0xB6, 0x97, 0x06, 0x56, 0x46, 0x96, 0x12, 0xE6, 0xF7]
    assert qr.data_bytes("www.wikipedia.org", 19) == [*data, 0x26, 0x70]
    assert qr.check_bytes([*data, 0x26, 0x70], 7) == [174, 173, 239, 6, 151, 143, 37]
    assert qr.generator(7) == [1, 127, 122, 154, 164, 11, 68, 117]


def test_the_standard_s_example_symbol_gets_its_check_bytes():
    # Annex I.2, the digits 01234567 as a symbol 1-M.
    data = "00010000 00100000 00001100 01010110 01100001 10000000 11101100 00010001 11101100 00010001 11101100 00010001"
    data += " 11101100 00010001 11101100 00010001"
    checks = "10100101 00100100 11010100 11000001 11101101 00110110 11000111 10000111 00101100 01010101"
    assert qr.check_bytes([int(b, 2) for b in data.split()], 10) == [int(b, 2) for b in checks.split()]


def test_the_format_words_are_the_standard_s():
    # 6.9.1's example, level M and mask 101; the rest from Thonky's list of all 32.
    assert qr.format_word("M", 5) == 0b100000011001110
    assert qr.format_word("H", 3) == 0b001100111010000
    assert qr.format_word("L", 0) == 0b111011111000100
    words = [qr.format_word(level, mask) for level in qr.LEVELS for mask in range(8)]
    assert min((a ^ b).bit_count() for a in words for b in words if a != b) == 7


def test_a_short_text_is_filled_up_and_the_corners_stand_where_a_reader_looks():
    assert qr.data_bytes("a", 16) == [0x40, 0x16, 0x10] + [0xEC, 0x11] * 6 + [0xEC]
    code = qr.grid("staunlabor.app", "H")
    run = [True, False, True, True, True, False, True]
    for row, column in qr.FINDERS:
        assert code[row + 3][column : column + 7] == run
    assert len(code) == 25 and code[17][8] is True


@pytest.mark.parametrize("level", list(qr.LEVELS))
def test_as_many_wrong_and_lost_bytes_as_the_rule_allows_are_mended(level):
    draw, word = random.Random(1), qr.codewords("staunlabor.app", level)
    checks = 44 - qr.LEVELS[level][0]
    for _ in range(40):
        lost = draw.randint(0, checks)
        room = qr.spare(level, lost)
        if lost > room:
            continue
        places = draw.sample(range(44), lost + (room - lost) // 2)
        spoilt = list(word)
        for i, place in enumerate(places):
            spoilt[place] = draw.randrange(256) if i < lost else spoilt[place] ^ draw.randrange(1, 256)
        assert qr.mend(spoilt, level, tuple(places[:lost])) == word


def test_any_16_of_the_44_bytes_fix_the_other_28(monkeypatch):
    # The three checks held back only notice a word too far gone; without them all 28 can be lost.
    monkeypatch.setattr(qr, "GUARD_KNOWN", 0)
    word, draw = qr.codewords("staunlabor.app", "H"), random.Random(2)
    for _ in range(20):
        lost = tuple(draw.sample(range(44), 28))
        assert qr.mend([0 if i in lost else byte for i, byte in enumerate(word)], "H", lost) == word


def test_one_wrong_byte_too_many_and_the_reader_gives_up():
    draw = random.Random(3)
    for level in qr.LEVELS:
        word = qr.codewords("staunlabor.app", level)
        for _ in range(20):
            spoilt = list(word)
            for place in draw.sample(range(44), qr.limit(level, False) + 1):
                spoilt[place] ^= draw.randrange(1, 256)
            assert qr.mend(spoilt, level) is None


def test_the_largest_blot_at_the_page_s_place_covers_15_percent_and_31_once_its_place_is_known():
    for known, radius, percent, lost in ((False, 5.7, 15.4, 14), (True, 7.9, 30.7, 25)):
        s = replace(PAGE, known=known)
        assert qr.largest_radius(s) == radius
        f = qrcode_figures(replace(s, radius=radius))
        assert 100 * f.share == pytest.approx(percent, abs=0.05) and f.against == f.limit == lost
        beyond = qrcode_figures(replace(s, radius=radius + 0.1))
        assert beyond.outcome == "refused" and beyond.against > beyond.limit and beyond.text == ""


def test_at_better_places_a_quarter_may_go_and_over_a_third_once_the_place_is_known():
    for known, x, y, radius, percent in ((False, 13.0, 20.0, 7.6, 25.6), (True, 23.0, 18.0, 12.1, 37.3)):
        s = replace(PAGE, x=x, y=y, known=known)
        assert qr.largest_radius(s) == radius
        assert 100 * qrcode_figures(replace(s, radius=radius)).share == pytest.approx(percent, abs=0.05)


def test_a_blot_of_three_percent_in_the_middle_of_a_corner_ends_it_and_at_its_edge_under_one():
    corner = replace(PAGE, x=3.5, y=3.5, radius=2.5)
    f = qrcode_figures(corner)
    assert f.outcome == "corner" and f.corners == (False, True, True) and f.wrong == 0 and f.text == ""
    assert 100 * f.share == pytest.approx(3.4, abs=0.05)
    assert qr.largest_radius(corner) == 2.2
    edge = qrcode_figures(replace(PAGE, x=1.2, y=3.4, radius=1.2))
    assert edge.outcome == "corner" and edge.covered == 5
    assert 100 * edge.share == pytest.approx(0.8, abs=0.05)


def test_one_copy_of_the_format_is_enough_and_with_both_gone_nothing_is_read():
    code = qr.grid("staunlabor.app", "H")
    for place in qr._FORMAT[0]:
        code[place[0]][place[1]] = True
    assert qr._format_read(code) == ("H", qr.MASK)
    for place in qr._FORMAT[1]:
        code[place[0]][place[1]] = True
    assert qr._format_read(code) != ("H", qr.MASK)


def test_a_covered_dark_module_does_no_harm():
    states = qr.bytes_state(PAGE)
    assert states.count("luck") == 5 and states.count("wrong") == 12
    clean = qrcode_figures(replace(PAGE, radius=0.0))
    assert (clean.covered, clean.hit, clean.wrong, clean.outcome) == (0, 0, 0, "read")
    assert qrcode_figures(replace(PAGE, text="", radius=0.0)).text == ""


def test_two_points_give_the_line_and_an_unknown_wrong_one_costs_two():
    def line(*marks: str) -> qr.LineFigures:
        return qr.line_figures(3, 2, marks)

    r, g, w = "right", "gone", "wrong"
    assert qr.LINE_START == (3, 2) and qr.POINTS == 6
    assert line(r, r, r, r, r, r).sent == (5, 7, 9, 11, 13, 15)
    four_gone = line(g, r, g, g, g, r)
    assert four_gone.outcome == "read" and four_gone.found == (3, 2) and four_gone.used == four_gone.spare == 4
    assert line(w, r, r, w, r, r).outcome == "read"
    assert line(w, g, r, g, r, r).outcome == "read"
    assert line(w, w, r, w, r, r).outcome == "refused"
    assert line(g, g, g, g, g, r).outcome == "refused"
    # Four points off by the same amount are a line of their own, and the reader takes it for the true one.
    liars = line(w, w, r, w, r, w)
    assert liars.outcome == "misread" and liars.found == (7, 2)


def test_a_free_reader_got_almost_as_far_at_the_start_and_less_far_elsewhere():
    # ZXing (zxing-cpp for Python, 2026-12-24) on the page's picture, the blot as a brown disc: the largest radius up to
    # which it read every smaller one.
    zxing = {(15.0, 13.0): ZXING_START, (13.0, 20.0): ZXING_ELSEWHERE}
    for (x, y), radius in zxing.items():
        assert radius < qr.largest_radius(replace(PAGE, x=x, y=y))
    assert qr.largest_radius(PAGE) - ZXING_START < 0.35 and 7.6 - ZXING_ELSEWHERE > 1


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"text": "fifteen letters"}, "at most 14 plain characters"),
        ({"text": "Zürich"}, "plain characters"),
        ({"level": "X"}, "one of L, M, Q, H"),
        ({"x": -1.0}, "across, is 0 to 25"),
        ({"y": float("nan")}, "down, is 0 to 25"),
        ({"radius": 14.0}, "0 to 13 modules"),
    ],
)
def test_the_engine_refuses_what_is_no_code_or_blot(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_the_line_refuses_other_numbers_and_marks():
    with pytest.raises(ValueError, match="0 to 9"):
        qr.line_figures(10, 2, ("right",) * 6)
    with pytest.raises(ValueError, match="each of the 6 points"):
        qr.line_figures(3, 2, ("right",) * 5)


def test_the_checks_hold():
    held = {r.key: r for r in results("qrcode")}
    assert list(held) == ["low", "quarter", "modules", "thirty", "told", "two_points"]
    assert held["low"].measured == 4 and held["quarter"].measured == 25 and held["modules"].measured == 359
    assert held["thirty"].measured == pytest.approx(31.8, abs=0.05)
    assert held["told"].measured == pytest.approx(56.8, abs=0.05)
    assert held["two_points"].measured == 4
