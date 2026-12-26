"""Why cells are small: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: the body cell's 4.1 ms and 4.5 s, the widest ball, thread and sheet,
the football's skin and its 12 days, the finger, the protein, the metre along a nerve; the pressure against its own equation;
the sliders' ends, the refusals and the checks' figures.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cell_diffusion, cellsize_figures

pytestmark = pytest.mark.unit

E = cell_diffusion
PAGE = E.Cell()
FOOTBALL = E.Cell(diameter_um=220_000.0)
DAY = 86_400.0


def test_oxygen_is_in_the_middle_of_a_body_cell_long_before_the_stock_is_gone():
    f = cellsize_figures(PAGE)
    assert f"{1000 * f.way_s:.1f} {f.stock_s:.1f} {f.middle_mmhg:.1f}" == "4.1 4.5 99.9"
    # "Rund tausendmal so lang": the stock against the way.
    assert round(f.stock_s / f.way_s, -2) == 1100
    assert f.fed == 1 and f.rim_um == 7.0


def test_twice_as_wide_takes_four_times_as_long_while_the_stock_stays():
    one, two = cellsize_figures(PAGE), cellsize_figures(replace(PAGE, diameter_um=28.0))
    assert two.way_s / one.way_s == pytest.approx(4) and two.stock_s == one.stock_s
    # And half the surface for each volume.
    assert two.surface_per_mm == pytest.approx(one.surface_per_mm / 2)


def test_a_ball_is_fed_up_to_466_micrometres_a_thread_to_381_a_sheet_to_269():
    widest = {shape: cellsize_figures(replace(PAGE, shape=shape)).widest_um for shape in E.WAYS}
    assert {shape: round(w) for shape, w in widest.items()} == {"ball": 466, "thread": 381, "sheet": 269}
    # The measured limit, 233 ± 22 µm of radius; 33 times a body cell's width.
    assert round(widest["ball"] / 2) == 233 and round(widest["ball"] / 14) == 33
    for shape, w in widest.items():
        f = cellsize_figures(E.Cell(shape, w))
        assert f.way_s == pytest.approx(f.stock_s) and f.middle_mmhg == pytest.approx(0, abs=1e-6)


def test_a_football_would_live_in_a_skin_of_an_eighth_of_a_millimetre():
    f = cellsize_figures(FOOTBALL)
    assert round(f.rim_um) == 135 and f"{100 * f.fed:.2f}" == "0.37"
    assert round(f.way_s / DAY) == 12 and f"{f.protein_s / DAY / 365.25:.1f}" == "2.4"
    assert f.middle_mmhg == 0
    # Its circumference, 69.1 cm, lies within the rules' 68 to 70.
    assert 68 < math.pi * 22 < 70


def test_through_a_finger_oxygen_takes_hours_and_a_protein_a_week():
    f = cellsize_figures(E.Cell("thread", 16_000.0))
    assert f"{f.way_s / 3600:.1f} {f.protein_s / DAY:.1f}" == "2.2 6.8"
    assert round(100 * f.fed) == 3


def test_a_protein_takes_74_times_as_long_and_along_a_nerve_centuries():
    assert round(E.OXYGEN_M2_S / E.PROTEIN_M2_S) == 74 and round(1e12 * E.PROTEIN_M2_S) == 27
    assert f"{cellsize_figures(PAGE).protein_s:.1f}" == "0.3"
    years = 1 / (2 * E.PROTEIN_M2_S) / DAY / 365.25
    assert round(years, -1) == 580
    # Carried at 50 to 400 mm a day (Wikipedia, "Axonal transport") a metre takes 2.5 to 20 days.
    assert (1000 / 400, 1000 / 50) == (2.5, 20)


def test_more_oxygen_or_less_use_helps_only_by_the_root():
    base = cellsize_figures(PAGE).widest_um
    assert cellsize_figures(replace(PAGE, outside_mmhg=400.0)).widest_um == pytest.approx(2 * base)
    assert cellsize_figures(replace(PAGE, use=0.25)).widest_um == pytest.approx(2 * base)
    # The best the sliders allow is a ball of 4 mm, the worst one of 47 µm.
    assert f"{cellsize_figures(replace(PAGE, use=0.1, outside_mmhg=760.0)).widest_um / 1000:.1f}" == "4.1"
    assert round(cellsize_figures(replace(PAGE, use=10.0, outside_mmhg=10.0)).widest_um) == 47


def test_the_words_give_the_sources_figures():
    words = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cellsize/de-CH.json"
    page = json.loads(words.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["cellsize"]
    # Wikipedia: "Valonia ventricosa", "Thiomargarita namibiensis", "Axon" and "Axonal transport", read on 2026-12-26.
    for figure in ("meist 1 bis 4 cm breit", "bis zu 0.75 mm breit", "etwa 80 %", "über einen Meter", "etwa 1 µm dick"):
        assert figure in page["sweet"]["big"]
    # The yolk: "a single yolk-filled oocyte" (PMC11539439), the disc on its surface (Wikipedia, "Blastodisc").
    assert "eine einzige Zelle, voll Nahrung" in page["sweet"]["big"]
    assert "50 bis 400 mm am Tag" in page["sweet"]["nerve"]
    # Oxygen is 20.95 % of the air.
    assert round(0.2095 * 760, -1) == 160 and "rund 160" in page["model"]["stock_numbers"]


@pytest.mark.parametrize("shape", ["ball", "thread", "sheet"])
@pytest.mark.parametrize("diameter_um", [200.0, 1000.0])
def test_the_pressure_obeys_its_own_equation(shape, diameter_um):
    cell = E.Cell(shape, diameter_um)
    rim = E.rim_um(cell)
    pull = E.USE_M3_KG_S * E.HENRY_MMHG_KG_M3 / E.OXYGEN_M2_S * 1e-12
    h = 0.05
    for depth in (0.2 * rim, 0.5 * rim, 0.8 * rim):
        before, here, after = (E.pressure_mmhg(cell, depth + d, rim) for d in (-h, 0.0, h))
        r = diameter_um / 2 - depth
        bend = (before - 2 * here + after) / h**2 + (E.WAYS[cell.shape] - 1) / r * (before - after) / (2 * h)
        assert bend == pytest.approx(pull, rel=1e-4)
    assert E.pressure_mmhg(cell, 0.0, rim) == pytest.approx(100)


@pytest.mark.parametrize("shape", ["ball", "thread", "sheet"])
def test_a_wider_cell_is_never_better_fed_and_the_rim_never_thinner_than_the_sheets(shape):
    skin = cellsize_figures(E.Cell("sheet")).widest_um / 2
    shown = [cellsize_figures(E.Cell(shape, 10 ** (k / 10))) for k in range(54)]
    assert all(a.fed >= b.fed for a, b in itertools.pairwise(shown))
    assert all(f.fed == 1 or f.rim_um >= skin * (1 - 1e-6) for f in shown)


def test_at_the_middle_the_core_has_none():
    cell = E.Cell(diameter_um=1000.0)
    rim = E.rim_um(cell)
    f = cellsize_figures(cell)
    assert f"{rim:.0f} {100 * f.fed:.0f}" == "150 66"
    assert E.pressure_mmhg(cell, 500.0, rim) == E.pressure_mmhg(cell, rim, rim) == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"shape": "cube"}, "a ball, a thread or a sheet"),
        ({"diameter_um": 0.5}, "1 µm to 22 cm"),
        ({"diameter_um": math.nan}, "1 µm to 22 cm"),
        ({"use": 11.0}, "a tenth to ten times"),
        ({"outside_mmhg": 5.0}, "10 to 760 mmHg"),
    ],
)
def test_a_cell_outside_the_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_depth_outside_the_cell_is_refused():
    with pytest.raises(ValueError, match="surface to the middle"):
        E.pressure_mmhg(PAGE, 8.0, 7.0)


def test_the_checks_hold_and_give_the_figures_their_words_state():
    found = {r.key: r for r in results("cellsize")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    shown = {key: (float(f"{r.expected:.4g}"), float(f"{r.measured:.4g}")) for key, r in found.items()}
    assert shown == {
        "way": (4.083, 4.083),
        "middle": (81.58, 81.58),
        "core": (487.0, 487.7),
        "limit": (423.8, 466.0),
        "thread": (380.5, 380.5),
        "skin": (0.3669, 0.3666),
    }
    assert {key for key, r in found.items() if r.derived} == {"limit", "thread", "skin"}
