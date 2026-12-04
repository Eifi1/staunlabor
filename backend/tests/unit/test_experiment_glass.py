"""The singing glass's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the assumed
glass and its glass, the thin ring's factor and tone, the empty glass's tone
with its base, the full and the half-full glass and how far below the empty
one each sings, where the drop reaches a fourth, the four nodes that turn with
the finger, and the liquids. The checks' figures are held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import glass as glass_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glass

pytestmark = pytest.mark.unit

GLASS = glass.Glass()
#: A fourth, the interval the glass harp's glasses are lowered by at least.
FOURTH_CENTS = 1200 * math.log2(4 / 3)


def _fill_at(cents: float) -> float:
    """How full the page's glass sings ``cents`` below empty, by bisection."""
    lo, hi = 0.0, 1.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if glass.cents_below(glass.empty_hz(GLASS), glass.tone_hz(GLASS, mid)) < cents:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def test_the_page_s_glass_is_soda_lime_glass_3_5_cm_round_its_rim_a_wall_of_1_2_mm_a_bowl_9_cm_tall():
    assert (GLASS.radius_m, GLASS.wall_m, GLASS.height_m, GLASS.liquid_kg_m3) == (0.035, 0.0012, 0.09, 1000.0)
    assert (glass.GLASS_YOUNG_PA, glass.GLASS_DENSITY_KG_M3, glass.WATER_KG_M3) == (72e9, 2520.0, 1000.0)
    assert (glass.ALPHA, glass.MODE, glass.THINNEST) == (1.25, 2, 1 / 8)
    assert pytest.approx(4 / 3) == glass.BASE


def test_the_thin_ring_s_factor_for_its_lowest_mode_is_six_over_root_five():
    unit = math.sqrt(glass.GLASS_YOUNG_PA * GLASS.wall_m**2 / (12 * glass.GLASS_DENSITY_KG_M3 * GLASS.radius_m**4))
    assert 2 * math.pi * glass.ring_hz(GLASS, 2) / unit == pytest.approx(6 / math.sqrt(5), rel=1e-14)
    assert round(6 / math.sqrt(5), 3) == 2.683
    # The next modes, n(n² − 1)/√(n² + 1): 7.589 and 18.43.
    assert 2 * math.pi * glass.ring_hz(GLASS, 3) / unit == pytest.approx(24 / math.sqrt(10), rel=1e-14)
    assert 2 * math.pi * glass.ring_hz(GLASS, 4) / unit == pytest.approx(60 / math.sqrt(17), rel=1e-14)


def test_the_empty_glass_sings_at_655_hz_its_base_adding_one_and_a_half_per_cent_to_the_ring_s_645_5():
    assert round(glass.ring_hz(GLASS), 1) == 645.5
    assert round(glass.empty_hz(GLASS), 1) == 655.3
    assert round((glass.empty_hz(GLASS) / glass.ring_hz(GLASS) - 1) * 100, 1) == 1.5
    assert glass.tone_hz(GLASS, 0.0) == glass.empty_hz(GLASS)


def test_a_thicker_wall_rings_higher_and_a_wider_rim_lower_as_a_over_r_squared():
    assert glass.ring_hz(replace(GLASS, wall_m=0.0024)) == pytest.approx(2 * glass.ring_hz(GLASS), rel=1e-14)
    assert glass.ring_hz(replace(GLASS, radius_m=0.05)) == pytest.approx(
        glass.ring_hz(GLASS) * (0.035 / 0.05) ** 2, rel=1e-14
    )


def test_a_thicker_wall_drops_less_with_water_and_a_lower_bowl_sings_higher():
    thick = replace(GLASS, wall_m=0.0024)
    assert glass.figures(thick, 1.0).full_cents < glass.figures(GLASS, 1.0).full_cents
    low = replace(GLASS, height_m=0.05)
    assert glass.empty_hz(low) > glass.empty_hz(GLASS)
    assert glass.ring_hz(low) == glass.ring_hz(GLASS)


def test_full_to_the_rim_it_sings_at_332_hz_23_cents_short_of_an_octave_below():
    f = glass.figures(GLASS, 1.0)
    assert round(f.full_hz, 1) == 332.1
    assert round(f.full_cents) == 1177
    assert round(1200 - f.full_cents) == 23
    assert round(f.load, 2) == 2.89
    assert f.tone_hz == f.full_hz and f.cents == f.full_cents


