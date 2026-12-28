"""Why lava cracks into six corners: the engine against Euler's count, against the sources' measurements and against every figure the page states.

The measured values are those of Goehring and Morris (J. Geophys. Res. 113, B10203, 2008, Table 1 and section 7), Goehring, Morris and Lin
(arXiv:cond-mat/0606221) and Goehring (arXiv:1211.6762), read on 2026-12-28.
"""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.columnar_jointing import (
    MOST_SEED,
    MOST_STRIAE,
    PIECES,
    SIDE,
    Course,
    Pattern,
    Setup,
    corners,
    course,
    front,
    pattern,
    pieces_at,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/basaltcolumns"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
DAY_CM = 86400 * 100
#: Wikipedia, "Giant's Causeway": "approximately 40,000 interlocking basalt columns", "Most of the columns are hexagonal".
CAUSEWAY_COLUMNS = 40_000
#: At the Giant's Causeway: the angles from 105° to 135°, %, and the areas' standard deviation over their mean.
CAUSEWAY_ANGLES, CAUSEWAY_AREAS = 69.7, 0.32
#: Kilauea Iki: the front's speed, m/s, and the radii of columns in the area, m.
KILAUEA_M_S, KILAUEA_RADII_M = 6.7e-8, (1.0, 2.0)
#: Corn starch: the cracks' speed, m/s, and the columns' area, m².
STARCH_M_S, STARCH_M2 = 0.18e-6, 2.9e-6
#: Hawaii, Boiling Pots: columns some 20 cm wide went from T to Y over 1 m.
HAWAII_M = (0.2, 1.0)
#: The circle with the mean piece's area, one, is so wide.
WIDTH = 2 / math.sqrt(math.pi)


@pytest.fixture(scope="module")
def way() -> Course:
    return course(Setup().seed)


def _at(way: Course, striae: int) -> Pattern:
    return pattern(pieces_at(way, striae))


@pytest.mark.parametrize("seed", [89, 0, 1, 2, 3, 12, 1000, MOST_SEED])
def test_on_any_ground_a_piece_starts_with_four_corners_and_has_six_neighbours(seed: int):
    way = course(seed)
    start, end = _at(way, 0), _at(way, MOST_STRIAE)
    assert len(way.pieces) == PIECES == 48
    # Three cracks at every junction: each is in three pieces, and there are two junctions for every piece.
    assert set(Counter(v for ring in way.pieces for v in ring).values()) == {3}
    assert len(way.steps[0]) == 2 * PIECES
    assert start.corners == (4,) * PIECES
    assert start.mean_neighbours == end.mean_neighbours == 6
    assert start.y_share == 0
    assert 5.85 < end.mean_corners <= 6
    assert end.y_share > 0.68
    for striae in (0, 40, MOST_STRIAE):
        pieces = pieces_at(way, striae)
        assert sum(piece.area for piece in pieces) == pytest.approx(SIDE**2, rel=1e-12)
        assert all(piece.area > 0.1 for piece in pieces)
        assert all(sum(p.angles) == pytest.approx(180 * (len(p.angles) - 2), rel=1e-12) for p in pieces)


def test_the_first_cracks_meet_at_right_angles_and_the_corners_follow_the_share_of_tees(way: Course):
    assert {round(angle, 9) for piece in pieces_at(way, 0) for angle in piece.angles} == {90, 180}
    # The page's formula, 2(3 - t), with the share of the junctions that are straight for one of their pieces.
    for striae in (0, 15, 40, MOST_STRIAE):
        pieces = pieces_at(way, striae)
        tees = sum(1 for piece in pieces for angle in piece.angles if angle >= 150) / (2 * PIECES)
        assert _at(way, striae).mean_corners == pytest.approx(2 * (3 - tees), rel=1e-12)


def test_the_areas_scatter_as_at_the_causeway_and_more_without_the_brake(monkeypatch: pytest.MonkeyPatch):
    from staunlabor.domain.experiments import columnar_jointing as engine

    def spread(way: Course) -> float:
        areas = [piece.area for piece in pieces_at(way, MOST_STRIAE)]
        return math.sqrt(sum((a - 1) ** 2 for a in areas) / PIECES)

    braked = spread(course(89))
    # The areas scatter at the top as the page says, about as at the Causeway.
    assert (round(100 * braked), round(100 * CAUSEWAY_AREAS)) == (31, 32)
    monkeypatch.setattr(engine, "EVEN", 0.0)
    assert spread(course(89)) > 1.3 * braked


def test_over_many_grounds_the_top_is_mostly_tidier_than_the_causeway_and_its_areas_scatter_as_much():
    grounds = [pieces_at(course(seed), MOST_STRIAE) for seed in range(40)]
    order = [100 * pattern(pieces).y_share for pieces in grounds]
    spread = [100 * math.sqrt(sum((p.area - 1) ** 2 for p in pieces) / PIECES) for pieces in grounds]
    # "Around 80 %, a little more or less from ground to ground", and the areas "around 31 % on average over many grounds".
    assert sum(order) / len(order) == pytest.approx(80, abs=1.5)
    assert sum(abs(share - 80) < 10 for share in order) > 0.9 * len(order)
    assert sum(share > CAUSEWAY_ANGLES for share in order) > 0.9 * len(order)
    assert sum(spread) / len(spread) == pytest.approx(31, abs=1)


def test_at_the_top_every_piece_has_as_many_corners_as_neighbours(way: Course):
    start, end = _at(way, 0), _at(way, MOST_STRIAE)
    assert end.corners == end.neighbours == start.neighbours
    assert end.corners.count(6) == 26
    assert end.six_share == 26 / 48
    # Most often six.
    assert Counter(end.corners).most_common(1)[0][0] == 6
    assert set(end.corners) == {4, 5, 6, 7, 8}
    assert round(100 * end.y_share) == 80 > round(CAUSEWAY_ANGLES) == 70
    assert corners(pieces_at(way, MOST_STRIAE)[10]) == 6


def test_the_pattern_is_in_order_after_five_to_ten_widths(way: Course):
    share = [_at(way, striae).y_share for striae in (0, 65, MOST_STRIAE)]
    assert share[1] > 0.9 * share[2]
    widths = front(Setup(striae=MOST_STRIAE)).height_m / Setup().width_m
    assert widths == pytest.approx(10, abs=0.01)
    assert HAWAII_M[1] / HAWAII_M[0] == 5
    # The mean corners never fall back on the way.
    means = [_at(way, striae).mean_corners for striae in range(0, MOST_STRIAE + 1, 5)]
    assert means == sorted(means)


def test_how_far_a_junction_moves(way: Course):
    moved = [math.dist(a, b) / WIDTH for a, b in zip(way.steps[0], way.steps[MOST_STRIAE], strict=True)]
    assert round(sum(moved) / len(moved), 2) == 0.16
    assert round(max(moved), 2) == 0.26


def test_a_tee_drifts_towards_the_crack_that_ends_there(way: Course):
    tried = 0
    for ring, piece in zip(way.pieces, pieces_at(way, 0), strict=True):
        for k, angle in enumerate(piece.angles):
            if round(angle) == 180:
                before, here = piece.outline[k - 1], piece.outline[k]
                along = (here[0] - before[0], here[1] - before[1])
                moved = [b - a for a, b in zip(way.steps[0][ring[k]], way.steps[1][ring[k]], strict=True)]
                # Counterclockwise the piece is on the left: the crack that ends here comes from the right.
                assert along[0] * moved[1] - along[1] * moved[0] < 0
                tried += 1
    assert tried == 2 * PIECES


def test_how_fast_and_how_high():
    lava = front(Setup(striae=MOST_STRIAE))
    assert round(lava.speed_m_s * DAY_CM, 1) == 6.7
    assert (round(lava.height_m, 1), round(lava.days)) == (5.0, 74)
    # Narrow columns, fast cracks.
    assert front(Setup(width_m=0.25)).speed_m_s == pytest.approx(2 * lava.speed_m_s)
    assert round(KILAUEA_M_S * DAY_CM, 1) == 0.6
    reckoned = [0.3 * 6.5e-7 / radius * DAY_CM for radius in KILAUEA_RADII_M]
    assert [round(cm, 1) for cm in reckoned] == [1.7, 0.8]
    assert front(Setup(width_m=2.0)).speed_m_s * DAY_CM == pytest.approx(reckoned[0])
    width = 2 * math.sqrt(STARCH_M2 / math.pi)
    assert (round(1000 * width, 1), round(1000 * width)) == (1.9, 2)
    assert round(STARCH_M_S * DAY_CM, 1) == 1.6
    assert round(front(Setup("starch", width)).speed_m_s * DAY_CM, 1) == 1.8


def test_the_drawing_of_the_column_is_a_fifth_of_its_height():
    # ``basaltcolumns-views.tsx``: an advance is 1.5 high, a unit of ground 76 wide; its true height is 0.14 of the mean piece's side.
    true = 0.14 * math.sqrt(2 / (3 * math.sqrt(3))) * 76
    assert 1.5 / true == pytest.approx(0.2, abs=0.03)


@pytest.mark.parametrize("code", CODES)
def test_the_words_state_these_figures(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["basaltcolumns"]

    def figures(text: str) -> set[str]:
        plain = re.sub(r"(\d)\u00a0(\d{3})", r"\1\2", text)
        plain = re.sub(r"(\d),(\d{3})", r"\1\2", plain)
        return set(re.findall(r"\d+(?:\.\d+)?", re.sub(r"(\d),(\d)", r"\1.\2", plain)))

    assert str(CAUSEWAY_COLUMNS) in figures(words["at"]["task"])
    assert {"0.16", "0.26", "26", "48"} <= figures(words["sweet"]["count"])
    assert {"70", "80", "105", "135", "20", "1"} <= figures(words["sweet"]["real"])
    assert {"0.3", "0.1", "50", "6.7"} <= figures(words["model"]["speed"])
    assert {"0.6", "1.7", "0.8"} <= figures(words["model"]["kilauea"])
    assert {"2", "1.6", "0.2", "1.8"} <= figures(words["model"]["starch"])
    assert {"0.14", "130", "50", "5.0", "74"} <= figures(words["computed"]["height"])
    assert {"24", "130"} <= figures(words["computed"]["start"])
    assert {"31", "32"} <= figures(words["computed"]["ours"])


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"material": "mud"}, "lava, starch"),
        ({"width_m": 0.05}, "0.1 to 2"),
        ({"material": "starch"}, "0.001 to 0.01"),
        ({"width_m": math.nan}, "wide"),
        ({"striae": 131}, "0 to 130"),
        ({"striae": 1.5}, "0 to 130"),
        ({"seed": -1}, "4294967295"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_check_cases_hold():
    held = {r.key: r for r in results("basaltcolumns")}
    assert list(held) == ["tees", "neighbours", "causeway", "speed", "height", "starch"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: round(r.expected, 1) for key, r in held.items()}
    assert shown == {"tees": 4, "neighbours": 6, "causeway": 69.7, "speed": 6.7, "height": 10.0, "starch": 1.6}
    # The steps' numbers.
    side = math.sqrt(math.pi / (6 * math.sqrt(3)))
    assert (round(side, 2), round(14 * side, 1)) == (0.55, 7.7)
    assert pytest.approx(7.8e-7) == 0.3 * 6.5e-7 / 0.25
