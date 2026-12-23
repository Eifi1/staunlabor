"""Why one always waits: the nine people at a till that has six minutes an hour to
spare; the same by the clock, where nobody waits; one line against a line at each
till, by the balance of the states and by many days; a day from its seed; the mean
of all days and how long it takes to settle; the refusals; the checks and the
figures the page's words name."""

from __future__ import annotations

import math
from itertools import pairwise
from statistics import mean

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import waiting_queue as e

TILL = e.Shop()
#: Abate and Whitt: the time to within 1 % of the long run's mean at nine tenths, in services.
SETTLED_SERVICES = 838


def _people(shop: e.Shop) -> float:
    people = e.figures(shop).people
    assert people is not None
    return people


def _wait(shop: e.Shop) -> float:
    wait = e.figures(shop).wait_min
    assert wait is not None
    return wait


def _by_balance(load: float, tills: int) -> tuple[float, float]:
    """The chance of all tills busy and the people there, from ``λ·p(n−1) = min(n, c)·p(n)``
    summed state by state, not from Erlang's formula."""
    p = [1.0]
    while p[-1] > 1e-18 or len(p) < 10:
        p.append(p[-1] * load / min(len(p), tills))
    total = sum(p)
    return sum(p[tills:]) / total, sum(n * chance for n, chance in enumerate(p)) / total


def test_the_page_opens_with_one_till_busy_nine_tenths_and_nine_people_at_it() -> None:
    assert e.Shop(arrivals_h=54.0, tills=1, lines="one", chance=True) == TILL
    f = e.figures(TILL)
    assert f.busy == pytest.approx(0.9) and f.spare_min_h == pytest.approx(6)
    assert (f.people, f.waiting, f.must_wait) == pytest.approx((9, 8.1, 0.9))
    assert (f.wait_min, f.stay_min) == pytest.approx((9, 10))


def test_the_queue_climbs_as_the_till_runs_out_of_room() -> None:
    for busy, people in ((0.5, 1), (0.8, 4), (0.9, 9), (0.95, 19)):
        assert e.chance_people(busy) == pytest.approx(people)
        assert _people(e.Shop(60 * busy)) == pytest.approx(people)
    # From 90 to 95 percent: three minutes an hour less to spare, more than twice the people.
    assert e.figures(e.Shop(54)).spare_min_h - e.figures(e.Shop(57)).spare_min_h == pytest.approx(3)
    assert 19 / 9 > 2


@pytest.mark.parametrize("tills", [1, 2, 3, 4])
def test_erlangs_formula_is_the_balance_of_the_states(tills: int) -> None:
    for busy in (0.1, 0.45, 0.9, 0.98):
        all_busy, people = _by_balance(busy * tills, tills)
        assert e.erlang_c(tills, busy * tills) == pytest.approx(all_busy, rel=1e-9)
        assert _people(e.Shop(60 * busy * tills, tills)) == pytest.approx(people, rel=1e-9)


def test_one_line_beats_a_line_at_each_till() -> None:
    one, each = e.Shop(108, 2), e.Shop(108, 2, "each")
    assert (round(_people(one), 1), round(_wait(one), 1)) == (9.5, 4.3)
    assert (_people(each), _wait(each)) == pytest.approx((18, 9))
    for tills in (2, 3, 4):
        for busy in (0.2, 0.7, 0.95):
            together, apart = (_people(e.Shop(60 * tills * busy, tills, lines)) for lines in ("one", "each"))
            assert together < apart
    # A second till for the same 54 people an hour.
    assert round(_people(e.Shop(54, 2)), 1) == 1.1


def test_littles_law_holds_for_every_shop_that_keeps_up() -> None:
    for shop in (TILL, e.Shop(108, 2), e.Shop(200, 4, "each"), e.Shop(54, chance=False)):
        f = e.figures(shop)
        assert f.stay_min is not None and f.wait_min is not None
        assert f.people == pytest.approx(shop.arrivals_h / 60 * f.stay_min)
        assert f.waiting == pytest.approx(shop.arrivals_h / 60 * f.wait_min)


def test_by_the_clock_nobody_waits_however_busy_the_till() -> None:
    for shop in (e.Shop(54, chance=False), e.Shop(60, chance=False), e.Shop(180, 3, "each", chance=False)):
        f = e.figures(shop)
        assert (f.must_wait, f.waiting, f.wait_min) == (0, 0, 0)
        assert all(c.served - c.came < 1e-9 for c in e.day(shop, 1))
    # One more than it can serve, and the queue grows by the clock too.
    waits = [c.served - c.came for c in e.day(e.Shop(66, chance=False), 1)]
    assert all(after > before for before, after in pairwise(waits))


def test_where_every_service_takes_equally_long_half_as_many_wait() -> None:
    for busy in (0.3, 0.9, 0.95):
        assert e.even_people(busy) - busy == pytest.approx((e.chance_people(busy) - busy) / 2)
    # The same by a simulation of the line alone: customers by chance, a minute for each.
    came = [c.came for seed in range(40) for c in e.day(e.Shop(40), seed)]
    waited, count, free = 0.0, 0, 0.0
    for before, now in pairwise([0.0, *came]):
        free = 0.0 if now < before else free
        waited, count = waited + max(0.0, free - now), count + 1
        free = max(free, now) + 1
    assert waited / count * 40 / 60 == pytest.approx(e.even_people(2 / 3) - 2 / 3, rel=0.05)


