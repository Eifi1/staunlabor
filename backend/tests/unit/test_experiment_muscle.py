"""The muscle's engine against the physics its page states.

Every figure in the page's sentences is asserted here: Hill's muscle, 38 mm long, that
holds 70.7 g and shortens by 5.6 mm; 5 g in 0.16 s with 57 % of the greatest power, 60 g in
3.8 s with 29 %; the best weight, 20.6 g, 3.0 mW; the 12 to 32 g with nine tenths of it; three
tenths of the pull and of the speed at once; 150 g through a gear; the five gears of the
trick; Hill's table; the seven circles of his figure; half of the pull where the curve is a
straight line; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import muscle_figures
from staunlabor.domain.experiments import muscle_force as muscle

pytestmark = pytest.mark.unit

BEST = muscle.best_g()


def test_the_muscle_is_the_one_of_hill_s_figure_12():
    assert f"{muscle.HOLD_G:.1f}" == "70.7" and f"{muscle.RATIO:.3f}" == "0.203"
    assert f"{muscle.FASTEST_CM_S:.1f}" == "5.1"
    assert muscle.LENGTH_CM == 3.8 and muscle.SHORTENS_CM == 0.56
    # b = 0.27 lengths a second, as the figure's legend has it.
    assert f"{muscle.HILL_B_CM_S / muscle.LENGTH_CM:.2f}" == "0.27"
    # 1 g times 1 cm/s is 0.098 mW.
    assert f"{muscle.MW_PER_G_CM_S:.3f}" == "0.098"
    assert muscle.Setup() == muscle.Setup(50.0, 1.0, muscle.RATIO)


@pytest.mark.parametrize("weight", [0.5, 2.4, 10.0, 33.3, 70.0])
def test_pull_and_speed_lie_on_the_printed_hyperbola(weight: float):
    v = muscle.speed_cm_s(weight)
    assert (weight + 14.35) * (v + 1.03) == pytest.approx(87.6, rel=1e-12)


def test_the_hyperbola_runs_within_0_15_cm_s_of_the_seven_circles():
    assert len(muscle.READINGS) == 7
    off = [abs(muscle.speed_cm_s(weight) - speed) for weight, speed in muscle.READINGS]
    assert max(off) < 0.151
    # Only the lightest weight is off by more than 0.06.
    assert max(off[1:]) < 0.06
    # At the heaviest, 66 g, the measured muscle almost stood still; the curve ends at 70.7 g.
    assert max(muscle.READINGS) == (66.0, 0.01)
    assert f"{muscle.speed_cm_s(66.0):.2f}" == "0.06" and muscle.speed_cm_s(muscle.HOLD_G) == pytest.approx(0, abs=1e-9)


def test_a_light_weight_flies_a_heavy_one_creeps_and_neither_is_much_power():
    light = muscle_figures(muscle.Setup(5.0))
    assert f"{light.lift_s:.2f}" == "0.16" and f"{100 * light.share:.0f}" == "57"
    heavy = muscle_figures(muscle.Setup(60.0))
    assert f"{heavy.lift_s:.1f}" == "3.8" and f"{100 * heavy.share:.0f}" == "29"
    start = muscle_figures(muscle.Setup())
    assert f"{start.lift_s:.1f}" == "1.7" and f"{100 * start.share:.0f}" == "54"
    # The heavier, the more work in one lift all the same.
    assert light.work_mj < muscle_figures(muscle.Setup(BEST)).work_mj < start.work_mj < heavy.work_mj


def test_most_power_at_20_6_g_and_nine_tenths_of_it_from_12_to_32():
    best = muscle_figures(muscle.Setup(BEST))
    assert f"{BEST:.1f}" == "20.6" and f"{best.power_mw:.1f}" == "3.0" and best.share == 1.0
    assert f"{best.lift_s:.2f}" == "0.38"
    # No pull on a fine grid does better.
    assert max(muscle.power_mw(k * muscle.HOLD_G / 5000) for k in range(5001)) <= best.power_mw
    low, high = best.good_from_g, best.good_to_g
    assert (low, high) == muscle.span_g(0.9)
    assert f"{low:.0f}" == "12" and f"{high:.0f}" == "32"
    for pull in (low, high):
        assert muscle.power_mw(pull) == pytest.approx(0.9 * best.power_mw, rel=1e-12)


def test_at_the_best_weight_three_tenths_of_the_pull_and_three_tenths_of_the_speed():
    assert f"{100 * BEST / muscle.HOLD_G:.0f}" == "29"
    for ratio in (muscle.RATIO, 0.15, 0.35, 2.0):
        best = muscle.best_g(ratio)
        assert muscle.speed_cm_s(best, ratio) / muscle.FASTEST_CM_S == pytest.approx(best / muscle.HOLD_G, rel=1e-12)
    # That is 8.5 % of the greatest pull times the greatest speed.
    share = muscle.power_mw(BEST) / (muscle.HOLD_G * muscle.FASTEST_CM_S * muscle.MW_PER_G_CM_S)
    assert f"{100 * share:.1f}" == "8.5"


def test_hill_s_table_of_best_loads():
    printed = {0.15: "0.27", 0.20: "0.29", 0.25: "0.31", 0.30: "0.32", 0.35: "0.34"}
    for ratio, share in printed.items():
        assert f"{muscle.best_g(ratio) / muscle.HOLD_G:.2f}" == share
    # The less curved, the more power: a third more at 0.35.
    assert f"{muscle.power_mw(muscle.best_g(0.35), 0.35) / muscle.power_mw(BEST):.2f}" == "1.34"


def test_where_the_curve_is_almost_straight_the_best_pull_is_half_of_the_greatest():
    assert muscle.best_g(100.0) / muscle.HOLD_G == pytest.approx(0.5, abs=0.002)
    assert muscle.speed_cm_s(muscle.HOLD_G / 2, 100.0) == pytest.approx(muscle.FASTEST_CM_S / 2, rel=0.01)


def test_too_heavy_a_weight_does_not_move_and_a_gear_lifts_it_with_full_power():
    stuck = muscle_figures(muscle.Setup(150.0))
    assert not stuck.moves and stuck.power_mw == stuck.work_mj == stuck.lift_s == stuck.rise_cm == 0.0
    assert stuck.pull_share > 2
    assert f"{stuck.best_gear:.2f}" == "0.14"
    geared = muscle_figures(muscle.Setup(150.0, stuck.best_gear))
    assert geared.moves and geared.share == pytest.approx(1.0, rel=1e-12)
    # It rises by 0.8 mm where the muscle shortens by 5.6.
    assert f"{10 * geared.rise_cm:.1f}" == "0.8"
    # What goes into the weight is what the muscle gives.
    into = 150.0 * geared.rises_cm_s * muscle.MW_PER_G_CM_S
    assert into == pytest.approx(geared.power_mw, rel=1e-12)


def test_five_gears_each_half_the_last_keep_95_percent_from_10_to_165_g():
    assert muscle.GEARS == (2.0, 1.0, 0.5, 0.25, 0.125)
    tops = [BEST / gear for gear in muscle.GEARS]
    assert [f"{top:.0f}" for top in tops] == ["10", "21", "41", "82", "165"]
    weights = [tops[0] * (tops[-1] / tops[0]) ** (k / 4000) for k in range(4001)]
    least = min(max(muscle.power_mw(gear * w) for gear in muscle.GEARS) for w in weights)
    assert f"{100 * least / muscle.power_mw(BEST):.0f}" == "95"


def test_refuses_what_has_no_meaning():
    for weight in (0.4, 1001.0, math.nan):
        with pytest.raises(ValueError, match="grams"):
            muscle.Setup(weight)
    for gear in (0.04, 5.1, math.inf):
        with pytest.raises(ValueError, match="the gear"):
            muscle.Setup(10.0, gear)
    for ratio in (0.04, 101.0, math.nan):
        with pytest.raises(ValueError, match="a/F0"):
            muscle.Setup(10.0, 1.0, ratio)
        with pytest.raises(ValueError, match="a/F0"):
            muscle.best_g(ratio)
    for pull in (-1.0, math.nan):
        with pytest.raises(ValueError, match="a pull"):
            muscle.speed_cm_s(pull)
    for share in (0.0, 1.1, math.nan):
        with pytest.raises(ValueError, match="a share"):
            muscle.span_g(share)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("muscle")}
    assert list(found) == ["usual", "table", "forty", "circle", "review", "gear"]
    shown = {
        "usual": ("0.31", "0.309"),
        "table": ("0.34", "0.337"),
        "forty": ("0.58", "0.582"),
        "circle": ("1.82", "1.847"),
        "review": ("0.30", "0.291"),
        "gear": ("2.98", "2.983"),
    }
    for key, (expected, measured) in shown.items():
        assert found[key].deviation <= found[key].tolerance
        assert f"{found[key].expected:.2f}" == expected and f"{found[key].measured:.3f}" == measured
