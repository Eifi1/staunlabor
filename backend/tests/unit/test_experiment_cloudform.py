"""Why clouds are flat below: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import cloudform as checks
from staunlabor.domain.experiments import cloud_base as engine
from staunlabor.domain.experiments.lapse_rate import C_PD, G0, KELVIN, R_SD, R_SW, SEA_PA, dry_lapse_k_m, saturation_pa

PAGE = engine.Setup()
#: Read in the sources, used in the text only: the measured cloud bases, their mean absolute distance from the base reckoned with the air at the
#: ground and with the mean air of the lowest 100 hPa, ft (Craven, Jewell and Brooks 2002: "approximately 400", "843 ft (270 m)", "144 ft
#: (46 m)": their metres do not fit their feet, 257 and 44 m, so the page rounds); what real air's oversaturation adds, m (Wikipedia, "Lifting condensation level": "about 10 meters or so").
OBSERVED, GROUND_OFF_FT, LAYER_OFF_FT, OVERSATURATED_M = 400, 843, 144, 10
#: The heat capacity of water vapour, J/(kg·K), a usual value; the vapour's mass over dry air's at one pressure.
VAPOUR_CP, VAPOUR_SHARE = 1870.0, R_SD / R_SW


def _text(key: str) -> str:
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cloudform/de-CH.json"
    found = json.loads(path.read_text(encoding="utf-8"))["experiments"]
    for part in key.split("."):
        found = found[part]
    return found.replace("\u00a0", " ")


def _base(**air: float) -> float:
    return engine.figures(replace(PAGE, **air)).land.base_m


def test_the_page_s_air_turns_to_cloud_at_1255_metres():
    land = engine.figures(PAGE).land
    assert f"{land.base_m:.0f} m" == "1255 m" and f"{land.base_c:.1f} °C" == "12.7 °C"
    said = _text("cloudform.model.meet")
    assert "1255 m" in said and "12.7 °C" in said


def test_clear_air_cools_by_9_8_degrees_a_kilometre_and_its_dew_point_by_1_8():
    clear = engine.figures(replace(PAGE, height_m=1000.0)).land
    assert not clear.cloudy
    assert f"{1000 * dry_lapse_k_m():.1f}" == "9.8" and f"{clear.temp_c:.1f}" == "15.2"
    said = _text("cloudform.model.lapse")
    assert "9.8 °C" in said and "15.2 °C" in said
    assert f"{PAGE.dew_c - clear.dew_c:.1f}" == "1.8" and "1.8 °C" in _text("cloudform.model.dew")
    assert round(PAGE.temp_c - clear.temp_c - (PAGE.dew_c - clear.dew_c)) == 8 and "8 °C" in _text(
        "cloudform.sweet.rule"
    )


def test_one_degree_more_dew_point_lowers_the_base_by_124_metres():
    assert f"{_base() - _base(dew_c=16.0):.0f} m" == "124 m"
    assert "124 m" in _text("cloudform.sweet.answer")


def test_the_rule_of_125_metres_is_off_by_2_2_percent_at_most():
    gaps = [
        abs(125 * (t - d) / _base(temp_c=t, dew_c=d) - 1)
        for t in [0.5 * k for k in range(10, 71)]
        for d in [0.5 * k for k in range(51)]
        if d < t
    ]
    assert f"{100 * max(gaps):.1f} %" == "2.2 %"
    assert engine.figures(replace(PAGE, temp_c=20.0, dew_c=10.0)).espy_m == 1250
    said = _text("cloudform.sweet.rule")
    assert "2.2 %" in said and "1250 m" in said and "125 m" in said


def test_the_vapour_s_highest_pressure_is_as_the_page_says():
    assert f"{saturation_pa(15):.0f} Pa, {saturation_pa(25):.0f} Pa" == "1702 Pa, 3162 Pa"
    said = _text("cloudform.computed.magnus")
    assert "1702 Pa" in said and "3162 Pa" in said


def test_the_sources_figures_stand_in_the_text():
    said = _text("cloudform.sweet.measured")
    assert (round(0.3048 * GROUND_OFF_FT, -1), 5 * round(0.3048 * LAYER_OFF_FT / 5)) == (260, 45)
    assert all(figure in said for figure in (f"{OBSERVED} ", "rund 260 m", "rund 45 m", "100 hPa"))
    assert f"{OVERSATURATED_M} m" in _text("cloudform.computed.left_out")
    assert f"{engine.STEP_M:.0f} m" in _text("cloudform.computed.cloud")
    assert f"{G0:.2f}" in _text("cloudform.symbols.g") and str(C_PD) in _text("cloudform.symbols.cp")
    assert f"{R_SD:.0f}" in _text("cloudform.symbols.R")


@pytest.mark.parametrize(("temp_c", "dew_c"), [(25.0, 15.0), (30.0, 24.0), (35.0, 5.0), (35.0, 0.0), (5.0, 0.0)])
def test_at_the_base_the_vapour_left_is_all_the_air_can_hold(temp_c, dew_c):
    land = engine.figures(engine.Setup(temp_c, dew_c, 0.0, 0.0)).land
    left = saturation_pa(dew_c) * ((land.base_c + KELVIN) / (temp_c + KELVIN)) ** (C_PD / R_SD)
    assert saturation_pa(land.base_c) == pytest.approx(left, rel=1e-9)


@pytest.mark.parametrize("dew_c", [0.0, 12.0, 25.0])
def test_a_dew_point_equal_to_the_temperature_is_fog(dew_c):
    air = engine.Setup(max(5.0, dew_c), max(5.0, dew_c), 5.0, 0.0)
    shown = engine.figures(air)
    assert (
        shown.land.base_m == shown.lake.base_m == 0 and shown.land.cloudy and shown.humidity_pct == pytest.approx(100)
    )


def test_without_a_damper_lake_all_bases_are_one_and_a_damper_one_is_lower():
    assert engine.figures(PAGE).step_m == 0 and engine.figures(PAGE).land == engine.figures(PAGE).lake
    steps = [engine.figures(replace(PAGE, lake_k=k)).step_m for k in (0.0, 1.0, 2.0, 5.0)]
    assert all(a < b for a, b in pairwise(steps))
    # Saturated over the lake: its cloud lies on the water, and no more damp changes that.
    assert engine.figures(replace(PAGE, dew_c=22.0, lake_k=5.0)).lake.base_m == 0


def test_every_base_lies_within_the_height_the_page_shows():
    assert _base(temp_c=35.0, dew_c=0.0) < 0.9 * engine.HEIGHT_M[1]


@pytest.mark.parametrize("over", ["land", "lake"])
def test_the_course_is_the_bubble_at_every_height(over):
    setup = replace(PAGE, lake_k=2.0)
    levels = engine.course(setup, over)
    assert levels[0].height_m == 0 and levels[-1].height_m == 5000
    assert all(a.height_m < b.height_m and a.temp_c > b.temp_c for a, b in pairwise(levels))
    for level in levels:
        there = getattr(engine.figures(replace(setup, height_m=level.height_m)), over)
        assert (level.temp_c, level.dew_c) == pytest.approx((there.temp_c, there.dew_c), abs=1e-6)


def test_in_the_cloud_the_bubble_cools_more_slowly():
    levels = [level for level in engine.course(PAGE, "land") if level.height_m >= PAGE.temp_c]
    rates = [(b.height_m, (a.temp_c - b.temp_c) / (b.height_m - a.height_m)) for a, b in pairwise(levels)]
    base = _base()
    assert all((rate < 0.75 * dry_lapse_k_m()) == (z > base + 1) for z, rate in rates)


def test_damp_air_s_own_heat_need_and_gas_constant_lift_the_base_by_about_one_percent():
    ratio = VAPOUR_SHARE * saturation_pa(PAGE.dew_c) / (SEA_PA - saturation_pa(PAGE.dew_c))
    share = ratio / (1 + ratio)
    heat, gas = (1 - share) * C_PD + share * VAPOUR_CP, (1 - share) * R_SD + share * R_SW
    ground = PAGE.temp_c + KELVIN
    low, high = engine.HEIGHT_M
    for _ in range(60):
        mid = (low + high) / 2
        t = ground - G0 / heat * mid
        if saturation_pa(t - KELVIN) <= saturation_pa(PAGE.dew_c) * (t / ground) ** (heat / gas):
            high = mid
        else:
            low = mid
    assert f"{100 * (high / _base() - 1):.1f} %" == "1.0 %"
    assert "rund 1 % höher" in _text("cloudform.computed.left_out")
    assert "rund 1 %" in _text("checks.cases.cloudform.exact.why")


def test_the_check_cases_say_what_they_give():
    by_key = {case.key: case for case in checks.CASES}
    said = {key: {part: _text(f"checks.cases.cloudform.{key}.{part}") for part in ("title", "why")} for key in by_key}
    assert f"{by_key['ten'].measured():.1f} m" in said["ten"]["why"]
    assert f"{by_key['six'].measured():.1f} m" in said["six"]["why"]
    assert f"{by_key['dewfall'].measured():.3f} K" in said["dewfall"]["why"]
    exact = by_key["exact"]
    higher = f"{100 * (exact.expected() / exact.measured() - 1):.1f} %"
    assert f"{exact.expected():.0f} m" == "1270 m" and "1270 m" in said["exact"]["title"]
    assert higher == "1.2 %" and higher in said["exact"]["why"]
    assert f"{by_key['warmth'].measured():.2f} °C" in said["warmth"]["title"]
    assert f"{by_key['lake'].measured():.0f} m" == "248 m" and "248 m" in said["lake"]["title"]


def test_the_two_derived_cases_steps_are_worked_out_as_written():
    def again(t: float) -> float:
        left = saturation_pa(15.0) * ((t + KELVIN) / (25.0 + KELVIN)) ** (C_PD / R_SD)
        gamma = math.log(left / 610.94)
        return 243.04 * gamma / (17.625 - gamma)

    tries = [15.0]
    for _ in range(30):
        tries.append(again(tries[-1]))
    step = _text("checks.cases.cloudform.warmth.step")
    assert [f"{t:.2f}" for t in tries[1:4]] == ["13.16", "12.82", "12.75"] and f"{tries[-1]:.3f}" == "12.737"
    assert all(f"{t} °C" in step for t in ("13.16", "12.82", "12.75", "12.737"))
    shown = engine.figures(replace(PAGE, lake_k=2.0))
    lake = _text("checks.cases.cloudform.lake.step")
    assert f"{shown.lake.base_c:.3f} °C" in lake and f"{shown.lake.base_c - shown.land.base_c:.4f} K" in lake
    assert f"{C_PD / G0:.2f} m" in lake and f"{shown.step_m:.1f} m" in lake


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"temp_c": 4.0}, "5 to 35"),
        ({"temp_c": math.nan}, "5 to 35"),
        ({"dew_c": 26.0}, "0 to 25"),
        ({"temp_c": 12.0}, "at most the air's temperature"),
        ({"lake_k": -1.0}, "0 to 5"),
        ({"height_m": 5001.0}, "0 to 5000"),
    ],
)
def test_what_the_model_does_not_cover_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_bubble_rises_from_land_or_lake_only():
    with pytest.raises(ValueError, match="land or lake"):
        engine.course(PAGE, "sea")