def test_with_as_many_as_can_be_served_or_more_there_is_no_mean() -> None:
    for shop in (e.Shop(60), e.Shop(66), e.Shop(120, 2, "each"), e.Shop(66, chance=False)):
        f = e.figures(shop)
        assert (f.people, f.waiting, f.wait_min, f.stay_min, f.must_wait) == (None, None, None, None, 1)
        assert f.spare_min_h == 0
    course = e.course(e.Shop(60))
    assert all(after > before for before, after in pairwise(course)) and course[-1] > 25


def test_the_same_people_come_with_the_same_baskets_to_one_line_as_to_several() -> None:
    one, each = e.day(e.Shop(108, 2), 7), e.day(e.Shop(108, 2, "each"), 7)
    assert [c.came for c in one] == [c.came for c in each]
    assert [c.gone - c.served for c in one] == pytest.approx([c.gone - c.served for c in each])
    # With one line nobody waits while a till is free, and nobody is overtaken.
    assert all(after.served >= before.served for before, after in pairwise(one))
    for c in one:
        if c.served > c.came:
            busy = [o for o in one if o.served <= c.came < o.gone]
            assert len(busy) == 2


def test_a_day_is_counted_as_it_is_drawn() -> None:
    customers = e.day(TILL, e.EXHIBIT_SEED)
    steps = e.steps(customers)
    assert steps[0] == (0.0, 0) and steps[-1][0] < e.DAY_MIN
    for minute, there in steps[1::50]:
        assert there == sum(c.came <= minute < c.gone for c in customers)
    today = e.so_far(customers, e.DAY_MIN)
    area = sum(n * (end - start) for (start, n), (end, _) in pairwise([*steps, (e.DAY_MIN, 0)]))
    assert today.people == pytest.approx(area / e.DAY_MIN) and today.came == len(customers)
    assert e.so_far(customers, 0.0) == e.SoFar(0.0, None, 0)


def test_the_days_scatter_about_their_mean_and_every_fifth_has_half_the_queue() -> None:
    days = [e.so_far(e.day(TILL, seed), e.DAY_MIN).people for seed in range(1200)]
    course = e.course(TILL)
    of_the_day = mean((before + after) / 2 for before, after in pairwise(course))
    assert mean(days) == pytest.approx(of_the_day, rel=0.05)
    assert mean(day < 4.5 for day in days) == pytest.approx(1 / 5, abs=0.04)
    assert mean(day > 9 for day in days) == pytest.approx(1 / 4, abs=0.04)


def test_the_mean_of_all_days_settles_late_where_the_till_is_nearly_always_busy() -> None:
    course = e.course(TILL)
    assert course[0] == 0 and round(course[-1], 1) == 8.8
    # Abate and Whitt's 838 services, fourteen hours, with a chain of the test's own.
    assert round(SETTLED_SERVICES / 60) == 14
    missing = 1 - _mean_after(0.9, SETTLED_SERVICES) / 9
    # Theirs is an approximation: by then it is within the one percent, just.
    assert 0.008 < missing < 0.01
    # Half busy, the first hour is enough.
    assert e.course(e.Shop(30))[6] == pytest.approx(1, abs=0.001)


def _mean_after(come: float, minutes: float) -> float:
    """People at one till ``minutes`` after opening, by Euler steps of the states' equations."""
    p, step = [1.0] + [0.0] * 150, 0.1
    for _ in range(round(minutes / step)):
        flow = [come * before - after for before, after in pairwise(p)]
        p = [chance + step * (into - out) for chance, into, out in zip(p, [0.0, *flow], [*flow, 0.0], strict=True)]
    return sum(n * chance for n, chance in enumerate(p))


@pytest.mark.parametrize(("lines", "tills"), [("one", 1), ("one", 2), ("each", 3)])
def test_the_mean_of_all_days_ends_at_the_long_run(lines: str, tills: int) -> None:
    shop = e.Shop(30 * tills, tills, lines)
    assert e.course(shop)[-1] == pytest.approx(_people(shop), rel=1e-6)


def test_the_engine_refuses_what_no_shop_has() -> None:
    for tills in (0, 5, True):
        with pytest.raises(ValueError, match="the tills are 1 to 4"):
            e.Shop(tills=tills)
    for arrivals in (5.0, 67.0, math.nan):
        with pytest.raises(ValueError, match="the customers are 6 to 66"):
            e.Shop(arrivals)
    with pytest.raises(ValueError, match="the lines are"):
        e.Shop(lines="none")
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="a whole number of 32 bits"):
            e.day(TILL, seed)
    with pytest.raises(ValueError, match="from naught to 600"):
        e.so_far((), 601)
    with pytest.raises(ValueError, match="busy less than all its time"):
        e.chance_people(1.0)
    with pytest.raises(ValueError, match="every day is the same"):
        e.course(e.Shop(chance=False))


def test_the_checks_hold_and_none_is_measured_against_the_engine_itself() -> None:
    results = {r.key: r for r in checks.results("queue")}
    assert list(results) == ["nine", "telephone", "together", "spare", "even", "morning"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in results.values())
    # Two tills at 95 percent have the tenth of a till to spare that one has at 90.
    assert math.isclose(2 * (1 - 0.95), 1 - 0.9)
    assert results["morning"].expected == pytest.approx(7.65)
