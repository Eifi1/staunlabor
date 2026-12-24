"""Where a jam comes from when nothing blocks the road: the rules of a second; the
ring where nobody dawdles, and how a single stop fades there or runs on for ever;
the jam that comes by itself; what chance, the number of cars and the top speed
make of the traffic; how fast a jam runs backwards; the refusals; the checks and
the figures the page's words name."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import phantom_jam as e

SEED = e.EXHIBIT_SEED

#: Sugiyama and others, 2008: the cars on their ring, its length, the speed the drivers were asked
#: for, the cars in the jam and its speed backwards.
REAL_CARS, REAL_RING_M, REAL_SPEED_KMH, REAL_JAM_CARS, REAL_JAM_KMH = 22, 230, 30, 5, 20
#: Nagel and Schreckenberg, 1992, §5: start-stop waves on freeways, a lane's most cars an hour, and
#: their model's most cars a second where every second car dawdles.
FREEWAY_JAM_KMH, FREEWAY_CARS_H, NASCH_MOST_PER_S = 15, 2000, 0.32


def _run(road: e.Road, seconds: int, brakes: int | None = None, seed: int = SEED) -> list[e.Traffic]:
    """The seconds from the start on; ``brakes`` stops once, in the first."""
    out = [e.start(road)]
    for second in range(seconds):
        out.append(e.step(road, out[-1], seed, brakes if second == 0 else None))
    return out


def test_the_page_opens_with_twenty_cars_evenly_spread_at_full_speed() -> None:
    assert e.Road(cars=20, dawdle=0.3, top=5) == e.Road()
    first = e.start(e.Road())
    assert first.places == tuple(range(0, 120, 6)) and set(first.speeds) == {5}
    assert e.CELLS * e.CELL_M == 900
    assert (e.WARM_S, e.RUN_S, e.CURVE_S) == (600, 6000, 1500)
    assert [e.KMH_PER_CELL * v for v in (1, 5)] == pytest.approx([27, 135])


def test_no_car_ever_enters_a_cell_that_is_taken_and_none_overtakes() -> None:
    for road in (e.Road(), e.Road(60, 0.5), e.Road(37, 0.1, 3)):
        order = 0
        for before, after in pairwise(_run(road, 300)):
            assert len(set(after.places)) == road.cars
            gaps = [(b - a) % e.CELLS for a, b in zip(after.places, (*after.places[1:], after.places[0]), strict=True)]
            assert sum(gaps) == e.CELLS
            for v, w, gap in zip(before.speeds, after.speeds, e._gaps(before.places), strict=True):
                most = min(v + 1, road.top, gap)
                assert w in (most, max(0, most - 1))
                order += w < most
        assert order > 0


def test_where_nobody_dawdles_everybody_shares_the_free_cells() -> None:
    for cars in (5, 17, 20, 24, 40, 60):
        run = e.long_run(e.Road(cars, 0.0), 600)
        assert run.speed_kmh == pytest.approx(e.calm_speed_kmh(cars, 5))
    assert e.calm_speed_kmh(20, 5) == pytest.approx(135)
    assert [e.calm_cars(top) for top in range(1, 6)] == [60, 40, 30, 24, 20]
    # Five free cells ahead and its own: 45 m of road a car.
    assert (5 + 1) * e.CELL_M == 45 and 900 / 45 == 20


def test_a_single_stop_goes_through_twenty_cars_once_and_has_faded() -> None:
    run = _run(e.Road(20, 0.0), 200, brakes=0)
    stood = [traffic.speeds.index(0) for traffic in run if 0 in traffic.speeds]
    # One after the other, each time the car behind, until the whole ring has stood once.
    assert stood == [0, *range(19, 0, -1)]
    assert set(run[-1].speeds) == {5}
    # The same at every top speed: a ring that is just full enough calms down again.
    for top in range(1, 6):
        assert set(_run(e.Road(e.calm_cars(top), 0.0, top), 300, brakes=0)[-1].speeds) == {top}
    # With fifteen the gaps are larger: nobody else has to stop.
    assert [t.speeds.count(0) for t in _run(e.Road(15, 0.0), 200, brakes=0)].count(1) == 1


def test_with_a_few_cars_more_the_stop_never_ends_and_runs_backwards_a_cell_a_second() -> None:
    for cars in (23, 24, 30):
        run = _run(e.Road(cars, 0.0), 900, brakes=0)
        assert all(traffic.speeds.count(0) == 1 for traffic in run[1:])
    at = [traffic.places[traffic.speeds.index(0)] for traffic in _run(e.Road(24, 0.0), 300, brakes=0)[1:]]
    assert all((before - after) % e.CELLS == 1 for before, after in pairwise(at))
    # Without the stop, the same 24 cars drive on evenly.
    assert all(set(traffic.speeds) == {4} for traffic in _run(e.Road(24, 0.0), 300)[1:])


def test_with_dawdling_the_same_twenty_cars_jam_by_themselves() -> None:
    run = _run(e.Road(), 600)
    first = next(traffic.second for traffic in run if 0 in traffic.speeds)
    assert first == 19
    assert max(traffic.speeds.count(0) for traffic in run) >= 7
    # Whatever the seed: somebody stands within two minutes.
    for seed in range(40):
        assert any(0 in traffic.speeds for traffic in _run(e.Road(), 120, seed=seed))


def test_the_long_run_is_the_one_the_page_names() -> None:
    run = {cars: e.long_run(e.Road(cars)) for cars in (10, 20, 40)}
    assert [round(run[cars].speed_kmh) for cars in (10, 20, 40)] == [126, 73, 31]
    assert [round(run[cars].standing) for cars in (10, 20, 40)] == [0, 4, 18]
    # Twice as many cars bring hardly more through, four times as many fewer.
    assert [round(run[cars].per_hour, -2) for cars in (10, 20, 40)] == [1400, 1600, 1400]
    assert run[40].per_hour < run[10].per_hour < run[20].per_hour
    assert e.calm_speed_kmh(20, 5) / 27 * 20 / 120 * 3600 == pytest.approx(3000)


def test_the_most_cars_get_through_with_about_fifteen_on_the_ring() -> None:
    curve = dict(e.flow_curve(0.3, 5))
    assert list(curve) == list(range(6, 61, 3))
    assert max(curve, key=lambda cars: curve[cars]) == 15
    assert curve[60] < 0.6 * curve[15]
    calm = dict(e.flow_curve(0.0, 5))
    for cars, per_hour in calm.items():
        assert per_hour == pytest.approx(min(5 * cars / 120, 1 - cars / 120) * 3600)


def test_a_lower_top_speed_calms_the_road_and_hardly_costs_time() -> None:
    fast, slow = e.long_run(e.Road(24)), e.long_run(e.Road(24, top=3))
    assert round(3 * e.KMH_PER_CELL) == 81
    assert (round(fast.speed_kmh), round(slow.speed_kmh)) == (60, 57)
    assert (round(fast.standing, 1), round(slow.standing, 1)) == (6.6, 2.3)
    # Faster it gets with fewer cars, or with less dawdling.
    for road in (e.Road(20), e.Road(24, 0.2)):
        assert e.long_run(road).speed_kmh > fast.speed_kmh + 5


def test_the_front_of_a_jam_runs_backwards_as_its_first_car_gets_away() -> None:
    for dawdle, kmh in ((0.5, 13.5), (0.3, 18.9), (0.0, 27.0)):
        assert e.jam_kmh(dawdle) == pytest.approx(kmh)
        # Sixty cars bumper to bumper: how many of them have left after forty seconds.
        left, runs = 0, 200 if dawdle else 1
        for seed in range(runs):
            traffic = e.Traffic(0, tuple(range(60)), (0,) * 60)
            for _ in range(40):
                traffic = e.step(e.Road(60, dawdle), traffic, seed)
            left += sum(place != k for k, place in enumerate(traffic.places))
        assert left / runs / 40 * e.KMH_PER_CELL == pytest.approx(kmh, rel=0.02)
    assert e.jam_kmh(0.5) < FREEWAY_JAM_KMH < e.jam_kmh(0.3) < REAL_JAM_KMH


def test_at_one_cell_a_second_the_flow_is_the_exact_one() -> None:
    for cars, dawdle in ((30, 0.3), (60, 0.2), (45, 0.5)):
        per_hour = e.long_run(e.Road(cars, dawdle, 1)).per_hour
        assert per_hour == pytest.approx(e.exact_per_hour(cars / 120, dawdle), rel=0.02)
    # Without chance a triangle: as many get through as there are cars, or free cells.
    assert e.exact_per_hour(0.25, 0) == pytest.approx(900) and e.exact_per_hour(0.75, 0) == pytest.approx(900)


def test_the_real_ring_and_the_freeways_are_as_the_page_tells() -> None:
    assert (REAL_CARS, REAL_RING_M, REAL_SPEED_KMH, REAL_JAM_CARS) == (22, 230, 30, 5)
    assert round(REAL_RING_M / REAL_CARS, 1) == 10.5
    # The model's flow is too small by nearly half, as its authors say.
    assert round(NASCH_MOST_PER_S * 3600, -1) == 1150 and 1150 / FREEWAY_CARS_H < 0.6


def test_a_real_car_needs_far_more_than_the_room_the_model_gives_it() -> None:
    # 37.5 m are one second at 135 km/h. A second to react, then braking as hard as gravity pulls.
    speed = 135 / 3.6
    assert speed == pytest.approx(37.5) and speed + speed**2 / (2 * 9.81) > 2.5 * 37.5


def test_the_engine_refuses_what_is_no_road() -> None:
    for cars in (4, 61, True, 20.5):
        with pytest.raises(ValueError, match="the cars are 5 to 60"):
            e.Road(cars)  # type: ignore[arg-type]
    for dawdle in (-0.1, 0.6, math.nan):
        with pytest.raises(ValueError, match="the chance to dawdle"):
            e.Road(dawdle=dawdle)
    for top in (0, 6, 2.5):
        with pytest.raises(ValueError, match="the top speed is 1 to 5"):
            e.Road(top=top)  # type: ignore[arg-type]
    first = e.start(e.Road())
    with pytest.raises(ValueError, match="another road's"):
        e.step(e.Road(21), first, 1)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="a whole number of 32 bits"):
            e.step(e.Road(), first, seed)
    for seconds in (0, 6001):
        with pytest.raises(ValueError, match="1 to 6000 seconds"):
            e.long_run(e.Road(), seconds)
    with pytest.raises(ValueError, match="are shares"):
        e.exact_per_hour(1.2, 0.5)


def test_the_checks_hold_and_none_is_measured_against_the_engine_itself() -> None:
    results = {r.key: r for r in checks.results("jam")}
    assert list(results) == ["edge", "crowded", "coasting", "exact", "stop", "ring"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in results.values())
    assert results["exact"].expected == pytest.approx(527.2, abs=0.05)
