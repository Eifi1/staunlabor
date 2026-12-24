"""The tray of balls that order themselves against what its page states.

Every figure in the page's catalogue sentences is asserted here, most of them against the
English sentence itself: 90.7 % of the plane under balls in rows and 78.5 % in squares, the
stacks 7.06 and 8 ball widths high; 74.05 % of space and 68 % in iron; copper's 8.93 and
gold's 19.28 g/cm³ against NIST's table; the balls with six neighbours after stops of 0 to
8 seconds, one of them shaken again here (the port's test shakes more of them again); squares
that break up under weak shaking; a gap that is filled from above; a lone
ball as high on average as the shaking is strong; the rounds, the bounds, the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
import statistics
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import packing_attempt, packing_look, sphere_packing

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
WORDS: dict[str, Any] = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]
SAID = WORDS["packing"]

#: What the sources state and the page repeats.
#: Reis, Ingale and Shattuck, cond-mat/0603408: "stainless steel spheres (diameter D=1.191mm)";
#: "the system freezes at φs = 0.719 in excellent agreement with … φs(sim) = 0.716".
STEEL_MM, STEEL_ORDERS_FROM, DISCS_ORDER_FROM = 1.191, 0.719, 0.716
#: Wikipedia, "Random close pack": "a maximum volume fraction of about 64%".
RANDOM_SHARE = 0.64
#: Wikipedia on Metropolis and others 1953: "a system of 224 particles"; a cycle "took about three minutes".
DISCS_1953, MINUTES_1953 = 224, "three"


def test_rows_cover_90_7_percent_and_squares_78_5():
    # A disc of diameter 1 in its six-sided cell of √3/2, and in its square.
    rows, squares = math.pi / 4 / sphere_packing.ROW, math.pi / 4
    assert rows == pytest.approx(math.pi / (2 * math.sqrt(3)), rel=1e-15)
    assert f"{100 * rows:.1f} %" == "90.7 %" and "90.7 %" in SAID["model"]["rows"]
    assert f"{100 * squares:.1f} %" == "78.5 %" and "78.5 %" in SAID["model"]["squares"]
    assert "1890" in SAID["model"]["rows"] and "1942" in SAID["model"]["rows"]


def test_eight_rows_in_the_hollows_stand_7_06_ball_widths_high_and_squares_8():
    assert f"{1 + 7 * sphere_packing.ROW:.2f}" == "7.06"
    # A ball in the hollow between two touching ones touches both.
    assert math.hypot(0.5, sphere_packing.ROW) == pytest.approx(1, rel=1e-15)
    assert 8 * 6 == 48 and "Forty-eight" in SAID["stacks"]["caption"]


def test_laid_by_hand_every_ball_inside_has_six_neighbours_in_rows_and_four_in_squares():
    rows = packing_look(sphere_packing.in_rows())
    assert len(rows.neighbours) == sphere_packing.BALLS == 195 and "195 balls" in SAID["computed"]["history"]
    assert rows.inner == rows.with_six == 140 and rows.six_share == 1.0
    assert rows.grains == [140]
    # One direction all over: level.
    assert {d for d, i in zip(rows.direction, rows.inside, strict=True) if i} == {0.0}
    squares = packing_look(sphere_packing.in_squares())
    assert squares.with_six == 0 and squares.grains == []
    assert {n for n, i in zip(squares.neighbours, squares.inside, strict=True) if i} == {4}


def test_a_ball_taken_out_leaves_six_without_their_six():
    full = sphere_packing.in_rows()
    look = packing_look(sphere_packing.without(full, 88))
    x, y = full[88]
    short = [
        p
        for p, n, i in zip(sphere_packing.without(full, 88), look.neighbours, look.inside, strict=True)
        if i and n == 5
    ]
    assert len(short) == 6 and all(math.dist(p, (x, y)) == pytest.approx(1) for p in short)


def test_a_gap_is_filled_from_above_at_strength_one_half():
    full = sphere_packing.in_rows()
    hole = full[88]
    for seed in (2, 3):
        tray = sphere_packing.Tray(sphere_packing.without(full, 88), seed)
        for _ in range(1500):
            tray.sweep(0.5)
        assert min(math.dist(p, hole) for p in tray.places()) < 0.6
    assert "strength 0.5" in SAID["sweet"]["gap"]


def test_after_a_stop_at_once_44_percent_have_six_neighbours_as_the_page_begins():
    places = packing_attempt(sphere_packing.Shake())
    look = packing_look(places)
    assert (look.with_six, look.inner) == (65, 148) and round(100 * look.six_share) == 44
    assert sphere_packing.ATTEMPTS[0][sphere_packing.START_SEED - 1] == 44
    assert look.grains == [30, 16, 5]
    # No ball in another's place, none outside.
    assert min(math.dist(a, b) for i, a in enumerate(places) for b in places[:i]) >= 1
    assert all(0.5 <= x <= 19.5 and 0.5 <= y <= 13.5 for x, y in places)


def test_the_slower_the_shaking_fades_the_more_balls_have_six_neighbours():
    means = {fade: statistics.mean(shares) for fade, shares in sphere_packing.ATTEMPTS.items()}
    assert all(len(shares) == 20 for shares in sphere_packing.ATTEMPTS.values())
    assert [f"{means[fade]:.0f}" for fade in (0, 1, 2, 4, 8)] == ["38", "61", "72", "78", "84"]
    said = SAID["computed"]["table"]
    assert "38, 61, 72, 78 and 84 %" in said and "0, 1, 2, 4 and 8 s" in said and "strength 2" in said
    assert sphere_packing.ATTEMPTS_STRENGTH == 2.0
    assert (min(sphere_packing.ATTEMPTS[4]), max(sphere_packing.ATTEMPTS[4])) == (54, 87) and "54 to 87 %" in said


def test_squares_break_up_under_weak_shaking():
    tray = sphere_packing.Tray(sphere_packing.in_squares(), 1)
    for _ in range(2000):
        tray.sweep(0.2)
    look = packing_look(tray.places())
    four = sum(1 for n, i in zip(look.neighbours, look.inside, strict=True) if i and n == 4)
    # All of them had four; now not a third has, and a quarter have six.
    assert four < look.inner / 3 and look.with_six > look.inner / 4


def test_space_is_filled_to_74_05_percent_at_most_and_iron_s_cube_to_68():
    share = sphere_packing.closest_share()
    assert share == pytest.approx(math.pi / (3 * math.sqrt(2)), rel=1e-15) and f"{100 * share:.2f}" == "74.05"
    assert 6 + 3 + 3 == 12 and "twelve others: six in its own layer" in SAID["model"]["space"]
    # Two balls to a cube whose body diagonal is four radii.
    iron = 2 * 4 / 3 * math.pi / (4 / math.sqrt(3)) ** 3
    assert f"{100 * iron:.0f} %" == "68 %" and "68 %" in SAID["model"]["atoms"]
    assert f"{100 * RANDOM_SHARE:.0f} %" in SAID["model"]["kepler"]


def test_copper_and_gold_weigh_what_four_atoms_to_a_cube_give():
    said = SAID["model"]["metals"]
    assert f"{sphere_packing.density_g_cm3('copper'):.2f}" == "8.93" and "8.93" in said and "8.96" in said
    assert f"{sphere_packing.density_g_cm3('gold'):.2f}" == "19.28" and "19.28" in said and "19.32" in said
    for metal, (side, _, table) in sphere_packing.METALS.items():
        assert f"a = {side:.1f} pm" in said
        assert sphere_packing.density_g_cm3(metal) == pytest.approx(table, rel=0.004)
    with pytest.raises(ValueError, match="the metals are"):
        sphere_packing.density_g_cm3("iron")


def test_a_lone_ball_is_as_high_on_average_as_the_shaking_is_strong():
    for strength, seed in ((0.2, 1), (0.5, 2)):
        assert sphere_packing.mean_height(strength, 60_000, seed) == pytest.approx(strength, rel=0.06)


def test_an_attempt_is_a_second_at_full_strength_the_fade_and_half_a_second_of_rest():
    shake = sphere_packing.Shake(2.0, 4.0)
    assert sphere_packing.plan(shake) == 3000 + 12_000 + 1500
    assert sphere_packing.HARD_SWEEPS == sphere_packing.SWEEPS_PER_S == 3000 and sphere_packing.REST_SWEEPS == 1500
    strengths = [sphere_packing.strength_at(shake, k) for k in range(sphere_packing.plan(shake))]
    assert strengths[:3000] == [2.0] * 3000 and strengths[-1500:] == [0.0] * 1500
    assert strengths[8999] == pytest.approx(1.0) and strengths == sorted(strengths, reverse=True)
    # Without a fade the rest follows at once.
    assert sphere_packing.strength_at(sphere_packing.Shake(), 3000) == 0.0
    for figure in ("3000 rounds", "1500 rounds", f"{sphere_packing.NEAR:g}"):
        assert figure in SAID["computed"]["steps"]


def test_the_page_repeats_what_the_sources_state():
    assert f"{STEEL_MM:.2f} mm" in SAID["computed"]["steel"]
    assert f"{100 * STEEL_ORDERS_FROM:.1f} %" in SAID["computed"]["steel"]
    assert pytest.approx(DISCS_ORDER_FROM, rel=0.005) == STEEL_ORDERS_FROM  # "nearly as computed hard discs do"
    assert f"{DISCS_1953} discs" in SAID["computed"]["history"]
    assert f"{MINUTES_1953} minutes a round" in SAID["computed"]["history"]


def test_an_empty_tray_and_a_window_half_covered_are_read_soberly():
    assert sphere_packing.covered([]) == 0.0
    alone = packing_look([(10.0, 0.5)])
    assert alone.inner == 0 and alone.six_share == 0.0 and alone.direction == [0.0]
    # One disc wholly inside the window of 18 by 7 ball widths.
    assert sphere_packing.covered([(10.0, 5.0)]) == pytest.approx(math.pi / 4 / 126, rel=0.002)


def test_refuses_what_the_tray_cannot_do():
    for strength in (0.05, 4.1, math.nan):
        with pytest.raises(ValueError, match="the strength is"):
            sphere_packing.Shake(strength)
    for fade in (-1.0, 10.5, math.inf):
        with pytest.raises(ValueError, match="the shaking fades"):
            sphere_packing.Shake(2.0, fade)
    with pytest.raises(ValueError, match="the seed is"):
        sphere_packing.Shake(seed=-1)
    with pytest.raises(ValueError, match="outside the tray"):
        sphere_packing.Tray([(0.2, 1.0)], 1)
    with pytest.raises(ValueError, match="in one place"):
        sphere_packing.Tray([(1.0, 1.0), (1.01, 1.0)], 1)
    rows = sphere_packing.in_rows()
    with pytest.raises(ValueError, match="no such ball"):
        sphere_packing.without(rows, 195)
    with pytest.raises(ValueError, match="at most 20"):
        sphere_packing.without(rows[:175], 0)
    with pytest.raises(ValueError, match="is watched for"):
        sphere_packing.mean_height(1.0, 0, 1)


def test_the_checks_hold_and_say_what_they_give():
    by_key = {r.key: r for r in results("packing")}
    assert list(by_key) == ["rows", "squares", "gap", "space", "copper", "alone"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    said = WORDS["checks"]["cases"]["packing"]
    assert f"{100 * by_key['rows'].measured:.1f} %" == "90.5 %" and "90.5 %" in said["rows"]["why"]
    assert f"{by_key['copper'].measured:.2f}" == "8.93" and f"{100 * by_key['copper'].deviation:.1f} %" == "0.3 %"
    assert "8.93, 0.3 % less" in said["copper"]["why"]
    assert by_key["gap"].measured == 6.0
    assert "200,000 rounds" in said["alone"]["setting"]
