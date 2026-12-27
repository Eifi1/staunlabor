"""The long jump's angle (`long_jump_angle.py`): every figure the page and `docs/experiments.md` state is asserted here, and the
model's own checks: its parts, the thrown body's 45 degrees, the search, the bounds."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.longjump import CASES
from staunlabor.domain.experiments import long_jump_angle as e
from staunlabor.domain.experiments.long_jump_angle import Jump

MEN = tuple(e.ATHLETES)
#: Linthorne et al. 2005, table VI: the best angles they calculated and those errors; table II: the angles in competition.
THEIRS_DEG = (20.9, 21.6, 25.4)
ERRORS_DEG = (0.7, 2.1, 1.6)
USUAL_DEG = (21.4, 23.5, 22.7)
#: The same paper, "Take-off speed": steeper than "about 30°" a jumper must run up more slowly. (The authors' paper of 2002 has 25°.)
FULL_RUN_DEG = 30
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/longjump"


def _best(man: str, pace: float = 100.0, held: bool = False) -> e.Best:
    return e.best_angle(man, pace, held)


def test_the_first_man_gets_farthest_at_21_degrees_and_a_third_as_far_at_45() -> None:
    best = _best("first")
    assert (best.angle_deg, round(best.reach_m, 2)) == (20.8, 7.92)
    steep = e.figures(Jump())
    assert (round(steep.reach_m, 1), round(steep.held_m, 1)) == (2.6, 10.1)


def test_the_best_angles_are_the_studys_within_a_tenth_of_a_degree() -> None:
    found = [_best(man).angle_deg for man in MEN]
    assert found == [20.8, 21.5, 25.4]
    assert all(abs(ours - theirs) < 0.11 for ours, theirs in zip(found, THEIRS_DEG, strict=True))
    assert (min(ERRORS_DEG), max(ERRORS_DEG), ERRORS_DEG[1]) == (0.7, 2.1, 2.1)
    assert tuple(man.usual_deg for man in e.ATHLETES.values()) == USUAL_DEG


def test_the_three_mens_measured_jumps_are_the_tables() -> None:
    assert [(m.record_m, m.usual_m, m.usual_m_s) for m in e.ATHLETES.values()] == [
        (8.30, 7.89, 9.56),
        (7.94, 7.80, 9.78),
        (7.58, 7.05, 8.70),
    ]


def test_with_the_speed_held_the_best_angle_is_near_42_degrees() -> None:
    assert [_best(man, held=True).angle_deg for man in MEN] == [41.9, 41.8, 41.4]


def test_a_body_thrown_and_landing_level_goes_farthest_at_45() -> None:
    reach = {angle: e._flight(9.56, float(angle), 0.0)[1] for angle in range(5, 86)}
    assert max(reach, key=lambda angle: reach[angle]) == 45
    assert reach[45] == pytest.approx(9.56**2 / 9.81)


def test_ahead_he_has_nearly_10_m_s_and_upwards_never_4() -> None:
    points = e.curve("first", 100.0)
    assert round(points[0].ahead_m_s, 1) == 9.9
    assert round(max(p.up_m_s for p in points), 1) == 3.6
    # Beyond the page's 50 degrees, by the same fit, he is a little faster upwards: 3.9 m/s straight up.
    man = e.ATHLETES["first"]
    steeper = [e._speed(man, float(a)) * math.sin(math.radians(a)) for a in range(50, 91)]
    assert round(max(steeper), 1) == round(steeper[-1], 1) == 3.9
    top = e.figures(Jump(angle_deg=20.8))
    assert (round(top.speed_m_s, 1), round(top.up_m_s, 1), round(top.rise_m, 1)) == (9.5, 3.4, 0.6)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_every_language_gives_the_studys_limit_for_a_full_run_up(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["longjump"]
    assert f"{FULL_RUN_DEG}°" in words["model"]["run"]


def test_45_degrees_at_competition_speed_would_take_nearly_7_m_s_upwards() -> None:
    steep = e.figures(Jump())
    assert round(steep.held_speed_m_s * math.sin(math.radians(45)), 1) == 6.8
    assert round(steep.held_rise_m, 1) == 2.3


def test_at_45_degrees_he_goes_up_more_slowly_than_at_his_best() -> None:
    steep = e.figures(Jump())
    assert (round(steep.speed_m_s, 1), round(steep.up_m_s, 1), round(steep.ahead_m_s, 1)) == (4.3, 3.0, 3.0)


def test_one_percent_of_speed_is_worth_12_cm_and_a_degree_off_costs_3() -> None:
    best = _best("first")
    faster = _best("first", 101.0)
    assert 0.12 < faster.reach_m - best.reach_m < 0.13
    assert abs(faster.angle_deg - best.angle_deg) < 0.11
    for off in (-1, 1):
        assert round(best.reach_m - e.figures(Jump(angle_deg=best.angle_deg + off)).reach_m, 2) == 0.03
    assert (_best("first", 90.0).angle_deg, _best("first", 110.0).angle_deg) == (20.6, 21.0)


def test_the_flight_is_92_percent_of_the_jump() -> None:
    f = e.figures(Jump(angle_deg=21.4))
    assert round(100 * f.flight_m / f.reach_m) == 92
    assert round(f.reach_m, 2) == 7.92
    assert f.reach_m == pytest.approx(f.ahead_of_line_m + f.flight_m + f.lands_ahead_m)
    # Table II: 1.20 m and 0.44 m.
    assert round(f.takeoff_height_m, 2) == 1.20
    assert f.ahead_of_line_m == pytest.approx(0.44, abs=0.02)


def test_he_lands_45_to_54_cm_lower() -> None:
    drops = [
        f.takeoff_height_m - f.landing_height_m for f in (e.figures(Jump(angle_deg=a / 10)) for a in range(50, 501))
    ]
    assert (round(100 * min(drops)), round(100 * max(drops))) == (45, 54)


def test_the_second_mans_model_lies_80_cm_above_his_measured_jumps() -> None:
    reach = e.figures(Jump("second", 23.5)).reach_m
    assert round(reach, 2) == 8.60
    assert round(reach - e.ATHLETES["second"].usual_m, 1) == 0.8


def test_the_other_two_lose_as_much_at_45() -> None:
    assert [round(e.figures(Jump(man)).reach_m, 1) for man in MEN] == [2.6, 3.7, 3.5]
    assert [round(_best(man).reach_m, 1) for man in MEN] == [7.9, 8.7, 7.1]


def test_the_steps_of_the_check_that_was_worked_out_again() -> None:
    f = e.figures(Jump())
    assert (round(f.speed_m_s, 2), round(f.takeoff_height_m - f.landing_height_m, 2), round(f.flight_m, 2)) == (
        4.27,
        0.47,
        2.25,
    )
    assert (round(f.up_m_s, 2), round(f.time_s, 2)) == (3.02, 0.75)


def test_the_curves_are_the_jumps_at_every_whole_degree() -> None:
    points = e.curve("third", 95.0)
    assert [p.angle_deg for p in points] == list(range(5, 51))
    f = e.figures(Jump("third", 30.0, 95.0))
    assert points[25] == e.Point(30.0, f.ahead_m_s, f.up_m_s, f.reach_m, f.held_m)


@pytest.mark.parametrize(
    "change",
    [
        {"athlete": "fourth"},
        {"angle_deg": 4.9},
        {"angle_deg": 50.1},
        {"angle_deg": math.nan},
        {"pace": 89},
        {"pace": 111},
    ],
)
def test_it_refuses_what_lies_outside_the_sliders(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match=r"to|third"):
        e.figures(replace(Jump(), **change))


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_holds_within_its_tolerance(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
