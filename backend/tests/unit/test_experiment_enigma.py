"""The Enigma: the engine against the worked examples of Tony Sale and Wikipedia, and every figure the page's sentences state."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.enigma import CASES
from staunlabor.domain.experiments import enigma_machine as engine
from staunlabor.domain.experiments.enigma_machine import LETTERS, MESSAGE, Setup, drag, keys, look, tally

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/enigma"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
BARE = Setup(cables=0)
#: Wikipedia, "Marian Rejewski": "in late 1932 reconstructed the sight-unseen German military Enigma cipher machine"; "The Polish methods were
#: revealed to French and British intelligence representatives in a meeting at Pyry, south of Warsaw, on 25 July 1939".
RECONSTRUCTED, SHOWN = 1932, 1939


def _said(language: str) -> str:
    """The page's words of a language in one string, hard spaces as plain ones."""
    return (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")


def test_the_way_through_the_machine_is_sales() -> None:
    """G → C → D → F, the reflector F → S, and back S → S → E → P; nothing on the plugboard."""
    assert look(replace(BARE, start="AAZ", text="G")) == engine.Look("P", "AAA", "GGCDFSSEPP")


def test_all_letters_come_out_as_in_sales_table() -> None:
    assert "".join(look(replace(BARE, start="AAZ", text=c)).cipher for c in LETTERS) == "UEJOBTPZWCNSRKDGVMLFAQIYXH"


def test_five_times_a_is_wikipedias() -> None:
    assert look(BARE).cipher == "BDZGO"
    # All rings on B turn the wiring back by one against the windows; without a turnover that is the start ZZZ.
    assert look(replace(BARE, start="ZZZ")).cipher == "EWTYX"


def test_the_middle_rotor_steps_twice() -> None:
    windows = [look(replace(BARE, start="ADU", text="A" * n)).windows for n in range(5)]
    assert windows == ["ADU", "ADV", "AEW", "BFX", "BFY"]
    assert [look(replace(BARE, start="AAU", text="A" * n)).windows for n in range(4)] == ["AAU", "AAV", "ABW", "ABX"]


def test_the_wirings_are_whole_and_the_reflector_joins_thirteen_pairs() -> None:
    for wiring in engine.WIRINGS.values():
        assert sorted(wiring) == list(LETTERS)
    pairs = {frozenset((a, b)) for a, b in zip(LETTERS, engine.REFLECTOR, strict=True)}
    assert len(pairs) == 13
    assert all(len(pair) == 2 for pair in pairs), "no contact joined to itself"
    assert len(set("".join(engine.CABLES))) == 20


@pytest.mark.parametrize("setup", [PAGE, BARE, Setup("542", "QJE", 7), Setup("415", "ZZZ", 3)])
def test_typing_the_cipher_gives_the_text_back_and_no_letter_is_itself(setup: Setup) -> None:
    text = MESSAGE[: engine.MOST_TEXT]
    cipher = look(replace(setup, text=text)).cipher
    assert look(replace(setup, text=cipher)).cipher == text
    assert all(a != b for a, b in zip(text, cipher, strict=True))


@pytest.mark.parametrize("letter", ["A", "E", "Z"])
def test_a_lamp_never_lights_for_its_own_key_and_all_others_do(letter: str) -> None:
    counts = tally(PAGE, letter)
    assert sum(counts) == engine.PRESSES == 1000
    assert counts[LETTERS.index(letter)] == 0
    assert sum(count > 0 for count in counts) == 25
    assert engine.PRESSES / 25 == 40


def test_the_settings_are_counted_as_the_page_says() -> None:
    assert math.perm(5, 3) == 60
    assert 26**3 == 17_576
    assert keys(0) == engine.Keys(1.0, 1_054_560.0)
    assert keys(10).plugs == 150_738_274_937_250
    assert keys(10).total == pytest.approx(158_962_555_217_826_360_000)
    assert f"{keys(10).total:.2e}" == "1.59e+20"
    for language in LANGUAGES:
        said = _said(language)
        spaced = language not in ("en", "zh")
        for figure in ("17 576", "1 054 560"):
            assert (figure if spaced else figure.replace(" ", ",")) in said
        assert ("1,59 · 10²⁰" if language in ("es", "fr", "it", "hu") else "1.59 · 10²⁰") in said


def test_how_many_wrong_places_a_word_survives() -> None:
    assert [round(100 * (25 / 26) ** m) for m in (4, 25)] == [85, 38]


def test_the_word_stays_where_it_stands_whatever_the_setting() -> None:
    for setup in (PAGE, BARE, Setup("542", "QJE", 7)):
        for word in ("KEINEBESONDERENEREIGNISSE", "WETTER", "NORD"):
            found = drag(replace(setup, crib=word))
            assert found.truth == MESSAGE.index(word)
            assert found.clashes[found.truth] == 0
            assert found.left == found.clashes.count(0) >= 1


def test_the_pages_own_message() -> None:
    found = drag(PAGE)
    assert (len(found.message), len(found.clashes), found.left, found.truth) == (69, 45, 14, 25)
    assert found.expected == pytest.approx(16.88, abs=0.005)
    assert drag(replace(PAGE, crib="ENIGMA")).truth == -1


def test_wikipedias_message_leaves_the_place_the_article_leaves() -> None:
    """Its positions 1, 2 and 3 are the word's third, fourth and fifth place."""
    found = drag(replace(PAGE, message="textbook"))
    assert found.clashes[2:5] == [2, 0, 3]
    assert (len(found.clashes), found.truth) == (7, -1)


def test_an_empty_word_has_no_place() -> None:
    found = drag(replace(PAGE, crib=""))
    assert (found.clashes, found.left, found.expected, found.truth) == ([], 0, 0, -1)


def test_nothing_typed_lights_nothing() -> None:
    assert look(replace(PAGE, text="")) == engine.Look("", "AAA", "")


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rotors": "112"}, "three different rotors"),
        ({"rotors": "126"}, "three different rotors"),
        ({"rotors": "12"}, "three different rotors"),
        ({"start": "AA"}, "three letters"),
        ({"start": "AaA"}, "from A to Z"),
        ({"text": "A" * 61}, "at most 60"),
        ({"crib": "A" * 26}, "at most 25"),
        ({"message": "other"}, "own or textbook"),
        ({"place": -1}, "whole number"),
        ({"place": 0.5}, "whole number"),
        ({"cables": 11}, "0 to 10 cables"),
        ({"cables": 1.5}, "0 to 10 cables"),
    ],
)
def test_the_engine_refuses_what_the_machine_cannot_take(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        look(replace(PAGE, **change))  # type: ignore[arg-type]


def test_it_refuses_a_count_of_what_is_no_letter_and_too_many_cables() -> None:
    with pytest.raises(ValueError, match="one letter"):
        tally(PAGE, "ab")
    with pytest.raises(ValueError, match="0 to 10 cables"):
        keys(11)


def test_the_years_are_the_sources() -> None:
    for language in LANGUAGES:
        said = json.loads((LOCALES / f"{language}.json").read_text(encoding="utf-8"))["experiments"]["enigma"]["model"][
            "poles"
        ]
        assert str(RECONSTRUCTED) in said
        assert str(SHOWN) in said


def test_the_check_cases_hold() -> None:
    assert len(CASES) == 6
    for result in results("enigma"):
        assert result.deviation <= result.tolerance, result.key
