"""The fingerprint of a text: the engine against the standard library's SHA-256, NIST's worked example, and every figure the page's sentences
state."""

from __future__ import annotations

import hashlib
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.hashing import CASES
from staunlabor.domain.experiments import hash_avalanche as engine
from staunlabor.domain.experiments.hash_avalanche import Setup, look, luck, sweep, twins_mean

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hashing"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
#: M. Stevens and others, "The first collision for full SHA-1" (IACR ePrint 2017/190).
SHA1_BROKEN = 2017


def _hex(words: list[int]) -> str:
    return "".join(f"{word:08x}" for word in words)


def _said(language: str) -> str:
    """The page's words of a language in one string, hard spaces as plain ones."""
    return (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")


@pytest.mark.parametrize("text", ["", "abc", "Staunlabor", "x" * 55, "Zürich, 5 €", "真 😀"])
def test_the_last_round_is_the_standard_librarys_sha_256(text: str) -> None:
    assert _hex(look(Setup(text, text)).first) == hashlib.sha256(text.encode()).hexdigest()


def test_a_round_on_the_way_is_nists() -> None:
    """NIST prints the eight words after t = 31; the page adds the starting numbers."""
    words = (0x73B33BF5, 0xEA992A22, 0xA0060B30, 0x363482C9, 0xBA591112, 0x0109AB3A, 0xADE79437, 0x6112A3B7)
    start = (0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19)
    seen = look(Setup("abc", "abc", 32)).first
    assert seen == [(a + b) % 2**32 for a, b in zip(start, words, strict=True)]
    assert f"{seen[0]:08x}" == "ddbd225c"


def test_the_pages_example_spreads_as_the_page_says() -> None:
    first, second = (text.encode() for text in (PAGE.text, PAGE.changed))
    assert sum((a ^ b).bit_count() for a, b in zip(first, second, strict=True)) == 1, "a single bit"
    course = look(PAGE).course
    assert course[:8] == [0, 0, 0, 3, 21, 61, 95, 127]
    assert course[64] == 132
    assert 100 < min(course[7:]) < 128 < max(course[7:]) < 156, "round half from then on"


def test_a_changed_bit_sits_in_the_two_new_words_first() -> None:
    trail = look(PAGE).trail
    assert trail[0] == trail[1] == (0, 0)
    assert [word.bit_count() for word in trail[2]] == [1, 3]


def test_every_bit_flipped_once_gives_about_half() -> None:
    counted = sweep(PAGE.text)
    assert counted is not None
    assert (counted.flips, counted.low, counted.high) == (80, 111, 143)
    assert counted.mean == pytest.approx(128.3, abs=0.05)
    assert sweep("") is None


def test_the_spread_of_the_coins_is_eight() -> None:
    assert math.sqrt(256 * 0.5 * 0.5) == 8


def test_the_sum_of_the_letters_misses_two_that_change_places() -> None:
    seen = look(replace(PAGE, changed="Staunlabro"))
    assert seen.first_sum == seen.second_sum == 1051
    assert seen.course[64] == 127


def test_the_same_text_has_the_same_fingerprint_in_every_round() -> None:
    assert set(look(replace(PAGE, changed=PAGE.text)).course) == {0}


def test_the_search_finds_what_the_whole_fingerprint_confirms() -> None:
    found = luck(PAGE)
    assert (found.match, found.twin, found.twins) == (1826, 43, 84)

    def short(text: str) -> int:
        return int(hashlib.sha256(text.encode()).hexdigest()[:3], 16)

    assert short("1826") == short(PAGE.text) == found.own
    assert all(short(str(n)) != found.own for n in range(1, 1826))
    assert short("43") == short("84")
    assert len({short(str(n)) for n in range(1, 84)}) == 83, "none earlier"


def test_the_readers_own_text_is_no_double_of_itself() -> None:
    assert luck(Setup(text="24", short_bits=4)).match != 24


def test_the_averages() -> None:
    found = luck(PAGE)
    assert found.match_mean == 4096
    assert found.twins_mean == pytest.approx(81, abs=0.2)
    assert twins_mean(365) == pytest.approx(24.61659, abs=1e-5), "Wikipedia's birthday problem"
    for bits in range(4, 13):
        near = math.sqrt(math.pi / 2 * 2**bits) + 2 / 3
        assert twins_mean(2**bits) == pytest.approx(near, rel=0.005), "the page's formula"


def test_the_whole_fingerprint_is_out_of_reach() -> None:
    assert len(str(2**256)) == 78
    years = math.sqrt(math.pi / 2 * 2.0**256) / 1e12 / (365.25 * 86_400)
    assert 1e19 < years < 2e19
    assert len(str(int(years))) == 20


def test_the_bytes_a_character_takes() -> None:
    assert [len(c.encode()) for c in ("a", "ü", "真")] == [1, 2, 3]


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_words_state_these_figures(language: str) -> None:
    said = _said(language)
    for figure in (
        "Staunlabos",
        "1051",
        "127",
        "4096",
        "81",
        "78",
        "10¹⁹",
        "2²⁵⁶",
        str(SHA1_BROKEN),
        "ba7816bf",
        "e3b0c442",
        "ddbd225c",
    ):
        assert figure in said, figure
    words = json.loads(said)["experiments"]["hashing"]["model"]["spread"]
    assert [int(n) for n in re.findall(r"\d+", words)] in (
        [3, 3, 4, 21, 5, 61, 7, 127],
        [3, 3, 21, 4, 61, 5, 127, 7],
        [3, 3, 4, 21, 5, 61, 7, 127, 1],
    )


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"text": "x" * 56}, "at most 55 bytes"),
        ({"changed": "€" * 19}, "at most 55 bytes"),
        ({"rounds": 65}, "from 0 to 64"),
        ({"rounds": -1}, "from 0 to 64"),
        ({"short_bits": 3}, "4 to 12 bits"),
        ({"short_bits": 13}, "4 to 12 bits"),
    ],
)
def test_refuses_what_does_not_fit(change: dict[str, object], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_checks_hold_and_their_settings_are_setups() -> None:
    assert [case.key for case in CASES] == ["abc", "empty", "halfway", "half", "match", "twins"]
    for result in results("hashing"):
        assert result.deviation <= result.tolerance, result.key
    for case in CASES:
        setting = {key: value if isinstance(value, str) else int(value) for key, value in case.setting.items()}
        engine.Setup(**setting)
