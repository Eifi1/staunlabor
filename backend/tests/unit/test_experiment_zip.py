"""Shorter without loss (``deflate.py``, the page ``zip``): every figure its prose states; the bits, which
Python's own ``zlib`` must unpack; the two tricks, the tables and their caps, the way back, a file packed
again, and how few files can be shortened; the refusals; the checks."""

from __future__ import annotations

import json
import random
import zlib
from itertools import accumulate, pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import deflate as e

BLAH = e.SAMPLES["blah"].encode()
RUN = e.SAMPLES["run"].encode()
LETTERS = e.SAMPLES["letters"].encode()
_LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def sample(language: str) -> bytes:
    words = json.loads((_LOCALES / f"{language}.json").read_text(encoding="utf-8"))
    return words["experiments"]["zip"]["play"]["sample"].encode()


def judged(data: bytes, back: int = e.WINDOW) -> e.File:
    """The data packed, and unpacked again by zlib and by the engine."""
    file = e.pack(data, back)
    packed = e.bytes_of(file.bits)
    reader = zlib.decompressobj(-zlib.MAX_WBITS)
    assert reader.decompress(packed) == data
    assert reader.eof and not reader.unused_data
    assert e.unpack(packed) == data
    return file


def pointers(file: e.File) -> list[tuple[int, int]]:
    return [(t.back, t.length) for t in file.tokens if t.back]


def test_blah_is_six_letters_a_pointer_into_itself_and_an_exclamation_mark() -> None:
    file = judged(BLAH)
    assert len(file.tokens) == 8
    assert pointers(file) == [(5, 18)]
    # The pointer 14 bits, the 18 letters it stands for 144.
    assert file.spent == (8,) * 6 + (14, 8)
    f = e.figures(BLAH)
    assert (f.raw, f.packed, f.bits, f.plain, f.copied) == (25, 10, 80, 7, 18)
    # Short words alone make it longer: the table costs more than it saves. Without pointers, longer too.
    assert (f.words, f.pointers) == (28, 10)
    assert e.figures(BLAH, 4).packed == 27
    assert e.figures(BLAH, 5).packed == 10


def test_three_hundred_letters_a_fit_in_six_bytes() -> None:
    file = judged(RUN)
    assert pointers(file) == [(1, 258), (1, 41)]
    f = e.figures(RUN)
    assert (f.raw, f.packed, f.bits) == (300, 6, 46)


def test_drawn_letters_hold_no_repeat_and_shrink_by_their_words_alone() -> None:
    assert len(LETTERS) == 120
    file = judged(LETTERS)
    assert file.kind == "own" and pointers(file) == []
    f = e.figures(LETTERS)
    assert (f.raw, f.packed, f.words, f.pointers, f.table) == (120, 87, 87, 122, 17)


@pytest.mark.parametrize("language", LANGUAGES)
def test_every_languages_sample_shrinks_by_both_tricks(language: str) -> None:
    data = sample(language)
    judged(data)
    f = e.figures(data)
    assert len(data.decode()) <= e.MOST_CHARACTERS
    assert f.packed < f.words < f.raw
    assert f.packed <= f.pointers < f.raw
    assert f.pointed >= 5
    assert 0.47 < f.packed / f.raw < 0.635
    # Packed again, it grows, by five bytes each time.
    assert {b - a for a, b in pairwise(e.passes(data)[1:])} == {5}


def test_the_english_sample_is_the_page_tests() -> None:
    f = e.figures(sample("en"), e.MOST_BACK)
    assert (f.raw, f.words, f.pointers, f.packed, f.table) == (160, 104, 85, 82, 31)
    assert (f.pointed, f.copied, f.plain) == (10, 97, 63)
    # The slider's way down: without pointers the short words alone are left.
    assert e.figures(sample("en"), 0).packed == 104


def test_what_is_too_short_or_without_pattern_grows() -> None:
    assert (e.figures(b"xyz").packed, e.figures(b"xyz").bits) == (5, 34)
    noise = random.Random(1951).randbytes(2000)
    file = judged(noise)
    # RFC 1951: the worst case is five bytes a block.
    assert file.kind == "stored" and len(file.bits) == 8 * 2005
    assert e.passes(noise) == (2000, 2005, 2010, 2015, 2020, 2025)


def test_the_first_packing_saves_and_no_later_one_does() -> None:
    for data in (BLAH, RUN, LETTERS):
        sizes = e.passes(data)
        assert len(sizes) == e.PASSES + 1 == 6
        assert sizes[1] < sizes[0]
        assert all(later > earlier for earlier, later in pairwise(sizes[1:]))
    assert e.passes(BLAH) == (25, 10, 12, 14, 16, 18)
    # The exception: words alone pack a run so evenly that a second packing helps, and a third no more.
    assert e.passes(b"a" * 180, 0) == (180, 36, 32, 35, 39, 42)


def test_zlib_unpacks_whatever_is_packed() -> None:
    draw = random.Random(1977)
    for _ in range(300):
        kinds = draw.choice((1, 2, 3, 30, 256))
        data = bytes(draw.randrange(kinds) for _ in range(draw.randrange(400)))
        file = judged(data, draw.choice((0, 5, 300, e.WINDOW)))
        assert file.head + sum(file.spent) <= len(file.bits)
        # Each table by itself, not only the shorter.
        for own in (False, True):
            way = e._written(data, e.tokens_of(data), own)
            assert zlib.decompress(e.bytes_of(way.bits), -zlib.MAX_WBITS) == data
            assert e.unpack(e.bytes_of(way.bits)) == data


