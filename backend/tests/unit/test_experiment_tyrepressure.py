"""A car on four postcards: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import tyrepressure as checks
from staunlabor.domain.experiments import (
    tyre_footprint as engine,
)
from staunlabor.domain.experiments import (
    tyrepressure_compared,
    tyrepressure_figures,
    tyrepressure_per_kg_cm2,
)

PAGE = engine.Rig()
BIKE = engine.BIKE
POUND_KG = 0.45359237
PSI_BAR = POUND_KG * 9.80665 / 2.54**2 / 10


def test_the_page_starts_with_a_car_of_1400_kg_on_four_patches_the_size_of_a_postcard():
    assert (PAGE.kind, PAGE.mass_kg, PAGE.bar) == ("car", 1400.0, 2.3)
    f = tyrepressure_figures(PAGE)
    assert f"{f.patch_cm2:.0f} {f.postcards:.2f} {f.total_cm2:.0f}" == "149 0.96 597"
    # A little less than a sheet of A4, which is four postcards but for a millimetre.
    assert 0.95 < f.total_cm2 / (21.0 * 29.7) < 0.96
    assert f"{f.load_n:.0f} {f.long_cm:.1f} {f.wide_cm:.1f}" == "3432 9.9 15.0"


def test_half_the_air_and_twice_the_weight_both_double_the_patch():
    one = engine.figures(PAGE).patch_cm2
    half = engine.figures(replace(PAGE, bar=1.15))
    assert half.patch_cm2 == pytest.approx(2 * one, rel=1e-12)
    assert f"{half.patch_cm2:.0f} {half.postcards:.2f}" == "298 1.92"
    assert engine.figures(replace(PAGE, mass_kg=2800.0)).patch_cm2 == pytest.approx(2 * one, rel=1e-12)


def test_the_ground_feels_the_tyres_pressure_whatever_the_vehicle_weighs():
    for rig in (PAGE, BIKE, replace(PAGE, mass_kg=2200.0), replace(BIKE, mass_kg=15.0)):
        f = engine.figures(rig)
        assert f.load_n / (f.patch_cm2 / 1e4) == pytest.approx(rig.bar * 1e5, rel=1e-12)


def test_the_bicycle_presses_2_6_times_as_hard_as_the_car_and_a_person_far_less():
    assert (BIKE.mass_kg, BIKE.bar) == (85.0, 6.0)
    f = engine.figures(BIKE)
    assert f"{f.patch_cm2:.2f} {f.postcards:.2f} {BIKE.bar / PAGE.bar:.1f}" == "6.95 0.04 2.6"
    assert f"{engine.figures(PAGE).times_shoes:.1f}" == "13.5"


def test_the_drawn_patch_has_the_patchs_area():
    for bar in (3.0, 6.0, 9.0):
        f = engine.figures(replace(BIKE, bar=bar))
        assert math.pi / 4 * f.long_cm * f.wide_cm == pytest.approx(f.patch_cm2, rel=1e-12)
        assert f.long_cm / f.wide_cm == pytest.approx(6.7)
    f = engine.figures(replace(PAGE, bar=1.0))
    assert f.long_cm * f.wide_cm == pytest.approx(f.patch_cm2, rel=1e-12) and f.wide_cm == pytest.approx(15)


def test_the_drawings_have_room_for_the_largest_patches_the_sliders_reach():
    # The patch's drawing is 520 units wide and has 11 to a centimetre; its bicycle's tyre is 2.8 cm wide in the view below.
    assert engine.figures(engine.Rig("car", 2200.0, 1.0)).long_cm * 11 < 500
    assert engine.figures(engine.Rig("bike", 150.0, 3.0)).wide_cm < 2.8


def test_the_squares_of_ground_that_carry_a_kilogram():
    squares = [f"{tyrepressure_per_kg_cm2(kpa):.2f}" for kpa in engine.GROUNDS_KPA.values()]
    assert squares == ["28.02", "5.77", "0.58", "0.16"]
    assert engine.GROUNDS_KPA == {"snowshoes": 3.5, "shoes": 17.0, "horse": 170.0, "racer": 620.0}
    with pytest.raises(ValueError, match="above naught"):
        engine.per_kg_cm2(0.0)


def test_a_real_tyre_keeps_more_of_its_patch_than_the_rule_says():
    rows = {bar: (print_, rule) for bar, print_, rule in tyrepressure_compared()}
    assert len(rows) == 10 and rows[2.0] == (100.0, 100.0)
    # At 1 bar a good one and a half times the patch and not twice; at 0.5 bar just under twice and not four times.
    assert f"{rows[1.0][0]:.0f} {rows[1.0][1]:.0f}" == "157 200"
    assert f"{rows[0.5][0]:.0f} {rows[0.5][1]:.0f}" == "192 400"
    assert f"{100 * 100 / rows[1.0][0]:.0f}" == "64"
    assert rows[1.8][0] == rows[2.0][0] == rows[2.2][0]


def test_the_land_cruisers_print_grew_1_7_times_where_the_rule_says_2_7():
    # ARB 2011: 19 cm long at 40 psi, 33 cm at 15 psi, 23.5 cm wide at both.
    assert f"{33 / 19:.1f} {40 / 15:.1f}" == "1.7 2.7"
    assert f"{40 * PSI_BAR:.1f} {15 * PSI_BAR:.1f}" == "2.8 1.0"


def test_the_three_summer_tyres_stood_on_more_than_the_rule_gives():
    patches = [(rubber + void) * 2.54**2 for rubber, void in ((23.0, 11.5), (23.9, 9.2), (23.7, 12.3))]
    assert f"{min(patches):.0f} {max(patches):.0f} {sum(patches) / 3:.0f}" == "214 232 223"
    rule = checks.CASES[3].measured()
    assert f"{rule:.0f} {970 * POUND_KG:.0f} {32 * PSI_BAR:.1f}" == "196 440 2.2"
    # Weighed by its patches a car on them comes out 9 to 19 % too heavy.
    assert [f"{100 * (edge(patches) / rule - 1):.0f}" for edge in (min, max)] == ["9", "19"]


def test_what_the_check_cases_say_in_words():
    spelt = [f"{c.expected():.{d}f}" for c, d in zip(checks.CASES, (2, 1, 2, 0, 0), strict=True)]
    assert spelt == ["6.45", "2.7", "4.62", "223", "1"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    _, light, printed, summer, card = checks.CASES
    assert f"{100 * light.measured():.0f} {printed.measured():.2f}" == "269 4.41"
    assert f"{100 * (printed.expected() / printed.measured() - 1):.0f}" == "5"
    assert f"{100 * (1 - summer.measured() / summer.expected()):.0f}" == "12"
    assert [f"{float(c.setting['mass_kg']):.1f}" for c in checks.CASES] == ["90.7", "19.2", "62.0", "1759.9", "1457.9"]
    assert f"{100 * PSI_BAR:.1f}" == "6.9" and card.setting["bar"] == 2.3
    assert f"{10.5 * 14.8:.1f} {23 * 155.4:.0f} {4 * 23 * 155.4:.0f}" == "155.4 3574 14297"


@pytest.mark.parametrize(
    "wrong",
    [
        {"kind": "bus"},
        {"mass_kg": 9.0},
        {"mass_kg": 5001.0},
        {"mass_kg": math.nan},
        {"bar": 0.1},
        {"bar": 15.1},
        {"bar": math.nan},
    ],
)
def test_what_is_no_vehicle_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
