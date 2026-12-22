"""The ring the water holds: du Noüy's ring engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: water's
72.74 mN/m at 20 °C and its capillary length of 2.73 mm; the NBS ring of 1949,
6.014 cm round, 9.57 mm to its wire of 0.179 mm, 1.27 mN of platinum; its
thin-ring rule of 8.75 mN; the film's greatest pull of 9.28 mN, the weight of
0.95 g of water held, 6.0 % more than the rule, 3.86 mm above the level; the
tear 5.09 mm up, still pulling 4.85 mN; the factor 0.943 against Zuidema and
Waters' 0.937, which gives back 72.26 mN/m; the soap solution's 30.0 mN/m, a
little over two fifths of water's, 4.07 mN, 0.887 against 0.891, torn at
3.46 mm; the wide ring of thin wire whose greatest pull comes at 3.88 mm where a
flat edge's would at 3.85 mm, and tears at 5.40 mm short of 5.45 mm; the flat
edge's own pull, most at √2·a and gone at 2a; the pull at the start, the wire's
buoyancy; the volume rule against the contact line's pull; the numerics' steps;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import du_nouy_ring as ring_engine
from staunlabor.domain.experiments import tension_figures

pytestmark = pytest.mark.unit

PAGE = ring_engine.Ring()
SOLVED = ring_engine.solve(PAGE)
FIG = tension_figures(SOLVED)
SOAP = ring_engine.solve(ring_engine.Ring(liquid="soap"))
WIDE = ring_engine.solve(ring_engine.Ring(radius_m=0.05, wire_m=0.00005))


def test_the_page_s_ring_is_the_nbs_ring_6_014_cm_round_in_water_at_20_c():
    assert f"{2 * math.pi * PAGE.radius_m * 100:.3f}" == "6.014"
    assert f"{PAGE.radius_m / PAGE.wire_m:.1f}" == "53.5" and PAGE.liquid == "water"
    assert f"{PAGE.radius_m * 1000:.2f}" == "9.57" and f"{PAGE.wire_m * 1000:.3f}" == "0.179"
    assert f"{FIG.tension_n_m * 1000:.2f}" == "72.74" and FIG.density_kg_m3 == 998.2071
    assert f"{FIG.capillary_m * 1000:.2f}" == "2.73"
    assert f"{FIG.weight_n * 1000:.2f}" == "1.27"
    assert f"{FIG.ratio:.1f}" == "53.5"


def test_two_straight_edges_would_pull_8_75_mn():
    assert f"{FIG.ideal_n * 1000:.2f}" == "8.75"
    assert FIG.ideal_n == pytest.approx(4 * math.pi * PAGE.radius_m * FIG.tension_n_m, rel=1e-15)


def test_the_film_pulls_9_28_mn_at_most_6_percent_more_3_86_mm_up():
    assert f"{FIG.greatest_n * 1000:.2f}" == "9.28"
    assert f"{FIG.greatest_n / FIG.ideal_n * 100 - 100:.1f}" == "6.0"
    assert f"{FIG.greatest_m * 1000:.2f}" == "3.86"
    # The weight of 0.95 g, the water the film holds then: 0.95 mL.
    assert f"{FIG.greatest_n / ring_engine.G * 1000:.2f}" == "0.95"
    assert f"{FIG.held_ml:.2f}" == "0.95"
    # Every other height pulls less.
    for h, pull, edges in ring_engine.curve(SOLVED, 80):
        assert pull <= FIG.greatest_n * (1 + 1e-12), h
        assert edges <= FIG.ideal_n * (1 + 1e-15)


def test_the_film_tears_5_09_mm_up_still_pulling_4_85_mn():
    assert f"{FIG.tear_m * 1000:.2f}" == "5.09"
    assert f"{FIG.tear_n * 1000:.2f}" == "4.85"
    # At the tear the pull falls steeply with the height: a round trip through metres moves it a little.
    assert FIG.tear_n == pytest.approx(ring_engine.pull_n(SOLVED, FIG.tear_m), rel=1e-7)
    with pytest.raises(ValueError, match="where the film tears"):
        ring_engine.pull_n(SOLVED, FIG.tear_m * 1.001)


def test_the_factor_is_0_943_zuidema_and_waters_0_937_which_gives_back_72_26_mn_m():
    assert f"{FIG.apparent_n_m * 1000:.2f}" == "77.11"
    assert f"{FIG.factor:.3f}" == "0.943" and f"{FIG.zw_factor:.3f}" == "0.937"
    assert FIG.zw_tension_n_m is not None
    assert f"{FIG.zw_tension_n_m * 1000:.2f}" == "72.26"
    assert f"{100 * (1 - FIG.zw_tension_n_m / FIG.tension_n_m):.2f}" == "0.65"
    # Harkins and Jordan's variables: R³/V and R/r.
    assert f"{FIG.shape:.2f}" == "0.93"


def test_the_soap_solution_holds_with_4_07_mn_a_little_over_two_fifths_of_water_s_tension():
    soap = tension_figures(SOAP)
    assert f"{soap.tension_n_m * 1000:.1f}" == "30.0"
    assert f"{soap.tension_n_m / FIG.tension_n_m:.3f}" == "0.412"
    assert f"{soap.capillary_m * 1000:.2f}" == "1.75"
    assert f"{soap.greatest_n * 1000:.2f}" == "4.07"
    assert f"{soap.factor:.3f}" == "0.887" and f"{soap.zw_factor:.3f}" == "0.891"
    assert f"{soap.greatest_m * 1000:.2f}" == "2.55" and f"{soap.tear_m * 1000:.2f}" == "3.46"


def test_a_wide_ring_of_thin_wire_pulls_hardest_near_root_2_a_and_tears_short_of_2_a():
    wide = tension_figures(WIDE)
    a = wide.capillary_m
    assert f"{wide.greatest_m * 1000:.2f}" == "3.88" and f"{math.sqrt(2) * a * 1000:.2f}" == "3.85"
    assert f"{wide.tear_m * 1000:.2f}" == "5.40" and f"{2 * a * 1000:.2f}" == "5.45"
    assert f"{wide.factor:.3f}" == "0.976"


def test_the_trick_s_figures_the_nbs_ring_1_060_times_the_rule_torn_at_1_87_capillary_lengths():
    assert f"{FIG.greatest_n / FIG.ideal_n:.3f}" == "1.060"
    assert f"{FIG.tear_m / FIG.capillary_m:.2f}" == "1.87"
    # A small ring of thin wire pulls less than the rule.
    small = tension_figures(ring_engine.solve(ring_engine.Ring(radius_m=0.004, wire_m=0.00005)))
    assert f"{small.factor:.3f}" == "1.165"


def test_the_liquids_and_the_numerics_are_the_ones_the_page_names():
    assert (
        ring_engine.LIQUIDS["ethanol"].tension_n_m == 0.02227 and ring_engine.LIQUIDS["glycerol"].tension_n_m == 0.063
    )
    assert ring_engine.ETHANOL_KG_M3 == 789.45 and ring_engine.GLYCEROL_KG_M3 == 1261.0
    assert ring_engine.LIQUIDS["soap"].density_kg_m3 == ring_engine.WATER_KG_M3 == 998.2071
    # Five capillary lengths out, steps of 0.04 of one, 48 nodes to a half turn.
    assert ring_engine.FAR == 5.0 and ring_engine.STEP == 0.04 and ring_engine.NODES == 48


def test_a_flat_edge_pulls_most_at_root_2_a_and_nothing_at_2_a():
    assert ring_engine.edge_share(math.sqrt(2)) == pytest.approx(1.0, rel=1e-15)
    assert ring_engine.edge_share(0.0) == 0.0 and ring_engine.edge_share(2.0) == 0.0
    # Maxwell and Rayleigh's cos θ = 1 − z²/(2a²), and the pull γ·sin θ.
    for z in (0.3, 1.0, 1.7):
        theta = math.acos(1 - z * z / 2)
        assert ring_engine.edge_share(z) == pytest.approx(math.sin(theta), rel=1e-12)
    with pytest.raises(ValueError, match="two capillary lengths"):
        ring_engine.edge_share(2.1)


def test_at_the_start_the_wire_just_under_the_level_is_pushed_up_by_the_water_it_displaces():
    start = ring_engine.pull_n(SOLVED, -PAGE.wire_m)
    wire = 2 * math.pi * PAGE.radius_m * math.pi * PAGE.wire_m**2
    assert start == pytest.approx(-FIG.density_kg_m3 * ring_engine.G * wire, rel=1e-9)
    assert f"{-start * 1000:.4f}" == "0.0592"


def test_the_pull_is_the_weight_held_also_as_the_tension_at_the_wire_and_the_low_pressure_under_it():
    """At one height, the pull summed the other way: the tension pulling down at
    both lines where the surfaces leave the wire, and the liquid's low pressure
    ``−ρ·g·z`` on the wetted underside, by the midpoint rule round it."""
    h = 0.002
    prof = ring_engine.profile(SOLVED, h)
    tension, rho_g = FIG.tension_n_m, FIG.density_kg_m3 * ring_engine.G
    big_r, small_r = PAGE.radius_m, PAGE.wire_m
    # The outer surface leaves along the section's clockwise tangent (sin θ, −cos θ), the inner
    # one against it: their downward pulls are γ·cos θ and −γ·cos θ, round lines of 2π·x.
    x_o = big_r + small_r * math.cos(prof.outer_theta)
    x_i = big_r + small_r * math.cos(prof.inner_theta)
    lines = 2 * math.pi * tension * (x_o * math.cos(prof.outer_theta) - x_i * math.cos(prof.inner_theta))
    steps, low, high = 20_000, prof.inner_theta - 2 * math.pi, prof.outer_theta
    pressure = 0.0
    for k in range(steps):
        t = low + (high - low) * (k + 0.5) / steps
        x, z = big_r + small_r * math.cos(t), h + small_r * math.sin(t)
        # −ρ·g·z on the wire, its downward part along the outward normal's sin t.
        pressure += -rho_g * z * math.sin(t) * x * small_r * (high - low) / steps * 2 * math.pi
    assert lines + pressure == pytest.approx(ring_engine.pull_n(SOLVED, h), rel=1e-4)


def test_the_numerics_are_fine_enough_halving_the_step_moves_the_factor_by_a_millionth(monkeypatch):
    monkeypatch.setattr(ring_engine, "STEP", ring_engine.STEP / 2)
    finer = tension_figures(ring_engine.solve(PAGE))
    assert finer.factor == pytest.approx(FIG.factor, rel=1e-6)
    assert finer.tear_m == pytest.approx(FIG.tear_m, rel=1e-6)


def test_the_profile_leaves_the_wire_where_its_section_is_and_goes_flat_far_out():
    prof = ring_engine.profile(SOLVED, FIG.greatest_m)
    for x, z in (prof.outer[0], prof.inner[-1]):
        # The angle is interpolated in the height: the wire sits within a millionth of a metre.
        assert math.hypot(x - PAGE.radius_m, z - FIG.greatest_m) == pytest.approx(PAGE.wire_m, rel=1e-4)
    assert prof.inner[0][0] == 0.0 and prof.outer[-1][1] < 2e-5
    flat = ring_engine.profile(SOLVED, -PAGE.wire_m)
    assert flat.outer[0] == (PAGE.radius_m, 0.0) and flat.inner[0] == (0.0, 0.0)


def test_iapws_gives_water_its_tension_at_every_temperature_of_its_table():
    for celsius, table in ((0.01, 75.65), (25, 71.97), (50, 67.94), (100, 58.91)):
        assert f"{ring_engine.water_tension_n_m(273.15 + celsius) * 1000:.2f}" == f"{table:.2f}"
    with pytest.raises(ValueError, match="−25 °C"):
        ring_engine.water_tension_n_m(240.0)


def test_the_engine_refuses_what_no_ring_can_be():
    with pytest.raises(ValueError, match="4 to 50 mm"):
        ring_engine.Ring(radius_m=0.06)
    with pytest.raises(ValueError, match=r"0\.05 to 0\.5 mm"):
        ring_engine.Ring(wire_m=math.nan)
    with pytest.raises(ValueError, match="water, soap"):
        ring_engine.Ring(liquid="mercury")
    with pytest.raises(ValueError, match="1 to 1000 steps"):
        ring_engine.curve(SOLVED, 0)
    with pytest.raises(ValueError, match="under the level"):
        ring_engine.profile(SOLVED, -2 * PAGE.wire_m)


def test_the_six_checks_hold():
    found = results("tension")
    assert [r.key for r in found] == [
        "iapws",
        "thin_ring",
        "buoyancy",
        "zuidema_water",
        "zuidema_soap",
        "wide_ring",
    ]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("tension")}
    assert f"{found['iapws'].expected:.3f}" == "72.736"
    assert f"{1 - 293.15 / 647.096:.6f}" == "0.546976"
    assert f"{PAGE.radius_m * 1000:.3f}" == "9.572"
    assert f"{FIG.greatest_n * 1000:.3f}" == "9.275"
    assert f"{tension_figures(SOAP).greatest_n * 1000:.3f}" == "4.067"
    wide = tension_figures(WIDE)
    assert f"{wide.capillary_m * 1000:.4f}" == "2.7259"
    assert f"{0.05 / wide.capillary_m:.0f}" == "18" and f"{0.00005 / wide.capillary_m:.3f}" == "0.018"
    assert f"{found['thin_ring'].expected:.3f}" == "8.749"
    assert f"{found['buoyancy'].expected:.4f}" == "-0.0592"
    wire = 2 * math.pi * PAGE.radius_m * math.pi * PAGE.wire_m**2
    assert f"{wire * 1e9:.3f}" == "6.047"
    assert f"{found['zuidema_water'].expected:.4f}" == "0.9371" and f"{found['zuidema_water'].measured:.4f}" == "0.9432"
    assert f"{100 * found['zuidema_water'].deviation:.2f}" == "0.66"
    assert f"{found['zuidema_soap'].expected:.4f}" == "0.8910" and f"{found['zuidema_soap'].measured:.4f}" == "0.8873"
    soap = tension_figures(SOAP)
    assert f"{soap.apparent_n_m * 1000:.2f}" == "33.81"
    assert f"{found['wide_ring'].expected:.3f}" == "3.855" and f"{found['wide_ring'].measured:.3f}" == "3.877"
    assert f"{100 * found['wide_ring'].deviation:.2f}" == "0.57"
    for r in found.values():
        assert r.setting["liquid"] in ("water", "soap")
