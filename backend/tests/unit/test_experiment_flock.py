"""Who steers a flock of birds: whom a bird watches, and that the field's edges are none;
the mean heading and the error; a flock that agrees on a heading by itself, another one
with every start; what the error, the spacing and the way of watching make of the order;
the long run's table; the refusals; the checks and the figures the page's words name."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import bird_flock as e

SEED = e.EXHIBIT_SEED

#: Ballerini and others, 2008: how many neighbours a starling watches, and its standard error; the
#: birds of the largest flock measured, and how many flocks.
WATCHED, WATCHED_SE, LARGEST, FLOCKS = 6.5, 0.9, 2600, 10
#: Vicsek and others, 1995, figure 2a, 400 birds on a field ten ranges of sight a side: the crosses
#: at η = 1.0 and 1.1 (read between them at 2·30°) and at 2.1.
FIGURE_30, FIGURE_60 = 0.91, 0.69


def _fly(flock: e.Flock, steps: int, seed: int = SEED, birds: e.Birds | None = None) -> e.Birds:
    birds = birds or e.start(seed)
    for _ in range(steps):
        birds = e.step(flock, birds, seed)
    return birds


def _long_order(flock: e.Flock, warm: int = 400, steps: int = 8000) -> float:
    """The order's mean over ``steps`` steps after the first ``warm``, from all birds flying the
    same way: from any way, a flock may take that long to agree. It wrote the engine's table."""
    birds = _fly(flock, warm, birds=e.start(SEED, aligned=True))
    total = 0.0
    for _ in range(steps):
        birds = e.step(flock, birds, SEED)
        total += e.order(birds)
    return total / steps


def _squares(birds: e.Birds, bird: int) -> list[tuple[float, int]]:
    """The square of the distance to every other bird, the nearest first, by looking at all."""
    out = []
    for k in range(e.BIRDS):
        if k != bird:
            dx, dy = abs(birds.x[k] - birds.x[bird]), abs(birds.y[k] - birds.y[bird])
            out.append((min(dx, e.SIDE - dx) ** 2 + min(dy, e.SIDE - dy) ** 2, k))
    return sorted(out)


def test_a_bird_watches_its_seven_nearest_or_all_within_sight_across_the_edges_too() -> None:
    crowded = _fly(e.Flock(10.0, 1.0, "distance"), 60)
    # A lone bird far from a clump: the search has to go on past the next cells.
    clump = tuple(5 + 0.001 * k for k in range(e.BIRDS - 1))
    lone = e.Birds(0, (15.0, *clump), (15.0, *clump), crowded.east, crowded.north)
    for birds in (e.start(SEED), crowded, lone):
        for bird in range(0, e.BIRDS, 7):
            nearest = _squares(birds, bird)
            assert e.watched(e.Flock(), birds, bird) == [k for _, k in nearest[:7]]
            for spacing in e.LONG_SPACINGS:
                within = {k for square, k in nearest if square <= 1 / spacing**2}
                assert set(e.watched(e.Flock(0.0, spacing, "distance"), birds, bird)) == within


def test_a_bird_turns_to_the_mean_heading_of_those_it_watches_and_its_own() -> None:
    birds = e.start(SEED)
    flock = e.Flock(0.0, 0.5, "distance")
    after = e.step(flock, birds, SEED)
    for bird in range(0, e.BIRDS, 11):
        group = [bird, *e.watched(flock, birds, bird)]
        east, north = sum(birds.east[k] for k in group), sum(birds.north[k] for k in group)
        assert math.atan2(after.north[bird], after.east[bird]) == pytest.approx(math.atan2(north, east))
        assert after.x[bird] == pytest.approx((birds.x[bird] + 0.2 * after.east[bird]) % e.SIDE)
        assert math.hypot(after.east[bird], after.north[bird]) == pytest.approx(1)
    # With an error, nobody is further from there than it allows, and somebody nearly as far.
    off = e.step(e.Flock(30.0, 0.5, "distance"), birds, SEED)
    angles = [
        math.degrees(math.acos(min(1, off.east[k] * after.east[k] + off.north[k] * after.north[k])))
        for k in range(e.BIRDS)
    ]
    assert 29 < max(angles) <= 30 + 1e-9


def test_arrows_are_turned_as_the_library_turns_them() -> None:
    for degrees in range(-180, 181, 5):
        angle = math.radians(degrees)
        assert e._turned(1.0, 0.0, angle) == pytest.approx((math.cos(angle), math.sin(angle)), abs=1e-14)


def test_from_any_headings_the_page_s_flock_agrees_on_one_that_no_bird_was_given() -> None:
    assert (e.BIRDS, e.NEAREST, e.SIDE) == (400, 7, 20)
    first = e.start(SEED)
    assert e.order(first) < 0.1
    birds, orders = first, []
    for _ in range(200):
        birds = e.step(e.Flock(), birds, SEED)
        orders.append(e.order(birds))
    assert max(orders[:100]) < 0.5 < 0.7 < min(orders[165:])
    # Startled, they are where they were, but the flock is gone; and it comes back.
    scared = e.startled(birds, SEED + 1)
    assert (scared.x, scared.steps) == (birds.x, 200)
    assert e.order(scared) < 0.1


