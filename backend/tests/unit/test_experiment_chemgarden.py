"""The chemical garden (the page ``chemgarden``): every figure its texts state, the jet against the whole flow, the drops against the published
fit, the borders between no stalk, jet and drops, the refusals and the check cases.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chemgarden_figures as figures
from staunlabor.domain.experiments.chemical_garden import (
    CYLINDER_M,
    DEPTH_M,
    DROP_COPPER_KG_M3,
    DROPS_FROM,
    G_M_S2,
    GLASS_KG_M3,
    GROWS_AT_ML_H,
    GROWS_M_S,
    MEASURED,
    MEASURED_MOL_L,
    TEARS_N,
    TUBE_FROM,
    WIDE_POWER,
    Drop,
    Setup,
    Stalk,
    jet_radius_m,
    stiff_radius_m,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/chemgarden"
PAGE = Setup()
#: Barge and others, Chem. Rev. 115 (2015) 8652, section 6.3: the skins support "physical pressure differences of order 10–1000 Pa before they rupture",
#: the osmotic pressures "are typically of order 10⁷ Pa".
SKIN_PA = (10, 1000)
OSMOTIC_PA = 1e7
#: A steady tube's radius at the page's start, 7 mL/h and 0.05 mol/L, read by eye off EPL's figure 3a, µm.
START_MEASURED_UM = 100


def _stalk(s: Setup) -> Stalk:
    stalk = figures(s).stalk
    assert stalk is not None
    return stalk


def _drop(s: Setup) -> Drop:
    drop = figures(s).drop
    assert drop is not None
    return drop


def test_the_page_starts_with_a_steady_jet():
    now = figures(PAGE)
    stalk = _stalk(PAGE)
    assert (PAGE.flow_ml_h, PAGE.copper_mol_l, now.state, now.drop) == (7.0, 0.05, "jet", None)
    assert now.lighter_kg_m3 == pytest.approx(120, abs=1)
    assert 2000 * stalk.radius_m == pytest.approx(0.30, abs=0.005)
    assert 1000 * stalk.inside_m_s == pytest.approx(28, abs=0.5)
    assert 1000 * stalk.grows_m_s == pytest.approx(0.14, abs=0.005)
    assert 190 < stalk.inside_m_s / stalk.grows_m_s < 200
    # What stays: the stalk's own new volume over the inflow.
    assert stalk.grows_m_s / stalk.inside_m_s == pytest.approx(0.005, abs=0.0002)
    assert stalk.up_s / 60 == pytest.approx(11.5, abs=0.05)
    assert DEPTH_M == 0.1


def test_a_stiff_pipe_would_have_to_be_half_a_millimetre_wide():
    assert 2000 * stiff_radius_m(7, 0.05) == pytest.approx(0.50, abs=0.005)
    # Poiseuille's law, turned round.
    radius, eta = stiff_radius_m(7, 0.05), 0.895e-3 * 1.035
    assert 3.6e9 * math.pi * 119.5 * G_M_S2 * radius**4 / (8 * eta) == pytest.approx(7)


def test_twice_the_flow_makes_the_stalk_a_fifth_wider_and_twice_as_fast():
    twice = _stalk(Setup(14.0, 0.05))
    assert twice.radius_m / _stalk(PAGE).radius_m == pytest.approx(1.20, abs=0.01)
    assert twice.grows_m_s / _stalk(PAGE).grows_m_s == pytest.approx(2)
    power = math.log(jet_radius_m(15, 0.075) / jet_radius_m(2, 0.075)) / math.log(7.5)
    assert power == pytest.approx(0.27, abs=0.005)


def test_the_measured_stalks_are_14_to_25_per_cent_narrower_than_the_jet():
    narrower = [100 * (1 - 1e-6 * um / jet_radius_m(flow, MEASURED_MOL_L)) for flow, um in MEASURED]
    assert (round(min(narrower)), round(max(narrower))) == (14, 25)
    assert MEASURED_MOL_L == 0.075


def test_at_the_pages_start_the_measured_stalk_is_a_third_narrower():
    computed = 1e6 * _stalk(PAGE).radius_m
    assert (f"{2 * START_MEASURED_UM / 1000:.1f}", f"{2 * computed / 1000:.2f}") == ("0.2", "0.30")
    assert 1 - START_MEASURED_UM / computed == pytest.approx(1 / 3, abs=0.01)


def test_the_jet_drags_the_water_glass_along():
    # Closed cylinder, the source's three conditions: the liquids' speeds by differences, ring by ring, against the engine's radius.
    radius, n = _stalk(PAGE).radius_m, 200_000
    inner, outer, lifts = 0.895e-3 * 1.035, 1.74e-3, 119.5 * G_M_S2
    dr = CYLINDER_M / n

    def flows(k: float) -> tuple[float, float]:
        """The water glass's and the jet's flow, m³/s, for a pressure gradient ``k``; the shear at ``r`` is known, so one sum inwards."""
        speed = outside = inside = 0.0
        for i in range(n, 0, -1):
            r = (i - 0.5) * dr
            shear = (k - lifts) * r / 2 if r < radius else k * r / 2 - lifts * radius**2 / (2 * r)
            speed -= shear / (inner if r < radius else outer) * dr
            ring = 2 * math.pi * r * dr * speed
            if r < radius:
                inside += ring
            else:
                outside += ring
        return outside, inside

    (at_0, jet_0), (at_1, jet_1) = flows(0.0), flows(1.0)
    k = -at_0 / (at_1 - at_0)
    assert 3.6e9 * (jet_0 + k * (jet_1 - jet_0)) == pytest.approx(7, rel=0.01)


def test_the_tip_has_its_two_borders():
    assert (TUBE_FROM, DROPS_FROM) == (0.02, 0.1)
    states = [figures(Setup(7.0, copper)).state for copper in (0.01, 0.019, 0.02, 0.099, 0.1, 0.3)]
    assert states == ["none", "none", "jet", "jet", "drops", "drops"]
    assert figures(Setup(7.0, 0.01)).stalk is None
    # At the border the two widths meet, near the flow they were read at.
    assert _stalk(Setup(7.0, 0.1)).radius_m == pytest.approx(jet_radius_m(7.0, 0.1), rel=0.01)


def test_the_drops_the_page_states():
    drop = _drop(Setup(7.0, 0.25))
    assert drop.every_s == pytest.approx(2.5, abs=0.05)
    assert 1000 * drop.step_m == pytest.approx(0.36, abs=0.005)
    # The step does not depend on the flow; the source measured 250 to 750 µm at 0.20 to 0.30 mol/L.
    assert _drop(Setup(15.0, 0.25)).step_m == pytest.approx(drop.step_m)
    for copper in (0.2, 0.25, 0.3):
        assert 250e-6 < _drop(Setup(7.0, copper)).step_m < 750e-6


def test_force_and_density_are_the_published_fit_and_round_to_the_published_numbers():
    a = G_M_S2 * (GLASS_KG_M3 - 999) / TEARS_N * 1e-9
    b = G_M_S2 * DROP_COPPER_KG_M3 / TEARS_N * 1e-9
    assert (round(a, 2), round(b, 1)) == (0.61, 1.6)
    assert (round(1e6 * TEARS_N), round(DROP_COPPER_KG_M3 / 1000, 1)) == (2, 0.3)
    # 2 µN is the weight of 0.2 mg.
    assert pytest.approx(0.2, abs=0.01) == 1e6 * TEARS_N / G_M_S2


def test_the_measured_growth_and_the_measured_widths():
    assert (GROWS_M_S, GROWS_AT_ML_H, WIDE_POWER) == (62e-6, 3.0, 0.18)
    # Read by eye off figure 3a, 7 mL/h: the line runs within 10 µm of the points but for the last bar's half.
    for copper, um in ((0.1, 150), (0.15, 210), (0.2, 242), (0.25, 315), (0.3, 365)):
        assert 1e6 * _stalk(Setup(7.0, copper)).radius_m == pytest.approx(um, abs=17)
    # The glass is 22 mm wide.
    assert 2 * CYLINDER_M == 0.022


def test_the_skin_holds_a_tiny_part_of_the_osmotic_pressure():
    assert OSMOTIC_PA / 1e5 == 100
    assert OSMOTIC_PA / SKIN_PA[1] == 10_000


def test_a_tenth_of_a_mole_of_the_blue_crystals_weighs_25_grams():
    # CuSO4·5H2O; without its water it would be 16 g.
    assert pytest.approx(25, abs=0.05) == 0.1 * (63.546 + 32.06 + 4 * 15.999 + 5 * 18.015)


def test_the_stalk_is_as_long_as_a_finger_within_minutes():
    # 7 cm at the page's start: eight minutes; at the greatest flow under four.
    assert 0.07 / _stalk(PAGE).grows_m_s / 60 == pytest.approx(8, abs=0.1)
    assert 0.07 / _stalk(Setup(15.0, 0.05)).grows_m_s / 60 < 4


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"flow_ml_h": 1.9}, "2 to 15"),
        ({"flow_ml_h": 15.1}, "2 to 15"),
        ({"copper_mol_l": 0.0}, "0.01 to 0.3"),
        ({"copper_mol_l": math.nan}, "0.01 to 0.3"),
    ],
)
def test_it_refuses_what_the_sliders_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_the_check_cases_hold():
    held = {r.key: r for r in results("chemgarden")}
    assert set(held) == {"power", "width", "period", "jet", "step", "rise"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert {key for key, r in held.items() if r.derived} == {"jet", "step", "rise"}
    # The titles' and steps' figures.
    assert f"{held['jet'].expected:.1f} {held['step'].expected:.3f} {held['rise'].expected:.1f}" == "148.5 0.354 11.5"
    assert f"{1 / (0.61 - 1.6 * 0.25):.2f} {3 / 3.6:.3f} {1 / 0.21 / (3 / 3.6):.2f}" == "4.76 0.833 5.71"
    assert f"{0.062 * 7 / 3:.3f} {100 / (0.062 * 7 / 3):.0f}" == "0.145 691"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_figures_stand_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["chemgarden"]
    comma = code in ("es", "fr", "it", "hu")
    for part, key, stated in (
        ("model", "bursts", "100 10 1000"),
        ("model", "rises", "120"),
        ("model", "tips", "0.02 0.1 0.25 7 2.5 0.36"),
        ("computed", "syringe", "2003 2004"),
        ("computed", "grows", "0.062 3"),
        ("computed", "drop", "2 0.2"),
        ("computed", "wide", "7 0.18"),
        ("computed", "left_out", "1 25 22 0.4"),
        ("sweet", "through", "7 0.05 28 0.14 200"),
        ("play", "copper_hint", "0.1 25"),
        ("sweet", "jet_first", "7 0.05 0.30 0.2 0.50"),
        ("sweet", "chart_caption", "0.075 14 25"),
        ("sweet", "fourth", "14 7 20 0.27"),
        ("sweet", "life", "1646"),
    ):
        for figure in stated.split():
            assert (figure.replace(".", ",") if comma else figure) in words[part][key], (part, key, figure)
