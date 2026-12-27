"""Falling from the tenth floor (`terminal_fall.py`): every figure the page and `docs/experiments.md` state is asserted here, and
the model's own checks: the closed forms fulfil the equation of motion and agree with each other."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.mousefall import CASES
from staunlabor.domain.experiments import terminal_fall as e
from staunlabor.domain.experiments.terminal_fall import Drop

KMH = 3.6
FLOOR_M = 3
#: What Whitney and Mehlhaff took for a cat in 1987, as The Straight Dope reports it: 60 miles per hour.
CAT_KMH = 60 * 1.609344


def _kmh(faller: e.Faller) -> int:
    return round(faller.landing_m_s * KMH)


def test_from_the_tenth_floor_the_mouse_lands_at_49_the_cat_at_77_and_the_horse_at_85() -> None:
    f = e.figures(Drop())
    assert Drop().height_m == 10 * FLOOR_M
    assert (_kmh(f.mouse), _kmh(f.own), _kmh(f.horse), round(f.bare_m_s * KMH)) == (49, 77, 85, 87)
    assert (round(f.mouse.time_s, 1), round(f.horse.time_s, 1), round(f.bare_s, 1)) == (3.1, 2.5, 2.5)
    assert (round(f.mouse.energy_j_kg), round(f.horse.energy_j_kg)) == (94, 280)
    assert f.mouse.landing_m_s / f.mouse.end_m_s > e.NEAR
    assert f.horse.landing_m_s / f.horse.end_m_s < 0.5


def test_the_end_speeds_are_51_123_and_274_km_h() -> None:
    f = e.figures(Drop())
    assert [round(x.end_m_s * KMH) for x in (f.mouse, f.own, f.horse)] == [51, 123, 274]
    assert e.end_speed(e.DIVER_KG, 1.0) == pytest.approx(e.DIVER_M_S)
    assert round(e.DIVER_M_S, 1) == 55.6
    assert round(e.drag_area(e.DIVER_KG, 1.0), 2) == 0.39


def test_the_mouse_is_as_good_as_at_its_end_speed_after_eight_floors_the_horse_after_689_m() -> None:
    f = e.figures(Drop())
    assert [round(x.near_m) for x in (f.mouse, f.own, f.horse)] == [24, 138, 689]
    assert math.ceil(f.mouse.near_m / FLOOR_M) == 8
    # There the air pushes with nine tenths of the weight: almost as strong, not yet equal.
    assert round(e.NEAR**2, 1) == 0.9
    for x in (f.mouse, f.own, f.horse):
        assert e.speed_after(x.end_m_s, x.near_m) == pytest.approx(e.NEAR * x.end_m_s)


def test_down_haldanes_shaft_the_mouse_gets_hardly_faster_and_the_horse_does() -> None:
    f = e.figures(Drop(height_m=914))
    assert round(1000 * 0.9144) == 914
    assert (_kmh(f.mouse), _kmh(f.horse)) == (51, 268)
    assert (round(f.mouse.time_s), round(f.horse.time_s)) == (66, 17)


def test_no_fall_of_a_mouse_is_harder_than_10_m_without_air_and_none_of_a_horse_than_296() -> None:
    limits = [e.end_speed(kg, 1.0) ** 2 / (2 * e.G_M_S2) for kg in (e.MOUSE_KG, e.HORSE_KG)]
    assert [round(x) for x in limits] == [10, 296]
    assert e.HORSE_KG / e.MOUSE_KG == 25_000
    assert round(limits[1] / limits[0], 1) == 29.2
    assert e.as_from(e.end_speed(e.MOUSE_KG, 1.0), 1000.0) == pytest.approx(limits[0])


def test_from_3_m_being_small_helps_little() -> None:
    f = e.figures(Drop(height_m=3))
    assert (_kmh(f.mouse), _kmh(f.horse)) == (26, 28)


def test_64_times_the_mass_falls_twice_as_fast_and_ten_times_the_length_counts_the_air_ten_times_less() -> None:
    assert e.end_speed(64.0, 1.0) == pytest.approx(2 * e.end_speed(1.0, 1.0))
    assert e.drag_area(1.0, 1.0) / 1.0 == pytest.approx(10 * e.drag_area(1000.0, 1.0) / 1000.0)


def test_a_cat_falls_more_slowly_than_the_model_says() -> None:
    model = e.end_speed(4.0, 1.0) * KMH
    assert (round(CAT_KMH), round(model)) == (97, 123)
    assert round(100 * (model / CAT_KMH - 1)) == 27


def test_the_head_first_check_sets_the_sources_area_times_its_coefficient() -> None:
    assert round(0.18 * 0.70 / e.drag_area(e.DIVER_KG, 1.0), 2) == 0.32


def test_the_step_of_the_mouses_check_is_what_the_model_gives() -> None:
    mouse = e.figures(Drop()).mouse
    assert (round(mouse.end_m_s, 1), round(mouse.time_s, 2), round(mouse.landing_m_s, 1)) == (14.1, 3.11, 13.7)
    assert round(mouse.landing_m_s * KMH, 1) == 49.4


@pytest.mark.parametrize("end", [5.6, 14.1, 76.2])
@pytest.mark.parametrize("t", [0.2, 2.0, 9.0])
def test_the_closed_forms_fulfil_the_equation_of_motion(end: float, t: float) -> None:
    step = 1e-4
    depth, speed = e.motion(end, t)
    (d0, v0), (d1, v1) = e.motion(end, t - step), e.motion(end, t + step)
    assert (d1 - d0) / (2 * step) == pytest.approx(speed, rel=1e-6)
    assert (v1 - v0) / (2 * step) == pytest.approx(e.G_M_S2 * (1 - (speed / end) ** 2), abs=1e-5)
    assert e.time_for(end, depth) == pytest.approx(t)
    assert e.speed_after(end, depth) == pytest.approx(speed)


def test_a_heavy_streamlined_body_falls_almost_as_without_air() -> None:
    f = e.figures(Drop(3.0, 1000.0, 0.3))
    assert f.own.landing_m_s == pytest.approx(f.bare_m_s, rel=2e-3)
    assert e.bare_motion(f.bare_s) == pytest.approx((3.0, f.bare_m_s))


@pytest.mark.parametrize("change", [{"height_m": 2.9}, {"mass_kg": 0.0}, {"mass_kg": math.nan}, {"spread": 3.1}])
def test_refuses_what_lies_outside(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(Drop(), **change)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
