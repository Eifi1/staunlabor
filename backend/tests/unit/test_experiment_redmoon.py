"""Every sunset on the moon (the page ``redmoon``): every figure its prose states, and what the model must hold.

The bend at the ground and the ray to the shadow's middle; the three rays of the trick; how much fainter the moon and its
colours are, in clear air, after Pinatubo and under clouds; the black moon of an airless earth; the times; the sum over the
edge against itself done another way; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lunar_eclipse_colour as engine
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM

pytestmark = pytest.mark.unit

CLEAR = engine.Air()
#: The dust of February 1992, the year after Pinatubo (GeoMIP, from the GISS record).
PINATUBO = engine.Air(dust=0.149)


@pytest.fixture(scope="module")
def clear() -> list[engine.Place]:
    return engine.profile(CLEAR)


@pytest.fixture(scope="module")
def dusty() -> list[engine.Place]:
    return engine.profile(PINATUBO)


def _left(h_km: float, nm: float) -> float:
    return engine.at_nm(engine.through(CLEAR, h_km), nm)


def test_the_ground_bends_by_1_1_degrees_and_the_middle_lies_0_95_in():
    assert f"{math.degrees(engine.bend_rad(0)):.2f}" == "1.13"
    assert f"{engine.air_masses(0):.0f}" == "71"
    assert f"{math.degrees(engine.lands_rad(0, False)):.2f}" == "0.95"
    assert engine.lands_rad(0, True) < 0 < engine.umbra_rad()


def test_the_bend_is_the_air_crossed_whatever_the_height():
    for h in (0.0, 3.0, 11.7, 40.0):
        assert engine.bend_rad(h) == pytest.approx(2.8e-4 * engine.air_masses(h), rel=1e-15)
    # Halved about every 5.5 km.
    assert engine.bend_rad(5.545) == pytest.approx(engine.bend_rad(0) / 2, rel=1e-3)


def test_the_air_crossed_is_the_sum_of_the_density_along_the_ray():
    for h in (0.0, 10.0):
        step, r = 0.25, engine.EARTH_KM + h
        # Along the straight ray, the density at the height over the ground, per the air straight overhead (H thick).
        heights = (h + ((k + 0.5) * step) ** 2 / (2 * r) for k in range(8000))
        total = 2 * step * sum(math.exp(-z / engine.SCALE_KM) for z in heights) / engine.SCALE_KM
        assert engine.air_masses(h) == pytest.approx(total, rel=2e-3)


def test_the_trick_s_three_rays():
    said = [("1.4", "59", "57"), ("5.0", "38", "37"), ("11.5", "17", "16")]
    for share, (height, masses, arcmin) in zip((0, 0.5, 1), said, strict=True):
        h = engine.height_for(share * engine.umbra_rad())
        assert f"{h:.1f}" == height and f"{engine.air_masses(h):.0f}" == masses
        assert f"{engine.bend_rad(h) / engine.ARCMIN:.0f}" == arcmin
    low, high = engine.height_for(0), engine.height_for(engine.umbra_rad())
    # Three thousandths of the red are left in the lowest, a tenth in the highest; of the blue a 17 millionth.
    assert f"{_left(low, 650):.3f}" == "0.003" and f"{_left(high, 650):.2f}" == "0.11"
    assert 16.5e6 < 1 / _left(low, 450) < 17.5e6
    assert f"{_left(high, 450):.3f}" == "0.009"


def test_straight_down_90_percent_of_the_red_and_75_of_the_blue_come_through():
    # One air overhead and the ozone once: m = 1 in the engine's own depths.
    red, blue = (WAVELENGTHS_NM.index(nm) for nm in (650, 450))
    straight = [math.exp(-a - o) for a, o in zip(engine._AIR, engine._OZONE, strict=True)]
    assert f"{100 * straight[red]:.0f}" == "90" and f"{100 * straight[blue]:.0f}" == "75"


def test_the_central_moon_is_67_000_times_fainter_and_the_page_s_42_000(clear):
    assert f"{1e-3 / engine.moon_bright(clear, 0):.0f}" == "67"
    page = engine.figures(engine.Eclipse())
    assert page.phase == "total" and page.off_arcmin == pytest.approx(12, rel=1e-12)
    assert f"{1e-3 / page.moon_bright:.0f}" == "42"
    assert 930 < page.middle.red / page.middle.blue < 945
    # Mallama's whole moon, -12.7 to +1.4 magnitudes, is nearly half a million times fainter: seven times this one's.
    assert 4e5 < 10 ** (0.4 * 14.1) < 5e5
    assert 6 < 10 ** (0.4 * 14.1) * engine.moon_bright(clear, 0) < 7.5


def test_the_middle_is_red_and_the_umbra_s_rim_a_little_blue(clear):
    r, g, b = clear[0].hue
    assert r == pytest.approx(1) and g < 0.25 and b == 0
    r, g, b = clear[41].hue
    assert b == pytest.approx(1) and r < b and engine.umbra_rad() / engine.ARCMIN == pytest.approx(41.1, abs=0.05)
    # It is the ozone that does it: orange, where it takes most, is weaker there than blue and than deep red.
    light = engine.light_at(CLEAR, 41 * engine.ARCMIN)
    assert engine.at_nm(light, 600) < engine.at_nm(light, 500) and engine.at_nm(light, 600) < engine.at_nm(light, 700)
    # The nearer the rim, the brighter.
    assert all(a.bright < b.bright for a, b in itertools.pairwise(clear[:74]))


def test_pinatubo_s_dust_makes_the_middle_60_times_darker(clear, dusty):
    assert f"{clear[0].bright / dusty[0].bright:.0f}" == "61"
    assert dusty[0].hue[0] == pytest.approx(1)


def test_clouds_over_4_km_all_round_leave_the_middle_black():
    assert f"{engine.height_for(engine.SUN_RAD):.1f}" == "4.0"
    assert engine.bright(engine.light_at(engine.Air(cloud_km=4.1), 0)) == 0
    assert engine.bright(engine.light_at(engine.Air(cloud_km=3.9), 0)) > 0
    # Closer to the rim light still comes over them, and over 12 km none reaches a central moon.
    assert engine.bright(engine.light_at(engine.Air(cloud_km=4.1), 20 * engine.ARCMIN)) > 0
    assert engine.moon_bright(engine.profile(engine.Air(cloud_km=12)), 0) == 0


def test_without_air_the_umbra_is_black_and_the_penumbra_is_not():
    airless = engine.profile(engine.Air(there=False))
    assert all(place.bright == 0 for place in airless[:42])
    assert airless[42].bright > 0 and airless[42].red == pytest.approx(airless[42].blue)
    assert engine.ring_light(engine.Air(there=False), 0, 0) == [0.0] * len(WAVELENGTHS_NM)


def test_an_eclipse_is_total_for_101_minutes_at_most_and_89_on_the_page():
    assert f"{60 * engine.total_h(0):.0f}" == "101" and f"{60 * engine.total_h(12):.0f}" == "89"
    assert engine.total_h(30) == 0
    assert f"{engine.speed_rad_h() / engine.ARCMIN:.1f}" == "30.5"
    assert f"{engine.MOON_RAD / engine.ARCMIN:.1f}" == "15.5" and f"{engine.SUN_RAD / engine.ARCMIN:.1f}" == "16.0"


def test_the_phases_follow_the_moon_out_of_the_shadow():
    phases = [engine.phase(engine.offset_rad(engine.Eclipse(hours=h))) for h in (0, 0.7, 0.8, 1.7, 1.9, 2.8, 2.9)]
    assert phases == ["total", "total", "partial", "partial", "penumbral", "penumbral", "out"]


def test_the_edge_s_pieces_summed_round_the_earth_are_the_light():
    """The ring's glow at every angle, summed round the edge, over the sun's solid angle: the light in the shadow."""
    eta, pieces = 20 * engine.ARCMIN, 720
    ring = 2 * sum(engine.ring_light(CLEAR, eta, (k + 0.5) * math.pi / pieces)[54] for k in range(pieces))
    share = ring * math.pi / pieces * engine.EARTH_KM / (engine.MOON_AWAY_KM**2 * math.pi * engine.SUN_RAD**2)
    assert share == pytest.approx(engine.light_at(CLEAR, eta)[54], rel=2e-2)


def test_the_sun_beside_a_bare_edge_is_the_lens_of_two_circles():
    edge = engine.lands_rad(0, False)
    assert engine.free_share(edge + engine.SUN_RAD, edge) == 1 and engine.free_share(edge - engine.SUN_RAD, edge) == 0
    n, inside = 400, 0
    for i, j in itertools.product(range(n), range(n)):
        x, y = (2 * (i + 0.5) / n - 1) * engine.SUN_RAD, (2 * (j + 0.5) / n - 1) * engine.SUN_RAD
        inside += x * x + y * y < engine.SUN_RAD**2 and math.hypot(edge + x, y) > edge
    assert engine.free_share(edge, edge) == pytest.approx(inside / (math.pi / 4 * n * n), abs=2e-3)


def test_the_engine_refuses_what_no_eclipse_can_be():
    with pytest.raises(ValueError, match=r"naught to 0\.5"):
        engine.Air(dust=-0.1)
    with pytest.raises(ValueError, match="15 km at most"):
        engine.Air(cloud_km=math.nan)
    with pytest.raises(ValueError, match="0 to 90 minutes"):
        engine.Eclipse(miss_arcmin=91)
    with pytest.raises(ValueError, match="four hours"):
        engine.Eclipse(hours=5)
    with pytest.raises(ValueError, match="between the ground and 80 km"):
        engine.air_masses(81)
    with pytest.raises(ValueError, match="3 degrees"):
        engine.light_at(CLEAR, 0.1)


def test_the_six_checks_hold_and_are_what_their_words_state():
    found = {r.key: r for r in results("redmoon")}
    assert list(found) == ["bend", "horizon", "height", "red", "airless", "deep"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, False, True]
    assert f"{found['bend'].measured:.3f}" == "1.135"
    assert f"{found['horizon'].measured:.1f}" == "70.7"
    assert f"{found['height'].measured:.2f}" == "3.65"
    assert f"{found['red'].measured:.2f}" == "10.22" and f"{10 ** (0.4 * 0.8):.0f}" == "2"
    # Green and blue lie further off Mallama's table B.1, 15.44 and 22.24, than red.
    middle = engine.light_at(CLEAR, 0)
    assert [f"{-2.5 * math.log10(engine.at_nm(middle, nm)):.1f}" for nm in (550, 450)] == ["13.4", "19.6"]
    said = " ".join(source.quote for source in found["red"].sources)
    assert "22.24 [Green] 15.44 [Red] 11.02" in said
    assert found["airless"].measured == 0
    assert f"{found['deep'].expected:.2f}" == "59.34" and f"{found['deep'].measured:.2f}" == "59.36"
    # The papers' own arithmetic: 70' is 1.17 degrees, 11 magnitudes some 20,000 times.
    assert f"{10 ** (0.4 * 11.02) / 1000:.0f}" == "26"
