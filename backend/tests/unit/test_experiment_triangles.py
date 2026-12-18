"""One shadow for every triangle: the engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: the wall's
triangles 40 cm a side, the lamp 2 m away; the light to two corners 11.4° apart
(42.6° from 0.5 m, 22.5° from 1 m, 5.7° from 4 m); the start, the long, thin
triangle (15, 60, 60 cm) held flat 1 m from the lamp, cutting from the light an
equilateral triangle of 20 cm, its shadow twice its size and 56.3 cm off; its
two poses, tilted 70.9° with the tip 1.32 m from the lamp and the base 0.755 m,
or 84.1° the other way with the tip 15.9 cm from it; the right-angled
triangle's two poses, turned 54.7° and 61.4°; the blunt one's two, turned 71.8°
either way; the equilateral one's four, flat on the wall or tilted 13.2° with
one corner 1.934 m from the lamp; the midpoint's shadow at 82.6 % and 36.4 % of
the shadow's side, the cross-ratio 3 kept; the map's 583 of 595 shapes from
2 m (403 from 0.5 m, 547 from 1 m, 592 from 4 m), every one with at most one
angle below the light's spread; the blunt triangle's 30° angles first possible
from 0.74 m; from 0.5 m only the equilateral one has a pose. The law of cosines
at every pose, the plane's frame, the cut, the fit, the shadow's formula; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import central_projection as c
from staunlabor.domain.experiments import triangles_figures, triangles_poses

pytestmark = pytest.mark.unit

PAGE = c.Setup()


def _at_pose(name: str, k: int, lamp_m: float = c.LAMP_M) -> c.TrianglesFigures:
    p = triangles_poses(lamp_m, name)[k]
    return triangles_figures(
        c.Setup(lamp_m=lamp_m, triangle=name, tilt_deg=p.tilt_deg, turn_deg=p.turn_deg, distance_m=p.distance_m)
    )


def _f(x: float, digits: int) -> str:
    return f"{x:.{digits}f}"


def test_the_page_starts_with_the_thin_triangle_held_flat_halfway_to_a_wall_2_m_off():
    assert (PAGE.lamp_m, PAGE.triangle, PAGE.tilt_deg, PAGE.turn_deg, PAGE.distance_m) == (2.0, "thin", 0, 0, 1.0)
    assert c.SIDE_M == 0.40
    assert {
        "equilateral": (0.40, 0.40, 0.40),
        "right": (0.50, 0.40, 0.30),
        "thin": (0.15, 0.60, 0.60),
        "obtuse": pytest.approx((0.3464, 0.20, 0.20), abs=1e-4),
    } == c.TRIANGLES


def test_the_wall_s_triangle_is_equilateral_round_the_lamp_s_foot_and_its_light_spreads_by_theta():
    goal = c.targets(2.0)
    assert c.sides_of(goal) == pytest.approx((0.4, 0.4, 0.4), rel=1e-15)
    assert sum(p[0] for p in goal) == pytest.approx(0, abs=1e-16)
    assert sum(p[1] for p in goal) == pytest.approx(0, abs=1e-16)
    assert all(p[2] == 2.0 for p in goal)
    for u in c.rays(2.0):
        assert math.hypot(*u) == pytest.approx(1, rel=1e-15)
    # cos θ = (H² − R²/2)/(H² + R²): the law of cosines across √3·R.
    for lamp in (0.5, 1.0, 2.0, 4.0):
        r2 = (0.4 / math.sqrt(3)) ** 2
        assert math.cos(math.radians(c.spread_deg(lamp))) == pytest.approx(
            (lamp**2 - r2 / 2) / (lamp**2 + r2), rel=1e-14
        )
    spreads = [_f(c.spread_deg(lamp), 2) for lamp in (0.5, 1.0, 2.0, 4.0)]
    assert spreads == ["42.59", "22.47", "11.40", "5.72"]


def test_a_point_throws_its_shadow_at_h_over_z_times_its_place_and_none_from_behind_the_lamp():
    assert c.shadow((0.1, -0.2, 1.0), 2.0) == pytest.approx((0.2, -0.4), rel=1e-15)
    assert c.shadow((0.3, 0.1, 2.0), 2.0) == pytest.approx((0.3, 0.1), rel=1e-15)
    assert c.shadow((0.3, 0.1, 0.0), 2.0) is None and c.shadow((0.3, 0.1, -1.0), 2.0) is None
    # The German Wikipedia's x̄/(1 − z̄/d), z̄ measured from the wall towards the lamp.
    x, z = 0.13, 0.7
    assert c.shadow((x, 0.0, z), 2.0)[0] == pytest.approx(x / (1 - (2.0 - z) / 2.0), rel=1e-14)  # type: ignore[index]


def test_the_held_triangles_have_their_sides_their_centroid_at_the_middle_and_a_up():
    for name, sides in c.TRIANGLES.items():
        a, b, cc = c.held(name)
        corners = tuple((p[0], p[1], 0.0) for p in (a, b, cc))
        assert c.sides_of(corners) == pytest.approx(sides, rel=1e-14)  # type: ignore[arg-type]
        assert (a[0] + b[0] + cc[0], a[1] + b[1] + cc[1]) == pytest.approx((0, 0), abs=1e-16)
        assert b[1] == cc[1] < a[1] and b[0] < cc[0]
    # The right angle at A, the blunt angle of 120° at A.
    a, b, cc = c.TRIANGLES["right"]
    assert a * a == pytest.approx(b * b + cc * cc, rel=1e-15)
    a, b, cc = c.TRIANGLES["obtuse"]
    assert math.degrees(math.acos((b * b + cc * cc - a * a) / (2 * b * cc))) == pytest.approx(120, rel=1e-13)


def test_the_plane_s_frame_is_right_handed_and_flat_it_faces_the_wall():
    for tilt, turn in ((0, 0), (30, -50), (-84, 12), (89, 89)):
        p = c.plane(c.Setup(tilt_deg=tilt, turn_deg=turn))
        dot = lambda x, y: sum(i * j for i, j in zip(x, y, strict=True))  # noqa: E731
        assert dot(p.right, p.up) == pytest.approx(0, abs=1e-16)
        assert dot(p.right, p.normal) == pytest.approx(0, abs=1e-16)
        assert dot(p.up, p.normal) == pytest.approx(0, abs=1e-16)
        cross = c._cross(p.right, p.up)
        assert cross == pytest.approx(p.normal, abs=1e-15)
        assert p.normal[2] > 0
    flat = c.plane(PAGE)
    assert flat.normal == (0.0, -0.0, 1.0) and flat.origin == (0.0, 0.0, 1.0)
    # Tilted forward, the plane's top leans towards the wall; turned, its right edge comes towards the lamp.
    assert c.plane(c.Setup(tilt_deg=30)).up[2] > 0 and c.plane(c.Setup(turn_deg=30)).right[2] < 0


def test_held_flat_halfway_the_plane_cuts_an_equilateral_triangle_of_20_cm_by_the_intercept_theorem():
    along = c.cut(PAGE)
    ell = math.hypot(2.0, 0.4 / math.sqrt(3))
    assert along == pytest.approx((ell / 2, ell / 2, ell / 2), rel=1e-15)
    f = triangles_figures(PAGE)
    assert f.cut_m == pytest.approx((0.2, 0.2, 0.2), rel=1e-14)
    assert f.held_m == (0.15, 0.6, 0.6)
    # Flat, its shadow is the triangle twice over: 30 cm across, 56.3 cm off at worst.
    w = f.shadows_m
    assert w[2][0] - w[1][0] == pytest.approx(0.3, rel=1e-14)  # type: ignore[index]
    assert _f(f.miss_m, 3) == "0.563" and not f.covers  # type: ignore[arg-type]
    assert f.side == c.SideFigures(mid_share=pytest.approx(0.5, rel=1e-14), cross_held=3.0, cross_wall=3.0)


def test_a_plane_tipped_past_the_light_to_a_corner_cuts_nothing_and_the_triangle_stands_as_held():
    tipped = c.Setup(tilt_deg=88)
    assert c.cut(tipped)[0] is None and c.cut(tipped)[1] is not None
    f = triangles_figures(tipped)
    assert f.meets == (False, True, True) and f.cut_m is None and f.order == (0, 1, 2)
    p = c.plane(tipped)
    own = c.held("thin")
    for corner, x in zip(f.corners_m, own, strict=True):
        expected = tuple(p.origin[k] + x[0] * p.right[k] + x[1] * p.up[k] for k in range(3))
        assert corner == pytest.approx(expected, abs=1e-15)


def test_a_triangle_reaching_behind_the_lamp_throws_no_whole_shadow_and_one_through_the_wall_is_flagged():
    behind = triangles_figures(c.Setup(tilt_deg=-80, distance_m=0.05))
    assert behind.behind_lamp and behind.miss_m is None and not behind.covers
    past = triangles_figures(c.Setup(tilt_deg=60, distance_m=1.95))
    assert past.past_wall and not past.covers


def test_the_fit_lays_a_moved_turned_turned_over_copy_back_exactly_with_its_order():
    own = c.held("right")
    k, s = math.cos(1.1), math.sin(1.1)
    moved = [(0.3 + k * (-x) - s * y, -0.2 + s * (-x) + k * y) for x, y in own]
    target = (moved[2], moved[0], moved[1])
    found = c.fit(own, target)
    assert found.order == (1, 2, 0) and found.flipped
    assert found.residual_m2 == pytest.approx(0, abs=1e-15)
    # Ties go to the first: an equilateral cut fits six ways, the first is kept.
    eq = c.held("equilateral")
    tie = c.fit(eq, (eq[1], eq[2], eq[0]))
    assert tie.order == (0, 1, 2) and not tie.flipped


def test_three_corners_on_three_lights_is_the_law_of_cosines_three_times():
    cos_a, cos_b, cos_g = c._cosines(2.0)
    for name, (a, b, cc) in c.TRIANGLES.items():
        for s1, s2, s3 in c.solve(2.0, (a, b, cc)):
            assert s2 * s2 + s3 * s3 - 2 * s2 * s3 * cos_a == pytest.approx(a * a, rel=1e-12), name
            assert s1 * s1 + s3 * s3 - 2 * s1 * s3 * cos_b == pytest.approx(b * b, rel=1e-12), name
            assert s1 * s1 + s2 * s2 - 2 * s1 * s2 * cos_g == pytest.approx(cc * cc, rel=1e-12), name
    counts = {name: len(c.solve(2.0, sides)) for name, sides in c.TRIANGLES.items()}
    assert counts == {"equilateral": 4, "right": 2, "thin": 2, "obtuse": 2}


def test_the_thin_triangle_covers_tilted_70_9_degrees_or_84_1_the_other_way():
    found = triangles_poses(2.0, "thin")
    assert [(_f(p.tilt_deg, 2), _f(abs(p.turn_deg), 2), _f(p.distance_m, 3)) for p in found] == [
        ("70.89", "0.00", "0.875"),
        ("-84.07", "0.00", "0.333"),
    ]
    assert [tuple(_f(s, 3) for s in p.along_m) for p in found] == [
        ("1.321", "0.755", "0.755"),
        ("0.159", "0.755", "0.755"),
    ]
    assert _f(found[1].along_m[0], 4) == "0.1589"


def test_the_other_triangles_poses_two_for_the_right_and_the_blunt_four_for_the_equilateral():
    right = triangles_poses(2.0, "right")
    assert [(_f(p.tilt_deg, 2), _f(p.turn_deg, 2)) for p in right] == [("-3.90", "-54.65"), ("17.21", "61.35")]
    assert [_f(abs(p.turn_deg), 1) for p in right] == ["54.7", "61.4"]
    blunt = triangles_poses(2.0, "obtuse")
    assert [(_f(p.tilt_deg, 2), _f(p.turn_deg, 2)) for p in blunt] == [("11.01", "-71.77"), ("11.01", "71.77")]
    eq = triangles_poses(2.0, "equilateral")
    assert (eq[0].tilt_deg, eq[0].turn_deg, eq[0].distance_m) == pytest.approx((0, 0, 2.0), abs=1e-12)
    assert [_f(c.steepness_deg(p), 2) for p in eq] == ["0.00", "13.17", "13.17", "13.17"]
    assert _f(eq[2].tilt_deg, 2) == "-13.17" and _f(min(eq[2].along_m), 3) == "1.934"
    # Sorted the flattest first.
    for name in c.TRIANGLES:
        steep = [round(c.steepness_deg(p) * 1e6) for p in triangles_poses(2.0, name)]
        assert steep == sorted(steep)


def test_at_every_pose_the_shadow_covers_the_wall_s_triangle_corner_for_corner():
    for lamp in (1.0, 2.0, 4.0):
        for name in c.TRIANGLES:
            for k in range(len(triangles_poses(lamp, name))):
                f = _at_pose(name, k, lamp)
                assert f.miss_m < 1e-12 and f.covers, (lamp, name, k)  # type: ignore[operator]
                assert f.cut_m == pytest.approx(c.TRIANGLES[name], rel=1e-10)
                assert not f.past_wall and not f.behind_lamp


def test_the_light_keeps_the_cross_ratio_but_not_the_midpoint():
    for k, share in ((0, "0.364"), (1, "0.826")):
        side = _at_pose("thin", k).side
        assert side is not None
        assert _f(side.mid_share, 3) == share
        assert side.cross_held == pytest.approx(3, rel=1e-14)
        assert side.cross_wall == pytest.approx(3, rel=1e-12)
    # The midpoint's share is the far corner's depth over both: z_B/(z_A + z_B).
    p = triangles_poses(2.0, "thin")[1]
    assert _at_pose("thin", 1).side.mid_share == pytest.approx(  # type: ignore[union-attr]
        p.along_m[1] / (p.along_m[0] + p.along_m[1]), rel=1e-12
    )
    assert c.cross_ratio(0, 1, 0.5, 0.25) == 3.0


def test_the_map_finds_every_shape_with_at_most_one_angle_below_the_light_s_spread():
    totals = {}
    for lamp in (0.5, 1.0, 2.0, 4.0):
        theta = c.spread_deg(lamp)
        found = c.shapes(lamp)
        assert len(found) == 595
        for s in found:
            below = sum(1 for a in s.angles if a < theta)
            assert (s.count > 0) == (below <= 1), (lamp, s)
        totals[lamp] = sum(1 for s in found if s.count > 0)
    assert totals == {0.5: 403, 1.0: 547, 2.0: 583, 4.0: 592}
    at_two = {s.angles: s.count for s in c.shapes(2.0)}
    assert [a for a, n in at_two.items() if n == 4] == [(60, 60, 60)]
    assert sorted({tuple(sorted(a, reverse=True)) for a, n in at_two.items() if n == 0}) == [
        (160, 10, 10),
        (165, 10, 5),
        (170, 5, 5),
    ]
    assert sum(1 for n in at_two.values() if n == 2) == 405


def test_the_blunt_triangle_s_30_degree_angles_need_the_lamp_0_74_m_away_or_more():
    r = 0.4 / math.sqrt(3)
    k = math.cos(math.radians(30))
    at = r * math.sqrt((0.5 + k) / (1 - k))
    assert _f(at, 4) == "0.7374" and c.spread_deg(at) == pytest.approx(30, rel=1e-12)
    assert len(c.solve(0.73, c.TRIANGLES["obtuse"])) == 0
    assert len(c.solve(0.75, c.TRIANGLES["obtuse"])) == 2


def test_from_half_a_metre_only_the_equilateral_triangle_finds_a_pose():
    assert {name: len(triangles_poses(0.5, name)) for name in c.TRIANGLES} == {
        "equilateral": 4,
        "right": 0,
        "thin": 0,
        "obtuse": 0,
    }
    # The right-angled and the thin one have a solution each, through the wall; the obtuse one none.
    found = {name: c.solve(0.5, sides) for name, sides in c.TRIANGLES.items()}
    assert {name: len(s) for name, s in found.items()} == {"equilateral": 4, "right": 1, "thin": 1, "obtuse": 0}
    wall = math.hypot(0.5, 0.4 / math.sqrt(3))
    assert all(max(found[name][0]) > wall for name in ("right", "thin"))


def test_the_engine_refuses_what_the_exhibit_cannot_be_set_to():
    with pytest.raises(ValueError, match=r"0\.5 to 4 m"):
        c.Setup(lamp_m=0.4)
    with pytest.raises(ValueError, match="page's four"):
        c.Setup(triangle="square")
    with pytest.raises(ValueError, match="tilted by at most 89°"):
        c.Setup(tilt_deg=90)
    with pytest.raises(ValueError, match="turned by at most 89°"):
        c.Setup(turn_deg=math.nan)
    with pytest.raises(ValueError, match="between 2 cm"):
        c.Setup(lamp_m=1.0, distance_m=1.5)
    with pytest.raises(ValueError, match="make a triangle"):
        c.solve(2.0, (0.1, 0.2, 0.4))
    with pytest.raises(ValueError, match=r"0\.5 to 4 m"):
        c.solve(5.0, (0.3, 0.4, 0.5))
    with pytest.raises(ValueError, match="page's four"):
        c.held("square")
    with pytest.raises(ValueError, match=r"0\.5 to 4 m"):
        c.spread_deg(0.1)


def test_the_six_checks_hold():
    found = results("triangles")
    assert [r.key for r in found] == ["parallel", "grunert", "two_poses", "four_poses", "cross_ratio", "midpoint"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["four_poses", "midpoint"]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("triangles")}
    assert f"{found['parallel'].expected:.2f}" == "0.20"
    assert f"{found['grunert'].expected:.5f}" == "0.15894"
    assert found["two_poses"].expected == 2.0
    assert f"{found['four_poses'].expected:.5f}" == "1.93382"
    assert found["cross_ratio"].expected == 3.0
    assert f"{found['midpoint'].expected:.5f}" == "0.82609"
    # The steps the words work by hand: cos θ, 2cos θ − 1, ℓ, the quartic's root and the depths.
    ell = math.hypot(2.0, 0.4 / math.sqrt(3))
    cos_t = math.cos(math.radians(c.spread_deg(2.0)))
    assert (f"{cos_t:.5f}", f"{2 * cos_t - 1:.5f}", f"{ell:.5f}") == ("0.98026", "0.96053", "2.01329")
    tip = triangles_poses(2.0, "thin")[1].along_m
    assert (f"{tip[2] / tip[0]:.2f}", f"{tip[1]:.5f}") == ("4.75", "0.75498")
    settings = {key: r.setting for key, r in found.items()}
    assert settings["parallel"] == {
        "triangle": "thin",
        "lamp_m": 2.0,
        "tilt_deg": 0.0,
        "turn_deg": 0.0,
        "distance_m": 1.0,
    }
    assert settings["grunert"] == settings["cross_ratio"] == settings["midpoint"]
    assert settings["grunert"] == {"triangle": "thin", "lamp_m": 2.0, "pose": 1.0}
    assert settings["two_poses"] == {"triangle": "right", "lamp_m": 2.0, "pose": 0.0}
    assert settings["four_poses"] == {"triangle": "equilateral", "lamp_m": 2.0, "pose": 2.0}
