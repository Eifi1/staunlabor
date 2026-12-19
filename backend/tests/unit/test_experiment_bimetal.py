"""The strip of two metals' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
strip, steel on brass, half a millimetre each and 100 mm long, flat at 20 °C;
warmed by 100 K brass would lengthen by 0.19 mm and steel by 0.108 mm, the
strip bends up, brass outside, its tip 6.0 mm up, 73 times the 0.082 mm
between them, a radius of 83 cm, turned by 6.9°; 10.7 mm at 200 °C, 3.6 mm
down at −40 °C, 0.06 mm a kelvin; the balance of forces and moments against
Timoshenko's and Villarceau's formulas for every pair; the best thicknesses,
steel 0.42 mm on brass 0.58 mm, 2.6 % more, the page's 97.5 % of it; half the
thickness twice the bend, twice the length four times; invar on brass 13.2 mm,
on aluminium 15.7 mm, copper on brass 1.5 mm; the arc and its highest tip,
0.7246 of the length; the contact 3 mm above at 70.1 °C, swapped at −30.1 °C;
the coil of invar on brass turning 2.28° a kelvin, 91.2° at 60 °C; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bimetal, bimetal_figures

pytestmark = pytest.mark.unit

PAGE = bimetal.Strip()
WARM = bimetal.Strip(temp_c=120.0)


def test_the_page_s_strip_is_steel_on_brass_half_a_millimetre_each_flat_at_20_c():
    assert (PAGE.top, PAGE.bottom, PAGE.top_m, PAGE.bottom_m) == ("steel", "brass", 0.0005, 0.0005)
    assert PAGE.length_m == 0.1 and PAGE.temp_c == bimetal.REF_C == 20.0 and PAGE.gap_m == 0.003
    f = bimetal_figures(PAGE)
    assert f.curvature_per_m == 0 and f.radius_m is None and f.tip_y_m == 0 and f.tip_x_m == PAGE.length_m
    assert f.misfit == 0 and not f.closed


def test_warmed_by_100_k_it_bends_up_brass_outside_its_tip_6_mm_up():
    f = bimetal_figures(WARM)
    assert f.delta_k == 100.0
    # On its own, brass would lengthen by 0.19 mm, steel by 0.108 mm: 0.082 mm between them.
    assert f"{1000 * f.free_bottom * 0.1:.2f}" == "0.19" and f"{1000 * f.free_top * 0.1:.3f}" == "0.108"
    assert f"{1000 * f.misfit * 0.1:.3f}" == "0.082"
    # Up: the lower layer, brass, the one that expands more, on the outside of the curve.
    assert f.curvature_per_m > 0 and bimetal.MATERIALS["brass"][0] > bimetal.MATERIALS["steel"][0]
    assert f"{1000 * f.tip_y_m:.1f}" == "6.0" and f"{1000 * f.tip_y_m:.2f}" == "5.99"
    assert f"{f.tip_y_m / (f.misfit * 0.1):.0f}" == "73"
    assert f"{f.curvature_per_m:.2f}" == "1.20" and f"{100 * f.radius_m:.0f}" == "83"
    assert f"{f.tip_deg:.1f}" == "6.9"
    # The bond lengthens by the layers' stiffness-weighted mean, between the two.
    assert f.free_top < f.bond_strain < f.free_bottom


def test_hotter_it_bends_further_colder_the_other_way_0_06_mm_a_kelvin():
    assert f"{1000 * bimetal.tip(bimetal.Strip(temp_c=200.0))[1]:.1f}" == "10.7"
    cold = bimetal_figures(bimetal.Strip(temp_c=-40.0))
    assert cold.curvature_per_m < 0 and f"{-1000 * cold.tip_y_m:.1f}" == "3.6"
    f = bimetal_figures(WARM)
    assert f"{1000 * f.travel_per_k_m:.2f}" == "0.06"
    # The curvature grows in step with the warming.
    for t in (-100.0, -40.0, 0.0, 70.0, 400.0):
        k = bimetal.bend(bimetal.Strip(temp_c=t))[1]
        assert k == pytest.approx(f.per_kelvin * (t - 20.0), rel=1e-12, abs=1e-15)


def _stresses(s: bimetal.Strip, intervals: int = 200) -> tuple[float, float]:
    """The section's force and moment about the bond, summed over the
    thickness by Simpson's rule (exact for the straight stress and its moment):
    ``E·(c − κz − α·ΔT)``, the top above the bond, the bottom below it."""
    c, k = bimetal.bend(s)
    dt = s.temp_c - bimetal.REF_C
    force = moment = 0.0
    for (alpha, e), lo, hi in (
        (bimetal.MATERIALS[s.top], 0.0, s.top_m),
        (bimetal.MATERIALS[s.bottom], -s.bottom_m, 0.0),
    ):
        dz = (hi - lo) / intervals
        for j in range(intervals + 1):
            z = lo + j * dz
            weight = (1 if j in (0, intervals) else 4 if j % 2 else 2) * dz / 3
            sigma = e * (c - k * z - alpha * dt)
            force += sigma * weight
            moment += sigma * z * weight
    return force, moment


def test_nothing_pushes_or_turns_the_strip_the_section_s_stresses_balance():
    for s in (WARM, bimetal.Strip(top="invar", bottom="aluminium", top_m=0.0003, bottom_m=0.0015, temp_c=-60.0)):
        force, moment = _stresses(s)
        scale = bimetal.MATERIALS[s.bottom][1] * abs(bimetal.figures(s).misfit) * (s.top_m + s.bottom_m)
        assert abs(force) < 1e-9 * scale and abs(moment) < 1e-9 * scale * (s.top_m + s.bottom_m)


def test_the_curvature_is_timoshenko_s_and_villarceau_s_for_every_pair():
    for top in bimetal.METALS:
        for bottom in bimetal.METALS:
            for ht, hb in ((0.0005, 0.0005), (0.0002, 0.0012), (0.002, 0.0001)):
                s = bimetal.Strip(top=top, bottom=bottom, top_m=ht, bottom_m=hb, temp_c=150.0)
                (a1, e1), (a2, e2) = bimetal.MATERIALS[top], bimetal.MATERIALS[bottom]
                m, n, h, strain = ht / hb, e1 / e2, ht + hb, (a2 - a1) * 130.0
                timoshenko = 6 * strain * (1 + m) ** 2 / (h * (3 * (1 + m) ** 2 + (1 + m * n) * (m**2 + 1 / (m * n))))
                a = 1 + (e1 * ht**2 - e2 * hb**2) ** 2 / (4 * e1 * ht * e2 * hb * h**2)
                k = bimetal.bend(s)[1]
                assert k == pytest.approx(timoshenko, rel=1e-12, abs=1e-15)
                assert k == pytest.approx(3 * strain / (2 * a * h), rel=1e-12, abs=1e-15)
                assert bimetal.share_of_best(s) == pytest.approx(1 / a, rel=1e-15)
    # The same metal on both sides does not bend.
    assert bimetal.bend(bimetal.Strip(top="brass", bottom="brass", temp_c=200.0))[1] == 0


def test_steel_0_42_mm_on_brass_0_58_mm_bends_most_2_6_percent_more_than_the_page_s():
    f = bimetal_figures(WARM)
    assert f"{100 * f.share_of_best:.1f}" == "97.5"
    # Steel is 1.9 times as stiff as brass: it is the thinner layer at the best.
    assert f"{200 / 106:.1f}" == "1.9" and f"{f.best_ratio:.3f}" == "0.728"
    top = 0.001 * f.best_ratio / (1 + f.best_ratio)
    assert f"{1000 * top:.2f}" == "0.42" and f"{1000 * (0.001 - top):.2f}" == "0.58"
    best = bimetal.Strip(top_m=top, bottom_m=0.001 - top, temp_c=120.0)
    fb = bimetal_figures(best)
    assert fb.share_of_best == pytest.approx(1.0, rel=1e-15)
    assert fb.curvature_per_m == pytest.approx(3 * f.misfit / (2 * 0.001), rel=1e-12)
    assert f"{100 * (fb.curvature_per_m / f.curvature_per_m - 1):.1f}" == "2.6"
    assert f"{1000 * fb.tip_y_m:.2f}" == "6.14"
    # No other split of the same millimetre bends more.
    for share in (0.1, 0.3, 0.4, 0.42, 0.43, 0.5, 0.7, 0.9):
        other = bimetal.Strip(top_m=0.001 * share, bottom_m=0.001 * (1 - share), temp_c=120.0)
        assert bimetal.bend(other)[1] <= fb.curvature_per_m * (1 + 1e-12)


def test_half_the_thickness_bends_twice_as_far_twice_the_length_four_times():
    thin = bimetal.Strip(top_m=0.00025, bottom_m=0.00025, temp_c=120.0)
    long = bimetal.Strip(length_m=0.2, temp_c=120.0)
    assert f"{1000 * bimetal.tip(thin)[1]:.1f}" == "11.9" and f"{1000 * bimetal.tip(long)[1]:.1f}" == "23.9"
    assert bimetal.bend(thin)[1] == pytest.approx(2 * bimetal.bend(WARM)[1], rel=1e-12)


def test_invar_bends_furthest_copper_on_brass_hardly():
    up = {
        (top, bottom): 1000 * bimetal.tip(bimetal.Strip(top=top, bottom=bottom, temp_c=120.0))[1]
        for top, bottom in (("invar", "brass"), ("invar", "aluminium"), ("copper", "brass"), ("steel", "brass"))
    }
    assert f"{up['invar', 'brass']:.1f}" == "13.2" and f"{up['invar', 'aluminium']:.1f}" == "15.7"
    assert f"{up['copper', 'brass']:.1f}" == "1.5"
    assert f"{up['invar', 'brass'] / up['steel', 'brass']:.1f}" == "2.2"
    # Invar on aluminium bends furthest of every pair of the five at equal layers.
    ups = [bimetal.tip(bimetal.Strip(top=t, bottom=b, temp_c=120.0))[1] for t in bimetal.METALS for b in bimetal.METALS]
    assert max(ups) == pytest.approx(up["invar", "aluminium"] / 1000, rel=1e-15)


def test_the_strip_is_an_arc_level_at_the_clamp_its_tip_highest_at_0_7246_of_its_length():
    k = bimetal.bend(WARM)[1]
    r = 1 / k
    for along in (0.0, 0.025, 0.05, 0.1):
        x, y = bimetal.point(WARM, along)
        assert math.hypot(x, y - r) == pytest.approx(r, rel=1e-12)
        assert x == pytest.approx(r * math.sin(along / r), rel=1e-12, abs=1e-18)
    x, y, turn = bimetal.tip(WARM)
    assert turn == pytest.approx(k * 0.1, rel=1e-15)
    # Small slopes: κ·L²/2, short of the arc's height by (κL)²/12 of it.
    assert y == pytest.approx(k * 0.1**2 / 2 * (1 - (k * 0.1) ** 2 / 12), rel=1e-6)
    u = bimetal.TOP_TURN
    assert math.tan(u / 2) == pytest.approx(u, rel=1e-14)
    assert f"{(1 - math.cos(u)) / u:.4f}" == "0.7246"
    heights = [(1 - math.cos(v)) / v for v in (0.5, 1.0, 2.0, u, 2.5, 3.0)]
    assert max(heights) == heights[3]


def test_a_contact_3_mm_above_closes_at_70_1_c_swapped_at_minus_30_1_c():
    f = bimetal_figures(PAGE)
    assert f"{f.switch_c:.1f}" == "70.1" and not f.closed
    at = bimetal.Strip(temp_c=f.switch_c)
    assert bimetal.tip(at)[1] == pytest.approx(0.003, rel=1e-12)
    assert bimetal_figures(bimetal.Strip(temp_c=f.switch_c + 0.01)).closed
    assert not bimetal_figures(bimetal.Strip(temp_c=f.switch_c - 0.01)).closed
    swapped = bimetal.Strip(top="brass", bottom="steel")
    assert f"{bimetal.switch_c(swapped):.1f}" == "-30.1"
    assert bimetal_figures(bimetal.Strip(top="brass", bottom="steel", temp_c=-40.0)).closed
    assert not bimetal_figures(bimetal.Strip(top="brass", bottom="steel", temp_c=120.0)).closed
    # Never: two equal metals, a contact out of the tip's reach, or a temperature the engine does not hold.
    assert bimetal.switch_c(bimetal.Strip(top="steel", bottom="steel")) is None
    assert bimetal.switch_c(bimetal.Strip(gap_m=0.073)) is None
    assert bimetal.switch_c(bimetal.Strip(gap_m=0.03)) is None
    assert bimetal.switch_c(bimetal.Strip(gap_m=0.072, top="invar", bottom="aluminium", top_m=1e-5, bottom_m=1e-5))


def test_a_dial_thermometer_s_coil_of_invar_on_brass_turns_2_28_degrees_a_kelvin():
    coil = bimetal.Strip(top="invar", bottom="brass", top_m=0.0001, bottom_m=0.0001, length_m=0.3, temp_c=60.0)
    f = bimetal_figures(coil)
    assert f"{math.degrees(f.per_kelvin * 0.3):.2f}" == "2.28"
    assert f"{f.tip_deg:.1f}" == "91.2"
    # The page's strip wound up would turn by its tip's 6.9°.
    assert bimetal_figures(WARM).tip_deg == pytest.approx(math.degrees(bimetal.bend(WARM)[1] * 0.1), rel=1e-15)


def test_the_engine_refuses_what_no_strip_can_be():
    with pytest.raises(ValueError, match="brass, steel, copper, aluminium or invar"):
        bimetal.Strip(top="gold")
    with pytest.raises(ValueError, match=r"0\.01 mm to 10 mm"):
        bimetal.Strip(bottom_m=0.02)
    with pytest.raises(ValueError, match=r"0\.01 mm to 10 mm"):
        bimetal.Strip(top_m=math.nan)
    with pytest.raises(ValueError, match="1 mm to 2 m"):
        bimetal.Strip(length_m=3.0)
    with pytest.raises(ValueError, match="between −100 °C and 400 °C"):
        bimetal.Strip(temp_c=500.0)
    with pytest.raises(ValueError, match="no further than the strip is long"):
        bimetal.Strip(gap_m=0.0)
    with pytest.raises(ValueError, match="no further than the strip is long"):
        bimetal.Strip(gap_m=0.2)
    with pytest.raises(ValueError, match="between the clamp and the tip"):
        bimetal.point(PAGE, 0.2)


def test_the_six_checks_hold():
    found = results("bimetal")
    assert [r.key for r in found] == ["villarceau", "timoshenko", "best", "tip", "contact", "coil"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bimetal")}
    assert f"{found['villarceau'].expected:.4f}" == "1.1988"
    assert f"{1 / 0.9746118217655644:.5f}" == "1.02605"
    assert f"{found['timoshenko'].expected:.3f}" == "1.767"
    assert f"{(17 - 1.2) * 80e-6:.3e}" == "1.264e-03"
    assert f"{found['best'].expected:.3f}" == "1.845"
    assert f"{1000 * found['best'].setting['top_m']:.3f}" == "0.368"
    assert f"{found['tip'].expected:.3f}" == "5.987"
    assert f"{found['contact'].expected:.2f}" == "70.07"
    assert found["contact"].setting["temp_c"] == 71.0 and found["contact"].setting["gap_m"] == 0.003
    assert f"{found['coil'].expected:.1f}" == "91.2"
    assert f"{math.radians(found['coil'].expected):.3f}" == "1.592"
    for r in found.values():
        assert r.setting["length_m"] in (0.1, 0.3)
