"""The distorted room: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import ames_room as e

pytestmark = pytest.mark.unit

EXHIBIT = e.AmesRoom()
ROOMS = (
    EXHIBIT,
    e.AmesRoom(ratio=1.0),
    e.AmesRoom(ratio=3.0),
    e.AmesRoom(ratio=4.0),
    e.AmesRoom(width_m=6.0, depth_m=2.0, height_m=2.5, eye_m=0.8, ratio=1.4),
    e.AmesRoom(width_m=2.0, depth_m=8.0, height_m=5.0, eye_m=4.5, ratio=2.7),
)


def _grid(room: e.AmesRoom) -> list[e.Vec]:
    """Points all through the rectangular room: its floor, ceiling, walls and
    the air between, the front wall's included."""
    half, floor = room.width_m / 2, -room.eye_m
    return [
        (-half + i * room.width_m / 8, floor + j * room.height_m / 6, k * room.depth_m / 5)
        for i in range(9)
        for j in range(7)
        for k in range(6)
    ]


def _angle(p: e.Vec, q: e.Vec) -> float:
    cross = (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])
    return math.atan2(math.sqrt(sum(c * c for c in cross)), sum(a * b for a, b in zip(p, q, strict=True)))


@pytest.mark.parametrize("room", ROOMS)
def test_every_point_of_the_real_room_lies_on_the_rectangular_room_s_line_of_sight(room: e.AmesRoom):
    for p in _grid(room):
        q = e.real_point(room, p)
        assert _angle(p, q) < 1e-13
        # On the same side of the eye, and slid by λ.
        assert sum(a * b for a, b in zip(p, q, strict=True)) >= 0
        if p[2] > 0:
            assert e.picture(q) == pytest.approx(e.picture(p), abs=1e-13)


@pytest.mark.parametrize("room", ROOMS)
def test_walls_stay_flat_the_back_wall_slants_and_floor_and_ceiling_tilt_sideways_only(room: e.AmesRoom):
    a = e.slant_per_m(room)
    half, floor, ceiling = room.width_m / 2, -room.eye_m, room.height_m - room.eye_m
    for p in _grid(room):
        x, y, z = e.real_point(room, p)
        if p[1] == floor:
            assert y == pytest.approx(floor * (1 - a * x), abs=1e-12)
        if p[1] == pytest.approx(ceiling):
            assert y == pytest.approx(ceiling * (1 - a * x), abs=1e-12)
        if p[2] == pytest.approx(room.depth_m):
            assert z == pytest.approx(room.depth_m * (1 - a * x), abs=1e-12)
        if abs(p[0]) == half:
            # The side walls stay square on the front wall, each at its own place.
            assert x == pytest.approx(e.scale(room, p[0]) * p[0], abs=1e-12)
            assert x == pytest.approx(half * p[0] / abs(p[0]) / (1 + a * p[0]), abs=1e-12)


@pytest.mark.parametrize("room", ROOMS)
def test_the_far_corner_is_rho_times_as_far_as_the_near_one_and_the_back_walls_cross_on_the_middle_line(
    room: e.AmesRoom,
):
    _, far, near, _ = e.corners(room)
    assert far.distance_m / near.distance_m == pytest.approx(room.ratio, rel=1e-14)
    assert e.scale(room, 0.0) == 1.0
    # The far corner at (ρ + 1)/2 of its distance in the rectangular room, the near at (ρ + 1)/(2ρ).
    assert e.scale(room, -room.width_m / 2) == pytest.approx((room.ratio + 1) / 2, rel=1e-14)
    assert e.scale(room, room.width_m / 2) == pytest.approx((room.ratio + 1) / (2 * room.ratio), rel=1e-14)
    # Each corner on its line of sight, from above.
    for c in e.corners(room):
        assert c.real_x_m * c.z_m == pytest.approx(c.real_z_m * c.x_m, abs=1e-12)


@pytest.mark.parametrize("room", ROOMS)
def test_a_person_s_picture_is_their_height_over_their_depth_and_the_eye_reads_it_at_the_back_wall(
    room: e.AmesRoom,
):
    half = room.width_m / 2
    for along in (-half, -half / 3, 0.0, half / 2, half):
        for height in (0.03, 1.2, 1.8):
            p = e.Person(along_m=along, height_m=height)
            s = e.seen(room, p)
            # Similar triangles: f·h/z, feet and head at one depth.
            assert s.picture_m == pytest.approx(e.PANE_M * height / s.z_m, rel=1e-13)
            # The eye puts them at the rectangular room's back wall: h·D/z' = h/λ.
            assert s.apparent_m == pytest.approx(height * room.depth_m / s.z_m, rel=1e-13)
            assert s.apparent_m == pytest.approx(height / s.scale, rel=1e-13)
            # Their feet stand where the rectangular room's back wall meets its floor.
            assert s.feet_m == pytest.approx(-room.eye_m / room.depth_m, rel=1e-13)
            assert s.u_m == pytest.approx(e.PANE_M * along / room.depth_m, abs=1e-13)
            assert s.distance_m == pytest.approx(math.hypot(s.x_m, s.z_m), rel=1e-15)
            assert s.headroom_m >= 0


