"""The microwave oven's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 12.2 cm of wave and 6.1 of half a wave; the
page's oven of 26.7 × 27 × 18.8 cm, its feed of 7.8 × 1.8 cm, its six sets of half waves from 2.4 to 2.5 GHz, the nearest at
2.447 GHz with 4, 1 and 1 half waves, and the 6.7 and 8.9 cm between their hot places; the plate at rest with
30 % of it under half the mean, the turning one from 0.72 to 1.48 of it; the shares melted; the nearest spots
7.7 cm apart, which would make light 26 % too fast; the depths in water, a potato and ice. Then the walls'
rules on the field, the turntable against a plate moved step by step through it, the refusals, and the checks'
figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.microwave import CASES
from staunlabor.domain.experiments import microwave_figures, microwave_oven

pytestmark = pytest.mark.unit

m = microwave_oven
PAGE = m.Oven()


def test_the_page_s_oven_and_what_is_assumed_about_it():
    assert (PAGE.width_cm, PAGE.depth_cm, PAGE.height_cm) == (26.7, 27.0, 18.8)
    assert (PAGE.food_cm, PAGE.ghz, PAGE.quality) == (5.0, 2.45, 20.0)
    assert m.TURNS == 3
    assert m.RINGS * m.ANGLES == 2160
    # The direction of the field changes twice a period: nearly five billion times a second.
    assert 4.8e9 < 2 * PAGE.ghz * 1e9 < 5e9


def test_the_wave_is_12_2_cm_long_and_half_of_it_6_1():
    f = microwave_figures(PAGE, 0.0, False)
    assert f"{f.wavelength_cm:.1f}" == "12.2" and f"{f.half_cm:.1f}" == "6.1"
    assert m.light_from(f.half_cm, 2.45) == pytest.approx(299_792_458.0, rel=1e-12)


def test_six_sets_fit_from_2_4_to_2_5_ghz_the_nearest_with_4_1_and_1_half_waves():
    f = microwave_figures(PAGE, 0.0, False)
    assert f.patterns == 6 == len(m.patterns_between(PAGE, 2.4, 2.5))
    assert f"{f.nearest[0]:.3f}" == "2.447" and f.nearest[1:] == (4, 1, 1)
    assert f"{PAGE.width_cm / 4:.1f}" == "6.7" and f"{PAGE.width_cm / 3:.1f}" == "8.9"


def test_the_mouth_drives_three_of_the_six_those_with_an_odd_n():
    """The mouth's arch, summed over its width with each set's own pattern from front to back."""
    b, w, steps = PAGE.depth_cm / 100, m.MOUTH_WIDE, 2000

    def driven(n: int) -> float:
        across = [(k + 0.5) / steps * w - w / 2 for k in range(steps)]
        return sum(math.cos(math.pi * y / w) * math.sin(n * math.pi * (y + b / 2) / b) for y in across) / steps

    six = [numbers for _, *numbers in m.patterns_between(PAGE, 2.4, 2.5)]
    three = [numbers for numbers in six if abs(driven(numbers[1])) > 1e-9]
    assert sorted(three) == [[0, 1, 3], [3, 3, 1], [4, 1, 1]]
    assert all(n % 2 == 1 and up > 0 for _, n, up in three)
    assert all(n % 2 == 0 for _, n, _ in (numbers for numbers in six if numbers not in three))


def test_a_slanting_wave_s_hot_places_lie_further_apart_and_make_light_too_fast():
    """``d = λ/(2·cos α)``: for a wave of the box, ``cos α`` is its part across over the whole."""
    ghz, along, *_ = m.nearest_pattern(PAGE)
    cos = (along / PAGE.width_cm) / (2 / m.wavelength_cm(ghz))
    assert m.wavelength_cm(ghz) / (2 * cos) == pytest.approx(PAGE.width_cm / along, rel=1e-12)
    assert m.light_from(PAGE.width_cm / along, ghz) == pytest.approx(299_792_458.0 / cos, rel=1e-12)


def test_at_rest_30_percent_of_the_plate_gets_less_than_half_the_mean_heat():
    f = microwave_figures(PAGE, 1.0, False)
    assert f"{100 * f.cold:.0f}" == "30"
    assert f"{f.most:.2f}" == "4.27" and f.least < 0.01


def test_the_turntable_evens_along_the_circles_only():
    f = microwave_figures(PAGE, 1.0, True)
    assert f"{f.turned_least:.2f}" == "0.72" and f"{f.turned_most:.2f}" == "1.48"
    assert f.turned_cold == 0.0 and f.turned_uneven < f.uneven / 3
    # The middle does not move: at rest and turning the innermost ring has the same mean.
    heat = m.heat_map(PAGE)
    still, turned = m.doses(heat, 1.0, False), m.doses(heat, 1.0, True)
    assert sum(still[0]) == pytest.approx(sum(turned[0]), rel=1e-9)


def test_a_bite_carried_round_step_by_step_gets_its_circle_s_mean():
    heat = m.heat_map(PAGE)
    for ring in (0, 11, 29):
        for start in (0, 25):
            carried = sum(heat.rings[ring][(start + step) % m.ANGLES] for step in range(m.TURNS * m.ANGLES))
            assert carried / (m.TURNS * m.ANGLES) == pytest.approx(m.ring_means(heat)[ring], rel=1e-12)
            assert m.doses(heat, 1.0, True)[ring][start] == pytest.approx(m.ring_means(heat)[ring], rel=1e-9)


@pytest.mark.parametrize(
    ("time", "turning", "melted"), [(1.0, False, "42"), (1.0, True, "53"), (1.5, True, "100"), (2.0, False, "70")]
)
def test_how_much_has_melted(time: float, turning: bool, melted: str):
    assert f"{100 * microwave_figures(PAGE, time, turning).melted:.0f}" == melted


def test_nothing_has_melted_at_the_start():
    f = microwave_figures(PAGE, 0.0, False)
    assert f.melted == 0.0 and f.most_dose == 0.0


def test_the_nearest_two_spots_lie_7_7_cm_apart_and_make_light_26_percent_too_fast():
    f = microwave_figures(PAGE, 1.0, False)
    assert len(f.spots) == 3
    assert f"{f.gaps[0].cm:.1f}" == "7.7" and f"{100 * f.gaps[0].off:.0f}" == "26"
    a, b = f.spots[f.gaps[0].first], f.spots[f.gaps[0].second]
    assert math.hypot(a.x_cm - b.x_cm, a.y_cm - b.y_cm) == pytest.approx(f.gaps[0].cm, abs=1e-5)
    assert [g.cm for g in f.gaps] == sorted(g.cm for g in f.gaps)
    # Every spot is hotter than what lies half a centimetre away on any side.
    for s in f.spots:
        here = m.heat_at(PAGE, s.x_cm / 100, s.y_cm / 100)
        for turn in range(8):
            x, y = s.x_cm + 0.5 * math.cos(turn * math.pi / 4), s.y_cm + 0.5 * math.sin(turn * math.pi / 4)
            assert m.heat_at(PAGE, x / 100, y / 100) < here


def test_several_waves_together_can_bring_two_spots_closer_than_half_a_wave():
    """In the page's oven it takes only the cheese a centimetre higher."""
    nearest = m.gaps(m.Oven(food_cm=6.0))[0]
    assert f"{nearest.cm:.1f}" == "4.8" and nearest.off < 0


