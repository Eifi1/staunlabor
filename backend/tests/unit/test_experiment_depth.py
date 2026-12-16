"""The depth amplifier: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import depth_amplifier as e
from staunlabor.domain.experiments import depth_base_for_m, depth_disparity_curve, depth_reach_curve

pytestmark = pytest.mark.unit

MIRRORS = e.Device()
ALONE = e.Device(base_m=e.EYES_M)
ARCSEC = math.pi / (180 * 3600)
#: A few devices across the page's range, and a few distances across the scene's.
DEVICES = (MIRRORS, ALONE, e.Device(base_m=0.4, acuity_arcsec=10.0), e.Device(base_m=1.7, acuity_arcsec=240.0))
DISTANCES = (2.0, 6.0, 15.0, 200.0, 3_333.3, 50_000.0)


def _things() -> list[e.Thing]:
    return [*e.SCENE, e.Thing("post", 2.0, 0.5), e.Thing("mountain", 50_000.0, 2_000.0)]


def test_the_angle_between_the_lines_of_sight_is_the_base_seen_from_the_object():
    for base in (e.EYES_M, 0.5, 3.0):
        for d in DISTANCES:
            # Two lines from (∓b/2, 0) to (0, D): each leans atan(b/(2D)) off the straight ahead.
            left = math.atan2(base / 2, d)
            assert e.vergence_rad(base, d) == pytest.approx(2 * left, rel=1e-14)
            assert e.vergence_rad(base, d) == pytest.approx(base / d, rel=(base / d) ** 2 / 12 * 1.01 + 1e-15)
    assert e.disparity_rad(3.0, 200.0, 800.0) == e.vergence_rad(3.0, 200.0) - e.vergence_rad(3.0, 800.0)
    assert e.disparity_rad(3.0, 800.0, 200.0) < 0


def test_the_mirrors_give_the_pictures_of_a_model_seen_with_the_eyes():
    """Every angle through the mirrors is the angle two eyes ``e`` apart get from
    a model ``e/b`` the size of the world: so the brain reads it at ``D·e/b``,
    and a thing that keeps its angular size there is ``e/b`` as tall."""
    for device in DEVICES:
        k = e.scale(device.base_m)
        assert k == e.EYES_M / device.base_m
        for thing in _things():
            model_d = thing.distance_m * k
            assert e.vergence_rad(e.EYES_M, model_d) == pytest.approx(e.vergence_rad(device.base_m, thing.distance_m))
            assert e.seen_distance_m(device.base_m, thing.distance_m) == pytest.approx(model_d, rel=1e-13)
            assert e.seen_height_m(device.base_m, thing) == pytest.approx(thing.height_m * k, rel=1e-13)
            # The angular size is kept: the same at the true place and the seen one.
            seen_h, seen_d = e.seen_height_m(device.base_m, thing), e.seen_distance_m(device.base_m, thing.distance_m)
            assert math.atan(seen_h / seen_d) == pytest.approx(math.atan(thing.height_m / thing.distance_m))


def test_with_the_eyes_alone_the_world_is_seen_as_it_is():
    for thing in _things():
        assert e.seen_distance_m(e.EYES_M, thing.distance_m) == pytest.approx(thing.distance_m, rel=1e-13)
        assert e.seen_height_m(e.EYES_M, thing) == pytest.approx(thing.height_m, rel=1e-13)


def test_the_mirrors_make_every_disparity_b_over_e_times_larger_to_the_arctangent_s_bend():
    for device in DEVICES:
        ratio = device.base_m / e.EYES_M
        for near, far in ((15.0, 60.0), (200.0, 800.0), (800.0, 10_000.0), (2.0, 3.0)):
            found = e.disparity_rad(device.base_m, near, far) / e.disparity_rad(e.EYES_M, near, far)
            # (atan x₁ − atan x₂)/(x₁ − x₂) = 1 − (x₁² + x₁x₂ + x₂²)/3 + …, alternating.
            x1, x2 = device.base_m / (2 * near), device.base_m / (2 * far)
            bend = (x1 * x1 + x1 * x2 + x2 * x2) / 3
            assert found == pytest.approx(ratio, rel=bend * 1.01 + 1e-12)
            assert found <= ratio * (1 + 1e-14)


def test_stereo_vision_reaches_as_far_as_the_angle_stays_above_the_stereoacuity():
    for device in DEVICES:
        far = e.farthest_m(device.base_m, device.acuity_arcsec)
        assert e.vergence_rad(device.base_m, far) == pytest.approx(device.acuity_arcsec * ARCSEC, rel=1e-12)
        eta = device.acuity_arcsec * ARCSEC
        assert far == pytest.approx(device.base_m / eta, rel=eta * eta / 12 * 1.01)
        assert depth_base_for_m(far, device.acuity_arcsec) == pytest.approx(device.base_m, rel=1e-13)
        figures = e.figures(device)
        assert figures.farthest_m == far
        assert figures.eyes_farthest_m == e.farthest_m(e.EYES_M, device.acuity_arcsec)
        for thing in figures.things:
            assert thing.stands_out == (thing.distance_m <= far)
            assert thing.eyes_stand_out == (thing.distance_m <= figures.eyes_farthest_m)


def test_the_depth_step_is_where_the_angle_grows_by_the_stereoacuity():
    for device in DEVICES:
        eta = device.acuity_arcsec * ARCSEC
        for d in DISTANCES:
            step = e.step_m(device.base_m, device.acuity_arcsec, d)
            assert 0 < step < d
            grown = e.vergence_rad(device.base_m, d - step) - e.vergence_rad(device.base_m, d)
            assert grown == pytest.approx(eta, rel=1e-9)
    # Small against the distance, the step is ``η·D²/b`` (Wikipedia's ``z²``),
    # short by about its own share of the distance, ``η·D/b``.
    eta, d = 30 * ARCSEC, 200.0
    assert e.step_m(3.0, 30.0, d) == pytest.approx(eta * d * d / 3.0, rel=1.1 * eta * d / 3.0)
    # The source's peg: eyes 6.5 cm apart, 6 m, half a minute of arc: 8 cm.
    assert round(e.step_m(e.EYES_M, 30.0, 6.0), 2) == 0.08


def test_the_page_s_scene_and_its_figures():
    assert e.EYES_M == 0.065 and e.BASE_MAX_M == 3.0 and e.ACUITY_ARCSEC == 30.0
    assert [t.kind for t in e.SCENE] == list(e.KINDS)
    assert [(t.distance_m, t.height_m) for t in e.SCENE] == [
        (15.0, 1.2),
        (60.0, 15.0),
        (200.0, 12.0),
        (800.0, 60.0),
        (10_000.0, 600.0),
    ]
    f = e.figures(MIRRORS)
    assert round(1 / f.scale, 1) == 46.2 and round(1 / f.scale) == 46
    assert round(f.eyes_farthest_m) == 447 and round(f.farthest_m / 1000, 1) == 20.6
    # Through the mirrors 46 times as far as with the eyes alone.
    assert round(f.farthest_m / f.eyes_farthest_m) == 46
    post, tree, house, tower, mountain = f.things
    assert (round(house.seen_distance_m, 1), round(house.seen_height_m, 2)) == (4.3, 0.26)
    assert (round(tower.seen_distance_m), round(tower.seen_height_m, 1)) == (17, 1.3)
    assert (round(mountain.seen_distance_m), round(mountain.seen_height_m)) == (217, 13)
    assert (round(tree.seen_distance_m, 1), round(tree.seen_height_m * 100, 1)) == (1.3, 32.5)
    assert (round(post.seen_distance_m * 100, 1), round(post.seen_height_m * 100, 1)) == (32.5, 2.6)
    # The house's angle: 67″ for the eyes, 3094″ (51.6′) through the mirrors.
    assert round(house.eyes_vergence_rad / ARCSEC) == 67 and round(house.vergence_rad / ARCSEC) == 3094
    assert round(house.vergence_rad / ARCSEC / 60, 1) == 51.6
    # The tower: 16.8″ for the eyes, under the 30″, flat; through the mirrors 773″.
    assert round(tower.eyes_vergence_rad / ARCSEC, 1) == 16.8 and round(tower.vergence_rad / ARCSEC) == 773
    assert not tower.eyes_stand_out and tower.stands_out
    assert round(mountain.eyes_vergence_rad / ARCSEC, 2) == 1.34 and round(mountain.vergence_rad / ARCSEC) == 62
    assert [t.eyes_stand_out for t in f.things] == [True, True, True, False, False]
    assert all(t.stands_out for t in f.things)
    # The narrowest base at which the tower and the mountain stand out.
    assert round(depth_base_for_m(800.0, 30.0) * 100, 1) == 11.6
    assert round(depth_base_for_m(10_000.0, 30.0), 2) == 1.45
    # A second house must stand 62 m nearer to be seen in front with the eyes alone, 1.9 m through the mirrors.
    assert round(house.eyes_step_m) == 62 and round(house.step_m, 1) == 1.9
    # Where the small-step law fails: the house's 67″ is barely twice the 30″; the law gives 90 m.
    assert round(30 * ARCSEC * 200.0**2 / e.EYES_M) == 90


def test_the_charts_curves():
    distances, through, eyes = depth_disparity_curve(3.0)
    assert len(distances) == 61 and distances[0] == 1.0 and distances[-1] == pytest.approx(1e5)
    assert through[0] == e.vergence_rad(3.0, 1.0) / e.ARCSEC_RAD and eyes[-1] == e.vergence_rad(e.EYES_M, 1e5) / ARCSEC
    assert all(a > b for a, b in itertools.pairwise(through))
    bases, reach = depth_reach_curve(30.0)
    assert len(bases) == e.REACH_POINTS and bases[0] == e.EYES_M and bases[-1] == pytest.approx(3.0)
    assert reach[0] == e.farthest_m(e.EYES_M, 30.0)
    assert all(b / a == pytest.approx(bases[1] / bases[0]) for a, b in itertools.pairwise(bases))


@pytest.mark.parametrize(
    ("make", "words"),
    [
        (lambda: e.Device(base_m=0.05), "65 mm to 3 m"),
        (lambda: e.Device(base_m=3.5), "65 mm to 3 m"),
        (lambda: e.Device(acuity_arcsec=4.0), "5″ to 300″"),
        (lambda: e.Device(acuity_arcsec=400.0), "5″ to 300″"),
        (lambda: e.Thing("church", 100.0, 10.0), "a post, a tree"),
        (lambda: e.Thing("tree", 1.0, 10.0), "2 m to 50 km"),
        (lambda: e.Thing("tree", 60_000.0, 10.0), "2 m to 50 km"),
        (lambda: e.Thing("tree", 60.0, 0.0), "at most 2000 m tall"),
        (lambda: e.Thing("mountain", 6_000.0, 2_500.0), "at most 2000 m tall"),
        (lambda: e.vergence_rad(0.0, 10.0), "more than nothing"),
        (lambda: e.vergence_rad(3.0, -1.0), "more than nothing"),
        (lambda: e.step_m(3.0, 300.0, 1e-9), "near enough"),
    ],
)
def test_the_engine_refuses_what_is_no_such_device(make: Callable[[], object], words: str):
    with pytest.raises(ValueError, match=words):
        make()


def test_its_checks_hold():
    for result in checks.results("depth"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("depth")}
    assert round(by_key["vergence"].expected) == 3094 and round(by_key["vergence"].expected / 3600, 3) == 0.859
    assert round(by_key["step"].expected * 100, 2) == 7.95 and round(by_key["step"].measured * 100, 2) == 7.95
    assert round(by_key["farthest"].expected, 1) == 446.9
    assert round(by_key["reach"].expected) == 20_626
    assert by_key["house"].expected == pytest.approx(0.26) and round(by_key["house"].measured, 2) == 0.26
    assert round(by_key["disparity"].expected, 2) == 46.15 and round(by_key["disparity"].measured, 2) == 46.15
    # Half a minute of arc is 30″, 1.454·10⁻⁴ rad.
    assert round(30 * ARCSEC * 1e4, 3) == 1.454
