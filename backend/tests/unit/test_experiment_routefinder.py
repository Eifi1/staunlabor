"""The satnav's engine against what its page states.

Every figure the texts of ``experiments.routefinder`` name is asserted here.
"""

from __future__ import annotations

import math
import random
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import routefinder_average_percent, routefinder_figures, routefinder_search
from staunlabor.domain.experiments import shortest_path as engine

WIDE = engine.COLUMNS
CELLS = engine.COLUMNS * engine.ROWS
PAGE = engine.Setup()


def test_the_page_s_trip_is_twelve_kilometres_by_the_through_roads_and_eight_through_the_town():
    f = routefinder_figures(PAGE)
    even, aimed, hasty = (f.trips[method] for method in engine.METHODS)
    assert CELLS == 357 and engine.BLOCK_M == 500.0 and engine.SLOW_KMH == 30.0 and PAGE.fast_kmh == 80.0
    assert (even.looked, aimed.looked, hasty.looked) == (263, 126, 17)
    assert even.time_s == aimed.time_s == 11.5 * 60 and hasty.time_s == 16 * 60
    assert even.length_km == aimed.length_km == 12.0 and hasty.length_km == f.shortest_km == 8.0
    assert f.found and f"{f.hasty_bound:.1f}" == "2.7"


def test_the_aim_saves_most_where_all_streets_are_equally_fast():
    looked = {v: routefinder_figures(replace(PAGE, fast_kmh=v)).trips for v in engine.FAST_KMH}
    assert [t["even"].looked for t in looked.values()] == [251, 315, 263, 229]
    assert [t["aimed"].looked for t in looked.values()] == [17, 163, 126, 122]
    even = [routefinder_average_percent("even", v) for v in engine.FAST_KMH]
    aimed = [routefinder_average_percent("aimed", v) for v in engine.FAST_KMH]
    assert [f"{share:.0f}" for share in even] == ["46", "48", "48", "47"]
    assert [f"{share:.0f}" for share in aimed] == ["4", "15", "20", "23"]
    assert engine.TRIPS == 60


def test_an_even_search_fills_an_area_and_an_aimed_one_draws_a_line():
    """In the middle of a net of equal streets: 2·D·(D − 1) + 2 crossings against D + 1."""
    for d in range(1, 9):
        start = 8 * WIDE + 10
        f = routefinder_figures(engine.Setup(start, start + d, 30.0, False))
        assert f.trips["even"].looked == 2 * d * (d - 1) + 2
        assert f.trips["aimed"].looked == d + 1


def test_the_crossings_are_settled_in_the_order_of_their_time_and_all_nearer_than_the_goal_are():
    run = routefinder_search(PAGE)
    assert len(set(run.looked)) == len(run.looked)
    assert run.looked[0] == PAGE.start and run.looked[-1] == PAGE.goal
    reached = [routefinder_figures(replace(PAGE, goal=c)).trips["even"].time_s for c in run.looked[1::20]]
    assert reached == sorted(reached) and max(reached) <= run.time_s


def test_the_route_is_made_of_streets_and_takes_their_time():
    for method in engine.METHODS:
        run = routefinder_search(replace(PAGE, method=method))
        streets = [engine.street(a, b) for a, b in zip(run.route, run.route[1:], strict=False)]
        assert sum(engine.street_s(number, PAGE) for number in streets) == run.time_s
        assert set(run.route) <= set(run.looked)


def test_an_aim_never_costs_time_and_a_hasty_one_no_more_than_its_bound():
    draw = random.Random(652)
    slower = 0
    for _ in range(300):
        start, goal = draw.sample(range(CELLS), 2)
        closed = tuple(draw.sample(range(2 * CELLS), draw.choice([0, 20, 40])))
        f = routefinder_figures(
            engine.Setup(start, goal, draw.choice(engine.FAST_KMH), draw.random() < 0.5, "even", closed)
        )
        assert f.found == (f.trips["aimed"].length_km > 0) == (f.trips["hasty"].length_km > 0)
        if f.found:
            quickest = f.trips["even"].time_s
            assert f.trips["aimed"].time_s == quickest
            assert f.trips["aimed"].looked <= f.trips["even"].looked
            assert quickest <= f.trips["hasty"].time_s <= f.hasty_bound * quickest
            assert f.shortest_km <= min(trip.length_km for trip in f.trips.values())
            slower += f.trips["hasty"].time_s > quickest
    assert slower > 50


