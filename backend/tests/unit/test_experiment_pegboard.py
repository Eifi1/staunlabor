"""Counting an area: the engine against other ways to the same area, and every figure the page's sentences state.

The rule is held to the shoelace formula on hundreds of bands pulled about at random, with a hole and without; the triangles to their area and
their number; the pieces of a turn to angles worked out by hand.
"""

from __future__ import annotations

import json
import math
import random
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.pick_theorem import (
    LAST_NAIL,
    LOOKS,
    MOST_CORNERS,
    SHAPES,
    Band,
    Setup,
    fault,
    figures,
    halves,
    nails_inside,
    pieces,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/pegboard"

pytestmark = pytest.mark.unit


def _area(*corners: tuple[int, int]) -> float:
    ring = [*corners, corners[0]]
    return sum(ring[k][0] * ring[k + 1][1] - ring[k + 1][0] * ring[k][1] for k in range(len(corners))) / 2


def _pulled(start: str, seed: int, steps: int) -> list[tuple[Band, ...]]:
    """The bands after every pull that the rule allows: a corner to another nail, or a new corner out of a side."""
    rng = random.Random(seed)
    bands = SHAPES[start]
    out = [bands]
    for _ in range(steps):
        k = rng.randrange(len(bands))
        band = list(bands[k])
        nail = (rng.randint(0, LAST_NAIL), rng.randint(0, LAST_NAIL))
        if rng.random() < 0.3:
            band.insert(rng.randrange(len(band)), nail)
        else:
            band[rng.randrange(len(band))] = nail
        pulled = tuple(tuple(band) if m == k else other for m, other in enumerate(bands))
        if fault(pulled) is None:
            bands = pulled
            out.append(bands)
    return out


@pytest.mark.parametrize("start", ["fish", "frame"])
def test_the_count_is_the_area_whatever_the_band_does(start: str):
    pulled = _pulled(start, 1899, 1200)
    assert len(pulled) > 80
    for bands in pulled:
        shown = figures(bands)
        whole = abs(_area(*bands[0])) - (abs(_area(*bands[1])) if len(bands) > 1 else 0)
        assert shown.counted == shown.measured == whole
        assert shown.turns == pytest.approx(whole)
        assert shown.holes == len(bands) - 1


@pytest.mark.parametrize("start", ["fish", "frame"])
def test_the_smallest_triangles_are_all_half_a_square_and_leave_nothing_out(start: str):
    for bands in _pulled(start, 1957, 300)[::6]:
        cut = halves(bands)
        assert {abs(_area(*corners)) for corners in cut} == {0.5}
        assert len(cut) == len(set(cut)) == 2 * figures(bands).measured


def test_a_hole_as_small_as_a_triangle_is_no_triangle():
    bands = (((0, 0), (5, 0), (5, 5), (0, 5)), ((2, 2), (3, 2), (2, 3)))
    assert figures(bands).measured == 24.5
    assert len(halves(bands)) == 49
    assert ((2, 2), (2, 3), (3, 2)) not in halves(bands)


def test_a_piece_is_the_angle_under_which_the_nail_sees_the_area():
    # The star: between two of its points the corner is wider than half a turn.
    ring = {(p.x, p.y): p for p in pieces(SHAPES["star"])}
    assert ring[4, 8].turn == pytest.approx(math.atan(1 / 3) / math.pi)
    assert ring[3, 5].turn == pytest.approx(0.75 - math.atan(1 / 3) / math.pi)
    assert sum(p.turn for p in ring.values()) == pytest.approx(3)
    # A corner of the frame a quarter, of its hole three quarters, on a side a half.
    frame = {(p.x, p.y): p for p in pieces(SHAPES["frame"])}
    assert frame[1, 1].turn == pytest.approx(0.25) and frame[1, 1].start_rad == 0
    assert frame[4, 2].turn == pytest.approx(0.75)
    assert frame[2, 1].turn == frame[5, 3].turn == 0.5


def test_which_way_round_a_band_is_given_does_not_matter():
    for bands in SHAPES.values():
        there, back = figures(bands), figures(tuple(band[::-1] for band in bands))
        assert (there.inside, there.on_band, there.measured) == (back.inside, back.on_band, back.measured)
        assert there.turns == pytest.approx(back.turns)


def test_the_fish_as_the_page_counts_it():
    shown = figures(SHAPES["fish"])
    assert (shown.inside, shown.on_band, shown.counted) == (23, 14, 29)
    assert len(halves(SHAPES["fish"])) == 58
    # The pieces of discs on the band, as the drawing under the trick has them.
    assert sum(p.turn for p in pieces(SHAPES["fish"])) == pytest.approx(6)


def test_the_splinter_is_long_and_still_half_a_square():
    (band,) = SHAPES["splinter"]
    assert round(math.dist(band[0], band[2]), 1) == 10.6
    assert figures((band,)).counted == 0.5
    assert nails_inside((band,)) == [] and len(pieces((band,))) == 3


def test_the_frame_and_its_hole():
    outer, hole = SHAPES["frame"]
    shown = figures((outer, hole))
    assert (shown.inside, shown.on_band, shown.counted) == (12, 32, 28)
    assert figures((outer,)).measured == 36 and figures((hole,)).measured == 8
    assert len(pieces((outer,))) == 24 and len(pieces((hole,))) == 8
    # Seen from outside, the hole's nails make one turn more than half a one each; on its own its band makes one less.
    outside = sum(p.turn for p in pieces((outer, hole))[24:])
    assert outside == pytest.approx(8 / 2 + 1)
    assert sum(p.turn for p in pieces((hole,))) == pytest.approx(8 / 2 - 1)


def test_the_round_band_is_the_tightest_round_the_circles_nails_and_smaller():
    in_circle = {(x, y) for x in range(9) for y in range(9) if (x - 4) ** 2 + (y - 4) ** 2 <= 16}
    band = SHAPES["round"]
    shown = figures(band)
    assert len(in_circle) == 49
    assert set(nails_inside(band)) | {(p.x, p.y) for p in pieces(band)} == in_circle
    assert (shown.inside, shown.on_band, shown.counted) == (37, 12, 42)
    assert round(math.pi * 16, 1) == 50.3


def test_the_board_has_81_nails():
    assert (LAST_NAIL + 1) ** 2 == 81


@pytest.mark.parametrize(
    ("bands", "words"),
    [
        ((), "one band"),
        ((SHAPES["fish"][0],) * 3, "one band"),
        ((((0, 0), (1, 1)),), "3 to 20"),
        ((((0, 0),) * (MOST_CORNERS + 1),), "3 to 20"),
        ((((0, 0), (9, 0), (0, 1)),), "on a nail"),
        ((((0, 0), (1.5, 0), (0, 1)),), "on a nail"),
        # A bow, a corner on another side, two corners on one nail, a band folded flat, one folded back on itself.
        ((((0, 0), (4, 4), (4, 0), (0, 4)),), "touches"),
        ((((0, 0), (4, 0), (4, 4), (2, 0), (0, 4)),), "touches"),
        ((((0, 0), (4, 0), (4, 0), (0, 4)),), "touches"),
        ((((0, 0), (2, 2), (4, 4)),), "touches"),
        ((((0, 0), (6, 0), (3, 0), (3, 3)),), "touches"),
        ((SHAPES["frame"][0], ((1, 2), (3, 2), (3, 4))), "touches"),
        ((SHAPES["frame"][1], SHAPES["frame"][0]), "inside the outer"),
        ((((0, 0), (2, 0), (0, 2)), ((5, 5), (6, 5), (5, 6))), "inside the outer"),
    ],
)
def test_bands_that_the_rule_does_not_hold_for_are_refused(bands: tuple[Band, ...], words: str):
    assert words in (fault(bands) or "")
    for use in (figures, pieces, nails_inside):
        with pytest.raises(ValueError, match=words):
            use(bands)


def test_a_corner_that_lies_straight_on_the_line_is_allowed():
    straight = (((0, 0), (2, 0), (4, 0), (0, 4)),)
    assert fault(straight) is None
    assert figures(straight).measured == 8 == figures((((0, 0), (4, 0), (0, 4)),)).measured


def test_every_shape_and_look_is_on_the_page_and_nothing_else():
    for shape, bands in SHAPES.items():
        for look in LOOKS:
            Setup(shape, look)
        assert fault(bands) is None
    with pytest.raises(ValueError, match="fish, star, splinter, frame, round"):
        Setup("cat")
    with pytest.raises(ValueError, match="nails, halves, turns"):
        Setup("fish", "squares")


def test_the_check_cases_hold():
    held = {r.key: r for r in results("pegboard")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: r.expected for key, r in held.items()}
    assert shown == {"fish": 29, "splinter": 0.5, "star": 32, "frame": 28, "round": 42, "hole": 28}


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_hint_names_the_most_corners_a_band_takes(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))
    assert str(MOST_CORNERS) in words["experiments"]["pegboard"]["play"]["hint"]
