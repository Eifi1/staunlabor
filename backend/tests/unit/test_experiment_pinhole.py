"""The spot of light that is a Sun: the engine against the optics and the words of the page ``pinhole``.

Every figure the page's sentences state is asserted here: the 9 mm a metre, 4.7 and 93 mm; the 107 hole widths and 1.07 m; the best
hole of 3.7 mm at 10 m and the other makers' factors; the limit of 0.14 mm; the ellipse and the two minutes; one part in 157; the
fringes of 2.3 mm; the gap in the leaves and its Sun of 4.7 cm after 5 m of the light's way; what each status line says; and the checks' figures.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pinhole_camera as engine

pytestmark = pytest.mark.unit

START = engine.Setup()
FAR = replace(START, distance_m=10.0)
AREAS = {"triangle": math.sqrt(3) / 4, "square": 1.0, "round": math.pi / 4}


def point(spot: engine.Picture, i: int, j: int) -> tuple[float, float]:
    """Where the picture's column ``i`` and row ``j`` lie on the screen, mm to the right and up."""
    cell = 2 * spot.half_mm / engine.CELLS
    return (i + 0.5) * cell - spot.half_mm, spot.half_mm - (j + 0.5) * cell


def in_hole(shape: str, d: float, x: float, y: float) -> bool:
    if shape == "round":
        return math.hypot(x, y) <= d / 2
    if shape == "square":
        return max(abs(x), abs(y)) <= d / 2
    return y >= -d / math.sqrt(12) and abs(x) <= (d / math.sqrt(3) - y) / math.sqrt(3)


def test_the_page_starts_with_the_hole_s_shape_and_ends_with_the_sun_s():
    near, far = engine.figures(START), engine.figures(FAR)
    assert (near.shows, far.shows) == ("hole", "sun")
    assert f"{near.sun_mm:.1f}" == "4.7" and f"{far.sun_mm:.0f}" == "93"
    assert f"{math.radians(engine.SUN_DEG):.4f}" == "0.0093"
    assert 9.0 < 1000 * math.radians(engine.SUN_DEG) < 9.5
    assert f"{near.even_m:.2f}" == "1.07" and f"{1000 * near.even_m / START.hole_mm:.0f}" == "107"
    assert far.spot_mm == pytest.approx(far.sun_mm + 10, rel=1e-12)


def test_a_gap_of_a_centimetre_gives_a_sun_of_4_7_centimetres_five_metres_on():
    assert f"{engine.figures(replace(START, distance_m=5.0)).sun_mm / 10:.1f}" == "4.7"


def test_the_sharpest_hole_at_ten_metres_is_3_7_millimetres():
    best = engine.figures(FAR).best_mm
    assert f"{best:.1f}" == "3.7" and f"{1e6 * engine.WAVE_MM:.0f}" == "550"
    blur = engine.figures(replace(FAR, hole_mm=best)).blur_mm
    assert blur == pytest.approx(math.sqrt(2) * best, rel=1e-12)
    for other in (0.9 * best, 1.1 * best):
        assert engine.figures(replace(FAR, hole_mm=other)).blur_mm > blur
    # Young's factor, Petzval's √2 and Rayleigh's 2.
    assert f"{math.sqrt(engine.AIRY):.2f}" == "1.56" and f"{math.sqrt(2):.2f}" == "1.41"


def test_below_0_14_millimetres_no_distance_helps():
    limit = engine.AIRY * engine.WAVE_MM / math.radians(engine.SUN_DEG)
    assert f"{limit:.2f}" == "0.14"
    for away in (0.1, 1.0, 10.0, 60.0):
        assert engine.figures(engine.Setup("round", 0.999 * limit, away)).shows == "washed"
        assert engine.figures(engine.Setup("round", 1.001 * limit, away)).shows != "washed"


def test_the_spot_on_level_ground_and_its_way():
    assert 1 / math.sin(math.radians(30)) == pytest.approx(2.0)
    minutes = engine.SUN_DEG / (360 / (24 * 60))
    assert 2.0 < minutes < 2.25


def test_the_spot_gets_fainter_as_the_screen_moves_away():
    assert engine.picture(START).peak == pytest.approx(1.0, abs=1e-9)
    assert f"{1 / engine.picture(FAR).peak:.0f}" == "157"
    assert f"{math.sqrt(engine.WAVE_MM * 10_000):.1f}" == "2.3"
    assert (engine.STRIPS, engine.CELLS, engine.CLEAR) == (24, 80, 3.0)


@pytest.mark.parametrize("shape", engine.SHAPES)
@pytest.mark.parametrize(("away", "covered"), [(0.5, 0.0), (2.0, 0.6), (10.0, 0.6)])
def test_all_the_light_that_goes_through_the_hole_lands_on_the_screen(shape, away, covered):
    setup = engine.Setup(shape, 10.0, away, covered)
    spot = engine.picture(setup)
    cell = (2 * spot.half_mm / engine.CELLS) ** 2
    let_through = AREAS[shape] * 10.0**2 * engine.figures(setup).shining
    assert sum(spot.light) * cell == pytest.approx(let_through, rel=0.005)


