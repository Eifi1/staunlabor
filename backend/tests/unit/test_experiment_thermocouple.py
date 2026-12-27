"""The thermocouple's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the voltages of both pairs at 1000 °C, the reading
without the cold end and with its degrees added instead of its voltage, the slopes, the valve's 25 mV, the tolerance
classes; NIST's printed tables against the functions; the integral along the wire; the refusals; the checks' figures.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import thermocouple as wires
from staunlabor.domain.experiments import thermocouple_figures as figures

pytestmark = pytest.mark.unit

#: NIST's printed tables, °C and mV.
TABLE_K = {0: 0.0, 10: 0.397, 20: 0.798, 50: 2.023, 100: 4.096, 500: 20.644, 900: 37.326, 1000: 41.276, 1300: 52.410}
TABLE_S = {0: 0.0, 10: 0.055, 20: 0.113, 50: 0.299, 100: 0.646, 500: 4.233, 900: 8.449, 1000: 9.587, 1300: 13.159}
#: Wikipedia's "Thermocouple": the voltage of a pilot flame's pair with nothing connected, mV; type K's tolerance
#: classes above 375 and 333 °C, as shares of the temperature.
PILOT_MV = 25.0
CLASS_ONE, CLASS_TWO = 0.004, 0.0075
#: Wikipedia's "Alumel": about so many per cent of each.
ALUMEL_PCT = {"nickel": 95, "aluminium": 2, "manganese": 2, "silicon": 1}


def at(pair: str, hot: float = 1000.0, cold: float = 20.0) -> wires.CoupleFigures:
    return figures(wires.Couple(pair, hot, cold))


def test_the_page_starts_at_1000_degrees_with_the_nickel_pair_and_a_room_at_20():
    assert wires.Couple() == wires.Couple("k", 1000, 20)


@pytest.mark.parametrize(("pair", "printed"), [("k", TABLE_K), ("s", TABLE_S)])
def test_the_functions_give_nist_s_printed_tables(pair: str, printed: dict[int, float]):
    for t, mv in printed.items():
        assert wires.table(pair, t)[0] == pytest.approx(mv, abs=0.00051), t


def test_at_1000_degrees_one_pair_gives_40_48_mv_and_the_other_9_47():
    k, s = at("k"), at("s")
    assert f"{k.volts_mv:.2f} {s.volts_mv:.2f}" == "40.48 9.47"
    assert f"{k.cold_mv:.2f} {k.hot_mv:.2f}" == "0.80 41.28"
    assert f"{k.slope_uv:.0f} {s.slope_uv:.1f}" == "39 11.5"
    assert f"{at('s', 50).slope_uv:.1f}" == "6.5"


def test_without_the_cold_end_the_nickel_pair_reads_20_degrees_too_little():
    k = at("k")
    assert f"{k.uncorrected_c:.1f} {1000 - (k.uncorrected_c or 0):.1f}" == "979.6 20.4"
    assert k.read_c == pytest.approx(1000, abs=1e-9)
    # Whatever is set, a cold end above 0 °C forgotten makes the reading too low.
    for pair in ("k", "s"):
        for hot in range(50, 1301, 50):
            for cold in (1, 20, 50):
                f = at(pair, hot, cold)
                assert (f.uncorrected_c or 0) < hot - 0.4
                assert f.read_c == pytest.approx(hot, abs=1e-8)
    # At 0 °C there is nothing to forget.
    assert at("k", 1000, 0).uncorrected_c == pytest.approx(1000, abs=1e-6)


def test_the_same_1000_degrees_from_three_cold_ends():
    parts = [(at("k", 1000, cold).volts_mv, at("k", 1000, cold).cold_mv) for cold in (0, 20, 50)]
    assert [f"{v:.2f} {c:.2f}" for v, c in parts] == ["41.28 0.00", "40.48 0.80", "39.25 2.02"]
    assert all(v + c == pytest.approx(41.2756, abs=1e-4) for v, c in parts)


def test_adding_degrees_instead_of_millivolts_goes_wrong_by_24_on_the_platinum_pair():
    s = at("s", 1000, 50)
    assert f"{s.volts_mv:.3f} {s.uncorrected_c:.0f} {s.added_c:.0f}" == "9.288 974 1024"
    # On the nickel pair, whose curve is nearly straight, hardly.
    assert f"{at('k', 1000, 50).added_c:.0f}" == "998"


def test_the_same_wire_twice_gives_nothing():
    f = at("same", 1300, 0)
    assert f.volts_mv == f.cold_mv == f.hot_mv == f.slope_uv == 0
    assert f.uncorrected_c is f.added_c is f.read_c is None


def test_two_ends_equally_warm_give_nothing():
    for pair in ("k", "s"):
        f = at(pair, 50, 50)
        assert f.volts_mv == 0 and f.uncorrected_c == pytest.approx(0, abs=1e-9)
        assert f.read_c == pytest.approx(50, abs=1e-9)


@pytest.mark.parametrize("pair", ["k", "s"])
def test_the_voltage_is_the_slope_summed_along_the_wire(pair: str):
    # Simpson's rule over 20 to 1000 °C; the two pieces of type S meet above.
    n = 2000
    step = 980 / n
    weights = [1 if i in (0, n) else 4 if i % 2 else 2 for i in range(n + 1)]
    total = step / 3 * sum(w * wires.table(pair, 20 + i * step)[1] for i, w in enumerate(weights))
    assert total == pytest.approx(at(pair).volts_mv, rel=1e-9)


def test_the_curves_rise_all_the_way_and_the_two_pieces_of_type_s_meet():
    for pair in ("k", "s"):
        run = [wires.table(pair, t)[0] for t in range(1301)]
        assert all(b > a for a, b in pairwise(run))
    assert wires.S_SPLIT_C == 1064.18 and len(wires.K_MV) == 10 and wires.HALVINGS == 60
    below, above = wires.table("s", 1064.18)[0], wires.table("s", 1064.1800001)[0]
    assert below == pytest.approx(above, abs=1e-5)
    # The small bell curve of type K has its middle at 127 °C.
    assert f"{wires.K_BELL[2]:.0f}" == "127"


def test_the_wire_called_nickel_is_95_per_cent_nickel():
    assert sum(ALUMEL_PCT.values()) == 100 and ALUMEL_PCT["nickel"] == 95


def test_a_pilot_flame_s_25_mv_take_about_620_degrees_with_this_pair():
    low, high = at("k", 621).volts_mv, at("k", 622).volts_mv
    assert low < PILOT_MV < high


def test_the_tolerance_classes_allow_4_and_7_5_degrees_at_1000():
    assert CLASS_ONE * 1000 == 4 and CLASS_TWO * 1000 == 7.5


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"pair": "j"}, "one of k, s, same"),
        ({"hot_c": 49}, "hot end, °C, is 50 to 1300"),
        ({"hot_c": 1301}, "hot end, °C, is 50 to 1300"),
        ({"hot_c": math.nan}, "hot end, °C, is 50 to 1300"),
        ({"cold_c": -1}, "cold end, °C, is 0 to 50"),
        ({"cold_c": 51}, "cold end, °C, is 0 to 50"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        wires.Couple(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("thermocouple")}
    assert set(found) == {"table_k", "table_s", "cold_end", "forgotten", "sensitivity", "slope"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['table_k'].measured:.4f} {found['table_s'].measured:.4f}" == "41.2756 9.5871"
    assert f"{found['cold_end'].expected:.3f} {found['cold_end'].measured:.4f}" == "40.478 40.4775"
    assert f"{found['forgotten'].expected:.1f} {found['forgotten'].measured:.1f}" == "974.0 974.0"
    assert f"{found['sensitivity'].expected:.1f} {found['sensitivity'].measured:.3f}" == "4.1 4.096"
    assert f"{found['slope'].expected:.2f} {found['slope'].measured:.2f}" == "39.00 38.98"
    # The steps written out.
    assert f"{9.587 - 0.299:.3f} {41.665 - 40.885:.3f}" == "9.288 0.780"
