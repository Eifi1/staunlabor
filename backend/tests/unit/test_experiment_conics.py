"""Conic sections of light: the engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: the beam 30°
from the axis, the screen at 60° with its axle 1 m away, the screen 2.4 m
square; the start's ellipse, ε = 0.577, p = 0.50 m, from 0.50 m before the
axle to 1.00 m beyond, half-axes 0.75 and 0.61 m, foci 0.18 m before and
0.68 m beyond, Dandelin's spheres 0.32 and 1.18 m in radius, the eigenvalues
0.5 and 0.75 and ε² = 1/3; a quarter turn straight above the axle, 0.577 m
up; the circle's 0.577 m; the parabola's vertex 0.577 m before the axle, its
focus 0.144 m beyond it, p = 0.289 m; the hyperbola at 20°, ε = 1.085, the
beam on the plane 71.7 % of its turn, missing it within 50.9° of the far
side, 2a = 2.227 m. Every spot on the cone and on the screen, on the German
Wikipedia's vertex equation; the spheres touching both; the foci's sum and
difference and the directrix's ratio round the turn; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import conics_at_spot, conics_figures, laser_conics

pytestmark = pytest.mark.unit

PAGE = laser_conics.Setup()
TURNS = [k * 2 * math.pi / 72 for k in range(72)] + [0.123, 2.5, -1.0, 7.0]
#: Setups across the bounds: every kind, the slider's ends, α = β = 45°
#: (where the source's parabola vertex divides by naught).
SETUPS = [
    laser_conics.Setup(half_angle_deg=a, tilt_deg=b, distance_m=d)
    for a, b, d in (
        (30, 60, 1.0),
        (30, 90, 1.0),
        (30, 30, 1.0),
        (30, 20, 1.0),
        (45, 45, 0.5),
        (10, 80, 1.5),
        (60, 10, 0.3),
        (60, 90, 1.5),
        (10, 10, 0.3),
        (59.5, 60, 1.2),
        (25, 24.5, 0.8),
    )
]


def _three_d(setup: laser_conics.Setup, u: float, v: float) -> tuple[float, float, float]:
    """A point of the screen in space, the laser at the origin, the axis along
    ``z``: the axle at ``(0, 0, D)``, ``u`` along ``(sin β, 0, cos β)``, ``v``
    along ``y``."""
    b = math.radians(setup.tilt_deg)
    return u * math.sin(b), v, setup.distance_m + u * math.cos(b)


def test_the_page_starts_with_the_beam_30_degrees_out_the_screen_at_60_its_axle_1_m_away():
    assert (PAGE.half_angle_deg, PAGE.tilt_deg, PAGE.distance_m) == (30.0, 60.0, 1.0)
    assert 2 * laser_conics.SCREEN_HALF_M == 2.4
    assert laser_conics.kind(PAGE) == laser_conics.ELLIPSE


def test_the_curve_is_a_circle_an_ellipse_a_parabola_or_a_hyperbola_by_the_two_angles():
    kinds = [laser_conics.kind(laser_conics.Setup(tilt_deg=b)) for b in (90, 60, 30.5, 30, 29.5, 10)]
    assert kinds == ["circle", "ellipse", "ellipse", "parabola", "hyperbola", "hyperbola"]
    for setup in SETUPS:
        e = laser_conics.eccentricity(setup)
        found = laser_conics.kind(setup)
        assert (found == "circle") == (e == 0)
        assert (found == "parabola") == (e == 1)
        assert (found == "hyperbola") == (e > 1)


def test_every_spot_lies_on_the_cone_s_forward_half_and_on_the_screen():
    for setup in SETUPS:
        a = math.radians(setup.half_angle_deg)
        for phi in TURNS:
            found = laser_conics.spot(setup, phi)
            if found is None:
                continue
            x, y, z = _three_d(setup, *found)
            assert z > 0, "only forwards"
            assert math.atan2(math.hypot(x, y), z) == pytest.approx(a, abs=1e-12)
            assert math.atan2(y, x) == pytest.approx(math.remainder(phi, 2 * math.pi), abs=1e-9)


def test_the_beam_misses_the_screen_s_plane_only_where_it_points_away_from_it():
    for setup in SETUPS:
        a, b = math.radians(setup.half_angle_deg), math.radians(setup.tilt_deg)
        for phi in TURNS:
            towards = math.sin(b) * math.cos(a) - math.cos(b) * math.sin(a) * math.cos(phi)
            if abs(towards) > 1e-12:
                assert (laser_conics.spot(setup, phi) is None) == (towards < 0)


def test_every_spot_obeys_the_vertex_equation_with_the_eccentricity_and_the_semi_latus():
    """``y² = (ε² − 1)·x′² + 2p·x′``, ``x′`` from the vertex nearest the laser."""
    for setup in SETUPS:
        e, p = laser_conics.eccentricity(setup), laser_conics.semi_latus_m(setup)
        near, _ = laser_conics.vertices(setup)
        for phi in TURNS:
            found = laser_conics.spot(setup, phi)
            if found is None or abs(found[0]) > 50:
                continue
            x = found[0] - near
            assert found[1] ** 2 == pytest.approx((e * e - 1) * x * x + 2 * p * x, abs=1e-10 * (1 + x * x))


def test_the_vertices_are_where_the_nearest_and_the_farthest_beams_land():
    for setup in SETUPS:
        near, far = laser_conics.vertices(setup)
        found = laser_conics.spot(setup, math.pi)
        assert (
            found is not None and found[0] == pytest.approx(near, rel=1e-12) and found[1] == pytest.approx(0, abs=1e-15)
        )
        kind = laser_conics.kind(setup)
        if kind in ("circle", "ellipse"):
            back = laser_conics.spot(setup, 0.0)
            assert back is not None and far is not None and back[0] == pytest.approx(far, rel=1e-12)
        else:
            assert laser_conics.spot(setup, 0.0) is None
            assert (far is None) == (kind == "parabola")
        # The German Wikipedia's ``x₁,₂ = s_z·(cos β·sin β ± cos α·sin α)/(cos²α − cos²β)``,
        # from the foot of the perpendicular, ``D·cos β`` before the axle.
        a, b = math.radians(setup.half_angle_deg), math.radians(setup.tilt_deg)
        s_z, shift = setup.distance_m * math.sin(b), setup.distance_m * math.cos(b)
        if far is not None:
            xs = {s_z * (math.cos(b) * math.sin(b) + k * math.cos(a) * math.sin(a)) for k in (1, -1)}
            xs = {x / (math.cos(a) ** 2 - math.cos(b) ** 2) for x in xs}
            assert sorted(xs) == pytest.approx(sorted([near + shift, far + shift]), rel=1e-9, abs=1e-12)


def test_the_start_is_an_ellipse_half_a_metre_before_the_axle_to_a_metre_beyond():
    f = conics_figures(PAGE)
    assert f.kind == "ellipse"
    assert f"{f.eccentricity:.3f}" == "0.577" and f.eccentricity == pytest.approx(1 / math.sqrt(3), rel=1e-15)
    assert f"{f.semi_latus_m:.2f}" == "0.50"
    assert (f"{f.near_vertex_m:.2f}", f"{f.far_vertex_m:.2f}") == ("-0.50", "1.00")
    assert f.semi_major_m == pytest.approx(0.75, rel=1e-15) and f"{f.semi_minor_m:.2f}" == "0.61"
    assert 2 * f.semi_major_m == pytest.approx(1.5, rel=1e-15)
    assert [f"{u:.2f}" for u in f.foci_m] == ["-0.18", "0.68"]
    radii = [s.radius_m for s in laser_conics.spheres(PAGE)]
    assert [f"{r:.2f}" for r in radii] == ["0.32", "1.18"]
    assert f.form == pytest.approx((0.5, 0.75), rel=1e-15)
    assert 1 - f.form[0] / f.form[1] == pytest.approx(1 / 3, rel=1e-14)
    assert f.plane_share == 1.0
    # The half-axes and the foci agree: c = a·ε, b² = a² − c², p = b²/a.
    c = (f.foci_m[1] - f.foci_m[0]) / 2
    assert c == pytest.approx(f.semi_major_m * f.eccentricity, rel=1e-14)
    assert f.semi_minor_m**2 == pytest.approx(f.semi_major_m**2 - c * c, rel=1e-14)
    assert f.semi_latus_m == pytest.approx(f.semi_minor_m**2 / f.semi_major_m, rel=1e-14)


def test_a_quarter_turn_lands_straight_above_the_axle_d_tan_alpha_up():
    for setup in SETUPS:
        found = laser_conics.spot(setup, math.pi / 2)
        assert found is not None
        assert found[0] == pytest.approx(0, abs=1e-15)
        assert found[1] == pytest.approx(setup.distance_m * math.tan(math.radians(setup.half_angle_deg)), rel=1e-14)
    found = laser_conics.spot(PAGE, math.pi / 2)
    assert found is not None and f"{found[1]:.3f}" == "0.577"


def test_straight_across_it_is_a_circle_its_foci_both_at_the_centre():
    circle = laser_conics.Setup(tilt_deg=90)
    f = conics_figures(circle)
    assert (f.kind, f.eccentricity) == ("circle", 0.0)
    assert f"{f.semi_latus_m:.3f}" == "0.577" and f.semi_major_m == pytest.approx(f.semi_minor_m, rel=1e-15)
    assert f.foci_m == (0.0, 0.0)
    for phi in TURNS:
        found = laser_conics.spot(circle, phi)
        assert found is not None and math.hypot(*found) == pytest.approx(f.semi_latus_m, rel=1e-14)
    assert all(s.directrix_m is None for s in laser_conics.spheres(circle))
    at = conics_at_spot(circle, 1.0)
    assert at is not None and at.ratio is None and at.to_directrix_m is None


def test_parallel_to_the_beam_it_is_a_parabola_one_sphere_its_focus_p_over_two_beyond_its_vertex():
    parabola = laser_conics.Setup(tilt_deg=30)
    f = conics_figures(parabola)
    assert (f.kind, f.eccentricity, f.far_vertex_m, f.semi_major_m, f.center_m) == ("parabola", 1.0, None, None, None)
    assert f"{f.near_vertex_m:.3f}" == "-0.577"
    assert f"{f.foci_m[0] - f.near_vertex_m:.3f}" == "0.144"
    assert f.foci_m[0] - f.near_vertex_m == pytest.approx(f.semi_latus_m / 2, rel=1e-14)
    assert f"{f.semi_latus_m:.3f}" == "0.289"
    assert len(laser_conics.spheres(parabola)) == 1
    assert laser_conics.spot(parabola, 0.0) is None, "the one beam parallel to the screen"
    assert f.form[0] == 0.0


def test_flatter_than_the_beam_it_is_a_hyperbola_s_branch_and_the_beam_misses_a_share_of_its_turn():
    hyperbola = laser_conics.Setup(tilt_deg=20)
    f = conics_figures(hyperbola)
    assert f.kind == "hyperbola" and f"{f.eccentricity:.3f}" == "1.085"
    assert f"{100 * f.plane_share:.1f}" == "71.7"
    edge = math.degrees(math.acos(math.tan(math.radians(20)) / math.tan(math.radians(30))))
    assert f"{edge:.1f}" == "50.9"
    assert laser_conics.spot(hyperbola, math.radians(edge - 0.01)) is None
    assert laser_conics.spot(hyperbola, math.radians(edge + 0.01)) is not None
    # The share by counting a fine turn.
    n = 200_000
    hits = sum(laser_conics.spot(hyperbola, 2 * math.pi * (k + 0.5) / n) is not None for k in range(n))
    assert hits / n == pytest.approx(f.plane_share, abs=2e-5)
    assert f"{2 * f.semi_major_m:.3f}" == "2.227" and f"{f.far_vertex_m:.2f}" == "-2.88"
    second = laser_conics.spheres(hyperbola)[1]
    assert second.center_m < 0, "the second sphere behind the laser, on the cone's other half"
    assert f.form[0] < 0 < f.form[1]


def test_dandelin_s_spheres_touch_the_cone_round_a_ring_and_the_screen_at_a_focus():
    for setup in SETUPS:
        a, b, d = math.radians(setup.half_angle_deg), math.radians(setup.tilt_deg), setup.distance_m
        normal = (math.cos(b), 0.0, -math.sin(b))
        for s in laser_conics.spheres(setup):
            z = s.center_m
            # To the screen's plane through (0, 0, D): the radius.
            assert abs(normal[2] * (z - d)) == pytest.approx(s.radius_m, rel=1e-12)
            # To a generator: |z|·sin α, the radius.
            assert abs(z) * math.sin(a) == pytest.approx(s.radius_m, rel=1e-12)
            # The focus is the foot of the perpendicular from the centre.
            foot = (-normal[0] * normal[2] * (z - d), 0.0, z - normal[2] * normal[2] * (z - d))
            assert _three_d(setup, s.focus_m, 0.0) == pytest.approx(foot, abs=1e-12)
            # The ring: where a generator touches, ``|z|·cos α`` from the apex.
            assert s.ring_m == pytest.approx(z * math.cos(a) ** 2, rel=1e-12)
            assert s.ring_radius_m == pytest.approx(abs(z) * math.cos(a) * math.sin(a), rel=1e-12)
            if s.directrix_m is not None:
                assert _three_d(setup, s.directrix_m, 0.3)[2] == pytest.approx(s.ring_m, rel=1e-12)


def test_the_foci_s_sum_or_difference_is_2a_and_the_directrix_ratio_epsilon_all_round_the_turn():
    for setup in SETUPS:
        f = conics_figures(setup)
        found = laser_conics.spheres(setup)
        for phi in TURNS:
            at = conics_at_spot(setup, phi)
            if at is None or abs(at.u_m) > 50:
                continue
            if f.semi_major_m is not None:
                assert at.focal_m == pytest.approx(2 * f.semi_major_m, rel=1e-9)
                # Dandelin: the generator between the two rings.
                rings = abs(found[1].center_m - found[0].center_m) * math.cos(math.radians(setup.half_angle_deg))
                assert at.focal_m == pytest.approx(rings, rel=1e-9)
            if at.ratio is not None:
                assert at.ratio == pytest.approx(f.eccentricity, rel=1e-9)
    found = conics_at_spot(PAGE, math.radians(120))
    assert found is not None and found.focal_m == pytest.approx(1.5, rel=1e-14)
    assert (found.u_m, found.v_m) == pytest.approx((-2 / 7, 3 / 7), rel=1e-14)
    hyperbola = conics_at_spot(laser_conics.Setup(tilt_deg=20), math.radians(120))
    assert hyperbola is not None and f"{hyperbola.focal_m:.3f}" == "2.227"


def test_the_screen_holds_the_start_s_ellipse_whole_and_loses_the_parabola_s_arms():
    assert all(conics_at_spot(PAGE, phi).on_screen for phi in TURNS)  # type: ignore[union-attr]
    parabola = laser_conics.Setup(tilt_deg=30)
    seen = [conics_at_spot(parabola, phi) for phi in TURNS]
    assert {s.on_screen for s in seen if s is not None} == {True, False}
    wide = laser_conics.Setup(half_angle_deg=60, tilt_deg=90, distance_m=1.5)
    assert not any(conics_at_spot(wide, phi).on_screen for phi in TURNS)  # type: ignore[union-attr]


def test_the_engine_refuses_what_the_exhibit_cannot_be_set_to():
    with pytest.raises(ValueError, match="10° to 60°"):
        laser_conics.Setup(half_angle_deg=5)
    with pytest.raises(ValueError, match="10° to 90°"):
        laser_conics.Setup(tilt_deg=95)
    with pytest.raises(ValueError, match=r"0\.3 to 1\.5 m"):
        laser_conics.Setup(distance_m=2)
    with pytest.raises(ValueError, match="10° to 60°"):
        laser_conics.Setup(half_angle_deg=math.nan)
    with pytest.raises(ValueError, match="finite angle"):
        laser_conics.spot(PAGE, math.inf)


def test_the_six_checks_hold():
    found = results("conics")
    keys = ["circle", "eccentricity", "focal_sum", "parabola_vertex", "parabola_focus", "hyperbola"]
    assert [r.key for r in found] == keys
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("conics")}
    assert f"{found['circle'].expected:.5f}" == "0.57735"
    assert f"{found['eccentricity'].expected:.5f}" == "0.57735"
    assert found["focal_sum"].expected == pytest.approx(1.5, rel=1e-15)
    assert f"{found['parabola_vertex'].expected:.5f}" == "-0.57735"
    assert f"{found['parabola_focus'].expected:.5f}" == "0.14434"
    assert f"{found['hyperbola'].expected:.5f}" == "2.22668"
    # The steps the words work by hand: the sines and cosines, the parabola's
    # vertex from the foot of the perpendicular and its p.
    deg = math.radians
    assert [f"{math.sin(deg(b)):.5f}" for b in (60, 20)] == ["0.86603", "0.34202"]
    assert (f"{math.cos(deg(30)):.5f}", f"{math.cos(deg(20)) ** 2:.5f}") == ("0.86603", "0.88302")
    assert f"{0.5 / math.tan(deg(60)):.5f}" == "0.28868" and f"{0.5 * math.tan(deg(30)):.5f}" == "0.28868"
    tilts = {key: r.setting["tilt_deg"] for key, r in found.items()}
    assert tilts == {
        "circle": 90.0,
        "eccentricity": 60.0,
        "focal_sum": 60.0,
        "parabola_vertex": 30.0,
        "parabola_focus": 30.0,
        "hyperbola": 20.0,
    }
    for r in found.values():
        assert (r.setting["half_angle_deg"], r.setting["distance_m"]) == (30.0, 1.0)
    assert [found[k].setting.get("turn_deg") for k in ("circle", "eccentricity", "focal_sum", "hyperbola")] == [
        120.0,
        90.0,
        120.0,
        120.0,
    ]