@pytest.mark.parametrize("oven", [m.Oven(quality=q, food_cm=z) for q in (5, 20, 60, 200) for z in (2.0, 5.0, 9.0)])
def test_whatever_the_food_swallows_the_plate_at_rest_has_cold_places(oven: m.Oven):
    f = microwave_figures(oven, 1.0, False)
    assert f.cold > 0.1 and f.turned_uneven < f.uneven


def test_the_field_along_the_layer_is_naught_at_the_front_and_back_walls_and_even_from_side_to_side():
    """The mouth sits midway, so the picture is a mirror image front to back; at a metal wall no field runs along it."""
    middle = m.heat_at(PAGE, 0.0, 0.0)
    for x in (-0.09, 0.02, 0.1):
        assert m.heat_at(PAGE, x, 0.135) < 1e-20 * middle
        assert m.heat_at(PAGE, x, 0.04) == pytest.approx(m.heat_at(PAGE, x, -0.04), rel=1e-9)


def test_near_the_metal_floor_the_field_along_the_layer_is_weak():
    assert m.heat_at(m.Oven(food_cm=0.5), 0.0, 0.0) < 0.1 * m.heat_at(PAGE, 0.0, 0.0)


def test_how_deep_the_waves_reach():
    assert m.DEPTHS_CM == {"water": 1.4, "potato": 0.9, "ice": 1100.0}
    for food, depth in m.DEPTHS_CM.items():
        assert f"{100 * m.power_left(food, depth):.0f}" == "37"
    water, ice = 1 - m.power_left("water", 1.0), 1 - m.power_left("ice", 1.0)
    assert 0.5 < water < 0.52 and ice < 0.001
    assert 555 < water / ice < 565


@pytest.mark.parametrize(
    "bad",
    [
        {"width_cm": 19.9},
        {"width_cm": 45.1},
        {"depth_cm": 19.9},
        {"height_cm": 11.9},
        {"food_cm": 0.4},
        {"ghz": 2.39},
        {"ghz": 2.51},
        {"quality": 4.9},
        {"quality": 201.0},
        {"width_cm": math.nan},
    ],
)
def test_an_oven_beyond_the_page_s_sliders_is_refused(bad: dict[str, float]):
    with pytest.raises(ValueError):
        m.Oven(**bad)


def test_a_time_before_the_start_an_unknown_food_and_a_depth_above_the_surface_are_refused():
    with pytest.raises(ValueError):
        microwave_figures(PAGE, -0.1, False)
    with pytest.raises(ValueError):
        m.power_left("stone", 1.0)
    with pytest.raises(ValueError):
        m.power_left("water", -1.0)


def test_the_checks_hold_and_their_words_figures():
    found = {c.key: c for c in results("microwave")}
    assert list(found) == ["wave", "marshmallows", "box", "eighteen", "depth", "bounce"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["bounce"]
    assert f"{found['box'].measured:.4f}" == "2.4547" and found["eighteen"].measured == 18
    assert f"{found['bounce'].expected:.3f}" == "0.674"
    box = m.Oven(width_cm=25.908, depth_cm=25.908, height_cm=12.954)
    known = {f"{ghz:.4f}" for ghz, *_ in m.patterns_between(box, 2.3, 2.7)}
    assert len(known) == 4 and min(known)[:4] == "2.38" and max(known)[:4] == "2.65"


def test_the_teacher_s_five_percent_and_the_engineer_s_warning_are_their_own_words():
    teacher, engineer = next(c for c in CASES if c.key == "marshmallows").sources
    assert "often with less than 5% error" in teacher.quote
    assert "a wide variation of distances between hot spots" in engineer.quote
