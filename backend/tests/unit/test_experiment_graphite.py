"""Floating over graphite: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import graphite as graphite_checks
from staunlabor.domain.experiments import diamagnetic_levitation as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

PAGE = e.Levitator()
M = e.moment_a_m2(0.005)
CHI = 450e-6


def _ring_by_eq34(h: float) -> float:
    """Simon et al.'s eq. 34 for the outer cylinder less the hole's."""

    def cylinder(radius: float) -> float:
        top = h + 0.02
        return 0.32 / 2 * (top / math.hypot(top, radius) - h / math.hypot(h, radius))

    return cylinder(0.05) - cylinder(0.02)


def _net(lev: e.Levitator, ring: float, a: float) -> float:
    moment, chi = e.moment_a_m2(lev.edge_m), e.FLOORS[lev.floor]
    return e.pull_n(moment, ring - a) + e.floor_push_n(moment, a, chi) - e.mass_kg(lev.edge_m) * G


def _kv(lev: e.Levitator, ring: float, a: float) -> float:
    moment, chi = e.moment_a_m2(lev.edge_m), e.FLOORS[lev.floor]
    return e.floor_stiffness_n_m(moment, a, chi) - moment * e.curvature_t_m2(ring - a)


def test_the_page_s_ring_cube_and_start():
    assert (e.RING_REMANENCE_T, e.RING_OUTER_M, e.RING_INNER_M, e.RING_THICK_M) == (0.32, 0.05, 0.02, 0.02)
    assert (e.CUBE_REMANENCE_T, e.CUBE_DENSITY_KG_M3, e.BOX_M) == (1.3, 7500.0, 0.02)
    assert (PAGE.edge_m, PAGE.floor, e.START_RING_M) == (0.005, "pyrolytic", 0.16)
    # A cube of 5 mm, 1.3 T: 0.1293 A·m²; 0.9375 g, 9.194 mN.
    assert e.moment_a_m2(0.005) == pytest.approx(1.3 * 0.005**3 / e.MU0, rel=1e-15)
    assert round(M, 4) == 0.1293
    assert e.mass_kg(0.005) == pytest.approx(0.9375e-3, rel=1e-12)
    f = e.figures(PAGE, e.START_RING_M)
    assert round(f.weight_n * 1000, 3) == 9.194
    # The page starts with the ring 160 mm over the floor: the cube lies.
    assert (f.state, f.gap_m) == ("lies", 0.0)
    # Simon et al.'s Table I: −χ ×10⁻⁶.
    assert e.FLOORS == {"pyrolytic": 450e-6, "bismuth": 170e-6, "edge": 85e-6, "none": 0.0}


def test_the_ring_s_field_is_two_opposite_cylinders_and_its_slopes_are_its_own():
    for h in (0.005, 0.03, 0.06, 0.1, 0.15):
        assert e.field_t(h) == pytest.approx(_ring_by_eq34(h), rel=1e-13, abs=1e-18)
        d = 1e-6
        slope = (e.field_t(h + d) - e.field_t(h - d)) / (2 * d)
        assert e.gradient_t_m(h) == pytest.approx(slope, rel=1e-7)
        d = 1e-5
        bend = (e.field_t(h + d) - 2 * e.field_t(h) + e.field_t(h - d)) / d**2
        assert e.curvature_t_m2(h) == pytest.approx(bend, rel=1e-5)
    # Near its face the hole's own field wins: reversed.
    assert e.field_t(0.005) < 0 < e.field_t(0.06)
    # Strongest 31.4 mm below its face, 15.4 mT; bending up from 48.0 mm; holding sideways from 52.7 mm.
    heights = [k * 1e-5 for k in range(1000, 20000)]
    top = max(heights, key=e.field_t)
    assert (round(top * 1000, 1), round(e.field_t(top) * 1000, 1)) == (31.4, 15.4)
    assert round(e.INFLECTION_M * 1000, 1) == 48.0
    assert e.curvature_t_m2(e.INFLECTION_M) == pytest.approx(0.0, abs=1e-9)
    hold = next(h for h in heights if h > top and e.sideways_n_m(M, h) > 0)
    assert round(hold * 1000, 1) == 52.7
    # B″ is largest 64.1 mm below the face: from the slider's lowest 90 mm the box stays beyond it.
    bend = max((h for h in heights if h > e.INFLECTION_M), key=e.curvature_t_m2)
    assert round(bend * 1000, 1) == 64.1
    assert bend < e.RING_LOW_M - e.BOX_M + 0.0015


def test_the_floor_pushes_as_the_image_dipole_chi_over_two_as_strong():
    for a in (0.0025, 0.003, 0.005, 0.01):
        image = CHI / 2 * M
        # Two coaxial dipoles 2a apart: 3μ₀m₁m₂/(2πd⁴).
        assert e.floor_push_n(M, a, CHI) == pytest.approx(
            3 * e.MU0 * M * image / (2 * math.pi * (2 * a) ** 4), rel=1e-14
        )
        d = 1e-8
        slope = (e.floor_push_n(M, a + d, CHI) - e.floor_push_n(M, a - d, CHI)) / (2 * d)
        assert e.floor_stiffness_n_m(M, a, CHI) == pytest.approx(-slope, rel=1e-7)
    # On the floor: 3.612 mN, 39 % of the cube's weight; 5.78 N/m, 42 times the ring's M·B″ where it lifts off.
    push = e.floor_push_n(M, 0.0025, CHI)
    assert round(push * 1000, 3) == 3.612
    assert round(100 * push / (e.mass_kg(0.005) * G)) == 39
    stiff = e.floor_stiffness_n_m(M, 0.0025, CHI)
    assert round(stiff, 2) == 5.78
    lift = e.window(PAGE).lift_m
    assert round(stiff / (M * e.curvature_t_m2(lift - 0.0025))) == 42
    assert e.floor_push_n(M, 0.0025, 0.0) == 0.0


def test_the_cube_lies_floats_or_sticks_as_the_ring_comes_down():
    rows = {
        0.130: ("lies", 0.0),
        0.125: ("floats", 0.033),
        0.120: ("floats", 0.205),
        0.115: ("floats", 0.522),
        0.111: ("floats", 1.243),
        0.110: ("sticks", 15.0),
    }
    for ring, (state, gap_mm) in rows.items():
        f = e.figures(PAGE, ring)
        assert (f.state, round(f.gap_m * 1000, 3)) == (state, gap_mm)
        if state == "floats":
            # At rest the forces cancel, and it is held both ways.
            assert _net(PAGE, ring, f.height_m) == pytest.approx(0.0, abs=1e-15)
            assert f.vertical_n_m is not None and f.vertical_n_m > 0
            assert f.sideways_n_m is not None and f.sideways_n_m > 0
            assert f.pull_n + f.push_n == pytest.approx(f.weight_n, rel=1e-12)
    # Lifting off, the ring pulls 5.58 mN and the floor pushes 3.61.
    lift = e.window(PAGE).lift_m
    assert round(e.pull_n(M, lift - 0.0025) * 1000, 2) == 5.58


def test_the_window_is_16_24_mm_of_the_ring_s_height_and_the_cube_rises_2_25_mm():
    w = e.window(PAGE)
    assert round(w.lift_m * 1000, 2) == 126.30
    assert round(w.jump_m * 1000, 2) == 110.06
    assert round(w.width_m * 1000, 2) == 16.24
    assert round((w.top_m - 0.0025) * 1000, 2) == 2.25
    # Just inside it floats, just outside it lies or sticks.
    assert e.rest(PAGE, w.lift_m + 1e-6).state == "lies"
    assert e.rest(PAGE, w.lift_m - 1e-6).state == "floats"
    assert e.rest(PAGE, w.jump_m + 1e-6).state == "floats"
    assert e.rest(PAGE, w.jump_m - 1e-6).state == "sticks"
    # At the fold the rest and the turning point meet: the vertical stiffness is naught.
    assert _net(PAGE, w.jump_m, w.top_m) == pytest.approx(0.0, abs=1e-14)
    assert _kv(PAGE, w.jump_m, w.top_m) == pytest.approx(0.0, abs=1e-6)
    assert e.rest(PAGE, w.jump_m + 1e-7).height_m == pytest.approx(w.top_m, abs=2e-5)


def test_a_stuck_cube_lets_go_only_above_121_65_mm_and_floats_again():
    w = e.window(PAGE)
    assert round(w.release_m * 1000, 2) == 121.65
    assert _net(PAGE, w.release_m, e.BOX_M - 0.0025) == pytest.approx(0.0, abs=1e-15)
    assert e.rest(PAGE, 0.120, stuck=True).state == "sticks"
    assert e.rest(PAGE, 0.1215, stuck=True).state == "sticks"
    fell = e.rest(PAGE, 0.122, stuck=True)
    assert (fell.state, round((fell.height_m - 0.0025) * 1000, 2)) == ("floats", 0.13)
    assert e.rest(PAGE, 0.13, stuck=True).state == "lies"


def test_the_floor_and_the_cube_set_the_window():
    widths = {
        ("pyrolytic", 0.003): 41.2,
        ("pyrolytic", 0.010): 4.45,
        ("bismuth", 0.005): 3.80,
        ("edge", 0.005): 1.21,
    }
    for (floor, edge), mm in widths.items():
        w = e.window(e.Levitator(edge, floor))
        assert round(w.width_m * 1000, 2 if mm < 10 else 1) == mm
    # The trick's words: on bismuth less than a quarter as wide, on graphite on edge less than a tenth.
    page = e.window(PAGE).width_m
    assert e.window(e.Levitator(floor="bismuth")).width_m < page / 4
    assert e.window(e.Levitator(floor="edge")).width_m < page / 10
    # The floor carries 39 % of a 5 mm cube's weight, 65 % of a 3 mm one's, 20 % of a 10 mm one's.
    for edge, share in ((0.003, 65), (0.005, 39), (0.010, 20)):
        moment = e.moment_a_m2(edge)
        assert round(100 * e.floor_push_n(moment, edge / 2, CHI) / (e.mass_kg(edge) * G)) == share
    # Without a diamagnet it jumps where it lifts off: no window.
    bare = e.window(e.Levitator(floor="none"))
    assert bare.width_m == 0.0
    assert round(bare.lift_m * 1000, 2) == 106.65
    for ring in (0.100, 0.10665, 0.1067, 0.12):
        assert e.rest(e.Levitator(floor="none"), ring).state != "floats"
    # The case's setting: the bare floor, the ring at 120 mm, the cube lying.
    assert e.rest(e.Levitator(floor="none"), 0.12).state == "lies"


def test_earnshaw_the_bare_ring_s_three_stiffnesses_add_to_less_than_naught():
    # k_z + 2·k_h = −M·B″ + M·(B″ − B′²/2B) = −M·B′²/(2B): never all three above naught (∇²|B| ≥ 0).
    for h in (0.06, 0.08, 0.1, 0.12, 0.16):
        kz = -M * e.curvature_t_m2(h)
        trace = kz + 2 * e.sideways_n_m(M, h)
        assert trace == pytest.approx(-M * e.gradient_t_m(h) ** 2 / (2 * e.field_t(h)), rel=1e-12)
        assert trace < 0
        if e.sideways_n_m(M, h) > 0:
            assert kz < 0


def test_the_vertical_stiffness_falls_as_the_cube_rises_so_a_rest_is_unique():
    for floor in e.FLOORS:
        for edge in (0.003, 0.005, 0.010):
            lev = e.Levitator(edge, floor)
            for ring in (0.09, 0.1, 0.11, 0.12, 0.15, 0.2):
                values = [_kv(lev, ring, edge / 2 + k * 1e-4) for k in range(int((e.BOX_M - edge) / 1e-4) + 1)]
                assert all(b < a for a, b in itertools.pairwise(values))


def test_the_hump_is_the_unstable_balance_above_the_turning_point():
    for ring in (0.111, 0.112, 0.115, 0.12):
        turn = e.turning_m(PAGE, ring)
        hump = e.hump_m(PAGE, ring)
        assert turn is not None and hump is not None
        assert e.rest(PAGE, ring).height_m < turn < hump < e.BOX_M
        assert _net(PAGE, ring, hump) == pytest.approx(0.0, abs=1e-15)
        assert _kv(PAGE, ring, hump) < 0
    # Above 121.65 mm the hump is beyond the lid: floating there, nothing knocks the cube up to stay.
    assert e.turning_m(PAGE, 0.125) is not None and e.hump_m(PAGE, 0.125) is None
    # Below the window the net force is up everywhere: no balance at all.
    assert e.hump_m(PAGE, 0.105) is None
    # With no floor the one balance is the hump.
    assert e.turning_m(e.Levitator(floor="none"), 0.11) is None
    assert e.hump_m(e.Levitator(floor="none"), 0.11) is not None


def test_in_the_window_it_bobs_at_7_44_hz_and_sways_at_1_25_hz():
    f = e.figures(PAGE, 0.115)
    assert (round(f.vertical_hz or 0, 2), round(f.sideways_hz or 0, 2)) == (7.44, 1.25)
    assert f.vertical_hz == pytest.approx(math.sqrt(f.vertical_n_m / e.mass_kg(0.005)) / (2 * math.pi), rel=1e-15)
    # Near the lift-off it bobs at 12.3 Hz; towards the fold the bob slows to naught.
    near = e.figures(PAGE, 0.126)
    assert round(near.vertical_hz or 0, 1) == 12.3
    jump = e.window(PAGE).jump_m
    slowing = [e.figures(PAGE, jump + d).vertical_hz or 0 for d in (1e-3, 1e-5, 1e-7)]
    assert slowing[0] > slowing[1] > slowing[2] and slowing[2] < 0.5
    # Sideways: Simon et al.'s 2K_h with no C_r.
    h = 0.115 - f.height_m
    assert f.sideways_n_m == pytest.approx(
        M / 2 * (e.curvature_t_m2(h) - e.gradient_t_m(h) ** 2 / (2 * e.field_t(h))), rel=1e-14
    )
    assert e.bounce_hz(-1.0, 1.0) == 0.0


def test_a_frog_needs_1400_t2_per_m_and_the_ring_gives_the_cube_eight_and_a_half_million_times_less():
    frog = e.levitation_product_t2_m(1000, 8.8e-6)
    assert round(frog, 1) == 1400.4 and round(frog) == 1400
    # Berry & Geim's 1400.9 takes g = 9.81 m/s².
    assert round(e.MU0 * 1000 * 9.81 / 8.8e-6, 1) == 1400.9
    f = e.figures(PAGE, 0.115)
    assert round(f.product_t2_m * 1e4, 2) == 1.65
    assert round(frog / f.product_t2_m / 1e6, 1) == 8.5
    assert round(f.field_t * 1000, 2) == 2.84


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    with pytest.raises(ValueError, match="3 to 10 mm"):
        e.Levitator(edge_m=0.002)
    with pytest.raises(ValueError, match="floor"):
        e.Levitator(floor="wood")
    with pytest.raises(ValueError, match="90 to 200 mm"):
        e.rest(PAGE, 0.07)
    with pytest.raises(ValueError, match="90 to 200 mm"):
        e.figures(PAGE, 0.21)
    with pytest.raises(ValueError, match="below the ring"):
        e.field_t(0.0)
    with pytest.raises(ValueError, match="over the floor"):
        e.floor_push_n(M, 0.0, CHI)
    with pytest.raises(ValueError, match="over the floor"):
        e.floor_stiffness_n_m(M, 0.003, -1e-6)
    with pytest.raises(ValueError, match="some size"):
        e.moment_a_m2(0.0)
    with pytest.raises(ValueError, match="some size"):
        e.mass_kg(-1.0)
    with pytest.raises(ValueError, match="some size"):
        e.below_for_pull_m(M, 0.0)
    with pytest.raises(ValueError, match="turns"):
        e.sideways_n_m(M, 0.005)
    with pytest.raises(ValueError, match="some mass"):
        e.bounce_hz(1.0, 0.0)
    with pytest.raises(ValueError, match="density"):
        e.levitation_product_t2_m(1000, 0.0)
    # Farther than the inflection cannot pull this hard.
    assert e.below_for_pull_m(M, 1.0) is None


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("graphite")
    assert [r.key for r in results] == ["push", "lift_off", "window", "bounce", "earnshaw", "frog"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The figures the cases' words state.
    assert round(by_key["push"].expected, 3) == 3.612
    assert round(by_key["lift_off"].expected, 2) == 126.30
    assert round(by_key["window"].expected, 2) == 16.24
    assert round(by_key["bounce"].expected, 2) == 7.44
    assert by_key["earnshaw"].measured == 0.0
    assert round(by_key["frog"].measured, 1) == 1400.4
    assert round(by_key["frog"].deviation * 100, 3) == 0.037
    assert [r.derived for r in results] == [False, True, True, True, False, False]


def test_the_sources_say_what_the_page_says_of_them():
    quotes = " ".join(s.quote for case in graphite_checks.CASES for s in case.sources)
    for words in ("≈ χ/2", "3M²|χ|μ0/(4πD⁴)", "6M²|χ|μ0/(πD⁵)", "Pyrolytic graphite ⊥ 450", "Bismuth metal 170"):
        assert words in quotes
    for words in ("1400.9", "χ = −8.8 × 10⁻⁶", "unstable vertically", "second equation of form (34)"):
        assert words in quotes
