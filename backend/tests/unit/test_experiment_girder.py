"""The plank, flat and on edge (``beam_bridge.py``): every figure the page's
words state, the bending against the beam equation integrated by hand, the
deepest point and the largest moment against a fine search, the breaking load
against halving, Galileo's two rules, and the refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks.girder import CASES
from staunlabor.domain.experiments import beam_bridge as g

pytestmark = pytest.mark.unit

PAGE = g.Plank()
EDGE = replace(PAGE, section="edge")
BARE = replace(PAGE, own_weight=False)


def _mm(x: float) -> float:
    return 1000 * x


def test_the_page_starts_with_a_spruce_plank_laid_flat_sagging_4_3_cm_under_30_kg():
    assert (PAGE.span_m, PAGE.width_m, PAGE.thickness_m, PAGE.section, PAGE.material) == (
        3.0,
        0.2,
        0.03,
        "flat",
        "spruce",
    )
    assert (PAGE.load_kg, PAGE.at, PAGE.own_weight) == (30.0, 0.5, True)
    shown = g.figures(PAGE)
    assert round(_mm(shown.sag_mid_m), 1) == 43.3 and round(_mm(shown.sag_mid_m) / 10, 1) == 4.3
    assert shown.sag_most_m == pytest.approx(shown.sag_mid_m, rel=1e-12) and shown.sag_most_at_m == pytest.approx(1.5)
    # 36.8 mm from the load, 6.5 mm from the plank's own 8.5 kg.
    assert round(_mm(g.figures(BARE).sag_mid_m), 1) == 36.8
    assert round(_mm(g.figures(replace(PAGE, load_kg=0.0)).sag_mid_m), 1) == 6.5
    assert round(shown.mass_kg, 1) == 8.5 and round(shown.weight_n_m, 1) == 27.7
    assert not shown.breaks and shown.within


def test_on_its_edge_the_same_plank_sags_under_a_millimetre_44_times_stiffer_and_6_7_times_stronger():
    shown = g.figures(EDGE)
    assert round(_mm(shown.sag_mid_m), 2) == 0.97 and shown.sag_mid_m < 0.001
    assert shown.stiffer == pytest.approx((0.2 / 0.03) ** 2, rel=1e-12) and round(shown.stiffer, 1) == 44.4
    assert shown.stronger == pytest.approx(0.2 / 0.03, rel=1e-12) and round(shown.stronger, 2) == 6.67
    assert round(_mm(g.figures(replace(EDGE, own_weight=False)).sag_mid_m), 2) == 0.83
    # The page's flat sag stays the comparison.
    assert shown.flat_sag_mid_m == g.figures(PAGE).sag_mid_m
    # Its own weight bends it 44 times less too, so the whole sag is the flat one over 44.4.
    assert shown.sag_mid_m == pytest.approx(g.figures(PAGE).sag_mid_m / shown.stiffer, rel=1e-12)


def test_the_same_wood_as_an_i_beam_or_a_tube_is_stiffer_still():
    i_beam, tube = g.figures(replace(PAGE, section="ibeam")), g.figures(replace(PAGE, section="tube"))
    assert round(i_beam.stiffer, 1) == 75.6 and round(i_beam.stronger, 1) == 11.3
    assert round(tube.stiffer, 1) == 60.3 and round(tube.stronger, 1) == 9.0
    assert round(_mm(i_beam.wall_m), 1) == 16.3 and round(_mm(tube.wall_m), 1) == 10.1
    for shown in (i_beam, tube):
        assert shown.area_m2 == pytest.approx(0.2 * 0.03, rel=1e-12), "the same wood"
        assert shown.height_m == 0.2, "as tall as the plank is wide"
    # The I's wall from its area: 2·(b/2)·t + (b − 2t)·t = A; the tube's from π(D² − d²)/4 = A.
    t = i_beam.wall_m
    assert 2 * 0.1 * t + (0.2 - 2 * t) * t == pytest.approx(0.006, rel=1e-12)
    d = 0.2 - 2 * tube.wall_m
    assert math.pi * (0.2**2 - d**2) / 4 == pytest.approx(0.006, rel=1e-12)
    assert tube.i_m4 == pytest.approx(math.pi * (0.2**4 - d**4) / 64, rel=1e-12)


def test_the_second_moment_is_the_sections_y_squared_summed():
    for section in g.SECTIONS:
        s = g.shape(replace(PAGE, section=section))
        n = 4000
        dz = s.height_m / n
        total = 0.0
        for k in range(n):
            z = -s.height_m / 2 + (k + 0.5) * dz
            total += z * z * _width_at(section, s, z) * dz
        # A sum over 4000 strips: the I's step and the tube's round edge cost the fourth digit.
        assert total == pytest.approx(s.i_m4, rel=1e-3), section


def _width_at(section: str, s: g.Shape, z: float) -> float:
    """How wide the section is ``z`` from its middle line."""
    half = s.height_m / 2
    if section in ("flat", "edge"):
        return s.width_m
    if section == "ibeam":
        return s.width_m if abs(z) > half - s.wall_m else s.wall_m
    inner = half - s.wall_m
    outer = 2 * math.sqrt(max(0.0, half * half - z * z))
    return outer - (2 * math.sqrt(inner * inner - z * z) if abs(z) < inner else 0.0)


def test_the_sag_is_the_moment_integrated_twice_over_the_rigidity():
    p = replace(PAGE, at=0.3, load_kg=55.0)
    rigidity = g.figures(p).rigidity_n_m2
    n = 3000
    h = p.span_m / n
    # w'' = −M/EI from w(0) = 0, the slope at the left support from w(L) = 0: the trapezoid rule twice.
    curvature = [-g.moment_nm(p, k * h) / rigidity for k in range(n + 1)]
    slope0 = g.slope(p, 0.0)
    w, s = 0.0, slope0
    for k in range(n):
        w += h * s + h * h * (2 * curvature[k] + curvature[k + 1]) / 6
        s += h * (curvature[k] + curvature[k + 1]) / 2
        if (k + 1) % 500 == 0:
            assert w == pytest.approx(g.sag_m(p, (k + 1) * h), rel=1e-5, abs=1e-8)
    assert abs(w) < 1e-8 and s == pytest.approx(g.slope(p, p.span_m), rel=1e-5)


def test_the_deepest_point_and_the_largest_moment_are_found_where_a_fine_search_finds_them():
    for p in (
        PAGE,
        replace(PAGE, at=0.1),
        replace(PAGE, at=0.85, load_kg=5.0),
        replace(PAGE, material="steel", at=0.2),
    ):
        xs = [p.span_m * k / 20_000 for k in range(20_001)]
        x, w = g.deepest(p)
        assert w == pytest.approx(max(g.sag_m(p, x) for x in xs), rel=1e-9)
        where, moment = g.most_moment(p)
        assert moment == pytest.approx(max(g.moment_nm(p, x) for x in xs), rel=1e-7)
        assert g.slope(p, x) == pytest.approx(0.0, abs=1e-12)
    # A light load near the end of a heavy steel plank: the largest moment lies beside it.
    p = replace(PAGE, material="steel", at=0.1, load_kg=5.0)
    where, _ = g.most_moment(p)
    assert where > g.place_m(p) and where < p.span_m / 2


def test_a_load_at_a_quarter_sags_it_deepest_between_the_load_and_the_middle():
    p = replace(BARE, at=0.25)
    x, w = g.deepest(p)
    # 25.7 mm, 1.32 m from the nearer support: √((L² − a²)/3) from the farther one.
    assert round(_mm(w), 1) == 25.7 and round(x, 2) == 1.32
    assert p.span_m - x == pytest.approx(math.sqrt((9 - 0.75**2) / 3), rel=1e-12)
    # The source's √((L² − a²)/3) = 1.68 m, measured from the farther support.
    assert round(p.span_m - x, 2) == 1.68


def test_it_breaks_flat_at_273_kg_on_edge_at_1845_kg_and_galileo_s_ratio_holds():
    flat, edge = g.figures(PAGE), g.figures(EDGE)
    assert flat.break_kg is not None and edge.break_kg is not None
    assert round(flat.break_kg) == 273 and round(edge.break_kg) == 1845
    # Without its own weight: 2720 N, 277 kg; on edge 6.67 times as much, Galileo's width over thickness.
    bare_flat = g.figures(BARE).break_n
    bare_edge = g.figures(replace(BARE, section="edge")).break_n
    assert bare_flat is not None and bare_edge is not None
    assert round(bare_flat) == 2720 and round(bare_flat / g.G0) == 277
    assert bare_edge / bare_flat == pytest.approx(0.2 / 0.03, rel=1e-12)
    # At 30 kg the edge's stress is 8.4 MPa, 12 % of the spruce's 68.
    assert round(flat.stress_most_pa / 1e6, 1) == 8.4 and round(100 * flat.share) == 12
    # One kilogram past the breaking load it breaks; at it, it holds.
    assert g.figures(replace(PAGE, load_kg=274.0)).breaks and not g.figures(replace(PAGE, load_kg=273.0)).breaks
    at_break = g.figures(replace(PAGE, load_kg=flat.break_kg))
    assert at_break.share == pytest.approx(1.0, rel=1e-12)


def test_the_breaking_load_is_what_halving_the_load_finds():
    for p in (
        PAGE,
        replace(PAGE, at=0.05),
        replace(PAGE, at=0.97),
        replace(PAGE, material="steel", at=0.03),
        replace(PAGE, material="oak", at=0.95),
        # Across 18 m the plank's weight is so much that the largest moment lies beside the load.
        replace(PAGE, span_m=18.0, at=0.9),
        replace(PAGE, span_m=18.0, at=0.1),
    ):
        found = g.break_n(p)
        assert found is not None
        low, high = 0.0, g.MOST_KG * g.G0
        assert found < high
        for _ in range(200):
            middle = (low + high) / 2
            if g.most_moment(replace(p, load_kg=middle / g.G0))[1] > g.resisting_nm(p):
                high = middle
            else:
                low = middle
        assert found == pytest.approx(low, rel=1e-9)
    beside = replace(PAGE, span_m=18.0, at=0.9, load_kg=(g.break_n(replace(PAGE, span_m=18.0, at=0.9)) or 0) / g.G0)
    assert g.most_moment(beside)[0] < g.place_m(beside)


def test_galileo_s_knee_a_load_off_the_middle_takes_more_in_the_inverse_ratio_of_the_rectangles():
    middle = g.break_n(BARE)
    quarter = g.break_n(replace(BARE, at=0.25))
    assert middle is not None and quarter is not None
    # (1.5 · 1.5)/(0.75 · 2.25) = 4/3.
    assert quarter / middle == pytest.approx((1.5 * 1.5) / (0.75 * 2.25), rel=1e-12)
    assert round(quarter / middle, 3) == 1.333
    # With its own weight the page's quarter holds up to 366 kg.
    shown = g.figures(replace(PAGE, at=0.25)).break_kg
    assert shown is not None and round(shown) == 366


def test_galileo_s_lever_promises_three_times_the_load():
    # His Proposition I: the whole section's strength pulls half the thickness from the edge it turns about,
    # σ·b·h·h/2; the bending formula's fibres give σ·b·h²/6.
    sigma, b, h = 68e6, 0.2, 0.03
    galileo = sigma * b * h * (h / 2)
    assert galileo / g.resisting_nm(BARE) == pytest.approx(3.0, rel=1e-12)


def test_spruce_on_edge_is_stiffer_than_the_same_plank_of_steel_laid_flat():
    spruce_edge = g.figures(EDGE).rigidity_n_m2
    steel_flat = g.figures(replace(PAGE, material="steel")).rigidity_n_m2
    assert round(spruce_edge / steel_flat, 2) == 2.22
    # The steel plank weighs 140 kg and sags 7.2 mm, 5.4 of them under its own weight.
    steel = g.figures(replace(PAGE, material="steel"))
    assert round(steel.mass_kg) == 140 and round(_mm(steel.sag_mid_m), 1) == 7.2
    assert round(_mm(g.figures(replace(PAGE, material="steel", load_kg=0.0)).sag_mid_m), 1) == 5.4
    oak = g.figures(replace(PAGE, material="oak"))
    assert round(_mm(oak.sag_mid_m), 1) == 35.4 and oak.break_kg is not None and round(oak.break_kg) == 381


def test_the_load_on_a_support_bends_nothing_and_breaks_nothing():
    p = replace(PAGE, at=0.0)
    assert g.break_n(p) is None and g.figures(p).break_kg is None
    assert g.figures(p).sag_mid_m == g.figures(replace(PAGE, load_kg=0.0)).sag_mid_m
    assert g.break_n(replace(PAGE, at=1.0)) is None
    # Nothing at all on it, its weight left out: no sag, the middle as the deepest point.
    assert g.deepest(replace(BARE, load_kg=0.0)) == (1.5, 0.0)


def test_a_long_thin_strip_breaks_under_its_own_weight_and_leaves_the_beam_theory():
    p = replace(PAGE, span_m=20.0, width_m=0.01, thickness_m=0.001, load_kg=0.0)
    shown = g.figures(p)
    assert shown.break_n == 0.0 and shown.break_kg == 0.0 and shown.breaks
    assert not shown.within
    # Too short and deep: the plank on edge across 1 m is five times as long as high.
    short = g.figures(replace(EDGE, span_m=1.0))
    assert short.slender == 5.0 and not short.within
    # 200 kg on the flat plank across 5 m: it sags past a tenth of the span, and breaks.
    far = g.figures(replace(PAGE, span_m=5.0, load_kg=200.0))
    assert far.sag_most_m > 0.5 and not far.within and far.breaks


def test_the_six_checks_and_their_words_figures():
    found = {r.key: r for r in checks.results("girder")}
    assert set(found) == {"centre", "on_edge", "off_centre", "own_weight", "rupture", "galileo"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert round(found["centre"].measured, 1) == 36.8
    assert round(found["on_edge"].measured, 2) == 0.83
    assert round(found["centre"].measured / found["on_edge"].measured, 1) == 44.4
    assert round(found["off_centre"].measured, 1) == 25.7
    assert round(found["own_weight"].measured, 1) == 6.5
    assert round(found["rupture"].measured) == 2720 and round(found["rupture"].measured / g.G0) == 277
    assert round(found["galileo"].measured, 2) == 6.67
    # The words' hand figures: the load's 294.2 N, I flat and on edge, the rigidity, the edge's 18,133 N.
    bare = g.figures(BARE)
    assert round(bare.load_n, 1) == 294.2 and bare.i_m4 == pytest.approx(4.5e-7, rel=1e-12)
    assert g.figures(replace(BARE, section="edge")).i_m4 == pytest.approx(2e-5, rel=1e-12)
    assert bare.rigidity_n_m2 == pytest.approx(4500.0, rel=1e-12)
    assert round(g.break_n(replace(BARE, section="edge")) or 0) == 18_133
    # Each case's "Set it up" is the page's plank in the engine's inputs.
    for case in CASES:
        s = case.setting
        p = g.Plank(
            span_m=float(s["span_m"]),
            width_m=float(s["width_m"]),
            thickness_m=float(s["thickness_m"]),
            section=str(s["section"]),
            material=str(s["material"]),
            load_kg=float(s["load_kg"]),
            at=float(s["at"]),
            own_weight=s["own_weight"] == "on",
        )
        assert not g.figures(p).breaks, case.key


def test_the_engine_refuses_what_it_cannot_answer():
    with pytest.raises(ValueError, match=r"0\.2 to 20 m"):
        g.Plank(span_m=0.1)
    with pytest.raises(ValueError, match="1 cm to 1 m wide"):
        g.Plank(width_m=math.nan)
    with pytest.raises(ValueError, match="half its width"):
        g.Plank(thickness_m=0.11)
    with pytest.raises(ValueError, match="I-beam or a tube"):
        g.Plank(section="box")
    with pytest.raises(ValueError, match="spruce, oak or steel"):
        g.Plank(material="glass")
    with pytest.raises(ValueError, match="naught to 10000 kg"):
        g.Plank(load_kg=-1.0)
    with pytest.raises(ValueError, match="between the two supports"):
        g.Plank(at=1.5)
    with pytest.raises(ValueError, match="on or off"):
        g.Plank(own_weight=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="between its supports"):
        g.sag_m(PAGE, 3.5)
    with pytest.raises(ValueError, match="between its supports"):
        g.moment_nm(PAGE, -0.1)
