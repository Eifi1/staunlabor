"""Fins cool the processor: every figure the page states, the comb that chokes, the paper's coolers and what the engine refuses.

The page's port is held to the same engine by ``simulate.test.ts``.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.cooling_fins import (
    AIR_C,
    AIR_M2_S,
    AIR_W_MK,
    FAN_END_L_S,
    FINS,
    HEIGHT_MM,
    METAL_W_MK,
    SIDE_M,
    STEADY_M_S,
    THICK_MM,
    WINDS,
    CoolingfinsFigures,
    Setup,
    along,
    best_fins,
    curve,
    fan_pa,
    figures,
    nusselt,
)

PAGE = Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/coolingfins"
#: What the page assumes of a chip, cm², and of a hob: its width, cm, and heat, W.
CHIP_CM2 = 1.5
HOB = (18.0, 1500.0)
#: What the papers report: Teertstra's formula against their measurement, root mean square and at most, %; the range of R it is given for;
#: the most it missed where the heater covered only 5 % of the plate, %; the fins' efficiencies they name.
MISSED_PCT = (2.1, 6.0)
RANGE = (0.1, 100.0)
SMALL_HEATER_PCT = (5.0, 18.8)


def at(**values: float | str) -> CoolingfinsFigures:
    return figures(replace(PAGE, **values))


def test_the_page_starts_with_eight_fins_and_a_plate_at_101_degrees() -> None:
    now = figures(PAGE)
    assert (PAGE.fins, PAGE.height_mm, PAGE.thick_mm, PAGE.power_w, PAGE.wind) == (8, 50.0, 1.0, 65.0, "fan")
    assert round(now.plate_c) == 101
    assert [AIR_C, METAL_W_MK, SIDE_M] == [25.0, 200.0, 0.05]


def test_twenty_fins_keep_the_plate_at_58_degrees_and_forty_let_it_reach_144() -> None:
    assert best_fins(curve(PAGE)) == 20
    twenty, forty = at(fins=20), at(fins=40)
    assert (round(twenty.plate_c), round(forty.plate_c)) == (58, 144)
    assert (round(twenty.flow_l_s, 1), round(forty.flow_l_s, 1)) == (2.1, 0.5)
    assert (round(twenty.gap_mm, 1), round(forty.gap_mm, 2)) == (1.6, 0.26)


def test_twenty_fins_have_forty_plates_of_surface_and_the_bare_plate_gives_off_a_watt_and_a_half() -> None:
    twenty = at(fins=20)
    assert twenty.plates == pytest.approx(40)
    assert round(twenty.bare_w, 1) == 1.5


def test_a_square_metre_passes_on_23_watts_per_degree() -> None:
    twenty = at(fins=20)
    # Back from m = slender/H: h = m²·λ·t·L/(2t + 2L).
    m = twenty.slender / 0.05
    assert round(m**2 * METAL_W_MK * 0.001 * SIDE_M / (2 * 0.051)) == 23


def test_thin_fins_are_cool_at_the_tip_and_do_little() -> None:
    thin, thick = at(fins=20, thick_mm=0.2), at(fins=20)
    assert (round(100 * thin.efficiency), round(100 * thick.efficiency)) == (55, 84)
    assert (round(thin.plate_c), round(thin.tip_c)) == (75, 43)
    assert round(thick.tip_c) == 50


def test_26_fins_half_as_thick_cool_almost_as_well_with_a_third_less_metal() -> None:
    assert best_fins(curve(replace(PAGE, thick_mm=0.5))) == 26
    assert round(at(fins=26, thick_mm=0.5).plate_c) == 59
    metal = 26 * 0.5 / (20 * 1.0)
    assert metal == pytest.approx(2 / 3, abs=0.02)


def test_a_steady_wind_would_make_forty_the_best_but_takes_ten_times_the_fans_pressure() -> None:
    assert STEADY_M_S == 2.0
    warmth = curve(replace(PAGE, wind="steady"))
    assert best_fins(warmth) == 40
    forty = at(fins=40, wind="steady")
    assert round(forty.plate_c) == 38
    assert round(forty.drop_pa, -1) == 420
    assert round(fan_pa(0.0)) == 44


def test_a_chip_heats_seven_times_as_hard_as_a_hob() -> None:
    chip = PAGE.power_w / CHIP_CM2
    hob = HOB[1] / (math.pi * (HOB[0] / 2) ** 2)
    assert (round(chip), round(hob)) == (43, 6)
    assert round(chip / hob) == 7


def test_the_formula_is_within_its_range_from_seven_to_39_fins() -> None:
    def reynolds(fins: int) -> float:
        now = at(fins=fins)
        return now.speed_m_s * (now.gap_mm / 1000) ** 2 / (AIR_M2_S * SIDE_M)

    assert reynolds(6) > RANGE[1]
    assert all(RANGE[0] < reynolds(fins) < RANGE[1] for fins in range(7, 40))
    assert reynolds(40) < RANGE[0]


def test_the_formula_meets_its_two_limits_and_the_papers_efficiencies() -> None:
    assert nusselt(0.01) == pytest.approx(0.01 * 0.7296 / 2, rel=1e-3)
    assert nusselt(1e8) == pytest.approx(0.664 * 1e4 * 0.7296 ** (1 / 3), rel=1e-3)
    # Teertstra's cooler: gap 2.18 mm, fins 1.25 mm by 115 mm by 49 mm; 0.85 at R = 10 and 0.75 at R = 35.
    for r, efficiency in ((10.0, 0.85), (35.0, 0.75)):
        h = nusselt(r) * AIR_W_MK / 0.00218
        slender = 0.049 * math.sqrt(h * 2 * (0.115 + 0.00125) / (200 * 0.115 * 0.00125))
        assert math.tanh(slender) / slender == pytest.approx(efficiency, abs=0.015)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_have_the_papers_figures_and_the_engines(code: str) -> None:
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    words = text["experiments"]["coolingfins"]
    twenty, forty = at(fins=20), at(fins=40)
    thin, middle = at(fins=20, thick_mm=0.2), at(fins=26, thick_mm=0.5)
    said = {
        ("computed", "measured"): (
            f"{MISSED_PCT[0]} %",
            f"{MISSED_PCT[1]:.0f} %",
            f"{SMALL_HEATER_PCT[0]:.0f} %",
            f"{SMALL_HEATER_PCT[1]:.0f} %",
        ),
        ("sweet", "answer"): (
            f"{twenty.plate_c:.0f} °C",
            f"{twenty.bare_w:.1f}",
            "65",
            f"{forty.gap_mm:.2f} mm",
            f"{twenty.flow_l_s:.1f}",
            f"{forty.flow_l_s:.1f}",
            f"{forty.plate_c:.0f} °C",
        ),
        ("model", "thin"): (
            "0.2 mm",
            f"{100 * thin.efficiency:.0f} %",
            f"{thin.tip_c:.0f} °C",
            f"{thin.plate_c:.0f} °C",
            f"{100 * twenty.efficiency:.0f} %",
            "26",
            "0.5 mm",
            f"{middle.plate_c:.0f} °C",
        ),
    }
    for (part, key), figures_said in said.items():
        for figure in figures_said:
            local = figure.replace(".", ",") if code in ("es", "fr", "it", "hu") else figure
            assert local in words[part][key], (part, key, local)


@pytest.mark.parametrize("height_mm", HEIGHT_MM)
@pytest.mark.parametrize("thick_mm", THICK_MM)
def test_with_the_fan_the_plate_only_cools_up_to_the_best_comb_and_only_warms_after_it(
    height_mm: float, thick_mm: float
) -> None:
    warmth = curve(Setup(8, height_mm, thick_mm))
    best = best_fins(warmth) - FINS[0]
    assert 0 < best < len(warmth) - 1
    assert all(a > b for a, b in pairwise(warmth[: best + 1]))
    assert all(a < b for a, b in pairwise(warmth[best:]))


def test_the_air_settles_where_the_fan_meets_the_comb() -> None:
    now = at(fins=20)
    assert fan_pa(now.flow_l_s) == pytest.approx(now.drop_pa, rel=1e-9)
    # So few fins that the fan reaches its end: the pressure left over is not the comb's.
    assert at(fins=4).flow_l_s == pytest.approx(FAN_END_L_S)
    assert all(fan_pa(q / 100) > fan_pa((q + 1) / 100) for q in range(290))


def test_the_fin_is_as_warm_as_its_root_at_the_foot_and_flat_at_the_tip() -> None:
    assert along(0.8, 0.0) == 1.0
    assert along(0.8, 1.0) == pytest.approx(1 / math.cosh(0.8))
    assert along(0.8, 1.0) == pytest.approx(along(0.8, 0.999), rel=1e-6)


def test_twice_the_heat_warms_twice_as_much() -> None:
    assert at(power_w=130.0).warmer_k == pytest.approx(2 * figures(PAGE).warmer_k)


def test_the_check_cases_hold() -> None:
    held = {r.key: r for r in results("coolingfins")}
    assert list(held) == ["ten_fins", "pressure", "fan_flow", "fan_warm", "tip", "bare"]
    assert all(abs(r.deviation) <= r.tolerance for r in held.values())
    assert [round(held[key].measured, 1) for key in held] == [35.8, 32.7, 2.1, 17.7, 57.3, 2.2]


def test_the_engine_refuses_what_is_no_cooler() -> None:
    with pytest.raises(ValueError, match="whole number from 4 to 40"):
        Setup(fins=41)
    with pytest.raises(ValueError, match="whole number"):
        Setup(fins=True)
    with pytest.raises(ValueError, match="10 to 50"):
        Setup(height_mm=9.0)
    with pytest.raises(ValueError, match=r"0\.2 to 1"):
        Setup(thick_mm=math.nan)
    with pytest.raises(ValueError, match="10 to 150"):
        Setup(power_w=151.0)
    with pytest.raises(ValueError, match="fan's or steady"):
        Setup(wind="storm")
    assert WINDS == ("fan", "steady")
