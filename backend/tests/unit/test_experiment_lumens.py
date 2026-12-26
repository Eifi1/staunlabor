"""Bright on little power: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: where a wire's, a diode's and a single colour's watt goes, the lumens
each gives, the power 800 lumens take; the CIE's diode against the colour it is known by; real lamps beside the model's; the
sliders' ends, the refusals and the checks' figures.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour, lumens_figures, luminous_efficacy

pytestmark = pytest.mark.unit

E = luminous_efficacy
BULB = E.Lamp()
LED = E.Lamp("led")
#: The lamps of Wikipedia's "LED lamp", §Comparison table: watts, lumens, kelvin.
REAL = {"bulb": (60, 860, 2700), "halogen": (43, 750, 2920), "led": (6.5, 800, 2700), "best": (4, 840, 3000)}

#: The limit for white light (Murphy, arXiv:1309.7039, abstract) and for a tungsten wire (Wikipedia, "Incandescent light bulb").
WHITE_LM_W, TUNGSTEN_LM_W = (250, 370), 52


def _wire(kelvin: float) -> E.LampFigures:
    return lumens_figures(E.Lamp(temperature_k=kelvin))


def _line(nm: float) -> E.LampFigures:
    return lumens_figures(E.Lamp("line", wavelength_nm=nm))


def test_the_bulb_is_a_heater_that_glows_a_little():
    f = lumens_figures(BULB)
    assert f"{100 * f.infrared:.1f} {100 * f.visible:.1f} {100 * f.ultraviolet:.2f}" == "92.9 7.0 0.04"
    assert f"{f.lm_w:.1f} {100 * f.of_most:.1f} {f.watts:.0f}" == "12.4 1.8 65"
    assert f"{f.peak_nm:.0f}" == "1073" and f.kept == 0


def test_the_diode_gives_ten_times_the_light_in_the_same_colour():
    led, bulb = lumens_figures(LED), lumens_figures(BULB)
    assert f"{led.lm_w:.0f} {led.watts:.1f} {led.lm_sent_w:.0f}" == "125 6.4 312"
    assert f"{led.lm_w / bulb.lm_w:.1f} {led.lm_sent_w / bulb.lm_sent_w:.0f}" == "10.1 25"
    # On the screen the two lights differ by 2 % at most.
    for one, other in ((led.red, bulb.red), (led.green, bulb.green), (led.blue, bulb.blue)):
        assert one == pytest.approx(other, abs=0.02)
    assert led.kept == pytest.approx(0.6) and led.peak_nm is None
    # Even where nothing is lost it stays under half of the most there is.
    assert f"{100 * lumens_figures(E.Lamp('led', light_share=1.0)).of_most:.0f}" == "46"


def test_the_diodes_table_has_the_colour_the_cie_gives_for_it():
    # CIE 015:2018 gives LED-B1 as x = 0.4560, y = 0.4078, 2733 K.
    x, y, z = colour.tristimulus(E.LED_B1)
    assert len(E.LED_B1) == len(colour.WAVELENGTHS_NM)
    assert f"{x / (x + y + z):.4f} {y / (x + y + z):.4f}" == "0.4560 0.4078"


def test_no_glowing_body_beats_95_and_no_wire_gets_there():
    best = max((_wire(t).lm_w, t) for t in range(1500, 8001, 10))
    assert f"{best[0]:.0f} {best[1]}" == "95 6630"
    f = _wire(6600.0)
    assert f"{100 * f.infrared:.0f} {100 * f.visible:.0f} {100 * f.ultraviolet:.0f}" == "37 46 16"
    assert f"{_wire(E.MELTS_K).lm_w:.0f}" == "44"
    assert _wire(E.MELTS_K).melts and not _wire(3694.0).melts
    # What the reader's diode gives is more than the best glowing body.
    assert lumens_figures(LED).lm_w > best[0]


def test_the_published_limits_stand_round_the_models():
    # Murphy's white light, 250 to 370 lm/W, has the diode's inside; Wikipedia's 52 for tungsten lie above the black wire's 44.
    assert WHITE_LM_W[0] < lumens_figures(LED).lm_sent_w < WHITE_LM_W[1]
    assert _wire(E.MELTS_K).lm_w < TUNGSTEN_LM_W < 95


def test_blue_and_yellow_alone_look_white_and_give_more_than_murphys_limit():
    """Two single lines, 449 and 574 nm, meet a black body's white of 4000 K: Murphy's limit holds for light with all colours in it."""
    white = colour.tristimulus([E.spectrum(E.Lamp(temperature_k=4000.0), nm) for nm in colour.WAVELENGTHS_NM])
    blue, yellow = colour.matching(449), colour.matching(574)
    x, y = (part / sum(white) for part in white[:2])
    a, b = blue[0] - x * sum(blue), yellow[0] - x * sum(yellow)
    share = b / (b - a)
    mixed = [share * p + (1 - share) * q for p, q in zip(blue, yellow, strict=True)]
    assert 0 < share < 1 and mixed[1] / sum(mixed) == pytest.approx(y, abs=0.002)
    assert WHITE_LM_W[1] < 683 * mixed[1] < 683


def test_the_page_tests_settings():
    """What the page's status line says at the settings of ``lumens-page.test.tsx``."""

    def line(f: E.LampFigures) -> str:
        return f"{100 * (f.infrared + f.ultraviolet):.1f} {100 * f.visible:.1f} {f.watts:.1f}"

    assert [line(_wire(t)) for t in (2700.0, 2920.0, 6600.0)] == ["93.0 7.0 64.7", "90.2 9.8 43.8", "53.6 46.4 8.4"]
    assert f"{100 * _line(450.0).of_most:.1f} {_line(450.0).watts:.1f}" == "3.8 30.8"
    shares = [lumens_figures(E.Lamp("led", light_share=share)).watts for share in (0.3, 1.0)]
    assert [f"{watts:.1f}" for watts in shares] == ["8.6", "2.6"]
    lumens = [100 * f.lm_w for f in (lumens_figures(BULB), lumens_figures(LED), _line(555.0))]
    assert [round(lm) for lm in lumens] == [1236, 12468, 68300]


