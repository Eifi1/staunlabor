"""Cold from nothing but a current (``peltier``): every figure its page states, the closed form against the heat balances
themselves, and what the engine refuses."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import peltier_cooler as e

#: Hebei's data sheet at a hot side of 25 °C: the difference at which its 3 A curve ends without a load, K, and the heat at no
#: difference by its table and by its curve for 6 A, W. The curves are read off by eye.
SHEET_CURVE_3_A_K = 45.0
SHEET_TABLE_W = 50.0
SHEET_CURVE_6_A_W = 56.0


def _figures(current_a: float = 2.0, load_w: float = 10.0, sink_k_w: float = 0.3) -> e.PeltierFigures:
    return e.figures(e.Setup(current_a, load_w, sink_k_w))


def _near(value: float | None, stated: float, digits: int) -> None:
    """The page prints ``stated`` with so many digits after the point."""
    assert value is not None
    assert round(value, digits) == stated


def test_more_current_cools_more_and_then_less() -> None:
    _near(_figures(2.0).cold_c, 6.0, 0)
    _near(_figures(5.1).cold_c, -12.0, 0)
    _near(_figures(10.0).cold_c, 15.0, 0)
    _near(_figures().best_a, 5.1, 1)
    _near(_figures().best_c, -12.0, 0)


def test_the_heat_sink_decides_how_cold_it_gets() -> None:
    _near(_figures(5.1).given_w, 70.0, 0)
    _near(_figures(sink_k_w=0.0).best_c, -29.0, 0)
    _near(_figures(sink_k_w=0.5).best_c, -3.0, 0)
    assert _figures(sink_k_w=0.5).best_a < _figures().best_a < _figures(sink_k_w=0.0).best_a
    # Above 8.7 A the plate is warmer than the room.
    assert _figures(8.6, sink_k_w=0.5).cold_c < e.ROOM_C < _figures(8.7, sink_k_w=0.5).cold_c < 25.5
    # Nothing but a sink at naught keeps the hot side at the room's temperature.
    assert _figures(6.0, sink_k_w=0.0).hot_c == pytest.approx(e.ROOM_C, abs=1e-9)


def test_the_module_is_its_data_sheets() -> None:
    shown = _figures(6.4, 0.0, 0.0)
    _near(shown.hot_c - shown.cold_c, 66.0, 6)
    _near(shown.best_a, 6.4, 6)
    # The voltage is the power over the current.
    _near(shown.drawn_w / 6.4, 14.4, 6)
    _near(e.ALPHA, 0.0483, 4)
    _near(e.OHM, 1.75, 2)
    _near(e.LEAK, 0.544, 3)


def test_it_comes_near_the_data_sheets_curves_which_were_not_put_in() -> None:
    _near(_figures(6.0, 38.2, 0.0).cold_c, 5.0, 1)
    # At 3 A without a load the curve ends at some 45 K, the model at 51.
    apart = 25 - _figures(3.0, 0.0, 0.0).cold_c
    _near(apart, 51.0, 0)
    assert SHEET_CURVE_3_A_K < apart < 1.15 * SHEET_CURVE_3_A_K
    # At no difference: the plate at 25 °C, 55 W at 6 A.
    even = e.ALPHA * 6 * 298.15 - 18 * e.OHM
    _near(even, 55.0, 0)
    assert SHEET_TABLE_W < even < SHEET_CURVE_6_A_W


def test_twice_the_current_lifts_twice_the_heat_and_heats_four_times() -> None:
    once, twice = _figures(2.0), _figures(4.0)
    assert twice.heating_w == pytest.approx(4 * once.heating_w)
    kelvin = (twice.cold_c + 273.15) / (once.cold_c + 273.15)
    assert twice.lifted_w == pytest.approx(2 * once.lifted_w * kelvin)


def test_the_coldest_point_costs_far_more_than_a_gentle_current() -> None:
    cost = e.prices()
    _near(cost.gentle_a, 1.8, 1)
    _near(cost.gentle_lifts_w, 10.5, 1)
    _near(cost.gentle_w, 7.1, 1)
    _near(cost.full_lifts_w, 39.0, 0)
    _near(cost.full_w, 19.9, 1)
    _near(cost.compressor_w, 1.8, 1)
    assert 2.75 < cost.full_w / cost.gentle_w < 2.85
    # A tenth of the ideal machine, and a compressor at 40 per cent about a quarter of the electricity.
    _near(100 * 10 / cost.gentle_w * 20 / 278.15, 10.0, 0)
    _near(cost.compressor_w / cost.gentle_w, 0.25, 2)
    # No other current takes a watt out for less.
    cold = 278.15
    for amps in (1.6, 1.7, 1.75, 1.85, 1.9, 2.0, 3.0):
        heat = e.ALPHA * amps * cold - amps**2 * e.OHM / 2 - e.LEAK * 20
        assert 10 * (e.ALPHA * amps * 20 + amps**2 * e.OHM) / heat > cost.gentle_w
    # The page's own balance at that current puts the plate at 5 °C.
    _near(_figures(cost.gentle_a, cost.gentle_lifts_w, 0.0).cold_c, 5.0, 9)


@pytest.mark.parametrize("current_a", [0.0, 0.1, 2.0, 5.0, 10.0])
@pytest.mark.parametrize("load_w", [0.0, 10.0, 40.0])
@pytest.mark.parametrize("sink_k_w", [0.0, 0.3, 0.5])
def test_the_heat_adds_up_on_both_sides(current_a: float, load_w: float, sink_k_w: float) -> None:
    shown = _figures(current_a, load_w, sink_k_w)
    # What the current lifts out covers the load, half its own heat and what flows back.
    assert shown.lifted_w == pytest.approx(load_w + shown.heating_w + shown.leak_w, abs=1e-9)
    # The hot side gets the load and the electricity, and stands above the room by what the sink allows.
    arrives = e.ALPHA * current_a * (shown.hot_c + e.KELVIN) + shown.heating_w - shown.leak_w
    assert shown.given_w == pytest.approx(arrives, abs=1e-9)
    assert shown.hot_c == pytest.approx(e.ROOM_C + sink_k_w * shown.given_w, abs=1e-9)
    # The drawing's scale of 180 W holds every bar.
    assert shown.lifted_w < 180


def test_the_best_current_is_the_lowest_point_of_the_curve_at_every_setting() -> None:
    for load_w in (0.0, 5.0, 10.0, 25.0, 40.0):
        for sink_k_w in (0.0, 0.1, 0.3, 0.5):
            setup = e.Setup(2.0, load_w, sink_k_w)
            shown = e.figures(setup)
            along = [e.plates(setup, n / 100)[0] for n in range(1001)]
            lowest = min(range(1001), key=along.__getitem__)
            assert abs(lowest / 100 - shown.best_a) <= 0.0051
            assert shown.best_c <= along[lowest] + 1e-9
            # It falls all the way there and rises all the way after: the status lines hold.
            assert all(a > b for a, b in itertools.pairwise(along[: lowest + 1]))
            assert all(a < b for a, b in itertools.pairwise(along[lowest:]))
            # The chart's lowest line is -50 °C.
            assert shown.best_c > -50


def test_without_a_current_the_load_warms_the_plate_and_nothing_is_priced() -> None:
    shown = _figures(0.0)
    assert shown.cop is None and shown.lifted_w == 0 and shown.drawn_w == 0
    assert shown.leak_w == pytest.approx(-10.0)
    assert shown.cold_c > shown.hot_c > e.ROOM_C
    assert _figures(0.0, 0.0).cold_c == pytest.approx(e.ROOM_C)


def test_a_load_at_a_small_current_makes_the_module_a_generator() -> None:
    for amps, load_w, sink in ((0.1, 10.0, 0.3), (0.1, 40.0, 0.3), (1.0, 40.0, 0.3), (0.5, 40.0, 0.5)):
        shown = _figures(amps, load_w, sink)
        assert shown.drawn_w < 0 and shown.cop is None
        # What the status says of it: the plate is the warmer side, warmer than the room, and more current cools it.
        assert shown.cold_c > shown.hot_c and shown.cold_c > e.ROOM_C and amps < shown.best_a
    assert _figures(0.3).drawn_w > 0


def test_a_plate_may_be_warmer_than_the_room_below_the_best_current_and_at_it() -> None:
    assert _figures(0.8).cold_c > e.ROOM_C > _figures(0.9).cold_c
    _near(_figures(load_w=40.0).best_c, 29.0, 0)
    _near(_figures(load_w=40.0, sink_k_w=0.5).best_c, 43.0, 0)


def test_the_solder_melts_only_at_the_sliders_far_end() -> None:
    assert _figures(10.0, 10.0, 0.5).hot_c > e.SOLDER_C > _figures(10.0, 40.0, 0.3).hot_c


def test_what_makes_no_sense_is_refused() -> None:
    for amps in (-0.1, 10.1, math.nan):
        with pytest.raises(ValueError, match="0 to 10 A"):
            e.Setup(current_a=amps)
    for load_w in (-1.0, 41.0, math.nan):
        with pytest.raises(ValueError, match="0 to 40 W"):
            e.Setup(load_w=load_w)
    for sink_k_w in (-0.1, 0.51, math.nan):
        with pytest.raises(ValueError, match=r"0 to 0\.5 K/W"):
            e.Setup(sink_k_w=sink_k_w)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("peltier")}
    assert list(found) == ["largest", "merit", "curve", "share", "loaded", "sink"]
    for r in found.values():
        assert abs(r.deviation) <= r.tolerance, r.key
    _near(found["curve"].measured, 38.2, 1)
    _near(found["loaded"].expected, 43.0, 1)
    _near(found["sink"].expected, 34.4, 1)
    # What the derivation of the last case names.
    _near(_figures(3.0).given_w, 31.4, 1)
    _near(_figures(3.0).hot_c - e.ROOM_C, 9.4, 1)
