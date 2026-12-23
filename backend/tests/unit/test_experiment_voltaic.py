"""The lemon battery's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: a lemon's rounded
0.9 V and the measured 0.91 V beside the table's 1.10 V, zinc and nickel's 0.93 V
beside 0.50 V; the inner resistance of 1727 Ω from 0.9 V open and 0.33 V across
1000 Ω; 0.04 mA through the red diode with two lemons and 0.20 mA with three, below
the 1 mA to 20 mA such diodes are built for; four lemons for the white one; at most
0.53 mA and 0.12 mW from this lemon, a torch bulb's 500 mA and 1.19 W and the 9841
lemons it would take; 0.25 mg of zinc an hour and 5.9 mg and 2.2 mL of hydrogen a
day; 29 mV for a tenfold of dissolved zinc against the measured 30 ± 2 mV; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import voltaic_cell as cell
from staunlabor.domain.experiments import voltaic_figures

pytestmark = pytest.mark.unit

PAGE = cell.Battery()
CASES = Path(__file__).parents[3] / "frontend/src/features/experiments/simulate/engine-cases.json"


def test_one_lemon_with_zinc_and_copper_shows_0_91_v_not_the_table_s_1_10_v():
    f = voltaic_figures(PAGE)
    assert f.negative == "zinc"
    assert f"{f.cell_v:.1f}" == "0.9" and f"{f.cell_v:.2f}" == "0.91" and f.cell_v == 0.914
    assert f"{f.table_v:.2f}" == "1.10"
    assert f"{cell.STANDARD_V['zinc']:.2f}" == "-0.76" and f"{cell.STANDARD_V['copper']:.2f}" == "0.34"


def test_zinc_and_nickel_read_more_than_the_table_has_for_them():
    assert f"{cell.measured_v('zinc', 'nickel'):.2f}" == "0.93"
    assert f"{cell.table_v('zinc', 'nickel'):.2f}" == "0.50"


def test_which_plate_stands_left_changes_neither_the_voltage_nor_the_one_that_dissolves():
    for left, right in itertools.combinations(cell.METALS, 2):
        assert cell.measured_v(left, right) == cell.measured_v(right, left) > 0
        assert cell.table_v(left, right) == cell.table_v(right, left)
        assert cell.negative(left, right) == cell.negative(right, left)
    # Zinc is the one that dissolves beside any of the others, copper beside none.
    assert {cell.negative("zinc", m) for m in ("iron", "nickel", "copper")} == {"zinc"}
    assert "copper" not in {cell.negative("copper", m) for m in ("zinc", "iron", "nickel")}


def test_two_plates_of_one_metal_give_nothing():
    for metal in cell.METALS:
        f = voltaic_figures(cell.Battery(left=metal, right=metal, lemons=12, hours=5.0))
        assert f.negative is None and f.needed is None and f.bulb_lemons is None and not f.lit
        assert f.cell_v == f.table_v == f.open_v == f.current_a == f.dissolved_kg == f.hydrogen_m3 == 0.0


def test_the_inner_resistance_follows_from_the_two_readings():
    assert (cell.OPEN_V, cell.LOADED_V, cell.LOAD_OHM) == (0.9, 0.33, 1000.0)
    assert round(cell.LOAD_OHM * (cell.OPEN_V / cell.LOADED_V - 1)) == cell.LEMON_OHM == PAGE.resistance_ohm == 1727


def test_the_red_diode_is_dark_on_one_lemon_and_glows_from_two_on():
    assert cell.RED_V == 1.7 and cell.WHITE_V == 3.4
    dark = voltaic_figures(PAGE)
    assert not dark.lit and dark.current_a == 0.0 and dark.needed == 2
    two = voltaic_figures(cell.Battery(lemons=2))
    three = voltaic_figures(cell.Battery(lemons=3))
    assert two.lit and f"{two.current_a * 1000:.2f}" == "0.04"
    assert three.lit and f"{three.current_a * 1000:.2f}" == "0.20"
    assert three.lamp_v == pytest.approx(1.7, rel=1e-12)
    # Common diodes are built for 1 mA to over 20 mA: any row stays below.
    assert three.most_a < 0.001
    assert voltaic_figures(cell.Battery(lamp="white")).needed == 4


def test_the_fewest_lemons_is_the_first_row_with_a_current():
    for left, right in itertools.combinations(cell.METALS, 2):
        for lamp in ("red", "white"):
            b = cell.Battery(left=left, right=right, lamp=lamp)
            needed = cell.lemons_needed(b)
            assert needed is not None
            assert cell.current_a(b, needed) > 0
            assert needed == 1 or cell.current_a(b, needed - 1) == 0


def test_the_current_answers_kirchhoff_s_loop():
    for lamp, lemons in itertools.product(cell.LAMPS, (1, 3, 12)):
        b = cell.Battery(lamp=lamp, lemons=lemons)
        f = voltaic_figures(b)
        if f.current_a > 0:
            around = f.open_v - f.current_a * (lemons * b.resistance_ohm + cell.load_ohm(lamp)) - cell.drop_v(lamp)
            assert around == pytest.approx(0.0, abs=1e-12)


def test_each_further_lemon_adds_less_and_no_row_passes_0_53_ma():
    f = voltaic_figures(PAGE)
    assert f"{f.most_a * 1000:.2f}" == "0.53"
    row = [cell.current_a(PAGE, n) for n in range(2, cell.MOST_LEMONS + 1)]
    gains = [b - a for a, b in itertools.pairwise(row)]
    assert all(g > 0 for g in gains) and all(b < a for a, b in itertools.pairwise(gains))
    assert row[-1] < f.most_a


def test_one_lemon_gives_at_most_0_12_mw_so_a_torch_bulb_takes_9841():
    """The most power, sought over the load, is ``E²/(4r)`` at a load of ``r``."""
    e, r = 0.914, cell.LEMON_OHM
    power = {load: (e / (r + load)) ** 2 * load for load in range(100, 10_000)}
    best = max(power, key=power.__getitem__)
    assert best == 1727
    assert power[best] == pytest.approx(e * e / (4 * r), rel=1e-12)
    assert f"{power[best] * 1000:.2f}" == "0.12"
    assert cell.BULB_A * 1000 == 500 and f"{cell.BULB_V * cell.BULB_A:.2f}" == "1.19"
    f = voltaic_figures(cell.Battery(lamp="bulb", lemons=12))
    assert f.bulb_lemons == 9841 and not f.lit
    assert f"{f.current_a * 1000:.2f}" == "0.53"
    # One row of a hundred does not light it either.
    assert not voltaic_figures(cell.Battery(lamp="bulb", lemons=100)).lit


def test_no_slider_setting_lights_the_bulb():
    for metal in ("iron", "nickel", "copper"):
        b = cell.Battery(right=metal, lamp="bulb", lemons=100, resistance_ohm=cell.LEAST_OHM)
        assert voltaic_figures(b).current_a < cell.BULB_A


def test_the_diode_dissolves_a_quarter_milligram_an_hour_and_5_9_mg_a_day():
    hour = voltaic_figures(cell.Battery(lemons=3, hours=1.0))
    day = voltaic_figures(cell.Battery(lemons=3, hours=24.0))
    assert f"{hour.dissolved_kg * 1e6:.2f}" == "0.25"
    assert f"{day.dissolved_kg * 1e6:.1f}" == "5.9"
    assert f"{day.hydrogen_m3 * 1e6:.1f}" == "2.2"
    assert day.dissolved_kg == pytest.approx(24 * hour.dissolved_kg, rel=1e-12)
    # Two electrons for every atom, and an atom for every molecule of gas.
    atoms = day.dissolved_kg * 1000 / cell.MOLAR_G["zinc"]
    assert atoms * 2 * cell.FARADAY_C_MOL == pytest.approx(day.electrons_s * cell.ELECTRON_C * 86_400, rel=1e-12)
    assert day.hydrogen_m3 == pytest.approx(
        atoms * cell.GAS_J_MOL_K * cell.STANDARD_K / cell.ATMOSPHERE_PA,
        rel=1e-12,
    )


def test_a_tenfold_of_dissolved_zinc_costs_29_mv_and_30_were_measured():
    assert f"{cell.MEASURED_K - 273.15:.2f}" == "21.00"
    assert f"{cell.shift_v(1.0) * 1000:.0f}" == "-29"
    slope, error = cell.MEASURED_SLOPES_V[0]
    assert (slope, error) == (-0.0130, 0.0008)
    assert f"{slope * math.log(10) * 1000:.0f}" == "-30" and f"{error * math.log(10) * 1000:.0f}" == "2"
    # Nernst's slope lies within the error of the zinc sulfate's, not quite within the zinc chloride's.
    nernst = cell.shift_v(1.0) / math.log(10)
    chloride, its_error = cell.MEASURED_SLOPES_V[1]
    assert abs(nernst - slope) < error and its_error < abs(nernst - chloride) < 1.2 * its_error


def test_the_constants_in_the_legends_are_the_engine_s():
    assert f"{cell.GAS_J_MOL_K:.3f}" == "8.314" and f"{cell.FARADAY_C_MOL:.0f}" == "96485"
    assert cell.MOLAR_G["zinc"] == 65.38
    assert f"{cell.STANDARD_K - 273.15:.2f}" == "25.00" and f"{cell.ATMOSPHERE_PA / 100:.0f}" == "1013"
    assert cell.MOST_HOURS == 24.0


def test_it_refuses_what_no_row_of_lemons_can_be():
    for bad in ({"left": "lead"}, {"right": "gold"}):
        with pytest.raises(ValueError, match="a plate is one of"):
            cell.Battery(**bad)
    for lemons in (0, 101, 2.5, True):
        with pytest.raises(ValueError, match="whole lemons"):
            cell.Battery(lemons=lemons)  # type: ignore[arg-type]
    for ohm in (99.0, 10_001.0, math.nan):
        with pytest.raises(ValueError, match="ohms"):
            cell.Battery(resistance_ohm=ohm)
    with pytest.raises(ValueError, match="the lamp is one of"):
        cell.Battery(lamp="motor")
    for hours in (-1.0, 24.5, math.inf):
        with pytest.raises(ValueError, match="hours"):
            cell.Battery(hours=hours)
    with pytest.raises(ValueError, match="finite factor"):
        cell.shift_v(math.inf)


def test_the_browser_s_cases_reach_every_answer_of_the_page():
    shown = [b["figures"] for b in json.loads(CASES.read_text())["voltaic"]["batteries"]]
    lamps = {b["battery"]["lamp"] for b in json.loads(CASES.read_text())["voltaic"]["batteries"]}
    assert lamps == set(cell.LAMPS)
    assert {f["lit"] for f in shown} == {True, False}
    assert None in {f["negative"] for f in shown} and "zinc" in {f["negative"] for f in shown}
    assert {f["needed"] is None for f in shown} == {True, False}
    assert {f["dissolved_kg"] == 0 for f in shown} == {True, False}


def test_the_six_checks_hold():
    found = results("voltaic")
    assert [r.key for r in found] == ["daniell", "loaded", "slope", "three", "zinc", "bulb"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("voltaic")}
    assert f"{found['daniell'].expected:.4f}" == "1.1018"
    assert found["loaded"].expected == 0.33 and f"{found['loaded'].measured:.3f}" == "0.335"
    assert found["loaded"].tolerance == 0.02
    assert found["slope"].expected == -0.0130 and f"{found['slope'].measured:.4f}" == "-0.0127"
    assert f"{100 * found['slope'].tolerance:.0f}" == "6"
    assert f"{found['three'].expected:.4f}" == "0.2011" and found["three"].setting["lemons"] == 3.0
    assert f"{found['zinc'].expected:.3f}" == "5.887" and found["zinc"].setting["hours"] == 24.0
    assert found["bulb"].expected == 9841 and found["bulb"].setting["lamp"] == "bulb"
    assert f"{1000 * 0.914**2 / (4 * 1727):.4f}" == "0.1209"
