"""The compost heap's engine against the biology and the heat its page states.

Every figure in the page's catalogue sentences is asserted here: the cardinal
temperatures 5, 55 and 80 °C, the factor 0.10 at 15 °C, 0.78 at 40 °C and 0.75
at the heap's hottest; glucose's 2805 kJ a mole, 15.6 MJ a kilogram, 14.6 kJ a
gram of oxygen; the page's heap of a cubic metre, 0.78 m across its radius,
3.84 m² of dome, 53 % core, 100 kg of food, 0.80 MJ/K; at 50 °C after 2.6 days,
hottest 68.4 °C on day 4.7, 16.5 days at 55 °C or more, 446 W at most, 1.0 g of
oxygen a kilogram an hour, 61 % of its food eaten in twelve weeks, 942 MJ, 262
kWh; half a cubic metre 59.3 °C for 4.9 days, a quarter 28.3 °C, two 72.6 °C
for 29.9 days, four 74.9 °C for 46.2 days; the steady temperatures 44.1, 70.2
and 75.5 °C; turned on day 21 from 52.0 to 34.5 °C, a second peak of 58.3 °C on
day 25.3, 21.3 days hot, 69 % eaten; air at 5 °C, nothing, at 10 °C 7.2 days to
50 °C, at 25 °C 0.9; 30 % food 51.9 °C, 80 % 73.7 °C; the energy kept, the
steps against a finer one; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import compost_figures, compost_heap

pytestmark = pytest.mark.unit

C = compost_heap
PAGE = C.Heap()


def one(value: float, digits: int = 1) -> str:
    return f"{value:.{digits}f}"


def test_the_microbes_work_between_5_and_80_c_best_at_55():
    assert (C.T_MIN_C, C.T_OPT_C, C.T_MAX_C) == (5.0, 55.0, 80.0)
    assert C.rate_factor(55.0) == pytest.approx(1.0, rel=1e-15)
    assert C.rate_factor(5.0) == 0.0 and C.rate_factor(80.0) == 0.0 and C.rate_factor(-3.0) == 0.0
    assert one(C.rate_factor(15.0), 2) == "0.10" and one(C.rate_factor(40.0), 2) == "0.78"
    # Rising to the optimum, falling past it, never above one.
    grid = [5 + 0.25 * i for i in range(301)]
    assert max(C.rate_factor(t) for t in grid) == pytest.approx(1.0, rel=1e-12)
    rising = [C.rate_factor(t) for t in grid if t <= 55]
    falling = [C.rate_factor(t) for t in grid if t >= 55]
    assert rising == sorted(rising) and falling == sorted(falling, reverse=True)
    assert C.RATE_PER_DAY == 0.05


def test_a_kilogram_of_food_gives_glucose_s_15_6_mj_14_6_kj_a_gram_of_oxygen():
    assert C.GLUCOSE_J_MOL == 2_805_000.0
    assert one(C.HEAT_J_KG / 1e6) == "15.6"
    assert one(C.HEAT_J_KG / C.OXYGEN_KG_KG / 1e6) == "14.6"
    assert pytest.approx(6 * 32 / 180.16, rel=1e-3) == C.OXYGEN_KG_KG


def test_the_page_s_heap_a_cubic_metre_in_air_of_15_c():
    assert (PAGE.volume_m3, PAGE.air_c, PAGE.food) == (1.0, 15.0, 0.5)
    f = compost_figures(PAGE)
    assert one(f.radius_m, 2) == "0.78" and one(f.surface_m2, 2) == "3.84"
    assert f.surface_per_m3 == f.surface_m2
    assert one(100 * f.core_share, 0) == "53"
    assert C.food_kg_m3(PAGE) == pytest.approx(100.0, rel=1e-15)
    assert C.DENSITY_KG_M3 == 500.0 and C.WATER_SHARE == 0.6 and C.RIM_M == 0.15
    assert C.LOSS_W_M2_K == 1.5
    # A half and a quarter of a cubic metre: more surface for each cubic metre.
    assert one(compost_figures(C.Heap(volume_m3=0.5)).surface_per_m3, 2) == "4.84"
    assert one(compost_figures(C.Heap(volume_m3=0.25)).surface_per_m3, 2) == "6.09"
    assert one(C.heat_capacity_j_k(PAGE) / 1e6, 2) == "0.80"
    # The dome of a hemisphere of a cubic metre, three times its volume over its radius.
    assert f.surface_m2 == pytest.approx(3 * PAGE.volume_m3 / f.radius_m, rel=1e-12)


def test_it_reaches_50_c_in_2_6_days_and_68_4_c_on_day_4_7():
    f = compost_figures(PAGE)
    assert one(f.warm_d) == "2.6"
    assert one(f.peak_c) == "68.4" and one(f.peak_d) == "4.7"
    assert one(f.hot_d) == "16.5"
    assert one(f.most_w, 0) == "446"
    # The oxygen it takes then, at the low end of Haug's "less than 1 to over 10".
    assert one(f.uptake_g_kg_h) == "1.0" and 0.5 < f.uptake_g_kg_h < 10
    assert one(100 * f.eaten, 0) == "61"
    assert one(f.heat_j / 1e6, 0) == "942" and one(f.heat_j / 3.6e6, 0) == "262"
    # At its hottest the microbes work at three quarters of their best.
    assert one(C.rate_factor(f.peak_c), 2) == "0.75"
    # Hotter than the steady temperature it never gets: it eats as it warms.
    assert f.peak_c < f.steady_c and one(f.steady_c) == "70.2"


@pytest.mark.parametrize(
    ("volume", "peak", "hot"),
    [(0.25, "28.3", "0.0"), (0.5, "59.3", "4.9"), (2.0, "72.6", "29.9"), (4.0, "74.9", "46.2")],
)
def test_the_bigger_the_heap_the_hotter_and_the_longer(volume: float, peak: str, hot: str):
    f = compost_figures(C.Heap(volume_m3=volume))
    assert one(f.peak_c) == peak and one(f.hot_d) == hot


def test_a_quarter_of_a_cubic_metre_never_reaches_50_c_nor_30():
    f = compost_figures(C.Heap(volume_m3=0.25))
    assert f.warm_d is None and f.peak_c < 30
    assert one(f.steady_c) == "44.1"
    assert one(compost_figures(C.Heap(volume_m3=4.0)).steady_c) == "75.5"
    # Every square metre of dome loses alike; a bigger heap has more food behind it.
    heaps = [C.Heap(volume_m3=v) for v in (0.25, 1.0, 4.0)]
    per_m2 = [C.production_w(C.T_OPT_C, C.built(h).core_kg) / C.surface_m2(h) for h in heaps]
    assert per_m2 == sorted(per_m2)


def test_turned_on_day_21_it_drops_to_34_5_c_and_peaks_again_at_58_3():
    s = C.built(PAGE)
    for _ in range(21 * 24):
        s = C.advance(PAGE, s)
    assert one(s.temp_c) == "52.0"
    t = C.turned(PAGE, s)
    assert one(t.temp_c) == "34.5"
    # The heap's food shared out alike: the core's share of it is its share of the heap.
    assert t.core_kg + t.rim_kg == pytest.approx(s.core_kg + s.rim_kg, rel=1e-15)
    assert t.core_kg / (t.core_kg + t.rim_kg) == pytest.approx(C.core_m3(PAGE) / PAGE.volume_m3, rel=1e-12)
    r = C.run(PAGE, (21.0,))
    after = [(d, temp) for d, temp in zip(r.day, r.temp_c, strict=True) if d > 21]
    day, peak = max(after, key=lambda x: x[1])
    assert one(peak) == "58.3" and one(day, 2) == "25.25" and round(day) == 25
    assert r.turns == (21.0,)
    assert one(r.figures.hot_d) == "21.3" and one(100 * r.figures.eaten, 0) == "69"
    # Its first peak is the same; turned when all is eaten, it hardly warms.
    assert r.figures.peak_c == compost_figures(PAGE).peak_c
    late = C.run(PAGE, (60.0,))
    assert max(late.temp_c[60 * 4 + 1 :]) < C.WARM_C


def test_the_air_s_temperature():
    assert compost_figures(C.Heap(air_c=5.0)).peak_c == 5.0, "nothing eats at 5 °C"
    cool = compost_figures(C.Heap(air_c=10.0))
    assert one(cool.warm_d) == "7.2"
    warm = compost_figures(C.Heap(air_c=25.0))
    assert one(warm.warm_d) == "0.9"


def test_the_food():
    assert one(compost_figures(C.Heap(food=0.3)).peak_c) == "51.9"
    assert compost_figures(C.Heap(food=0.3)).hot_d == 0.0
    assert one(compost_figures(C.Heap(food=0.8)).peak_c) == "73.7"


def test_the_heat_is_kept_eaten_food_is_heat_lost_or_held():
    """``H·ΔB = ∫U·A·(T − T_a) dt + C·(T − T_a)`` for the core, by the trapezoid
    rule over every hour of the engine's own steps, and the rim's heat."""
    s = C.built(PAGE)
    start = s
    lost, h = 0.0, C.STEP_S
    for _ in range(C.DAYS * 24):
        before = C.loss_w(PAGE, s.temp_c)
        s = C.advance(PAGE, s)
        lost += h * (before + C.loss_w(PAGE, s.temp_c)) / 2
    held = C.heat_capacity_j_k(PAGE) * (s.temp_c - PAGE.air_c)
    core_heat = C.HEAT_J_KG * (start.core_kg - s.core_kg)
    assert core_heat == pytest.approx(lost + held, rel=2e-4)
    rim_heat = C.HEAT_J_KG * (start.rim_kg - s.rim_kg)
    assert compost_figures(PAGE).heat_j == pytest.approx(core_heat + rim_heat, rel=1e-12)


def test_an_hour_s_step_against_one_ten_times_finer():
    coarse, fine = C.built(PAGE), C.built(PAGE)
    for _ in range(20 * 24):
        coarse = C.advance(PAGE, coarse)
        for _ in range(10):
            fine = C.advance(PAGE, fine, C.STEP_S / 10)
    assert coarse.temp_c == pytest.approx(fine.temp_c, abs=1e-6)
    assert coarse.core_kg == pytest.approx(fine.core_kg, rel=1e-8)


def test_the_samples_every_six_hours_for_twelve_weeks():
    r = C.run(PAGE)
    # The preview's picture, ten days a second, 0.6 s in: day 6, past the hottest.
    assert r.day[24] == 6.0 and one(r.temp_c[24]) == "67.9" and one(100 * r.food_left[24], 0) == "89"
    assert len(r.day) == 84 * 4 + 1 and r.day[-1] == 84.0 and r.day[1] == 0.25
    assert r.temp_c[0] == 15.0 and r.food_left[0] == 1.0
    assert r.food_left == tuple(sorted(r.food_left, reverse=True))
    assert 1 - r.food_left[-1] == pytest.approx(r.figures.eaten, rel=1e-15)


def test_the_refusals():
    with pytest.raises(ValueError, match=r"0\.1 to 8 cubic metres"):
        C.Heap(volume_m3=0.05)
    with pytest.raises(ValueError, match="−10 to 35 °C"):
        C.Heap(air_c=math.nan)
    with pytest.raises(ValueError, match="four fifths"):
        C.Heap(food=0.9)
    with pytest.raises(ValueError, match="at most 6 times"):
        C.run(PAGE, (1.0,) * 7)
    with pytest.raises(ValueError, match="from naught to 84"):
        C.run(PAGE, (85.0,))
    with pytest.raises(ValueError, match="at most an hour"):
        C.advance(PAGE, C.built(PAGE), 7200.0)
    with pytest.raises(ValueError, match="a number"):
        C.rate_factor(math.inf)


def test_the_six_checks_hold():
    found = results("compost")
    assert [r.key for r in found] == ["cardinal", "oxygen", "heatup", "hot", "course", "balance"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("compost")}
    assert one(found["cardinal"].expected, 4) == "0.7461"
    assert one(found["oxygen"].measured, 2) == "14.61" and found["oxygen"].expected == 14.0
    assert one(100 * found["oxygen"].deviation) == "4.4" and found["oxygen"].tolerance == 0.15
    assert one(found["heatup"].measured, 2) == "2.60" and found["heatup"].expected == 2.5
    assert one(100 * found["heatup"].deviation) == "3.9" and found["heatup"].tolerance == 0.2
    assert one(found["hot"].measured) == "68.4" and found["hot"].expected == 65.0
    assert one(100 * found["hot"].deviation) == "5.2" and one(100 * found["hot"].tolerance) == "7.7"
    assert one(found["course"].expected, 2) == "59.18"
    assert one(found["balance"].expected / 1e6, 0) == "942" and found["balance"].tolerance == 1e-9
    assert found["course"].tolerance == 1e-7 and found["course"].deviation < 3e-8
    for r in found.values():
        assert r.setting["volume_m3"] == 1.0 and r.setting["air_c"] == 15.0 and r.setting["food"] == 0.5
