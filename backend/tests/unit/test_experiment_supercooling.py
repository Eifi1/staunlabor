"""Water below zero (the page ``supercooling``): the figures its texts state; that the curve goes through the waits it is taken
from; that ten tubes freeze as often as the chance says; the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import supercooled_water as engine
from staunlabor.domain.experiments.supercooled_water import HOUR_S, Setup, figures

YEAR_S = 31_557_600
PAGE = figures(Setup())
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/supercooling/en.json"
#: Heneghan and others 2002: the runs without and with the crystal, and the sample, µl.
RUNS_GLASS, RUNS_IODIDE, SAMPLE_UL = 294, 354, 200


def _at(water: str, below_k: float) -> engine.Figures:
    return figures(Setup(water, below_k))  # type: ignore[arg-type]


def test_the_seed_at_eight_below_as_the_page_states_it() -> None:
    assert round(PAGE.seed_nm, 1) == 6.7
    assert round(PAGE.seed_molecules, -3) == 39_000
    assert round(PAGE.bare_kt, -2) == 1500
    assert round(PAGE.helped_kt) == 35
    assert round(_at("iodide", 8).helped_kt, 1) == 2.3
    # The surface leaves about a fiftieth of the hill, the crystal a six-hundredth or so.
    assert round(PAGE.bare_kt / PAGE.helped_kt) == 44
    assert round(PAGE.bare_kt / _at("iodide", 8).helped_kt) == 665


def test_the_page_states_the_sources_runs_and_sample() -> None:
    words = json.loads(WORDS.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["supercooling"]
    sample = f"{SAMPLE_UL / 1000} ml"
    assert f"{RUNS_GLASS} times, and {RUNS_IODIDE} times" in words["model"]["measured"]
    assert sample in words["model"]["measured"] and sample in words["at"]["page"]
    assert "more than 290 times" in words["at"]["page"] and min(RUNS_GLASS, RUNS_IODIDE) > 290
    assert f"From −{engine.TAP_K} °C" in words["at"]["page"]


def test_the_seed_shrinks_with_the_cold() -> None:
    # Many thousands at every setting; how many depends on the cold.
    assert _at("glass", 16).seed_molecules > 4000 and _at("glass", 1).seed_molecules > 1e7
    assert round(_at("glass", 1).seed_nm) == 54
    assert round(_at("glass", 16).seed_nm, 1) == 3.3
    assert _at("glass", 4).seed_nm == pytest.approx(4 * _at("glass", 16).seed_nm)
    # The surface's cost runs from 25 to 35 mJ/m² where it was measured, and the radius with it.
    assert [round(PAGE.seed_nm * gamma / 30, 1) for gamma in (25, 35)] == [5.6, 7.8]


def test_the_waits_the_page_states() -> None:
    assert round(10**PAGE.wait_log10_s / YEAR_S, -4) == 80_000
    assert round(10 ** _at("iodide", 8).wait_log10_s) == 72
    assert [round(100 * _at("glass", below).chance_hour) for below in (11, 12, 13)] == [2, 26, 94]
    assert [round(100 * _at("iodide", below).chance_hour) for below in (4, 5, 6)] == [5, 76, 100]
    assert PAGE.chance_hour < 1e-8


def test_the_curve_goes_through_the_measured_waits_and_stands_colder_without_the_crystal() -> None:
    for below_k, wait_s in engine.WAITS:
        assert 1 / _at("iodide", below_k).rate_s == pytest.approx(wait_s)
        assert 1 / _at("glass", below_k + engine.COLDER_K).rate_s == pytest.approx(wait_s)


def test_the_exponent_is_the_sources_formula() -> None:
    """``W·b³/(T·ΔT²)``: the hill's share times ``T·ΔT²`` is the same at every temperature."""
    constant = {round(_at("glass", b).helped_kt * (273.15 - b) * b * b, 3) for b in (2.0, 8.0, 12.5, 16.0)}
    assert len(constant) == 1


