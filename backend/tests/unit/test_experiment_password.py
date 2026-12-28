"""How long a password holds: the engine against what its page states.

Every figure in the page's sentences is asserted here: how many passwords each recipe gives, how long they hold against one graphics card,
what a word is worth in characters, and what the sources measured.
"""

from __future__ import annotations

import json
import re
from dataclasses import replace
from math import log2
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import password_entropy as e
from staunlabor.domain.experiments import password_figures as figures

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/password"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = e.Setup()
SLOW = replace(PAGE, rate=e.RATES["bcrypt"])
DAY_S = 86_400


#: S. Croley's benchmark (2022): the rounds bcrypt was measured with.
ROUNDS = 32
#: J. Bonneau, "The science of guessing" (2012): the year, the passwords analysed, in millions, and what they are worth to a thief, bits.
BONNEAU = {"year": 2012, "millions": 70, "bits": 20}


def told(part: str, key: str, *said: str, zh: tuple[str, ...] | None = None) -> None:
    """The figures stand in the sentence in every language: ``said`` as English writes them, ``zh`` where Chinese counts in 万 and 亿."""
    for code in CODES:
        text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
        sentence = json.loads(text)["experiments"]["password"][part][key]
        for figure in zh if zh and code == "zh" else said:
            if code in ("es", "fr", "it", "hu"):
                figure = figure.replace(",", " ").replace(".", ",")
            elif code == "de-CH":
                figure = figure.replace(",", " ")
            assert re.search(rf"(?<![\d.,]){re.escape(figure)}(?![\d]|[.,]\d)", sentence), (code, figure)


def test_the_recipes_give_as_many_passwords_as_the_page_says():
    shown = figures(PAGE)
    assert shown.characters.count == 94**8
    assert shown.words.count == pytest.approx(6**25, rel=1e-15)
    assert (round(94**8 / 1e15), round(6**25 / 1e18)) == (6, 28)
    told("model", "count", "28", "94", "7776", zh=("6千万亿", "2800亿亿", "94", "7776"))
    # Spanish has no word for 10^15 and says 6000 billones.
    for code in CODES[:-1]:
        text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["password"]["model"]
        assert ("6000\u00a0billones" if code == "es" else " 6\u00a0") in text["count"], code
    assert (round(log2(e.WORDS), 1), round(log2(94), 1)) == (12.9, 6.6)
    told("model", "bits", "12.9", "6.6")


def test_the_sets_are_those_of_an_english_keyboard():
    printable = [chr(code) for code in range(33, 127)]
    assert len(printable) == e.SETS["all"]
    assert sum(sign.isalnum() for sign in printable) == e.SETS["letters_digits"]
    assert sum(not sign.isalnum() for sign in printable) == e.SIGNS
    assert e.WORDS == 6**5


def test_against_sha_256_eight_characters_hold_for_days_and_five_words_for_years():
    shown = figures(PAGE)
    assert round(shown.characters.mean_s / DAY_S, 1) == 1.6
    assert round(shown.words.mean_s / e.YEAR_S) == 20
    told("model", "time", "1.6", "20")


def test_the_habit_is_as_long_as_eight_characters_and_guessed_at_once():
    habit = figures(PAGE).habit
    assert habit.count == 7776 * 2 * 10 * 32 == 4_976_640
    assert round(habit.bits, 1) == 22.2
    assert habit.mean_s < 1
    told("model", "habit", "7776", "32", "5", "22.2", "SHA-256", zh=("7776", "32", "500万", "22.2", "SHA-256"))
    # A word of six letters, a digit and a sign: eight characters, in every language's example.
    for path in LOCALES.glob("*.json"):
        examples = json.loads(path.read_text(encoding="utf-8"))["experiments"]["password"]["examples"]
        assert len(examples["habit"]) + 2 == 8, path.name
        assert len(examples["words"].split()) == e.COUNT[1], path.name


def test_a_method_slow_on_purpose_makes_centuries_of_days():
    assert round(figures(SLOW).characters.mean_s / e.YEAR_S) == 525
    assert (round(e.RATES["md5"] / 1e9), round(e.RATES["sha256"] / 1e9), e.RATES["bcrypt"]) == (164, 22, 184_000)
    rest = ("525", "1.6", str(ROUNDS))
    told("computed", "rates", "164", "22", "184,000", *rest, zh=("1640亿", "220亿", "18.4万", *rest))
    told("play", "rate_hint", str(ROUNDS))
    # Against bcrypt the habit, too, holds for some seconds: the sentence that says "less than a second" names SHA-256.
    assert figures(SLOW).habit.mean_s > 10


def test_what_bonneau_measured_stands_in_every_language():
    year, millions, bits = (str(value) for value in BONNEAU.values())
    told("computed", "people", year, millions, bits, zh=(year, "7000万", bits))


def test_a_hundred_tries_at_the_login_hit_the_habit_once_in_fifty_thousand():
    assert round(figures(PAGE).habit.count / 100, -4) == 50_000
    told("computed", "login", "100", "50,000", zh=("100",))


def test_length_beats_variety():
    of_small_letters = replace(PAGE, kind="lower", length=12)
    assert round(figures(of_small_letters).characters.count / 94**8) == 16
    assert round(figures(PAGE).ratio) == 4664
    assert figures(replace(PAGE, words=4)).ratio < 1
    told("sweet", "longer", "16", "94", "4664")
    told("sweet", "pieces", "32", "7776")


def test_two_words_are_worth_exactly_five_small_letters_or_digits():
    assert figures(replace(PAGE, kind="lower_digits", length=5, words=2)).ratio == 1


def test_five_words_beat_eight_characters_of_every_set():
    for kind in e.SETS:
        assert figures(replace(PAGE, kind=kind)).ratio > 1


def test_the_marks_are_the_bits_whose_mean_time_they_name():
    shown = figures(PAGE)
    for seconds, bits in zip(e.MARKS_S, shown.marks, strict=True):
        assert 2**bits / 2 / PAGE.rate == pytest.approx(seconds, rel=1e-9)


@pytest.mark.parametrize("result", results("password"), ids=lambda result: result.key)
def test_every_check_case_holds(result):
    assert result.deviation <= result.tolerance


def test_the_derived_cases_steps_have_their_figures():
    assert (round(6**20 / 1e15, 2), round(94**8 / 1e15, 2), round(6**20 / 94**8, 2)) == (3.66, 6.1, 0.6)
    assert round(6**30 / 1e23, 2) == 2.21
    seconds = 6**30 / 2 / e.RATES["sha256"]
    assert (round(seconds / 1e12, 2), round(seconds / e.YEAR_S, -3)) == (5.03, 159_000)
    assert round(e.YEAR_S / 1e6, 1) == 31.6
    assert round(e.RATES["sha256"] / 1e9, 2) == 21.98


@pytest.mark.parametrize(
    "change",
    [
        {"kind": "runes"},
        {"length": 3},
        {"length": 17},
        {"words": 0},
        {"words": 2.5},
        {"digits": 5},
        {"digits": -1},
        {"rate": 999.0},
        {"rate": float("nan")},
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict):
    with pytest.raises(ValueError):
        figures(replace(PAGE, **change))
