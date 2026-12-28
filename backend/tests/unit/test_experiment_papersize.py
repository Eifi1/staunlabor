"""The sheet that keeps its shape: the engine against the standard's table and the numbers its page states.

Every figure in the page's sentences is asserted here: A0 to A10 in millimetres, √2 as the only ratio that comes back at the next cut, the
American sheets' two ratios, the paper left empty by two pages on one, a 20 by 30 cm sheet, A4's weight; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import papersize_figures as figures
from staunlabor.domain.experiments.a4_ratio import LETTER_START_MM, MOST_CUTS, RATIO, SHEETS, Setup

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/papersize"

#: ISO 216's A series, mm (Wikipedia, "ISO 216"; Kuhn's table).
TABLE = [
    (841, 1189),
    (594, 841),
    (420, 594),
    (297, 420),
    (210, 297),
    (148, 210),
    (105, 148),
    (74, 105),
    (52, 74),
    (37, 52),
    (26, 37),
]
#: What the standard allows more or less for sides in this band, mm (Kuhn: "±2 mm for dimensions above 150 mm up to 600 mm").
TOLERANCE_MM, BAND_MM = 2, (150, 600)
OWN = [1.0, 1.2, 1.41, 1.42, 1.5, 1.77, 2.0]


def test_the_a_sheets_are_the_standards():
    for cuts, (short, long) in enumerate(TABLE):
        shown = figures(Setup("a", cuts=cuts))
        assert (shown.short_mm, shown.long_mm) == (short, long)
        assert shown.ratio == pytest.approx(math.sqrt(2)) == shown.start_ratio
        assert shown.area_cm2 == pytest.approx(10_000 / 2**cuts)
        assert shown.blank == pytest.approx(0, abs=1e-12)
        assert shown.factor == pytest.approx(math.sqrt(0.5))
    assert len(TABLE) - 1 == MOST_CUTS


def test_rounding_down_keeps_two_halves_from_being_larger_than_the_sheet():
    # A5 is 148, not 149, though half of A4's exact 297.3 mm is 148.65.
    a4_long, a4_short, a5_short = (1000 * 2 ** (quarter / 4 - n / 2) for quarter, n in ((1, 4), (-1, 4), (-1, 5)))
    assert (round(a4_long, 1), round(a4_short, 1), round(a5_short, 2)) == (297.3, 210.2, 148.65)
    for (short, long), (half_short, half_long) in itertools.pairwise(TABLE):
        assert half_long == short and long - 1 <= 2 * half_short <= long
    # Whole millimetres shift the smallest sheets' shape.
    assert [round(long / short, 3) for short, long in (TABLE[4], TABLE[10])] == [1.414, 1.423]


def test_only_the_root_of_two_comes_back_at_the_next_cut():
    for ratio in OWN:
        shapes = [figures(Setup("own", ratio, cuts)).ratio for cuts in range(MOST_CUTS + 1)]
        assert shapes[::2] == pytest.approx([ratio] * 6)
        assert shapes[1::2] == pytest.approx([2 / ratio] * 5)
        assert abs(shapes[1] - shapes[0]) > 0.005
    assert math.sqrt(2) == pytest.approx(2 / math.sqrt(2)) == pytest.approx(1.414, abs=0.0005)


def test_the_american_sheets_have_two_shapes():
    assert [side / 25.4 for side in LETTER_START_MM] == pytest.approx([34, 44])
    letter, tabloid = figures(Setup("letter", cuts=4)), figures(Setup("letter", cuts=3))
    assert (letter.short_mm, letter.long_mm) == (216, 279)
    assert (tabloid.short_mm, tabloid.long_mm) == (279, 432)
    assert letter.ratio == pytest.approx(1.294, abs=0.0005) and tabloid.ratio == pytest.approx(1.545, abs=0.0005)
    assert letter.blank == pytest.approx(tabloid.blank) == pytest.approx(0.163, abs=0.0005)


def test_a_sheet_of_20_by_30_would_leave_a_ninth_empty():
    whole, half = figures(Setup("own", 1.5)), figures(Setup("own", 1.5, 1))
    assert whole.ratio == pytest.approx(30 / 20) and half.ratio == pytest.approx(20 / 15)
    assert half.ratio == pytest.approx(1.333, abs=0.0005)
    assert whole.blank == pytest.approx(1 / 9) == pytest.approx(half.blank) == pytest.approx(0.111, abs=0.0005)
    # The most a sheet here can waste: a square, or two squares in a row.
    assert figures(Setup("own", 1.0)).blank == pytest.approx(0.5) == pytest.approx(figures(Setup("own", 2.0)).blank)


def test_the_empty_share_is_what_two_reduced_pages_leave():
    for ratio in OWN:
        shown = figures(Setup("own", ratio))
        short, long = 1.0, ratio
        # The largest pair that fits on the sheet laid on its side, searched.
        best = max(f / 1000 for f in range(1, 1001) if 2 * short * f / 1000 <= long and long * f / 1000 <= short)
        assert best == pytest.approx(shown.factor, abs=0.001)
        assert shown.blank == pytest.approx(1 - 2 * shown.factor**2)
        assert (shown.blank < 0.001) == (abs(ratio - math.sqrt(2)) < 0.0005)


def test_a4_weighs_five_grams_and_the_copier_says_71_and_141():
    # 80 g/m², Kuhn, "Application examples".
    assert 80 * figures(Setup("a", cuts=4)).area_cm2 / 10_000 == pytest.approx(5)
    assert figures(Setup("a", cuts=4)).area_cm2 == pytest.approx(625)
    assert round(100 * math.sqrt(0.5)) == 71 and round(100 * math.sqrt(2)) == 141


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_standard_allows_two_millimetres_for_both_sides_of_a4(code: str):
    assert all(BAND_MM[0] < side <= BAND_MM[1] for side in TABLE[4])
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    left_out = json.loads(text)["experiments"]["papersize"]["computed"]["left_out"]
    assert f"{TOLERANCE_MM} {'毫米' if code == 'zh' else 'mm'}" in left_out


def test_a_sheet_more_than_twice_as_long_as_wide_never_gets_its_shape_back():
    # The page's sliders stop at 2; its words name the condition.
    short, long, shapes = 1.0, 3.0, []
    for _ in range(4):
        short, long = sorted((long / 2, short))
        shapes.append(long / short)
    assert shapes == pytest.approx([1.5, 4 / 3, 1.5, 4 / 3])


def test_a_golden_rectangle_keeps_its_shape_without_its_square():
    golden = (1 + math.sqrt(5)) / 2
    assert 1 / (golden - 1) == pytest.approx(golden)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"sheet": "b"}, "a, letter, own"),
        ({"ratio": 0.99}, "ratio must be 1 to 2"),
        ({"ratio": math.nan}, "ratio must be 1 to 2"),
        ({"cuts": 11}, "halved 0 to 10 times"),
        ({"cuts": -1}, "halved 0 to 10 times"),
        ({"cuts": 1.5}, "halved 0 to 10 times"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_check_cases_hold():
    held = {r.key: r for r in results("papersize")}
    assert list(held) == ["a4", "a5", "area", "tabloid", "copier", "blank"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: round(r.expected, 3) for key, r in held.items()}
    assert shown == {"a4": 297, "a5": 148, "area": 625, "tabloid": 1.545, "copier": 70.711, "blank": 16.263}
    # The derived case's step: 11/17 = 0.647, twice its square 0.837.
    assert (round(11 / 17, 3), round(2 * (11 / 17) ** 2, 3)) == (0.647, 0.837)
    assert RATIO == (1, 2) and SHEETS == ("a", "letter", "own")
