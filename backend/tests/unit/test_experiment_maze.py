"""The engine of the maze: every figure the page's prose states, and the promises of each way.

The mazes are held to what they must be (every cell reached, so many loops, so many islands), the
hand to the wall it touches, Pledge's way to getting out of every maze tried, the marks to Tarry's
"at most twice", the drunkard's mean to his balance cell by cell, and the six checks to their words."""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Iterator
from itertools import pairwise, product

import pytest

from staunlabor.domain.checks.maze import CASES
from staunlabor.domain.experiments import maze_solving as e

PAGE = e.Plan()


def _plans(way: e.Way, seeds: int = 40) -> Iterator[e.Plan]:
    """Mazes of every kind, three sizes, without, with one and with all the islands that fit."""
    for kind, side in product(e.KINDS, (4, 9, 14)):
        for islands in {0, 1, e.most_islands(side)}:
            yield from (e.Plan(way, kind, side, islands, seed) for seed in range(seeds))


def _steps(walk: e.Walk) -> int:
    return len(walk.cells) - 1


def test_every_maze_hangs_together_and_has_the_islands_asked():
    for side in range(e.LEAST_SIDE, e.MOST_SIDE + 1):
        for kind, seed in product(e.KINDS, range(12)):
            plan = e.Plan("out", kind, side, e.most_islands(side), seed)
            m = e.maze(plan)
            assert min(e.flood(m, 0)) == 0, "a cell nobody can reach"
            assert e.facts(plan).islands == plan.islands
            # As many separate groups of walls as islands, and the outer wall.
            assert len(set(e.wall_groups(m))) == plan.islands + 1
    assert [e.most_islands(side) for side in (4, 8, 14, 18, 20)] == [1, 3, 6, 8, 8]


def test_every_step_of_every_way_goes_through_a_passage():
    for plan in (PAGE, e.Plan("in", "short"), e.Plan("through", "even", 9, 2, 3)):
        m = e.maze(plan)
        for method in e.METHODS:
            walk = e.walk(plan, method)
            assert walk.cells[0] == e.ends(m, plan.way)[0]
            assert (walk.cells[-1] == e.ends(m, plan.way)[1]) == walk.arrived
            for here, on in pairwise(walk.cells):
                assert on in {here + d for bit, d in ((1, -m.side), (2, 1), (4, m.side), (8, -1)) if m.open[here] & bit}


def test_without_an_island_the_hand_always_gets_there_and_the_marks_walk_with_it():
    for way in e.WAYS:
        for plan in _plans(way):
            if plan.islands == 0:
                hand = e.walk(plan, "hand")
                assert hand.arrived
                assert hand.cells == e.walk(plan, "marks").cells


def test_from_door_to_door_the_hand_gets_through_islands_or_not():
    assert all(e.walk(plan, "hand").arrived for plan in _plans("through"))
    # The outer wall hangs together all round, so the hand on it comes past every door.
    m = e.maze(PAGE)
    assert e.wall_groups(m)[(m.side + 1) * m.side + m.door + 1] == 0


