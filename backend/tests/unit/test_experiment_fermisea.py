"""The Fermi sea in a metal (the page ``fermisea``): the figures its texts state, the sums against integrals of their own, the status
line's cases, the refusals and the check cases."""

import json
import math
from collections.abc import Callable
from pathlib import Path

import pytest

from staunlabor.domain.checks import fermisea as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fermi_sea as e
from staunlabor.domain.experiments.fermi_sea import Setup, figures, filled, levels_ev, speed_km_s

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fermisea"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: What Wikipedia's infobox "copper" gives as its heat, J/(mol K), and the gas constant.
COPPER_J_MOL_K = 24.440
GAS = 8.314462618
LIGHT_KM_S = 299_792.458
COLD = Setup(temperature_k=0.0)
WARM = Setup(temperature_k=900.0)


def _integral(f: Callable[[float], float], low: float, high: float, steps: int = 40_000) -> float:
    """Simpson's rule, on its own."""
    h = (high - low) / steps
    inner = sum((4 if i % 2 else 2) * f(low + i * h) for i in range(1, steps))
    return (f(low) + inner + f(high)) * h / 3


def _summed(setup: Setup, weight: Callable[[float], float], low: float = 0.0) -> float:
    """The mean of ``weight(E)`` over all the electrons, with as many places at ``E`` as ``1.5·√E/E_F^1.5``."""
    edge = figures(setup).edge_ev
    # In v = √E the places' root at the bottom is no trouble.
    places = lambda v: 3 * v * v / edge**1.5 * filled(setup, v * v) * weight(v * v)  # noqa: E731
    return _integral(places, math.sqrt(low), math.sqrt(1.5 * edge))


def test_the_page_starts_with_copper_at_300_kelvin() -> None:
    assert Setup() == Setup("copper", 300.0, "exclusion")
    shown = figures(Setup())
    assert f"{shown.edge_ev:.2f} {shown.top_km_s:.0f} {shown.mean_km_s:.0f}" == "7.03 1573 1180"
    assert f"{1000 * shown.above:.1f} {100 * shown.heat_share:.1f}" == "3.8 1.2"


def test_at_absolute_zero_the_electrons_still_race() -> None:
    shown = figures(COLD)
    assert f"{shown.top_km_s:.0f} {shown.mean_km_s:.0f}" == "1573 1180"
    assert shown.mean_km_s == pytest.approx(0.75 * shown.top_km_s)
    assert (shown.above, shown.heat_share) == (0, 0)
    # Half a per cent of the speed of light, and half of the electrons faster than 1248 km/s.
    assert shown.top_km_s / LIGHT_KM_S == pytest.approx(0.005, abs=3e-4)
    assert f"{shown.top_km_s * 0.5 ** (1 / 3):.0f}" == "1248"
    faster = [ev for ev in levels_ev(COLD) if speed_km_s(ev) > 1248]
    assert len(faster) == e.LEVELS / 2


def test_a_gas_with_as_much_energy_of_motion_would_be_at_32600_kelvin() -> None:
    # Three halves of kT against three fifths of the edge.
    assert figures(COLD).edge_k * (3 / 5) / (3 / 2) == pytest.approx(32_600, abs=50)


def test_without_the_rule_the_electrons_slow_down_to_a_standstill() -> None:
    assert f"{figures(Setup('copper', 900, 'none')).mean_km_s:.0f}" == "186"
    assert figures(Setup("copper", 0, "none")).mean_km_s == 0
    assert set(levels_ev(Setup("copper", 0, "none"))) == {0.0}
    # Maxwell's mean speed, √(8kT/πm).
    by_hand = math.sqrt(8 * e.BOLTZMANN_J_K * 300 / (math.pi * e.ELECTRON_KG)) / 1000
    assert figures(Setup(rule="none")).mean_km_s == pytest.approx(by_hand)
    drawn = [speed_km_s(ev) for ev in levels_ev(Setup(rule="none"))]
    assert sum(drawn) / len(drawn) == pytest.approx(by_hand, rel=2e-3)


def test_with_it_cooling_hardly_changes_their_speed() -> None:
    warm, cold = figures(WARM).mean_km_s, figures(COLD).mean_km_s
    assert f"{warm:.2f} {cold:.2f} {warm - cold:.2f}" == "1179.88 1179.64 0.24"


@pytest.mark.parametrize("metal", e.DENSITY_M3)
@pytest.mark.parametrize("kelvin", [300.0, 1000.0])
def test_the_closed_forms_agree_with_the_integrals(metal: str, kelvin: float) -> None:
    setup = Setup(metal, kelvin)
    shown = figures(setup)
    # No electron is lost, and the speeds and the share above the edge are those of the filled places.
    assert _summed(setup, lambda _: 1.0) == pytest.approx(1, abs=1e-7)
    assert _summed(setup, speed_km_s) == pytest.approx(shown.mean_km_s, rel=1e-6)
    assert _summed(setup, lambda _: 1.0, low=shown.edge_ev) == pytest.approx(shown.above, rel=1e-3)


