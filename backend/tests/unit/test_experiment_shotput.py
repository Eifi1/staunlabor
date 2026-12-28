"""The shot put's best angle (`shot_put_angle.py`): every figure the page and `docs/experiments.md` state is asserted here, and the
model's own checks: the thrown ball's 45 degrees, the push, the search, the bounds."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.shotput import CASES
from staunlabor.domain.experiments import shot_put_angle as e
from staunlabor.domain.experiments.shot_put_angle import Put

MEN = tuple(e.ATHLETES)
#: Linthorne 2001, table 4: the best angles he calculated and those errors; and by the older calculation with the speed held.
THEIRS_DEG = (31.3, 33.8, 31.4, 32.5, 27.6)
ERRORS_DEG = (1.2, 2.0, 2.1, 3.0, 1.8)
THEIRS_HELD_DEG = (41.3, 41.4, 41.1, 40.9, 40.9)
#: Table 1: speed and height at the release, the mean of ten puts at the man's own angle.
FILMED_M_S = (11.9, 11.8, 11.5, 11.2, 11.1)
FILMED_M = (2.11, 2.06, 2.16, 2.13, 2.09)
#: "release angles ranging from 26° to 45°, with an average value of about 37°" for the world's best; the air costs the first man "about 8 cm".
WORLD_DEG = 37
AIR_CM = 8
#: The hand ahead of the board at the release: "ranging from +20 cm to -4 cm" for elite men (Susanka and Stepanek, quoted there).
RELEASE_CM = (-4, 20)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/shotput"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def _best(man: str = "first", counts: str = "body", force: float = 100.0) -> e.Best:
    return e.best_angle(man, counts, force)


def _words(code: str) -> dict:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["shotput"]


def test_each_thing_reckoned_in_lowers_the_first_mans_best_angle() -> None:
    assert [_best(counts=counts).angle_deg for counts in e.COUNTS] == [45.0, 41.4, 39.5, 31.2]


def test_at_45_degrees_he_loses_more_than_a_metre_and_a_half() -> None:
    assert (round(_best().range_m, 2), round(e.figures(Put()).range_m, 2)) == (16.54, 14.79)


def test_the_best_angles_are_the_studys_within_a_tenth_of_a_degree() -> None:
    found = [_best(man).angle_deg for man in MEN]
    assert found == [31.2, 33.8, 31.5, 32.6, 27.5]
    assert all(abs(ours - theirs) < 0.11 for ours, theirs in zip(found, THEIRS_DEG, strict=True))
    assert (min(ERRORS_DEG), max(ERRORS_DEG)) == (1.2, 3.0)


def test_with_the_speed_held_the_best_angle_is_near_41_degrees_for_all_five() -> None:
    held = [_best(man, "shoulder").angle_deg for man in MEN]
    assert held == [41.4, 41.2, 40.9, 40.5, 40.9]
    assert all(abs(ours - theirs) < 0.45 for ours, theirs in zip(held, THEIRS_HELD_DEG, strict=True))


def test_with_the_body_the_best_angle_lies_nearer_each_mans_own_but_not_on_it() -> None:
    off = [abs(_best(man).angle_deg - e.ATHLETES[man].own_deg) for man in MEN]
    held = [abs(_best(man, "shoulder").angle_deg - e.ATHLETES[man].own_deg) for man in MEN]
    assert all(near < far for near, far in zip(off, held, strict=True))
    assert (round(min(off), 1), round(max(off), 1)) == (2.8, 4.1)
    # The fourth man's only just.
    assert (round(off[3], 1), round(held[3], 1)) == (3.8, 4.1)


def test_the_second_man_loses_least_force_and_puts_steepest_the_fifth_most_and_flattest() -> None:
    losses = {man: putter.loss_n for man, putter in e.ATHLETES.items()}
    angles = {man: _best(man).angle_deg for man in MEN}
    assert (losses["first"], losses["second"], losses["fifth"]) == (3.2, min(losses.values()), max(losses.values()))
    assert (min(losses.values()), max(losses.values())) == (1.6, 3.7)
    assert (max(angles, key=lambda m: angles[m]), min(angles, key=lambda m: angles[m])) == ("second", "fifth")


def test_the_push_gives_the_filmed_speeds_within_seven_tenths_and_the_filmed_heights() -> None:
    own = [e.figures(Put(man, "body", putter.own_deg)) for man, putter in e.ATHLETES.items()]
    assert all(abs(f.speed_m_s - v) < 0.7 for f, v in zip(own, FILMED_M_S, strict=True))
    assert all(abs(f.release_m - h) < 0.06 for f, h in zip(own, FILMED_M, strict=True))
    assert round(own[0].speed_m_s, 2) == 12.09
    assert round(own[0].release_m - e.RADIUS_M, 2) == 2.11


def test_the_fourth_mans_distance_is_a_metre_and_a_half_short() -> None:
    f = e.figures(Put("fourth", "body", 36.4))
    assert (round(f.range_m, 2), e.ATHLETES["fourth"].own_m) == (13.19, 14.6)
    off = [abs(e.figures(Put(m, "body", a.own_deg)).range_m - a.own_m) for m, a in e.ATHLETES.items()]
    assert round(max(off), 1) == 1.4


def test_what_is_left_of_the_force_at_45_degrees() -> None:
    f = e.figures(Put())
    assert (round(f.force_n), round(f.net_n)) == (318, 264)
    # The force across the straight path only carries the shot: both parts together are the force.
    weight = e.MASS_KG * e.G_M_S2
    along = f.net_n + weight * math.sin(math.radians(45))
    assert math.hypot(along, weight * math.cos(math.radians(45))) == pytest.approx(f.force_n)
    # And the work it does along the path is the energy the shot gains.
    gained = e.MASS_KG * (f.speed_m_s**2 - e.START_M_S**2) / 2
    assert gained == pytest.approx(f.net_n * e.PATH_M)
    assert f.push_s == pytest.approx((f.speed_m_s - e.START_M_S) * e.MASS_KG / f.net_n)


def test_the_first_three_part_from_the_put_at_his_own_angle() -> None:
    for man, putter in e.ATHLETES.items():
        ranges = [e.figures(Put(man, counts, putter.own_deg)).range_m for counts in ("shoulder", "weight", "body")]
        assert ranges == pytest.approx([ranges[0]] * 3)
        speeds = {
            e.figures(Put(man, counts, angle)).speed_m_s for counts in ("ground", "shoulder") for angle in (15, 55)
        }
        assert len(speeds) == 1
    given = e.figures(Put(counts="shoulder"))
    assert (given.force_n, given.net_n, given.push_s) == (0, 0, 0)


def test_a_ball_from_the_ground_goes_as_far_as_the_school_says() -> None:
    f = e.figures(Put(counts="ground"))
    assert f.range_m == pytest.approx(f.speed_m_s**2 / e.G_M_S2)
    assert {_best(man, "ground").angle_deg for man in MEN} == {45.0}


def test_three_degrees_cost_9_cm_and_a_hundredth_more_force_brings_16() -> None:
    best = _best()
    for off in (-3, 3):
        assert round(100 * (best.range_m - e.figures(Put(angle_deg=best.angle_deg + off)).range_m)) == 9
    assert round(100 * (_best(force=101.0).range_m - best.range_m)) == 16


@pytest.mark.parametrize("force", [80.0, 120.0])
def test_the_search_finds_an_angle_inside_the_slider_at_its_ends(force: float) -> None:
    for man in MEN:
        for counts in e.COUNTS:
            best = _best(man, counts, force)
            assert e.ANGLE_DEG[0] < best.angle_deg < e.ANGLE_DEG[1]
            far = e.figures(Put(man, counts, best.angle_deg, force)).range_m
            assert far == best.range_m >= max(e.curve(man, counts, force))


def test_the_curve_is_the_put_at_every_whole_degree() -> None:
    points = e.curve("third", "weight", 90.0)
    assert len(points) == 41
    assert points[15] == e.figures(Put("third", "weight", 30.0, 90.0)).range_m


@pytest.mark.parametrize("code", LANGUAGES)
def test_every_language_gives_the_models_and_the_studys_numbers(code: str) -> None:
    words = _words(code)
    comma = code in {"es", "fr", "it", "hu"}

    def said(value: float, digits: int) -> str:
        text = f"{value:.{digits}f}"
        return text.replace(".", ",") if comma else text

    assert f"{WORLD_DEG}°" in words["at"]["put"]
    assert f"{AIR_CM} cm" in words["computed"]["left_out"]
    assert f"{max(RELEASE_CM)} cm" in words["computed"]["sure"]
    assert f"{said(e.ATHLETES['fourth'].own_m, 1)} m" in words["computed"]["sure"]
    for angle in (*THEIRS_DEG, *(_best(man).angle_deg for man in MEN)):
        assert said(angle, 1) in words["computed"]["compared"]
    for value, digits, where in (
        (_best(counts="shoulder").angle_deg, 1, "height"),
        (_best(counts="weight").angle_deg, 1, "weight"),
        (_best().angle_deg, 1, "body"),
        (_best().range_m, 2, "body"),
        (e.figures(Put()).range_m, 2, "body"),
    ):
        assert said(value, digits) in words["sweet"][where]
    assert "264" in words["model"]["push"] and "318" in words["model"]["push"]
    assert f"{said(e.PATH_M, 2)} m" in words["play"]["push_note"]


def test_the_step_of_the_check_that_was_worked_out_again() -> None:
    assert round(_best(counts="shoulder").range_m, 2) == 16.88


@pytest.mark.parametrize(
    "change",
    [
        {"athlete": "sixth"},
        {"counts": "wind"},
        {"angle_deg": 14.9},
        {"angle_deg": 55.1},
        {"angle_deg": math.nan},
        {"force_pct": 79},
        {"force_pct": 121},
    ],
)
def test_it_refuses_what_lies_outside_the_sliders(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match=r"to|fifth|body"):
        e.figures(replace(Put(), **change))


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_holds_within_its_tolerance(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
