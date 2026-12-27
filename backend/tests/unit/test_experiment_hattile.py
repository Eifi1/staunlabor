"""The hat that never repeats (``hattile``): the floor is laid without overlap or hole, and every figure the page states."""

from __future__ import annotations

import math
from collections import Counter
from functools import cache
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.einstein_hat import (
    KITES,
    MOST_COLUMNS,
    MOST_ROWS,
    MOST_STEPS,
    OUTLINE,
    Floor,
    Place,
    Point,
    count,
    fit,
    moved,
    patch,
    shift,
)

PHI = (1 + math.sqrt(5)) / 2
#: The page's good places (``GOOD`` in ``hattile-views.tsx``): each beats every shorter move.
GOOD = ((1, 0), (-3, 0), (-4, 1), (-2, 6), (-11, 2), (-5, 15), (-29, 6), (-13, 40))
#: Where the page's chart and words are taken: the largest floor.
LARGEST = MOST_STEPS


def _xy(p: Point) -> tuple[float, float]:
    return p[0] + p[1] / 2, p[1] * math.sqrt(3) / 2


def _unit_edges(place: Place) -> list[tuple[Point, Point]]:
    """The hat's rim in pieces no corner of another hat can cut: its long sides √3 whole, its side of 2 in halves."""
    out = []
    for i, a in enumerate(OUTLINE):
        b = OUTLINE[(i + 1) % len(OUTLINE)]
        mid = ((a[0] + b[0]) // 2, (a[1] + b[1]) // 2)
        two = (a[0] + b[0]) % 2 == 0 and (a[1] + b[1]) % 2 == 0
        for p, q in ((a, mid), (mid, b)) if two else ((a, b),):
            out.append((moved(place, p), moved(place, q)))
    return out


def test_a_hat_has_thirteen_corners_and_sides_of_one_two_and_root_three() -> None:
    lengths = Counter()
    for a, b in zip(OUTLINE, OUTLINE[1:] + OUTLINE[:1], strict=True):
        (ax, ay), (bx, by) = _xy(a), _xy(b)
        lengths[round((bx - ax) ** 2 + (by - ay) ** 2)] += 1
    assert lengths == {1: 6, 3: 6, 4: 1}
    assert len(OUTLINE) == 13
    assert len(set(KITES)) == 8


@pytest.mark.parametrize("steps", range(MOST_STEPS + 1))
def test_the_floor_has_no_overlap_and_no_hole(steps: int) -> None:
    hats = patch(steps)
    assert len({moved(place, p) for place in hats for p in KITES}) == 8 * len(hats)
    # A rim piece shared by two hats is inside; those left are one closed line round the floor, so there is no hole.
    pieces = Counter(frozenset(piece) for place in hats for piece in _unit_edges(place))
    assert set(pieces.values()) <= {1, 2}
    ends: dict[Point, list[Point]] = {}
    for piece, times in pieces.items():
        if times == 1:
            a, b = piece
            ends.setdefault(a, []).append(b)
            ends.setdefault(b, []).append(a)
    assert all(len(others) == 2 for others in ends.values())
    start = next(iter(ends))
    before, here, seen = start, ends[start][0], 1
    while here != start:
        before, here = here, next(p for p in ends[here] if p != before)
        seen += 1
    assert seen == len(ends)


def test_every_step_lays_new_hats_round_the_old_ones() -> None:
    for steps in range(MOST_STEPS):
        assert patch(steps + 1)[: len(patch(steps))] == patch(steps)


def test_the_counts_the_page_states() -> None:
    counts = [count(n) for n in range(MOST_STEPS + 1)]
    assert [c.hats for c in counts] == [4, 25, 169, 1156, 7921] == [f**2 for f in (2, 5, 13, 34, 89)]
    assert [c.mirrored for c in counts] == [1, 3, 22, 147, 1009]
    assert [c.plain for c in counts] == [3, 22, 147, 1009, 6912]
    assert round(counts[2].ratio, 2) == 6.68
    assert round(counts[4].ratio, 2) == 6.85
    assert round(PHI**4, 3) == 6.854 == round((7 + 3 * math.sqrt(5)) / 2, 3)
    assert math.isclose((PHI**4) ** 2, 7 * PHI**4 - 1)
    # One in about eight: 12.7 per cent.
    assert round(100 * counts[4].mirrored / counts[4].hats, 1) == 12.7


def test_the_pairs_and_single_hats_grow_by_the_golden_ratios_fourth_power() -> None:
    p, s = 1.0, PHI**4 - 1
    assert math.isclose(p + s, PHI**4 * p)
    assert math.isclose(5 * p + 6 * s, PHI**4 * s)


def _differences(hats: tuple[Place, ...], reach: float) -> Counter[Point]:
    """How many hats fall on hats at every move up to ``reach``, one half of the plane: the other is its mirror."""
    alike: dict[tuple[int, int], list[tuple[Point, tuple[float, float]]]] = {}
    for turns, hand, x, y in hats:
        alike.setdefault((turns, hand), []).append(((x, y), _xy((x, y))))
    found: Counter[Point] = Counter()
    for places in alike.values():
        places.sort(key=lambda place: place[1])
        for i, ((x, y), (px, py)) in enumerate(places):
            for (u, v), (qx, qy) in places[i + 1 :]:
                if qx - px > reach:
                    break
                if math.hypot(qx - px, qy - py) < reach:
                    found[(u - x, v - y)] += 1
    return found


def test_the_good_places_beat_every_shorter_move() -> None:
    hats = patch(LARGEST)
    kites = {moved(place, p) for place in hats for p in KITES}
    fits = [fit(Floor(LARGEST, c, r)) for c, r in GOOD]
    shares = [found.share or 0.0 for found in fits]
    matched = _differences(hats, fits[-1].length + 1e-6)

    @cache
    def share(move: Point) -> float:
        """Every hat of the copy wholly on the floor, for a move the page does not reach as well."""
        dx, dy = move
        own = (all((x + dx, y + dy) in kites for x, y in (moved(place, p) for p in KITES)) for place in hats)
        return matched[move] / sum(own)

    for found, reached in zip(fits, shares, strict=True):
        assert 2 * found.inside >= len(hats)
        for move, times in matched.items():
            # Nowhere up to the last good place do fewer than 3500 of the copy's hats lie on the floor (below).
            if math.hypot(*_xy(move)) < found.length - 1e-6 and times >= 3500 * reached:
                assert share(move) < reached
    # The least that lies on the floor: at the last good place's distance, all the way round.
    rim = [move for move in matched if math.hypot(*_xy(move)) > fits[-1].length - 0.5]
    assert len(rim) > 20
    assert min(matched[move] / share(move) for move in rim) > 3500
    assert [round(found.length, 1) for found in fits] == [3.5, 9.2, 12.5, 21.6, 34.1, 55.7, 89.9, 145.6]
    assert [round(100 * reached) for reached in shares] == [8, 28, 38, 56, 65, 77, 82, 92]
    assert max(shares) < 1
    assert (fits[-1].matched, fits[-1].inside) == (3708, 4010)
    # From the fourth on each next one lies about 1.6 times as far.
    assert all(1.57 < b.length / a.length < 1.64 for a, b in pairwise(fits[3:]))


def test_pieces_come_back_though_the_whole_does_not() -> None:
    """The first 25 hats lie 32 times in the same direction on the largest floor, the first 169 seven times."""
    hats = set(patch(LARGEST))
    for steps, times in ((1, 32), (2, 7)):
        piece = patch(steps)
        homes = [place for place in hats if place[:2] == (0, 0)]
        assert sum(all((t, m, x + h[2], y + h[3]) in hats for t, m, x, y in piece) for h in homes) == times


def test_a_shift_fits_whole_only_where_little_lies_on_the_floor() -> None:
    still = fit(Floor(3))
    assert (still.length, still.share, still.inside) == (0.0, 1.0, 1156)
    assert fit(Floor(3, 26, -29)).share == 1.0
    assert fit(Floor(3, 26, -29)).inside == 57
    away = fit(Floor(0, 40, 40))
    assert (away.inside, away.matched, away.share) == (0, 0, None)
    # On the page's start, 169 hats, the best of the first places.
    assert (fit(Floor(2, -4, 1)).matched, fit(Floor(2, -4, 1)).inside) == (45, 111)


def test_a_move_takes_the_kite_grid_to_itself() -> None:
    for columns, rows in ((1, 0), (-3, 2), (4, -1), (-1, -1)):
        x, y = _xy(shift(columns, rows))
        assert math.isclose(x, 3 * columns, abs_tol=1e-12)
        assert round(2 * math.sqrt(3), 2) == 3.46  # a row
        assert math.isclose(y, math.sqrt(3) * (2 * rows + columns % 2), abs_tol=1e-12)


def test_what_is_out_of_bounds_is_refused() -> None:
    for steps in (-1, MOST_STEPS + 1, True, 1.0):
        with pytest.raises(ValueError, match="the steps are"):
            patch(steps)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="the columns are"):
        fit(Floor(1, MOST_COLUMNS + 1, 0))
    with pytest.raises(ValueError, match="the rows are"):
        fit(Floor(1, 0, -MOST_ROWS - 1))


def test_every_check_holds() -> None:
    found = {r.key: r for r in results("hattile")}
    assert set(found) == {"area", "laid", "growth", "mirrored", "shell", "ways"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert round(found["area"].measured, 3) == 13.856
    assert round(found["growth"].measured, 4) == 6.8521
    assert round(found["mirrored"].measured, 4) == 6.8503
    assert round(found["mirrored"].expected, 4) == 6.8541
