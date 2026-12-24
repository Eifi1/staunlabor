"""The pulley block's engine against the physics its page states.

Every figure of the page's sentences is asserted here: 100 kg on four strands
of plain sheaves, 306 N; what four, five and six strands take by the sheave; the
limit of 11.1; the 43 strands after which the block's own weight wins; what the
friction holds; the work and the hook; the Crosby Group's tables; the refusals.
"""

from __future__ import annotations

import itertools
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import block_and_tackle as tackle
from staunlabor.domain.experiments import pulleys_figures

pytestmark = pytest.mark.unit

PAGE = tackle.Tackle()
#: The Crosby Group's tables (General Catalog, p. 443), one to twenty and one to ten line parts.
BRONZE = (0.96, 1.87, 2.75, 3.59, 4.39, 5.16, 5.90, 6.60, 7.27, 7.91)
BRONZE += (8.52, 9.11, 9.68, 10.20, 10.70, 11.20, 11.70, 12.20, 12.60, 13.00)
ROLLER = (0.98, 1.94, 2.88, 3.81, 4.71, 5.60, 6.47, 7.32, 8.16, 8.98)
ROLLER += (9.79, 10.60, 11.40, 12.10, 12.90, 13.60, 14.30, 15.00, 15.70, 16.40)
ROLLER_DOWN_TEN = 11.50
BRONZE_DOWN = (1.05, 2.15, 3.28, 4.48, 5.72, 7.03, 8.39, 9.80, 11.30, 12.80)


def test_the_page_s_hand_pulls_as_much_as_25_kg_weigh_and_100_kg_stay_down_on_four_strands():
    f = pulleys_figures(PAGE)
    assert (PAGE.parts, PAGE.load_kg, PAGE.friction, PAGE.sheave_kg, PAGE.hand_n) == (4, 100.0, 0.09, 0.5, 250.0)
    assert f"{f.load_n:.0f}" == "981" and f"{PAGE.hand_n / tackle.G0:.1f}" == "25.5"
    assert f"{f.pull_n:.0f}" == "306" and f"{f.ideal_n:.0f}" == "245" and f"{f.hold_n:.0f}" == "199"
    assert tackle.moves(PAGE) == 0


def test_four_strands_do_without_friction_five_on_roller_bearings_six_on_plain_ones():
    assert [tackle.needed_parts(replace(PAGE, friction=f)) for f in (0.0, 0.04, 0.09)] == [4, 5, 6]
    six = replace(PAGE, parts=6)
    f = pulleys_figures(six)
    assert f"{f.pull_n:.0f}" == "222" and f"{f.hold_n:.0f}" == "121" and tackle.moves(six) == 1
    assert f"{f.work_j:.0f}" == "1331" and f"{100 * f.efficiency:.0f}" == "74" and f"{f.ceiling_n:.0f}" == "1232"
    # From the hand to the last strand the rope gets slacker, from 222 to 132 N.
    strands = tackle.strands_n(six, sinks=False)
    assert [f"{n:.0f}" for n in (strands[0], strands[1], strands[-1])] == ["222", "204", "132"]
    # Between 121 and 222 N the friction holds the load by itself; below, it sinks.
    assert [tackle.moves(replace(six, hand_n=n)) for n in (223.0, 221.0, 122.0, 121.0)] == [1, 0, 0, -1]


def test_the_strands_carry_what_hangs_whichever_way_it_goes():
    for parts in (1, 2, 5, 12):
        for sinks in (False, True):
            t = replace(PAGE, parts=parts)
            assert sum(tackle.strands_n(t, sinks)[1:]) == pytest.approx(tackle.hung_n(t, parts), rel=1e-12)
    assert tackle.hung_n(PAGE, 7) == pytest.approx(101.5 * tackle.G0, rel=1e-15)


def test_without_friction_the_hand_pulls_the_nth_part_and_works_as_much():
    for parts in range(1, 13):
        f = pulleys_figures(tackle.Tackle(parts=parts, friction=0.0, sheave_kg=0.0))
        assert f.pull_n == pytest.approx(f.load_n / parts, rel=1e-12) == f.hold_n
        assert f.work_j == pytest.approx(f.load_n, rel=1e-12) and f.efficiency == pytest.approx(1.0, rel=1e-12)
        assert f.ceiling_n == pytest.approx(f.load_n * (1 + 1 / parts), rel=1e-12)
        assert f.most_gain is None and f.best_parts is None
    # One sheave under the ceiling makes nothing lighter, and the ceiling bears it twice.
    one = pulleys_figures(tackle.Tackle(parts=1, friction=0.0, sheave_kg=0.0))
    assert one.gain == 1.0 and f"{one.ceiling_n:.0f}" == "1961"