def test_hotter_wires_give_more_light():
    assert f"{_wire(2500.0).lm_w:.1f} {_wire(2700.0).lm_w:.1f} {_wire(2920.0).lm_w:.1f}" == "8.0 12.4 18.3"
    assert f"{_wire(2920.0).watts:.0f}" == "44"


def test_the_eye_counts_a_watt_by_its_colour():
    assert f"{_line(555.0).lm_w:.0f} {_line(450.0).lm_w:.0f} {_line(650.0).lm_w:.0f}" == "683 26 73"
    assert f"{_line(555.0).watts:.2f} {_line(450.0).watts:.0f}" == "1.17 31"
    assert _line(555.0).of_most == pytest.approx(1.0)


def test_real_lamps_beside_the_models():
    per_watt = {name: lm / watts for name, (watts, lm, _) in REAL.items()}
    assert {name: f"{value:.1f}" for name, value in per_watt.items()} == {
        "bulb": "14.3",
        "halogen": "17.4",
        "led": "123.1",
        "best": "210.0",
    }
    # The best of them turns some two thirds of its power into light, if its light is spread as the CIE's diode's.
    assert f"{100 * per_watt['best'] / lumens_figures(LED).lm_sent_w:.0f}" == "67"
    assert f"{100 * per_watt['led'] / lumens_figures(LED).lm_sent_w:.0f}" == "39"
    assert E.WANTED_LM == 800.0


@pytest.mark.parametrize(
    "lamp",
    [
        *(E.Lamp(temperature_k=t) for t in (*E.WIRE_K, 2700.0, 3695.0)),
        *(E.Lamp("led", light_share=s) for s in (*E.LIGHT_SHARE, 0.4)),
        *(E.Lamp("line", wavelength_nm=nm) for nm in (*E.LINE_NM, 555.0)),
    ],
)
def test_the_watt_adds_up_and_the_spectrum_gives_the_visible_part(lamp):
    f = lumens_figures(lamp)
    parts = (f.infrared, f.visible, f.ultraviolet, f.kept)
    assert math.fsum(parts) == pytest.approx(1.0) and min(parts) >= 0
    assert max(f.red, f.green, f.blue) == pytest.approx(1.0)
    assert f.watts * f.lm_w == pytest.approx(E.WANTED_LM)
    seen = math.fsum(E.spectrum(lamp, 380.5 + k) for k in range(370))
    assert seen == pytest.approx(0.0 if lamp.kind == "line" else f.visible, rel=5e-3, abs=1e-9)


def test_the_diode_sends_nothing_beyond_its_table():
    assert E.spectrum(LED, 379.0) == E.spectrum(LED, 781.0) == 0.0
    assert E.spectrum(LED, 780.0) > 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"kind": "candle"}, "a wire, a diode or one colour"),
        ({"temperature_k": 1499.0}, "1500 to 8000 K"),
        ({"temperature_k": math.nan}, "1500 to 8000 K"),
        ({"light_share": 1.01}, "0.05 to 1"),
        ({"wavelength_nm": 419.0}, "420 to 680 nm"),
    ],
)
def test_refuses_what_is_no_lamp(change, message):
    with pytest.raises(ValueError, match=message):
        E.Lamp(**change)


def test_the_checks_hold():
    found = {result.key: result for result in results("lumens")}
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert list(found) == ["wire", "real", "hottest", "laser", "diode", "least"]
    assert f"{found['wire'].measured:.1f} {found['hottest'].measured:.1f}" == "14.9 95.4"
    assert f"{found['laser'].measured:.0f} {found['diode'].measured:.1f}" == "603 93.5"


def test_the_browsers_cases_are_the_engines():
    path = Path(__file__).parents[3] / "frontend/src/features/experiments/simulate/cases/lumens.json"
    cases = json.loads(path.read_text(encoding="utf-8"))
    for run in cases["runs"]:
        assert lumens_figures(E.Lamp(**run["lamp"])).lm_w == pytest.approx(run["figures"]["lm_w"])
