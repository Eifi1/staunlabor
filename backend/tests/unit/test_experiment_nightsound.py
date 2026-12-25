"""The engine of the voices across the lake against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: a kelvin on ten metres, 0.59 m/s and an arc of 5.8 km;
the shadow over warm water from 271 m on, 29 m high at 800 m; six ways over a cool lake, the rays flatter than 3.1°, a
twentieth of the voice, 6.3 dB; the ray that sets out level, 9.4 m up after 300 m, and the wave's upper edge half a metre
ahead; the wind that undoes a kelvin; the rays held to Snell's law by an integration of its own; the ways against the
shadow's edge; the refusals; the checks held to their words.
"""

from __future__ import annotations

import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.nightsound import CASES
from staunlabor.domain.experiments import sound_refraction as lake

pytestmark = pytest.mark.unit

NIGHT = lake.Setup()
NOON = lake.Setup(warmer_k=-1.0)
EVEN = lake.Setup(warmer_k=0.0)


def test_a_kelvin_on_ten_metres_is_0_59_m_a_second_and_an_arc_of_5_8_km():
    assert (NIGHT.warmer_k, NIGHT.wind_m_s, NIGHT.distance_m, NIGHT.ear_m) == (1.0, 0.0, 800.0, 1.6)
    assert lake.LAYER_M == 10.0 and lake.MOUTH_M == 1.6 and lake.WATER_C == 15.0
    assert f"{lake.speed(15.0):.1f} {lake.speed(16.0):.1f}" == "340.3 340.9"
    assert f"{lake.speed(16.0) - lake.speed(15.0):.2f} {lake.speed(15.0) - lake.speed(14.0):.2f}" == "0.59 0.59"
    for setup in (NIGHT, NOON):
        radius = lake.figures(setup).radius_m
        assert radius is not None and f"{radius / 1000:.1f}" == "5.8"
    assert lake.figures(EVEN).radius_m is None
    # The way over the lake takes a little more than two seconds; a deep voice's wave is 1.7 m long.
    assert f"{800 / lake.speed(15.0):.1f}" == "2.4"
    assert f"{lake.speed(15.0) / 200:.1f}" == "1.7"


def test_over_warm_water_the_shadow_begins_at_271_m_and_is_29_m_high_on_the_far_shore():
    f = lake.figures(NOON)
    assert f.shadow_m is not None and f.climb_m is not None
    assert f"{f.shadow_m:.0f} {f.climb_m:.0f} {f.ways}" == "271 29 0"
    assert f.limit_deg is None and f.gain_db is None
    # Before the edge two ways, and nothing to climb out of.
    near = lake.figures(lake.Setup(warmer_k=-1.0, distance_m=270.0))
    assert near.ways == 2 and near.climb_m is None
    # Exactly at the edge's height a ray comes: just above it two, just below it none.
    s = lake.Setup(warmer_k=-1.0, distance_m=400.0)
    edge = lake.figures(s).climb_m
    assert edge is not None and 5 < edge < 9
    assert len(lake.ways(lake.Setup(-1.0, 0.0, 400.0, edge + 0.05))) == 2
    assert lake.ways(lake.Setup(-1.0, 0.0, 400.0, edge - 0.05)) == []


def test_over_a_cool_lake_six_rays_meet_the_ear_and_the_voice_gains_6_3_db():
    f = lake.figures(NIGHT)
    assert f.shadow_m is None and f.climb_m is None and f.ways == 6
    assert f.limit_deg is not None and f.gain_db is not None
    assert f"{f.limit_deg:.1f} {f.gain_db:.1f}" == "3.1 6.3"
    # A twentieth of the voice stays in the layer.
    assert f"{math.sin(math.radians(f.limit_deg)):.2f}" == "0.05"
    # Four times as strong and a bit: V = 4.3, which is the 6.3 dB.
    assert f"{10 ** (f.gain_db / 10):.1f}" == "4.3"
    assert (lake.SLOPES, lake.HALVINGS) == (1200, 50)
    assert lake.figures(EVEN).ways == 2 and lake.figures(EVEN).gain_db is None
    # Too near for a gain: the layer is filled from 186 m on.
    assert lake.gain_db(lake.gradient(NIGHT), 185.0) is None
    assert lake.gain_db(lake.gradient(NIGHT), 186.0) is not None
    # Every one of the six meets the ear, and all stay below the limit.
    g = lake.gradient(NIGHT)
    for angle in lake.ways(NIGHT):
        assert lake.height_at(lake.arcs(g, 1.6, angle, 800.0), 800.0) == pytest.approx(1.6, abs=1e-6)
        assert abs(math.degrees(angle)) < f.limit_deg


