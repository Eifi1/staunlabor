"""The heat pump (the page ``heatpump``): every figure its texts state.

The WPZ's table is written out here as printed, so that the medians the engine
keeps can be taken again.
"""

from __future__ import annotations

import itertools
import math
import statistics

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heat_pump as h
from staunlabor.domain.experiments.heat_pump import Machine, figures, limit, performance, pressure_bar

#: WPZ, "Prüfresultate Luft/Wasser-Wärmepumpen", 29.05.2026, pages 13 to 16 (EN 14511:2011 and 2013): the
#: coefficients of performance at the points of ``MEASURED``, in the table's order; None where it has a dash.
WPZ = (
    (4.1, 3.6, 3.2, 2.9, 2.1, 3.0, 2.6, 1.9),
    (5.2, 4.8, 3.8, 2.9, 2.2, 3.6, 2.9, 1.3),
    (4.5, 4.3, 3.4, 2.6, 2.1, 3.4, 2.8, 1.9),
    (4.3, 4.1, 3.2, 2.3, 1.7, 3.1, 2.3, None),
    (4.0, 3.7, 3.1, 2.3, 1.7, 2.9, None, None),
    (5.1, 4.8, 4.0, 3.0, 2.3, 3.5, 2.8, 1.9),
    (4.8, 4.6, 3.9, 2.9, 2.3, 3.5, 2.8, 2.1),
    (3.9, 3.7, 3.2, 2.2, None, None, None, None),
    (3.9, 3.7, 3.4, 2.9, 2.4, 3.2, 2.7, 1.9),
    (5.3, 5.0, 4.1, 2.6, 2.0, 3.8, 2.9, 1.9),
    (4.1, 4.2, 3.1, 2.4, 2.0, 3.2, 2.7, None),
    (4.4, 4.0, 3.2, 2.7, 2.3, 3.5, 2.9, None),
    (5.1, 4.8, 4.1, 3.2, 2.4, 3.7, 3.0, 2.0),
    (4.4, 4.0, 3.5, 3.2, 2.7, 3.4, 3.1, 2.4),
    (5.0, 4.8, 3.5, 3.5, 2.9, 3.9, 3.2, 2.4),
    (4.6, 4.4, 3.6, 2.9, 2.5, 3.6, 3.0, 2.0),
    (4.2, 3.9, 3.4, 3.0, 2.5, 3.2, 2.8, 2.2),
    (4.3, 4.0, 3.4, 2.9, 2.3, 3.3, 2.7, None),
    (4.1, 4.2, 3.1, 2.4, 2.0, 3.2, 2.7, None),
    (4.4, 4.0, 3.2, 2.7, 2.3, 3.5, 2.9, None),
    (4.5, 4.7, 3.3, 2.9, 2.5, 3.7, 2.9, 1.9),
    (4.6, 4.9, 3.4, 2.8, 2.5, 3.8, 3.0, 2.0),
    (4.5, 4.2, 3.2, 2.4, 2.0, 3.1, 2.7, 1.8),
    (4.1, 3.7, 3.2, 2.4, 2.1, 3.1, 2.6, 1.7),
    (4.7, 4.3, 3.2, 2.4, 1.8, 3.3, 2.2, None),
    (5.1, 5.0, 4.4, 3.6, 3.0, 4.1, 2.8, 2.6),
    (4.3, 4.2, 3.7, 2.8, 2.4, 3.2, 2.7, 2.0),
    (5.1, 4.7, 3.6, 2.7, 2.3, 3.5, 2.7, 2.0),
)

FROST = Machine()
RADIATORS = Machine(warm_c=55.0)
FRIDGE = Machine(place="fridge", cold_c=4.0)


def test_the_medians_are_the_table_s_two_machines_that_stand_in_it_twice_counted_once() -> None:
    machines = list(dict.fromkeys(WPZ))
    assert len(WPZ) == 28
    assert len(machines) == 26
    for k, (_, _, median) in enumerate(h.MEASURED):
        values = [row[k] for row in machines if row[k] is not None]
        assert 19 <= len(values) <= 26
        assert statistics.median(values) == pytest.approx(median, abs=1e-9)
    # A machine for itself differs: 2.2 to 3.6 in the frost with a floor heating.
    frost = [row[3] for row in machines if row[3] is not None]
    assert (min(frost), max(frost), len(frost)) == (2.2, 3.6, 26)


def test_one_share_does_for_all_eight_points_within_8_per_cent() -> None:
    shares = [median / limit(cold, warm) for cold, warm, median in h.MEASURED]
    assert round(min(shares), 2) == 0.36
    assert round(max(shares), 2) == 0.41
    assert statistics.mean(shares) == pytest.approx(h.SHARE, abs=0.005)
    off = [performance(Machine(cold_c=c, warm_c=w)) / median - 1 for c, w, median in h.MEASURED]
    assert max(map(abs, off)) == pytest.approx(0.072, abs=0.001)
    # Between the refrigerant's own temperatures, 5 K further apart at each end, the share is higher.
    inner = [m / limit(c - h.APPROACH_K, w + h.APPROACH_K) for c, w, m in h.MEASURED]
    assert (round(min(inner), 2), round(max(inner), 2)) == (0.43, 0.52)


