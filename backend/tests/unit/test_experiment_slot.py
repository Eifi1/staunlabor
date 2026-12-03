"""The hyperbolic slot: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import slot as s

pytestmark = pytest.mark.unit

ROD = s.Rod()
#: Rods across what the page's sliders make, and beyond them.
RODS = (
    ROD,
    s.Rod(distance_m=0.05, slant_deg=55.0, thickness_m=0.03),
    s.Rod(distance_m=0.15, slant_deg=15.0, thickness_m=0.005),
    s.Rod(distance_m=0.03, slant_deg=30.0, thickness_m=0.004),
    s.Rod(distance_m=0.12, slant_deg=60.0, thickness_m=0.04),
)


def _cm(m: float) -> float:
    return round(m * 100, 1)


def _mm(m: float) -> float:
    return round(m * 1000, 1)


def _turns(rod: s.Rod, count: int = 41) -> list[float]:
    """Turns across the rod's way through the pane, its edges just inside."""
    edge = s.through_rad(rod) * 0.999
    return [-edge + 2 * edge * i / (count - 1) for i in range(count)]


def test_the_page_s_rod_has_its_figures():
    f = s.figures(ROD)
    # 10 cm from the axle at the waist, slanted by 40°: c = a/tan φ = 11.92 cm.
    assert (_cm(f.waist_m), round(f.semi_axis_m * 100, 2)) == (10.0, 11.92)
    # At the pane's top and bottom edges the slot is 23.2 cm out (23.24 for the check).
    assert _cm(f.edge_m) == 23.2 and round(f.edge_m * 100, 2) == 23.24
    # Its bend at the waist 14.2 cm across, its asymptotes 40° from the axle.
    assert _cm(f.bend_m) == 14.2 and round(f.bend_m * 100, 2) == 14.20
    assert f.asymptote_deg == pytest.approx(40.0, abs=1e-12)
    # The rod passes the pane from −64.5° to 64.5°, 129° of the turn.
    assert round(f.through_deg, 1) == 64.5 and round(2 * f.through_deg) == 129
    # The slot 2.4 cm wide, the rod 2.0 cm: 2.0 mm of room on each side, everywhere.
    assert _cm(f.width_m) == 2.4 and _mm(f.hyperbola_room_m) == 2.0
    # Its section at the waist: 2.0 cm across, 3.1 cm along.
    assert (_cm(2 * ROD.thickness_m / 2), _cm(2 * f.waist_long_m)) == (2.0, 3.1)
    # The arc through the same three points: 30.2 cm round a centre 40.2 cm out;
    # 15.8 cm above and below the waist the rod would cut 16.1 mm into the pane.
    assert (_cm(f.arc_radius_m), _cm(f.arc_centre_m)) == (30.2, 40.2)
    assert (_mm(-f.arc_room_m), _cm(f.arc_tight_z_m)) == (16.1, 15.8)


def test_the_pane_and_the_slot_are_as_the_page_says():
    # A pane 50 cm tall, the slot cut 2 mm wider each side than the rod sweeps,
    # measured at 360 points round the rod's section, the tightest looked for
    # at 91 turns from the waist to the edge.
    assert (s.PANE_HALF_HEIGHT_M * 2, s.PLAY_M) == (0.5, 0.002)
    assert s.SECTION_POINTS == 360 and s.TURN_SCAN + 1 == 91


@pytest.mark.parametrize("rod", RODS)
def test_every_point_of_the_rod_lies_on_the_hyperboloid_at_every_turn(rod: s.Rod):
    a, c = rod.distance_m, s.semi_axis_m(rod)
    for k in range(37):
        turn = 2 * math.pi * k / 36 - 0.3
        for along in (-0.6, -0.2, 0.0, 0.05, 0.4):
            x, y, z = s.axis_point(rod, turn, along)
            assert (x * x + y * y) / (a * a) - z * z / (c * c) == pytest.approx(1.0, abs=1e-12)
            assert math.hypot(x, y) == pytest.approx(s.radius_m(rod, z), rel=1e-13)
            # Its slant from the axle: φ, whatever the turn.
            x2, y2, z2 = s.axis_point(rod, turn, along + 0.1)
            assert math.degrees(math.atan2(math.hypot(x2 - x, y2 - y), z2 - z)) == pytest.approx(rod.slant_deg)
    # The waist, nearest the axle: the point at naught along the rod.
    assert math.hypot(*s.axis_point(rod, 0.7, 0.0)[:2]) == pytest.approx(a, rel=1e-15)