@pytest.mark.parametrize("shape", engine.SHAPES)
def test_the_picture_is_what_rays_from_every_point_of_the_sun_paint(shape):
    """Against a fine net of points on the Sun's disc, each followed back through the hole; a wide hole, so the wave blurs little."""
    setup = engine.Setup(shape, 30.0, 3.0, 0.4)
    spot = engine.picture(setup)
    sun = engine.figures(setup).sun_mm
    net = [(a + 0.5) / 60 - 0.5 for a in range(60)]
    shining = [
        (sun * u, sun * v)
        for u in net
        for v in net
        if math.hypot(u, v) <= 0.5 and math.hypot(u, v - (1 - setup.covered)) > 0.5
    ]
    whole = sum(math.hypot(u, v) <= 0.5 for u in net for v in net)
    for i, j in ((40, 40), (40, 20), (40, 60), (25, 45), (55, 30), (30, 25)):
        x, y = point(spot, i, j)
        seen = sum(in_hole(shape, 30.0, x + u, y + v) for u, v in shining) / whole
        assert spot.light[j * engine.CELLS + i] == pytest.approx(seen, abs=0.012), (i, j)


def test_the_moon_comes_from_above_and_the_spot_loses_its_foot():
    spot = engine.picture(replace(FAR, covered=0.6))
    half = len(spot.light) // 2
    assert sum(spot.light[:half]) > 3 * sum(spot.light[half:])


def test_the_uncovered_share_of_the_sun():
    assert engine.figures(START).shining == pytest.approx(1.0)
    net = [(a + 0.5) / 400 - 0.5 for a in range(400)]
    disc = [(u, v) for u in net for v in net if math.hypot(u, v) <= 0.5]
    for covered in (0.3, 0.6, 0.95):
        counted = sum(math.hypot(u, v - 1 + covered) > 0.5 for u, v in disc) / len(disc)
        assert engine.figures(replace(START, covered=covered)).shining == pytest.approx(counted, abs=2e-3)


def test_what_the_spot_shows_holds_at_every_setting():
    seen = set()
    for hole in (0.1, 0.14, 0.2, 0.3, 0.5, 1.0, 3.0, 10.0, 30.0):
        for away in (0.1, 0.5, 1.075, 2.0, 3.3, 10.0, 60.0):
            f = engine.figures(engine.Setup("triangle", hole, away))
            seen.add(f.shows)
            assert (f.shows == "washed") == (f.spread_mm > f.sun_mm)
            if f.shows == "hole":
                assert hole > 1.5 * f.sun_mm
            if f.shows == "sun":
                assert f.sun_mm >= 3 * f.blur_mm
            if f.shows == "soft":
                assert hole < f.spread_mm <= f.sun_mm < 3 * f.blur_mm
            if f.shows == "mixed":
                assert f.spread_mm <= hole <= 1.5 * f.sun_mm < 4.5 * f.blur_mm
    assert seen == {"washed", "hole", "soft", "mixed", "sun"}


def test_a_thin_crescent_drowns_in_the_blur():
    sharp = engine.figures(replace(FAR, covered=0.6))
    assert sharp.finest_mm == pytest.approx(0.4 * sharp.sun_mm) and sharp.finest_mm > sharp.blur_mm
    thin = engine.figures(replace(FAR, covered=0.95))
    assert thin.finest_mm < thin.blur_mm


def test_the_engine_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"shape": "star"}, "a triangle, a square or round"),
        ({"hole_mm": 0.09}, "hole's width is from 0.1 to 30"),
        ({"hole_mm": math.nan}, "hole's width is from"),
        ({"distance_m": 61.0}, "distance is from 0.1 to 60"),
        ({"covered": 0.96}, "covered share is from 0 to 0.95"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(START, **change)


def test_the_six_checks_hold():
    found = results("pinhole")
    assert [r.key for r in found] == ["image", "edge", "ruler", "best", "even", "middle"]
    assert [r.derived for r in found] == [False, False, False, False, True, True]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("pinhole")}
    assert (found["image"].expected, found["edge"].expected, found["ruler"].expected) == (0.558, 0.573, 3.2)
    assert f"{100 * found['image'].measured:.0f}" == "56"
    assert f"{found['ruler'].measured:.2f}" == "3.25" and f"{found['ruler'].measured - 0.5:.2f}" == "2.75"
    assert f"{math.radians(engine.SUN_DEG):.6f}" == "0.009303"
    assert f"{engine.figures(FAR).sun_mm:.2f}" == "93.03"
