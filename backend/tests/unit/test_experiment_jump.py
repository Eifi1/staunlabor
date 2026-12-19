"""The jump in the sink: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
tap, 3 L/min from a bore of 4 mm radius 20 cm up, the jet leaving at 0.99 m/s
and hitting at 2.21 m/s, 2.68 mm across its radius, Re = 18 600; Watson's c,
1.402, its shares 0.615 and 0.476, the surface 1.63 times the mean, 26 % more
momentum, r₀ and l as 0.3156 and 0.5673; the boundary layer through the film at
22.4 mm; at an open edge 3.83 mm deep the ring at 5.49 cm, 5.60 cm without the
step's pull, which adds 7 %; the film 0.32 mm at 45.3 cm/s mean and 73.6 cm/s
at the surface, 53 ms from the jet; Fr 8.1 before and 0.20 after, Bélanger's
10.9 against 12.0, Fr = 1 only at 10.3 cm; without friction 24.4 cm; a wall of
6 mm draws it in to 4.07 cm; 6 L/min to 9.52 cm and 1.5 L/min to 3.14 cm, the
tap's height and bore keeping it within 4.90 and 5.77 cm; Bhagat et al.'s 5.51
cm at either edge; soap's 37 mN/m, 2.75 mm, 6.65 cm, 21 %, behind the wall 4.11
cm; the film continuous at r₀, the push and the momentum crossing at the ring;
the travel time as the volume over the flow; the outcomes; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hydraulic_jump, jump_figures, jump_push_m3_s2, jump_travel_s

pytestmark = pytest.mark.unit

PAGE = hydraulic_jump.Sink()
WALL = hydraulic_jump.Sink(edge="wall")
SOAP = hydraulic_jump.Sink(liquid="soapy")


def test_the_page_s_tap_runs_3_l_min_from_4_mm_20_cm_up_onto_a_plate_30_cm_across():
    assert PAGE.flow_l_min == 3.0 and PAGE.nozzle_m == 0.004 and PAGE.fall_m == 0.2
    assert PAGE.liquid == "water" and PAGE.edge == "open" and PAGE.depth_m == 0.006
    assert 2 * hydraulic_jump.SINK_M == 0.3
    # 3 L/min fill a litre in 20 s.
    assert 60 / PAGE.flow_l_min == 20.0
    # Bhagat et al.'s Table 1: water at 1000 kg/m³, 1.002 mm²/s, 72 mN/m; with a surfactant 37 mN/m.
    assert hydraulic_jump.LIQUIDS["water"] == (1000.0, 1.002e-6, 0.072)
    assert hydraulic_jump.LIQUIDS["soapy"][2] == 0.037


def test_the_jet_falls_faster_and_thinner_as_bush_and_aristoff_s_bernoulli_says():
    f = jump_figures(PAGE)
    assert f"{f.nozzle_m_s:.2f}" == "0.99" and f"{f.nozzle_m_s:.3f}" == "0.995"
    assert f"{f.jet_m_s:.2f}" == "2.21" and f"{1000 * f.jet_m:.2f}" == "2.68"
    assert f.jet_m_s * math.pi * f.jet_m**2 == pytest.approx(PAGE.flow_l_min / 60_000, rel=1e-12)
    # Without surface tension the bracket is Bernoulli's alone; with it a hair different.
    bracket = 1 + 2 * hydraulic_jump.G * PAGE.fall_m / f.nozzle_m_s**2
    assert f.jet_m == pytest.approx(PAGE.nozzle_m * bracket**-0.25, rel=1e-3)
    assert f"{f.reynolds:.0f}" == "18604" and round(f.reynolds, -2) == 18_600


def test_watson_s_constant_and_shares_follow_from_the_profile_f_prime_c_root_one_minus_f_cubed():
    # c = ∫₀¹ df/√(1 − f³) by a midpoint sum after f = 1 − s², which takes the root's end away.
    n = 200_000

    def integrand(s: float) -> float:
        f = 1 - s * s
        return 2 * s / math.sqrt(1 - f**3)

    c = sum(integrand((k + 0.5) / n) for k in range(n)) / n
    assert f"{c:.3f}" == "1.402" and hydraulic_jump.C == 1.402
    assert f"{hydraulic_jump.FLUX_SHARE:.3f}" == "0.615" and f"{hydraulic_jump.MOMENTUM_SHARE:.3f}" == "0.476"
    assert f"{1 / hydraulic_jump.FLUX_SHARE:.2f}" == "1.63"
    more = hydraulic_jump.MOMENTUM_SHARE / hydraulic_jump.FLUX_SHARE**2
    assert f"{100 * (more - 1):.0f}" == "26"
    assert f"{hydraulic_jump.BOUNDARY_K:.4f}" == "0.3156" and f"{hydraulic_jump.BOUNDARY_K:.5f}" == "0.31556"
    assert f"{hydraulic_jump.LENGTH_K:.4f}" == "0.5673"
    # Bush and Aristoff's constants from the same c: 1/π², 0.1297, 0.01676, 0.1826.
    k = hydraulic_jump
    assert 1 / math.pi**2 == pytest.approx(0.10132, abs=1e-5)
    layer = math.sqrt(math.sqrt(3) * k.C**3 * math.pi / (math.pi - k.C * math.sqrt(3)))
    assert 2 * (k.FLUX_SHARE - k.MOMENTUM_SHARE) * layer / math.pi**2 == pytest.approx(0.1297, abs=1e-4)
    assert 27 * math.sqrt(3) * k.C**3 / (8 * math.pi**6) == pytest.approx(0.01676, abs=1e-5)
    assert pytest.approx(0.1826, abs=1e-4) == k.LENGTH_K**3


def test_the_film_is_one_film_at_r0_and_thinnest_at_1_43_r0():
    f = jump_figures(PAGE)
    r0 = f.boundary_m
    assert f"{1000 * r0:.1f}" == "22.4"
    inside, outside = hydraulic_jump.film(PAGE, r0), hydraulic_jump.film(PAGE, r0 * (1 + 1e-12))
    assert inside.layer_m == pytest.approx(inside.depth_m, rel=1e-9) and outside.layer_m is None
    for key in ("depth_m", "surface_m_s", "momentum_m3_s2"):
        assert getattr(outside, key) == pytest.approx(getattr(inside, key), rel=1e-9), key
    # The similarity film is thinnest at l/2^(1/3).
    thinnest = hydraulic_jump.LENGTH_K / 2 ** (1 / 3) / hydraulic_jump.BOUNDARY_K * r0
    near = [hydraulic_jump.film(PAGE, thinnest * s).depth_m for s in (0.99, 1.0, 1.01)]
    assert near[1] < near[0] and near[1] < near[2]
    assert f"{thinnest / r0:.2f}" == "1.43"


def test_the_ring_stands_where_the_film_s_momentum_meets_the_deep_water_s_push():
    f = jump_figures(PAGE)
    assert f.outcome == "jump" and f"{1000 * f.depth_m:.2f}" == "3.83" and f.depth_m == f.puddle_m
    assert f"{100 * f.radius_m:.2f}" == "5.49" and f"{100 * f.watson_m:.2f}" == "5.60"
    r = f.radius_m
    assert jump_push_m3_s2(PAGE, r) == pytest.approx(hydraulic_jump.film(PAGE, r).momentum_m3_s2, rel=1e-9)
    inside, outside = r * 0.99, r * 1.01
    assert jump_push_m3_s2(PAGE, inside) < hydraulic_jump.film(PAGE, inside).momentum_m3_s2
    assert jump_push_m3_s2(PAGE, outside) > hydraulic_jump.film(PAGE, outside).momentum_m3_s2
    # The step's pull adds 2/Bo to the pressure's ½gH²: 7 %.
    assert f"{100 * 2 / f.bond:.0f}" == "7"
    assert f"{1000 * f.before_m:.2f}" == "0.32" and f"{1000 * f.before_m:.3f}" == "0.320"
    assert f"{100 * f.before_m_s:.1f}" == "45.3" and f"{100 * f.surface_m_s:.1f}" == "73.6"
    assert f"{1000 * f.transit_s:.0f}" == "53"


def test_froude_s_number_crosses_one_at_the_ring_and_belanger_gives_less_than_the_page():
    f = jump_figures(PAGE)
    assert f"{f.froude_before:.1f}" == "8.1" and f"{f.froude_before:.2f}" == "8.08"
    assert f"{f.froude_after:.2f}" == "0.20"
    assert f"{f.belanger:.1f}" == "10.9" and f"{f.belanger:.2f}" == "10.94" and f"{f.ratio:.1f}" == "12.0"
    # Mean speeds before and after, as deep as slow: the same flux.
    assert f.before_m_s / f.after_m_s == pytest.approx(f.ratio, rel=1e-12)
    assert hydraulic_jump.belanger(1.0) == 1.0
    assert f"{100 * f.critical_m:.1f}" == "10.3"
    assert hydraulic_jump.film(PAGE, f.critical_m).froude == pytest.approx(1.0, rel=1e-9)


def test_without_friction_the_ring_would_stand_beyond_the_plate_s_edge():
    f = jump_figures(PAGE)
    assert f"{100 * f.inviscid_m:.1f}" == "24.4" and f.inviscid_m > hydraulic_jump.SINK_M
    # The frictionless film keeps U²a²/(2r): it meets the push there.
    r = f.inviscid_m
    frictionless = f.jet_m_s**2 * f.jet_m**2 / (2 * r)
    assert jump_push_m3_s2(PAGE, r, curvature=False) == pytest.approx(frictionless, rel=1e-9)


def test_a_wall_soap_and_the_flow_move_the_ring_and_bhagat_s_formula_stays():
    walled = jump_figures(WALL)
    assert f"{100 * walled.radius_m:.2f}" == "4.07" and f"{100 * walled.watson_m:.2f}" == "4.16"
    page = jump_figures(PAGE)
    assert f"{100 * page.bhagat_m:.2f}" == "5.51" and walled.bhagat_m == page.bhagat_m
    soapy = jump_figures(SOAP)
    assert f"{1000 * soapy.depth_m:.2f}" == "2.75" and f"{100 * soapy.radius_m:.2f}" == "6.65"
    assert f"{100 * (soapy.radius_m / page.radius_m - 1):.0f}" == "21"
    behind = jump_figures(hydraulic_jump.Sink(liquid="soapy", edge="wall"))
    assert f"{100 * behind.radius_m:.2f}" == "4.11"
    assert f"{100 * jump_figures(hydraulic_jump.Sink(flow_l_min=6.0)).radius_m:.2f}" == "9.52"
    assert f"{100 * jump_figures(hydraulic_jump.Sink(flow_l_min=1.5)).radius_m:.2f}" == "3.14"
    # The tap's height (5–40 cm) and bore (2–6 mm) over the sliders, one centimetre and half a millimetre apart.
    rings = [
        hydraulic_jump.jump_m(hydraulic_jump.Sink(fall_m=0.05 + 0.01 * i, nozzle_m=0.002 + 0.0005 * k))
        for i in range(36)
        for k in range(9)
    ]
    assert f"{100 * min(rings):.2f}" == "4.90" and f"{100 * max(rings):.2f}" == "5.77"


def test_the_travel_time_is_the_volume_over_the_flow():
    f = jump_figures(PAGE)
    q = PAGE.flow_l_min / 60_000
    # The film's volume by a midpoint sum of 2πrh against the closed form.
    a, r = f.jet_m, f.radius_m
    n = 20_000
    step = (r - a) / n
    volume = sum(
        2 * math.pi * (a + (k + 0.5) * step) * hydraulic_jump.film(PAGE, a + (k + 0.5) * step).depth_m * step
        for k in range(n)
    )
    assert jump_travel_s(PAGE, r) == pytest.approx(volume / q, rel=1e-6)
    beyond = jump_travel_s(PAGE, 0.1) - jump_travel_s(PAGE, r)
    assert beyond == pytest.approx(math.pi * f.depth_m * (0.1**2 - r**2) / q, rel=1e-12)
    assert jump_travel_s(PAGE, a) == 0.0


def test_every_outcome_has_its_sink():
    drowned = hydraulic_jump.Sink(flow_l_min=0.5, nozzle_m=0.002, fall_m=0.05, edge="wall", depth_m=0.02)
    shallow = hydraulic_jump.Sink(flow_l_min=6.0, nozzle_m=0.002, fall_m=0.05, edge="wall", depth_m=0.001)
    beyond = hydraulic_jump.Sink(flow_l_min=8.0, nozzle_m=0.001, fall_m=0.0, edge="wall", depth_m=0.002)
    assert hydraulic_jump.outcome(drowned) == "drowned" and jump_figures(drowned).radius_m is None
    assert hydraulic_jump.outcome(shallow) == "shallow" and jump_figures(shallow).froude_before is None
    assert hydraulic_jump.outcome(beyond) == "beyond" and jump_figures(beyond).radius_m > hydraulic_jump.SINK_M
    # Drowned, the water stands deep from the jet out.
    a = jump_figures(drowned).jet_m
    q = drowned.flow_l_min / 60_000
    assert jump_travel_s(drowned, 0.05) == pytest.approx(math.pi * 0.02 * (0.05**2 - a * a) / q, rel=1e-12)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match=r"0\.5 to 10 L/min"):
        hydraulic_jump.Sink(flow_l_min=0.2)
    with pytest.raises(ValueError, match="1 to 8 mm"):
        hydraulic_jump.Sink(nozzle_m=math.nan)
    with pytest.raises(ValueError, match="50 cm"):
        hydraulic_jump.Sink(fall_m=-0.1)
    with pytest.raises(ValueError, match="water, soapy"):
        hydraulic_jump.Sink(liquid="honey")
    with pytest.raises(ValueError, match="open or a wall"):
        hydraulic_jump.Sink(edge="weir")
    with pytest.raises(ValueError, match=r"0\.5 to 50 mm"):
        hydraulic_jump.Sink(depth_m=0.1)
    with pytest.raises(ValueError, match="jet's radius"):
        hydraulic_jump.film(PAGE, 0.001)
    with pytest.raises(ValueError, match="positive radius"):
        jump_push_m3_s2(PAGE, 0.0)
    with pytest.raises(ValueError, match="jet's radius"):
        jump_travel_s(PAGE, math.inf)


def test_the_six_checks_hold():
    found = results("jump")
    assert [r.key for r in found] == ["jet", "boundary", "watson", "curvature", "belanger", "puddle"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("jump")}
    assert f"{1000 * found['jet'].expected:.2f}" == "2.68"
    assert f"{1000 * found['boundary'].expected:.2f}" == "22.42"
    assert f"{100 * found['watson'].expected:.2f}" == "4.16"
    assert f"{100 * found['curvature'].expected:.2f}" == "5.49"
    assert f"{found['belanger'].expected:.2f}" == "10.94"
    assert f"{100 * found['puddle'].expected:.2f}" == "5.51"
    assert found["puddle"].tolerance == 0.05 and f"{100 * found['puddle'].deviation:.1f}" == "0.4"
    assert found["watson"].setting["edge"] == "wall" and found["watson"].setting["depth_m"] == 0.006
    for r in found.values():
        assert r.setting["flow_l_min"] == 3.0 and r.setting["liquid"] == "water"
