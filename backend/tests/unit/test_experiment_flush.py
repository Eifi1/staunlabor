"""The flush that stops itself against its sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import flush as cases
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flush_toilet as engine

pytestmark = pytest.mark.unit

START = engine.Flush()
SLOW = engine.Flush(valve_mm=40.0)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/flush/de-CH.json"
#: A reading the page quotes and does not compute: Wikipedia, "Flush toilet", "4–7 seconds".
QUOTED = {"computed.left_out": ("laut Wikipedia 4 bis 7 s",)}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["flush"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def whole(flush: engine.Flush) -> list[engine.Moment]:
    """Every moment of a flush."""
    moments = [engine.begin(flush)]
    while not engine.is_over(moments[-1]):
        moments.append(engine.advance(flush, moments[-1], 1))
    return moments


def test_the_quick_flush_fills_the_tube_and_draws_the_bowl_down():
    f = engine.figures(START)
    assert f.started_s is not None and f.stopped_s is not None
    assert f"{f.poured_l_s:.1f}" == "6.3" and f"{f.started_s:.1f}" == "0.8"
    assert f"{f.top_mm:.0f}" == "50" and f"{f.stopped_s:.1f}" == "2.7"
    assert f"{f.peak_l_s:.1f}" == "3.4" and f"{f.least_l:.1f}" == "0.4"
    assert f"{f.tap_l:.1f}" == "6.2" and f"{f.shut_s:.0f}" == "80"
    assert f"{1000 * engine.begin(START).bowl_m3:.1f}" == "2.5"


def test_the_same_water_let_in_slowly_only_spills_over():
    f = engine.figures(SLOW)
    assert f.started_s is None and f.stopped_s is None and f.peak_l_s == 0
    assert f"{f.top_mm:.0f}" == "42" and f.least_l == pytest.approx(2.5)
    assert min(engine.above_edge_m(m.bowl_m3) for m in whole(SLOW)) == pytest.approx(0, abs=1e-12)


def test_the_border_is_a_valve_of_59_mm():
    border = engine.figures(START).narrowest_mm
    assert border is not None and f"{border:.0f}" == "59"
    assert engine.figures(SLOW).narrowest_mm == border
    assert f"{1000 * engine.poured_m3_s(border, 0.105):.1f}" == "3.9"
    assert engine.starts(replace(START, valve_mm=59.0)) and not engine.starts(replace(START, valve_mm=58.0))


def test_the_maker_asks_for_more_than_the_model():
    assert f"{engine.figures(START).rule_l_s:.1f}" == "4.7" and engine.RULE_L_S_CM2 == 0.24
    # The patent's other two figures: 350 l/min and more through 55 mm, 181 through 40 mm.
    assert 60 * engine.figures(replace(START, bore_mm=55.0)).rule_l_s == pytest.approx(350, rel=0.03)
    border = engine.figures(engine.Flush(75.0, 55.0, 110.0)).narrowest_mm
    assert border is not None and f"{border:.1f}" == "74.7" and 70 <= border <= 75


def test_the_full_tube_carries_more_than_three_times_the_spill():
    spill = 1000 * engine.spilled_m3_s(50.0, 0.05)
    assert f"{spill:.2f}" == "0.95"
    assert engine.figures(START).peak_l_s > 3 * spill


def test_the_measured_toilets_stand_as_the_page_says():
    assert (f"{min(cases._MOST_ML_S) / 1000:.1f}", f"{max(cases._MOST_ML_S) / 1000:.1f}") == ("3.1", "4.0")
    bores = [25.4 * ball for ball in cases._BALL_IN]
    assert (f"{min(bores):.0f}", f"{max(bores):.0f}") == ("49", "57")
    # The table's seventeen bowls hold 2115 to 3000 ml; the model's lies between.
    assert 2.115 < 1000 * engine.begin(START).bowl_m3 < 3.0
    model = [engine.figures(engine.Flush(80.0, bore, 150.0)).peak_l_s for bore in bores]
    off = [abs(most / 1000 / here - 1) for most, here in zip(cases._MOST_ML_S, model, strict=True)]
    assert f"{100 * max(off):.0f}" == "13"
    assert f"{sum(model) / 7:.2f}" == "3.65" and f"{sum(cases._MOST_ML_S) / 7000:.2f}" == "3.54"


def test_the_float_closes_the_tap_on_an_exponential_curve():
    tau = engine.BAND_M * engine.TANK_M2 / ((1 - engine.BOWL_SHARE) * engine.TAP_M3_S)
    assert f"{tau:.1f}" == "10.3" and f"{math.exp(-1):.2f}" == "0.37"
    assert engine.BAND_M == 0.02 and engine.SHUT_M == 0.0005 and engine.STEP_S == 0.005
    # Ten millimetres of the tank are 0.4 litres.
    litres = 1000 * 0.01 * engine.TANK_M2
    assert litres == pytest.approx(0.4)


def test_the_symbols_constants_are_the_engines():
    assert (engine.BOWL_SHARE, engine.TAP_M3_S, engine.LEG_M, engine.LOSS) == (0.35, 0.00012, 0.25, 2.0)
    assert (engine.SHAPE, engine.DEEP_M, engine.TANK_M2) == (0.25, 0.1, 0.04)


@pytest.mark.parametrize("flush", [START, SLOW, engine.Flush(20.0, 60.0, 150.0), engine.Flush(75.0, 40.0, 75.0)])
def test_no_water_is_lost(flush: engine.Flush):
    moments = whole(flush)
    first, last = moments[0], moments[-1]
    away = sum(m.drain_m3_s for m in moments) * engine.STEP_S
    held = last.bowl_m3 - first.bowl_m3 + (last.tank_m - first.tank_m) * engine.TANK_M2
    assert last.tap_m3 == pytest.approx(away + held, rel=1e-9)


@pytest.mark.parametrize("valve", [20.0, 35.0, 50.0, 65.0, 80.0])
@pytest.mark.parametrize("bore", engine.BORE_MM)
@pytest.mark.parametrize("level", engine.LEVEL_MM)
def test_the_siphon_starts_at_most_once_and_always_stops(valve: float, bore: float, level: float):
    flush = engine.Flush(valve, bore, level)
    moments = whole(flush)
    begun = sum(b.siphon and not a.siphon for a, b in pairwise(moments))
    assert begun == engine.starts(flush)
    # The water stays below the rim, 0.25 m over the bowl's lowest point.
    assert max(engine.above_edge_m(m.bowl_m3) for m in moments) < 0.25 - engine.DEEP_M
    f = engine.figures(flush)
    assert engine.starts(flush) == (f.narrowest_mm is not None and valve >= f.narrowest_mm)


def test_a_flush_that_is_over_stays_as_it_is():
    done = engine.advance(START, engine.begin(START), 10**6)
    assert engine.is_over(done) and engine.advance(START, done, 5) == done
    assert not engine.is_over(engine.begin(START))
    # The bowl is full again to within the 3 mm the page lets pass; a narrow tube with a low tank leaves it short.
    assert abs(engine.above_edge_m(done.bowl_m3)) < 0.003
    short = engine.Flush(75.0, 40.0, 75.0)
    assert engine.above_edge_m(engine.advance(short, engine.begin(short), 10**6).bowl_m3) < -0.003


@pytest.mark.parametrize("part", [{"valve_mm": 19.0}, {"valve_mm": math.nan}, {"bore_mm": 61.0}, {"level_mm": 59.0}])
def test_a_toilet_out_of_bounds_is_refused(part: dict[str, float]):
    with pytest.raises(ValueError):
        engine.Flush(**part)


@pytest.mark.parametrize("steps", [-1, 0.5, True])
def test_a_run_takes_whole_steps(steps: float):
    with pytest.raises(ValueError):
        engine.advance(START, engine.begin(START), steps)  # type: ignore[arg-type]


def test_the_check_cases_hold():
    held = results("flush")
    assert [r.key for r in held] == ["valve", "rule", "peak", "spill", "closing"]
    assert [r.derived for r in held] == [False, False, False, True, True]
    assert all(r.deviation <= r.tolerance for r in held)
    assert [f"{r.expected:.1f}" for r in held] == ["72.5", "181.0", "3.5", "28.0", "37.8"]