def test_a_kilowatt_hour_brings_2_79_into_the_house_on_a_frosty_day() -> None:
    f = figures(FROST)
    assert f.lift_k == 42
    assert f.limit == pytest.approx(7.34, abs=0.005)
    assert f.cop == pytest.approx(2.79, abs=0.005)
    assert f.drawn_kwh == pytest.approx(1.79, abs=0.005)
    assert f.gain_kwh == f.back_kwh == f.cop
    # The air of -7 °C is at 266 K, 86 per cent of the water's 308 K.
    assert pytest.approx(266.15) == h.ZERO_K - 7
    assert pytest.approx(0.86, abs=0.005) == (h.ZERO_K - 7) / (h.ZERO_K + 35)


def test_the_height_costs_ten_kilowatt_hours_of_heat_take_3_6_or_5_0_of_electricity() -> None:
    floor, radiators = figures(FROST), figures(RADIATORS)
    assert h.HEAT_KWH == 10
    assert floor.electricity_kwh == pytest.approx(3.6, abs=0.05)
    assert radiators.electricity_kwh == pytest.approx(5.0, abs=0.05)
    assert radiators.cop == pytest.approx(2.01, abs=0.005)
    assert (floor.lift_k, radiators.lift_k) == (42, 62)
    # 39 per cent more for the same heat, whatever the share.
    assert radiators.electricity_kwh / floor.electricity_kwh == pytest.approx(1.39, abs=0.005)
    assert limit(-7, 35) / limit(-7, 55) == pytest.approx(1.39, abs=0.005)
    # On a mild day, 7 °C, the floor heating gets 4.2.
    assert performance(Machine(cold_c=7.0)) == pytest.approx(4.2, abs=0.05)


def test_propane_boils_at_minus_12_under_3_2_bar_and_condenses_at_40_under_13_7() -> None:
    f = figures(FROST)
    assert (f.boils_c, f.condenses_c) == (-12, 40)
    assert f.low_bar == pytest.approx(3.23, abs=0.005)
    assert f.high_bar == pytest.approx(13.7, abs=0.05)
    assert f.squeeze == pytest.approx(4.2, abs=0.05)
    # Radiators ask for 21.2 bar.
    assert figures(RADIATORS).high_bar == pytest.approx(21.2, abs=0.05)
    assert figures(RADIATORS).squeeze == pytest.approx(6.6, abs=0.05)


def test_the_pressure_goes_through_the_table_and_rises_all_the_way() -> None:
    for k, bar in enumerate(h.PROPANE_BAR):
        assert pressure_bar(h.PROPANE_FROM_C + k * h.PROPANE_STEP_C) == pytest.approx(bar, rel=1e-12)
    fine = [pressure_bar(-30 + 0.5 * k) for k in range(211)]
    assert all(a < b for a, b in itertools.pairwise(fine))


def test_a_fridge_leaves_its_electricity_in_the_kitchen_whatever_it_reaches() -> None:
    f = figures(FRIDGE)
    assert f.cop == pytest.approx(3.78, abs=0.005)
    assert f.drawn_kwh == f.back_kwh == pytest.approx(2.78, abs=0.005)
    for share in (0.3, 0.38, 1.0):
        for cold in (-20.0, 4.0, 15.0):
            m = Machine(place="fridge", cold_c=cold, share=share)
            assert figures(m).gain_kwh == pytest.approx(1, rel=1e-12)


def test_a_machine_never_gives_less_than_a_heating_rod_nor_makes_heat_from_nothing() -> None:
    for cold in (h.COLD_LEAST, -7.0, h.COLD_MOST):
        for warm in (h.WARM_LEAST, 45.0, h.WARM_MOST):
            for share in (h.SHARE_LEAST, h.SHARE, 1.0):
                f = figures(Machine(cold_c=cold, warm_c=warm, share=share))
                assert f.cop > 1
                assert f.cop == pytest.approx(f.drawn_kwh + 1)
                # The second law: what leaves warm carries at least the entropy that came in cold.
                assert f.cop / (warm + h.ZERO_K) >= f.drawn_kwh / (cold + h.ZERO_K) - 1e-12


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("heatpump")}
    assert len(found) == 6
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["textbook"].measured == pytest.approx(8.804, abs=0.0005)
    assert found["frost"].deviation == pytest.approx(0.022, abs=0.0005)
    assert found["radiators"].measured == pytest.approx(2.60, abs=0.005)
    assert found["radiators"].deviation == pytest.approx(0.072, abs=0.0005)
    assert found["boils"].measured == pytest.approx(3.2297, abs=5e-5)
    assert found["condenses"].measured == pytest.approx(14.667, abs=5e-4)
    assert found["kitchen"].measured == pytest.approx(1)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"place": "igloo"}, "warms a house or is a fridge"),
        ({"cold_c": -26.0}, "the cold side"),
        ({"cold_c": math.nan}, "the cold side"),
        ({"warm_c": 71.0}, "the warm side"),
        ({"share": 0.29}, "of the limit"),
        ({"share": 1.01}, "of the limit"),
    ],
)
def test_it_refuses_a_machine_out_of_bounds(change: dict, message: str) -> None:
    with pytest.raises(ValueError, match=message):
        Machine(**change)


def test_it_refuses_heat_that_runs_downhill_and_a_pressure_off_the_table() -> None:
    with pytest.raises(ValueError, match="warmer than the cold"):
        limit(20, 20)
    for celsius in (-31.0, 76.0, math.inf):
        with pytest.raises(ValueError, match="tabulated"):
            pressure_bar(celsius)
