"""Chocolate that snaps (``chocolate_crystals.py``): every figure the page's prose states, what the recipe does to the
crystals, and that the model behaves where its answer is known without it.

What is held here is the model, not chocolate: its rates are chosen. The two values that are measured, the bending
stiffness of tempered and untempered chocolate, are the source's and stand here as it prints them.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import chocolate as checks
from staunlabor.domain.experiments import chocolate_crystals as engine

ALONE = engine.Recipe()
TEMPERED = engine.Recipe("temper")
SEEDED = engine.Recipe("seed")

#: Chen et al. 2021, Table 2: the elastic bending modulus of commercial chocolate as bought and as melted and set again
#: (one hour at 5 °C, four days at 20 °C), N/mm².
AS_BOUGHT, SET_AGAIN = 74.7, 36.6


def percent(share: float, digits: int = 0) -> float:
    return round(100 * share, digits)


def after(recipe: engine.Recipe, stage: str) -> engine.Point:
    return [p for p in engine.course(recipe) if p.stage == stage][-1]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_six_melting_points_are_the_ones_the_page_prints() -> None:
    assert engine.MELTS_C == (17.3, 23.3, 25.5, 27.5, 33.9, 36.3)
    assert (engine.QUICK_C, engine.FIVE_C) == (27.5, 33.9)
    # Lovegren et al.'s, in the same paper: "up to 4.3 degrees less".
    others = (13.0, 20.0, 23.0, 25.0, 30.0, 33.5)
    assert max(a - b for a, b in zip(engine.MELTS_C, others, strict=True)) == pytest.approx(4.3)


def test_the_rates_the_page_prints() -> None:
    assert (engine.GROWTH, engine.GROWTH * engine.STIRRED, engine.MELTING) == (0.005, 0.05, 2.0)
    assert (engine.START_QUICK, engine.START_FIVE, engine.TURN_MIN) == (0.005, 1e-6, 1440.0)
    assert (engine.POT_TAU, engine.MOULD_TAU, engine.STORE_TAU) == (2.0, 10.0, 30.0)
    assert (engine.START_C, engine.SETTLE_MIN, engine.SET_MIN, engine.STORE_C) == (45.0, 20.0, 180.0, 20.0)
    assert engine.STORE_MIN == 4 * 24 * 60
    assert (60 * engine.STEP_POT, engine.STEP_MOULD, engine.STEP_STORE) == (6.0, 0.5, 5.0)


def test_left_alone_two_thirds_of_the_bar_is_rebuilt_in_the_solid() -> None:
    shown = engine.figures(ALONE)
    assert (percent(shown.five_set), percent(shown.quick_set)) == (31, 65)
    assert percent(shown.rebuilt) == 69
    assert shown.five_kept > 0.98
    assert shown.seeds == shown.quick_in == 0.0


def test_tempered_two_percent_of_seeds_are_enough() -> None:
    shown = engine.figures(TEMPERED)
    assert percent(shown.seeds) == 2
    assert percent(shown.five_set) == 97
    assert percent(shown.rebuilt) == 3
    assert shown.half_min is not None and shown.half_min < (engine.figures(ALONE).half_min or 0) / 2


def test_the_cold_stage_makes_both_kinds_and_the_warm_one_keeps_the_fifth_form_alone() -> None:
    assert (TEMPERED.low_c, TEMPERED.low_min, TEMPERED.work_c, TEMPERED.work_min) == (27.0, 27.0, 31.0, 10.0)
    cold = after(TEMPERED, "cold")
    assert percent(cold.five, 1) == 0.3
    assert 0.8 < cold.quick / cold.five < 1
    warm = after(TEMPERED, "warm")
    assert warm.quick < 1e-12
    assert percent(warm.five) == 2


def test_warmed_to_35_degrees_the_tempering_is_undone() -> None:
    lost = engine.figures(replace(TEMPERED, work_c=35.0))
    assert lost.seeds < 1e-6
    assert lost.lasting == 1
    assert lost.rebuilt == pytest.approx(engine.figures(ALONE).rebuilt, abs=0.002)


def test_a_colder_stage_gives_a_mush_and_without_the_warm_one_mostly_quick_forms() -> None:
    cold = replace(TEMPERED, low_c=20.0)
    assert percent(engine.figures(cold).seeds) == 37
    unwarmed = engine.figures(replace(cold, work_min=0.0))
    assert unwarmed.quick_in > 0.8
    assert unwarmed.rebuilt > engine.figures(ALONE).rebuilt


def test_stirring_longer_or_seeding_more_leaves_less_to_rebuild() -> None:
    by_time = [engine.figures(replace(TEMPERED, low_min=m)) for m in (0.0, 10.0, 20.0, 30.0, 40.0)]
    assert all(a.seeds < b.seeds and a.rebuilt > b.rebuilt for a, b in itertools.pairwise(by_time))
    curve = engine.rebuilt_by_seeds((0.0001, 0.001, 0.01, 0.03, 0.05), 18.0)
    assert all(a[1] > b[1] for a, b in itertools.pairwise(curve))
    # Inside the trick's drawing, whose scale ends at 60 %.
    assert curve[0][1] < 0.6
    assert curve[2][1] < 0.06


def test_a_colder_mould_is_quicker_and_the_quick_forms_catch_up() -> None:
    for recipe in (ALONE, TEMPERED, SEEDED):
        cold, mild = engine.figures(replace(recipe, set_c=5.0)), engine.figures(recipe)
        assert (cold.half_min or 0) < (mild.half_min or 0)
        assert cold.quick_set > mild.quick_set


def test_the_measured_stiffness_is_half() -> None:
    assert (round(SET_AGAIN), round(AS_BOUGHT)) == (37, 75)
    assert pytest.approx(0.5, abs=0.02) == SET_AGAIN / AS_BOUGHT


def test_after_one_day_both_kinds_stand_side_by_side_as_in_refined_cocoa_butter_at_23_degrees() -> None:
    left = math.exp(-24 * 60 / engine.TURN_MIN)
    assert 0.3 < left < 0.4
    # And after four: 98 % form V, as in the chocolate kept at 20 °C, another material.
    assert percent(1 - math.exp(-engine.STORE_MIN / engine.TURN_MIN)) == 98


def test_the_seeded_cases_figures() -> None:
    assert percent(engine.figures(SEEDED).seeds, 1) == 4.1
    assert percent(engine.figures(replace(SEEDED, work_c=34.0)).seeds, 2) == 0.14
    assert percent(engine.figures(replace(ALONE, set_c=5.0)).five_kept) == 98
    assert pytest.approx(29.0) == 10 * (engine.FIVE_C - 31.0)


@pytest.mark.parametrize("method", engine.METHODS)
def test_the_shares_stay_shares_and_time_runs_on_at_every_bound(method: str) -> None:
    for low_c in engine.LOW_C:
        for work_c in engine.WORK_C:
            for set_c in engine.SET_C:
                for minutes in (0, 1):
                    points = engine.course(
                        engine.Recipe(
                            method,
                            low_c,
                            engine.LOW_MIN[minutes],
                            work_c,
                            engine.WORK_MIN[minutes],
                            engine.SEED[minutes],
                            set_c,
                        )
                    )
                    assert all(min(p.quick, p.five, p.rebuilt) >= -1e-12 for p in points)
                    assert all(p.quick + p.five <= 1 + 1e-9 and p.rebuilt <= p.five + 1e-9 for p in points)
                    assert all(a.minute <= b.minute for a, b in itertools.pairwise(points))
                    assert engine.figures(engine.Recipe(method, set_c=set_c), points).half_min is not None


def test_finer_steps_change_nothing_the_page_shows(monkeypatch: pytest.MonkeyPatch) -> None:
    # The page shows whole percents of what is rebuilt; the quick forms' melting point is a kink in the rates.
    recipes = (ALONE, TEMPERED, SEEDED, replace(TEMPERED, low_c=20.0), replace(TEMPERED, work_c=35.0))
    coarse = [engine.figures(r) for r in recipes]
    for name in ("STEP_POT", "STEP_MOULD", "STEP_STORE"):
        monkeypatch.setattr(engine, name, getattr(engine, name) / 4)
    for name in ("KEEP_POT", "KEEP_MOULD", "KEEP_STORE"):
        monkeypatch.setattr(engine, name, getattr(engine, name) * 4)
    for recipe, before in zip(recipes, coarse, strict=True):
        fine = engine.figures(recipe)
        assert fine.seeds == pytest.approx(before.seeds, abs=1e-5)
        assert fine.rebuilt == pytest.approx(before.rebuilt, abs=1e-4)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"method": "stir"}, "left alone, tempered or seeded"),
        ({"low_c": 19.0}, "20 to 32 °C"),
        ({"low_min": 41.0}, "0 to 40 min"),
        ({"work_c": math.nan}, "27 to 37 °C"),
        ({"work_min": -1.0}, "0 to 20 min"),
        ({"seed": 0.0}, "0.0001 to 0.05 of the fat"),
        ({"set_c": 21.0}, "5 to 20 °C"),
    ],
)
def test_a_recipe_out_of_bounds_is_refused(change: dict, message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(TEMPERED, **change)
