"""Empty for the torch, fine for the clock: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import tiredbattery as checks
from staunlabor.domain.experiments import battery_internal_resistance as engine
from staunlabor.domain.experiments import tiredbattery_figures

PAGE = engine.Setup()
#: Read off the makers' curves: hours to 0.8 V at these powers, W (Duracell MN1500, 5/01), and at 330 mW (SLVA194, fig. 3).
DURACELL_H = {0.25: 9.7, 0.5: 3.7, 1.0: 0.9}
TI_H = 5.2
#: The charge Duracell's cell gave down to 0.8 V at 0.25 and at 1 W, Ah, read off the same sheet.
DURACELL_AH = {0.25: 2.05, 1.0: 0.82}


def test_the_page_starts_with_a_full_battery_and_a_torch_of_one_watt():
    assert (PAGE.charge, PAGE.power_w, PAGE.celsius) == (1.0, 1.0, 20.0)
    f = tiredbattery_figures(PAGE)
    assert f.lit and f.clock_runs
    assert f"{f.torch_v:.2f} {f.most_w:.2f} {f.inner_ohm:.2f} {f.torch_h:.1f}" == "1.22 1.40 0.45 0.5"


def test_the_torch_goes_out_at_77_per_cent_and_the_clock_still_has_a_year():
    end = engine.figures(PAGE).torch_end
    assert f"{100 * end:.0f}" == "77"
    before, after = (engine.figures(replace(PAGE, charge=end + d)) for d in (1e-9, -1e-6))
    assert before.lit and not after.lit and after.clock_runs
    assert f"{before.torch_a:.2f} {100 * before.heat_share:.0f} {before.torch_v:.2f}" == "1.25 41 0.80"
    assert f"{before.rest_v:.2f} {before.clock_d:.0f}" == "1.37 370"
    assert after.torch_a == after.heat_share == after.torch_h == 0
    # The clock's share of the torch's watt, and what it does to the voltage.
    assert 1 / 5000 < engine.CLOCK_A * before.rest_v / PAGE.power_w < 1 / 4000
    assert max(engine.figures(replace(PAGE, charge=k / 10)).clock_drop_v for k in range(1, 11)) < 1e-4


def test_the_clock_goes_500_days_and_stops_at_1_2_volts():
    assert engine.figures(PAGE).clock_d == pytest.approx(500, rel=1e-12)
    assert engine.rest_volts(engine.CLOCK_END) == 1.2 and engine.CLOCK_A == 150e-6
    stopped = engine.figures(replace(PAGE, charge=0.1))
    assert not stopped.clock_runs and stopped.clock_d == 0


def test_the_resistance_grows_and_the_limit_falls():
    full, half, empty = (engine.figures(replace(PAGE, charge=q)) for q in (1.0, 0.5, 0.0))
    assert [f"{f.inner_ohm:.2f}" for f in (full, half, empty)] == ["0.45", "0.61", "0.90"]
    assert [f"{f.most_w:.2f}" for f in (full, empty)] == ["1.40", "0.27"]
    mosts = [engine.figures(replace(PAGE, charge=k / 200)).most_w for k in range(201)]
    assert mosts == sorted(mosts)


def test_the_measured_table_comes_back():
    for k, (rest, loaded) in enumerate(zip(engine.REST_V, engine.LOADED_V, strict=True)):
        f = engine.figures(engine.Setup(k / 10, engine.TEST_W))
        assert f.rest_v == pytest.approx(rest, rel=1e-12)
        # The last point of the test, 0.62 V, is below what the torch's electronics take.
        assert f.torch_v == pytest.approx(loaded if loaded >= 0.8 else 0, rel=1e-12)


def test_voltage_current_and_heat_belong_together():
    for charge in (0.8, 0.93, 1.0):
        f = engine.figures(replace(PAGE, charge=charge))
        assert f.torch_v == pytest.approx(f.rest_v - f.inner_ohm * f.torch_a, rel=1e-12)
        assert f.torch_v * f.torch_a == pytest.approx(PAGE.power_w, rel=1e-12)
        assert f.heat_share == pytest.approx(f.inner_ohm * f.torch_a**2 / (f.rest_v * f.torch_a), rel=1e-9)
        # No current gives more at 0.8 V or above.
        amps = [k / 1000 for k in range(3000) if f.rest_v - f.inner_ohm * k / 1000 >= 0.8]
        assert max(a * (f.rest_v - f.inner_ohm * a) for a in amps) == pytest.approx(f.most_w, rel=2e-3)


@pytest.mark.parametrize(("power", "celsius"), [(1.0, 20.0), (0.5, 20.0), (0.3, -20.0), (1.2, 40.0), (0.7, 5.0)])
def test_the_torchs_end_is_where_it_stops_shining(power, celsius):
    setup = engine.Setup(power_w=power, celsius=celsius)
    low, high = 0.0, 1.0
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (low, middle) if engine.figures(replace(setup, charge=middle)).lit else (middle, high)
    assert engine.figures(setup).torch_end == pytest.approx(high, abs=1e-9)


def test_the_hours_are_the_charge_by_the_current():
    setup, hours, step = replace(PAGE, power_w=0.5), 0.0, 1e-3
    charge = 1.0
    while (f := engine.figures(replace(setup, charge=charge))).lit:
        hours += engine.FULL_AH * step / f.torch_a
        charge -= step
    assert engine.figures(setup).torch_h == pytest.approx(hours, rel=3e-3)


def test_against_the_makers_own_hours():
    hours = {p: engine.figures(replace(PAGE, power_w=p)).torch_h for p in DURACELL_H}
    assert hours[0.25] == pytest.approx(DURACELL_H[0.25], rel=0.03) and hours[0.5] == pytest.approx(
        DURACELL_H[0.5], rel=0.03
    )
    assert [f"{hours[p]:.1f}" for p in (0.5, 1.0)] == ["3.8", "0.5"]
    assert f"{engine.figures(replace(PAGE, power_w=0.33)).torch_h:.1f}" == "6.7"
    text = _words()["computed"]["compared"]
    for figure in ("3.8 h", "3.7 h", "0.5 h", f"{DURACELL_H[1.0]} h", f"{TI_H} h", "6.7 h", "330 mW"):
        assert figure in text, figure


def test_duracells_cell_had_sixty_per_cent_left_at_one_watt():
    assert f"{100 * (1 - DURACELL_AH[1.0] / DURACELL_AH[0.25]):.0f}" == "60"
    # Against the page's 2 Ah it is nearly the same.
    assert 100 * (1 - DURACELL_AH[1.0] / engine.FULL_AH) == pytest.approx(60, abs=1.5)


def test_cold_acts_like_age():
    frost = engine.figures(replace(PAGE, celsius=-20.0))
    assert f"{frost.inner_ohm / engine.figures(PAGE).inner_ohm:.1f} {frost.most_w:.2f}" == "2.7 0.52"
    assert not frost.lit and frost.torch_end == 1 and frost.torch_h == 0
    # The clock hangs indoors: nothing changes for it.
    room = engine.figures(PAGE)
    assert (frost.clock_d, frost.clock_drop_v) == (room.clock_d, room.clock_drop_v)
    factors = [engine.cold_factor(t) for t in (-20, 0, 20, 40)]
    assert factors == pytest.approx([0.4 / 0.15, 0.23 / 0.15, 1, 0.1 / 0.15], rel=1e-12)


def test_a_weak_torch_outlasts_the_clock():
    f = engine.figures(engine.Setup(charge=0.05, power_w=0.1))
    assert f.lit and not f.clock_runs and f.torch_end == 0


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    digits = (2, 2, 2, 1, 3, 0)
    spelt = [f"{c.measured():.{d}f}" for c, d in zip(checks.CASES, digits, strict=True)]
    assert spelt == ["1.12", "1.17", "3.79", "76.5", "1.204", "500"]
    assert round(1.1**2 / 10, 9) == 0.121
    # The steps of the derived ones.
    ohm = {q: (v0 - v) * v / 0.33 for q, v0, v in ((100, 1.59, 1.49), (80, 1.38, 1.27), (70, 1.34, 1.20))}
    assert f"{ohm[100]:.4f} {ohm[80]:.3f} {ohm[70]:.3f} {0.4 / 0.15:.2f}" == "0.4515 0.423 0.509 2.67"
    more, less = 0.8 * 0.58 - ohm[80], 0.8 * 0.54 - ohm[70]
    assert (
        f"{0.8 * 0.58:.3f} {0.8 * 0.54:.3f} {more:.3f} {less:.3f} {more / (more - less):.2f}"
        == "0.464 0.432 0.041 -0.077 0.35"
    )
    assert round(1.8 / 0.00015, 6) == 12000 and 12000 / 24 == 500


def _words() -> dict:
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/tiredbattery"
    text = (root / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["tiredbattery"]


def test_the_figures_stand_in_the_text_as_the_engine_and_the_sources_have_them():
    said = {
        ("sweet", "answer"): ("1 W", "77 %", "60 %", "370 Tage"),
        ("sweet", "torch"): ("1.25 A", "41 %", "0.8 V", "Viertausendstel", "ein Zehntel Millivolt"),
        ("sweet", "clock"): ("150 µA", "1.2 V", "10 %", "500 Tage"),
        ("sweet", "tester"): ("77 %", "1.37 V", "1.5 V", "10 Ω"),
        ("model", "most"): ("0.8 V", "0.45 Ω", "0.61 Ω", "0.90 Ω", "1.40 W", "0.27 W"),
        ("model", "cold"): ("−20 °C", "2.7-mal", "0.52 W"),
        ("computed", "intro"): ("2004", "330 mW"),
        ("computed", "under"): ("1 W", "1.22 V"),
        ("computed", "hours"): ("200", "2 Ah", "0.25 W", "0.8 V"),
    }
    assert (engine.STEPS, engine.FULL_AH, engine.TORCH_V, engine.TEST_W) == (200, 2.0, 0.8, 0.33)
    words = _words()
    for (part, key), figures in said.items():
        for figure in figures:
            assert figure in words[part][key], (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"charge": -0.01},
        {"charge": 1.01},
        {"charge": math.nan},
        {"power_w": 0.0},
        {"power_w": 1.3},
        {"celsius": -21.0},
        {"celsius": 41.0},
    ],
)
def test_what_is_no_battery_and_no_torch_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
