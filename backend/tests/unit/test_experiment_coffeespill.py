"""Why coffee spills (``coffeespill``): every figure the page, its checks and its section in the docs state, the closed
form against the equation stepped by Runge and Kutta, the first form of the wave against Bessel's series, the refusals,
the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import coffeespill_figures, sloshing_cup

pytestmark = pytest.mark.unit

MUG = sloshing_cup.Walk()
NARROW = replace(MUG, across_cm=5.0)
BOWL = replace(MUG, across_cm=25.0)
FOAM = replace(MUG, dying=2.93)
#: The same vessel without foam, 1/s: Han (2016) has the first in his text, the second under his Fig. 11.
HAN_BARE = (1.025, 2.23)
SMOOTH = replace(MUG, second_mm=0.0)


def _j1(x: float) -> float:
    return sum((-1) ** m / (math.factorial(m) * math.factorial(m + 1)) * (x / 2) ** (2 * m + 1) for m in range(20))


def test_the_root_is_where_j1_stops_rising():
    k, d = sloshing_cup.ROOT, 1e-5
    assert (_j1(k + d) - _j1(k - d)) / (2 * d) == pytest.approx(0.0, abs=1e-9)
    assert f"{k:.3f}" == "1.841" and _j1(k) > _j1(1.7) and _j1(k) > _j1(2.0)


def test_the_page_s_mug_swings_nearly_twice_with_every_step():
    assert (MUG.across_cm, MUG.depth_cm, MUG.steps_hz, MUG.sway_mm, MUG.second_mm) == (8.2, 8.0, 1.7, 5.0, 0.7)
    # Han's measured decay, 0.674, to two digits; his mug is 95 mm tall.
    assert f"{0.674:.2f}" == str(MUG.dying) and sloshing_cup.TALL_CM == 9.5
    f = coffeespill_figures(MUG)
    assert f"{f.slosh_hz:.1f}" == "3.3" and f"{f.slosh_hz:.2f}" == "3.34" and f.second_hz == pytest.approx(3.4)
    assert f"{f.swings:.2f}" == "1.96" and f"{f.worst_hz:.2f}" == "1.67"
    assert f.rim_mm == pytest.approx(15.0)


def test_seven_tenths_of_a_millimetre_make_a_larger_wave_than_five_millimetres():
    f = coffeespill_figures(MUG)
    assert f"{f.steps_mm:.1f}" == "2.7" and f"{f.second_mm:.0f}" == "15"
    assert f"{f.second_mm / MUG.second_mm:.0f}" == "21" and f.steps_mm < MUG.sway_mm
    assert f"{f.most_mm:.0f}" == "17" and f.most_mm > f.rim_mm
    assert f.spill_step == 5 and f.spill_s is not None and f"{f.spill_s:.1f}" == "2.6"


def test_without_the_second_beat_with_foam_or_in_a_narrow_cup_nothing_spills():
    smooth, foam, narrow = (coffeespill_figures(w) for w in (SMOOTH, FOAM, NARROW))
    assert smooth.spill_s is foam.spill_s is narrow.spill_s is None
    assert smooth.second_mm == 0 and f"{smooth.most_mm:.1f}" == "2.7"
    assert f"{foam.most_mm:.0f}" == "6" and f"{narrow.most_mm:.0f}" == "3"
    assert f"{narrow.slosh_hz:.1f}" == "4.3"


def test_part_of_the_foams_damping_is_the_flat_vessels():
    # Without foam Han's flat vessel already damps more than his cup, so the button exaggerates what foam does.
    assert [f"{bare:.1f}" for bare in HAN_BARE] == ["1.0", "2.2"]
    waves = [coffeespill_figures(replace(MUG, dying=bare)) for bare in HAN_BARE]
    assert all(MUG.dying < bare < FOAM.dying for bare in HAN_BARE)
    assert [f"{f.most_mm:.0f}" for f in waves] == ["13", "7"]
    assert all(f.spill_s is None for f in waves)


def test_a_wide_bowl_swings_once_with_every_step_and_spills_at_the_second():
    f = coffeespill_figures(BOWL)
    assert f"{f.slosh_hz:.1f}" == "1.7" and f"{f.swings:.1f}" == "1.0"
    assert f.steps_mm > 30 * f.second_mm and f.spill_step == 2


def test_slower_or_faster_steps_miss_the_beat():
    waves = {pace: coffeespill_figures(replace(MUG, steps_hz=pace)) for pace in (1.4, 1.7, 2.0)}
    assert [f"{f.most_mm:.0f}" for f in waves.values()] == ["4", "17", "8"]
    assert waves[1.4].spill_s is None and waves[2.0].spill_s is None
    # At two steps a second, the usual pace, a cup 5.7 cm across has the beat instead.
    small = coffeespill_figures(replace(MUG, across_cm=5.7, steps_hz=2.0))
    assert f"{small.worst_hz:.1f}" == "2.0" and small.spill_step == 4


def test_less_coffee_keeps_the_beat_and_only_lowers_it_under_the_rim():
    less = coffeespill_figures(replace(MUG, depth_cm=6.0))
    assert f"{less.slosh_hz:.1f}" == "3.3" and f"{less.most_mm:.0f}" == "16"
    assert less.rim_mm == pytest.approx(35.0) and less.spill_s is None


def test_shallow_coffee_swings_slower_and_in_the_wide_bowl_soon():
    def hz(cup: sloshing_cup.Walk, depth: float) -> str:
        return f"{sloshing_cup.slosh_hz(replace(cup, depth_cm=depth)):.2f}"

    assert [hz(MUG, d) for d in (8.0, 4.0, 2.0, 1.0)] == ["3.34", "3.25", "2.83", "2.17"]
    assert [hz(BOWL, d) for d in (8.0, 4.0, 2.0, 1.0)] == ["1.74", "1.39", "1.02", "0.73"]


def test_a_start_from_rest_can_spill_what_the_settled_wave_would_not():
    f = coffeespill_figures(replace(MUG, steps_hz=2.5))
    assert f.most_mm < f.rim_mm and f.spill_step == 2


def test_han_s_example_does_not_follow_from_his_formula():
    his = replace(MUG, depth_cm=9.0)
    assert f"{sloshing_cup.slosh_hz(his):.2f}" == "3.34"
    # Deep coffee, 3.95 Hz: the width the formula asks for.
    radius = sloshing_cup.G * sloshing_cup.ROOT / (2 * math.pi * 3.95) ** 2
    assert f"{200 * radius:.1f}" == "5.9"
    # Water's surface tension, 0.072 N/m, his equation 1.
    more = math.sqrt(1 + 0.072 / (1000 * sloshing_cup.G) * (sloshing_cup.ROOT / 0.041) ** 2)
    assert 1.0 < more < 1.01 and f"{more * sloshing_cup.slosh_hz(his):.2f}" == "3.36"


def test_the_first_form_carries_84_per_cent_of_a_slow_push_s_tilt():
    k = sloshing_cup.ROOT
    assert f"{200 / (k * k - 1):.0f}" == "84"
    # All the forms together make the whole tilt: the further roots by McMahon's expansion, Dodge's 5.331 and 8.536 first.
    beyond = [b - 7 / (8 * b) for b in ((n + 0.75) * math.pi for n in range(1, 4000))]
    assert beyond[0] == pytest.approx(5.331, abs=0.01) and beyond[1] == pytest.approx(8.536, abs=0.005)
    assert sum(2 / (r * r - 1) for r in (k, *beyond)) == pytest.approx(1.0, abs=2e-3)


@pytest.mark.parametrize("walk", [MUG, NARROW, BOWL, FOAM, replace(MUG, steps_hz=2.5, dying=0.1)])
def test_the_closed_form_is_the_equation_stepped_from_rest(walk):
    own = 2 * math.pi * sloshing_cup.slosh_hz(walk)
    k, pace = sloshing_cup.ROOT, 2 * math.pi * walk.steps_hz
    share = 2 * k * math.tanh(2 * k * walk.depth_cm / walk.across_cm) / (k * k - 1)

    def rate(t: float, a: float, v: float) -> tuple[float, float]:
        cup = -walk.sway_mm * pace**2 * math.cos(pace * t) - 4 * walk.second_mm * pace**2 * math.cos(2 * pace * t)
        return v, -share * cup - 2 * walk.dying * v - own * own * a

    a = v = t = 0.0
    h = 0.0005
    for step in range(1, 6001):
        k1 = rate(t, a, v)
        k2 = rate(t + h / 2, a + h / 2 * k1[0], v + h / 2 * k1[1])
        k3 = rate(t + h / 2, a + h / 2 * k2[0], v + h / 2 * k2[1])
        k4 = rate(t + h, a + h * k3[0], v + h * k3[1])
        a += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])
        v += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
        t = step * h
        if step % 1000 == 0:
            assert sloshing_cup.wave_mm(walk, t) == pytest.approx(a, abs=1e-6)
    assert sloshing_cup.wave_mm(walk, 0.0) == pytest.approx(0.0, abs=1e-9)


def test_the_settled_wave_is_the_walk_s_after_half_a_minute():
    looked = max(abs(sloshing_cup.wave_mm(MUG, 25 + k / 1000)) for k in range(5000))
    assert looked == pytest.approx(coffeespill_figures(MUG).most_mm, rel=1e-3)


def test_the_engine_refuses_what_the_page_does_not_offer():
    for change, words in (
        ({"across_cm": 3.9}, "4 to 25 cm across"),
        ({"across_cm": float("nan")}, "4 to 25 cm across"),
        ({"depth_cm": 9.1}, "1 to 9 cm deep"),
        ({"steps_hz": 0.9}, r"1 to 2\.5 steps"),
        ({"sway_mm": 10.1}, "0 to 10 mm with the steps"),
        ({"second_mm": -0.1}, "0 to 2 mm with the second beat"),
        ({"dying": 0.0}, r"0\.1 to 4 a second"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(MUG, **change)
    for t in (-0.1, 30.1):
        with pytest.raises(ValueError, match="watched for 30 s"):
            sloshing_cup.wave_mm(MUG, t)


def test_the_checks_hold_and_say_what_their_words_say():
    held = {r.key: r for r in results("coffeespill")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    said = {"mug": "3.34", "bowl": "1.69", "steps": "2.69", "fits": "16.9", "moment": "5.67"}
    for key, words in said.items():
        assert f"{held[key].measured:.{len(words.split('.')[1])}f}" == words, key
    assert [key for key, r in held.items() if r.derived] == ["steps", "fits", "moment"]
    # The words' own steps by hand.
    assert f"{2 * 1.841 / (1.841**2 - 1):.2f}" == "1.54"
    assert f"{(2 * math.pi * 1.7) ** 2:.0f}" == "114" and f"{(2 * math.pi * 3.338) ** 2:.0f}" == "440"
    assert f"{1.54 * 5 * 114 / (440 - 114):.1f}" == "2.7"
    assert f"{2 * math.pi * 3.338:.0f}" == "21" and f"{1.54 * 0.7 * 21 / (2 * 0.67):.1f}" == "16.9"
