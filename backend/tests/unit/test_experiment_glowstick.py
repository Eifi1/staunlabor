"""The glow sticks' engine against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: 88 times the light at
60 °C for 22 % more temperature, one molecule in 61 billion and one in 0.7; a good hour
and almost two days until a stick is nearly dark, and the same light in all; the rule of
thumb's 53 to 84 kJ/mol; 105 kJ/mol and its 4100 times; the fourteen measured sticks, 9 %
off the line at most and 41 % above it at first, and the sticks at 10, 21 and 27 °C; the
milk's 17 days, 53 hours, 30 times and 4 times; the fading against its equation stepped;
the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import arrhenius_rate, glowstick_figures

pytestmark = pytest.mark.unit

e = arrhenius_rate
Sticks = e.Sticks
PAGE = Sticks()

#: Task 1998, figure 5, read by eye: the light, foot-lamberts, after 60 minutes at 50, 70 and 80 °F.
TASK_AN_HOUR = {10.0: 1.6, 21.1: 8.6, 26.7: 8.4}
#: Ziyaina and others 2018 (abstract): "the shelf life of pasteurized milk was 24, 36, and 72 h at 19, 15, and 13 °C
#: … 5, 7, and 10 °C had longer shelf life of 30, 24, and 12 d".
ZIYAINA_H = {5.0: 30 * 24.0, 19.0: 24.0}
#: Smith and Kraft: Shakhashiri's 56.4 "in a range of -5 to 50 °C"; Bindel "between 49 and 66 kJ"; Roser and
#: McCluskey 105 kJ; their own groups "from 53.0 to 74.0 kJ".
SHAKHASHIRI_RANGE_C = (-5, 50)
OTHERS_KJ = (49.0, 66.0, 105.0, 53.0, 74.0)
#: UC San Diego, Demo 16: "The temperature must not go above 70° or the plastic tube will melt."
TUBE_MELTS_C = 70.0
#: Xu and Sun: their milk "for 53 hours … shortened by 404 hours (17 days)", four temperatures, n = 1.
XU_SUN_H = (404.0, 53.0)


def test_the_page_starts_with_ice_water_and_hot_water():
    assert (PAGE.left_c, PAGE.right_c, PAGE.energy_kj) == (0.0, 60.0, 56.4)
    f = glowstick_figures(PAGE, 0.0)
    assert f"{f.right.pace / f.left.pace:.0f}" == "88"
    assert f"{(60 + e.ICE_K) / (0 + e.ICE_K) - 1:.0%}" == "22%"
    assert f"{f.left.pace:.0%}" == "16%" and f"{f.right.pace:.0%}" == "1376%"
    assert f"{1e-9 / f.left.share:.0f}" == "61" and f"{1e-9 / f.right.share:.1f}" == "0.7"
    assert f"{f.left.half_min / 60:.1f}" == "10.6" and f"{f.right.half_min:.1f}" == "7.3"


def test_the_hot_stick_is_nearly_dark_after_a_good_hour_the_cold_one_after_almost_two_days():
    f = glowstick_figures(PAGE, 0.0)
    assert f"{f.right.faint_min:.0f}" == "76" and f"{f.left.faint_min / 60:.1f}" == "42.2"
    assert 1.7 < f.left.faint_min / 1440 < 1.8
    for celsius in (0.0, 22.0, 60.0):
        after = e.faint_min(celsius, e.GLOW_KJ)
        assert e.brightness(celsius, e.GLOW_KJ, after) == pytest.approx(e.FAINT)
    # A 12-hour stick at the maker's 22 °C: eleven hours to the page's one per cent.
    assert f"{e.faint_min(22.0, e.GLOW_KJ) / 60:.0f}" == "11"


def test_both_are_equally_bright_after_47_minutes_and_the_cold_one_is_ahead_from_then_on():
    level = e.level_min(PAGE)
    assert level is not None and f"{level:.0f}" == "47"
    for minutes, warmer_ahead in ((level - 1, True), (level + 1, False)):
        f = glowstick_figures(PAGE, minutes)
        assert (f.right.brightness > f.left.brightness) is warmer_ahead
    f = glowstick_figures(PAGE, level)
    assert f.right.brightness == pytest.approx(f.left.brightness)
    assert e.level_min(Sticks(60.0, 0.0)) == level and e.level_min(Sticks(22.0, 22.0)) is None


def test_a_stick_gives_the_same_light_in_all_at_every_temperature():
    totals = []
    for celsius in (0.0, 22.0, 60.0):
        end = 25 * e.half_min(celsius, e.GLOW_KJ)
        n = 20_000
        step = end / n
        light = [e.brightness(celsius, e.GLOW_KJ, k * step) for k in range(n + 1)]
        totals.append(step * (sum(light) - (light[0] + light[-1]) / 2))
        assert e.given(celsius, e.GLOW_KJ, end) == pytest.approx(1, abs=1e-6)
    assert totals == pytest.approx([totals[0]] * 3, rel=1e-6)


def test_the_fading_solves_its_equation():
    """``dc/dt = −k·c`` by Runge–Kutta over three hours at 40 °C."""
    k = math.log(2) / e.half_min(40.0, e.GLOW_KJ)
    c, n = 1.0, 2000
    h = 180.0 / n
    for _ in range(n):
        a = -k * c
        b = -k * (c + h / 2 * a)
        d = -k * (c + h / 2 * b)
        c += h / 6 * (a + 2 * b + 2 * d - k * (c + h * d))
    assert e.brightness(40.0, e.GLOW_KJ, 180.0) == pytest.approx(e.pace(40.0, e.GLOW_KJ) * c, rel=1e-9)
    assert e.given(40.0, e.GLOW_KJ, 180.0) == pytest.approx(1 - c, rel=1e-9)
    assert e.half_min(22.0, e.GLOW_KJ) == e.ROOM_HALF_MIN == 100.0


def test_the_rule_of_thumb_needs_an_energy_between_53_and_84():
    for times, energy in ((2, 53.0), (3, 84.0)):
        assert f"{e.energy_kj(25.0, 1.0, 35.0, times):.0f}" == f"{energy:.0f}"
        assert e.pace(35.0, energy) / e.pace(25.0, energy) == pytest.approx(times, rel=0.01)


def test_other_measured_energies_change_much():
    assert min(OTHERS_KJ) == 49 and max(OTHERS_KJ) == 105 and SHAKHASHIRI_RANGE_C == (-5, 50)
    steep = e.pace(60.0, 105.0) / e.pace(0.0, 105.0)
    assert f"{steep / 100:.0f}" == "41"
    assert e.MOST_C == TUBE_MELTS_C


def test_the_fourteen_real_sticks_lie_near_the_line_after_half_an_hour_and_far_above_it_before():
    light = dict(e.MEASURED)
    off = {
        t: v / light[30.0] / (e.brightness(22.0, e.GLOW_KJ, t) / e.brightness(22.0, e.GLOW_KJ, 30.0)) - 1
        for t, v in e.MEASURED
    }
    later = [abs(d) for t, d in off.items() if t >= 30]
    assert f"{max(later):.0%}" == "9%" and list(light)[-1] == 210.0
    assert f"{off[3.0]:.0%}" == "41%" and off[3.0] > off[10.0] > off[20.0] > 0
    # The halving time that fits the readings best, from half an hour on.
    dots = [(t, math.log(v)) for t, v in e.MEASURED if t >= 30]
    mean_t, mean_y = (sum(x) / len(dots) for x in zip(*dots, strict=True))
    slope = sum((t - mean_t) * (y - mean_y) for t, y in dots) / sum((t - mean_t) ** 2 for t, _ in dots)
    assert f"{-math.log(2) / slope:.0f}" == "101"


def test_real_sticks_take_the_cold_worse_and_the_warmth_less_than_the_model():
    cold, room, warm = (TASK_AN_HOUR[t] for t in (10.0, 21.1, 26.7))
    assert f"{cold / room:.1f}" == "0.2" and warm <= room
    model = e.brightness(10.0, e.GLOW_KJ, 60.0) / e.brightness(21.1, e.GLOW_KJ, 60.0)
    assert f"{model:.1f}" == "0.5"


def test_the_milk_of_two_studies():
    keeps = e.half_min(5.0, e.MILK_KJ) / e.half_min(19.0, e.MILK_KJ)
    assert f"{keeps:.0f}" == "4" and ZIYAINA_H[5.0] / ZIYAINA_H[19.0] == 30
    assert f"{XU_SUN_H[0] / 24:.0f}" == "17"


def test_warmth_makes_brighter_and_shorter_at_every_setting_of_the_sliders():
    for energy in (20.0, 56.4, 120.0):
        paces = [e.pace(float(t), energy) for t in range(0, 71, 5)]
        assert paces == sorted(paces) and paces[0] > e.FAINT
        if energy <= e.GLOW_KJ:
            ends = [e.faint_min(float(t), energy) for t in range(0, 71, 5)]
            assert ends == sorted(ends, reverse=True)


def test_the_engine_refuses_what_no_stick_can_be():
    for bad in (-1.0, 71.0, math.nan):
        with pytest.raises(ValueError, match="the water is"):
            Sticks(left_c=bad)
        with pytest.raises(ValueError, match="the water is"):
            Sticks(right_c=bad)
    for bad in (19.0, 121.0, math.inf):
        with pytest.raises(ValueError, match="the energy is"):
            Sticks(energy_kj=bad)
    for bad in (-1.0, math.nan):
        with pytest.raises(ValueError, match="from the snap on"):
            glowstick_figures(PAGE, bad)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("glowstick")}
    assert list(found) == ["share", "double", "cooler", "warmer", "milk", "school"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found.values())
    measured = {key: r.measured for key, r in found.items()}
    assert f"{measured['share']:.2f} {measured['double']:.2f}" == "1.23 1.97"
    assert f"{measured['cooler']:.2f} {measured['warmer']:.2f}" == "2.21 2.10"
    assert f"{measured['milk']:.2f} {found['milk'].expected:.2f}" == "7.68 7.62"
    assert f"{measured['school']:.1f}" == "56.4"
    percent = {key: f"{100 * r.deviation:.0f}" for key, r in found.items()}
    assert percent == {"share": "2", "double": "0", "cooler": "11", "warmer": "5", "milk": "1", "school": "4"}
