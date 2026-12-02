"""The heart in the coffee cup: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import caustic as ca

pytestmark = pytest.mark.unit

SUN = ca.Caustic()
LAMP = ca.Caustic(light="lamp")


def _crossing_of(p1, q1, p2, q2):
    """Where the line p1–q1 crosses the line p2–q2."""
    d1 = (q1[0] - p1[0], q1[1] - p1[1])
    d2 = (q2[0] - p2[0], q2[1] - p2[1])
    det = d2[0] * d1[1] - d1[0] * d2[1]
    t = (d2[0] * (p2[1] - p1[1]) - d2[1] * (p2[0] - p1[0])) / det
    return p1[0] + t * d1[0], p1[1] + t * d1[1]


def _distance(p, q) -> float:
    return math.hypot(p[0] - q[0], p[1] - q[1])


@pytest.mark.parametrize(
    "setup",
    [
        SUN,
        LAMP,
        ca.Caustic(light="lamp", from_deg=40.0, distance=2.5),
        ca.Caustic(reflections=2),
        ca.Caustic(light="lamp", from_deg=-75.0, distance=1.7, reflections=2),
    ],
)
def test_each_ray_touches_its_curve_where_its_neighbours_cross_it(setup: ca.Caustic):
    # The caustic is the envelope: the engine puts the point by Coddington's
    # equation, the test where two rays a hair apart cross.
    h = 1e-6
    for incidence in (-1.3, -0.7, -0.2, 0.3, 0.9, 1.4):
        a, b = ca.trace(setup, incidence - h), ca.trace(setup, incidence + h)
        touches = ca.trace(setup, incidence).touches
        for k in range(setup.reflections):
            crossed = _crossing_of(a.walls[k], a.walls[k + 1], b.walls[k], b.walls[k + 1])
            assert _distance(crossed, touches[k]) < 1e-9


def test_every_reflection_keeps_the_angle_on_the_wall_and_each_stretch_ends_on_it():
    for setup in (SUN, LAMP, ca.Caustic(light="lamp", distance=3.0, reflections=2, from_deg=123.0)):
        for incidence in (-1.2, -0.4, 0.0, 0.5, 1.1):
            path = ca.trace(setup, incidence)
            stops = (path.start if setup.light == "lamp" else path.entry, path.entry, *path.walls)
            assert math.hypot(*path.entry) == pytest.approx(1.0, abs=1e-13)
            for p in path.walls:
                assert math.hypot(*p) == pytest.approx(1.0, abs=1e-13)
            for k, p in enumerate(path.walls[:-1]):
                before = stops[k + 1]
                after = path.walls[k + 1]
                inward = (p[0] - before[0], p[1] - before[1])
                outward = (after[0] - p[0], after[1] - p[1])
                # The same angle to the wall's normal (p itself) on both sides.
                cos_in = (inward[0] * p[0] + inward[1] * p[1]) / math.hypot(*inward)
                cos_out = -(outward[0] * p[0] + outward[1] * p[1]) / math.hypot(*outward)
                assert cos_in == pytest.approx(cos_out, abs=1e-12)
                assert cos_in == pytest.approx(math.cos(incidence), abs=1e-12)


def test_the_suns_rays_touch_the_curve_a_quarter_of_the_way_across_and_a_lamp_on_the_rims_a_third():
    for incidence in (-1.0, -0.3, 0.2, 0.8):
        for setup, share in ((SUN, 1 / 4), (LAMP, 1 / 3)):
            path = ca.trace(setup, incidence)
            chord = _distance(path.walls[0], path.walls[1])
            assert chord == pytest.approx(2 * math.cos(incidence), rel=1e-12)
            assert _distance(path.walls[0], path.touches[0]) == pytest.approx(share * chord, rel=1e-12)


def test_the_suns_curve_is_the_nephroid_with_a_quarter_of_the_cups_radius():
    # The sun from the left: the wall point at φ sends its ray to
    # (R/4)(3 cos φ − cos 3φ, 3 sin φ − sin 3φ), the cusps at (±R/2, 0).
    for phi_deg in (-85.0, -60.0, -20.0, 0.0, 30.0, 60.0, 89.0):
        phi = math.radians(phi_deg)
        path = ca.trace(SUN, phi)
        assert path.walls[0] == pytest.approx((math.cos(phi), math.sin(phi)), abs=1e-14)
        expected = ((3 * math.cos(phi) - math.cos(3 * phi)) / 4, (3 * math.sin(phi) - math.sin(3 * phi)) / 4)
        assert path.touches[0] == pytest.approx(expected, abs=1e-14)


def test_a_lamp_on_the_rim_draws_the_cardioid_two_thirds_of_the_radius_from_its_point():
    # The lamp at the left: measured from the point (R/3, 0) at the angle ψ
    # from the lamp's direction, the curve lies (2R/3)(1 + cos ψ) away.
    point = (1 / 3, 0.0)
    for incidence in (-1.4, -0.9, -0.3, 0.4, 1.0, 1.5):
        touch = ca.trace(LAMP, incidence).touches[0]
        r = _distance(touch, point)
        psi = math.atan2(touch[1], point[0] - touch[0])
        assert r == pytest.approx(2 / 3 * (1 + math.cos(psi)), abs=1e-13)


def test_the_point_lies_half_the_radius_from_the_middle_for_the_sun_and_a_third_for_a_lamp_on_the_rim():
    assert ca.figures(SUN).meet == pytest.approx((0.5,), abs=1e-15)
    assert ca.figures(LAMP).meet == pytest.approx((1 / 3,), abs=1e-15)
    # Wherever the light comes from: the cup is round.
    for deg in (-300.0, -90.0, 17.0, 270.0, 359.0):
        assert ca.meets(ca.Caustic(from_deg=deg)) == pytest.approx((0.5,), abs=1e-14)
        assert ca.meets(ca.Caustic(light="lamp", from_deg=deg)) == pytest.approx((1 / 3,), abs=1e-14)


def test_after_a_second_reflection_the_middle_rays_meet_again_on_the_lights_side():
    # A quarter of the radius from the middle for the sun, a fifth for the lamp.
    assert ca.figures(ca.Caustic(reflections=2)).meet == pytest.approx((0.5, -0.25), abs=1e-15)
    assert ca.figures(ca.Caustic(light="lamp", reflections=2)).meet == pytest.approx((1 / 3, -0.2), abs=1e-15)


def test_the_suns_curve_is_three_radii_long_and_the_cardioid_sixteen_thirds():
    # Half the nephroid, 24a/2 with a = R/4: one and a half times the cup's width.
    assert ca.figures(SUN).length[0] == pytest.approx(3.0, rel=1e-6)
    assert ca.figures(SUN).length[0] / 2 == pytest.approx(1.5, rel=1e-6)
    # The whole cardioid, 16a with a = R/3.
    assert ca.figures(LAMP).length[0] == pytest.approx(16 / 3, rel=2e-6)
    assert ca.figures(LAMP).length[0] == pytest.approx(5.33, abs=5e-3)


def test_the_further_the_lamp_the_closer_its_point_comes_to_the_suns():
    distances = (1.0, 1.5, 2.0, 5.0, 20.0, 1000.0)
    points = [ca.meets(ca.Caustic(light="lamp", distance=d))[0] for d in distances]
    assert points == sorted(points)
    # The mirror equation near the middle: 1/(d + R) + 1/s′ = 2/R puts it d/(2d + 1) from the middle.
    for d, p in zip(distances, points, strict=True):
        assert p == pytest.approx(d / (2 * d + 1), rel=1e-12)
    assert points[-1] == pytest.approx(0.5, abs=3e-4)


def test_rays_near_the_middle_cross_the_middle_line_almost_at_the_point():
    # A ray a fifth of the radius off the middle crosses 0.01 R further out.
    fifth = ca.crossing(SUN, math.asin(0.2))
    assert fifth == pytest.approx(1 / (2 * math.sqrt(1 - 0.2**2)), rel=1e-12)
    assert fifth - 0.5 == pytest.approx(0.01, abs=5e-4)
    # Further out, ever further: half the radius off, 0.58 R; seven tenths, 0.70 R.
    assert ca.crossing(SUN, math.asin(0.5)) == pytest.approx(0.577, abs=5e-4)
    assert ca.crossing(SUN, math.asin(0.7)) == pytest.approx(0.700, abs=5e-4)
    assert ca.crossing(SUN, 0.0) == ca.meets(SUN)[0]
    rising = [ca.crossing(LAMP, math.asin(b / 100)) for b in range(0, 71, 5)]
    assert rising == sorted(rising)
    assert rising[0] == pytest.approx(1 / 3)


def test_the_light_on_the_grid_is_the_rays_length_and_brightest_at_the_suns_point():
    cells = 81
    size = 2 / cells
    grid = ca.light(SUN, 2000, cells)
    # Every ray's way inside the rim, in and out, each carrying 1/2000 of the light.
    total = sum(grid) * size * size
    expected = sum(
        sum(_distance(p, q) for p, q in zip((path.entry, *path.walls), path.walls, strict=False)) / 2000
        for path in (ca.trace(SUN, i) for i in ca.fan(SUN, 2000))
    )
    assert total == pytest.approx(expected, rel=1e-12)
    brightest = max(range(len(grid)), key=grid.__getitem__)
    row, col = divmod(brightest, cells)
    middle = (-1 + (col + 0.5) * size, 1 - (row + 0.5) * size)
    assert _distance(middle, (0.5, 0.0)) < size


def test_the_fan_shares_the_light_evenly_across_the_cup_or_over_the_lamps_angles():
    offsets = [math.sin(i) for i in ca.fan(SUN, 4)]
    assert offsets == pytest.approx([-0.75, -0.25, 0.25, 0.75], abs=1e-15)
    far = ca.Caustic(light="lamp", distance=2.0)
    angles = [math.asin(math.sin(i) / 2.0) for i in ca.fan(far, 4)]
    assert angles == pytest.approx([k * math.radians(30.0) / 4 for k in (-3, -1, 1, 3)], abs=1e-15)


def test_the_engine_refuses_what_the_cup_cannot_be():
    with pytest.raises(ValueError, match="sun or a lamp"):
        ca.Caustic(light="candle")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="rim or outside it"):
        ca.Caustic(light="lamp", distance=0.5)
    with pytest.raises(ValueError, match="one reflection or two"):
        ca.Caustic(reflections=3)
    with pytest.raises(ValueError, match="−360° to 360°"):
        ca.Caustic(from_deg=400.0)
    with pytest.raises(ValueError, match="−90° to 90°"):
        ca.trace(SUN, 2.0)
    with pytest.raises(ValueError, match="rays"):
        ca.fan(SUN, 0)
    with pytest.raises(ValueError, match="cells"):
        ca.light(SUN, 10, 0)
    with pytest.raises(ValueError, match="each reflection"):
        ca.curve(SUN, 2)
    with pytest.raises(ValueError, match="grazing"):
        ca.crossing(SUN, math.pi / 2)


def test_the_check_cases_hold_and_their_words_give_their_numbers():
    for result in checks.results("caustic"):
        assert result.deviation <= result.tolerance, result.key
    by_key = {r.key: r for r in checks.results("caustic")}
    # The ray half the radius off the middle meets the wall at 30° and touches
    # the curve √7/4 = 0.66 R from the middle.
    assert by_key["nephroid"].expected == pytest.approx(math.sqrt(7) / 4, rel=1e-15)
    assert by_key["nephroid"].expected == pytest.approx(0.661, abs=5e-4)
    assert by_key["cusp"].expected == 0.5
    assert by_key["length"].expected == 3.0
    assert by_key["length"].deviation == pytest.approx(4e-7, abs=1e-7)
    assert by_key["cardioid"].expected == pytest.approx(1 / 3, rel=1e-15)
    assert by_key["twice"].expected == pytest.approx(-0.25, rel=1e-15)
    assert checks.fingerprint("caustic") != checks.fingerprint("rainbow")
