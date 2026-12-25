"""The bus stop (the page ``buswait``): the figures its texts state; the drawn stop against the closed form; that nobody is
lost and nothing hangs on how the time is cut; the visitor's own wait; the refusals and the check cases."""

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks.buswait import _GAPS, _MEAN, _NORTH, _SOUTH, _SPREAD, CASES
from staunlabor.domain.experiments import inspection_paradox as engine
from staunlabor.domain.experiments.inspection_paradox import WINDOW, Setup, advance, figures, fresh, gap, join, long_run

PAGE = Setup()
START = advance(fresh(PAGE), PAGE, WINDOW)
#: Slices of the unit interval at whose middles a gap is drawn: its mean and spread without chance.
SLICES = 200_000
#: VanderPlas's mean waits at Seattle's ten-minute buses, minutes: E line northbound, C line northbound, the least and the most
#: of his six ("5.5 +/- 3.7", "7.8 +/- 12.5"; between them 6.1, 6.2, 6.7 and 6.8).
SEATTLE_MIN = (5.5, 7.8)


def _spread_for(wait_min: float, every_min: float) -> float:
    return math.sqrt(2 * wait_min / every_min - 1)


@pytest.mark.parametrize("spread", [0.0, 0.05, 0.5, 1.0, 1.14, 1.5])
def test_the_gaps_have_the_mean_one_and_the_spread_that_is_set(spread: float) -> None:
    gaps = [gap(spread, (i + 0.5) / SLICES) for i in range(SLICES)]
    mean = sum(gaps) / SLICES
    assert mean == pytest.approx(1, abs=1e-4)
    assert math.sqrt(sum((x - mean) ** 2 for x in gaps) / SLICES) == pytest.approx(spread, abs=2e-3)
    assert min(gaps) >= 0


@pytest.mark.parametrize("spread", [0.0, 0.3, 0.7, 1.0, 1.2, 1.5])
def test_the_closed_form_is_what_the_gaps_give(spread: float) -> None:
    gaps = [gap(spread, (i + 0.5) / SLICES) for i in range(SLICES)]
    run, total = long_run(spread), sum(gaps)
    assert run.wait == pytest.approx(sum(x * x for x in gaps) / (2 * total), abs=2e-3)
    assert run.long_gaps == pytest.approx(sum(x > 1 for x in gaps) / SLICES, abs=1e-3)
    assert run.long_people == pytest.approx(sum(x for x in gaps if x > 1) / total, abs=1e-3)
    assert run.over == pytest.approx(sum(x - 1 for x in gaps if x > 1) / total, abs=1e-3)


@pytest.mark.parametrize("spread", [0.0, 0.5, 1.0, 1.5])
def test_the_drawn_stop_comes_to_the_long_run(spread: float) -> None:
    setup = Setup(spread=spread)
    now = figures(advance(fresh(setup), setup, 100_000), setup)
    assert now.mean_gap_min == pytest.approx(10, rel=0.01)
    assert now.mean_wait_min == pytest.approx(now.wait_min, rel=0.015)


def test_the_figures_at_the_page_s_start() -> None:
    now = figures(START, PAGE)
    assert (now.half_min, now.wait_min, now.extra_percent) == (5, 10, 100)
    assert (round(now.long_gaps_percent), round(now.long_people_percent)) == (37, 74)
    assert round(now.over_percent) == 37
    assert START.buses == 10


def test_like_clockwork_one_waits_half_the_gap_and_nobody_longer_than_a_whole_one() -> None:
    setup = Setup(spread=0.0)
    stop = advance(fresh(setup), setup, 50)
    now = figures(stop, setup)
    assert (now.wait_min, now.extra_percent, now.over_percent, now.long_people_percent) == (5, 0, 0, 0)
    assert now.mean_gap_min == pytest.approx(10)
    assert all(trip.bus - came <= 1 + 1e-9 for trip in stop.trips for came in trip.people)


def test_the_wait_at_half_the_spread_and_at_the_most() -> None:
    assert figures(START, Setup(spread=0.5)).wait_min == 6.25
    most = figures(START, Setup(spread=1.5))
    assert most.wait_min == 16.25
    assert round(100 * (1 - engine._apart(1.5))) == 38


def test_the_wait_only_grows_with_the_spread() -> None:
    waits = [long_run(i / 100).wait for i in range(151)]
    assert waits == sorted(waits)
    assert waits[0] == 0.5
    assert min(waits[1:]) > 0.5
    assert all(wait < 1 for wait in waits[:100])
    assert all(wait > 1 for wait in waits[101:])


def test_at_pure_chance_it_does_not_matter_how_long_ago_the_last_bus_left() -> None:
    gaps = [gap(1.0, (i + 0.5) / SLICES) for i in range(SLICES)]
    for since in (0.5, 1.0, 2.0):
        left = [x - since for x in gaps if x > since]
        assert sum(left) / len(left) == pytest.approx(1, abs=2e-3)


