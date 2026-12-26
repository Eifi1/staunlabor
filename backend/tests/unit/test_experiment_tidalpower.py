"""The tidal power station: the page's figures, the run's bookkeeping, the sliders' ends, the refusals and the checks."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tidal_barrage as engine

START = engine.Plant()
SMALL = replace(START, range_m=4.0)


def best(plant: engine.Plant) -> engine.Waited:
    return max(engine.compare(plant), key=lambda waited: waited.tide_mwh)


def test_the_page_starts_as_la_rance():
    assert (START.range_m, START.wait_h, START.area_km2, START.turbines) == (8.0, 3.0, 13.6, 24)
    assert START.turbines * engine.TURBINE_W == 240e6 and START.turbines * engine.TURBINE_M3_S == 6600
    assert engine.GATES_M3_S * math.sqrt(5) == pytest.approx(9600)
    # The box holds what the real basin does: 184 million m³ up to 13.5 m.
    assert f"{184 / 13.5:.1f}" == "13.6"


def test_three_hours_of_waiting_give_the_figures_the_page_states():
    f = engine.figures(START)
    assert f"{f.tide_mwh:.0f}" == "764" and f"{f.ideal_mwh:.0f}" == "1216" and f"{f.share:.0%}" == "63%"
    assert f"{f.year_gwh:.0f}" == "539" and f"{f.mean_mw:.0f}" == "62"
    assert f"{f.opened_m:.1f}" == "3.8" and f"{f.ran_h:.1f}" == "4.7" and f"{f.most_mw:.0f}" == "239"
    assert f"{f.opened_h:.1f}" == "3.0" and f"{60 * f.shut_h:.0f}" == "6"
    # Eight per cent more than the 500 GWh of the real one.
    assert f"{f.year_gwh / 500 - 1:.0%}" == "8%"


def test_too_early_and_too_late_both_give_less():
    waits = {round(w.wait_h, 1): w.tide_mwh for w in engine.compare(START)}
    assert len(waits) == 61 and best(START).wait_h == pytest.approx(3.7)
    assert [f"{waits[h]:.0f}" for h in (0.0, 3.0, 3.7, 6.0)] == ["454", "764", "862", "616"]
    assert waits[3.0] == pytest.approx(engine.figures(START).tide_mwh, rel=1e-6)
    late = engine.figures(replace(START, wait_h=6.0))
    assert f"{late.opened_m:.1f}" == "8.0" and f"{late.ran_h:.1f}" == "3.4"
    # Opened at once, the water never falls far, nor reaches the turbines' most power.
    at_once = replace(START, wait_h=0.0)
    assert engine.figures(at_once).most_mw < 130
    heads = [m.basin_m - engine.sea_m(at_once, m.step) for m in engine.course(at_once) if m.phase == "run"]
    assert f"{max(heads):.1f}" == "2.7"


def test_the_closeness_to_la_rance_hangs_on_the_wait_of_three_hours():
    year_gwh = engine.figures(replace(START, wait_h=best(START).wait_h)).year_gwh
    assert f"{year_gwh:.0f}" == "608" and f"{year_gwh / 500 - 1:.0%}" == "22%"


def test_half_the_tide_holds_a_quarter_and_wants_a_longer_wait():
    assert engine.ideal_mwh(START) == pytest.approx(4 * engine.ideal_mwh(SMALL))
    assert f"{engine.ideal_mwh(SMALL):.0f}" == "304"
    small = best(SMALL)
    assert small.wait_h == pytest.approx(5.0) and f"{small.tide_mwh:.0f}" == "248"


def test_the_tide_the_symbols_and_the_steps_stand_as_the_page_says():
    assert f"{engine.RATED_M:.1f}" == "4.0" and engine.EFFICIENCY == 0.9 and engine.DENSITY == 1025
    assert engine.TURBINE_M3_S == 275 and f"{engine.GATES_M3_S:.0f}" == "4293" and engine.YEAR_H == 8766
    assert f"{engine.STEP_S:.0f}" == "62" and engine.TIDE_STEPS == 720
    # 12 h 25 min; two of them are 50 minutes longer than a day.
    assert int(engine.TIDE_H) == 12 and round(60 * (engine.TIDE_H - 12)) == 25
    assert round(60 * (2 * engine.TIDE_H - 24)) == 50


def test_ten_times_finer_steps_change_less_than_two_thousandths(monkeypatch: pytest.MonkeyPatch):
    coarse = engine.figures(START).tide_mwh
    monkeypatch.setattr(engine, "TIDE_STEPS", 7200)
    monkeypatch.setattr(engine, "STEP_S", 3600 * engine.TIDE_H / 7200)
    assert engine.figures(START).tide_mwh == pytest.approx(coarse, rel=0.002)


@pytest.mark.parametrize("range_m", engine.RANGE_M)
@pytest.mark.parametrize("wait_h", engine.WAIT_H)
@pytest.mark.parametrize("area_km2", engine.AREA_KM2)
@pytest.mark.parametrize("turbines", engine.TURBINES)
def test_a_tide_fills_waits_runs_and_fills_at_the_sliders_ends(range_m, wait_h, area_km2, turbines):
    plant = engine.Plant(range_m, wait_h, area_km2, turbines)
    moments = engine.course(plant)
    first, last = moments[0], moments[-1]
    assert (first.step, last.step) == (0, 0) and last.basin_m == pytest.approx(first.basin_m, abs=2e-6)
    order = [m.phase for k, m in enumerate(moments[1:]) if m.phase != moments[k].phase]
    assert order == (["run", "fill"] if wait_h == 0 else ["hold", "run", "fill"])
    # The gates always shut before the tide's lowest, so the longest wait still ends in time.
    f = engine.figures(plant)
    assert f.shut_h < 2 and f.opened_h >= max(wait_h, f.shut_h) and 0 < f.share < engine.EFFICIENCY
    assert f.most_mw <= 10 * turbines * (1 + 1e-12)


def test_the_power_is_the_water_let_through_times_its_height():
    moments = engine.course(START)
    joules = 0.0
    for before, now in pairwise(moments):
        if now.phase == "run":
            cubic_m = (before.basin_m - now.basin_m) * 1e6 * START.area_km2
            middle = (before.basin_m + now.basin_m) / 2
            joules += 0.9 * 1025 * 9.81 * cubic_m * (middle - engine.sea_m(START, before.step))
    assert joules / 3.6e9 == pytest.approx(moments[-1].tide_mwh, rel=1e-9)


@pytest.mark.parametrize(
    "part",
    [{"range_m": 1.9}, {"range_m": math.nan}, {"wait_h": 6.1}, {"area_km2": 41.0}, {"turbines": 5}, {"turbines": 6.5}],
)
def test_a_plant_out_of_bounds_is_refused(part: dict[str, float]):
    with pytest.raises(ValueError):
        engine.Plant(**part)  # type: ignore[arg-type]


@pytest.mark.parametrize("steps", [-1, 0.5, True])
def test_a_run_takes_whole_steps(steps: float):
    with pytest.raises(ValueError):
        engine.advance(START, engine.begin(START), steps)  # type: ignore[arg-type]


def test_the_check_cases_hold():
    held = results("tidalpower")
    assert [r.key for r in held] == ["basin", "pool", "year", "ebb", "head"]
    assert [r.derived for r in held] == [False, False, False, False, True]
    assert all(r.deviation <= r.tolerance for r in held)
    assert [f"{r.expected:.3g}" for r in held] == ["4.5", "1.8", "500", "0.607", "3.79"]
    assert [f"{r.measured:.3g}" for r in held][:3] == ["4.52", "1.8", "539"]
    ebb = next(r for r in held if r.key == "ebb")
    assert f"{ebb.measured:.0%}" == "71%" and f"{ebb.expected:.0%}" == "61%"
