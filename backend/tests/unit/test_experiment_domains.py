"""Iron's hidden magnets (``magnetic_domains.py``): the model's rules on nails small enough to do by hand, its symmetries,
the check cases, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.domains import CASES
from staunlabor.domain.experiments.magnetic_domains import (
    FAR,
    FULL_T,
    Nail,
    Regions,
    drive,
    heated,
    loop,
    magnetisation,
    own_fields,
    struck,
)

SOFT = Nail()
STEEL = replace(SOFT, grip=1.5)
#: The page's start: the nail cooled once in no field.
FIRST = 1


def new(nail: Nail) -> Regions:
    return heated(nail, own_fields(nail), 0.0, FIRST)


def percent(regions: Regions) -> int:
    return round(100 * magnetisation(regions))


def to(nail: Nail, regions: Regions, *fields: float) -> Regions:
    """The field taken from the first of ``fields`` to each of the others in turn."""
    own = own_fields(nail)
    for start, stop in pairwise(fields):
        regions, _ = drive(nail, own, regions, start, stop)
    return regions


def blows(nail: Nail, regions: Regions, field: float, count: int, first: int = FIRST + 1) -> Regions:
    own = own_fields(nail)
    for seed in range(first, first + count):
        regions = struck(nail, own, regions, field, seed)
    return regions


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_two_domains_by_hand():
    """Own fields 0.5 and −0.2, J = 1: the first gives way at 1 − 0.5, and takes the second (at −1 + 0.2) along;
    back, the second goes at −0.8 and takes the first."""
    pair = Nail(rows=1, cols=2)
    own = (0.5, -0.2)
    up, jumps = drive(pair, own, (-1, -1), -5, 5)
    assert up == (1, 1)
    assert [(j.field, j.size) for j in jumps] == [(pytest.approx(0.5), 2)]
    down, jumps = drive(pair, own, up, 5, -5)
    assert down == (-1, -1)
    assert [(j.field, j.size) for j in jumps] == [(pytest.approx(-0.8), 2)]
    # With a grip of 0.4 both come 0.4 later.
    assert drive(replace(pair, grip=0.4), own, (-1, -1), -5, 5)[1][0].field == pytest.approx(0.9)


def test_a_nail_brought_to_a_field_rests_there():
    own = own_fields(SOFT)
    for regions, field in ((new(SOFT), 0.0), (to(SOFT, new(SOFT), 0, 1.2), 1.2), (blows(SOFT, new(SOFT), 0.3, 1), 0.3)):
        for i, s in enumerate(regions):
            row, col = divmod(i, SOFT.cols)
            around = [(row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)]
            inside = [r * SOFT.cols + c for r, c in around if 0 <= r < SOFT.rows and 0 <= c < SOFT.cols]
            push = field + sum(regions[j] for j in inside) + own[i]
            assert push * s > -1e-12


def test_the_way_there_does_not_depend_on_the_steps():
    own = own_fields(SOFT)
    at_once, jumps = drive(SOFT, own, new(SOFT), 0, 2)
    now, seen = new(SOFT), []
    for k in range(40):
        now, some = drive(SOFT, own, now, k / 20, (k + 1) / 20)
        seen += some
    assert (now, tuple(seen)) == (at_once, jumps)
    assert [j.field for j in jumps] == sorted(j.field for j in jumps)
    assert drive(SOFT, own, now, 2, 2) == (now, ())


def test_the_nail_forgets_the_detour_but_did_change_on_it():
    before = to(SOFT, (-1,) * 1728, -FAR, 1.0)
    back = to(SOFT, before, 1.0, -0.5)
    assert back != before
    assert to(SOFT, back, -0.5, 1.0) == before


def test_a_detour_below_where_the_ride_began_is_not_forgotten():
    for nail in (SOFT, STEEL):
        there = to(nail, new(nail), 0, 1)
        for within in (0.5, 0):
            assert to(nail, there, 1, within, 1) == there
        assert to(nail, there, 1, -1, 1) != there


def test_the_grip_moves_every_jump_and_changes_none():
    full = (-1,) * 1728
    soft = drive(SOFT, own_fields(SOFT), full, -FAR, FAR)[1]
    steel = drive(STEEL, own_fields(STEEL), full, -FAR, FAR)[1]
    assert [j.size for j in soft] == [j.size for j in steel]
    assert all(b.field - a.field == pytest.approx(1.5) for a, b in zip(soft, steel, strict=True))


def test_the_loop_s_curves_run_from_full_to_full():
    lap = loop(SOFT)
    assert lap.up[-1][1] == 1 and lap.down[-1][1] == -1
    assert [m for _, m in lap.up] == sorted(m for _, m in lap.up)
    assert [h for h, _ in lap.down] == sorted((h for h, _ in lap.down), reverse=True)
    assert max(h for h, _ in lap.up) < 6, "the slider's end fills the page's nail"


def test_what_the_texts_say_of_the_soft_nail():
    assert SOFT.rows * SOFT.cols == 1728
    start = new(SOFT)
    assert percent(start) == -4
    assert sum(s > 0 for s in start) == 829
    full = to(SOFT, start, 0, 6)
    assert percent(full) == 100
    left = to(SOFT, full, 6, 0)
    assert percent(left) == 91
    assert round(loop(SOFT).remanence * 100) == 91
    assert 0.5 < magnetisation(blows(SOFT, left, 0, 1)) < 0.6
    assert percent(blows(SOFT, left, 0, 4)) == 0
    lap = loop(SOFT)
    assert (lap.jumps, lap.largest) == (313, 94)
    assert round(lap.coercivity, 2) == 1.03


def test_what_the_texts_say_of_the_steel_nail():
    start = new(STEEL)
    assert percent(start) == -5
    left = to(STEEL, start, 0, 6, 0)
    assert percent(left) == 99
    assert percent(blows(STEEL, left, 0, 4)) == 75
    assert round(loop(STEEL).coercivity, 2) == 2.53
    # A field that all but fills the soft nail leaves the steel one a third full.
    assert percent(to(SOFT, new(SOFT), 0, 2)) == 99
    assert percent(to(STEEL, start, 0, 2)) == 31


def test_blows_in_a_weak_field_magnetise():
    weak = to(SOFT, new(SOFT), 0, 0.3)
    assert percent(weak) == 5
    struck_six = blows(SOFT, weak, 0.3, 6)
    assert percent(struck_six) == 43
    assert percent(to(SOFT, struck_six, 0.3, 0)) >= 35


def test_heat_forgets_everything():
    left = to(SOFT, new(SOFT), 0, 6, 0)
    assert percent(left) == 91
    own = own_fields(SOFT)
    assert percent(heated(SOFT, own, 0, 2)) == -2
    cooled = [magnetisation(heated(SOFT, own, 0, seed)) for seed in range(1, 41)]
    assert abs(sum(cooled) / len(cooled)) < 0.03
    assert max(abs(m) for m in cooled) < 0.15
    assert percent(heated(SOFT, own, 0.3, 2)) == 27


@pytest.mark.parametrize(
    ("spread", "jumps", "largest"),
    [(0.3, 1, 1728), (1.5, 171, 229), (4.0, 827, 19)],
)
def test_clean_iron_snaps_and_dirty_iron_pops(spread: float, jumps: int, largest: int):
    lap = loop(replace(SOFT, spread=spread))
    assert (lap.jumps, lap.largest) == (jumps, largest)


def test_without_neighbours_each_turns_alone_and_nothing_stays():
    lap = loop(replace(SOFT, coupling=0.0))
    assert (lap.jumps, lap.largest) == (1728, 1)
    assert abs(lap.remanence) < 0.03
    assert abs(lap.coercivity) < 0.01


def test_a_domain_is_full_all_the_time():
    assert round(FULL_T, 2) == 2.15


def test_no_dirt_and_no_grip_still_settles():
    """Ties, domains pressed by exactly naught, must not turn to and fro for ever."""
    clean = replace(SOFT, spread=0.0)
    assert abs(magnetisation(heated(clean, own_fields(clean), 0.0, 1))) < 1


def test_what_is_out_of_bounds_is_refused():
    own = own_fields(SOFT)
    for change in ({"rows": 0}, {"cols": 121}, {"rows": True}):
        with pytest.raises(ValueError, match="domains long and wide"):
            replace(SOFT, **change)
    with pytest.raises(ValueError, match="own fields spread"):
        replace(SOFT, spread=-0.1)
    with pytest.raises(ValueError, match="a neighbour presses"):
        replace(SOFT, coupling=math.nan)
    with pytest.raises(ValueError, match="the grip"):
        replace(SOFT, grip=11)
    with pytest.raises(ValueError, match="a seed"):
        replace(SOFT, seed=-1)
    with pytest.raises(ValueError, match="a seed"):
        heated(SOFT, own, 0, 2**32)
    with pytest.raises(ValueError, match="a finite number"):
        drive(SOFT, own, new(SOFT), 0, math.inf)
    with pytest.raises(ValueError, match="points one way"):
        drive(SOFT, own, (0,) * 1728, 0, 1)
    with pytest.raises(ValueError, match="points one way"):
        struck(SOFT, own, (1, 1), 0, 1)
