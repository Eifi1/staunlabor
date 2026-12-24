"""The deep sound channel's engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: the sound's speed at the
surface, at the axis and at the bottom; the ray of 8° and its lead; the limit, the share and
the gain at 1000 km; the whale near the surface; the cold sea; what the sources measured; the
drawn ray against the integral; the refusals; and the checks' words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sofar_channel as engine
from staunlabor.domain.experiments import whalesong_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
WHALE = replace(PAGE, source_m=30.0, launch_deg=0.0)
#: What the page says the sources have: the axis at mid-latitudes, m, and the zones, km (Discovery of Sound in the
#: Sea); tagged blue whales' calls came from above this depth, m (Lewis and others 2018).
AXIS_M, ZONES_KM, CALLS_M = (800, 1000), (50, 60), 30
#: Blue whales located (Širović and others 2007) and propagation models (Shabangu and others 2020), km.
LOCATED_KM, MODELLED_KM = 200, 1700
#: Heard Island 1991 (Munk and others 1994): the furthest way, km, its time, h, and the loss reckoned for one ray, dB.
FURTHEST_KM, HOURS, LOSS_DB = 18_000, 3.5, 135


def test_sound_is_slowest_between_the_warm_surface_and_the_pressed_deep():
    f = whalesong_figures(PAGE)
    speeds = [engine.speed(15.0, z) for z in (0.0, f.axis_m, engine.BOTTOM_M)]
    assert [f"{c:.0f}" for c in speeds] == ["1507", "1482", "1543"]
    assert f"{f.axis_m:.0f}" == "939"
    assert AXIS_M[0] < f.axis_m < AXIS_M[1]
    assert f.axis_m_s == speeds[1]
    # No depth is slower.
    assert all(engine.speed(15.0, 10.0 * k) >= f.axis_m_s for k in range(501))


def test_the_slope_is_the_speed_s_own():
    for warm in (2.0, 15.0, 30.0):
        for z in (5.0, 300.0, 1000.0, 4900.0):
            by_steps = (engine.speed(warm, z + 0.5) - engine.speed(warm, z - 0.5)) / 1.0
            assert math.isclose(engine.slope(warm, z), by_steps, rel_tol=1e-5)


def test_a_cold_sea_has_no_deep_channel_and_a_warm_one_a_deeper():
    assert whalesong_figures(replace(PAGE, surface_c=3.9)).axis_m == 0.0
    assert whalesong_figures(replace(PAGE, surface_c=4.0)).axis_m > 0.0
    axes = [whalesong_figures(replace(PAGE, surface_c=float(t))).axis_m for t in range(4, 31)]
    limits = [whalesong_figures(replace(PAGE, surface_c=float(t))).limit_deg for t in range(8, 30)]
    assert axes == sorted(axes) and limits == sorted(limits)
    cold = whalesong_figures(replace(PAGE, surface_c=2.0))
    assert (cold.share, cold.kept, cold.times, cold.full_km, cold.swing_km) == (0.0, False, None, None, None)
    # Every ray of the cold sea that does not strike the bottom comes up to the surface.
    assert engine.trace(replace(PAGE, surface_c=2.0), 5.0).end == "surface"


def test_the_ray_of_eight_degrees_swings_and_arrives_first():
    f = whalesong_figures(PAGE)
    assert f.kept and f.upper_m is not None and f.lower_m is not None
    assert (f"{f.upper_m:.0f}", f"{f.lower_m:.0f}", f"{f.swing_km:.0f}") == ("181", "2278", "49")
    assert f"{f.lead_s:.2f}" == "0.42"
    # The steeper the ray, the longer its way and the earlier it is there.
    leads = [whalesong_figures(replace(PAGE, launch_deg=a)).lead_s or 0.0 for a in (2.0, 4.0, 6.0, 8.0, 10.0)]
    assert leads == sorted(leads) and leads[0] > 0


def test_the_flattest_rays_stay_in_and_the_channel_holds_the_sound_together():
    f = whalesong_figures(PAGE)
    assert (f"{f.limit_deg:.1f}", f"{f.share:.0%}", f"{f.foot_m:.0f}", f.top_m) == ("10.4", "18%", "2897", 0.0)
    assert f.share == pytest.approx(math.sin(math.radians(f.limit_deg)))
    assert (f"{f.full_km:.0f}", f"{f.times:.0f}") == ("8", "125")
    assert engine.trace(PAGE, f.limit_deg - 0.1).end == "through"
    assert engine.trace(PAGE, f.limit_deg + 0.1).end == "surface"
    # Twice the way, twice the gain: half as strong instead of a quarter.
    assert whalesong_figures(replace(PAGE, range_km=2000.0)).times == pytest.approx(2 * (f.times or 0))
    # In a sea so warm that the bottom's speed is the lesser, the channel ends there.
    warm = whalesong_figures(replace(PAGE, surface_c=30.0))
    assert warm.foot_m == engine.BOTTOM_M and (warm.top_m or 0) > 0


def test_the_whale_near_the_surface_is_heard_again_after_fifty_two_kilometres():
    assert WHALE.source_m <= CALLS_M
    f = whalesong_figures(WHALE)
    assert (f"{f.limit_deg:.1f}", f"{f.share:.0%}", f"{f.swing_km:.1f}") == ("2.9", "5%", "52.5")
    assert ZONES_KM[0] < (f.swing_km or 0) < ZONES_KM[1]
    assert f.upper_m == pytest.approx(30.0)
    # Its rays dive through the whole channel's depth.
    assert (f.lower_m or 0) > 2700
    # A blue whale's tone of 25 Hz.
    assert 1500 / 25 == 60
    # The few rays from just above the channel's foot have not filled it yet 100 km away.
    assert whalesong_figures(replace(PAGE, source_m=2890.0, range_km=100.0)).times is None


def test_what_was_really_heard():
    assert LOCATED_KM < MODELLED_KM < FURTHEST_KM
    # The way round half the earth, slower than the page's channel: it began in cold water.
    assert 1400 < FURTHEST_KM / HOURS / 3.6 < engine.figures(PAGE).axis_m_s
    # 135 dB for one ray: some ten times better than over a sphere.
    sphere_db = 20 * math.log10(FURTHEST_KM * 1000)
    assert 9 < 10 ** ((sphere_db - LOSS_DB) / 10) < 11


def test_the_drawn_ray_is_the_integral_s():
    for setup in (PAGE, WHALE, replace(PAGE, launch_deg=-10.0)):
        f = whalesong_figures(setup)
        ray = engine.trace(setup, setup.launch_deg)
        assert ray.end == "through" and ray.xs_km[-1] >= engine.DRAWN_KM
        assert min(ray.zs_m) == pytest.approx(f.upper_m, abs=0.5)
        assert max(ray.zs_m) == pytest.approx(f.lower_m, abs=0.5)
        # Back at the depth it came from, at the same angle, after one swing.
        k = next(i for i, x in enumerate(ray.xs_km) if x >= (f.swing_km or 0))
        part = ((f.swing_km or 0) - ray.xs_km[k - 1]) / (ray.xs_km[k] - ray.xs_km[k - 1])
        depth = ray.zs_m[k - 1] + part * (ray.zs_m[k] - ray.zs_m[k - 1])
        assert depth == pytest.approx(setup.source_m, abs=0.5)
    # The drawing's round is long enough for the sound to cross it.
    assert 100 < engine.trace(PAGE, 0.0).ts_s[-1] < 104


def test_a_ray_that_touches_an_edge_ends_on_it():
    down, up = engine.trace(PAGE, 12.0), engine.trace(PAGE, -12.0)
    assert (down.end, f"{down.xs_km[-1]:.0f}") == ("surface", "47")
    assert (up.end, f"{up.xs_km[-1]:.0f}") == ("surface", "6")
    assert down.zs_m[-1] == pytest.approx(0.0, abs=1e-9)
    deep = engine.trace(replace(PAGE, source_m=30.0), 14.0)
    assert deep.end == "bottom" and deep.zs_m[-1] == pytest.approx(engine.BOTTOM_M)


def test_a_level_ray_at_the_axis_runs_straight_and_one_from_too_deep_is_lost():
    axis_m = engine.axis(15.0)
    level = whalesong_figures(replace(PAGE, source_m=axis_m, launch_deg=0.0))
    assert level.kept and level.swing_km is None and level.lead_s is None
    deep = whalesong_figures(replace(PAGE, source_m=4000.0))
    assert deep.share == 0.0 and not deep.kept and deep.foot_m is None


def test_refusals():
    for change in ({"surface_c": 1.9}, {"surface_c": 30.1}, {"source_m": 9.0}, {"source_m": 4001.0}):
        with pytest.raises(ValueError, match="is"):
            replace(PAGE, **change)
    for change in ({"launch_deg": 15.5}, {"range_km": 99.0}, {"range_km": math.nan}):
        with pytest.raises(ValueError, match="is"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="-15 to 15 degrees"):
        engine.trace(PAGE, 16.0)


def test_the_checks_hold_and_say_what_the_page_says():
    shown = {r.key: r for r in results("whalesong")}
    assert all(r.deviation <= r.tolerance for r in shown.values())
    assert {key for key, r in shown.items() if r.derived} == {"limit", "gain"}
    words = {key: f"{shown[key].measured:.1f}" for key in ("zone", "heard", "limit")}
    assert words == {"zone": "52.5", "heard": "140.6", "limit": "10.4"}
    assert f"{shown['heard'].expected:.1f}" == "139.2"
    assert (f"{shown['axis'].measured:.0f}", f"{shown['gain'].measured:.0f}") == ("939", "125")
    # The two speeds of the limit's step.
    assert (f"{engine.speed(15.0, 1000.0):.1f}", f"{engine.speed(15.0, 0.0):.1f}") == ("1481.9", "1506.7")
