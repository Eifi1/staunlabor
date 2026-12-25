"""The falling chimney: every figure the page's prose states, and the model against what it was derived from.

The words themselves are read here too: the numbers in the seven catalogues are the ones asserted below.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import falling_chimney as engine
from staunlabor.domain.experiments.falling_chimney import Chimney, fall

PAGE = Chimney()
WHOLE = Chimney(strength_kpa=4000.0)
BLOCKS = Chimney(0.76, 24.0, 0.0, 2.0)
STICK = Chimney(1.0, 40.0, 4000.0, 60.0)
G = 9.80665
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"


def test_the_pages_chimney_breaks_22_m_up_before_it_leans_by_20_degrees():
    broken = fall(PAGE)
    assert broken.break_share * 50 == pytest.approx(22.0, abs=0.05)
    assert broken.break_share == pytest.approx(0.44, abs=0.005)
    assert math.degrees(broken.break_rad) == pytest.approx(19.0, abs=0.05)
    assert broken.break_s == pytest.approx(3.71, abs=0.005)
    assert broken.ground_s == pytest.approx(6.11, abs=0.006)
    assert broken.stone_s == pytest.approx(3.19, abs=0.005)


def test_the_same_chimney_2_m_tall_comes_down_whole_and_100_m_tall_breaks_sooner():
    assert fall(replace(PAGE, height_m=2.0)).break_s is None
    assert math.degrees(fall(replace(PAGE, height_m=100.0)).break_rad) == pytest.approx(16.6, abs=0.05)


def test_the_stronger_it_is_the_later_and_lower_it_breaks_and_with_3500_kpa_it_stays_whole():
    fallen = [fall(replace(PAGE, strength_kpa=s)) for s in (0.0, 100.0, 200.0, 500.0, 1000.0, 2000.0, 3400.0)]
    leans = [f.break_rad for f in fallen]
    shares = [f.break_share for f in fallen]
    assert leans == sorted(leans)
    assert shares == sorted(shares, reverse=True)
    assert shares[4] == pytest.approx(0.37, abs=0.005)
    assert fall(replace(PAGE, strength_kpa=3500.0)).break_s is None


def test_loose_blocks_break_almost_exactly_in_the_middle():
    for slender in (10.0, 24.0, 60.0):
        broken = fall(replace(PAGE, slender=slender, strength_kpa=0.0, tilt_deg=0.5))
        assert broken.break_share == pytest.approx(0.5, abs=0.007)
        assert math.tan(broken.break_rad) == pytest.approx(8 / (3 * slender), rel=0.07)
    assert fall(BLOCKS).break_share == pytest.approx(0.501, abs=0.001)


def test_it_mostly_breaks_between_a_third_and_a_half():
    # Over heights, shapes and strengths of real chimneys (5 to 20 widths, Varieschi and Kamiya).
    shares = [
        broken.break_share
        for height in (20.0, 50.0, 100.0)
        for slender in (5.0, 10.0, 20.0)
        for strength in (100.0, 200.0, 500.0)
        if (broken := fall(Chimney(height, slender, strength, 5.0))).break_s is not None
    ]
    assert len(shares) == 27
    assert sum(1 / 3 <= share <= 0.51 for share in shares) == 27


def test_the_turn_asks_more_than_gravity_gives_beyond_two_thirds():
    assert engine.demand(2 / 3) == pytest.approx(1)
    assert engine.demand(0.6) < 1 < engine.demand(0.7)


def test_the_bending_is_greatest_at_a_third_and_naught_at_both_ends():
    shares = [k / 3000 for k in range(3001)]
    assert max(shares, key=lambda x: engine.bending(x, 1.0)) == pytest.approx(1 / 3)
    assert engine.bending(0, 1.0) == engine.bending(1, 1.0) == 0


def test_the_moment_is_the_one_the_upper_part_needs():
    # d'Alembert on the part above x: gravity's and the turn's moments about the cut, summed bit by bit.
    theta, n = 0.6, 20_000
    for x in (0.0, 0.2, 1 / 3, 0.7):
        cells = (x + (1 - x) * (k + 0.5) / n for k in range(n))
        needed = sum((engine.demand(r) - 1) * math.sin(theta) * (r - x) * (1 - x) / n for r in cells)
        assert engine.bending(x, theta) == pytest.approx(needed, abs=1e-8)


def test_the_weakest_place_is_the_highest_point_of_the_pull():
    for chimney in (PAGE, BLOCKS, STICK, replace(PAGE, tilt_deg=40.0)):
        for degrees in (45.0, 60.0, 90.0):
            theta = math.radians(degrees)
            worst = engine.weakest(chimney, theta)
            by_hand = max(engine.pull_pa(chimney, theta, k / 5000) for k in range(5001))
            assert worst.pull_pa == pytest.approx(by_hand, rel=1e-6)


def test_as_it_stands_the_front_is_pressed_everywhere_and_the_foot_carries_the_weight():
    start = engine.lean(PAGE)
    assert engine.weakest(PAGE, start) is None
    assert engine.pull_pa(PAGE, start, 0.0) == pytest.approx(-2000 * G * 50 * math.cos(start))


def test_the_pull_is_the_papers_equation_16_from_the_upright():
    # sigma a^2/(m g) as printed there, with the start all but upright.
    nearly = Chimney(50.0, 24.0, 200.0, 0.5)
    for degrees in (10.0, 30.0, 60.0):
        theta = math.radians(degrees)
        for x in (0.1, 0.4, 0.8):
            paper = -0.5 * (1 - x) * ((5 + 3 * x) * math.cos(theta) - 3 * (1 + x))
            paper += 1.5 * 24 * math.sin(theta) * x * (1 - x) ** 2
            assert engine.pull_pa(nearly, theta, x) / (2000 * G * 50) == pytest.approx(paper, abs=1e-4)


def test_the_top_outdoes_the_stone_from_36_degrees_or_at_once_within_35_of_the_ground():
    nearly = replace(PAGE, tilt_deg=0.5)
    assert engine.top_drop(nearly, math.radians(36.0)) < 1 < engine.top_drop(nearly, math.radians(36.5))
    for tilt, faster in ((54.6, False), (54.8, True)):
        stick = replace(STICK, tilt_deg=tilt)
        assert (engine.top_drop(stick, engine.lean(stick)) > 1) is faster


def test_the_tops_gain_of_speed_is_what_the_time_loop_does():
    moments = fall(WHOLE).moments
    k = 400
    height = [50 * math.cos(m.lower) for m in moments[k - 1 : k + 2]]
    h = moments[k].t - moments[k - 1].t
    falling = -(height[0] - 2 * height[1] + height[2]) / h**2
    assert falling / G == pytest.approx(engine.top_drop(WHOLE, moments[k].lower), rel=1e-4)


def test_the_stick_reaches_the_ground_before_the_ball_and_the_tall_chimney_after_the_stone():
    stick = fall(STICK)
    assert stick.break_s is None
    assert stick.ground_s < stick.stone_s
    assert fall(WHOLE).ground_s > fall(WHOLE).stone_s
    # A tall chimney takes longer than a short one, by the root of the height, and its top lands faster.
    assert fall(replace(WHOLE, height_m=5.0)).ground_s == pytest.approx(fall(WHOLE).ground_s / math.sqrt(10))


def test_the_tall_chimneys_top_lands_faster_than_the_short_ones():
    def lands_m_s(height_m: float) -> float:
        before, last = fall(Chimney(height_m, strength_kpa=5000.0)).moments[-2:]
        return height_m * (last.lower - before.lower) / (last.t - before.t)

    assert lands_m_s(50.0) == pytest.approx(38.3, abs=0.05)
    assert lands_m_s(5.0) == pytest.approx(12.1, abs=0.05)


def test_the_two_pieces_keep_their_energy():
    # Height and speeds after the break against the energy just at the break; masses as the lengths.
    broken = fall(PAGE)
    a, b = broken.break_share * 50, (1 - broken.break_share) * 50
    after = [m for m in broken.moments if m.t >= broken.break_s]

    def energy(k: int) -> float:
        before, now, then = after[k - 1], after[k], after[k + 1]
        w1 = (then.lower - before.lower) / (then.t - before.t)
        w2 = (then.upper - before.upper) / (then.t - before.t)
        moving = (a**3 / 6 + a * a * b / 2) * w1**2 + b**3 / 6 * w2**2
        moving += a * b * b / 2 * math.cos(now.lower - now.upper) * w1 * w2
        resting = a * a / 2 * math.cos(now.lower) + b * (a * math.cos(now.lower) + b / 2 * math.cos(now.upper))
        return moving + G * resting

    assert energy(len(after) - 3) == pytest.approx(energy(1), rel=1e-4)


def test_after_the_break_the_upper_piece_lags_behind():
    last = fall(PAGE).moments[-1]
    assert math.degrees(last.lower) == pytest.approx(90)
    assert last.upper < last.lower


def test_a_thin_walled_shaft_bends_like_a_solid_one_half_as_slender():
    # The bending's share of the stress is A·(a/2)/J over the height: 6/a solid, 3/a for a square tube's thin wall.
    side, wall = 1.0, 1e-6
    inside = side - 2 * wall
    area, second = side**2 - inside**2, (side**4 - inside**4) / 12
    assert area * side / 2 / second == pytest.approx(3, rel=1e-4)


def test_at_the_photographs_lean_the_model_says_42_percent():
    broken = fall(replace(PAGE, strength_kpa=350.0))
    assert math.degrees(broken.break_rad) == pytest.approx(22, abs=0.5)
    assert broken.break_share == pytest.approx(0.42, abs=0.005)
    assert 1 - broken.break_share / 0.47 == pytest.approx(0.11, abs=0.005)


def test_one_that_leans_far_breaks_as_it_is_let_go():
    broken = fall(replace(PAGE, tilt_deg=60.0))
    assert broken.break_s == 0
    assert broken.break_rad == pytest.approx(math.radians(60))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"height_m": 0.4}, "0.5 to 200 m"),
        ({"slender": 61.0}, "4 to 60 widths"),
        ({"strength_kpa": -1.0}, "0 to 5000 kPa"),
        ({"tilt_deg": math.nan}, "0.5 to 85 degrees"),
    ],
)
def test_it_refuses_what_is_no_chimney(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_the_checks_hold_and_are_what_their_words_say():
    held = {result.key: result for result in results("chimneyfall")}
    assert all(result.deviation <= result.tolerance for result in held.values())
    assert held["third"].measured == pytest.approx(1 / 27)
    assert held["speed"].measured == pytest.approx(38.3, abs=0.05)
    assert held["blocks_lean"].measured == pytest.approx(6.3, abs=0.05)
    assert 0.01 < held["blocks_lean"].deviation < 0.02
    assert [key for key, result in held.items() if result.derived] == ["speed", "blocks_lean"]
    # One block in 24 is 4 % of the height, 8 % of a half.
    assert pytest.approx(0.04, abs=0.002) == 1 / 24
    assert 90 - math.degrees(math.acos(math.sqrt(2 / 3))) == pytest.approx(54.7, abs=0.05)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_these_figures_in_every_language(code):
    own = json.loads((LOCALES / f"exhibits/chimneyfall/{code}.json").read_text(encoding="utf-8"))["experiments"]
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["chimneyfall"]
    mark = "." if code in ("de-CH", "en", "zh") else ","
    for figure in ("50", "22", "20", "2"):
        assert figure in card["summary"]
    for figure in ("100", f"16{mark}6", "50", f"19{mark}0", "2"):
        assert figure in own["chimneyfall"]["sweet"]["size"]
    for figure in ("200", "44", "1000", "37", "3500"):
        assert figure in own["chimneyfall"]["model"]["where"]
    for figure in ("36", "35"):
        assert figure in own["chimneyfall"]["model"]["top"]
    for figure in ("47", "42"):
        assert figure in own["chimneyfall"]["model"]["size"]
    assert "2000" in own["chimneyfall"]["model"]["edge"]
