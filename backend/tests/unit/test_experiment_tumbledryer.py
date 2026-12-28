"""The half litre in the washing (the page ``tumbledryer``): the figures its texts state, the water and the energy against ways of their
own, the way from dripping wet to dry, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import tumbledryer as checks
from staunlabor.domain.experiments import clothes_drying as engine
from staunlabor.domain.experiments import spin_dryer
from staunlabor.domain.experiments.clothes_drying import Wash, dry_kwh_kg, figures, latent_kwh_kg, moisture, moment

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/tumbledryer"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Wash()
VENTED, PUMP, LINE = (replace(PAGE, dryer=dryer) for dryer in ("vented", "heatpump", "line"))


def _text(code: str = "de-CH") -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"][
        "tumbledryer"
    ]


def test_the_page_starts_with_five_kilograms_spun_at_1400_and_a_condenser_dryer():
    assert astuple(PAGE) == (5.0, 1400.0, "condenser")
    f = figures(PAGE)
    # Almost seven litres, 63 % of them spun out; two and a half left, half the dry weight.
    assert f"{f.wet_kg:.2f} {f.spun_kg:.2f} {f.left_kg:.2f}" == "6.79 4.29 2.50"
    assert f"{100 * f.spun_kg / f.wet_kg:.0f}" == "63"
    assert f"{1000 * f.spin_kwh:.0f} {f.dry_kwh:.2f} {f.heat_kwh:.2f}" == "95 2.62 1.70"
    assert f"{engine.DRIPPING:.2f}" == "1.36"


def test_what_a_litre_costs_by_each_way():
    per = {w.dryer: figures(w).dry_wh_kg for w in (PAGE, VENTED, PUMP, LINE)}
    assert {k: f"{v:.0f}" for k, v in per.items()} == {
        "condenser": "1048",
        "vented": "991",
        "heatpump": "326",
        "line": "0",
    }
    assert f"{figures(PAGE).spin_wh_kg:.0f}" == "22"
    assert [f"{figures(w).times:.0f}" for w in (PAGE, VENTED, PUMP, LINE)] == ["47", "44", "15", "0"]
    # "over forty times", with a heater; "roughly 1000 Wh".
    assert all(figures(w).times > 40 for w in (PAGE, VENTED))
    # Even five times the spin's value would be a ninth of the vented dryer's.
    assert 5 * figures(VENTED).spin_wh_kg / per["vented"] == pytest.approx(1 / 9, abs=0.002)


def test_the_heat_of_evaporation_and_who_stays_below_it():
    heat = figures(PAGE).heat_wh_kg
    assert f"{heat:.0f} {heat / 1000:.2f} {3.6 * heat:.0f}" == "679 0.68 2443"
    # The article's table, kJ/g, at 25, 40, 60, 80 and 100 °C: the fit is within a fifth of a per cent.
    for celsius, table in ((25, 2.441), (40, 2.406), (60, 2.357), (80, 2.308), (100, 2.256)):
        assert latent_kwh_kg(celsius) * 3.6 == pytest.approx(table, rel=0.002)
    assert latent_kwh_kg(60) < latent_kwh_kg(25)
    # About one and a half times with a heater, 48 % with a heat pump.
    assert [f"{figures(w).dry_wh_kg / heat:.2f}" for w in (VENTED, PAGE, PUMP)] == ["1.46", "1.55", "0.48"]


def test_flinging_the_water_out_takes_next_to_nothing():
    f = figures(PAGE)
    assert f"{f.rim_m_s:.0f} {f.fling_wh_kg:.2f}" == "37 0.19"
    assert f.heat_wh_kg / f.fling_wh_kg > 3000
    omega = 1400 * 2 * math.pi / 60
    assert f.fling_wh_kg == pytest.approx((omega * 0.25) ** 2 / 2 / 3600, rel=1e-12)
    assert engine.DRUM_M == 2 * spin_dryer.DRUM_M


def test_the_half_litre_between_1000_and_1400_turns():
    f = figures(PAGE)
    assert f.less_kg == pytest.approx(0.5, rel=1e-12)
    assert f"{1000 * f.less_kwh:.0f} {1000 * figures(PUMP).less_kwh:.0f}" == "513 152"
    # The same from the two whole loads: what each takes in all.
    slow = figures(replace(PAGE, rpm=1000.0))
    assert f.less_kwh == pytest.approx(slow.dry_kwh + slow.spin_kwh - f.dry_kwh - f.spin_kwh, rel=1e-12)
    assert slow.less_kg == slow.less_kwh == 0
    # On the line the longer spin costs a little and saves no electricity.
    assert -0.02 < figures(LINE).less_kwh < 0


def test_the_water_left_is_the_sources_as_on_the_washing_machines_page():
    assert engine.MOISTURE == spin_dryer.MOISTURE
    assert [moisture(n) for n in (1000, 1200, 1400, 1500, 1600)] == pytest.approx([0.6, 0.55, 0.5, 0.475, 0.45])
    for rpm in (999.0, 1601.0):
        with pytest.raises(ValueError, match="no water left"):
            moisture(rpm)


def test_the_reports_washer():
    # Its figure 1: 9.5 lb of water at the start, 4.95 out, and 4.55 left, 65 % of 7 lb.
    assert pytest.approx(0.65) == (9.5 - 4.95) / 7
    assert f"{4.95 * 0.45359237:.3f}" == "2.245"
    # Its text divides by all 9.5 lb: 190 lb a kWh, 90 times a dryer's 2.07; with what goes out, half as many.
    assert pytest.approx(190) == 9.5 / 0.05 and pytest.approx(90, rel=0.02) == 190 / 2.07
    # Of its two test loads the standard one was half cotton, half polyester; the page's 1.36 is that one's.
    assert pytest.approx(48, abs=0.2) == 4.95 / 0.05 / 2.07
    # A fifth of the machine's 0.25 kWh, as the report assumes.
    assert pytest.approx(0.2 * 0.25) == engine.SPIN_KWH


def test_the_moment_runs_from_dripping_to_dry():
    start, end, f = moment(PAGE, 0.0), moment(PAGE, 1.0), figures(PAGE)
    assert astuple(start) == (0.0, 0.0, f.wet_kg, 0.0, 0.0, 0.0)
    assert astuple(end) == pytest.approx((f.spun_kg, f.left_kg, 0.0, f.spin_kwh, f.dry_kwh, f.heat_kwh))
    turn = f.spun_kg / f.wet_kg
    assert moment(PAGE, turn - 0.01).dried_kg == 0 and moment(PAGE, turn + 0.01).dried_kg > 0
    for wash in (PAGE, Wash(1.0, 1000.0, "line"), Wash(8.0, 1600.0, "heatpump")):
        wet = figures(wash).wet_kg
        for i in range(101):
            m = moment(wash, i / 100)
            assert m.spun_kg + m.dried_kg == pytest.approx(i / 100 * wet, abs=1e-12)
            assert m.left_kg == pytest.approx((1 - i / 100) * wet, abs=1e-12) and m.left_kg >= 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"load_kg": 0.9}, "1 to 8 kg"),
        ({"load_kg": 8.1}, "1 to 8 kg"),
        ({"load_kg": math.nan}, "1 to 8 kg"),
        ({"rpm": 999.0}, "1000 to 1600"),
        ({"rpm": math.inf}, "1000 to 1600"),
        ({"dryer": "oven"}, "no such dryer"),
    ],
)
def test_it_refuses_what_it_has_no_numbers_for(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_share_or_a_temperature_out_of_bounds():
    for out in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="naught to one"):
            moment(PAGE, out)
    for celsius in (-1.0, 201.0):
        with pytest.raises(ValueError, match="0 to 200"):
            latent_kwh_kg(celsius)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    spelt = {c.key: (f"{c.expected():.4g}", f"{c.measured():.4g}") for c in checks.CASES}
    assert spelt["vapour"] == ("678.1", "678.5") and f"{2441 / 3.6:.0f}" == "678"
    assert spelt["old"] == ("970.4", "990.8")
    assert spelt["condenser"][1] == "1048" and spelt["spin"][1] == "22.27"
    assert spelt["half"][1] == "0.5" and spelt["heatpump"][1] == "0.8161"
    old = checks.CASES[1]
    assert old.measured() / old.expected() - 1 == pytest.approx(0.021, abs=0.001)
    assert pytest.approx(2.604) == 0.24 * 4.2 + 0.76 * 2.1 and engine.CYCLE_KWH["condenser"] / dry_kwh_kg(
        "condenser"
    ) == pytest.approx(2.604)


def test_the_figures_from_the_sources_stand_in_the_text_as_they_have_them():
    text = _text()
    said = {
        # Regulation (EU) 2023/2533, annex V: 134 minutes with a heat pump, 76 with a heater. The European Commission's page on tumble
        # dryers: from 1 July 2025 only the heat pump's kind.
        ("model", "pump"): ("48 %", "134 statt 76 Minuten", "1. Juli 2025"),
        ("model", "motor"): ("1981", "50 Wh", "22 Wh"),
        ("model", "fling"): ("1400 U/min", "50 cm", "37 m/s", "0.19 Wh", "Dreitausendstel"),
        ("model", "vapour"): ("25 °C", "0.68 kWh"),
        ("computed", "spin"): ("22 Wh", "525 U/min", "50 Wh", "Fünftel", "Neuntel"),
        ("computed", "water"): ("1981", "1.36-Fache", "halb aus Baumwolle, halb aus Polyester"),
        ("play", "rpm_hint"): ("1000 U/min", "60 %", "1400", "50 %", "1600", "45 %"),
        ("sweet", "answer"): ("22 Wh", "1000 Wh", "63 %", "95 Wh", "2.62 kWh"),
        ("sweet", "half"): ("1400 statt 1000 U/min", "513 Wh", "152 Wh"),
        ("sweet", "line"): ("1.70 kWh",),
    }
    for (part, key), figures_said in said.items():
        for figure in figures_said:
            assert figure in text[part][key], (part, key, figure)


@pytest.mark.parametrize("code", CODES)
def test_every_language_has_the_same_figures(code: str):
    text = _text(code)
    comma = code in ("es", "fr", "it", "hu")
    for key, numbers in (("answer", ("63", "95", "2.62")), ("half", ("513", "152")), ("line", ("1.70",))):
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text["sweet"][key], (code, key)
    assert ("1,36" if comma else "1.36") in text["computed"]["water"]
    assert "134" in text["model"]["pump"] and "76" in text["model"]["pump"] and "2025" in text["model"]["pump"]