@pytest.mark.parametrize("rod", RODS)
def test_the_rod_meets_the_pane_on_the_hyperbola_and_slides_down_it_as_the_axle_turns(rod: s.Rod):
    a, c = rod.distance_m, s.semi_axis_m(rod)
    heights = []
    for turn in _turns(rod):
        cross = s.crossing(rod, turn)
        assert cross is not None
        x, z = cross
        assert x * x / (a * a) - z * z / (c * c) == pytest.approx(1.0, abs=1e-12)
        assert x == pytest.approx(s.radius_m(rod, z), rel=1e-13)
        # The rod's own point there, in the pane's plane.
        px, py, pz = s.axis_point(rod, turn, z / math.cos(math.radians(rod.slant_deg)))
        assert (px, pz) == pytest.approx((x, z), abs=1e-15) and py == pytest.approx(0.0, abs=1e-15)
        assert s.in_pane(rod, turn)
        heights.append(z)
    assert heights == sorted(heights, reverse=True), "down the slot as the turn goes on"
    # Past the edges, beside the pane; behind the axle, no crossing at all.
    edge = s.through_rad(rod)
    assert not s.in_pane(rod, edge * 1.01) and not s.in_pane(rod, -edge * 1.01)
    assert s.crossing(rod, math.pi) is None and s.crossing(rod, -2.0) is None and not s.in_pane(rod, 2.5)
    assert s.room_m(rod, "hyperbola", 2.0) is None and s.room_m(rod, "arc", edge * 1.01) is None


def test_the_asymptotes_are_as_slanted_as_the_rod_which_lies_on_one_seen_front_on_a_quarter_turn_on():
    lean = math.tan(math.radians(ROD.slant_deg))
    # Far down the slot's line it runs as slanted as the rod.
    x, z = s.crossing(ROD, math.radians(89.99)) or (0.0, 0.0)
    assert math.degrees(math.atan2(x, -z)) == pytest.approx(40.0, rel=2e-8)
    assert round(-z, 1) == 682.8
    # Parallel to the pane, a quarter turn after the waist and before it, the rod
    # seen front-on lies on the asymptotes x = −z·tan φ and x = z·tan φ.
    for along in (-0.4, -0.1, 0.3):
        px, py, pz = s.axis_point(ROD, math.pi / 2, along)
        assert py == pytest.approx(ROD.distance_m, rel=1e-15)
        assert px == pytest.approx(-pz * lean, abs=1e-15)
        qx, qy, qz = s.axis_point(ROD, -math.pi / 2, along)
        assert qy == pytest.approx(-ROD.distance_m, rel=1e-15)
        assert qx == pytest.approx(qz * lean, abs=1e-15)


@pytest.mark.parametrize("rod", RODS)
def test_the_section_is_the_rod_cut_by_the_pane(rod: s.Rod):
    r = rod.thickness_m / 2
    phi = math.radians(rod.slant_deg)
    for turn in _turns(rod, 9):
        sec = s.section(rod, turn)
        assert sec is not None
        assert sec.short_m == r
        assert sec.long_m == pytest.approx(r / (math.sin(phi) * math.cos(turn)), rel=1e-14)
        # Every point of its outline is r from the rod's axis.
        p0 = s.axis_point(rod, turn, 0.0)
        p1 = s.axis_point(rod, turn, 1.0)
        u = [q - p for p, q in zip(p0, p1, strict=True)]
        for x, z in s.outline(sec, 36):
            w = [x - p0[0], -p0[1], z - p0[2]]
            along = sum(a * b for a, b in zip(w, u, strict=True))
            off = math.sqrt(sum(a * a for a in w) - along * along)
            assert off == pytest.approx(r, rel=1e-9)
    assert s.section(rod, math.pi) is None


