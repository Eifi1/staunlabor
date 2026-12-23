"""The sugar tube's engine against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: 286° in red and 579° in
blue, stripes 63 and 31 cm apart, blue turning twice as far as red; the sugar scale met to
0.1 %, its own dispersion formula to 0.2 % over all the page's colours, the experiment of
1999 2 % lower in blue; the lean of the stripes against a ray traced through the round wall;
the turn against two circular waves put together; half and half turning nothing and the
mirror image the other way; 3 % for strong grape sugar; Wilhelmy's readings; the refusals;
and the checks held to their words.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour, optical_rotation, sugarlight_figures

pytestmark = pytest.mark.unit

e = optical_rotation
Tube = e.Tube
PAGE = Tube()

#: OIML R 14, annex A.3: the turn against mercury's green, ``a + b/λ² + c/λ⁴ + d/λ⁸``, λ in nm (for 540 to 633).
OIML = {0: -1.7982e-3, 2: 2.765318e5, 4: 6.55736e9, 8: 1.03825e19}
#: Wilhelmy 1850: +46.75° before the acid went in at 8 h, −10° at 6:30 h.
WILHELMY_DEG = (46.75, -10.0)
WILHELMY_H = (8.0, 12 + 6.5)
#: English Wikipedia, "List of refractive indices": sugar solution, 25 and 50 % by weight.
SOLUTIONS = (1.3723, 1.4200)


def test_the_page_starts_with_a_metre_of_table_sugar_between_crossed_filters():
    assert (PAGE.sugar, PAGE.g_per_100ml, PAGE.cm, PAGE.light) == ("cane", 50.0, 100.0, "white")
    assert (PAGE.filter_deg, PAGE.eyepiece_deg, PAGE.mirror_percent) == (0.0, 90.0, 0.0)
    f = sugarlight_figures(PAGE)
    assert f"{f.red_deg:.0f} {f.blue_deg:.0f}" == "286 579"
    assert f.red_stripe_cm is not None and f.blue_stripe_cm is not None
    assert f"{f.red_stripe_cm:.0f} {f.blue_stripe_cm:.0f}" == "63 31"
    assert f"{f.through:.0%}" == "42%"
    assert f"{f.blue_deg / f.red_deg:.1f}" == "2.0"
    assert f"{e.LIGHTS['red']:.0f} {e.LIGHTS['green']:.0f} {e.LIGHTS['blue']:.0f}" == "633 546 457"


def test_biots_law_twice_the_way_or_twice_the_sugar_is_twice_the_turn():
    one = e.turn_deg(replace(PAGE, g_per_100ml=20.0), 550.0, 30.0)
    assert e.turn_deg(replace(PAGE, g_per_100ml=40.0), 550.0, 30.0) == pytest.approx(2 * one)
    assert e.turn_deg(replace(PAGE, g_per_100ml=20.0), 550.0, 60.0) == pytest.approx(2 * one)
    assert f"{e.specific('cane', e.YELLOW_NM):.1f}" == "66.5"


def test_the_curve_meets_the_sugar_scale_to_a_tenth_of_a_per_cent():
    scale = replace(PAGE, g_per_100ml=e.NORMAL_G, cm=20.0)
    for nm, turned in e.SCALE:
        assert e.turn_deg(scale, nm, 20.0) == pytest.approx(turned, rel=0.001)
    # Read backwards, as the saccharimeter does: the turn tells the sugar.
    assert e.sugar_g_per_100ml("cane", e.turn_deg(scale, 546.0, 20.0), 546.0, 20.0) == pytest.approx(e.NORMAL_G)


def test_one_resonance_follows_the_sugar_makers_own_formula_over_all_the_colours():
    scale = replace(PAGE, g_per_100ml=e.NORMAL_G, cm=20.0)
    for nm in range(380, 781, 10):
        published = e.SCALE[0][1] * sum(x / nm**power for power, x in OIML.items())
        assert e.turn_deg(scale, nm, 20.0) == pytest.approx(published, rel=0.0021), nm


def test_the_experiment_of_1999_lies_two_per_cent_lower_in_blue():
    blue = e.LAB_FROM_TO[0]
    lab = e.LAB_A / (blue**2 - e.LAB_NM**2)
    assert f"{1 - lab / e.specific('cane', blue):.0%}" == "2%"
    # Drude's strength as the legend gives it.
    strength = e.CANE * (e.YELLOW_NM**2 - e.RESONANCE_NM**2)
    assert f"{strength / 1e6:.1f}" == "21.7" and e.RESONANCE_NM == 146


def test_the_page_adds_up_81_wavelengths():
    nm = colour.WAVELENGTHS_NM
    assert (len(nm), nm[0], nm[-1]) == (81, 380, 780)


def _ray_inside(height: float, n: float) -> tuple[float, float]:
    """The ray that leaves the round tube level at ``height``, up and towards the eye, by Snell's law in vectors."""
    up, out = height, math.sqrt(1 - height**2)
    # The ray's part along the wall is kept over n; the rest follows from its length.
    wall = (1 - out * out, -up * out)  # (0, 1) less its part along the normal, as (out, up)
    across = (wall[1] / n, wall[0] / n)
    along = math.sqrt(1 - across[0] ** 2 - across[1] ** 2)
    return across[0] + along * up, across[1] + along * out


