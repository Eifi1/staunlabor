"""The engine of the hob that stays cold against the physics its page states.

Every figure in the page's sentences is asserted here: the skin of 0.11 mm in steel and
0.55 in aluminium, the square's 2.09 and 0.052 mΩ; the 2.28 and 0.118 Ω the pans add to
a coil of 0.144; 1800 W at 28.1 A with 114 W in the coil, against 106 and 129 W for
aluminium at 30 A; the foil of 0.016 mm that heats like steel; the best thickness, alike
for every metal; the lifted pan; more frequency; the litre's three minutes; the efficiencies
EPRI measured; the integral against another quadrature and Maxwell's sheet against a
one-dimensional solution step by step; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import induction_cooker as hob
from staunlabor.domain.experiments import inductionhob_figures

pytestmark = pytest.mark.unit

PAGE = hob.Setup()
ALUMINIUM = replace(PAGE, metal="aluminium")
FOIL = replace(ALUMINIUM, thickness_mm=0.016)

#: What EPRI measured (Sweeney et al. 2014, table 2), %: large vessel and small, at full power.
MEASURED = {"induction": ((77.6, 77.4), (77.2, 75.1)), "coil": ((83.4, 41.5),), "gas": ((35.2, 30.2),)}

#: What is usual at a hob, kHz (Wikipedia, "Induction cooking": "typically ~25–50 kHz").
USUAL_KHZ = (25, 50)


def test_the_page_s_hob_is_aceros_coil_under_five_millimetres_and_a_steel_pan():
    assert (PAGE.metal, PAGE.thickness_mm, PAGE.gap_mm, PAGE.khz, PAGE.asked_w) == ("steel", 3.0, 5.0, 24.0, 1800.0)
    assert (hob.TURNS, hob.INNER_M, hob.OUTER_M, hob.STRANDS, hob.STRAND_M) == (25, 0.025, 0.075, 30, 0.2e-3)
    assert f"{hob.coil_ohm():.3f}" == "0.144" and hob.MOST_A == 30.0
    assert hob.METALS["steel"][1] == hob.METALS["magnetic"][1] == 200
    # The usual frequencies lie within the slider's; the page's own is Acero's, a kilohertz below them.
    assert USUAL_KHZ == (25, 50) and PAGE.khz == USUAL_KHZ[0] - 1
    assert all(replace(PAGE, khz=float(khz)).khz == khz for khz in USUAL_KHZ)


def test_the_skin_is_0_11_mm_in_steel_and_five_times_as_deep_in_aluminium():
    steel, aluminium = inductionhob_figures(PAGE), inductionhob_figures(ALUMINIUM)
    assert f"{steel.skin_mm:.2f}" == "0.11" and f"{aluminium.skin_mm:.2f}" == "0.55"
    assert round(aluminium.skin_mm / steel.skin_mm, 1) == 5.0
    assert f"{steel.sheet_mohm:.2f}" == "2.09" and f"{aluminium.sheet_mohm:.3f}" == "0.052"
    assert round(steel.sheet_mohm / aluminium.sheet_mohm) == 40
    # Aluminium conducts eight times as well as the steel; that and the skin make the forty.
    assert round(hob.METALS["steel"][0] / hob.METALS["aluminium"][0]) == 8
    # Four times the frequency, half the skin.
    assert hob.skin_m(replace(PAGE, khz=96.0)) == pytest.approx(hob.skin_m(PAGE) / 2, rel=1e-12)


def test_wikipedia_s_table_follows_but_for_its_misprinted_copper():
    inches = {"steel": 0.004, "magnetic": 0.007, "stainless": 0.112, "aluminium": 0.022, "copper": 0.017}
    for metal, inch in inches.items():
        skin = hob.skin_m(replace(PAGE, metal=metal)) / 0.0254
        assert skin == pytest.approx(inch, abs=0.0021 if metal == "stainless" else 0.0006), metal
    assert hob.METALS["copper"][0] == pytest.approx(10 * 0.00173e-6, rel=1e-12)


def test_the_steel_pan_gets_1800_w_and_the_coil_keeps_114():
    f = inductionhob_figures(PAGE)
    assert f"{f.pan_ohm:.2f}" == "2.28" and f"{f.coil_a:.1f}" == "28.1" and not f.limited
    assert f.pan_w == pytest.approx(1800, rel=1e-12) and f"{f.coil_w:.0f}" == "114"
    assert f"{100 * f.share:.0f}" == "94"
    assert f"{f.boil_s:.0f}" == "186" and f"{f.boil_s / 60:.1f}" == "3.1"


def test_an_aluminium_pan_gets_106_w_at_most_less_than_the_coil():
    steel, f = inductionhob_figures(PAGE), inductionhob_figures(ALUMINIUM)
    assert f"{f.pan_ohm:.3f}" == "0.118" and f.limited and f.coil_a == 30.0
    assert f"{f.pan_w:.0f}" == "106" and f"{f.coil_w:.0f}" == "129" and f"{100 * f.share:.0f}" == "45"
    assert round(steel.pan_ohm / f.pan_ohm) == 19
    copper = inductionhob_figures(replace(PAGE, metal="copper"))
    assert f"{copper.pan_w:.0f}" == "83" and copper.pan_w < copper.coil_w


def test_household_foil_heats_as_well_as_the_steel_pan():
    steel, thick, foil = (inductionhob_figures(s) for s in (PAGE, ALUMINIUM, FOIL))
    assert f"{foil.sheet_mohm:.2f}" == "1.78" and round(foil.sheet_mohm / thick.sheet_mohm) == 34
    assert f"{foil.pan_ohm:.2f}" == "2.73" and foil.pan_ohm > steel.pan_ohm
    assert foil.pan_w == pytest.approx(1800, rel=1e-12) and f"{100 * foil.share:.0f}" == "95"
    assert round(thick.skin_mm / 0.016) == 34


def test_every_metal_has_a_best_thickness_and_all_reach_nearly_the_same():
    grid = [10 ** (-3 + 4 * k / 200) for k in range(201)]
    most = {m: max((hob.pan_ohm(replace(PAGE, metal=m, thickness_mm=d)), d) for d in grid) for m in hob.METALS}
    assert f"{most['aluminium'][1]:.3f}" == "0.009"
    assert all(2.85 < ohm < 3.07 for ohm, _ in most.values())
    # Too thin is no good either: hardly any current runs.
    assert hob.pan_ohm(replace(ALUMINIUM, thickness_mm=0.001)) < 0.3 * most["aluminium"][0]


def test_a_lifted_pan_gets_less_782_w_two_centimetres_above_the_coil():
    lifted = inductionhob_figures(replace(PAGE, gap_mm=20.0))
    assert lifted.limited and f"{lifted.pan_w:.0f}" == "782"
    powers = [hob.pan_ohm(replace(PAGE, gap_mm=g)) for g in (4.0, 5.0, 10.0, 20.0, 50.0)]
    assert powers == sorted(powers, reverse=True)


def test_four_times_the_frequency_doubles_what_aluminium_takes():
    fast = inductionhob_figures(replace(ALUMINIUM, khz=100.0))
    assert f"{fast.pan_w:.0f}" == "219" and f"{100 * fast.share:.0f}" == "63"
    assert 2.0 < fast.pan_w / inductionhob_figures(ALUMINIUM).pan_w < 2.1


def test_non_magnetic_stainless_steel_heats_better_the_thinner_it_is():
    thick = inductionhob_figures(replace(PAGE, metal="stainless"))
    thin = inductionhob_figures(replace(PAGE, metal="stainless", thickness_mm=1.0))
    assert thick.limited and thin.limited and thin.pan_w > 2 * thick.pan_w
    assert f"{thick.skin_mm:.1f}" == "2.8"


def test_the_sheet_s_resistance_is_the_field_solved_layer_by_layer():
    """``dE/dx = jωμH``, ``dH/dx = σE`` from the far face, where the field is naught, by
    classical Runge–Kutta: the resistance is the real part of ``E/H`` at the near face."""
    for s in (ALUMINIUM, replace(PAGE, metal="stainless"), FOIL, replace(PAGE, thickness_mm=0.3)):
        rho, mu_r = hob.METALS[s.metal]
        drag, sigma = 2j * math.pi * s.khz * 1000 * hob.MU_0 * mu_r, 1 / rho
        e, h, steps = 1 + 0j, 0j, 2000
        dx = s.thickness_mm / 1000 / steps
        fields = [abs(e)]
        for _ in range(steps):
            k1 = (drag * h, sigma * e)
            k2 = (drag * (h + dx / 2 * k1[1]), sigma * (e + dx / 2 * k1[0]))
            k3 = (drag * (h + dx / 2 * k2[1]), sigma * (e + dx / 2 * k2[0]))
            k4 = (drag * (h + dx * k3[1]), sigma * (e + dx * k3[0]))
            e += dx / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])
            h += dx / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
            fields.append(abs(e))
        assert hob.sheet_ohm(s) == pytest.approx((e / h).real, rel=1e-8)
        assert hob.current_share(s, 0.25) == pytest.approx(fields[1500] / fields[-1], rel=1e-8)
        assert hob.current_share(s, 1.0) == pytest.approx(fields[0] / fields[-1], rel=1e-8)


def test_the_current_has_fallen_to_a_third_one_skin_up_in_a_thick_bottom():
    assert hob.current_share(PAGE, 0.0) == 1.0
    assert hob.current_share(PAGE, hob.skin_m(PAGE) * 1000 / 3) == pytest.approx(math.exp(-1), rel=1e-9)
    # In the foil it is the same from face to face.
    assert hob.current_share(FOIL, 1.0) == pytest.approx(1, abs=1e-3)


def test_a_real_kitchen_loses_more_and_a_coil_hob_can_do_as_well():
    induction = [v for pair in MEASURED["induction"] for v in pair]
    assert round(min(induction)) == 75 and round(max(induction)) == 78
    ((large, small),) = MEASURED["coil"]
    assert round(large) == 83 and round(small + 1e-9) in (41, 42) and large > max(induction) > small
    # The page's share counts neither the electronics nor the heat lost to the room.
    assert 100 * inductionhob_figures(PAGE).share > max(induction)


def test_the_engine_refuses_what_no_hob_can_be():
    for metal in ("glass", ""):
        with pytest.raises(ValueError, match="no metal"):
            replace(PAGE, metal=metal)
    for name, values, words in (
        ("thickness_mm", (0.0, 21.0, math.nan), "mm thick"),
        ("gap_mm", (3.9, 101.0, math.nan), "above the coil"),
        ("khz", (9.0, 201.0, math.inf), "kHz"),
        ("asked_w", (49.0, 5001.0, math.nan), "asked for"),
    ):
        for value in values:
            with pytest.raises(ValueError, match=words):
                replace(PAGE, **{name: value})
    for share in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="between its two faces"):
            hob.current_share(PAGE, share)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("inductionhob")}
    assert list(found) == ["skin", "square", "foil", "coil", "pan", "boil"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["boil"]
    assert f"{found['skin'].expected:.3f}" == "0.559" and f"{found['skin'].measured:.3f}" == "0.548"
    assert f"{found['square'].expected:.1f}" == "3.5" and f"{found['square'].measured:.2f}" == "3.43"
    assert f"{found['foil'].expected:.2f}" == "1.78"
    assert f"{found['coil'].expected:.1f}" == "129.3"
    assert f"{found['pan'].expected:.3f}" == "2.277"
    assert f"{found['boil'].expected:.0f}" == "186"
    assert 4184 * 80 == 334_720
