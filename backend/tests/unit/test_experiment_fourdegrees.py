"""Colder, and yet bigger: every figure the page's prose states, the turn of the level, the freezing, the packing of ice, and
what the engine refuses."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import fourdegrees as checks
from staunlabor.domain.experiments import water_anomaly as e
from staunlabor.domain.experiments.freezing_lake import DENSEST_KG_M3, density_kg_m3

LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/fourdegrees"
BORE_MM2 = math.pi / 4 * 1.5**2


def _figures(vessel: e.Vessel = "lab", temp_c: float = 12.0, frozen: float = 0.0) -> e.FourdegreesFigures:
    return e.figures(e.Setup(vessel, temp_c, frozen))


@pytest.mark.parametrize(("vessel", "turn"), [("quartz", 4.09), ("lab", 4.61), ("glass", 5.62)])
def test_the_level_is_lowest_a_little_above_the_densest_water(vessel: e.Vessel, turn: float) -> None:
    lowest = e.lowest_c(vessel)
    assert lowest == pytest.approx(turn, abs=0.005)
    # No level on a fine grid lies below it.
    least = e.level_mm(vessel, lowest)
    assert all(e.level_mm(vessel, k / 100) >= least for k in range(1201))
    assert _figures(vessel, lowest).above_mm == 0


def test_the_level_is_what_the_water_grows_more_than_the_flask() -> None:
    for vessel, gamma in (("quartz", 1.77e-6), ("lab", 9.9e-6), ("glass", 25.5e-6)):
        for temp in (0.0, 3.0, 7.5, 12.0):
            water_mm3 = 250_000 * (DENSEST_KG_M3 / density_kg_m3(temp) - 1)
            flask_mm3 = 250_000 * gamma * (temp - 3.983035)
            assert e.level_mm(vessel, temp) == pytest.approx(40 + (water_mm3 - flask_mm3) / BORE_MM2, abs=1e-9)
    # A millilitre fills 566 mm of the tube, and a drop of a twentieth of one, centimetres.
    assert round(1000 / BORE_MM2) == 566
    assert 50 / BORE_MM2 > 20


def test_water_is_densest_at_3_98_degrees() -> None:
    assert density_kg_m3(3.98) == pytest.approx(999.975, abs=5e-4)
    assert max(density_kg_m3(k / 100) for k in range(4001)) == density_kg_m3(3.98)
    assert density_kg_m3(0) == pytest.approx(999.84, abs=0.005)


def test_from_four_degrees_to_naught_the_water_grows_by_a_thirtieth_of_a_millilitre_and_by_ice_almost_700_times_that() -> (
    None
):
    cold, solid = _figures(temp_c=0.0), _figures(temp_c=0.0, frozen=1.0)
    assert cold.swollen_ml == pytest.approx(0.033, abs=5e-4)
    assert cold.above_mm == pytest.approx(24.7, abs=0.05)
    assert solid.swollen_ml == pytest.approx(22.7, abs=0.05)
    assert 680 < solid.swollen_ml / cold.swollen_ml < 700
    assert solid.level_mm == pytest.approx(12_900, abs=50)
    assert solid.spilled_ml == pytest.approx(22.1, abs=0.05)
    assert solid.density_kg_m3 == pytest.approx(e.ICE_KG_M3, rel=1e-12)


def test_the_tube_runs_over_at_2_6_percent_of_ice() -> None:
    assert _figures(temp_c=0.0, frozen=0.0260).spilled_ml == 0
    assert _figures(temp_c=0.0, frozen=0.0265).spilled_ml > 0
    # What has run out and what stands in the tube are together what the water grew more than the flask.
    over = _figures(temp_c=0.0, frozen=0.5)
    assert over.spilled_ml == pytest.approx((over.level_mm - 400) * BORE_MM2 / 1000)


def test_ice_is_8_3_percent_lighter_and_takes_an_eleventh_more_room_so_a_vessel_may_be_91_7_percent_full() -> None:
    water, ice = density_kg_m3(0), e.ICE_KG_M3
    assert 100 * (1 - ice / water) == pytest.approx(8.3, abs=0.05)
    assert 100 * (water / ice - 1) == pytest.approx(9.07, abs=0.005)
    assert water / ice - 1 == pytest.approx(1 / 11, abs=1e-3)
    assert 100 * ice / water == pytest.approx(91.7, abs=0.05)


def test_the_makers_readings_turn_at_four_degrees_and_climb_further_than_the_model() -> None:
    readings = dict(e.readings())
    assert len(readings) == 30
    assert readings[4.0] == 0
    assert readings[12.0] == pytest.approx(63.9)
    assert _figures().above_mm == pytest.approx(56.4, abs=0.05)
    assert 1 - _figures().above_mm / readings[12.0] == pytest.approx(0.12, abs=0.005)
    assert readings[0.5] > _figures(temp_c=0.5).above_mm
    # On the page: the reading itself where there is one, halfway between two of them their mean.
    assert _figures().reading_mm == pytest.approx(63.9)
    assert _figures(temp_c=11.75).reading_mm == pytest.approx((58.7 + 63.9) / 2)
    nothing = [_figures("glass"), _figures(temp_c=0.4), _figures(temp_c=0.0, frozen=0.1)]
    assert [shown.reading_mm for shown in nothing] == [None, None, None]


def test_a_molecule_of_ice_has_four_neighbours_and_the_room_of_eight_little_cubes() -> None:
    distance, tight = e.packing()
    assert distance == pytest.approx(2.77, abs=0.005)
    assert tight == pytest.approx(1996, abs=0.5)
    # Eight molecules to a cube of the diamond lattice, whose edge is 4/√3 neighbours' distances.
    edge_m = 4 / math.sqrt(3) * distance * 1e-10
    assert 8 * e.MOLECULE_KG / edge_m**3 == pytest.approx(e.ICE_KG_M3)


def test_every_check_holds_within_its_tolerance() -> None:
    for case in checks.CASES:
        assert abs(case.measured() / case.expected() - 1) <= case.tolerance, case.key


@pytest.mark.parametrize(
    ("vessel", "temp_c", "frozen", "says"),
    [
        ("tin", 4.0, 0.0, "quartz, lab, glass"),
        ("lab", -0.1, 0.0, "0 to 12"),
        ("lab", 12.1, 0.0, "0 to 12"),
        ("lab", math.nan, 0.0, "0 to 12"),
        ("lab", 0.0, 1.1, "from 0 to 1"),
        ("lab", 4.0, 0.5, "only at 0"),
    ],
)
def test_it_refuses_what_the_flask_cannot_be(vessel: e.Vessel, temp_c: float, frozen: float, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        e.Setup(vessel, temp_c, frozen)


def test_the_seven_languages_state_the_same_figures() -> None:
    stated = {
        "model": ["566", "3.98", "4.1", "4.6", "5.6", "0.033", "22.7", "700", "2.6", "91.7"],
        "computed": ["999.975", "63.9", "56.4", "4.0", "4.6", "2.77", "1996", "917", "40"],
        "sweet": ["8.3"],
    }
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["fourdegrees"]
        for part, figures in stated.items():
            text = " ".join(words[part].values())
            text = text.replace(",", ".") if code in ("es", "fr", "it", "hu") else text.replace(",", "")
            for figure in figures:
                assert figure in text, (code, part, figure)