@pytest.mark.parametrize("room", ROOMS)
def test_two_people_in_the_corners_seem_their_true_ratio_times_rho(room: e.AmesRoom):
    half = room.width_m / 2
    far = e.seen(room, e.Person(along_m=-half, height_m=1.5))
    near = e.seen(room, e.Person(along_m=half, height_m=1.5))
    assert near.apparent_m / far.apparent_m == pytest.approx(room.ratio, rel=1e-13)
    assert near.picture_m / far.picture_m == pytest.approx(room.ratio, rel=1e-13)


def test_walking_from_the_far_corner_to_the_near_one_a_person_seems_to_grow_all_the_way():
    half = EXHIBIT.width_m / 2
    seems = [
        e.seen(EXHIBIT, e.Person(along_m=-half + i * EXHIBIT.width_m / 40, height_m=1.8)).apparent_m for i in range(41)
    ]
    assert all(b > a for a, b in itertools.pairwise(seems))
    # Linear in where the eye sees them: h·(1 + a·x).
    for i, s in enumerate(seems):
        x = -half + i * EXHIBIT.width_m / 40
        assert s == pytest.approx(1.8 * (1 + e.slant_per_m(EXHIBIT) * x), rel=1e-13)


def test_a_rectangular_room_shows_everyone_as_tall_as_they_are():
    flat = e.AmesRoom(ratio=1.0)
    shown = e.figures(flat)
    assert shown.slant_per_m == 0
    assert shown.wall_deg == 0 and shown.floor_deg == 0 and shown.ceiling_deg == 0
    for along in (-2.0, 0.0, 2.0):
        assert e.seen(flat, e.Person(along_m=along, height_m=1.8)).apparent_m == pytest.approx(1.8, rel=1e-15)


def test_the_windows_are_squares_halfway_up_the_back_wall_a_quarter_of_the_width_from_the_middle():
    for left, right, sill, top in e.windows(EXHIBIT):
        assert right - left == pytest.approx(top - sill, rel=1e-15)
        assert (sill + top) / 2 == pytest.approx(EXHIBIT.height_m / 2, rel=1e-15)
        assert abs((left + right) / 2) == pytest.approx(EXHIBIT.width_m / 4, rel=1e-15)
    # 0.9 m square, from 1.05 m to 1.95 m above the floor.
    (left, right, sill, top), _ = e.windows(EXHIBIT)
    assert (round(right - left, 2), round(sill, 2), round(top, 2)) == (0.9, 1.05, 1.95)