def test_a_hasty_search_mostly_looks_at_fewer_crossings_and_at_30_is_the_aimed_one():
    draw = random.Random(652)
    fewer = 0
    for _ in range(300):
        start, goal = draw.sample(range(CELLS), 2)
        trips = routefinder_figures(engine.Setup(start, goal, draw.choice((50.0, 80.0, 120.0)))).trips
        fewer += trips["hasty"].looked < trips["aimed"].looked
        slow = routefinder_figures(engine.Setup(start, goal, engine.SLOW_KMH))
        assert slow.trips["hasty"] == slow.trips["aimed"] and slow.hasty_bound == 1
    assert fewer > 250
    # Not always, which is why the page says "mostly".
    trips = routefinder_figures(engine.Setup(328, 56, 120.0)).trips
    assert (trips["aimed"].looked, trips["hasty"].looked) == (35, 43)


def test_a_closed_street_costs_a_detour_and_a_walled_in_goal_cannot_be_reached():
    route = routefinder_search(PAGE).route
    middle = engine.street(route[11], route[12])
    f = routefinder_figures(replace(PAGE, closed=(middle,)))
    # 13.4 minutes instead of 11.5.
    assert f.trips["even"].time_s == 802.5
    beside = (PAGE.goal - 1, PAGE.goal + 1, PAGE.goal - WIDE, PAGE.goal + WIDE)
    shut = replace(PAGE, closed=tuple(engine.street(PAGE.goal, c) for c in beside))
    none = routefinder_figures(shut)
    assert not none.found and routefinder_search(shut).route == ()
    assert none.trips["even"] == engine.Trip(CELLS - 1, 0.0, 0.0) and none.shortest_km == 0.0


def test_the_river_is_crossed_on_its_three_bridges_only():
    down = [2 * (engine.RIVER_ROW * WIDE + column) + 1 for column in range(WIDE)]
    dry = [column for column, number in enumerate(down) if engine.street_s(number, PAGE) < math.inf]
    assert tuple(dry) == engine.BRIDGES == (4, 11, 16)
    assert all(engine.street_s(number, replace(PAGE, river=False)) < math.inf for number in down)
    assert engine.street_s(2 * (WIDE - 1), PAGE) == engine.street_s(2 * (CELLS - 1) + 1, PAGE) == math.inf


def test_the_survey_s_figures_the_page_states():
    s = engine.SURVEY
    assert s["crossings"] == 18e6 and s["even_looked"] == 9_326_696 and s["shortcuts_looked"] == 280
    assert f"{s['even_ms'] / 1000:.1f}" == "2.2" and s["shortcuts_ms"] == 0.11
    assert f"{100 * s['even_looked'] / s['crossings']:.0f}" == "52"


def test_what_is_no_trip_is_refused():
    with pytest.raises(ValueError, match="crossings of the plan"):
        engine.Setup(start=CELLS)
    with pytest.raises(ValueError, match="crossings of the plan"):
        engine.Setup(goal=True)
    with pytest.raises(ValueError, match="two crossings"):
        engine.Setup(start=5, goal=5)
    with pytest.raises(ValueError, match="30, 50, 80 or 120"):
        engine.Setup(fast_kmh=60.0)
    with pytest.raises(ValueError, match="must be one of"):
        engine.Setup(method="luck")  # type: ignore[arg-type]
    for closed in ((-1,), (2 * CELLS,), tuple(range(41))):
        with pytest.raises(ValueError, match="at most 40"):
            engine.Setup(closed=closed)


def test_the_checks_hold():
    found = {r.key: r for r in results("routefinder")}
    assert list(found) == ["ink", "line", "closed", "rounds", "reduced", "europe"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [found[k].expected for k in ("ink", "line", "closed", "rounds", "reduced")] == [42, 6, 420, 690, 540]
    assert f"{found['europe'].expected:.1f}" == "51.8" and f"{found['europe'].measured:.1f}" == "48.0"
    assert f"{100 * found['europe'].deviation:.0f}" == "7"
