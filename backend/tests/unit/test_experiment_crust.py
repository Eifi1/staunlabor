"""The brown crust: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: 40 minutes at 220 °C (172 °C, 8.9 mm, 75 %, 79 °C inside) and in the pot (100 °C, 10 %);
the pace of browning (18 and 79 times, 4.4 hours, 15 and 3.3 minutes); the dry dough; the five measured ovens; the review's rule of thumb;
the beef; the heat of evaporation; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crust_bake as bake
from staunlabor.domain.experiments.bread_crust import (
    CONDUCTIVITY_W_MK,
    DEPTH_MM,
    DOUGH_WATER,
    LATENT_J_KG,
    MINUTES,
    OVEN_C,
    POT_W_M2K,
    START_C,
    WATER,
    WATER_J_KGK,
    Setup,
    half_brown_min,
    pace,
    times_faster,
)

pytestmark = pytest.mark.unit

OVEN = bake(Setup())
POT = bake(Setup("pot"))
#: Mohammadi Golchin et al. 2021: the oven, °C, and the crust after 40 minutes, °C.
TOAST_C = {190.0: 128.5, 200.0: 143.17, 210.0: 163.5, 220.0: 176.21, 230.0: 190.2}
#: The same paragraph's other statement: the crust as a share of the oven's temperature.
TOAST_SHARE = {190.0: 0.81, 230.0: 0.8838}
#: Its weight loss after 40 minutes at 220 °C, a share of the dough's mass.
TOAST_LOSS = 0.5405
#: Kondjoyan et al. 2015, beef in a jet of hot air: the jet, °C, minutes, and the brown layer, mm (at 210 °C "thicker than").
BEEF_MM = {(124, 20): 0.2, (210, 20): 1.0}
#: Lukinac et al. 2022: for every 10 °C more, browning gets so many times as fast.
RULE = (2.0, 3.0)


def test_after_40_minutes_at_220_c_the_face_is_brown_and_the_middle_not_yet_boiling():
    end = OVEN[-1]
    assert f"{end.surface_c:.0f} {end.dry_mm:.1f} {100 * end.surface_brown:.0f}" == "172 8.9 75"
    assert f"{end.layers_c[-1]:.0f} {100 * end.layers_brown[-1]:.0f}" == "79 1"
    assert f"{times_faster(end.surface_c):.0f}" == "29"


def test_in_boiling_water_the_same_dough_stays_wet_and_pale():
    end = POT[-1]
    assert (
        f"{end.surface_c:.0f} {end.dry_mm:.1f} {100 * end.surface_brown:.0f} {end.layers_c[-1]:.0f}" == "100 0.0 10 70"
    )
    assert all(m.surface_c < 100 and m.dry_mm == 0 for m in bake(Setup("pot", minutes=60.0)))


def test_crust_browns_18_times_as_fast_at_160_c_and_79_times_at_200_c():
    assert f"{times_faster(100):.0f} {times_faster(160):.0f} {times_faster(200):.0f}" == "1 18 79"
    assert f"{half_brown_min(100) / 60:.1f} {half_brown_min(160):.0f} {half_brown_min(200):.1f}" == "4.4 15 3.3"
    # The steps of the check cases.
    assert f"{1e5 * pace(100):.2f} {1e4 * pace(160):.2f} {1e3 * pace(200):.2f}" == "4.39 7.71 3.47"


def test_the_fit_rises_less_than_the_review_s_rule_of_thumb():
    assert f"{times_faster(110):.1f} {times_faster(160) / times_faster(150):.1f}" == "1.7 1.5"
    assert times_faster(110) < RULE[0] < RULE[1]


def test_dry_dough_browns_sooner():
    dry, usual = bake(Setup(water=0.1, minutes=20.0))[-1], OVEN[40]
    assert f"{dry.surface_c:.0f} {100 * dry.surface_brown:.0f}" == "185 71"
    assert f"{usual.surface_c:.0f} {100 * usual.surface_brown:.0f}" == "153 26"


def test_five_measured_ovens_are_met_within_12_per_cent_and_rise_more_steeply():
    found = {oven: bake(Setup(oven_c=oven))[-1].surface_c for oven in TOAST_C}
    off = {oven: found[oven] / crust - 1 for oven, crust in TOAST_C.items()}
    assert f"{found[190.0]:.0f} {100 * off[190.0]:.0f} {found[230.0]:.0f} {100 * off[230.0]:.0f}" == "144 12 182 -4"
    assert max(abs(o) for o in off.values()) == off[190.0]
    assert found[230.0] - found[190.0] < TOAST_C[230.0] - TOAST_C[190.0]


def test_the_study_s_shares_of_the_oven_s_temperature_do_not_fit_its_degrees():
    assert " ".join(f"{share * oven:.0f}" for oven, share in TOAST_SHARE.items()) == "154 203"
    assert all(share * oven > TOAST_C[oven] + 10 for oven, share in TOAST_SHARE.items())


def test_the_study_s_weight_loss_is_more_than_all_the_water_in_its_dough():
    water = DOUGH_WATER / (1 + DOUGH_WATER)
    lost = OVEN[-1].dry_mm / DEPTH_MM * water
    assert f"{100 * lost:.1f} {100 * water:.1f}" == "10.9 36.7"
    assert water < TOAST_LOSS


def test_the_beef_s_brown_layer_is_five_times_as_thick_in_the_hotter_air():
    assert BEEF_MM[210, 20] / BEEF_MM[124, 20] == pytest.approx(5)


def test_boiling_water_away_takes_seven_times_the_heat_of_warming_it():
    warming = WATER_J_KGK * (100 - START_C) / 1000
    assert f"{LATENT_J_KG / 1000:.0f} {warming:.0f} {LATENT_J_KG / 1000 / warming:.0f}" == "2330 318 7"
    assert f"{100 * DOUGH_WATER:.0f}" == "58"


@pytest.mark.parametrize("oven", OVEN_C)
@pytest.mark.parametrize("water", WATER)
def test_only_dry_layers_get_hotter_than_100_c(oven, water):
    for moment in bake(Setup(oven_c=oven, water=water, minutes=60.0)):
        hot = sum(celsius > 100 for celsius in moment.layers_c)
        assert hot <= moment.dry_mm
        assert moment.dry_mm > 0 or moment.surface_c <= 100
        assert moment.surface_c < oven


def test_the_layers_brown_from_outside_and_never_turn_pale_again():
    for moment in OVEN[1:]:
        shades = (moment.surface_brown, *moment.layers_brown)
        assert all(outer >= inner for outer, inner in itertools.pairwise(shades))
    for before, after in itertools.pairwise(OVEN):
        assert after.surface_brown >= before.surface_brown and after.dry_mm >= before.dry_mm


def test_the_run_ends_with_its_time_at_every_end_of_the_sliders():
    for minutes in MINUTES:
        assert len(bake(Setup(minutes=minutes))) == 2 * minutes + 1
    assert OVEN[0].surface_c == START_C and OVEN[0].surface_brown == 0


@pytest.mark.parametrize(
    "change",
    [
        {"way": "pan"},
        {"oven_c": 149.0},
        {"oven_c": 251.0},
        {"water": 0.09},
        {"water": 0.81},
        {"minutes": 4.0},
        {"minutes": 61.0},
        {"minutes": math.nan},
    ],
)
def test_a_setting_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError):
        Setup(**change)


def test_a_temperature_out_of_bounds_is_refused():
    for celsius in (-1.0, 301.0, math.nan):
        with pytest.raises(ValueError):
            pace(celsius)


def test_every_check_case_holds():
    held = {r.key: r for r in results("crust")}
    assert set(held) == {"coolest", "hottest", "pace", "half", "pot", "middle"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['coolest'].expected:.1f} {held['hottest'].expected:.1f}" == "128.5 190.2"
    assert f"{held['pace'].expected:.0f} {held['half'].expected:.1f}" == "79 15.0"
    assert f"{100 * held['pot'].expected:.0f} {held['middle'].expected:.1f}" == "10 70.0"


def test_the_steps_worked_by_hand_are_the_engine_s():
    assert (
        f"{64_151 / 8.314 * (1 / 373.15 - 1 / 473.15):.3f} {1e5 * pace(100):.3f} {2400 * pace(100):.4f}"
        == "4.370 4.394 0.1055"
    )
    assert f"{1 - math.exp(-0.1055):.3f} {0.693 / 7.71e-4:.0f}" == "0.100 899"
    biot, root = 1000 * 0.03 / 0.18, 1.561
    assert (POT_W_M2K, CONDUCTIVITY_W_MK) == (1000, 0.18)
    assert f"{biot:.0f}" == "167"
    # The root lies within its last digit: the tangent is steep there.
    assert (root - 5e-4) * math.tan(root - 5e-4) < biot < (root + 5e-4) * math.tan(root + 5e-4)
    assert f"{4 * math.sin(root) / (2 * root + math.sin(2 * root)):.3f}" == "1.273"
    spread = 0.18 / (402 * 2489)
    assert (
        f"{1e7 * spread:.2f} {spread * 2400 / 0.03**2:.3f} {1.273 * math.exp(-2.438 * 0.48):.3f}" == "1.80 0.480 0.395"
    )
    assert f"{100 - 76 * 0.395:.1f}" == "70.0"