@pytest.mark.parametrize("rod", RODS)
def test_the_nearest_point_of_the_hyperbola_is_the_nearest(rod: s.Rod):
    a, c = rod.distance_m, s.semi_axis_m(rod)
    width = s.half_width_m(rod)
    for z in (-0.25, -0.1, 0.0, 0.07, 0.25):
        for share in (-1.0, -0.3, 0.0, 0.6, 1.0):
            x = s.radius_m(rod, z) + share * width
            v = s.nearest(rod, x, z)
            found = math.hypot(x - a * math.cosh(v), z - c * math.sinh(v))
            # Against the curve's points close by, 20,001 of them.
            v0 = math.asinh(z / c)
            near = min(
                math.hypot(x - a * math.cosh(t), z - c * math.sinh(t))
                for t in (v0 - 0.5 + i / 20000 for i in range(20001))
            )
            assert found <= near + 1e-12
            assert s.off_middle_m(rod, "hyperbola", x, z) == pytest.approx(found, abs=1e-15)


@pytest.mark.parametrize("rod", RODS)
def test_the_slot_s_edges_run_at_its_half_width_beside_its_middle(rod: s.Rod):
    width = s.half_width_m(rod)
    for name in s.SLOTS:
        inner, outer = s.edges(rod, name, 41)
        for x, z in inner + outer:
            assert s.off_middle_m(rod, name, x, z) == pytest.approx(width, rel=1e-9)
        # The inner edge on the axle's side of the middle, the outer beyond it.
        if name == "hyperbola":
            a, c = rod.distance_m, s.semi_axis_m(rod)
            assert all(x * x / (a * a) - z * z / (c * c) < 1 for x, z in inner)
            assert all(x * x / (a * a) - z * z / (c * c) > 1 for x, z in outer)
        else:
            centre, radius = s.arc(rod)
            assert all(math.hypot(x - centre, z) > radius for x, z in inner)
            assert all(math.hypot(x - centre, z) < radius for x, z in outer)
        assert min(z for _, z in inner) < -s.PANE_HALF_HEIGHT_M and max(z for _, z in inner) > s.PANE_HALF_HEIGHT_M


@pytest.mark.parametrize("rod", RODS)
def test_the_arc_runs_through_the_waist_and_the_slot_s_ends(rod: s.Rod):
    centre, radius = s.arc(rod)
    h = s.PANE_HALF_HEIGHT_M
    for x, z in ((rod.distance_m, 0.0), (s.radius_m(rod, h), h), (s.radius_m(rod, -h), -h)):
        assert math.hypot(x - centre, z) == pytest.approx(radius, rel=1e-13)
    # It bends less at the waist than the hyperbola: its radius is larger; and
    # between the waist and the edges it runs nearer the axle, too far in.
    assert radius > s.bend_m(rod)
    for k in range(1, 50):
        z = h * k / 50
        assert centre - math.sqrt(radius * radius - z * z) < s.radius_m(rod, z)


@pytest.mark.parametrize("rod", RODS)
def test_the_rod_reaches_the_band_it_sweeps_at_every_turn_and_never_past_it(rod: s.Rod):
    """The band's edges are the rod's sections' envelope: each section reaches
    them, so the room is the play to the sampling's last micrometre, and its
    farthest point, found finely, is the rod's radius from the middle."""
    r = rod.thickness_m / 2
    for turn in _turns(rod, 21):
        room = s.room_m(rod, "hyperbola", turn)
        assert room is not None
        assert s.PLAY_M - 1e-15 <= room <= s.PLAY_M + 1e-6
        sec = s.section(rod, turn)
        assert sec is not None
        fine = max(s.off_middle_m(rod, "hyperbola", x, z) for x, z in s.outline(sec, 7200) if s.on_pane(x, z))
        assert fine == pytest.approx(r, rel=1e-7)
        assert fine <= r * (1 + 1e-12)
    assert s.tightest(rod, "hyperbola").room_m == pytest.approx(s.PLAY_M, abs=1e-6)


