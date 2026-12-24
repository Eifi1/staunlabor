"""The light-emitting diodes' engine against the physics their page states.

Every figure in the page's catalogue sentences is asserted here: when the five diodes light; what
flows at the slider's end; the missing third of a volt and that it moves by 60 mV for a tenfold
current; Planck's constant by one diode, by four and by the line, for the model and for the real
board; the light's width; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import led_light as led

pytestmark = pytest.mark.unit

PAGE = led.Setup()
H = led.PLANCK_J_S * 1e34


def at(**changes: float | str) -> led.LedFigures:
    return led.figures(replace(PAGE, **changes))  # type: ignore[arg-type]


def test_the_five_light_one_after_the_other_the_reddest_first():
    diodes = at().diodes
    assert [d.diode for d in diodes] == ["infrared", "red", "green", "blue", "own"]
    assert [f"{d.start_v:.2f}" for d in diodes] == ["0.99", "1.55", "1.85", "2.32", "1.78"]
    by_colour = sorted(diodes, key=lambda d: -d.wavelength_nm)
    starts = [d.start_supply_v for d in by_colour]
    assert starts == sorted(starts)
    # At the page's 1.7 V infrared and red are lit, and 1.79 V bring the reader's own.
    assert [d.diode for d in diodes if d.lit] == ["infrared", "red"]
    assert not at(supply_v=1.78).diodes[-1].lit and at(supply_v=1.79).diodes[-1].lit
    assert not any(d.lit for d in at(supply_v=0.98).diodes) and at(supply_v=0.99).diodes[0].lit
    assert all(d.lit for d in at(supply_v=2.32).diodes)


def test_a_quantum_carries_the_gap_and_half_a_kt():
    infrared, red, green, blue, own = at().diodes
    assert [f"{d.photon_ev:.2f}" for d in (infrared, red, green, blue)] == ["1.32", "1.88", "2.18", "2.65"]
    assert f"{red.gap_ev:.2f}" == "1.87" and own.gap_ev == pytest.approx(2.1, rel=1e-12)
    assert f"{own.wavelength_nm:.0f}" == "587"
    assert f"{1000 * led.THERMAL_EV:.1f}" == "25.9"
    # The gap slider's ends, 1.3 and 3.1 eV: from infrared to violet.
    ends = [at(own_gap_ev=gap).diodes[-1].wavelength_nm for gap in (1.3, 3.1)]
    assert [f"{nm:.0f}" for nm in ends] == ["944", "398"]


def test_the_current_climbs_tenfold_with_60_millivolts_until_the_resistor_holds_it():
    assert f"{1000 * led.THERMAL_EV * math.log(10):.0f}" == "60"
    red = led.quantum_ev(660.0)
    # Far below its start the resistor takes nothing, and ten times the current costs that much.
    tenfold = led.THERMAL_EV * math.log(10)
    assert led.current_ma(red, 1.2 + tenfold) / led.current_ma(red, 1.2) == pytest.approx(10, rel=1e-5)
    for supply in (0.0, 1.2, 1.7, 3.6, 5.0):
        for d in at(supply_v=supply).diodes:
            # The resistor's share and the diode's make up the supply's; the hill gives the current.
            assert d.diode_v + d.current_ma / 1000 * led.RESISTOR_OHM == pytest.approx(supply, abs=1e-12)
            again = led.GLOW_MA * math.exp((d.diode_v - led.start_v(d.photon_ev, led.GLOW_MA)) / led.THERMAL_EV)
            assert d.current_ma == pytest.approx(again, rel=1e-9)
            assert d.hill_ev > 0.09
    lit = at(supply_v=3.6).diodes
    assert [f"{d.current_ma:.0f}" for d in lit[:4]] == ["24", "19", "16", "11"]
    assert f"{lit[1].diode_v:.2f}" == "1.74"
    # At its start exactly the current that counts as lit flows.
    for glow in (0.001, 0.01, 1.0):
        for d in at(glow_ma=glow).diodes:
            assert led.current_ma(d.photon_ev, d.start_supply_v) == pytest.approx(glow, rel=1e-9)


def test_every_diode_lights_a_third_of_a_volt_early():
    assert f"{led.MISSING_V:.2f}" == "0.33"
    for d in at().diodes:
        assert d.photon_ev - d.start_v == pytest.approx(led.MISSING_V, abs=1e-12)
    real = {name: led.quantum_ev(nm) - volts for name, (nm, volts, _) in led.BOARD.items()}
    assert {k: f"{v:.2f}" for k, v in real.items()} == {
        "infrared": "0.26",
        "red": "0.38",
        "green": "0.40",
        "blue": "0.29",
    }
    # The model's four starts are within 0.08 V of the measured ones.
    apart = [abs(d.start_v - led.BOARD[d.diode][1]) for d in at().diodes[:4]]
    assert 0.07 < max(apart) < 0.08
    # A finer eye asks for less: the same for every colour.
    fine, coarse = at(glow_ma=0.001), at(glow_ma=1.0)
    steps = [b - a for a, b in zip(fine.volts, coarse.volts, strict=True)]
    assert steps == pytest.approx([3 * led.THERMAL_EV * math.log(10)] * 4, abs=1e-12)
    assert f"{steps[0]:.2f}" == "0.18"


def test_one_diode_gives_too_small_a_planck_constant_and_the_line_a_better_one():
    model = at()
    assert f"{H:.3f}" == "6.626"
    # The model gives back the constant that was put in, wherever "lit" begins.
    for glow in (0.001, 0.01, 1.0):
        assert at(glow_ma=glow).line_h == pytest.approx(H, rel=1e-9)
        assert at(glow_ma=glow).mean_h < 0.9 * H
    assert model.foot_v == pytest.approx(-led.MISSING_V, abs=1e-12)
    assert f"{model.alone_h:.2f}" == "5.45" and f"{model.mean_h:.2f}" == "5.46"
    real = at(readings="diode")
    singles = [at(readings="diode", diode=name).alone_h for name in led.BOARD]
    assert [f"{h:.2f}" for h in singles if h] == ["5.33", "5.29", "5.40", "5.90"]
    assert [f"{100 * (1 - h / H):.0f}" for h in singles if h] == ["20", "20", "18", "11"]
    assert f"{real.mean_h:.2f}" == "5.48" and f"{100 * (1 - real.mean_h / H):.0f}" == "17"
    assert f"{real.line_h:.2f}" == "6.42" and f"{100 * (1 - real.line_h / H):.0f}" == "3"
    circuit = at(readings="circuit")
    assert f"{circuit.line_h:.2f}" == "5.81" and f"{100 * (1 - circuit.line_h / H):.0f}" == "12"
    # One reading, infrared's, 0.13 V too high behind its resistor, makes most of that difference.
    volts = tuple(row[1] for row in led.BOARD.values())
    assert f"{led.BOARD['infrared'][2] - volts[0]:.2f}" == "0.13"
    assert led.line((1.19, *volts[1:]))[0] < 5.9


def test_the_board_has_no_reading_of_the_readers_own_diode():
    assert at(diode="own").alone_h == pytest.approx(5.58, abs=0.005)
    assert at(diode="own", readings="diode").alone_h is None
    assert at(diode="own", readings="circuit").alone_h is None


def test_the_light_is_1_8_kt_wide():
    def shape(x: float) -> float:
        return math.sqrt(x) * math.exp(-x)

    top = shape(0.5)
    assert all(shape(k / 1000) <= top for k in range(1, 5000))

    def crossing(low: float, high: float, rising: bool) -> float:
        for _ in range(80):
            mid = (low + high) / 2
            if (shape(mid) < top / 2) == rising:
                low = mid
            else:
                high = mid
        return low

    assert crossing(0.5, 9.0, False) - crossing(0.0, 0.5, True) == pytest.approx(led.WIDTH_KT, rel=1e-12)
    assert f"{led.WIDTH_KT:.1f}" == "1.8" and f"{1000 * led.WIDTH_KT * led.THERMAL_EV:.0f}" == "46"
    assert [f"{d.width_nm:.0f}" for d in at().diodes[:4]] == ["33", "16", "12", "8"]


def test_a_white_diode_gives_far_more_light_a_watt_than_a_bulb():
    assert led.LUMEN_PER_W == {"bulb": 16.0, "tube": 70.0, "diode": 300.0}
    assert f"{led.LUMEN_PER_W['diode'] / led.LUMEN_PER_W['bulb']:.0f}" == "19"


def test_the_engine_refuses_what_it_does_not_model():
    for supply in (-0.1, 5.1, math.nan):
        with pytest.raises(ValueError, match="naught to 5 V"):
            led.Setup(supply_v=supply)
    with pytest.raises(ValueError, match="infrared, red, green, blue or own"):
        led.Setup(diode="white")
    for gap in (0.9, 3.6, math.nan):
        with pytest.raises(ValueError, match=r"1 to 3\.5 eV"):
            led.Setup(own_gap_ev=gap)
    for glow in (0.0, 1.1, math.nan):
        with pytest.raises(ValueError, match="counts as lit"):
            led.Setup(glow_ma=glow)
    with pytest.raises(ValueError, match="the readings are"):
        led.Setup(readings="mine")


def test_the_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("led")}
    assert list(found) == ["line", "circuit", "green", "mean", "width", "red"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert f"{found['line'].measured:.2f}" == "6.42" and found["line"].expected == 6.410
    assert f"{found['circuit'].measured:.2f}" == "5.81" and found["circuit"].expected == 5.79
    assert f"{found['green'].measured:.2f}" == "5.40" and f"{found['mean'].measured:.2f}" == "5.48"
    assert f"{found['width'].measured:.1f}" == "28.3" and found["width"].expected == 28.4
    assert f"{found['red'].measured:.2f}" == "1.74" and f"{found['red'].expected:.2f}" == "1.83"
