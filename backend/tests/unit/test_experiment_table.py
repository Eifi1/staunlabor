"""The wobbling table's engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: the café
table of 70 cm on legs of 72 cm on its terrace, nowhere steeper than 5° and
within about a centimetre of level; at the start legs 1 to 3 standing and
leg 4 hanging 5.39 mm, the two hovering legs 2.69 mm each, the top tilted
0.40°; turned 30.7° to the left all four stand, again at 120.7°, a quarter
turn on (90.0°); leg 2 pointing at 90.0°, where the construction finds the
start pushed down by 2.69 mm; the hanging leg twice the hover within
0.02 %; the long table of 70 by 140 cm with leg 3 hanging 9.09 mm,
standing after 71.6°, from 148° only after 103.6°, the longest turn 104.4°;
the tiles' 4 mm, 8 mm hanging at every turn, a jump at 60.6°, never standing; a plane of 20°
and a hump right under the middle, standing at every turn; the hump of 10°
30 cm aside, 30.6 mm, standing at 45.0° and 135.0°; the steepest terrace,
35.26°, 43.5 mm, standing after 30.5°; legs of at least 35 and 70 cm; the
construction's own steps; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import table_figures, wobbly_table

pytestmark = pytest.mark.unit

GROUND = wobbly_table.Ground()
SQUARE = wobbly_table.Table()
LONG = wobbly_table.Table(ratio=wobbly_table.LONG_RATIO)
TILES = wobbly_table.Ground(kind="tiles")
MM = 1000


def _above(ground: wobbly_table.Ground, p: tuple[float, float, float]) -> float:
    return p[2] - wobbly_table.surface(ground)(p[0], p[1])


def _apart(p: tuple[float, float, float], q: tuple[float, float, float]) -> float:
    return math.dist(p, q)


def test_the_cafe_table_wobbles_on_its_terrace_with_leg_4_hanging_5_39_mm():
    assert (SQUARE.side_m, SQUARE.ratio, SQUARE.leg_m) == (0.70, 1.0, 0.72)
    assert (GROUND.kind, GROUND.steepness_deg, GROUND.seed) == ("terrace", 5.0, 4)
    # Nowhere steeper than 5°: the six waves' slopes add up to its tangent.
    drawn = wobbly_table.waves(GROUND)
    assert len(drawn) == 6 and wobbly_table.WAVES == 6
    # The halvings and the search the page's "How it is computed" names.
    assert (wobbly_table.HALVINGS, wobbly_table.TURN_HALVINGS, wobbly_table.STEP_DEG) == (60, 40, 0.5)
    assert sum(a * math.hypot(kx, ky) for a, kx, ky, _ in drawn) == pytest.approx(math.tan(math.radians(5)), rel=1e-14)
    assert all(0.4 <= 2 * math.pi / math.hypot(kx, ky) <= 1.6 for _, kx, ky, _ in drawn)
    # Within about a centimetre of level under and round the table.
    g = wobbly_table.surface(GROUND)
    heights = [g(0.05 * i, 0.05 * j) for i in range(-16, 17) for j in range(-16, 17)]
    assert f"{min(heights) * MM:.1f}" == "-10.9" and f"{max(heights) * MM:.1f}" == "9.4"
    now = table_figures(GROUND, SQUARE, 0.0).now
    assert now.hanging == 4 and f"{now.gap_m * MM:.2f}" == "5.39" and now.wobble_m == now.gap_m
    assert f"{now.hover_m * MM:.2f}" == "2.69" and f"{now.tilt_deg:.2f}" == "0.40"
    # Legs 1, 2 and 3 on the ground, leg 4 in the air.
    a, b, c, d = now.feet
    assert [abs(_above(GROUND, p)) < 1e-12 for p in (a, b, c)] == [True, True, True]
    assert _above(GROUND, d) == pytest.approx(now.gap_m, rel=1e-12)


def test_turned_30_7_degrees_to_the_left_all_four_stand_and_again_a_quarter_turn_on():
    f = table_figures(GROUND, SQUARE, 0.0)
    assert f.next_deg is not None and f"{f.next_deg:.1f}" == "30.7"
    standing = wobbly_table.stance(GROUND, SQUARE, f.next_deg)
    assert standing.hanging == 0 and standing.gap_m == 0.0
    assert max(abs(_above(GROUND, p)) for p in standing.feet) < 1e-14
    assert [f"{d:.1f}" for d in f.turning.standing_deg] == ["30.7", "120.7"]
    assert not f.turning.everywhere and f.turning.jumps_deg == ()
    assert f.turning.longest_deg is not None and f"{f.turning.longest_deg:.1f}" == "90.0"
    # Turned the other way, it stands after 180° − 120.7° = 59.3°: the nearer way is the left.
    assert f"{180 - f.turning.standing_deg[1]:.1f}" == "59.3"


def test_a_quarter_turn_on_the_construction_finds_the_table_pushed_down_by_its_hover():
    f = table_figures(GROUND, SQUARE, 0.0)
    assert f"{f.partner_deg:.4f}" == "89.9986" and f"{f.partner_deg:.1f}" == "90.0"
    assert f.partner_hover_m == pytest.approx(-f.now.hover_m, rel=1e-12)
    # There leg 3 hangs as far as leg 4 did.
    there = wobbly_table.stance(GROUND, SQUARE, f.partner_deg)
    assert there.hanging == 3 and f"{there.gap_m * MM:.2f}" == "5.39"
    # The same for any start, any seed, any steepness: the sign always changes on the way.
    for seed, steep in ((1, 3.0), (4, 5.0), (9, 20.0), (17, wobbly_table.STEEPEST_DEG)):
        ground = wobbly_table.Ground(steepness_deg=steep, seed=seed)
        for start in (0.0, 17.0, 63.5):
            h = wobbly_table.hover(ground, SQUARE, start).hover_m
            later = wobbly_table.hover(ground, SQUARE, wobbly_table.partner_deg(ground, SQUARE, start)).hover_m
            assert later == pytest.approx(-h, rel=1e-9, abs=1e-15)
            turn = wobbly_table.next_standing_deg(ground, SQUARE, start)
            assert turn is not None and turn <= wobbly_table.partner_deg(ground, SQUARE, start) - start


def test_the_hanging_leg_hangs_twice_the_hover_within_two_ten_thousandths():
    for turn in (0.0, 15.0, 45.0, 51.1, 60.0, 75.0, 100.0, 150.0):
        s = wobbly_table.stance(GROUND, SQUARE, turn)
        assert s.gap_m / (2 * abs(s.hover_m)) == pytest.approx(1, abs=2e-4)
        assert (s.hanging == 4) == (s.hover_m > 0) and math.copysign(s.gap_m, s.hover_m) == s.wobble_m


def test_each_step_of_the_construction_does_what_baritompa_et_al_say():
    half = wobbly_table.half_diagonal_m(SQUARE)
    assert f"{half * MM:.1f}" == "495.0"
    for turn in (0.0, 33.0, 101.0):
        a, b, c, d = wobbly_table.hover(GROUND, SQUARE, turn).feet
        # Legs 1 and 3 on the ground along the turn, their middle on the upright through the spot.
        assert abs(_above(GROUND, a)) < 1e-15 and abs(_above(GROUND, c)) < 1e-15
        assert math.degrees(math.atan2(a[1], a[0])) == pytest.approx(turn, abs=1e-9)
        assert abs(a[0] + c[0]) < 1e-15 and abs(a[1] + c[1]) < 1e-15
        # Legs 2 and 4 equally high above the ground.
        assert _above(GROUND, b) == pytest.approx(_above(GROUND, d), abs=1e-15)
        # Still the table: four sides of 70 cm, two diagonals of 99.0 cm, one plane.
        for p, q in ((a, b), (b, c), (c, d), (d, a)):
            assert _apart(p, q) == pytest.approx(0.70, rel=1e-12)
        assert _apart(a, c) == pytest.approx(2 * half, rel=1e-12) and _apart(b, d) == pytest.approx(2 * half, rel=1e-12)
        middle_ac = [(a[i] + c[i]) / 2 for i in range(3)]
        middle_bd = [(b[i] + d[i]) / 2 for i in range(3)]
        assert math.dist(middle_ac, middle_bd) < 1e-15
    # Resting on three it is still the table.
    a, b, c, d = wobbly_table.stance(GROUND, SQUARE, 0.0).feet
    for p, q in ((a, b), (b, c), (c, d), (d, a)):
        assert _apart(p, q) == pytest.approx(0.70, rel=1e-12)


def test_after_a_half_turn_it_stands_as_before():
    for table in (SQUARE, LONG):
        for turn in (0.0, 40.0, 130.0):
            h = wobbly_table.hover(GROUND, table, turn).hover_m
            assert wobbly_table.hover(GROUND, table, turn + 180).hover_m == pytest.approx(h, rel=1e-9)


def test_the_long_table_may_need_more_than_a_quarter_turn():
    assert LONG.side_m / LONG.ratio == pytest.approx(1.40, rel=1e-15)
    f = table_figures(GROUND, LONG, 0.0)
    assert f.now.hanging == 3 and f"{f.now.gap_m * MM:.2f}" == "9.09" and f.now.wobble_m < 0
    assert f.next_deg is not None and f"{f.next_deg:.1f}" == "71.6"
    assert [f"{d:.1f}" for d in f.turning.standing_deg] == ["71.6", "147.2"]
    assert f.turning.longest_deg is not None and f"{f.turning.longest_deg:.1f}" == "104.4"
    late = wobbly_table.next_standing_deg(GROUND, LONG, 148.0)
    assert late is not None and f"{late:.1f}" == "103.6"
    # Leg 2 points along the short side's diagonal, 53.1° on: no mirror there.
    assert f"{math.degrees(wobbly_table.corner_angle(LONG)):.1f}" == "53.1"
    assert f.partner_hover_m != pytest.approx(-f.now.hover_m, rel=0.1)


def test_on_the_tiles_it_never_stands_the_leg_hanging_twice_the_step():
    assert wobbly_table.TILE_STEP_M == 0.004 and wobbly_table.TILE_JOINT_DEG == 60.6
    f = table_figures(TILES, SQUARE, 30.0)
    assert f"{abs(f.now.hover_m) * MM:.1f}" == "4.0" and f"{f.now.gap_m * MM:.1f}" == "8.0"
    assert f.next_deg is None and f.turning.standing_deg == () and f.turning.longest_deg is None
    assert [f"{d:.1f}" for d in f.turning.jumps_deg] == ["60.6", "150.6"]
    assert f.steepest_deg == 90.0 and not f.within
    # Leg 3 hangs until leg 1 crosses the joint at 60.6°, leg 4 until the next at 150.6°.
    assert table_figures(TILES, SQUARE, 0.0).now.hanging == 3
    for turn in (10.0, 50.0, 70.0, 100.0, 140.0, 170.0):
        s = wobbly_table.stance(TILES, SQUARE, turn)
        assert abs(s.wobble_m) == pytest.approx(0.008, rel=1e-12) and (s.wobble_m > 0) == (60.6 < turn < 150.6)


def test_on_a_plane_and_on_a_hump_right_under_it_the_table_stands_at_every_turn():
    plane = table_figures(wobbly_table.Ground(kind="slope", steepness_deg=20.0), SQUARE, 30.0)
    assert plane.turning.everywhere and plane.next_deg == 0.0 and plane.now.hanging == 0
    assert plane.now.tilt_deg == pytest.approx(20.0, rel=1e-12)
    centred = table_figures(wobbly_table.Ground(kind="hump", steepness_deg=10.0, offset_m=0.0), SQUARE, 30.0)
    assert centred.turning.everywhere and centred.now.tilt_deg < 1e-12


def test_the_hump_beside_the_middle_lets_it_stand_at_45_and_135_degrees():
    f = table_figures(wobbly_table.Ground(kind="hump", steepness_deg=10.0), SQUARE, 0.0)
    assert (wobbly_table.HUMP_RADIUS_M, wobbly_table.HUMP_OFFSET_M) == (0.45, 0.30)
    assert f.now.hanging == 4 and f"{f.now.gap_m * MM:.1f}" == "30.6"
    assert [f"{d:.1f}" for d in f.turning.standing_deg] == ["45.0", "135.0"]
    # Its top 5.1 cm high: steepest half way out, a·π/(2w) = tan 10°.
    top = math.tan(math.radians(10)) * 2 * 0.45 / math.pi
    assert f"{top * 100:.1f}" == "5.1"
    g = wobbly_table.surface(wobbly_table.Ground(kind="hump", steepness_deg=10.0))
    assert g(0.30, 0.0) == pytest.approx(top, rel=1e-15)
    slope = (g(0.30 + 0.225 + 1e-6, 0.0) - g(0.30 + 0.225 - 1e-6, 0.0)) / 2e-6
    assert slope == pytest.approx(-math.tan(math.radians(10)), rel=1e-6)


def test_on_the_steepest_terrace_it_still_stands():
    assert f"{wobbly_table.STEEPEST_DEG:.2f}" == "35.26"
    assert math.tan(math.radians(wobbly_table.STEEPEST_DEG)) == pytest.approx(1 / math.sqrt(2), rel=1e-15)
    f = table_figures(wobbly_table.Ground(steepness_deg=wobbly_table.STEEPEST_DEG), SQUARE, 0.0)
    assert f"{f.now.gap_m * MM:.1f}" == "43.5" and f"{f.now.tilt_deg:.1f}" == "3.2"
    assert f.next_deg is not None and f"{f.next_deg:.1f}" == "30.5" and f.within


def test_legs_of_72_cm_are_long_enough_for_both_tables():
    assert wobbly_table.least_leg_m(SQUARE) == pytest.approx(0.35, rel=1e-15)
    assert wobbly_table.least_leg_m(LONG) == pytest.approx(0.70, rel=1e-15)
    assert table_figures(GROUND, SQUARE, 0.0).within and table_figures(GROUND, LONG, 0.0).within
    short = wobbly_table.Table(ratio=LONG.ratio, leg_m=0.6)
    assert not table_figures(GROUND, short, 0.0).within


def test_the_engine_refuses_what_no_table_or_ground_can_be():
    with pytest.raises(ValueError, match="terrace, hump, slope, tiles"):
        wobbly_table.Ground(kind="sand")
    with pytest.raises(ValueError, match=r"35\.26°"):
        wobbly_table.Ground(steepness_deg=36.0)
    with pytest.raises(ValueError, match=r"35\.26°"):
        wobbly_table.Ground(steepness_deg=math.nan)
    with pytest.raises(ValueError, match="whole number"):
        wobbly_table.Ground(seed=-1)
    with pytest.raises(ValueError, match="whole number"):
        wobbly_table.Ground(seed=True)
    with pytest.raises(ValueError, match="60 cm"):
        wobbly_table.Ground(offset_m=0.7)
    with pytest.raises(ValueError, match=r"30 cm to 1\.2 m across"):
        wobbly_table.Table(side_m=0.2)
    with pytest.raises(ValueError, match="twice as long"):
        wobbly_table.Table(ratio=0.4)
    with pytest.raises(ValueError, match="legs"):
        wobbly_table.Table(leg_m=math.inf)
    with pytest.raises(ValueError, match="number of degrees"):
        wobbly_table.hover(GROUND, SQUARE, math.nan)


def test_the_six_checks_hold():
    found = results("table")
    assert [r.key for r in found] == ["quarter_turn", "standing", "tiles", "plane", "centred", "steepest"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("table")}
    assert f"{found['quarter_turn'].expected:.3f}" == "-2.694"
    assert f"{wobbly_table.partner_deg(GROUND, SQUARE, 0.0):.4f}" == "89.9986"
    assert found["standing"].measured < 1e-12
    assert f"{wobbly_table.next_standing_deg(GROUND, SQUARE, 0.0):.2f}" == "30.68"
    assert found["tiles"].expected == 4.0 and found["tiles"].setting["kind"] == "tiles"
    assert found["plane"].setting["steepness_deg"] == 20.0 and found["plane"].measured < 1e-12
    assert found["centred"].setting["offset_m"] == 0.0 and found["centred"].measured < 1e-12
    assert f"{found['steepest'].expected:.2f}" == "35.26"
    assert math.degrees(math.asin(1 / math.sqrt(3))) == pytest.approx(math.degrees(math.atan(1 / math.sqrt(2))))