def test_a_level_ray_is_9_4_m_up_after_300_m_and_the_wave_s_upper_edge_half_a_metre_ahead():
    assert f"{lake.flat_ray(NOON, 300.0):.1f}" == "9.4" and f"{lake.flat_ray(NOON, 300.0) - 1.6:.1f}" == "7.8"
    assert lake.flat_ray(EVEN, 300.0) == 1.6
    # Over a cool lake it touches the water after 136 m.
    chain = lake.arcs(lake.gradient(NIGHT), 1.6, 0.0, 300.0)
    assert f"{chain[1].x:.0f}" == "136" and chain[1].z == 0.0
    ahead = lake.figures(lake.Setup(distance_m=300.0)).lead_m
    behind = lake.figures(lake.Setup(warmer_k=-1.0, distance_m=300.0)).lead_m
    assert f"{ahead:.2f} {behind:.2f}" == "0.52 -0.52"
    # The wave leans by as much as the ray has turned: 3 degrees.
    turned = math.degrees(math.asin(-chain[0].fall * 300))
    assert f"{abs(turned):.1f} {math.degrees(math.atan(ahead / 10)):.1f}" == "3.0 3.0"


def test_a_breath_of_wind_undoes_a_kelvin():
    calm = lake.speed(16.0) - lake.speed(15.0)
    assert abs(lake.gradient(lake.Setup(wind_m_s=-calm))) < 1e-12
    # Against 3 m/s the warm layer no longer helps: a shadow from 134 m on. With it, noon turns into night.
    against = lake.figures(lake.Setup(wind_m_s=-3.0))
    assert against.shadow_m is not None and f"{against.shadow_m:.0f}" == "134" and against.ways == 0
    along = lake.figures(lake.Setup(warmer_k=-1.0, wind_m_s=3.0))
    assert along.shadow_m is None and along.ways >= 2 and along.gain_db is not None


def test_the_arcs_are_snell_s_law_step_by_step():
    """Along x ``dz = tan θ dx`` and, with ``cos θ/c`` kept, ``dθ = −g/c dx``; the water is a mirror."""
    c0 = lake.speed(15.0)
    for setup, degrees in ((NIGHT, 2.0), (NIGHT, -2.5), (NOON, 0.0), (NOON, -0.5), (NIGHT, 5.0)):
        g, angle, z = lake.gradient(setup), math.radians(degrees), 1.6
        step = 0.01
        for _ in range(60_000):
            inside = z < 10.0
            bend = -g / (c0 + g * z) if inside else 0.0
            middle = angle + bend * step / 2
            z += math.tan(middle) * step
            angle += bend * step
            if z < 0:
                z, angle = -z, -angle
        chain = lake.arcs(g, 1.6, math.radians(degrees), 600.0)
        assert lake.height_at(chain, 600.0) == pytest.approx(z, abs=0.02)


def test_a_ray_comes_exactly_where_there_is_no_shadow():
    draw = random.Random(4)
    for _ in range(80):
        s = lake.Setup(
            draw.uniform(-3, 3), draw.choice((0.0, draw.uniform(-5, 5))), draw.uniform(100, 1500), draw.uniform(0.5, 9)
        )
        f = lake.figures(s)
        if f.shadow_m is None:
            assert f.ways >= 2 and f.ways % 2 == 0
        else:
            assert f.ways == (2 if s.distance_m < f.shadow_m else 0)
            assert (f.climb_m is None) == (s.distance_m <= f.shadow_m)
            assert f.climb_m is None or f.climb_m > s.ear_m


def test_the_engine_refuses_what_no_lake_has():
    with pytest.raises(ValueError, match="K warmer"):
        lake.Setup(warmer_k=3.1)
    with pytest.raises(ValueError, match="m/s"):
        lake.Setup(wind_m_s=math.nan)
    with pytest.raises(ValueError, match="m away"):
        lake.Setup(distance_m=99.0)
    with pytest.raises(ValueError, match="m up"):
        lake.Setup(ear_m=9.5)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("nightsound")}
    assert list(found) == ["shadow", "shear", "even", "limit", "climb", "gain"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['shadow'].expected:.1f} {found['shadow'].measured:.1f}" == "271.6 271.5"
    assert f"{1000 * found['shadow'].deviation:.1f}" == "0.4"
    assert f"{found['shear'].measured:.1f}" == "4.4"
    assert (
        f"{found['limit'].expected:.2f} {found['climb'].expected:.1f} {found['gain'].expected:.1f}" == "3.09 29.2 6.3"
    )


def test_klug_s_evening_was_about_10_db_louder_at_825_m():
    quote = next(c for c in CASES if c.key == "gain").sources[1].quote
    # The bang came in many knocks over more than 10 ms; Klug's two measurements are of one November afternoon.
    assert "825 m" in quote and "increased about 10 dB" in quote


def test_the_level_ray_at_the_listener_s_distance_is_the_trick_s():
    assert f"{lake.figures(lake.Setup(warmer_k=-1.0, distance_m=300.0)).flat_m:.1f}" == "9.4"