@pytest.mark.parametrize("height", [-0.95, -0.4, 0.0, 0.3, 0.8])
def test_the_light_from_the_side_is_the_swing_seen_across_a_traced_ray(height):
    """The eye is out of the picture, the lamp to its left: to the right, for one who looks
    towards the lamp, is away from the eye."""
    tube = replace(PAGE, light="green", filter_deg=35.0)
    n = e.index(tube.g_per_100ml)
    up, out = _ray_inside(height, n)
    assert math.degrees(math.atan2(up, out)) == pytest.approx(e.tilt_deg(height, n))
    for cm in (0.0, 13.0, 47.0, 100.0):
        swing = math.radians(tube.filter_deg + e.turn_deg(tube, e.LIGHTS["green"], cm))
        along_ray = math.cos(swing) * up - math.sin(swing) * out
        deep = math.sqrt(1 - (height / n) ** 2)
        assert e.side(tube, cm, height)[0] == pytest.approx(deep * (1 - along_ray**2))


def test_the_stripes_lean_by_almost_45_degrees_at_the_rim():
    n = e.index(PAGE.g_per_100ml)
    assert f"{n:.2f}" == "1.40"
    assert 44 < e.tilt_deg(1.0, n) < 45 and e.tilt_deg(0.0, n) == 0
    # The straight line in the sugar, against the list's 25 % by weight (1.1036 g/ml).
    assert e.index(100 * 0.25 * 1.1036) == pytest.approx(SOLUTIONS[0], abs=0.0005)
    assert e.index(100 * 0.5 * 1.229567) == pytest.approx(SOLUTIONS[1])


def test_two_circular_waves_out_of_step_make_the_turned_swing():
    tube = replace(PAGE, g_per_100ml=26.0, cm=20.0)
    nm = e.YELLOW_NM
    apart = e.index_difference(tube, nm)
    assert f"{1e7 * apart:.0f}" == "6"
    # Upright light as left and right circular; each lags by its own index over the way.
    metres, mean = tube.cm / 100, 1.37
    lag = [2 * math.pi * (mean + s * apart / 2) * metres / (nm * 1e-9) for s in (1, -1)]
    left, right = (cmath.exp(1j * phase) for phase in lag)
    across, upright = (left - right) / 2j, (left + right) / 2
    turned = math.degrees(math.atan((across / upright).real))
    assert abs((across / upright).imag) < 1e-6
    assert turned == pytest.approx(e.turn_deg(tube, nm, tube.cm), rel=1e-4)


def test_half_and_half_turns_nothing_and_the_mirror_image_the_other_way():
    for sugar in e.SUGARS:
        one = replace(PAGE, sugar=sugar, g_per_100ml=40.0)
        other, both = replace(one, mirror_percent=100.0), replace(one, mirror_percent=50.0)
        assert sugarlight_figures(other).red_deg == -sugarlight_figures(one).red_deg
        still = sugarlight_figures(both)
        assert (still.red_deg, still.blue_deg, still.red_stripe_cm) == (0.0, 0.0, None)
        assert math.copysign(1, still.red_deg) == 1
        assert e.side(both, 0.0, 0.0) == pytest.approx(e.side(both, 100.0, 0.0))
        # The mirrored tube is the same picture turned upside down, the filter upright.
        assert e.side(other, 37.0, 0.6) == pytest.approx(e.side(one, 37.0, -0.6))
    assert sugarlight_figures(replace(PAGE, g_per_100ml=0.0)).blue_stripe_cm is None