def test_the_hill_is_the_top_of_the_seeds_energy() -> None:
    gain = engine.FUSION_J_KG * engine.ICE_KG_M3 * 8 / engine.MELTING_K

    def energy(r_nm: float) -> float:
        r = r_nm * 1e-9
        joules = 4 * math.pi * r * r * engine.SURFACE_J_M2 - 4 / 3 * math.pi * r**3 * gain
        return joules / (engine.BOLTZMANN * (engine.MELTING_K - 8))

    top = PAGE.seed_nm
    assert energy(top) == pytest.approx(PAGE.bare_kt)
    assert energy(0.99 * top) < energy(top) > energy(1.01 * top)


def test_a_tenth_becomes_ice_and_the_heat_is_even() -> None:
    assert round(100 * PAGE.ice_share) == 10
    assert round(100 * _at("glass", 16).ice_share) == 20
    assert PAGE.ice_share * engine.FUSION_J_KG == pytest.approx(engine.WATER_J_KG_K * 8)
    # Frozen through at once only from here on: far colder than water stays liquid.
    assert round(engine.FUSION_J_KG / engine.WATER_J_KG_K) == 79


def test_the_tap_works_from_270_kelvin_on() -> None:
    assert round(engine.MELTING_K - engine.TAP_K, 2) == 270.0
    assert not _at("glass", 3.1).tap_works
    assert _at("glass", 3.2).tap_works


def test_the_tubes_freeze_as_often_as_the_chance_says() -> None:
    at = _at("glass", 12.5)
    frozen = sum(figures(Setup("glass", 12.5, HOUR_S, seed)).frozen for seed in range(1000))
    assert frozen / (1000 * engine.TUBES) == pytest.approx(at.chance_hour, abs=0.015)
    assert _at("glass", 12.5).frozen == 0


def test_a_frozen_tube_stays_frozen() -> None:
    counts = [figures(Setup("glass", 12.5, HOUR_S * k / 20)).frozen for k in range(21)]
    assert counts == sorted(counts)
    assert counts[-1] > 0
    assert figures(Setup("glass", 8.0, HOUR_S)).frozen == 0
    assert figures(Setup("iodide", 8.0, HOUR_S)).frozen == engine.TUBES


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"water": "salt"}, "in glass, or with silver iodide"),
        ({"below_k": 0.9}, "1 to 16 K"),
        ({"below_k": 16.1}, "1 to 16 K"),
        ({"below_k": math.nan}, "1 to 16 K"),
        ({"elapsed_s": -1}, "watched for an hour"),
        ({"elapsed_s": 3601}, "watched for an hour"),
        ({"seed": 1.5}, "whole number"),
        ({"seed": 10_000}, "whole number"),
    ],
)
def test_refuses(change: dict[str, object], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        Setup(**change)  # type: ignore[arg-type]


def test_the_check_cases_hold() -> None:
    found = {r.key: r for r in results("supercooling")}
    assert list(found) == ["middle", "held", "cooled", "radius", "hill", "ice"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert [key for key, r in found.items() if r.derived] == ["hill", "ice"]
    assert round(found["middle"].measured, 3) == 0.135
    assert round(found["held"].measured, 2) == 0.32
    assert [round(math.exp(-HOUR_S * _at("iodide", b).rate_s), 2) for b in (4.8, 5.0)] == [0.42, 0.24]
    assert round(found["cooled"].measured, 1) == 14.9
    assert round(found["radius"].measured, 2) == 3.57
    assert round(found["hill"].expected) == 1541
    assert round(found["ice"].expected, 1) == 10.1


def test_cooled_steadily_the_crystal_freezes_sooner_than_the_page_says() -> None:
    from staunlabor.domain.checks.supercooling import _half_frozen_k

    assert round(_half_frozen_k("iodide"), 1) == 7.7  # 6.13 measured


def test_the_thermal_energy_and_the_gain_the_legends_state() -> None:
    assert round(engine.BOLTZMANN * (engine.MELTING_K - 8) * 1e21, 2) == 3.66
    assert round(engine.FUSION_J_KG * engine.ICE_KG_M3 * 8 / engine.MELTING_K / 1e6, 2) == 8.96
