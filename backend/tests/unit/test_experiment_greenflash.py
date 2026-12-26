"""The engine of the green flash against the physics its page states.

Every figure in the page's sentences is asserted here: the images 15″ apart, the green 1.0 s at the equator, 1.5 s at 47°,
3.6 s at 60° and 10.6 s at 65° at the solstice; the strip 0.22′ tall in the plain air and 0.90′ in the mirage, four times as
tall and no longer in the sky; the lift of 33′; the light left; the refusals and the checks. The ray against the air's own
integral and against Young's depths of haze.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import green_flash as engine
from staunlabor.domain.experiments import greenflash_figures, sky
from staunlabor.domain.experiments.colour import lamp

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
PLAIN = replace(PAGE, warm_k=0.0)


def test_the_page_starts_in_the_middle_of_europe_at_the_equinox_over_warm_water():
    assert (PAGE.latitude_deg, PAGE.season, PAGE.warm_k, PAGE.eye_m, PAGE.haze) == (47.0, "equinox", 1.0, 4.0, 0.02)


def test_the_green_is_left_for_a_second_and_a_half_and_its_image_stands_fifteen_seconds_of_arc_higher():
    f = greenflash_figures(PAGE)
    assert (f"{f.green_s:.1f}", f"{f.apart_arcsec:.0f}", f"{f.sinks_arcsec_s:.1f}") == ("1.5", "15", "10.2")
    assert f"{2 * engine.SEMI_ARCMIN * 60 / f.apart_arcsec:.0f}" == "125"  # "a hundred and twenty-fifth of the sun"
    assert f"{f.lift_arcmin:.0f}" == "33"


def test_the_flatter_the_sun_sinks_the_longer_the_green_lasts():
    def lasts(latitude: float, season: str = "equinox") -> str:
        return f"{greenflash_figures(replace(PAGE, latitude_deg=latitude, season=season)).green_s:.1f}"

    assert (lasts(0), lasts(47), lasts(60)) == ("1.0", "1.5", "2.0")
    assert (lasts(47, "solstice"), lasts(60, "solstice"), lasts(65, "solstice")) == ("1.9", "3.6", "10.6")


def test_the_mirage_makes_the_strip_four_times_as_tall_but_does_not_make_it_last():
    plain, mirage = greenflash_figures(PLAIN), greenflash_figures(PAGE)
    assert (f"{plain.strip_arcmin:.2f}", f"{mirage.strip_arcmin:.2f}") == ("0.22", "0.90")
    assert f"{mirage.strip_arcmin / plain.strip_arcmin:.1f}" == "4.2"
    assert (f"{plain.green_s:.1f}", f"{mirage.green_s:.1f}") == ("1.5", "1.5")
    assert (f"{plain.above_sea_arcmin:.1f}", f"{mirage.above_sea_arcmin:.1f}") == ("0.0", "3.5")
    assert (f"{plain.dip_arcmin:.1f}", f"{mirage.dip_arcmin:.1f}") == ("3.5", "5.9")
    assert f"{mirage.width_arcmin:.1f}" == "5.7"


def test_only_close_to_the_water_is_the_strip_taller_than_the_eye_can_make_out():
    assert greenflash_figures(replace(PAGE, eye_m=30.0)).strip_arcmin < 0.5
    assert greenflash_figures(PAGE).strip_arcmin < 1
    assert f"{greenflash_figures(replace(PAGE, eye_m=2.0)).strip_arcmin:.1f}" == "1.3"


def test_a_tenth_of_a_kelvin_draws_the_strip_out_almost_fully():
    assert f"{greenflash_figures(replace(PAGE, warm_k=0.1)).strip_arcmin:.2f}" == "0.80"


def test_the_air_bends_green_seven_tenths_of_a_percent_more_than_red():
    ratio = engine.refractivity(engine.GREEN_NM) / engine.refractivity(engine.RED_NM)
    assert f"{100 * (ratio - 1):.1f}" == "0.7"
    assert engine.refractivity(589.3) == pytest.approx(2.7710e-4, rel=5e-4)


def test_a_steep_ray_is_bent_as_flat_layers_would_bend_it():
    n = engine.refractivity(engine.RED_NM)
    r = engine.ray(60 * 60.0, 0.0, 4.0, n)
    assert r is not None
    # (n − 1)·cot 60° for flat layers, 33 seconds of arc; the round earth takes a thousandth off.
    assert r.refraction_arcmin == pytest.approx(math.degrees(n / math.tan(math.radians(60))) * 60, rel=3e-3)


def test_the_standard_air_lifts_the_horizon_by_33_minutes_and_its_haze_is_a_hundred_times_as_deep_as_straight_up():
    r = engine.ray(0.0, 0.0, 10.0, engine.refractivity(550))
    assert r is not None
    assert f"{r.refraction_arcmin:.0f}" == "33"
    # Young: "just over 100 times", and 3.2 at a depth of 0.03 straight up.
    assert 100 < r.haze_path < 112
    assert 0.03 * r.haze_path == pytest.approx(3.2, rel=0.04)


def test_finer_steps_change_nothing_the_page_shows(monkeypatch):
    coarse = greenflash_figures(PAGE)
    monkeypatch.setattr(engine, "FINENESS", 0.1)
    engine.sky_over.cache_clear()
    fine = greenflash_figures(PAGE)
    engine.sky_over.cache_clear()
    assert coarse.apart_arcsec == pytest.approx(fine.apart_arcsec, rel=1e-3)
    assert coarse.strip_arcmin == pytest.approx(fine.strip_arcmin, rel=2e-3)
    assert coarse.lift_arcmin == pytest.approx(fine.lift_arcmin, rel=1e-3)


def test_red_goes_first_and_blue_last():
    view = engine.sky_over(PAGE.warm_k, PAGE.eye_m)
    edges = [engine.edge_of(view, nm) for nm in (700, 650, 600, 550, 500, 450)]
    assert edges == sorted(edges, reverse=True)
    assert edges[2] == 0
    assert engine.seconds(PAGE, view, edges[0]) < 0 < engine.seconds(PAGE, view, edges[5])
    # 570 nm, from where the rest is green and no longer yellow, goes a quarter of the way in.
    assert f"{engine.seconds(PAGE, view, engine.edge_of(view, 570)):.1f}" == "0.4"


def test_what_is_left_is_first_yellow_then_green_then_blue():
    depth = greenflash_figures(PAGE).haze_depth
    sun = lamp(sky.SUN_K)
    seen = {nm: sky.hue(sun, engine.left_light(depth, nm)) for nm in (780, 600, 560, 480)}
    assert seen[780][0] > 2 * seen[780][1]
    assert seen[600][0] > 0.9 and seen[600][1] > 0.9
    assert seen[560][1] > 0.99 and seen[560][0] < 0.1
    assert seen[480][2] > 0.99
    last = sky.brightness(sun, engine.left_light(depth, 500)) / sky.brightness(sun, engine.left_light(depth, 780))
    assert last < 0.005  # "less than half a hundredth of the brightness as the green goes"


def test_the_whole_sun_takes_two_minutes_to_set_at_the_equator():
    # Young: "the full two minutes and some seconds required for even the fastest sunset".
    s = replace(PLAIN, latitude_deg=0.0)
    view = engine.sky_over(s.warm_k, s.eye_m)
    assert 120 < -engine.seconds(s, view, 2 * engine.SEMI_ARCMIN) < 135


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"latitude_deg": 66.0}, "0 to 65 degrees"),
        ({"warm_k": -1.0}, "0 to 2 K"),
        ({"eye_m": 1.0}, "2 to 30 m"),
        ({"haze": math.nan}, "0 to 0.1"),
        ({"season": "winter"}, "equinox or solstice"),
    ],
)
def test_what_the_page_cannot_show_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("greenflash")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"green_time": "0.93", "lift": "34.00", "dip": "3.51", "mirage_dip": "5.91", "sinks": "7.50"}
    assert {key: f"{checked[key].expected:.2f}" for key in said} == said
    assert f"{checked['green_time'].measured:.2f}" == "1.00"


def test_the_sums_written_out_beside_the_checks_come_out_as_written():
    arcmin = math.degrees(1.0) * 60.0
    plain = math.sqrt(2.0 * 4.0 * (5.0 / 6.0) / 6.4e6)
    mirage = math.sqrt(2.0 * 2.77e-4 / 289.15)
    assert (f"{plain:.5f}", f"{plain * arcmin:.2f}", f"{mirage * arcmin:.2f}") == ("0.00102", "3.51", "4.76")
    assert f"{math.hypot(3.51, 4.76):.2f}" == "5.91"
    # That the sun stands 50′ below the horizon changes its 7.5″ a second by less than a thousandth.
    down = math.radians(50.0 / 60.0)
    aslant = math.sqrt(math.cos(math.radians(60.0)) ** 2 - math.sin(down) ** 2) / math.cos(down)
    assert abs(aslant / 0.5 - 1.0) < 1e-3