def test_table_sugar_and_grape_sugar_turn_right_fruit_sugar_and_the_split_one_left():
    assert {k: v > 0 for k, v in e.SUGARS.items()} == {"cane": True, "grape": True, "fruit": False, "invert": False}
    assert abs(e.FRUIT) > e.GRAPE and pytest.approx(-19.65) == e.SUGARS["invert"]


def test_strong_grape_sugar_turns_three_per_cent_more_a_gram_than_the_page_says():
    assert f"{0.04257 * e.MOST_G['grape'] / 62.032:.0%}" == "3%"
    assert e.MOST_G["grape"] == 45 < e.MOST_G["cane"]


def test_the_second_filter_follows_malus_law():
    tube = replace(PAGE, light="yellow", filter_deg=20.0)
    along = (20.0 + sugarlight_figures(tube).red_deg) % 180
    assert e.through(replace(tube, eyepiece_deg=along)) == pytest.approx(1)
    assert e.through(replace(tube, eyepiece_deg=(along + 90) % 180)) == pytest.approx(0, abs=1e-12)
    assert e.through(replace(tube, eyepiece_deg=(along + 60) % 180)) == pytest.approx(0.25)
    water = replace(PAGE, g_per_100ml=0.0)
    assert e.through(water) == pytest.approx(0, abs=1e-12)
    assert e.through(replace(water, eyepiece_deg=0.0)) == pytest.approx(1)
    assert max(e.end(replace(water, eyepiece_deg=0.0))) == pytest.approx(1, abs=0.01)


def test_wilhelmys_tube_took_ten_and_a_half_hours():
    assert WILHELMY_H[1] - WILHELMY_H[0] == 10.5
    # His tube too went on beyond nought to the left; the model's split sugar keeps 30 % of the turn, he had 21 %.
    kept = e.SUGARS["invert"] * 360.32 / 342.30 / e.CANE
    assert f"{kept:.2f}" == "-0.31" and f"{WILHELMY_DEG[1] / WILHELMY_DEG[0]:.2f}" == "-0.21"


def test_the_engine_refuses_what_is_not_on_the_page():
    for bad, match in (
        ({"sugar": "salt"}, "the sugar is"),
        ({"g_per_100ml": 86.0}, "100 ml hold"),
        ({"sugar": "grape", "g_per_100ml": 46.0}, "100 ml hold"),
        ({"mirror_percent": math.nan}, "mirror molecules"),
        ({"cm": 9.0}, "the tube is"),
        ({"cm": math.inf}, "the tube is"),
        ({"filter_deg": 181.0}, "a filter's angle"),
        ({"eyepiece_deg": -1.0}, "a filter's angle"),
        ({"light": "violet"}, "the light is"),
    ):
        with pytest.raises(ValueError, match=match):
            Tube(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a wavelength"):
        e.specific("cane", 300.0)
    with pytest.raises(ValueError, match="the place"):
        e.turn_deg(PAGE, 500.0, 101.0)
    with pytest.raises(ValueError, match="the height"):
        e.tilt_deg(1.1, 1.4)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("sugarlight")}
    assert list(found) == ["green", "red", "stripes", "grape", "split", "mixed"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found.values())
    m = {key: r.measured for key, r in found.items()}
    assert f"{m['green']:.2f} {m['red']:.3f} {m['stripes']:.1f}" == "40.74 29.753 19.2"
    assert f"{m['grape']:.2f} {m['split']:.1f} {m['mixed']:.0f}" == "12.41 -31.1 40"
    assert f"{found['stripes'].expected:.1f} {found['grape'].expected:.2f}" == "19.6 12.49"
    assert found["split"].expected == pytest.approx(-32.66)
    percent = {key: f"{100 * r.deviation:.1f}" for key, r in found.items()}
    assert percent == {"green": "0.1", "red": "0.0", "stripes": "2.1", "grape": "0.7", "split": "4.8", "mixed": "0.0"}
    # Splitting takes up water: 26 g become 27.37.
    assert f"{26 * 360.32 / 342.30:.2f}" == "27.37"
