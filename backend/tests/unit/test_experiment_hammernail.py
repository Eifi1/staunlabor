"""Why one strikes and does not press (`hammer_nail.py`): every figure the page and `docs/experiments.md` state is asserted here, and
the model's own checks: the work is the area under the resistance, and the momentum a blow takes is the hand's."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks.hammernail import CASES
from staunlabor.domain.experiments import hammer_nail as e
from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.hammer_nail import Swing

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hammernail"
#: Read off Arima's Fig. 1: depth in mm, force in kgf.
CURVE = ((10.0, 60), (20.0, 113), (25.5, 138), (33.0, 178), (47.5, 224))
#: Santa Barbara's weight falls 0.26 m on a nail that goes 36 mm deep.
DRIVER_KG, DRIVER_FALL_M, DRIVER_MM = 25, 0.26, 36
#: Noguchi and Sugihara, Wood Research 25 (1961): a nail driven by blows withstood withdrawal at 90 % of one pressed in, on average.
WITHDRAWAL_PCT, WITHDRAWAL_YEAR = 90, 1961
SLIDER_ENDS = [Swing(p, s, m) for p in e.PUSH_N for s in e.PATH_M for m in e.HAMMER_KG]


def test_the_start_takes_five_blows_of_12_5_joules_at_7_1_metres_a_second() -> None:
    f = e.figures(Swing())
    assert (f.energy_j, round(f.speed_m_s, 1), round(f.swing_s, 2), f.blows) == (12.5, 7.1, 0.14, 5)
    assert round(100 * f.share, 1) == 99.1


def test_at_the_end_the_wood_holds_with_2310_n_92_times_the_push_and_the_weight_of_three_people() -> None:
    f = e.figures(Swing())
    assert f.goal_n == 2310
    assert round(f.goal_n / Swing().push_n) == 92
    assert round(f.goal_n / (e.BODY_KG * G), 1) == 3.1
    assert round(f.goal_n / G) == 236


def test_the_same_push_without_a_swing_gets_0_4_mm_and_a_whole_weight_13_4() -> None:
    f = e.figures(Swing())
    assert (round(f.pressed_mm, 1), round(f.leaned_mm, 1)) == (0.4, 13.4)
    assert round(e.BODY_KG * G) == 735
    assert e.resistance(f.leaned_mm) == pytest.approx(e.BODY_KG * G)
    assert e.pressed_to(3000.0) == e.GOAL_MM


def test_the_first_blow_goes_21_3_mm_deep_and_the_fourth_6_4() -> None:
    blows = [e.strike(Swing(), n) for n in range(1, 6)]
    assert [round(b.to_mm - b.from_mm, 1) for b in blows] == [21.3, 9.6, 7.5, 6.4, 5.2]
    assert [round(b.lasts_ms, 1) for b in blows] == [4.9, 2.6, 2.1, 1.8, 1.1]
    assert (round(blows[3].mean_n), round(blows[3].lasts_ms, 1)) == (1951, 1.8)
    assert round(500 / (blows[3].to_mm - blows[3].from_mm)) == 79
    assert blows[-1].to_mm == e.GOAL_MM


def test_four_times_the_hammer_strikes_half_as_fast_and_no_deeper() -> None:
    light, heavy = Swing(), Swing(hammer_kg=2.0)
    a, b = e.figures(light), e.figures(heavy)
    assert a.speed_m_s == pytest.approx(2 * b.speed_m_s)
    assert a.blows == b.blows == 5
    first, second = e.strike(light, 1), e.strike(heavy, 1)
    assert (round(first.to_mm, 1), round(second.to_mm, 1)) == (21.3, 21.4)
    assert second.lasts_ms / first.lasts_ms == pytest.approx(2, rel=0.01)


def test_a_hammer_of_100_g_loses_4_percent_and_twice_the_way_saves_two_blows() -> None:
    assert round(100 * (1 - e.figures(Swing(hammer_kg=0.1)).share), 1) == 4.2
    assert e.figures(Swing(path_m=1.0)).blows == e.figures(Swing(push_n=50.0)).blows == 3


def test_the_nail_weighs_4_4_grams_and_all_the_work_is_61_joules() -> None:
    assert math.pi / 4 * 0.0033**2 * 0.065 * 7850 == pytest.approx(e.NAIL_KG, rel=0.01)
    assert round(e.work(e.GOAL_MM)) == 61


@pytest.mark.parametrize(("depth", "kgf"), CURVE)
def test_the_two_lines_keep_within_a_tenth_of_the_measured_curve(depth: float, kgf: float) -> None:
    assert e.resistance(depth) == pytest.approx(kgf * G, rel=0.1)


def test_another_nail_at_santa_barbara_took_2000_n_on_average_twice_this_one() -> None:
    fall = DRIVER_KG * 9.8 * DRIVER_FALL_M
    mean = 1000 * (fall + DRIVER_KG * 9.8 * DRIVER_MM / 1000) / DRIVER_MM
    assert round(mean, -2) == 2000
    ours = 1000 * e.work(DRIVER_MM) / DRIVER_MM
    assert (round(ours, -1), round(mean / ours, 1)) == (910, 2.2)


def test_the_textbooks_hammer_arrives_at_7_metres_a_second() -> None:
    swing = Swing(22.5, 0.49, 0.45)
    assert e.figures(swing).speed_m_s == pytest.approx(7.0)
    assert round(e.strike(swing, 2).to_mm - e.strike(swing, 2).from_mm, 1) == 9.0


def test_blows_leave_a_nail_looser_than_pressing() -> None:
    for file in LOCALES.glob("*.json"):
        said = json.loads(file.read_text(encoding="utf-8"))["experiments"]["hammernail"]["sweet"]["hold"]
        assert re.findall(r"\d+", said) == [str(WITHDRAWAL_YEAR), str(WITHDRAWAL_PCT)], file.name


def test_the_last_blow_may_have_energy_to_spare() -> None:
    strong = Swing(push_n=100.0, path_m=1.0)
    f = e.figures(strong)
    assert (f.energy_j, f.blows, round(100 * f.share, 1)) == (100, 1, 99.1)
    assert e.strike(strong, 1).to_mm == e.GOAL_MM and round(e.work(e.GOAL_MM)) == 61


@pytest.mark.parametrize("depth", [0.0, 4.0, 10.0, 10.5, 31.0, 49.9, 50.0])
def test_the_work_is_the_area_under_the_resistance_and_gives_the_depth_back(depth: float) -> None:
    n = 20_000
    area = sum(e.resistance(depth * (i + 0.5) / n) for i in range(n)) * depth / n / 1000
    assert e.work(depth) == pytest.approx(area, rel=1e-6)
    assert e.depth_for(e.work(depth)) == pytest.approx(depth)


@pytest.mark.parametrize("swing", [Swing(), *SLIDER_ENDS])
def test_the_blows_follow_on_each_other_and_share_out_the_work(swing: Swing) -> None:
    f = e.figures(swing)
    blows = [e.strike(swing, n) for n in range(1, f.blows + 1)]
    assert (blows[0].from_mm, blows[-1].to_mm) == (0.0, e.GOAL_MM)
    for one, two in pairwise(blows):
        assert one.to_mm == two.from_mm
        assert one.mean_n * (one.to_mm - one.from_mm) / 1000 == pytest.approx(f.energy_j * f.share)
        assert one.mean_n < one.peak_n and one.peak_n < two.peak_n
    assert all(b.lasts_ms > 0 for b in blows)
    assert 1 <= f.blows <= 64


@pytest.mark.parametrize("number", [1, 2, 4])
def test_the_wood_takes_the_momentum_the_hand_gave(number: int) -> None:
    """Force times time in the swing, and the force's sum over the time of the blow."""
    swing = Swing()
    b, mass = e.strike(swing, number), swing.hammer_kg + e.NAIL_KG
    u = swing.push_n * e.figures(swing).swing_s / mass
    n, taken = 20_000, 0.0
    dt, depth, speed = b.lasts_ms / 1000 / n, b.from_mm / 1000, u
    for _ in range(n):
        force = e.resistance(1000 * (depth + speed * dt / 2))
        taken += force * dt
        speed -= force / mass * dt
        depth += speed * dt
    assert taken == pytest.approx(swing.push_n * e.figures(swing).swing_s, rel=1e-3)
    assert 1000 * depth == pytest.approx(b.to_mm, rel=1e-3)


@pytest.mark.parametrize("change", [{"push_n": 9.9}, {"path_m": 1.1}, {"hammer_kg": 0.0}, {"hammer_kg": math.nan}])
def test_refuses_what_lies_outside(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(Swing(), **change)


@pytest.mark.parametrize("number", [0, 6])
def test_refuses_a_blow_that_is_not_struck(number: int) -> None:
    with pytest.raises(ValueError, match="no such blow"):
        e.strike(Swing(), number)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