def test_a_pointer_takes_the_longest_piece_and_of_two_alike_the_nearer() -> None:
    assert [(t.back, t.length) for t in e.tokens_of(b"abcabcabcd") if t.back] == [(3, 6)]
    # "abc" stands 8 and 4 back; "abcd" only 8.
    assert [(t.back, t.length) for t in e.tokens_of(b"abc-abc+abc") if t.back] == [(4, 3), (4, 3)]
    assert [(t.back, t.length) for t in e.tokens_of(b"abcd-abc+abcd") if t.back] == [(5, 3), (9, 4)]
    # Two bytes alike are no pointer; RFC 1951's own overlap.
    assert not any(t.back for t in e.tokens_of(b"ab-ab"))
    assert [(t.back, t.length) for t in e.tokens_of(b"XYXYXYX") if t.back] == [(2, 5)]
    tokens = e.tokens_of(RUN)
    assert [t.at for t in tokens] == [0, *accumulate(t.length for t in tokens)][:-1]


def test_the_rfcs_own_words_come_out_of_their_lengths() -> None:
    assert e.words_of((3, 3, 3, 3, 3, 2, 4, 4)) == ("010", "011", "100", "101", "110", "00", "1110", "1111")
    fixed = e.words_of(e.FIXED)
    assert (fixed[0], fixed[143]) == ("00110000", "10111111")
    assert (fixed[144], fixed[255]) == ("110010000", "111111111")
    assert (fixed[256], fixed[279], fixed[280], fixed[287]) == ("0000000", "0010111", "11000000", "11000111")
    assert e.words_of(()) == ()


def test_the_words_are_huffmans_until_the_cap_binds() -> None:
    # Huffman's own Table I: 3.42 bits on average.
    weights = (20, 18, 10, 10, 10, 6, 6, 4, 4, 4, 4, 3, 1)
    lengths = e.code_lengths(weights, 15)
    assert sum(w * n for w, n in zip(weights, lengths, strict=True)) == 342
    # Fibonacci's weights would go 9 deep; held to 7 the budget is still spent whole.
    steep = (1, 1, 2, 3, 5, 8, 13, 21, 34, 55)
    assert max(e.code_lengths(steep, 15)) == 9
    held = e.code_lengths(steep, 7)
    assert max(held) == 7 and sum(2.0**-n for n in held) == 1
    assert e.code_lengths((0, 4, 0), 15) == (0, 1, 0)
    assert e.code_lengths((0, 0), 15) == (0, 0)
    with pytest.raises(ValueError, match="too few"):
        e.code_lengths((1,) * 5, 2)


def test_fewer_than_one_file_in_255_can_be_made_a_byte_shorter() -> None:
    assert 10 ** e.rarity(1) == pytest.approx(255)
    assert 10 ** e.rarity(2) == pytest.approx(65_280)
    assert round(e.rarity(15), 1) == 36.1
    # Counted out: all files up to three bytes against those of four.
    assert 256**4 / sum(256**n for n in range(4)) == pytest.approx(255, rel=1e-6)
    with pytest.raises(ValueError, match="at least one byte"):
        e.rarity(0)


def test_a_broken_file_is_refused() -> None:
    whole = e.bytes_of(e.pack(BLAH).bits)
    with pytest.raises(ValueError, match="ends too early"):
        e.unpack(whole[:4])
    with pytest.raises(ValueError, match="no such kind"):
        e.unpack(b"\x07")
    # The length 3 from one back, with nothing before it.
    with pytest.raises(ValueError, match="before the start"):
        e.unpack(e.bytes_of("110" + "0000001" + "00000" + "0000000"))
    # An empty text's own table has one word, "0", for the end: a "1" begins none.
    file = e._written(b"", (), True)
    with pytest.raises(ValueError, match="no such word"):
        e.unpack(e.bytes_of(file.bits[: file.head] + "1" * 40))


def test_ten_characters_cost_a_pointer_no_more_than_three_from_the_same_place() -> None:
    line = bytes(range(97, 117))
    costs = {n: e._written(line + line[:n], e.tokens_of(line + line[:n]), False).spent[-1] for n in range(3, 12)}
    assert {costs[n] for n in range(3, 11)} == {7 + 5 + 3}
    assert costs[11] == 16


def test_the_pages_choice_and_text_keep_their_bounds() -> None:
    assert (e.Choice().source, e.Choice().back) == ("text", 1000)
    assert (e.SHORTEST, e.LONGEST, e.WINDOW) == (3, 258, 32_768)
    with pytest.raises(ValueError, match="one of"):
        e.Choice(source="book")
    for back in (-1, 1001, 2.5, True):
        with pytest.raises(ValueError, match="whole bytes back"):
            e.Choice(back=back)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="whole bytes back"):
        e.tokens_of(b"abc", e.WINDOW + 1)
    with pytest.raises(ValueError, match="65535"):
        e.pack(bytes(65_536))
    assert e.clean_text("a\ud83d" + "b" * 400) == "a�" + "b" * 298


def test_the_checks_agree() -> None:
    found = {r.key: r for r in results("zip")}
    assert list(found) == ["blah", "file", "run", "longer", "rarity"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [found[k].expected for k in ("blah", "file", "run", "longer")] == [18, 80, 46, 34]
    assert [k for k, r in found.items() if r.derived] == ["file", "run", "longer", "rarity"]
