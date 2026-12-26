"""Counting the atoms of a silicon ball: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import countatoms as checks
from staunlabor.domain.experiments import avogadro_count as engine
from staunlabor.domain.experiments import countatoms_figures, countatoms_modern

PAGE = engine.Setup()
BEST = replace(PAGE, diameter_off_nm=0.5)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/countatoms"


def test_the_page_starts_with_the_sphere_of_2015_read_to_a_hundredth_of_a_millimetre():
    f = countatoms_figures(PAGE)
    assert PAGE.diameter_off_nm == 1e4  # 0.01 mm
    assert f"{PAGE.diameter_mm:.1f} {f.mass_g:.1f} {f.volume_cm3:.3f}" == "93.7 999.7 430.891"
    assert f"{f.boxes:.2e} {f.atoms:.2e} {f.atoms_per_kg:.2e}" == "2.69e+24 2.15e+25 2.15e+25"
    assert f"{engine.SPACING_PM / 1000:.3f}" == "0.543"
    assert f"{f.avogadro_e23:.7f}" == "6.0221407"
    assert (len(str(int(f.atoms))), f.known_digits, countatoms_figures(BEST).known_digits) == (26, 4, 8)


def test_a_box_holds_eight_atoms_by_corners_faces_and_inside():
    assert engine.ATOMS_A_BOX == 8 / 8 + 6 / 2 + 4


def test_counting_one_by_one_would_never_end():
    years = countatoms_figures(PAGE).atoms_per_kg / 1e6 / (365.25 * 86_400)
    assert f"{years / 1e9:.0f}" == "682"


def test_the_best_readings_leave_seventeen_micrograms_open():
    f = countatoms_figures(BEST)
    assert f"{f.atoms * f.part:.1e}" == "3.6e+17"
    assert f"{f.mass_g * f.part * 1e6:.0f}" == "17"
    assert f"{f.part * 1e9:.0f}" == "17"
    # Better than the goal of 1 part in 50 million, though without the rest of the budget: 21 with it.
    assert f.part < 2e-8 < 21e-9


def test_a_reading_off_by_its_uncertainty_moves_the_count_by_as_much():
    off = replace(PAGE, diameter_mm=PAGE.diameter_mm + PAGE.diameter_off_nm / 1e6)
    share = countatoms_figures(off).atoms / countatoms_figures(PAGE).atoms - 1
    assert share == pytest.approx(countatoms_figures(PAGE).diameter_part, rel=2e-4)
    twice = replace(PAGE, diameter_mm=100.0), replace(PAGE, diameter_mm=50.0)
    assert countatoms_figures(twice[0]).atoms / countatoms_figures(twice[1]).atoms == pytest.approx(8)


def test_the_larger_uncertainty_decides_almost_alone():
    f = countatoms_figures(replace(BEST, spacing_off_fm=0.01))
    assert f.spacing_part > 3 * f.diameter_part
    assert f.part < 1.05 * f.spacing_part


def test_at_least_one_digit_is_known_whatever_the_readings():
    for tenths in range(200, 1201):
        f = countatoms_figures(engine.Setup(tenths / 10, 1e5, 1e4))
        assert f.known_digits >= 1


def test_the_zoom_goes_from_thirty_centimetres_to_a_few_boxes():
    assert f"{countatoms_figures(PAGE).window_nm:.0e}" == "3e+08"
    near = countatoms_figures(replace(PAGE, zoom=8.2))
    assert 3 < near.boxes_across < 4
    assert countatoms_figures(replace(PAGE, zoom=1.0)).window_nm == 3e7


def test_perrins_values_lie_between_60_and_75_almost_all_above_todays():
    assert len(engine.WAYS) == 12
    single = [low for _, low, high in engine.WAYS if low == high]
    assert (len(single), min(single), max(single)) == (10, 60, 75)
    assert [value for value in single if value < 10 * engine.TODAY_E23] == [60]
    assert f"{10 * engine.TODAY_E23:.1f}" == "60.2"


def test_two_spheres_and_one_balance_agree_and_the_other_is_two_uncertainties_off():
    rows = {row.key: row for row in countatoms_modern()}
    for key in ("s5", "s8", "nrc"):
        assert abs(rows[key].away) < rows[key].off
    assert abs(rows["s5"].away - rows["nrc"].away) < math.hypot(rows["s5"].off, rows["nrc"].off)
    assert 2 < rows["nist"].away / rows["nist"].off < 2.3
    # They fit the chart's axis, from −5 to 20.
    assert all(row.away - row.off > -5 and row.away + row.off < 20 for row in rows.values())
    # Drawn some five million times finer: 25 parts in 10⁸ across, where Perrin's chart has 80 in 60.2.
    finer = 80 / 60.2 / 25e-8
    assert f"{finer / 1e6:.0f}" == "5"


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert f"{999.698359 / 27.97697009:.4f}" == "35.7329"
    assert f"{checks.CASES[-1].expected():.5e}" == "2.15189e+25"


def test_the_figures_stand_in_the_text_as_they_are_here():
    text = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["countatoms"]
    said = {
        ("at", "ball"): ("93.7 mm", "999.7 g"),
        ("play", "diameter_hint"): (f"{PAGE.diameter_mm} mm",),
        ("play", "spacing_off_hint"): (f"{engine.SPACING_PM} pm",),
        ("model", "volume"): ("430.891 cm³",),
        ("model", "count"): ("0.543 nm", "2.69·10²⁴", "2.15·10²⁵"),
        ("model", "mole"): ("28 g", "6.0221407·10²³"),
        ("computed", "digits"): ("26 Ziffern", "das 4", "es 8"),
        ("computed", "left_out"): ("21 Teile", "hier 17"),
        ("sweet", "answer"): ("2.15·10²⁵",),
        ("sweet", "never"): ("680 Milliarden", "3.6·10¹⁷", "17 µg"),
        ("sweet", "ways"): ("zwischen 60 und 75", "ersten fünf"),
        ("sweet", "kilogram"): (f"{engine.TODAY_E23}·10²³",),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"diameter_mm": 19.0},
        {"diameter_mm": 121.0},
        {"diameter_mm": math.nan},
        {"diameter_off_nm": 0.0},
        {"diameter_off_nm": 1.1e5},
        {"spacing_off_fm": 0.0},
        {"spacing_off_fm": 1.1e4},
        {"zoom": -0.1},
        {"zoom": 8.3},
    ],
)
def test_what_is_no_such_ball_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
