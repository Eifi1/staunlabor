"""The piezo igniter's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the thumb's 120 V and the hammer's 12 kV, the force at
which the spark jumps and its energy, the gap that is too narrow for the gas and the one too wide for the hammer, how
little the rod is squeezed, how long its charge stays; the grill igniter measured in 2020 and what is said of real gaps; the
voltage run up in small steps against the closed form; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import paschen
from staunlabor.domain.experiments import piezo_igniter as igniter
from staunlabor.domain.experiments import piezolighter_across_v as across_v
from staunlabor.domain.experiments import piezolighter_figures as figures

pytestmark = pytest.mark.unit

PAGE = igniter.Strike()
#: The grill igniter of Jaenicke and others (2020): its sparks, mJ; the rise of the voltage and a spark, s; the drop of the
#: voltage, V, over each gap, mm.
SPARKS_MJ, RISE_S, SPARK_S = (0.53, 0.43), 6e-6, 30e-9
MEASURED_V, MEASURED_GAP_MM = 5000.0, 1.3
#: How long the page draws the rise (`RISE_S` in `piezolighter-page.tsx`), s.
DRAWN_RISE_S = 3.0
#: The year the Curies found it (Wikipedia, "Piezoelectricity"), and the handbook's edition.
CURIE, HANDBOOK = 1880, 1986
G = 9.80665


def at(force: float = 1000.0, length: float = 16.0, diameter: float = 6.5, gap: float = 3.0) -> igniter.IgniterFigures:
    return figures(igniter.Strike(force, length, diameter, gap))


def test_the_page_starts_with_a_hammer_of_1000_n_a_rod_of_16_by_6_5_mm_and_a_gap_of_3_mm():
    assert (PAGE.force_n, PAGE.length_mm, PAGE.diameter_mm, PAGE.gap_mm) == (1000, 16, 6.5, 3)
    assert igniter.CHARGE_C_N == 385e-12 and igniter.PERMITTIVITY == 1750 and igniter.COMPLIANCE_PER_PA == 18.6e-12
    assert igniter.FORCES_N[0] == 10 and (CURIE, HANDBOOK) == (1880, 1986)


def test_the_hammer_gives_12_kv_and_the_spark_jumps_at_751_n():
    f = at()
    assert f"{f.charge_nc:.0f} {f.capacitance_pf:.0f} {f.open_v / 1000:.1f}" == "385 32 12.0"
    assert f"{f.breakdown_v / 1000:.0f} {f.spark_n:.0f} {f.sparks} {f.spark_mj:.2f}" == "9 751 1 0.63"
    assert f.lights and f.straight and f"{f.stress_mpa:.1f}" == "30.1"


def test_the_thumb_gives_120_v_less_than_the_least_of_paschen_s_curve_for_air():
    f = at(force=10)
    assert f"{f.open_v:.0f}" == "120" and f.sparks == 0 and not f.lights
    least = paschen.GASES["air"].least_v
    assert f"{least:.0f}" == "327" and f.open_v < least


def test_twice_the_length_twice_the_voltage_half_the_diameter_four_times():
    assert at(length=16).open_v == pytest.approx(2 * at(length=8).open_v)
    assert at(diameter=4).open_v == pytest.approx(4 * at(diameter=8).open_v)
    assert at(force=2000).open_v == pytest.approx(2 * at().open_v)
    # The charge is the force's alone.
    assert at(length=8, diameter=4).charge_nc == at().charge_nc


def test_a_gap_of_1_mm_sparks_early_and_too_weakly_one_of_4_mm_just_not():
    narrow, wide = at(gap=1), at(gap=4)
    assert f"{narrow.spark_n:.0f} {narrow.spark_mj:.2f} {narrow.sparks}" == "250 0.07 3"
    assert narrow.sparks and not narrow.lights
    assert wide.sparks == 0 and f"{wide.spark_n:.0f}" == "1001"
    lit = [g / 10 for g in range(10, 40) if at(gap=g / 10).lights]
    assert lit == [g / 10 for g in range(19, 40)]
    assert f"{math.sqrt(igniter.IGNITION_MJ / at(gap=1).spark_mj):.1f}" == "1.9"


def test_if_part_of_the_voltage_came_back_further_sparks_would_come_sooner():
    for gap, here, then in ((1, 3, 7), (2, 1, 3), (3, 1, 1)):
        f = at(gap=gap)
        assert f.sparks == here
        # A spark that takes only what the ceramic held still gives leaves the part k² of the voltage.
        assert 1 + math.floor((PAGE.force_n / f.spark_n - 1) / (1 - f.coupling**2)) == then


def test_the_rod_gives_way_by_4_4_thousandths_of_a_millimetre_and_takes_2_2_of_62_mj():
    f = at()
    assert f"{f.squeeze_um:.1f} {f.work_mj:.1f} {f.spring_mj:.0f}" == "4.4 2.2 62"
    assert f.work_mj == pytest.approx(1000 * PAGE.force_n * f.squeeze_um * 1e-6 / 2)
    assert igniter.SPRING_M == 0.012
    # What is drawn of it: the squeeze in millimetres with four digits.
    assert f"{f.squeeze_um / 1000:.4f}" == "0.0044"


def test_held_still_the_ceramic_gives_49_per_cent_of_its_charged_energy():
    f = at()
    assert f"{100 * (1 - f.coupling**2):.0f}" == "49"
    whole = 1000 * f.capacitance_pf * 1e-12 * f.breakdown_v**2 / 2
    assert f.spark_mj == pytest.approx(whole * (1 - f.coupling**2))
    # The spark carries less than the hammer's work up to it.
    assert f.spark_mj < f.work_mj * (f.spark_n / PAGE.force_n) ** 2


def test_a_weight_of_77_kg_would_do_and_26_minutes_pass_before_a_third_is_left():
    f = at()
    assert f"{f.spark_n / G:.0f} {f.leak_min:.0f} {math.exp(-1):.2f}" == "77 26 0.37"


def test_the_grill_igniter_gave_1_5_per_cent_of_its_spring_to_two_sparks():
    assert f"{sum(SPARKS_MJ):.2f} {100 * sum(SPARKS_MJ) / at().spring_mj:.1f}" == "0.96 1.5"
    assert pytest.approx(500_000) == DRAWN_RISE_S / RISE_S
    # Sound takes far longer through the rod than the spark lasts: the ceramic cannot follow.
    speed = 1 / math.sqrt(7750 * igniter.COMPLIANCE_PER_PA * (1 - at().coupling ** 2))
    assert PAGE.length_mm / 1000 / speed > 100 * SPARK_S


def test_real_narrow_gaps_hold_more_than_the_round_rule():
    assert f"{igniter.BREAKDOWN_V_M / 1e6:.0f}" == "3"
    # 1 mm between balls at 750 mm of mercury.
    paschens = 16.65 * paschen.STATVOLT_V
    assert (7.5, 16.65) in paschen.PASCHEN_1889 and f"{paschens / 1000:.1f}" == "5.0"
    assert paschens > at(gap=1).breakdown_v
    assert at(gap=MEASURED_GAP_MM).breakdown_v < MEASURED_V


@pytest.mark.parametrize("strike", [PAGE, igniter.Strike(1000, 16, 6.5, 1), igniter.Strike(2000, 20, 4, 2.5)])
def test_the_voltage_run_up_in_small_steps_is_the_closed_form(strike: igniter.Strike):
    f = figures(strike)
    steps, volts, sparks = 100_000, 0.0, 0
    rise = f.open_v / steps
    for _ in range(steps):
        volts += rise
        if volts >= f.breakdown_v:
            volts, sparks = volts - f.breakdown_v, sparks + 1
    assert sparks == f.sparks
    assert volts == pytest.approx(f.left_v, abs=1e-4)
    assert across_v(strike, 0) == 0 and across_v(strike, strike.force_n) == f.left_v


def test_beyond_50_mpa_the_handbook_s_line_does_not_reach():
    assert at(force=1650).straight and not at(force=1670).straight
    assert not at(diameter=4).straight


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"force_n": 9}, "the force, N, is 10 to 2000"),
        ({"force_n": math.nan}, "the force, N, is 10 to 2000"),
        ({"length_mm": 21}, "length, mm, is 5 to 20"),
        ({"diameter_mm": 3}, "diameter, mm, is 4 to 10"),
        ({"gap_mm": 0.5}, "the gap, mm, is 1 to 10"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        igniter.Strike(**change)


@pytest.mark.parametrize("force", [-1.0, 1001.0, math.nan])
def test_refuses_a_force_the_strike_never_has(force: float):
    with pytest.raises(ValueError, match="from naught to the strike's"):
        across_v(PAGE, force)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("piezolighter")}
    assert set(found) == {"cylinder", "coupling", "leak", "spring", "thumb", "spark"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['cylinder'].measured:.2f} {100 * found['cylinder'].deviation:.1f}" == "24.86 0.6"
    assert f"{found['coupling'].measured:.3f} {found['leak'].measured:.1f}" == "0.717 25.8"
    assert (
        f"{found['spring'].measured:.1f} {found['thumb'].expected:.1f} {found['spark'].expected:.3f}"
        == "62.4 119.9 0.632"
    )
    # The steps written out.
    area = math.pi * 3.25**2
    assert f"{50 * area:.0f} {area:.2f} {385e-12 * 10 * 1e9:.2f}" == "1659 33.18 3.85"
    squared = (385e-12) ** 2 / (18.6e-12 * 1750 * 8.85e-12)
    whole = 1750 * 8.85e-12 * area * 1e-6 / 0.016 * 1e12
    assert f"{squared:.4f} {whole:.2f} {whole * (1 - squared):.2f}" == "0.5145 32.12 15.59"
