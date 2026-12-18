"""The mirror's hot spot: the engine against the mirror equation, the étendue and
every figure the page's words state.

The page's exhibit, a mirror 1.2 m across with a focal length of 1 m and 90 %
reflectance, a 250 W lamp with a 125 mm face 3 m before it, the hand starting
in the focus: the lamp's 36.6 W/sr and 2983 W/(m²·sr); its image 1.5 m out,
6.25 cm across; 1163 W/m² there, sin²θ = 0.138; the whole mirror aglow from 1.43
to 1.58 m, 1269 W/m² at 1.43 m, as near as 17 cm before the lamp; 32.8 W/m² in
the focus wherever the lamp stands, as if it stood 1.06 m away; the ceiling
8434 W/m²; the trick's four lamps; the sun's 15.45 MW/(m²·sr), 48.55 and
11.6 MW/m², 5181 times the lamp; the black card's 91 and 96 °C and the sun's
2900; the skin's lines; the refusals; and the checks with the figures their
words state.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import concave_heat as heat
from staunlabor.domain.experiments import hotspot_figures

pytestmark = pytest.mark.unit

MIRROR = heat.Mirror()
LAMP = heat.Lamp()
LIGHT = heat.lamp_light(LAMP)


def _scan_hottest(mirror: heat.Mirror, light: heat.Light, lo: float, hi: float, n: int = 200_000) -> float:
    """The hottest point along the line, found by trying every point a hair apart."""
    zs = [lo + (hi - lo) * i / n for i in range(n + 1)]
    return max(zs, key=lambda z: heat.irradiance_w_m2(mirror, light, z))


def test_the_page_starts_with_the_lamp_3_m_before_a_1_2_m_mirror_and_the_hand_in_the_focus():
    assert (MIRROR.diameter_m, MIRROR.focal_m, MIRROR.reflectance) == (1.2, 1.0, 0.9)
    assert (LAMP.power_w, LAMP.face_m, LAMP.distance_m) == (250.0, 0.125, 3.0)
    assert (heat.START_SOURCE, heat.START_HAND_M) == ("lamp", 1.0)
    assert (heat.NEAREST_HAND_M, heat.FARTHEST_HAND_M, heat.NEAREST_LAMP_M, heat.FARTHEST_LAMP_M) == (0.1, 6, 0.3, 6)


def test_the_lamp_radiates_92_percent_6_of_it_visible_doubled_in_front_36_6_w_sr_2983_radiance():
    assert (heat.RADIANT_SHARE, heat.VISIBLE_SHARE, heat.REFLECTOR_GAIN) == (0.92, 0.06, 2.0)
    assert f"{heat.lamp_intensity_w_sr(LAMP):.1f}" == "36.6"
    assert heat.lamp_intensity_w_sr(LAMP) == pytest.approx(2 * 0.92 * 250 / (4 * math.pi))
    assert f"{heat.lamp_radiance(LAMP):.0f}" == "2983"
    assert LIGHT.half_angle == pytest.approx(0.125 / 2 / 3)


def test_the_mirror_equation_puts_the_image_1_5_m_out_half_as_large_and_none_inside_the_focus():
    assert heat.image_m(1.0, 3.0) == pytest.approx(1.5)
    f = hotspot_figures(MIRROR, LAMP, "lamp", 1.0)
    assert f.image_m == pytest.approx(1.5) and f.magnification == pytest.approx(0.5)
    assert f"{100 * f.spot_m:.2f}" == "6.25"
    assert heat.image_m(1.0, 1.0) is None and heat.image_m(1.0, 0.5) is None
    for g in (1.2, 2.0, 7.0, 100.0):
        b = heat.image_m(1.0, g)
        assert 1 / g + 1 / b == pytest.approx(1.0)
    # The lamp at the centre of curvature: its image there too, as large.
    assert heat.image_m(1.0, 2.0) == pytest.approx(2.0)
    assert hotspot_figures(MIRROR, heat.Lamp(distance_m=0.8), "lamp", 1.0).image_m is None


def test_in_the_image_the_whole_mirror_glows_and_the_hand_gets_1163_w_m2_a_little_more_than_the_noon_sun():
    b = heat.image_m(1.0, 3.0)
    assert heat.lit_radius_m(MIRROR, LIGHT, b) == 0.6
    assert f"{0.36 / (0.36 + 2.25):.3f}" == "0.138" and f"{math.pi * 0.36 / 2.61:.3f}" == "0.433"
    e = heat.irradiance_w_m2(MIRROR, LIGHT, b)
    assert f"{e:.0f}" == "1163" and e == pytest.approx(0.9 * heat.lamp_radiance(LAMP) * math.pi * 0.36 / 2.61)
    assert heat.SUN_W_M2 == 1050.0 and e > heat.SUN_W_M2
    assert hotspot_figures(MIRROR, LAMP, "lamp", 1.5).lit == 1.0


def test_the_glow_is_the_disc_whose_rays_through_the_hand_pass_through_the_image():
    b, half = 1.5, 0.125 * 1.5 / 3 / 2
    for z in (0.3, 0.8, 1.0, 1.3, 1.7, 2.5, 4.0):
        rho = heat.lit_radius_m(MIRROR, LIGHT, z)
        if rho < 0.6:
            # The ray from the disc's edge through the hand meets the image's plane at the image's edge.
            assert abs(rho * (1 - b / z)) == pytest.approx(half)
        # Every ray from inside the disc through the hand passes within the image.
        assert abs(0.999 * rho * (1 - b / z)) <= half + 1e-12


def test_in_the_focus_a_6_25_cm_disc_glows_32_8_w_m2_wherever_the_lamp_stands_as_if_1_06_m_away():
    assert f"{100 * heat.lit_radius_m(MIRROR, LIGHT, 1.0):.2f}" == "6.25"
    f = hotspot_figures(MIRROR, LAMP, "lamp", 1.0)
    assert f"{f.focus_w_m2:.1f}" == "32.8" and f.hand_w_m2 == f.focus_w_m2
    assert f"{f.equivalent_m:.2f}" == "1.06"
    for g in (0.4, 0.8, 1.5, 2.0, 6.0, 50.0):
        assert hotspot_figures(MIRROR, heat.Lamp(distance_m=g), "lamp", 1.0).focus_w_m2 == pytest.approx(f.focus_w_m2)
    # The share of the mirror aglow at the start: 1.1 %, less than the noon sun.
    assert f"{100 * f.lit:.1f}" == "1.1" and f.suns < 1 and f.level == 0


def test_the_whole_mirror_glows_from_1_43_to_1_58_m_hottest_at_1_43_m_with_1269_w_m2_as_17_cm_before_the_lamp():
    zone = heat.hot_zone_m(MIRROR, LIGHT)
    assert zone is not None and f"{zone[0]:.2f}" == "1.43" and f"{zone[1]:.2f}" == "1.58"
    assert zone[0] < heat.image_m(1.0, 3.0) < zone[1]
    hottest = heat.hottest_m(MIRROR, LIGHT)
    assert hottest == zone[0]
    assert _scan_hottest(MIRROR, LIGHT, 0.1, 6.0) == pytest.approx(hottest, abs=1e-4)
    f = hotspot_figures(MIRROR, LAMP, "lamp", hottest)
    assert f"{f.hand_w_m2:.0f}" == "1269" and f.hottest_w_m2 == f.hand_w_m2
    assert f"{100 * f.equivalent_m:.0f}" == "17"
    assert heat.lamp_intensity_w_sr(LAMP) / f.equivalent_m**2 == pytest.approx(f.hand_w_m2)
    # The zone's ends are where the glowing disc first and last fills the mirror.
    assert heat.lit_radius_m(MIRROR, LIGHT, zone[0] * 0.999) < 0.6 < heat.lit_radius_m(MIRROR, LIGHT, zone[0]) + 1e-12
    assert heat.lit_radius_m(MIRROR, LIGHT, zone[1] * 1.001) < 0.6


def test_outside_the_zone_the_light_is_r_l_pi_beta2_over_beta2_plus_1_minus_kappa_z_squared():
    k, beta = heat.vergence(1.0, 3.0), LIGHT.half_angle
    for z in (0.2, 0.7, 1.0, 1.3, 1.7, 3.0, 6.0):
        e = 0.9 * heat.lamp_radiance(LAMP) * math.pi * beta**2 / (beta**2 + (1 - k * z) ** 2)
        assert heat.irradiance_w_m2(MIRROR, LIGHT, z) == pytest.approx(e)


def test_no_mirror_sends_more_than_8434_w_m2_with_this_lamp():
    ceiling = heat.ceiling_w_m2(MIRROR, LIGHT)
    assert f"{ceiling:.0f}" == "8434"
    for d in (0.3, 1.2, 2.0):
        for g in (1.2, 3.0, 6.0, 1000.0):
            light = heat.lamp_light(heat.Lamp(distance_m=g))
            mirror = heat.Mirror(diameter_m=d)
            assert all(heat.irradiance_w_m2(mirror, light, z / 10) < ceiling for z in range(1, 61))


def test_the_trick_s_four_lamps_peak_nearer_the_focus_and_higher_the_further_they_stand():
    found = []
    for g, image, hot, e in ((1.5, "3", "2.48", "465"), (2.0, "2", "1.81", "834"), (3.0, "1.5", "1.43", "1269")):
        f = hotspot_figures(MIRROR, heat.Lamp(distance_m=g), "lamp", 1.0)
        assert f"{f.image_m:g}" == image and f"{f.hottest_m:.2f}" == hot and f"{f.hottest_w_m2:.0f}" == e
        found.append(f.hottest_w_m2)
    f = hotspot_figures(MIRROR, heat.Lamp(distance_m=6.0), "lamp", 1.0)
    assert f"{f.image_m:.1f}" == "1.2" and f"{f.hottest_m:.2f}" == "1.18" and f"{f.hottest_w_m2:.0f}" == "1743"
    found.append(f.hottest_w_m2)
    assert found == sorted(found), "hotter the further the lamp"


def test_the_sun_half_a_degree_across_has_15_45_mw_radiance_5181_times_the_lamp_s():
    assert (heat.SUN_RADIUS_M, heat.AU_M) == (6.957e8, 1.495978707e11)
    alpha = math.asin(heat.SUN_RADIUS_M / heat.AU_M)
    assert f"{2 * math.degrees(alpha):.4f}" == "0.5329"
    sun = heat.sun_light()
    assert f"{sun.radiance_w_m2_sr / 1e6:.2f}" == "15.45"
    assert f"{sun.radiance_w_m2_sr / heat.lamp_radiance(LAMP):.0f}" == "5181"
    assert f"{math.pi * sun.radiance_w_m2_sr / 1e6:.2f}" == "48.55"
    f = hotspot_figures(MIRROR, LAMP, "sun", 1.0)
    assert f.image_m == pytest.approx(1.0) and f.equivalent_m is None
    assert f"{f.focus_w_m2 / 1e6:.1f}" == "11.6" and f.level == 5
    assert f"{f.ceiling_w_m2 / 1e6:.2f}" == "43.70"
    assert f"{100 * f.spot_m:.2f}" == "0.93"


def test_a_black_card_gets_at_most_91_c_in_the_image_96_at_the_hottest_and_over_2900_with_the_sun():
    assert heat.SIGMA == 5.670374419e-8 and heat.ROOM_K == 293.15
    assert heat.card_k(0.0) == pytest.approx(293.15)
    at_image = hotspot_figures(MIRROR, LAMP, "lamp", 1.5)
    assert f"{at_image.card_c:.0f}" == "91" and f"{at_image.card_c + 273.15:.2f}" == "364.45"
    assert f"{at_image.hottest_card_c:.0f}" == "96"
    t = heat.card_k(at_image.hand_w_m2)
    assert 2 * heat.SIGMA * (t**4 - heat.ROOM_K**4) == pytest.approx(at_image.hand_w_m2)
    sun = hotspot_figures(MIRROR, LAMP, "sun", 1.0)
    assert sun.card_c > 2900 and sun.hottest_card_c > 2900


def test_the_skin_s_lines_are_the_table_s_from_burns_after_long_to_sudden_pain():
    assert heat.SKIN_W_M2 == (2500.0, 4500.0, 6400.0, 10400.0, 16000.0)
    assert [heat.skin_level(e) for e in (0, 2499.9, 2500, 4500, 6400, 10400, 16000, 1e7)] == [0, 0, 1, 2, 3, 4, 5, 5]
    # A bigger mirror sends more than the noon sun's: 2 m across, 2707 W/m², past the first line.
    big = hotspot_figures(heat.Mirror(diameter_m=2.0), LAMP, "lamp", 1.0)
    assert f"{big.hottest_w_m2:.0f}" == "2707" and heat.skin_level(big.hottest_w_m2) == 1


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match=r"0\.2 to 5 m"):
        heat.Mirror(focal_m=0.1)
    with pytest.raises(ValueError, match="twice its focal length"):
        heat.Mirror(diameter_m=2.5)
    with pytest.raises(ValueError, match="more than nothing"):
        heat.Mirror(reflectance=0.0)
    with pytest.raises(ValueError, match="10 to 2000 W"):
        heat.Lamp(power_w=5.0)
    with pytest.raises(ValueError, match="1 to 50 cm"):
        heat.Lamp(face_m=0.6)
    with pytest.raises(ValueError, match="its face's width"):
        heat.Lamp(distance_m=0.1)
    with pytest.raises(ValueError, match="lamp's or the sun's"):
        hotspot_figures(MIRROR, LAMP, "moon", 1.0)
    with pytest.raises(ValueError, match="in front of the mirror"):
        heat.irradiance_w_m2(MIRROR, LIGHT, 0.0)
    with pytest.raises(ValueError, match="naught or more"):
        heat.card_k(-1.0)
    with pytest.raises(ValueError, match="naught or more"):
        heat.equivalent_m(LAMP, math.nan)
    assert heat.equivalent_m(LAMP, 0.0) is None


def test_the_six_checks_hold():
    found = results("hotspot")
    assert [r.key for r in found] == ["image", "spot", "image_light", "focus", "sun_limit", "card"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("hotspot")}
    assert f"{found['image'].expected:.1f}" == "1.5"
    assert f"{100 * found['spot'].expected:.2f}" == "6.25" and f"{1000 * found['spot'].expected:.1f}" == "62.5"
    assert f"{found['image_light'].expected:.0f}" == "1163"
    assert f"{found['focus'].expected:.1f}" == "32.8"
    # The rays through the focus: the image's radius 3.125 cm, the disc's 6.25 cm.
    assert f"{100 * 0.125 * 1.5 / 3 / 2:.3f}" == "3.125"
    assert f"{found['sun_limit'].expected / 1e6:.2f}" == "43.65"
    assert (
        f"{found['sun_limit'].measured / 1e6:.2f}" == "43.70" and f"{found['sun_limit'].measured / 1e6:.1f}" == "43.7"
    )
    assert f"{100 * found['sun_limit'].deviation:.1f}" == "0.1" and found["sun_limit"].tolerance == 2e-3
    assert f"{1050 / heat.sun_solid_angle_sr() / 1e6:.1f}" == "15.5" and f"{48.5 / math.pi:.1f}" == "15.4"
    assert f"{found['card'].expected:.1f}" == "91.3"
    assert found["image"].setting == {"source": "lamp", "diameter_m": 1.2, "hand_m": 1.5, "distance_m": 3.0}
    assert found["focus"].setting["hand_m"] == 1.0
    assert found["sun_limit"].setting == {"source": "sun", "diameter_m": 1.2, "hand_m": 1.0}
