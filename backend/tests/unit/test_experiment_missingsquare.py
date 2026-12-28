"""Four pieces and a hole: the engine against the sources and the numbers its page states.

Every figure in the page's sentences is asserted here: the areas 32, 32.5 and 33, the slopes, the kinks' distance from the straight line, the
strip's area and width, the six figures; that the same pieces fill both layouts without overlapping; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
import re
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.curry_triangle import LAID, SIZES, WIDTH_CM, PuzzleFigures, Setup, figures

pytestmark = pytest.mark.unit

GOLDEN = (1 + math.sqrt(5)) / 2
FIBONACCI = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55]
#: Wikipedia, "Missing square puzzle": Paul Curry's, according to Martin Gardner; "Chessboard paradox": published by Oskar Schlömilch.
CURRY, SCHLOEMILCH = 1953, 1868
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/missingsquare"


def _gap(size: int = 6, width_cm: float = 26.0) -> PuzzleFigures:
    return figures(Setup(size, width_cm, "gap"))


def test_the_classic_figure_is_curry_s():
    full, gap = figures(Setup()), _gap()
    assert (full.wide, full.tall) == (13, 5)
    assert (full.flat_w, full.flat_h, full.steep_w, full.steep_h) == (8, 3, 5, 2)
    assert (len(full.squares), full.places) == (15, 16)
    assert full.pieces == gap.pieces == 12 + 5 + 15 == 32
    assert (full.outline, full.triangle, gap.outline) == (32, 32.5, 33)
    assert (full.flat_h / full.flat_w, full.steep_h / full.steep_w) == (0.375, 0.4)
    assert full.bend_deg == pytest.approx(1.245, abs=0.0005)
    # Straight up to the kink the line would be at 40/13 = 3.08 and 25/13 = 1.92 squares.
    assert (round(8 * 5 / 13, 2), round(5 * 5 / 13, 2)) == (3.08, 1.92)
    assert 8 * 5 / 13 - 3 == pytest.approx(full.off_line) == pytest.approx(1 / 13)


@pytest.mark.parametrize("size", SIZES)
def test_the_same_pieces_fill_both_layouts_but_for_one_square(size: int):
    f = figures(Setup(size))
    full = {(q.full_x, q.full_y) for q in f.squares}
    gap = {(q.gap_x, q.gap_y) for q in f.squares}
    assert full == set(itertools.product(range(f.steep_w), range(f.flat_h))) and len(full) == len(f.squares)
    assert set(itertools.product(range(f.flat_w), range(f.steep_h))) - gap == {(f.hole_x, f.hole_y)}
    assert len(gap) == len(f.squares) == f.places - 1
    assert {f.flat_w, f.flat_h, f.steep_w, f.steep_h, f.wide, f.tall} <= set(FIBONACCI)


def test_up_to_13_by_5_the_squares_are_two_pieces_that_slide_whole():
    for size in SIZES:
        slides = {(q.piece, q.gap_x - q.full_x, q.gap_y - q.full_y) for q in figures(Setup(size)).squares}
        if size <= 6:
            assert len(slides) == 2 == len({piece for piece, *_ in slides})
        else:
            assert {piece for piece, *_ in slides} == {0}
    sizes = [sum(q.piece == piece for q in figures(Setup()).squares) for piece in (0, 1)]
    assert sizes == [7, 8]


@pytest.mark.parametrize("size", SIZES)
def test_the_strip_has_one_square_in_every_figure(size: int):
    full, gap = figures(Setup(size)), _gap(size)
    assert full.strip == pytest.approx(1) == pytest.approx(gap.outline - full.outline)
    assert full.off_line == pytest.approx(1 / full.wide)
    # Two triangles over the straight line's whole length, half a square each.
    assert full.wide * full.off_line / 2 == pytest.approx(0.5)
    assert full.triangle - full.outline == pytest.approx(0.5) == pytest.approx(gap.outline - full.triangle)
    long = max((full.flat_w, full.flat_h), (full.steep_w, full.steep_h))
    assert full.strip_width == pytest.approx(1 / math.hypot(*long))


def test_the_larger_figure_has_the_thinner_strip():
    shown = [figures(Setup(size)) for size in SIZES]
    assert [(f.wide, f.tall) for f in shown] == [(5, 2), (8, 3), (13, 5), (21, 8), (34, 13), (55, 21)]
    assert [round(f.strip_mm, 1) for f in shown[:3]] == [16.4, 6.0, 2.3]
    assert [round(f.strip_mm, 2) for f in shown[3:]] == [0.89, 0.34, 0.13]
    assert [round(f.bend_deg, 2) for f in shown] == [8.13, 3.37, 1.25, 0.48, 0.18, 0.07]
    largest = shown[-1]
    assert (len(largest.squares), largest.places) == (272, 273)
    assert [round(f.square_mm, 1) for f in (shown[2], largest)] == [20.0, 4.7]


def test_the_slopes_close_in_on_the_golden_ratio():
    slopes = [(f.flat_h / f.flat_w, f.steep_h / f.steep_w) for f in map(figures, map(Setup, SIZES))]
    assert all(flat < GOLDEN**-2 < steep for flat, steep in slopes)
    assert round(GOLDEN**-2, 3) == 0.382
    assert [round(slope, 3) for slope in slopes[-1]] == [0.381, 0.382]
    # With golden lengths instead of whole ones the two rectangles are equal: nothing would be left over.
    rectangles = [GOLDEN**5 * GOLDEN**2, GOLDEN**4 * GOLDEN**3]
    assert rectangles[0] == pytest.approx(rectangles[1])


def test_the_paper_s_width_changes_millimetres_only():
    for width in WIDTH_CM:
        f = _gap(6, width)
        assert f.square_mm == pytest.approx(10 * width / 13)
        assert f.strip_mm == pytest.approx(f.square_mm / math.sqrt(73))
        assert f.strip == pytest.approx(1)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"size": 3}, "one of 4, 5, 6, 7, 8, 9"),
        ({"size": 6.5}, "one of 4, 5, 6, 7, 8, 9"),
        ({"width_cm": 9.0}, "10 to 60 cm wide"),
        ({"width_cm": math.nan}, "10 to 60 cm wide"),
        ({"laid": "other"}, "one of full, gap"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]
    assert LAID == ("full", "gap")


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_history_gives_the_sources_years(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["missingsquare"]
    assert re.findall(r"[0-9]+", words["sweet"]["history"]) == [str(CURRY), str(SCHLOEMILCH)]


def test_the_check_cases_hold():
    held = {r.key: r for r in results("missingsquare")}
    assert list(held) == ["pieces", "hole", "angle", "strip", "width", "larger"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: round(r.expected, 3) for key, r in held.items()}
    assert shown == {"pieces": 32, "hole": 33, "angle": 1.245, "strip": 1, "width": 2.341, "larger": 221.5}
    # The derived cases' steps.
    assert (round(math.sqrt(73), 3), 21 * 8 / 2, 13 * 5 / 2, 21 * 5, 13 * 8) == (8.544, 84, 32.5, 105, 104)
