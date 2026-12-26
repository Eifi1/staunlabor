"""Two books that will not part: the engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the closed form is held to the pull
added up sheet by sheet.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import interleaved_books as books
from staunlabor.domain.experiments import phonebooks_figures, phonebooks_ladder, phonebooks_sheet_n

PAGE = books.Setup()
FIGURES = phonebooks_figures(PAGE)
#: Two phone books of 800 pages, on paper half as thick (assumed).
PHONE = replace(PAGE, sheets=400, thickness_mm=0.05)
#: Wikipedia, "MythBusters (2008 season)", episode 106: the pages of each book, and the pull of a light tank and an armoured carrier, pounds.
MYTH_PAGES, MYTH_LB = 800, 8000
#: The letter's experiments: books of 2M sheets, M from 12 to 100, and "a four orders of magnitude increase" of the force between these two.
MEASURED_M, MEASURED_RISE = (12, 100), 10**4
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/phonebooks"
#: "Ten thousand" as each language's sentence has it.
TEN_THOUSAND = {
    "de-CH": "Zehntausendfache",
    "en": "ten thousand times",
    "es": "diez mil",
    "fr": "dix mille",
    "it": "diecimila",
    "hu": "tízezerszeresére",
    "zh": "一万倍",
}


def _slide(**change: object) -> float:
    slide = phonebooks_figures(replace(PAGE, **change)).slide_n  # type: ignore[arg-type]
    assert slide is not None
    return slide


def _summed(setup: books.Setup) -> float:
    """The letter's equation 1, from the outermost sheet inwards, both halves of the book."""
    pull = total = 0.01
    for n in range(setup.sheets // 2 - 1, 0, -1):
        pull /= 1 - 4 * setup.friction * n * setup.thickness_mm / setup.gap_mm
        total += pull
    return 2 * total


def test_two_books_of_a_hundred_sheets_hold_a_weight_of_49_kilograms() -> None:
    assert FIGURES.alpha == pytest.approx(7.3)
    assert f"{FIGURES.slide_n:.0f}" == "485" and f"{FIGURES.weight_kg:.0f}" == "49"
    assert f"{FIGURES.inner_n:.1f}" == "14.8" and phonebooks_sheet_n(PAGE, 1.0) == 0.01
    assert f"{FIGURES.tilt_deg:.1f}" == "5.7" and FIGURES.measured


def test_with_every_other_sheet_out_half_a_newton_parts_them() -> None:
    thinned = phonebooks_figures(replace(PAGE, books="thinned"))
    assert thinned.slide_n == pytest.approx(0.5) and thinned.harder == pytest.approx(1)
    assert thinned.alpha == 0 and thinned.tilt_deg == 0 and thinned.tear_sheets is None and not thinned.tears
    assert f"{FIGURES.harder:.0f}" == "971"
    # Leaving out half the sheets alone would leave far more: fifty sheets a book that still have to make room.
    assert f"{_slide(sheets=50):.1f}" == "1.9"


def test_the_pull_falls_fast_once_the_books_have_begun_to_slide() -> None:
    assert f"{_slide(gap_mm=100.0):.0f}" == "18" and f"{_slide(gap_mm=200.0):.1f}" == "3.8"
    pulls = [_slide(gap_mm=50.0 + 5 * step) for step in range(31)]
    assert pulls == sorted(pulls, reverse=True)


def test_half_the_friction_does_as_much_as_twice_the_gap() -> None:
    assert _slide(friction=0.365) == pytest.approx(_slide(gap_mm=100.0))


def test_ten_times_the_sheets_hold_4600_times_as_much() -> None:
    few, many = _slide(sheets=20, gap_mm=200.0), _slide(sheets=200, gap_mm=200.0)
    assert f"{few:.2f}" == "0.21" and f"{many:.0f}" == "971"
    assert round(many / few, -2) == 4600


@pytest.mark.parametrize("code", TEN_THOUSAND)
def test_every_language_gives_the_letter_s_books_and_rise(code: str) -> None:
    few, many = (2 * half for half in MEASURED_M)
    assert (few, many, MEASURED_RISE) == (24, 200, 10_000)
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["phonebooks"]
    line = text["model"]["measured"]
    assert line.count(str(few)) == line.count(str(many)) == 2 and TEN_THOUSAND[code] in line


def test_twenty_more_sheets_hold_a_small_car_and_two_more_tear() -> None:
    car = phonebooks_figures(replace(PAGE, sheets=120))
    assert car.weight_kg is not None and round(car.weight_kg, -1) == 1230
    # Beyond what was measured.
    assert not car.measured and f"{car.alpha:.1f}" == "10.5"
    assert math.ceil(FIGURES.tear_sheets or 0) == 121
    torn = phonebooks_figures(replace(PAGE, sheets=122))
    assert torn.tears and torn.slide_n is None and torn.weight_kg is None and torn.harder is None
    assert torn.inner_n == torn.strength_n


def test_a_sheet_bears_the_weight_of_42_kilograms() -> None:
    assert f"{FIGURES.strength_n:.0f}" == "417" and int(FIGURES.strength_n / 9.81) == 42
    # 50 pounds for 500 sheets of 25 by 38 inches are 74 grams a square metre.
    assert round(50 * 453.59237 / (500 * 25 * 38 * 0.0254**2)) == 74


def test_phone_books_tear_before_they_slide_in_this_model() -> None:
    phone = phonebooks_figures(PHONE)
    assert phone.tears and f"{phone.alpha:.0f}" == "58" and f"{phone.strength_n:.0f}" == "208"
    assert math.ceil(phone.tear_sheets or 0) == 166
    assert 2 * PHONE.sheets == MYTH_PAGES
    assert phone.marks_n[2] == MYTH_LB * 4.4482216 and round(phone.marks_n[2], -3) == 36_000
    # Shared out evenly: far less than a sheet bears.
    assert round(phone.marks_n[2] / PHONE.sheets) == 89


def test_the_scale_marks_a_person_and_a_small_car() -> None:
    assert FIGURES.marks_n[:2] == pytest.approx((735.75, 9810))


@pytest.mark.parametrize(("gap_mm", "share"), [(200.0, 0.005), (100.0, 0.11)])
def test_the_smoothed_formula_meets_the_sum_over_the_sheets_where_they_run_flat(gap_mm: float, share: float) -> None:
    flat = replace(PAGE, gap_mm=gap_mm)
    assert _summed(flat) == pytest.approx(_slide(gap_mm=gap_mm), rel=share)


def test_summed_one_by_one_the_page_s_books_hold_nearly_twice_as_much() -> None:
    assert f"{_summed(PAGE):.0f}" == "925"
    assert 1.8 < _summed(PAGE) / _slide() < 2


def test_the_middle_sheets_carry_most_and_all_together_the_whole_pull() -> None:
    strips = 4000
    pulls = [phonebooks_sheet_n(PAGE, (k + 0.5) / strips) for k in range(strips)]
    assert pulls == sorted(pulls, reverse=True)
    assert PAGE.sheets * sum(pulls) / strips == pytest.approx(_slide(), rel=1e-6)


def test_the_ladder_rises_to_where_the_paper_tears() -> None:
    rows = phonebooks_ladder(PAGE)
    assert [row[0] for row in rows] == list(range(10, 201, 2))
    held = [row[1] for row in rows if row[1] is not None]
    assert len(held) == 56 and held == sorted(held) and all(row[1] is None for row in rows[56:])
    assert rows[45] == (100, FIGURES.slide_n, 0.5)
    assert phonebooks_ladder(replace(PAGE, books="thinned")) == rows


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"sheets": 8}, "10 to 400 sheets"),
        ({"sheets": 101}, "an even number"),
        ({"sheets": 402}, "10 to 400 sheets"),
        ({"gap_mm": 9.0}, "10 to 200 mm"),
        ({"thickness_mm": 0.16}, "0.04 to 0.15 mm"),
        ({"friction": math.nan}, "0.2 to 1.5"),
        ({"books": "torn"}, "whole or thinned"),
    ],
)
def test_books_out_of_bounds_are_refused(change: dict[str, object], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("place", [-0.1, 1.1, math.nan])
def test_a_sheet_outside_the_book_is_refused(place: float) -> None:
    with pytest.raises(ValueError, match="0 to 1"):
        phonebooks_sheet_n(PAGE, place)


def test_every_check_case_holds() -> None:
    rows = results("phonebooks")
    assert [row.key for row in rows] == ["number", "whole", "summed", "thinned", "middle", "tears"]
    assert all(row.deviation <= row.tolerance for row in rows)