def test_half_full_it_has_a_sixteenth_of_the_full_glass_s_added_term_and_sings_only_144_cents_lower():
    f = glass.figures(GLASS, 0.5)
    added = (f.empty_hz / f.half_hz) ** 2 - 1
    assert added == pytest.approx(f.load / 16, rel=1e-14)
    assert round(1 / 16 * 100, 2) == 6.25
    assert round(f.half_hz, 1) == 603.0
    assert round(f.half_cents) == 144
    # A quarter full, the tone has hardly moved: 10 cents.
    assert round(glass.cents_below(f.empty_hz, glass.tone_hz(GLASS, 0.25))) == 10


def test_the_drop_reaches_a_fourth_at_72_per_cent_full():
    assert round(FOURTH_CENTS) == 498
    assert round(_fill_at(FOURTH_CENTS) * 100) == 72


def test_the_water_adds_mass_not_stiffness_the_added_term_growing_as_the_fourth_power_of_the_level():
    for fill in (0.1, 0.3, 0.5, 0.8, 1.0):
        added = (glass.empty_hz(GLASS) / glass.tone_hz(GLASS, fill)) ** 2 - 1
        assert added == pytest.approx(glass.load(GLASS) * fill**4, rel=1e-12)
    tones = [glass.tone_hz(GLASS, k / 100) for k in range(101)]
    assert all(b < a for a, b in itertools.pairwise(tones))


def test_the_rim_has_four_nodes_a_quarter_turn_apart_one_at_the_finger_turning_with_it():
    for finger in (0.0, 1.0, math.pi / 2):
        nodes = glass.nodes_rad(finger)
        assert len(nodes) == 4
        assert nodes[0] == pytest.approx(finger % (2 * math.pi))
        for node in nodes:
            assert glass.swing(node, finger) == pytest.approx(0.0, abs=1e-12)
            # Half-way between two nodes the rim swings its widest, in and out by turns.
            assert abs(glass.swing(node + math.pi / 4, finger)) == pytest.approx(1.0)
        between = [glass.swing(node + math.pi / 4, finger) for node in nodes]
        assert between == pytest.approx([1.0, -1.0, 1.0, -1.0])


def test_a_lighter_liquid_lowers_the_tone_less_in_proportion_to_its_density():
    alcohol = replace(GLASS, liquid_kg_m3=790.0)
    assert glass.load(alcohol) / glass.load(GLASS) == pytest.approx(0.79, rel=1e-14)
    assert glass.tone_hz(alcohol, 1.0) > glass.tone_hz(GLASS, 1.0)
    assert glass.empty_hz(alcohol) == glass.empty_hz(GLASS)


def test_the_engine_refuses_what_is_no_wine_glass():
    with pytest.raises(ValueError, match="radius"):
        glass.Glass(radius_m=0.01)
    with pytest.raises(ValueError, match="thick"):
        glass.Glass(wall_m=0.005)
    with pytest.raises(ValueError, match="thin against the rim"):
        glass.Glass(radius_m=0.02, wall_m=0.003)
    with pytest.raises(ValueError, match="bowl is 4 to 16 cm"):
        glass.Glass(height_m=0.2)
    with pytest.raises(ValueError, match="at least as tall"):
        glass.Glass(radius_m=0.05, height_m=0.045)
    with pytest.raises(ValueError, match="liquid"):
        glass.Glass(liquid_kg_m3=2000.0)
    with pytest.raises(ValueError, match="filled"):
        glass.tone_hz(GLASS, 1.01)
    with pytest.raises(ValueError, match="bending mode"):
        glass.ring_hz(GLASS, 1)
    with pytest.raises(ValueError, match="bending mode"):
        glass.swing(0.0, 0.0, 9)
    with pytest.raises(ValueError, match="above nothing"):
        glass.cents_below(0.0, 1.0)


def test_the_six_checks_hold():
    found = results("glass")
    assert [r.key for r in found] == ["ring", "empty", "full", "half", "nodes", "liquids"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("glass")}
    assert f"{found['ring'].measured:.2f}" == "645.52"
    assert f"{found['empty'].measured:.2f}" == "655.28"
    assert f"{found['full'].measured:.2f}" == "332.09"
    assert f"{found['half'].measured:.2f}" == "603.02"
    assert found["nodes"].measured == 4.0
    assert f"{found['liquids'].expected:.4f}" == "0.7375"
    assert found["liquids"].measured == pytest.approx(0.79, rel=1e-12)
    assert round(found["liquids"].deviation * 100, 1) == 7.1
    assert found["liquids"].tolerance == 0.1
    assert found["liquids"].setting == {"fill": 1.0, "liquid_kg_m3": 790.0}
    # The nodes are counted at 3600 places round the rim.
    assert glass_checks._ROUND == 3600