def test_the_heat_taken_up_is_the_energys_growth() -> None:
    at = lambda kelvin: _summed(Setup("copper", kelvin), lambda ev: ev)  # noqa: E731
    per_degree = (at(310) - at(290)) / 20 * e.EV_J / (1.5 * e.BOLTZMANN_J_K)
    assert per_degree == pytest.approx(figures(Setup()).heat_share, rel=1e-3)


def test_metals_take_up_far_less_heat_than_with_a_gas_of_electrons() -> None:
    gas = 1.5 * GAS
    assert f"{gas:.1f} {gas * figures(Setup()).heat_share:.2f}" == "12.5 0.15"
    # The atoms alone, 3R by Dulong and Petit, come to nearly all that is measured.
    assert f"{COPPER_J_MOL_K:.1f}" == "24.4"
    assert pytest.approx(COPPER_J_MOL_K, rel=0.03) == 3 * GAS


def test_the_heat_portion_and_the_share_above_the_edge() -> None:
    assert f"{e.BOLTZMANN_J_K * 300 / e.EV_J:.3f}" == "0.026"
    assert f"{1000 * figures(Setup()).above:.1f} {1000 * figures(WARM).above:.1f}" == "3.8 11.5"


def test_measured_metals_differ_from_the_model() -> None:
    quote = checks._HEAT.quote
    assert "Be | 0.500 | 0.17" in quote and "Cu | 0.505 | 0.695" in quote
    assert f"{0.695 / 0.505:.2f}" == "1.38"
    assert pytest.approx(1 / 3, abs=0.01) == 0.17 / 0.500


def test_the_drawing_shows_sixty_of_85000_and_slows_them_down() -> None:
    assert 2 * e.LEVELS == 60
    # A cube of copper 10 nm wide.
    assert e.DENSITY_M3["copper"] * 1e-8**3 == pytest.approx(85_000, abs=500)


@pytest.mark.parametrize("metal", e.DENSITY_M3)
def test_the_levels_rise_and_stay_with_the_edge(metal: str) -> None:
    for kelvin in (0.0, 1.0, 300.0, 900.0):
        levels = levels_ev(Setup(metal, kelvin))
        # None of the sixty drawn is above the edge: fewer than one in sixty are.
        assert levels == sorted(levels) and len(set(levels)) == e.LEVELS
        assert levels[0] > 0 and levels[-1] < figures(Setup(metal, kelvin)).edge_ev


def test_the_edge_is_sharp_when_cold_and_soft_when_warm() -> None:
    edge = figures(COLD).edge_ev
    assert (filled(COLD, edge - 0.01), filled(COLD, edge + 0.01)) == (1, 0)
    assert 0.01 < filled(WARM, edge + 0.2) < 0.5 < filled(WARM, edge - 0.2) < 0.99
    # The chance is even a little below the edge.
    assert filled(WARM, edge) < 0.5
    assert filled(Setup("copper", 1.0), 40.0) == 0


def test_beryllium_is_the_fastest_and_gold_the_slowest() -> None:
    top = {metal: figures(Setup(metal, 0.0)).top_km_s for metal in e.DENSITY_M3}
    assert sorted(top, key=top.__getitem__) == ["gold", "copper", "aluminium", "beryllium"]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"metal": "iron"}, "no such metal"),
        ({"rule": "some"}, "no such rule"),
        ({"temperature_k": -1.0}, "0 to 1000"),
        ({"temperature_k": 1001.0}, "0 to 1000"),
        ({"temperature_k": math.nan}, "0 to 1000"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("fermisea")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["above"]
    said = {"edge": "7.03", "speed": "2247", "kelvin": "135400", "average": "0.600", "heat": "0.503", "above": "0.0038"}
    shown = {
        "edge": f"{held['edge'].measured:.2f}",
        "speed": f"{held['speed'].measured:.0f}",
        "kelvin": f"{held['kelvin'].measured:.4g}".replace("1.354e+05", "135400"),
        "average": f"{held['average'].measured:.3f}",
        "heat": f"{held['heat'].measured:.3f}",
        "above": f"{held['above'].measured:.4f}",
    }
    assert shown == said


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["fermisea"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    has(words["at"]["cool"], "273.15")
    has(words["model"]["numbers"], "8.47·10²⁸", "7.03", "1573", "1248", "600")
    has(words["model"]["softened"], "0.026", "7.03", "3.8", "11.5")
    has(words["model"]["heat_numbers"], "12.5", "24.4", "0.15", "1.2")
    has(words["model"]["real"], "1.38")
    has(words["model"]["intro"], "1925", "1927")
    has(words["sweet"]["numbers"], "0.24", "1179.88", "1179.64", "186")
