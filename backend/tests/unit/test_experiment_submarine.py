"""Hovering between up and down: every figure the page's prose states, the balance that does not hold and the two that do, and
what the engine refuses."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import submarine as checks
from staunlabor.domain.experiments import submarine_ballast as e

PAGE = e.Setup()
LAYERED = replace(PAGE, layer_kg_m3=1.0)
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/submarine"
LB = 0.45359237
FT = 0.3048


def _run(setup: e.Setup, minutes: float, target=lambda state: 0.0) -> tuple[float, e.State]:
    """The boat with ``target`` at the pump, until it is at 10 or 90 m or the minutes are over: seconds and state."""
    state = e.start(setup)
    for k in range(round(60 * minutes / e.STEP_S)):
        if not e.TOP_M < state.depth_m < e.BOTTOM_M:
            return k * e.STEP_S, state
        state = e.step(setup, state, target(state))
    return 60 * minutes, state


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_boat_and_its_loss_a_metre_are_the_report_s() -> None:
    assert pytest.approx(2450, abs=1) == e.MASS_KG / 1000
    assert pytest.approx(7.6, abs=0.05) == e.WATER_KG_M
    assert e.figures(PAGE).slope_kg_m == pytest.approx(31, abs=0.1)
    # 2,090, 1,430 and (a boat of 1,070 tons) 6,700 pounds over 100 feet, the water's 512 already taken off: the slider's marks.
    for pounds, mark in ((2090, 38.7), (1430, 28.9), (6700, 107.3)):
        assert pounds * LB / (100 * FT) + e.WATER_KG_M == pytest.approx(mark, abs=0.05)
    # "948 kg over 30.5 m", "454 kg in a minute", and the light-hulled boats' own water.
    assert pytest.approx(948, abs=0.5) == 2090 * LB
    assert pytest.approx(30.5, abs=0.05) == 100 * FT
    assert pytest.approx(454, abs=0.5) == 60 * e.PUMP_KG_S


def test_a_metre_too_deep_and_left_alone_the_boat_sinks_to_90_m() -> None:
    assert e.excess_kg(PAGE, 51.0, 0.0) == pytest.approx(31, abs=0.1)
    shown = e.figures(PAGE)
    assert shown.doubling_s == pytest.approx(88, abs=0.2)
    assert shown.swing_s is None
    assert shown.reach_m == e.BOTTOM_M
    assert shown.reach_s / 60 == pytest.approx(12, abs=0.3)
    assert shown.reach_cm_s == pytest.approx(13.6, abs=0.05)
    assert shown.deep_kg == pytest.approx(1244, abs=0.5)
    assert shown.pump_min == pytest.approx(2.7, abs=0.05)


def test_a_small_distance_once_under_way_doubles_every_88_seconds_and_a_large_one_more_slowly() -> None:
    def growth(metres: float) -> float:
        """By how much the fourth 88 seconds multiply the distance."""
        state = e.State(e.TRIM_M + metres, 0.0, 0.0)
        far = []
        for k in range(1, 4 * 176 + 1):
            state = e.step(PAGE, state, 0.0)
            if k % 176 == 0:
                far.append(state.depth_m - e.TRIM_M)
        return far[3] / far[2]

    assert growth(0.01) == pytest.approx(2, abs=0.03)
    assert growth(1.0) < growth(0.1) < growth(0.01)


def test_up_and_down_are_the_same_and_a_balanced_boat_stays() -> None:
    down, up = e.figures(PAGE), e.figures(replace(PAGE, offset_m=-1.0))
    assert up.reach_m == e.TOP_M
    assert up.reach_s == pytest.approx(down.reach_s)
    still = e.figures(replace(PAGE, offset_m=0.0))
    assert (still.reach_s, still.reach_m, still.reach_cm_s, still.settled_cm_s) == (None, None, None, 0.0)


def test_pumping_out_400_kg_at_55_m_and_no_more_brings_it_up_to_10_m() -> None:
    done = {"pump": False}

    def once(state: e.State) -> float:
        done["pump"] = done["pump"] or state.depth_m >= 55
        return -400.0 if done["pump"] else 0.0

    seconds, state = _run(PAGE, 60, once)
    assert state.depth_m <= e.TOP_M
    assert seconds / 60 == pytest.approx(17, abs=0.5)


def test_somebody_who_never_stops_correcting_holds_it() -> None:
    def crew(state: e.State) -> float:
        wanted = -150 * (state.depth_m - e.TRIM_M) - 20_000 * state.speed_m_s
        return min(6000.0, max(-6000.0, wanted))

    seconds, state = _run(PAGE, 30, crew)
    assert seconds == 1800
    assert abs(state.depth_m - e.TRIM_M) < 1


def test_the_pump_takes_its_time() -> None:
    state = e.start(PAGE)
    for _ in range(120):
        state = e.step(PAGE, state, -6000.0)
    assert state.ballast_kg == pytest.approx(-453.6, abs=0.05)


def test_a_rigid_hull_comes_back_by_itself() -> None:
    for offset in e.OFFSET_M:
        rigid = e.figures(replace(PAGE, squeeze_kg_m=0.0, offset_m=offset))
        assert rigid.slope_kg_m < 0
        assert rigid.doubling_s is None
        assert rigid.reach_s is None
        assert rigid.needed_kg_m3 == 0.0


def test_a_layer_denser_by_0_26_holds_the_page_s_boat_and_one_of_0_25_does_not() -> None:
    assert 0.25 < e.figures(PAGE).needed_kg_m3 < 0.26
    assert (
        e.figures(replace(PAGE, layer_kg_m3=0.26)).slope_kg_m
        < 0
        < e.figures(replace(PAGE, layer_kg_m3=0.25)).slope_kg_m
    )
    assert e.figures(replace(PAGE, layer_kg_m3=0.26)).reach_s is None


def test_in_a_layer_of_1_the_boat_swings_and_too_much_ballast_makes_it_fall_through() -> None:
    shown = e.figures(LAYERED)
    assert shown.swing_s / 60 == pytest.approx(7.7, abs=0.05)
    assert shown.reach_s is None
    assert e.figures(replace(LAYERED, ballast_kg=500.0)).reach_s is None
    assert e.figures(replace(LAYERED, ballast_kg=1000.0)).reach_m == e.BOTTOM_M


def test_the_settled_speeds_against_the_report_s_table() -> None:
    def settled(kg: float) -> float:
        return e.figures(replace(PAGE, offset_m=0.0, ballast_kg=kg)).settled_cm_s

    # Pounds too heavy and feet a minute, as the report's table 1 of chapter 8 has them.
    table = {3100: 30.0, 12_000: 50.0, 500: 3.3}
    assert [round(p * LB) for p in table] == [1406, 5443, 227]
    seen = [100 * feet * FT / 60 for feet in table.values()]
    assert seen == pytest.approx([15.2, 25.4, 1.7], abs=0.05)
    assert [settled(kg) for kg in (1406, 5443, 227)] == pytest.approx([15.2, 30.0, 6.1], abs=0.05)
    assert settled(5443) / seen[1] - 1 == pytest.approx(0.18, abs=0.005)


def test_figures_that_only_quote_the_report() -> None:
    # "scores of submarines have recorded the operation in their patrol reports … In one case a submarine reports balancing for as
    # long as 17 hours."
    hours = 17
    for text in LOCALES.glob("*.json"):
        assert str(hours) in json.loads(text.read_text(encoding="utf8"))["experiments"]["submarine"]["sweet"]["used"]


def test_a_boat_that_keeps_between_the_ends_is_left_after_two_hours() -> None:
    assert e.END_S == 2 * 3600


def test_the_88_seconds_rest_on_the_water_dragged_along() -> None:
    assert e.INERTIA_KG == 2 * e.MASS_KG
    # The boat's own mass alone would double the distance in 62 s: the sentence with the 88 names the assumption.
    assert e.figures(PAGE).doubling_s / math.sqrt(e.INERTIA_KG / e.MASS_KG) == pytest.approx(62, abs=0.2)


def test_the_excess_bends_only_at_the_layer_s_edges() -> None:
    def excess(depth: float) -> float:
        return e.excess_kg(LAYERED, depth, 0.0)

    for low, high in ((10.0, 40.0), (40.0, 60.0), (60.0, 90.0)):
        assert excess((low + high) / 2) == pytest.approx((excess(low) + excess(high)) / 2)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"squeeze_kg_m": -0.1}, "0 to 110 kg"),
        ({"layer_kg_m3": 3.1}, "0 to 3 kg"),
        ({"offset_m": 5.1}, "at most 5 m"),
        ({"ballast_kg": math.nan}, "at most 6000 kg"),
    ],
)
def test_it_refuses_what_no_boat_of_the_page_has(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_pump_refuses_a_target_beyond_the_tank() -> None:
    with pytest.raises(ValueError, match="at most 6000 kg"):
        e.step(PAGE, e.start(PAGE), 6001.0)


def test_the_seven_languages_state_the_same_figures() -> None:
    figures = {"model": ["2450", "38.7", "7.6", "88", "1244", "2.7"], "computed": ["948", "30.5", "454", "6.1", "1.7"]}
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["submarine"]
        comma = code in ("es", "fr", "it", "hu")
        for part, stated in figures.items():
            text = " ".join(words[part].values())
            text = text.replace(",", ".") if comma else text.replace(",", "")
            for figure in stated:
                assert figure in text, (code, part, figure)
