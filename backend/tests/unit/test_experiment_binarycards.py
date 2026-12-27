"""Six cards know your number: the engine against what its page states.

Every figure in the page's sentences is asserted here: the cards as Stanford prints them, 37 and its three cards, why the sum is the only
one, what a card told wrongly does, the seventh card that would notice, Leibniz's columns, ten fingers and twenty cards; the page's
texts held to these numbers; the refusals; and the checks.
"""

from __future__ import annotations

import json
import re
from itertools import combinations
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import binary_magic as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/binarycards"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: Leibniz's essay: Mémoires de l'Académie royale des sciences for this year.
LEIBNIZ = 1703


def _experiments(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]


def _says(text: str, *numbers: int) -> None:
    found = re.findall(r"\d+", text)
    for number in numbers:
        assert str(number) in found, (number, text)


def test_the_cards_are_the_ones_stanford_prints():
    assert e.firsts(6) == (1, 2, 4, 8, 16, 32)
    assert e.card(1, 6) == tuple(range(1, 64, 2))
    assert e.card(4, 6)[:12] == (4, 5, 6, 7, 12, 13, 14, 15, 20, 21, 22, 23)
    assert e.card(8, 6)[-9:] == (47, 56, 57, 58, 59, 60, 61, 62, 63)
    assert e.card(32, 6) == tuple(range(32, 64))
    assert all(len(e.card(first, 6)) == 32 for first in e.firsts(6))


@pytest.mark.parametrize("cards", range(e.FEWEST, e.MOST + 1))
def test_every_number_is_found_and_its_first_numbers_are_the_only_ones_that_make_it(cards):
    first = e.firsts(cards)
    made = [sum(some) for k in range(1, cards + 1) for some in combinations(first, k)]
    assert sorted(made) == list(range(1, 2**cards))
    for number in made:
        f = e.figures(e.Setup(cards, number))
        assert (f.found, f.off, f.largest, f.each) == (number, 0, 2**cards - 1, 2 ** (cards - 1))
    # A card's first number is the smallest on it: it can be found on a card in disorder too.
    assert all(min(e.card(f, cards)) == f for f in first)


def test_the_page_opens_with_37_on_three_cards_as_20_numbers_are():
    f = e.figures(PAGE)
    assert (PAGE.cards, PAGE.number, PAGE.slip) == (6, 37, 0)
    assert (f.told, f.found, f.count, f.alike) == ((1, 4, 32), 37, 3, 20)
    assert sum(e.figures(e.Setup(number=n)).count == 3 for n in range(1, 64)) == 20
    assert f"{37:b}" == "100101"
    assert (37 // 4, 37 // 8) == (9, 4)
    assert 1 + 2 + 4 + 8 + 16 == 31


def test_a_card_told_wrongly_shifts_the_sum_by_its_first_number_and_only_an_empty_answer_shows_it():
    for number in range(1, 64):
        for slip in e.firsts(6):
            f = e.figures(e.Setup(6, number, slip))
            assert abs(f.off) == slip
            assert 0 <= f.found <= 63
            assert (f.found == 0) == (number == slip)
    forgotten = e.figures(e.Setup(slip=4))
    assert (forgotten.found, forgotten.off, forgotten.told) == (33, -4, (1, 32))


def test_a_seventh_card_with_the_numbers_on_one_three_or_five_would_give_one_wrong_card_away():
    seventh = {n for n in range(1, 64) if e.figures(e.Setup(number=n)).count in (1, 3, 5)}
    for number in range(1, 64):
        told = [number in e.card(f, 6) for f in e.firsts(6)] + [number in seventh]
        assert sum(told) % 2 == 0
        for wrong in range(7):
            said = [t != (k == wrong) for k, t in enumerate(told)]
            assert sum(said) % 2 == 1


def test_the_columns_of_leibniz_s_table_are_the_cards():
    """ "Dans la premiere colonne c'est 01, dans la seconde 0011, dans la troisième 00001111" (1703, p. 87)."""
    for first, period in ((1, "01"), (2, "0011"), (4, "00001111")):
        column = "".join(str(int(n in e.card(first, 6))) for n in range(64))
        assert column == period * (64 // len(period))


def test_ten_fingers_reach_1023_and_twenty_cards_beyond_a_million():
    assert 2**10 - 1 == 1023
    assert 2**20 - 1 > 1_000_000
    assert 2**19 > 500_000


@pytest.mark.parametrize("code", LANGUAGES)
def test_the_texts_say_these_numbers(code):
    words = _experiments(code)
    t = words["binarycards"]
    _says(t["at"]["cards"], 1, 63, 32)
    _says(t["sweet"]["answer"], 1, 63, 2, 4, 8, 16, 32, 37)
    _says(t["sweet"]["caption"], 0, 63, 37)
    _says(t["sweet"]["binary"], 37, 100101)
    _says(t["sweet"]["more"], 64, 1, 63, 1023)
    _says(t["model"]["intro"], 1, 2, 4, 8, 16, 32, 63)
    _says(t["model"]["sum"], 37, 32, 4, 1)
    _says(t["model"]["digit"], 4, 37, 8)
    _says(t["model"]["largest"], 63)
    _says(t["model"]["only"], 1, 2, 4, 8, 16, 31, 32)
    _says(t["model"]["slip"], 37, 4, 33)
    text = t["model"]["leibniz"]
    _says(text, LEIBNIZ, 1, 2, 4, 8)
    assert all(period in re.findall(r"\d+", text) for period in ("01", "0011", "00001111"))
    _says(t["computed"]["alike"], 37, 20)
    checked = {r.key: r for r in results("binarycards")}
    cases = words["checks"]["cases"]["binarycards"]
    assert set(cases) == set(checked)
    for key, r in checked.items():
        _says(cases[key]["why"], round(r.expected))
        assert ("step" in cases[key]) == r.derived


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"cards": 2}, "cards"),
        ({"cards": 7}, "cards"),
        ({"cards": 5}, "number"),
        ({"number": 0}, "number"),
        ({"number": 64}, "number"),
        ({"slip": 3}, "slip"),
        ({"slip": 64}, "slip"),
    ],
)
def test_it_refuses_what_is_not_on_the_page(change, says):
    with pytest.raises(ValueError, match=says):
        e.Setup(**{"cards": 6, "number": 37, "slip": 0, **change})


def test_the_checks_hold():
    assert all(r.deviation <= r.tolerance for r in results("binarycards"))
