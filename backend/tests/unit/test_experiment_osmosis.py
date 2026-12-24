"""The osmosis engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: the egg of 75.5 g at
110 g after a day and at 178 % after two, and a third of another experiment's pace; its
0.24 mol/L and 5.9 bar, a water column of 60 m; 7, 44 and 83 g of salt, glucose and
sugar as strong as its white; the red blood cell keeping 97 % in 9 g of salt, a ball at
1.45, burst after 0.5 s in water, its limit at 4.6 g; the leaf cell's 4.3 bar and the
5.8 g that empty it; 29.2 bar for the sea's 35 g; the steps against the closed forms;
the status lines' cases; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import osmosis_figures, osmotic_pressure

pytestmark = pytest.mark.unit

EGG = osmotic_pressure.Bath()
RED = osmotic_pressure.Bath(cell="red")
LEAF = osmotic_pressure.Bath(cell="leaf")
CELLS = osmotic_pressure.CELLS
HOUR = 3600.0
#: The sources' ranges: the goosefoot's turgor and wall, bar; its half-time, s.
GOOSEFOOT_TURGOR = (3.0, 5.0)
GOOSEFOOT_WALL = (20.0, 50.0)
#: Siqueira et al. 2019: women, men, and the women picked with half their cells burst in g/L.
SIQUEIRA_WOMEN, SIQUEIRA_MEN, SIQUEIRA_GROUP, SIQUEIRA_G_L = 45, 26, 25, (4.2, 4.7)
#: Mlekoday, Moore and Levitt 1983: the red cell's part outside the osmosis, and that which is not water.
MLEKODAY_B, MLEKODAY_F = 0.46, 0.39
#: The page's words, English.
LOCALE = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
SAID = json.loads(LOCALE.read_text(encoding="utf-8"))["experiments"]


def test_the_egg_weighs_110_g_after_a_day_and_swells_on():
    day = osmosis_figures(replace(EGG, time_s=24 * HOUR))
    assert 75.5 * day.now == pytest.approx(110.0, abs=1e-3)
    two = osmosis_figures(replace(EGG, time_s=48 * HOUR))
    assert f"{100 * two.now:.0f}" == "178"
    assert two.outcome == "endless" and two.balance is None and two.half_s is None
    points, burst = osmotic_pressure.run(EGG)
    assert burst is None and all(b > a for a, b in itertools.pairwise(points))


def test_the_egg_s_steps_meet_the_square_root_that_solves_it():
    cell = CELLS["egg"]
    n = cell.inside_mol_l * (1 - cell.dry)
    points, _ = osmotic_pressure.run(EGG)
    for k, v in enumerate(points):
        t = k / osmotic_pressure.POINTS * cell.span_s
        assert v == pytest.approx(cell.dry + math.sqrt((1 - cell.dry) ** 2 + 2 * cell.pace * n * t), rel=1e-10)


def test_another_experiment_s_eggs_drank_about_three_times_as_fast():
    # The University of British Columbia's students: 0.090 g a minute in water at the start.
    cell = CELLS["egg"]
    a_minute = 75.5 * 60 * osmotic_pressure.speed(cell, 0.0, 20.0, 1.0)
    assert 2.5 < 0.090 / a_minute < 3.5


def test_the_egg_white_s_pressure_and_what_is_as_strong():
    f = osmosis_figures(EGG)
    assert f"{CELLS['egg'].inside_mol_l:.2f}" == "0.24" and f"{f.inside_bar:.1f}" == "5.9"
    # Water's 1000 kg/m³ and 9.81 m/s²: the column's foot has as much.
    assert f"{f.inside_bar * 1e5 / 9810:.0f}" == "60"
    same = {solute: osmosis_figures(replace(EGG, solute=solute)).same_g_l for solute in ("salt", "glucose", "sugar")}
    assert {solute: f"{g:.0f}" for solute, g in same.items()} == {"salt": "7", "glucose": "44", "sugar": "83"}


def test_the_particles_count_and_not_the_grams():
    salt, sugar = (osmosis_figures(osmotic_pressure.Bath(solute=s, grams_l=9)).outside_bar for s in ("salt", "sugar"))
    assert (f"{salt:.1f}", f"{sugar:.1f}") == ("7.5", "0.6")
    cold, warm = (osmosis_figures(osmotic_pressure.Bath(grams_l=9, celsius=c)).outside_bar for c in (0, 40))
    assert f"{100 * (warm / cold - 1):.0f}" == "15"


def test_saline_keeps_the_red_blood_cell_and_water_bursts_it():
    saline = osmosis_figures(replace(RED, grams_l=9))
    assert saline.outcome == "keeps" and f"{100 * saline.balance:.0f}" == "97" and f"{saline.half_s:.2f}" == "0.24"
    water = osmosis_figures(replace(RED, time_s=10))
    assert water.outcome == "bursts" and f"{water.burst_s:.1f}" == "0.5" and f"{water.now:.2f}" == "1.45"
    assert water.balance is None and water.half_s is None
    assert f"{water.burst_g_l:.1f}" == "4.6" and 4.2 < water.burst_g_l < 4.7
    # A ball of the cell's skin: 137 µm² hold so much.
    radius = math.sqrt(137 / (4 * math.pi))
    assert CELLS["red"].burst == pytest.approx(4 / 3 * math.pi * radius**3 / 104, rel=1e-12)


def test_the_bursting_limit_s_sources_are_told_as_they_are():
    low, high = SIQUEIRA_G_L
    told = SAID["osmosis"]["model"]["red_numbers"], SAID["checks"]["cases"]["osmosis"]["burst"]["reads"]
    for text in told:
        assert f"{SIQUEIRA_WOMEN + SIQUEIRA_MEN} people" in text and f"{low} and {high} g" in text
        assert f"{SIQUEIRA_GROUP} of the {SIQUEIRA_WOMEN} women" in text and "lower or higher" in text
    assert f"{(low + high) / 2:.2f}" in told[1]
    why = SAID["checks"]["cases"]["osmosis"]["burst"]["why"]
    assert CELLS["red"].dry == MLEKODAY_B
    assert f"{100 * MLEKODAY_B:.0f} % of the volume" in why and f"only {100 * MLEKODAY_F:.0f} % are not water" in why


def test_the_limit_parts_the_cells_that_burst_from_those_that_rest():
    limit = osmosis_figures(RED).burst_g_l
    under, over = (osmosis_figures(replace(RED, grams_l=limit + d, time_s=10)) for d in (-0.05, 0.05))
    assert under.outcome == "bursts" and under.burst_s is not None and under.burst_s < 10
    assert over.outcome == "swells" and over.burst_s is None and over.now < CELLS["red"].burst
    # Sugar and glucose burst it at as many particles, not at as many grams.
    for solute in osmotic_pressure.SOLUTES:
        g = osmosis_figures(replace(RED, solute=solute)).burst_g_l
        assert osmotic_pressure.particles_mol_l(solute, g) == pytest.approx(
            osmotic_pressure.particles_mol_l("salt", limit), rel=1e-12
        )


def test_the_leaf_cell_is_taut_in_water_and_limp_from_5_8_g_of_salt():
    water = osmosis_figures(LEAF)
    assert water.outcome == "crisp" and f"{water.turgor_end_bar:.1f}" == "4.3"
    assert water.now == pytest.approx(water.balance, rel=1e-12)
    assert GOOSEFOOT_TURGOR[0] < water.turgor_end_bar < GOOSEFOOT_TURGOR[1]
    assert GOOSEFOOT_WALL[0] <= CELLS["leaf"].wall_bar <= GOOSEFOOT_WALL[1]
    assert water.half_s == pytest.approx(20, rel=1e-9) and CELLS["leaf"].inside_mol_l == 0.2
    assert f"{water.same_g_l:.1f}" == "5.8"
    under, over = (osmosis_figures(replace(LEAF, grams_l=water.same_g_l + d, time_s=180)) for d in (-0.1, 0.1))
    assert under.outcome == "crisp" and under.turgor_end_bar > 0
    assert over.outcome == "limp" and over.turgor_end_bar == 0
    # In saline the push is gone at the end of the run, and the bag has drawn back.
    limp = osmosis_figures(replace(LEAF, grams_l=9, time_s=180))
    assert limp.turgor_bar == 0 and limp.now < 1


def test_at_rest_the_pressures_are_even():
    for cell, solute, grams in itertools.product(CELLS, osmotic_pressure.SOLUTES, (1.0, 5.0, 9.0, 35.0, 120.0)):
        for celsius in (0.0, 20.0, 40.0):
            c = osmotic_pressure.particles_mol_l(solute, grams)
            end = osmotic_pressure.balance(CELLS[cell], c, celsius)
            pace = CELLS[cell].pace
            assert osmotic_pressure.speed(CELLS[cell], c, celsius, end) / pace == pytest.approx(0, abs=1e-12)


def test_the_run_comes_to_its_rest_and_halves_the_way_there_in_the_half_time():
    for bath in (replace(RED, grams_l=9), replace(RED, grams_l=35), replace(LEAF, grams_l=2)):
        f = osmosis_figures(bath)
        points, _ = osmotic_pressure.run(bath)
        assert points[-1] == pytest.approx(f.balance, abs=3e-3)
    # Close to rest: a small step away, and after the half-time half as far.
    cell, c = CELLS["red"], osmotic_pressure.particles_mol_l("salt", 9)
    f = osmosis_figures(replace(RED, grams_l=9))
    v, h = f.balance + 1e-6, f.half_s / 1000
    for _ in range(1000):
        middle = v + h / 2 * osmotic_pressure.speed(cell, c, 20, v)
        v += h * osmotic_pressure.speed(cell, c, 20, middle)
    assert (v - f.balance) / 1e-6 == pytest.approx(0.5, rel=1e-3)


def test_the_status_lines_cases():
    said = {
        ("egg", 0): "endless",
        ("egg", 3): "swells",
        ("egg", 7): "keeps",
        ("egg", 35): "shrinks",
        ("red", 0): "bursts",
        ("red", 6): "swells",
        ("red", 9): "keeps",
        ("red", 35): "shrinks",
        ("leaf", 0): "crisp",
        ("leaf", 35): "limp",
    }
    for (cell, grams), outcome in said.items():
        assert osmosis_figures(osmotic_pressure.Bath(cell=cell, grams_l=grams)).outcome == outcome, (cell, grams)
    # "swells" says there is less outside than inside, "shrinks" more: true at every slider's place.
    for cell, solute, tenth in itertools.product(("egg", "red"), osmotic_pressure.SOLUTES, range(0, 1201, 25)):
        f = osmosis_figures(osmotic_pressure.Bath(cell=cell, solute=solute, grams_l=tenth / 10))
        inside = CELLS[cell].inside_mol_l
        if f.outcome in ("swells", "bursts", "endless"):
            assert f.outside_mol_l < inside
        if f.outcome == "shrinks":
            assert f.outside_mol_l > inside


def test_the_law_of_thin_solutions_is_too_high_for_the_sea():
    sea = osmosis_figures(replace(LEAF, grams_l=35)).outside_bar
    assert f"{sea:.1f}" == "29.2" and f"{27 * 1.01325:.1f}" == "27.4"


def test_the_glass_refuses_what_it_cannot_hold():
    for wrong in (
        {"cell": "frog"},
        {"solute": "syrup"},
        {"grams_l": -1},
        {"grams_l": 121},
        {"celsius": 41},
        {"celsius": -1},
        {"time_s": -1},
        {"time_s": 172801},
        {"grams_l": math.nan},
        {"celsius": math.inf},
    ):
        with pytest.raises(ValueError, match=r"cell is|water holds|glass takes"):
            osmotic_pressure.Bath(**wrong)


def test_the_checks_say_what_their_words_say():
    said = {r.key: r for r in results("osmosis")}
    assert set(said) == {"glucose", "pfeffer", "saline", "burst", "sea", "halfday"}
    assert all(r.deviation <= r.tolerance for r in said.values())
    assert f"{said['glucose'].expected:.1f}" == "7.6" and f"{said['glucose'].measured:.1f}" == "7.6"
    assert f"{osmotic_pressure.particles_mol_l('glucose', 54.05):.2f}" == "0.30"
    assert f"{100 * said['pfeffer'].deviation:.1f}" == "3.6" and said["pfeffer"].measured > said["pfeffer"].expected
    assert f"{said['saline'].measured:.0f}" == "308"
    assert f"{said['burst'].expected:.2f}" == "4.45" and f"{100 * said['burst'].deviation:.1f}" == "3.9"
    assert f"{100 * said['sea'].deviation:.1f}" == "6.7" and said["sea"].measured > said["sea"].expected
    assert f"{said['halfday'].measured:.1f}" == "94.7" and said["halfday"].derived
    assert CELLS["red"].dry == 0.46 and CELLS["red"].inside_mol_l == 0.29
    assert (osmotic_pressure.RED_AREA_UM2, osmotic_pressure.RED_VOLUME_UM3) == (137, 104)
    sources = [source.quote for case in said.values() for source in case.sources]
    assert any("83.5 … 66.5" in quote for quote in sources)
