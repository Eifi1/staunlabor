"""The magnet that turns light: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's coil,
3000 turns over 30 cm, 2.5 cm inside, at 10 A 30,000 ampere-turns, 124 mT in its
middle against a long coil's 126 mT, 0.0347 T·m summed over the 30 cm column of
water, 92 % of μ₀NI, 116 mT on average; Turvey's 3.98 µrad/A, 3.17 rad/(T·m) at
643.3 nm, 3.81 at 589, 4.40 at 550, 6.71 at 450 nm; water turning green light by
8.7°, blue by 13.3°, red by 6.2°, 2.2 times as much; 2.1 % of white light through
crossed filters, 1.7 % of sodium yellow; darkest again at 98.2° with 0.05 % left,
sodium at 97.6° dark; reversed, −8.7° and dark at 81.8°; 5° short of dark 0.8 %,
5.3 % with the current, 0.4 % reversed; the heavy glass six times, 52.5°, the
flint 24.5°; the garnet against the current, 2 cm turning by −26.3°, −45.1° and
−17.4°, 17.7 % through crossed filters, 130.6 rad/(T·m) at 633 nm; there and back
17.5°; an isolator's 6.0 mm in 1 T; Δn 8.3·10⁻⁸; the field's sum against the
formula sliced, and Ampère's μ₀NI far along the axis; the darkest setting's
closed form against a search; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import faraday_figures
from staunlabor.domain.experiments import faraday_rotation as f
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, matching

pytestmark = pytest.mark.unit

ON = f.Setup(current_a=10.0)


def test_the_page_starts_with_water_filling_the_coil_between_crossed_filters_switched_off():
    start = f.Setup()
    assert start.sample == "water" and start.length_m == 0.30 and start.analyser_deg == 90.0
    assert start.light == "white" and start.passes == 1 and start.current_a == 0.0
    assert f.START_CURRENT_A == 10.0 and f.START_ON is False
    shown = faraday_figures(start)
    # No current, crossed: dark, and the dark setting is the crossed one.
    assert shown.brightness < 1e-30 and shown.rotation_deg == 0.0
    assert shown.dark_deg == pytest.approx(90.0, abs=1e-12)


def test_the_coil_gives_124_mt_in_its_middle_a_long_coil_s_formula_126():
    assert f.COIL_TURNS == 3000 and f.COIL_LENGTH_M == 0.30 and f.COIL_RADIUS_M == 0.025
    shown = faraday_figures(ON)
    assert f"{shown.ampere_turns:.0f}" == "30000"
    assert f"{1000 * shown.centre_t:.0f}" == "124" and f"{1000 * shown.long_t:.0f}" == "126"
    assert f"{100 * (shown.long_t / shown.centre_t - 1):.1f}" == "1.4"
    assert f"{shown.integral_t_m:.4f}" == "0.0347" and f"{1000 * shown.mean_t:.0f}" == "116"
    assert f"{f.MU0 * 30_000:.4f}" == "0.0377"
    assert f"{100 * shown.integral_t_m / (f.MU0 * 30_000):.0f}" == "92"


def test_the_field_s_sum_is_the_formula_s_sliced_and_ampere_s_far_along_the_axis():
    slices = 40_000
    step = 0.30 / slices
    summed = sum(f.axis_field_t(10.0, -0.15 + (k + 0.5) * step) for k in range(slices)) * step
    assert f.field_integral_t_m(10.0, 0.30) == pytest.approx(summed, rel=1e-9)
    # Piece by piece the sums add up, and the field is the same either side of the middle.
    assert f.field_path_t_m(10.0, -0.15, 0.0) == pytest.approx(f.field_integral_t_m(10.0, 0.30) / 2, rel=1e-12)
    assert f.axis_field_t(10.0, 0.1) == pytest.approx(f.axis_field_t(10.0, -0.1), rel=1e-12)
    # Along the whole axis the field sums to μ₀NI, Ampère's law.
    assert f.field_path_t_m(10.0, -1e4, 1e4) == pytest.approx(f.MU0 * 30_000, rel=1e-6)
    # Deep in a long coil the field is μ₀NI/l; the page's 2.5 cm radius keeps it 1.4 % under.
    assert f.axis_field_t(10.0, 0.0) == pytest.approx(f.MU0 * 30_000 / math.sqrt(0.30**2 + 4 * 0.025**2), rel=1e-12)


def test_water_turns_by_turvey_s_3_98_microradians_an_ampere_less_the_redder_the_light():
    assert f.WATER_RAD_A == 3.98e-6 and f.WATER_NM == 643.3 and f.WATER_POWER == 2.1
    v = {nm: f.verdet_rad_t_m("water", nm) for nm in (643.3, 589.0, 550.0, 450.0)}
    assert [f"{v[nm]:.2f}" for nm in (643.3, 589.0, 550.0, 450.0)] == ["3.17", "3.81", "4.40", "6.71"]
    assert v[643.3] * f.MU0 == pytest.approx(3.98e-6, rel=1e-12)
    assert v[450.0] / v[643.3] == pytest.approx((643.3 / 450) ** 2.1, rel=1e-12)


def test_water_filling_the_coil_at_10_a_turns_green_by_8_7_blue_by_13_3_red_by_6_2_degrees():
    shown = faraday_figures(ON)
    assert f"{shown.green_deg:.1f}" == "8.7" and f"{shown.blue_deg:.1f}" == "13.3" and f"{shown.red_deg:.1f}" == "6.2"
    assert shown.rotation_deg == shown.green_deg and shown.shown_nm == 550.0
    assert f"{shown.blue_deg / shown.red_deg:.1f}" == "2.2"
    # The turn is V times the field summed: in proportion to the current.
    half = faraday_figures(f.Setup(current_a=5.0))
    assert half.green_deg == pytest.approx(shown.green_deg / 2, rel=1e-12)
    sodium = faraday_figures(f.Setup(current_a=10.0, light="line", nm=589.0))
    assert f"{sodium.rotation_deg:.1f}" == "7.6"
    assert f"{faraday_figures(f.Setup(current_a=10.0, light='line', nm=643.3)).rotation_deg:.1f}" == "6.3"


def test_crossed_filters_let_2_1_percent_of_white_light_through_bluish_and_1_7_of_sodium_yellow():
    shown = faraday_figures(ON)
    assert f"{100 * shown.brightness:.1f}" == "2.1"
    r, g, b = f.seen_rgb(ON)
    assert b > g > r, "blue turns most, so blue comes through most"
    assert shown.rgb == (r, g, b)
    sodium = faraday_figures(f.Setup(current_a=10.0, light="line", nm=589.0))
    assert f"{100 * sodium.brightness:.1f}" == "1.7"
    assert sodium.brightness == pytest.approx(math.sin(math.radians(sodium.rotation_deg)) ** 2, rel=1e-12)
    # White light's brightness is the eye's Y: each colour's Malus share weighted by the lamp and ȳ.
    weights = [p * matching(nm)[1] for nm, p in zip(WAVELENGTHS_NM, lamp(f.LAMP_K), strict=True)]
    shares = f.spectrum(ON)
    assert shown.brightness == pytest.approx(sum(w * s for w, s in zip(weights, shares, strict=True)) / sum(weights))


def test_turned_after_the_light_the_analyser_is_dark_again_at_98_2_degrees_a_trace_left():
    shown = faraday_figures(ON)
    assert f"{shown.dark_deg:.1f}" == "98.2" and f"{100 * shown.remnant:.2f}" == "0.05"
    # The closed form is the least of the brightness over the analyser, found by searching.
    angles = [k / 100 for k in range(18_000)]
    lights = [f.brightness(f.Setup(current_a=10.0, analyser_deg=a)) for a in angles[9_500:10_200]]
    best = angles[9_500 + lights.index(min(lights))]
    assert best == pytest.approx(shown.dark_deg, abs=0.01)
    assert min(lights) >= shown.remnant - 1e-15
    # One colour goes out entirely at 90° + β.
    sodium = faraday_figures(f.Setup(current_a=10.0, light="line", nm=589.0))
    assert f"{sodium.dark_deg:.1f}" == "97.6" and sodium.remnant < 1e-30
    assert sodium.dark_deg == pytest.approx(90 + sodium.rotation_deg, rel=1e-12)


def test_reversed_the_current_turns_the_light_the_other_way():
    back = faraday_figures(f.Setup(current_a=-10.0))
    assert f"{back.green_deg:.1f}" == "-8.7" and f"{back.dark_deg:.1f}" == "81.8"
    assert back.brightness == pytest.approx(faraday_figures(ON).brightness, rel=1e-12)


def test_five_degrees_short_of_dark_the_current_brightens_the_light_seven_times_reversed_dims_it():
    before = f.brightness(f.Setup(analyser_deg=85.0))
    on = f.brightness(f.Setup(current_a=10.0, analyser_deg=85.0))
    reversed_ = f.brightness(f.Setup(current_a=-10.0, analyser_deg=85.0))
    assert [f"{100 * x:.1f}" for x in (before, on, reversed_)] == ["0.8", "5.3", "0.4"]
    assert f"{on / before:.0f}" == "7"


def test_faraday_s_heavy_glass_turns_six_times_as_much_as_water_his_flint_glass_2_8_times():
    assert f.GLASS_RATIOS == {"water": 1.0, "flint": 2.8, "heavy": 6.0}
    heavy = faraday_figures(f.Setup(sample="heavy", current_a=10.0))
    flint = faraday_figures(f.Setup(sample="flint", current_a=10.0))
    assert f"{heavy.green_deg:.1f}" == "52.5" and f"{flint.green_deg:.1f}" == "24.5"
    assert heavy.green_deg / faraday_figures(ON).green_deg == pytest.approx(6.0, rel=1e-12)


def test_the_garnet_turns_against_the_current_2_cm_of_it_by_26_degrees_blue_by_45():
    assert (f.GARNET_F, f.GARNET_G, f.GARNET_NM) == (820.3, -6.2, 239.3)
    assert f"{-f.verdet_rad_t_m('garnet', 633.0):.1f}" == "130.6"
    assert f.verdet_rad_t_m("garnet", 550.0) < 0 < f.verdet_rad_t_m("water", 550.0)
    rod = faraday_figures(f.Setup(sample="garnet", length_m=0.02, current_a=10.0))
    assert [f"{x:.1f}" for x in (rod.green_deg, rod.blue_deg, rod.red_deg)] == ["-26.3", "-45.1", "-17.4"]
    assert f"{100 * rod.brightness:.1f}" == "17.7"
    # Two centimetres in the middle feel nearly the middle's field.
    assert rod.mean_t == pytest.approx(rod.centre_t, rel=1e-4)


def test_there_and_back_the_turn_doubles_a_natural_turn_undoes_itself():
    twice = faraday_figures(f.Setup(current_a=10.0, passes=2))
    assert f"{twice.green_deg:.1f}" == "17.5"
    assert twice.green_deg == pytest.approx(2 * faraday_figures(ON).green_deg, rel=1e-12)
    assert f.round_trip_rad(0.1, 0.0) == pytest.approx(0.2, rel=1e-15)
    assert f.round_trip_rad(0.0, 0.3) == 0.0
    assert f.round_trip_rad(0.1, 0.3) == pytest.approx(0.2, rel=1e-12)


def test_an_isolator_s_garnet_is_6_mm_long_in_one_tesla_in_the_coil_3_4_cm_water_1_44_m():
    assert f"{1000 * f.length_for_m('garnet', 633.0, 1.0, math.pi / 4):.1f}" == "6.0"
    water = faraday_figures(ON).isolator_m
    garnet = faraday_figures(f.Setup(sample="garnet", length_m=0.02, current_a=10.0)).isolator_m
    assert water is not None and garnet is not None
    assert f"{water:.2f}" == "1.44" and f"{100 * garnet:.1f}" == "3.4"
    assert faraday_figures(f.Setup()).isolator_m is None
    # In the coil's middle field the turn is V·B·d: 45° at the isolator's length.
    assert math.degrees(f.verdet_rad_t_m("water", 550.0) * faraday_figures(ON).centre_t * water) == pytest.approx(45.0)


def test_the_two_circular_waves_differ_by_8_parts_in_a_hundred_million():
    sodium = faraday_figures(f.Setup(current_a=10.0, light="line", nm=589.0))
    assert f"{sodium.index_difference * 1e8:.1f}" == "8.3"
    beta = math.radians(sodium.rotation_deg)
    assert beta == pytest.approx(math.pi * sodium.index_difference * 0.30 / 589e-9, rel=1e-12)


def test_a_line_is_its_colour_times_its_share():
    setup = f.Setup(current_a=10.0, light="line", nm=480.0, analyser_deg=60.0)
    s = f.share(60.0, math.radians(faraday_figures(setup).rotation_deg))
    assert f.seen_rgb(setup) == pytest.approx(tuple(c * s for c in f.line_rgb(480.0)), rel=1e-12)
    assert max(f.line_rgb(480.0)) == 1.0
    # Parallel filters, no current: the lamp's own white.
    assert f.seen_rgb(f.Setup(analyser_deg=0.0)) == pytest.approx((1.0, 1.0, 1.0), rel=1e-12)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="water, flint glass"):
        f.Setup(sample="sugar")
    with pytest.raises(ValueError, match="1 mm to 30 cm"):
        f.Setup(length_m=0.31)
    with pytest.raises(ValueError, match="at most 100 A"):
        f.Setup(current_a=math.nan)
    with pytest.raises(ValueError, match="whole turn"):
        f.Setup(analyser_deg=400.0)
    with pytest.raises(ValueError, match="white or a single line"):
        f.Setup(light="laser")
    with pytest.raises(ValueError, match="380 to 780 nm"):
        f.Setup(nm=300.0)
    with pytest.raises(ValueError, match="once, or there and back"):
        f.Setup(passes=True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="water, flint glass"):
        f.verdet_rad_t_m("oil", 500.0)
    with pytest.raises(ValueError, match="more than naught"):
        f.length_for_m("garnet", 633.0, 0.0, 1.0)
    with pytest.raises(ValueError, match="380 to 780 nm"):
        f.line_rgb(900.0)


def test_the_six_checks_hold():
    found = results("faraday")
    assert [r.key for r in found] == ["turvey", "malus", "garnet", "there_and_back", "heavy_glass", "blue"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("faraday")}
    assert f"{found['turvey'].expected:.2f}" == "6.29"
    assert f"{found['turvey'].expected / math.degrees(3.98e-6):.0f}" == "27604"
    assert f"{100 * found['malus'].expected:.2f}" == "1.74"
    assert f"{math.degrees(math.asin(math.sqrt(found['malus'].expected))):.2f}" == "7.58"
    assert f"{found['garnet'].measured:.2f}" == "130.58"
    assert f"{found['there_and_back'].expected:.2f}" == "15.15"
    assert found["heavy_glass"].expected == 6.0
    assert f"{found['blue'].expected:.2f}" == "2.04" and f"{found['blue'].measured:.2f}" == "2.12"
    assert f"{100 * found['blue'].deviation:.1f}" == "3.6"
    assert f"{100 * ((643.3 / 450) ** 0.1 - 1):.1f}" == "3.6"
    for r in found.values():
        assert r.setting["current_a"] == 10.0 and r.setting["light"] == "line" and r.setting["analyser_deg"] == 90.0