def test_the_hand_never_leaves_its_wall_and_the_round_tells_which_it_is():
    failed = 0
    for way in ("out", "in"):
        for plan in _plans(way):
            m = e.maze(plan)
            start, goal = e.ends(m, way)
            # Facing north, the hand is at the post behind to the right.
            group = e.wall_groups(m)[(start // m.side + 1) * (m.side + 1) + start % m.side + 1]
            lap = e.hand(m, start, -1)
            assert lap.turns[-1] == (4 if group == 0 else -4)
            walk = e.hand(m, start, goal)
            if not walk.arrived:
                failed += 1
                assert walk.cells == lap.cells, "once round, back at the start"
                # On the way out that is always an island; on the way in always the outer wall.
                assert walk.turns[-1] == (-4 if way == "out" else 4)
    assert failed > 100


def test_pledge_s_counter_gets_out_of_every_maze_but_not_always_in():
    assert all(e.walk(plan, "pledge").arrived for plan in _plans("out", 80))
    assert not all(e.walk(plan, "pledge").arrived for plan in _plans("in"))


def test_the_marks_find_every_way_and_walk_no_passage_twice_the_same_way():
    for way in e.WAYS:
        for plan in _plans(way, 20):
            walk = e.walk(plan, "marks")
            assert walk.arrived
            assert max(Counter(pairwise(walk.cells)).values(), default=0) <= 1
            # The passages walked once are a way from the start to the goal, no place twice.
            once = Counter(frozenset(step) for step in pairwise(walk.cells))
            single = Counter(cell for step, n in once.items() if n == 1 for cell in step)
            ends = set(e.ends(e.maze(plan), way)) if walk.cells[0] != walk.cells[-1] else set()
            assert {cell for cell, n in single.items() if n == 1} == ends
            assert set(single.values()) <= {1, 2}


def test_the_water_finds_the_shortest_way():
    for way in e.WAYS:
        for plan in _plans(way, 10):
            shortest = _steps(e.walk(plan, "water"))
            assert shortest == e.facts(plan).shortest
            assert all(_steps(w) >= shortest for m in ("hand", "pledge", "marks") if (w := e.walk(plan, m)).arrived)


def test_the_drunkard_s_mean_is_his_balance_in_every_cell():
    plan = e.Plan("out", "even", 6, 0, 5)
    m = e.maze(plan)
    start, goal = e.ends(m, "out")
    # Relaxed until it stands: a cell needs one step more than its neighbours on average.
    mean = [0.0] * m.side**2
    for _ in range(20_000):
        for cell, bits in enumerate(m.open):
            if cell != goal:
                near = [cell + d for bit, d in ((1, -m.side), (2, 1), (4, m.side), (8, -1)) if bits & bit]
                mean[cell] = 1 + sum(mean[n] for n in near) / len(near)
    assert e.drunk_mean(m, start, goal) == pytest.approx(mean[start], rel=1e-9)
    # And drunkards of a thousand seeds come near it.
    tried = [_steps(e.drunk(m, start, goal, seed)) for seed in range(1000)]
    assert sum(tried) / 1000 == pytest.approx(mean[start], rel=0.1)


def test_the_page_s_maze_is_as_the_text_says():
    assert (PAGE.way, PAGE.kind, PAGE.side, PAGE.islands) == ("out", "long", 14, 6)
    facts = e.facts(PAGE)
    assert (facts.cells, facts.passages, facts.dead_ends, facts.shortest) == (196, 201, 21, 22)
    walks = {method: e.walk(PAGE, method) for method in e.METHODS}
    assert {k: _steps(w) for k, w in walks.items()} == {
        "hand": 102,
        "pledge": 72,
        "marks": 154,
        "drunk": 2440,
        "water": 22,
    }
    assert not walks["hand"].arrived
    assert walks["hand"].turns[-1] == -4
    # Six islands more passages than a maze without: C − 1 + K.
    assert facts.passages == facts.cells - 1 + facts.islands


def test_of_fifty_mazes_the_hand_gets_out_of_fewer_than_half():
    out = e.tally(PAGE)
    assert {k: t.arrived for k, t in out.items()} == {"hand": 24, "pledge": 50, "marks": 50, "drunk": 50, "water": 50}
    assert [out[k].median for k in ("water", "pledge", "marks", "drunk")] == [22.5, 67.0, 148.5, 2190.5]
    # The drunkard needs about a hundred times the shortest way.
    assert out["drunk"].median / out["water"].median == pytest.approx(100, abs=5)
    into = e.tally(e.Plan("in"))
    assert (into["hand"].arrived, into["pledge"].arrived, into["marks"].arrived) == (30, 30, 50)
    share = e.hand_share(PAGE)
    assert (share[0], share[1], share[6]) == (1.0, 0.92, 0.48)
    assert e.hand_share(e.Plan("through")) == [1.0] * 7


def test_a_round_about_an_island_gets_out_only_where_it_passes_the_door():
    """Of the fifty, 31 hands start on an island; five of those rounds pass the door's cell, which counts."""
    inner = passed = 0
    for seed in range(e.COMPARED):
        m = e.maze(e.Plan(seed=seed))
        start, door = e.ends(m, "out")
        if e.hand(m, start, -1).turns[-1] == -4:
            inner += 1
            passed += e.hand(m, start, door).arrived
    assert (inner, passed) == (31, 5)


def test_the_three_kinds_differ_in_their_dead_ends():
    shares = {kind: e.dead_end_share(e.Plan("out", kind, 14, 0)) for kind in e.KINDS}
    assert {kind: round(100 * share) for kind, share in shares.items()} == {"long": 11, "short": 30, "even": 29}
    assert round(e.ENDLESS_DEAD_ENDS, 4) == 0.2945


def test_how_many_mazes_there_are():
    assert [e.mazes_of(side) for side in (4, 5, 14)] == [100_352, 557_568_000, None]
    # A number of 89 digits at 14 by 14.
    assert math.floor(e.log10_mazes(14)) + 1 == 89


def test_wilson_s_mazes_are_equally_likely():
    """Four cells have four mazes, drawn as often: nine cells with 192 would need too many draws."""
    seen = Counter(tuple(e._even(2, e._Draws(seed))) for seed in range(4000))
    assert len(seen) == 4
    assert all(n == pytest.approx(1000, abs=120) for n in seen.values())


def test_a_seed_draws_the_same_maze_and_the_engine_refuses_what_is_none():
    assert e.maze(PAGE) == e.maze(e.Plan("in"))
    assert e.maze(PAGE) != e.maze(e.Plan(seed=21))
    for wrong in (
        e.Plan(way="up"),  # type: ignore[arg-type]
        e.Plan(kind="odd"),  # type: ignore[arg-type]
        e.Plan(side=3),
        e.Plan(side=21),
        e.Plan(islands=7),
        e.Plan(islands=-1),
        e.Plan(seed=-1),
        e.Plan(seed=2**32),
    ):
        with pytest.raises(ValueError):
            e.maze(wrong)
        with pytest.raises(ValueError):
            e.tally(wrong)
    with pytest.raises(ValueError):
        e.walk(PAGE, "fly")  # type: ignore[arg-type]


def test_the_six_checks_hold_and_their_words_are_right():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert values["count"] == (100_352, 100_352)
    assert values["round"] == (390, 390)
    assert values["turns"] == (-4, -4)
    assert values["drunk"] == (630, 630)
    assert values["filling"] == (122, 122)
    expected, measured = values["dead_ends"]
    assert (round(100 * expected, 1), round(100 * measured, 1)) == (29.5, 29.1)
    # The drunkard's five passages from the heart to the door: 2 · 63 · 5, of them 241 out.
    small = e.facts(e.Plan(side=8, islands=0))
    assert (small.shortest, small.passages, small.drunk_mean) == (5, 63, 241)
