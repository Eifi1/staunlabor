"""The glugging bottle's engine against the physics and the experiments its page states.

Every figure in the page's sentences is asserted here: the half-litre bottle's times glugging and swirled, how far the air
must thin to hold the water, the rhythm and the size of a glug, the cores that pay and those that do not, the wide and
the narrow opening, the measured bottles; that the vortex is the one that lets out most; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glugging_bottle as engine
from staunlabor.domain.experiments import glugging_figures

pytestmark = pytest.mark.unit

PAGE = engine.Bottle()
#: Mayer 2019: the bottles behind the 3.7. Schwefler et al. 2023, fig. 2: the half-litre bottle filmed, whole and with its
#: end cut off, s ("∼8 s", "∼1 s").
BOTTLES, FILMED_S, FILMED_OPEN_S = 454, 8.0, 1.0
LAB = engine.Bottle(height_cm=44.7, width_cm=11.0, opening_mm=30.0, neck_cm=0.0)


def _swirled(core: float) -> float:
    return glugging_figures(replace(PAGE, core_percent=core)).swirl_s


def test_half_a_litre_glugs_out_in_8_5_seconds_and_swirled_in_2_6():
    f = glugging_figures(PAGE)
    assert f"{f.litres:.2f}" == "0.49"
    assert (f"{f.glug_s:.1f}", f"{f.swirl_s:.1f}", f"{f.open_s:.1f}") == ("8.5", "2.6", "1.5")
    assert f"{f.glug_s / f.swirl_s:.1f}" == "3.2"
    assert f"{f.turns_s:.1f}" == "1.0"  # once round a second along the wall


def test_the_air_holds_the_water_once_it_is_1_5_percent_thinner():
    f = glugging_figures(PAGE)
    assert f"{f.holds_pa:.0f}" == "1566"
    assert f"{100 * f.holds_pa / engine.OUTSIDE_PA:.1f}" == "1.5"


def test_half_empty_it_glugs_ten_times_a_second_a_bubble_as_wide_as_the_opening():
    f = glugging_figures(PAGE)
    assert f"{1 / f.period_s:.0f}" == "10"
    assert f"{f.gulp_ml:.1f}" == "5.7"
    ball_mm = (6 * f.gulp_ml / math.pi) ** (1 / 3) * 10
    assert f"{ball_mm:.0f}" == "22" == f"{PAGE.opening_mm:.0f}"
    assert f"{f.glugs:.0f}" == "119"


def test_the_glugs_are_the_time_over_the_period_summed():
    n = 20_000
    speed = PAGE.height_m / glugging_figures(PAGE).glug_s
    # In the root of the air's height the summand stays finite at the full bottle.
    root = math.sqrt(PAGE.height_m)
    summed = 0.0
    for k in range(n):
        y = (k + 0.5) / n * root
        summed += 2 * y * root / n / engine.period_s(PAGE, y * y) / speed
    assert engine.glugs(PAGE, PAGE.height_m) == pytest.approx(summed, rel=1e-6)
    assert engine.glugs(PAGE, 0.0) == 0


def test_the_vortex_lets_out_as_much_as_any_core_could():
    # Bernoulli on the core: (1 − y)·√(1 − S/y) of Torricelli's flow for a core of the share y; the page's x is its best.
    for x in (0.05, 0.25, 0.6):
        s = 2 * x * x / (1 + x)
        best = max((1 - y) * math.sqrt(1 - s / y) for y in (s + (1 - s) * k / 20_000 for k in range(1, 20_000)))
        assert best == pytest.approx(math.sqrt((1 - x) ** 3 / (1 + x)), rel=1e-6)


def test_the_air_lost_in_the_core_balances_the_flow():
    # The water's own flow, put into the air's loss and the vortex's law, gives itself back.
    x = 0.25
    v = math.sqrt(2 * engine.G0 * PAGE.height_m) * engine.open_s(PAGE) / engine.swirl_s(PAGE)
    lost = engine.AIR_LOSS * engine.AIR / 2 * (v / x) ** 2
    driving = 2 * (engine.G0 * PAGE.height_m - lost / engine.WATER)
    assert v == pytest.approx(math.sqrt(driving * (1 - x) ** 3 / (1 + x)))


def test_a_core_of_15_to_65_percent_is_twice_as_fast_and_one_of_80_is_slower_than_glugging():
    glugging = glugging_figures(PAGE).glug_s
    twice = [c for c in range(10, 96) if _swirled(c) <= glugging / 2]
    assert (twice[0], twice[-1]) == (15, 65)
    slower = [c for c in range(10, 96) if _swirled(c) > glugging]
    assert (slower[0], slower[-1]) == (80, 95)
    fastest = min(range(10, 96), key=_swirled)
    assert fastest == 31 and f"{_swirled(31):.1f}" == "2.0"
    assert f"{_swirled(85):.0f}" == "14"


def test_a_wide_opening_empties_much_faster():
    wide, narrow = (glugging_figures(replace(PAGE, opening_mm=mm)).glug_s for mm in (30, 18))
    assert (f"{wide:.1f}", f"{narrow:.1f}") == ("3.7", "13.3")
    assert glugging_figures(replace(PAGE, opening_mm=18)).glug_s / glugging_figures(
        replace(PAGE, opening_mm=27)
    ).glug_s == pytest.approx(1.5**2.5)
    assert f"{1.5**2.5:.1f}" == "2.8"


def test_the_neck_changes_the_rhythm_and_not_the_times():
    short, long = (glugging_figures(replace(PAGE, neck_cm=cm)) for cm in (0, 8))
    assert (short.glug_s, short.swirl_s, short.open_s) == (long.glug_s, long.swirl_s, long.open_s)
    assert short.period_s < long.period_s


def test_the_half_litre_bottle_on_film_whole_and_with_its_end_cut_off():
    f = glugging_figures(PAGE)
    assert f.glug_s == pytest.approx(FILMED_S, rel=0.08)
    # The model without an end takes about one and a half times as long as the film.
    assert f"{f.open_s / FILMED_OPEN_S:.1f}" == "1.5"
    assert (BOTTLES, engine.MAYER) == (454, 3.7)


def test_what_was_measured_and_what_the_rule_says():
    # Mayer 2019, fig. 2: a syrup bottle, 375 mL, 18.3 mm, 6.61 s on average of 100 runs.
    width = 0.06
    syrup = engine.Bottle(375e-6 / (math.pi * width**2 / 4) * 100, width * 100, 18.3)
    assert f"{glugging_figures(syrup).glug_s:.1f}" == "9.8"
    assert f"{1 - 6.61 / 9.78:.2f}" == "0.32"  # a third off, as Clanet and Searby's rule on average: 34 %
    # Perez et al. 2026: about 6 a second in a tube of 4.25 litres with a hole of 30 mm, 21 cm of water in it.
    assert f"{1 / engine.period_s(LAB, 0.237):.1f}" == "5.4"
    f = glugging_figures(LAB)
    assert f"{f.litres:.2f}" == "4.25" and f"{f.glug_s:.0f}" == "32"


def test_the_level_falls_evenly_glugging_and_ever_more_slowly_swirled():
    f = glugging_figures(PAGE)
    assert engine.level_m(PAGE, f.glug_s / 2, False) == pytest.approx(PAGE.height_m / 2)
    assert engine.level_m(PAGE, f.swirl_s / 2, True) == pytest.approx(PAGE.height_m / 4)
    assert engine.level_m(PAGE, 99, False) == engine.level_m(PAGE, 99, True) == 0


def test_the_body_is_wide_enough_to_leave_its_own_speed_out():
    widest = engine.Bottle(width_cm=engine.WIDTH_CM[0], opening_mm=engine.OPENING_MM[1])
    assert 1 / math.sqrt(1 - 1 / widest.widening**2) < 1.08


def test_the_engine_refuses_what_is_no_bottle():
    for change, words in (
        ({"height_cm": 7.0}, "8 to 50 cm high"),
        ({"width_cm": math.nan}, "5 to 12 cm wide"),
        ({"opening_mm": 31.0}, "18 to 30 mm wide"),
        ({"neck_cm": -1.0}, "0 to 8 cm long"),
        ({"core_percent": 100.0}, "10 to 95 %"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for air in (-0.01, 0.17):
        with pytest.raises(ValueError, match="as high as the bottle"):
            engine.period_s(PAGE, air)
        with pytest.raises(ValueError, match="as high as the bottle"):
            engine.glugs(PAGE, air)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("glugging")}
    assert list(found) == ["scaling", "filmed", "rhythm", "spring", "torricelli", "swirl"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["spring", "swirl"]
    assert f"{found['scaling'].expected:.1f}" == "33.2" and f"{found['scaling'].measured:.1f}" == "32.2"
    assert f"{found['spring'].expected:.4f}" == "0.0979"
    assert f"{found['torricelli'].expected:.2f}" == "1.51"
    assert f"{found['swirl'].expected:.2f}" == "2.62"