def test_the_worked_timetable_as_the_page_tells_it() -> None:
    assert (_GAPS.count(4), _GAPS.count(12), sum(_GAPS)) == (6, 3, 60)
    # A third of the gaps, but 36 of 60 minutes, are the long ones'.
    assert 3 * 12 / 60 == 0.6
    assert round(_MEAN / 2, 2) == 3.33
    assert round(100 * _SPREAD) == 57
    assert figures(START, Setup(_MEAN, _SPREAD)).wait_min == pytest.approx(4.4)


def test_the_trams_of_1922() -> None:
    assert [round(v) for v in _SOUTH[::2]] == [130, 149]
    assert [round(v) for v in _NORTH[::2]] == [147, 108]
    assert _SOUTH[2] > _SOUTH[0]
    assert _NORTH[0] / 2 < _NORTH[2] < _NORTH[0]


def test_seattle_s_buses_lie_between_the_clock_and_chance() -> None:
    assert all(5 < wait < 10 for wait in SEATTLE_MIN)
    assert [round(100 * _spread_for(wait, 10)) for wait in SEATTLE_MIN] == [32, 75]


def test_a_drawn_run_of_the_time_jump_is_within_a_few_percent() -> None:
    for seed in range(20):
        setup = Setup(seed=seed)
        now = figures(advance(fresh(setup), setup, 10_000), setup)
        assert now.mean_wait_min == pytest.approx(10, rel=0.05)
        assert now.mean_gap_min == pytest.approx(10, rel=0.03)


def test_a_run_of_twenty_thousand_gaps_wavers_by_less_than_two_percent() -> None:
    for seed in range(20):
        setup = Setup(seed=seed)
        assert figures(advance(fresh(setup), setup, 20_000), setup).mean_wait_min == pytest.approx(10, rel=0.02)


def test_one_stop_is_one_course_whatever_the_pieces_it_is_run_in() -> None:
    whole, pieces = advance(fresh(PAGE), PAGE, 32), fresh(PAGE)
    for _ in range(128):
        pieces = advance(pieces, PAGE, 0.25)
    assert pieces == whole


def test_everybody_gets_on_the_next_bus() -> None:
    before = 0.0
    for trip in START.trips:
        assert all(before <= came <= trip.bus for came in trip.people)
        assert list(trip.people) == sorted(trip.people)
        assert trip.gap == pytest.approx(trip.bus - before)
        before = trip.bus
    assert START.people == sum(len(trip.people) for trip in START.trips)
    assert all(START.trips[-1].bus <= came <= START.time for came in START.waiting)
    assert START.gaps == pytest.approx(START.last_bus)


def test_only_the_last_buses_are_kept_for_the_drawing() -> None:
    later = advance(START, PAGE, 100)
    assert all(later.time - WINDOW < trip.bus <= later.time for trip in later.trips)
    assert later.buses > len(later.trips)


def test_three_people_come_in_a_mean_gap() -> None:
    assert advance(START, PAGE, 100_000).people / 100_000 == pytest.approx(engine.PEOPLE, rel=0.01)


def test_beyond_chance_some_buses_come_together_and_up_to_it_none() -> None:
    assert gap(1.5, 0.2) == 0
    assert gap(1.0, 0.2) > 0
    paired = Setup(spread=1.5)
    trips = advance(fresh(paired), paired, WINDOW).trips
    assert any(a.bus == b.bus for a, b in pairwise(trips))


def test_the_visitor_waits_for_the_next_bus_and_changes_nobody_else_s() -> None:
    came = join(START)
    assert came.mine == START.time
    assert join(came) == came
    assert figures(came, PAGE).my_wait_min is None
    later, without = advance(came, PAGE, 50), advance(START, PAGE, 50)
    assert (later.my_rides, later.mine) == (1, None)
    assert figures(later, PAGE).my_wait_min == pytest.approx(10 * (START.next_bus - START.time))
    assert (later.people, later.waits, later.next_bus) == (without.people, without.waits, without.next_bus)
    ride = next(trip for trip in advance(came, PAGE, START.next_bus - START.time + 0.01).trips if trip.mine is not None)
    assert ride.bus == START.next_bus


def test_before_the_first_bus_there_is_no_mean() -> None:
    now = figures(fresh(PAGE), PAGE)
    assert (now.mean_gap_min, now.mean_wait_min, now.my_wait_min) == (None, None, None)


def test_another_mean_gap_is_the_same_stop_in_other_units() -> None:
    twice = figures(START, Setup(every_min=20))
    assert twice.mean_wait_min == pytest.approx(2 * (figures(START, PAGE).mean_wait_min or 0))
    assert twice.long_people_percent == figures(START, PAGE).long_people_percent


@pytest.mark.parametrize(
    "change",
    [{"every_min": 1.9}, {"every_min": math.nan}, {"spread": -0.1}, {"spread": 1.6}, {"seed": 10_000}, {"seed": True}],
)
def test_refuses_what_the_page_cannot_set(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        Setup(**change)  # type: ignore[arg-type]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert abs(case.measured() - case.expected()) <= case.tolerance * abs(case.expected())