def test_in_the_arc_the_rod_would_cut_into_the_pane_where_the_two_curves_part():
    tight = s.tightest(ROD, "arc")
    assert tight.room_m < -0.016
    at = s.room_m(ROD, "arc", tight.turn_rad)
    assert at is not None and at < 0
    # The tightest pinned down between its neighbours, and mirrored above the waist.
    step = s.through_rad(ROD) / s.TURN_SCAN
    for near in (tight.turn_rad - step, tight.turn_rad + step):
        room = s.room_m(ROD, "arc", near)
        assert room is not None and room > tight.room_m
    for turn in (0.3, 0.6, 0.9):
        assert s.room_m(ROD, "arc", -turn) == pytest.approx(s.room_m(ROD, "arc", turn), abs=1e-15)
    # At the waist the arc and the hyperbola share their point: room there, as at the edges.
    waist = s.room_m(ROD, "arc", 0.0)
    assert waist is not None and waist > 0


def test_a_steep_thin_rod_slips_even_through_the_arc_and_a_flat_thick_one_cuts_deep():
    steep = s.figures(s.Rod(distance_m=0.15, slant_deg=15.0, thickness_m=0.005))
    flat = s.figures(s.Rod(distance_m=0.05, slant_deg=55.0, thickness_m=0.03))
    assert steep.arc_room_m > 0 and _mm(steep.arc_room_m) == 1.8 and _cm(steep.arc_radius_m) == 219.6
    assert flat.arc_room_m < -0.08


def test_the_engine_refuses_what_no_slot_is():
    for bad in (
        {"distance_m": 0.02},
        {"distance_m": 0.31},
        {"slant_deg": 4.0},
        {"slant_deg": 76.0},
        {"thickness_m": 0.001},
        {"thickness_m": 0.06},
        # Its slot would reach the pane's edge by the axle.
        {"distance_m": 0.03, "thickness_m": 0.02},
        # Too thick for the bend at the waist, 2.45 cm: the edge would fold.
        {"distance_m": 0.05, "slant_deg": 55.0, "thickness_m": 0.046},
        # Out of the pane's far edge.
        {"distance_m": 0.3, "slant_deg": 60.0, "thickness_m": 0.01},
    ):
        with pytest.raises(ValueError):
            s.Rod(**bad)
    with pytest.raises(ValueError):
        s.room_m(ROD, "straight", 0.0)
    with pytest.raises(ValueError):
        s.outline(s.section(ROD, 0.0) or s.Section(0, 0, 0, 0, 1, 0), 4)
    with pytest.raises(ValueError):
        s.edges(ROD, "arc", 1)


def test_the_five_check_cases_hold_with_the_numbers_their_words_give():
    results = {r.key: r for r in checks.results("slot")}
    assert list(results) == ["ruled", "section", "asymptote", "bend", "waist"]
    # The rod at the pane's top edge's height, 25 cm up: 23.24 cm from the axle.
    assert round(results["ruled"].expected, 2) == 23.24
    # At 45°, c = 11.92 cm below the waist and 14.14 cm out, √2 times a.
    cross = s.crossing(ROD, math.radians(45.0))
    assert cross is not None and round(-cross[1] * 100, 2) == 11.92
    assert round(results["section"].measured, 2) == 14.14
    # At 89.99°, 682.8 m down: 40° from the axle, short of it by 1.1·10⁻⁸.
    assert results["asymptote"].expected == pytest.approx(40.0, abs=1e-12)
    assert f"{results['asymptote'].deviation:.1e}" == "1.1e-08"
    # The circle through the crossings at −0.1°, 0° and 0.1°: 14.20 cm, off by 1.3·10⁻⁶.
    assert round(results["bend"].expected, 2) == 14.20
    assert f"{results['bend'].deviation:.1e}" == "1.3e-06"
    # What the rod sweeps of the waist's level: from 9 to 11 cm, 1.00 cm either side.
    assert round(results["waist"].measured, 2) == 1.00
    waist = s.section(ROD, 0.0)
    assert waist is not None and waist.along_x == 0.0
    assert (_cm(waist.x_m - waist.short_m), _cm(waist.x_m + waist.short_m)) == (9.0, 11.0)
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert all(r.derived for r in results.values())