def test_friction_sets_a_limit_11_times_on_plain_sheaves_25_on_roller_bearings():
    assert f"{pulleys_figures(PAGE).most_gain:.1f}" == "11.1"
    assert pulleys_figures(replace(PAGE, friction=0.04)).most_gain == pytest.approx(25.0)
    light = replace(PAGE, sheave_kg=0.0)
    pulls = tackle.pulls_n(light)
    # Weightless sheaves: each further strand helps, less and less, down to 88 N.
    assert all(b < a for a, b in itertools.pairwise(pulls[:200]))
    assert f"{pulls[-1]:.0f}" == "88" and pulls[-1] == pytest.approx(light.load_kg * tackle.G0 * 0.09, rel=1e-12)
    assert tackle.best_parts(light) is None and tackle.needed_parts(replace(light, hand_n=88.0)) is None


def test_the_block_s_own_weight_turns_the_curve_after_43_strands_and_100_newtons():
    pulls = tackle.pulls_n(PAGE)
    assert tackle.best_parts(PAGE) == 43 and f"{pulls[42]:.0f}" == "100"
    assert f"{pulls[11]:.0f}" == "141"
    # Half the pull of six strands takes seven times the rope.
    assert pulls[42] == min(pulls) and pulls[99] > 1.1 * pulls[42]
    assert tackle.best_parts(replace(PAGE, sheave_kg=5.0)) == 21


def test_the_sums_are_the_oil_industry_s_formula():
    for k in (1.02, 1.04, 1.09, 1.2):
        for n in (1, 2, 6, 12):
            assert tackle.lifted_strands(k - 1, n) / n == pytest.approx((k**n - 1) / (k**n * n * (k - 1)), rel=1e-12)


def test_the_crosby_group_s_tables_are_met_with_one_friction_factor_each():
    for table, friction in ((BRONZE, 0.045), (ROLLER, 0.02)):
        for parts, ratio in enumerate(table, start=1):
            assert tackle.lifted_strands(friction, parts) == pytest.approx(ratio, rel=6e-3)
    for parts, factor in enumerate(BRONZE_DOWN, start=1):
        assert tackle.lowered_strands(0.045, parts) == pytest.approx(factor, rel=7e-3)
    # The anti-friction sheaves' 1.02 fits their table for lifting only: lowering it falls 3 % short.
    assert f"{tackle.lowered_strands(0.02, 10):.2f}" == "11.17"
    assert f"{100 * (1 - tackle.lowered_strands(0.02, 10) / ROLLER_DOWN_TEN):.0f}" == "3"


def test_the_rope_runs_steadily_so_more_strands_lift_more_slowly():
    six = replace(PAGE, parts=6)
    # A metre up takes six metres of rope, ten seconds at 0.6 m/s.
    assert tackle.ROPE_M_S == 0.6 and tackle.TOP_M == 1.0
    assert tackle.height_after(six, 0.0, 5.0) == pytest.approx(0.5)
    assert tackle.height_after(six, 0.0, 11.0) == 1.0
    assert tackle.height_after(replace(six, hand_n=50.0), 0.2, 9.0) == 0.0
    assert tackle.height_after(PAGE, 0.3, 9.0) == 0.3


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"parts": 0}, "whole strands"),
        ({"parts": 2.0}, "whole strands"),
        ({"load_kg": 0.5}, "the load is"),
        ({"friction": 0.3}, "a quarter"),
        ({"sheave_kg": -1.0}, "a sheave weighs"),
        ({"hand_n": float("nan")}, "the hand pulls"),
    ],
)
def test_what_is_no_tackle_is_refused(values: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        tackle.Tackle(**values)  # type: ignore[arg-type]


def test_a_height_beyond_the_top_and_time_backwards_are_refused():
    for height, seconds in ((1.5, 1.0), (0.5, -1.0)):
        with pytest.raises(ValueError, match="time runs on"):
            tackle.height_after(PAGE, height, seconds)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("pulleys")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {key: f"{r.measured:.4g}" for key, r in found.items()}
    assert said == {
        "golden_rule": "980.7",
        "six_hundred": "444.8",
        "hook": "1226",
        "plain": "0.7477",
        "lifting": "7.913",
        "lowering": "12.84",
    }