def test_the_common_heading_is_another_one_with_every_start() -> None:
    headings = []
    for seed in (2009, 2011, 2012, 2013):
        east, north = e.mean_heading(_fly(e.Flock(10.0, 0.5, "distance"), 60, seed))
        assert math.hypot(east, north) > 0.8
        headings.append(math.degrees(math.atan2(north, east)) % 360)
    headings.sort()
    # Four starts, and no quarter of the compass holds them all.
    assert max((b - a) % 360 for a, b in zip(headings, [*headings[1:], headings[0]], strict=True)) < 270


def test_without_error_a_flock_that_agrees_stays_so() -> None:
    for flock in (e.Flock(0.0), e.Flock(0.0, 2.0, "distance")):
        assert e.order(_fly(flock, 20, birds=e.start(SEED, aligned=True))) == 1.0


def test_pulled_apart_a_flock_of_the_seven_nearest_flies_the_very_same_way() -> None:
    ways = [_fly(e.Flock(20.0, spacing), 40) for spacing in e.LONG_SPACINGS]
    assert all(way == ways[0] for way in ways)
    assert _fly(e.Flock(20.0, 0.5, "distance"), 5) != _fly(e.Flock(20.0, 2.0, "distance"), 5)


def _percent(error_deg: float, spacing: float = 1.0, sight: str = "distance") -> int:
    return round(100 * e.long_run(e.Flock(error_deg, spacing, sight)))


def test_the_long_run_is_the_one_the_page_names() -> None:
    # Pulled apart at an error of ±40°: within a distance the order goes, with the seven nearest it stays.
    assert [_percent(40, spacing) for spacing in e.LONG_SPACINGS] == [89, 77, 56, 33]
    assert [_percent(40, spacing, "seven") for spacing in e.LONG_SPACINGS] == [75] * 4
    # The seven nearest against the error, and where chance alone is left.
    assert [_percent(error, 1, "seven") for error in (0, 20, 60, 100, 180)] == [100, 91, 45, 13, 4]
    # Close together, a distance holds more than seven birds and bears a larger error.
    assert [_percent(60, 0.5), _percent(60, 0.5, "seven")] == [77, 45]
    for row in (e.LONG_SEVEN, *e.LONG_DISTANCE):
        assert len(row) == len(e.LONG_ERRORS_DEG) == 19
        assert all(b < a + 0.001 for a, b in pairwise(row))
        assert all(order < e.ceiling(error) + 0.05 for error, order in zip(e.LONG_ERRORS_DEG[:12], row, strict=False))


def test_the_long_run_s_table_is_what_the_flock_does() -> None:
    # The browser's test (`simulate.test.ts`) flies a whole one of 8400 steps; here shorter ones.
    for flock, off in ((e.Flock(20.0, 2.0, "distance"), 0.05), (e.Flock(150.0, 2.0, "distance"), 0.1)):
        assert _long_order(flock, 50, 250) == pytest.approx(e.long_run(flock), rel=off)


def test_the_error_alone_sets_a_ceiling_and_chance_a_floor() -> None:
    assert [round(100 * e.ceiling(a)) for a in (0, 40, 60, 180)] == [100, 92, 83, 0]
    assert round(100 * e.chance_order()) == 4
    assert e.long_run(e.Flock(180.0)) == pytest.approx(e.chance_order(), rel=0.02)


def test_how_many_birds_are_within_sight() -> None:
    assert [round(e.seen_within(spacing), 1) for spacing in e.LONG_SPACINGS] == [12.5, 3.1, 1.4, 0.8]
    # Under the rule of the distance the birds clump, so each sees more than that.
    flock = e.Flock(30.0, 0.5, "distance")
    birds = _fly(flock, 100)
    seen = sum(len(e.watched(flock, birds, k)) for k in range(e.BIRDS)) / e.BIRDS
    assert seen > 1.5 * e.seen_within(0.5)


def test_the_real_starlings_and_the_figure_of_1995_are_as_the_page_tells() -> None:
    assert 6 < WATCHED < 7 and abs(e.NEAREST - WATCHED) < WATCHED_SE
    assert (LARGEST, FLOCKS) == (2600, 10)
    dense = [round(100 * e.long_run(e.Flock(a, 0.5, "distance"))) for a in (30.0, 60.0)]
    assert dense == [94, 77]
    assert [round(100 * f) for f in (FIGURE_30, FIGURE_60)] == [91, 69]


def test_the_engine_refuses_what_is_no_flock() -> None:
    for error in (-1.0, 181.0, math.nan):
        with pytest.raises(ValueError, match="the error is naught to 180"):
            e.Flock(error)
    for spacing in (0.4, 2.1, math.inf):
        with pytest.raises(ValueError, match="ranges of sight"):
            e.Flock(spacing=spacing)
    with pytest.raises(ValueError, match="its seven nearest or all within a distance"):
        e.Flock(sight="six")
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="a whole number of 32 bits"):
            e.start(seed)
    for flock in (e.Flock(25.0), e.Flock(spacing=0.75)):
        with pytest.raises(ValueError, match="in steps of 10 degrees"):
            e.long_run(flock)


def test_the_checks_hold_and_none_is_measured_against_the_engine_itself() -> None:
    results = {r.key: r for r in checks.results("flock")}
    assert list(results) == ["ceiling", "chance", "calm", "loud", "seen", "apart"]
    assert all(r.deviation <= r.tolerance for r in results.values())
    assert [key for key, r in results.items() if r.derived] == ["ceiling", "seen"]
    assert (results["calm"].expected, results["loud"].expected) == (FIGURE_30, FIGURE_60)
    assert results["ceiling"].expected == pytest.approx(0.827, abs=0.0005)
    assert results["chance"].expected == pytest.approx(e.chance_order())