def test_every_figure_the_page_states():
    shown = e.figures(EXHIBIT)
    # The room: 4 m wide, its back wall 3 m from the hole, 3 m high, the hole 1.5 m up; ρ = 2.
    assert (EXHIBIT.width_m, EXHIBIT.depth_m, EXHIBIT.height_m, EXHIBIT.eye_m, EXHIBIT.ratio) == (
        4.0,
        3.0,
        3.0,
        1.5,
        2.0,
    )
    # The far corner 1.5 times as far as in the rectangular room, the near one 0.75 times.
    assert shown.far_scale == pytest.approx(1.5, rel=1e-15)
    assert shown.near_scale == 0.75
    # 4.5 m and 2.25 m deep; 5.41 m and 2.70 m from the hole; twice as far.
    _, far, near, _ = e.corners(EXHIBIT)
    assert far.real_z_m == pytest.approx(4.5, rel=1e-15)
    assert near.real_z_m == 2.25
    assert round(shown.far_distance_m, 2) == 5.41
    assert round(shown.near_distance_m, 2) == 2.70
    assert shown.far_distance_m / shown.near_distance_m == pytest.approx(2.0, rel=1e-15)
    # The back wall turned 26.6° from square on; floor and ceiling tilted 14.0° each.
    assert round(shown.wall_deg, 1) == 26.6
    assert round(shown.floor_deg, 1) == 14.0
    assert round(shown.ceiling_deg, 1) == 14.0
    # 4.5 m from floor to ceiling in the far corner, 2.25 m in the near one.
    assert shown.far_height_m == pytest.approx(4.5, rel=1e-15)
    assert shown.near_height_m == 2.25
    # The adult, 1.80 m, in the far corner: a picture 0.40 m tall, seeming 1.20 m.
    adult = e.seen(EXHIBIT, e.ADULT)
    assert (e.ADULT.along_m, e.ADULT.height_m) == (-2.0, 1.8)
    assert adult.picture_m == pytest.approx(0.4, rel=1e-14)
    assert adult.apparent_m == pytest.approx(1.2, rel=1e-14)
    # The child, 1.20 m, in the near corner: 0.53 m, seeming 1.60 m, a third taller than the adult.
    child = e.seen(EXHIBIT, e.CHILD)
    assert (e.CHILD.along_m, e.CHILD.height_m) == (2.0, 1.2)
    assert round(child.picture_m, 2) == 0.53
    assert child.apparent_m == pytest.approx(1.6, rel=1e-14)
    assert child.apparent_m / adult.apparent_m == pytest.approx(4 / 3, rel=1e-14)
    # The adult walking to the near corner seems 2.40 m: twice the 1.20 m in the far one.
    there = e.seen(EXHIBIT, e.Person(along_m=2.0, height_m=1.8))
    assert there.apparent_m == pytest.approx(2.4, rel=1e-14)
    # In the middle, where the walls cross, everyone seems as tall as they are.
    assert e.seen(EXHIBIT, e.Person(along_m=0.0, height_m=1.8)).apparent_m == pytest.approx(1.8, rel=1e-15)
    # At the slider's end, ρ = 3: the wall turned 36.9°, the near corner 2 m high, the adult still fits.
    steep = e.AmesRoom(ratio=3.0)
    assert round(e.figures(steep).wall_deg, 1) == 36.9
    assert e.figures(steep).near_height_m == pytest.approx(2.0, rel=1e-15)
    assert e.seen(steep, e.Person(along_m=2.0, height_m=1.8)).headroom_m == pytest.approx(0.2, rel=1e-13)
    # There the far corner slides to twice its distance, from (−2, 3) m to (−4, 6) m, the near one to
    # 2/3, to (1.33, 2) m: 5.33 m across and 4 m deep between them, tan γ = 0.75, γ = 36.87°.
    _, far3, near3, _ = e.corners(steep)
    assert (far3.x_m, far3.z_m, near3.x_m, near3.z_m) == (-2.0, 3.0, 2.0, 3.0)
    assert (far3.real_x_m, far3.real_z_m) == (-4.0, 6.0)
    assert (round(near3.real_x_m, 2), near3.real_z_m) == (1.33, pytest.approx(2.0, rel=1e-15))
    assert round(near3.real_x_m - far3.real_x_m, 2) == 5.33
    assert far3.real_z_m - near3.real_z_m == pytest.approx(4.0, rel=1e-15)
    assert math.tan(math.radians(e.figures(steep).wall_deg)) == pytest.approx(0.75, rel=1e-14)
    assert round(e.figures(steep).wall_deg, 2) == 36.87
    # And the child there seems 1.20 · 3/2 = 1.80 m, the adult 1.80/2 = 0.90 m.
    assert e.seen(steep, e.CHILD).apparent_m == pytest.approx(1.8, rel=1e-14)
    assert e.seen(steep, e.ADULT).apparent_m == pytest.approx(0.9, rel=1e-14)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"width_m": 1.5}, "wide"),
        ({"width_m": 9.0}, "wide"),
        ({"depth_m": 1.0}, "back wall"),
        ({"height_m": 6.0}, "high"),
        ({"eye_m": 0.0}, "peephole"),
        ({"eye_m": 3.0}, "peephole"),
        ({"ratio": 0.9}, "far corner"),
        ({"ratio": 4.5}, "far corner"),
    ],
)
def test_the_engine_refuses_what_is_no_such_room(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        e.AmesRoom(**change)


def test_the_engine_refuses_a_person_outside_the_room_too_tall_for_it_or_of_no_height_and_a_point_behind_the_eye():
    with pytest.raises(ValueError, match="outside the room"):
        e.seen(EXHIBIT, e.Person(along_m=2.1, height_m=1.8))
    with pytest.raises(ValueError, match="ceiling"):
        e.seen(e.AmesRoom(ratio=4.0), e.Person(along_m=2.0, height_m=2.0))
    with pytest.raises(ValueError, match="height"):
        e.seen(EXHIBIT, e.Person(along_m=0.0, height_m=0.0))
    with pytest.raises(ValueError, match="in front of the eye"):
        e.picture((0.0, 0.0, 0.0))


def test_its_checks_hold():
    for result in checks.results("room"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("room")}
    assert by_key["picture"].expected == pytest.approx(0.4, rel=1e-15)
    assert by_key["disc"].expected == 60.0
    assert round(by_key["child"].expected, 2) == 1.33
    assert by_key["sight_lines"].expected == 0
    assert round(by_key["wall"].expected, 2) == 36.87
    # The cases' rooms: the page's, and the slider's end for the last two.
    assert [r.setting["ratio"] for r in by_key.values()] == [2.0, 2.0, 2.0, 3.0, 3.0]
