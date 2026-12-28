"""The propeller as a disc (the page ``propeller``): the figures its texts state, the balance of momentum and energy worked out from the
answers, a larger disc's gain at rest and under way, real rotors, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import propeller_disc as e

pytestmark = pytest.mark.unit

PAGE = e.Propeller()
ODD = e.Propeller(3.7, 1234.0, 17.3, 0.9)
BOAT = e.Propeller(0.3, 1000.0, 4.0, 1025.0)
G = 9.80665
#: Largest mass, kg, and disc, m² (Wikipedia, "Disk loading", read on 2026-12-28).
R22 = (635, 46.2)
MI26 = (56_000, 789)
#: The human-powered Atlas, aerovelo.com "Atlas Technical Info": four rotors of this radius, m, the aircraft and the pilot, kg, the average
#: power the team had reckoned with, and "just over 700 Watts" flown.
ATLAS = {"radius_m": 10.2, "aircraft_kg": 55, "pilot_kg": 80, "planned_w": 550, "flown_w": 700}
#: MAN Diesel & Turbo, Basic Principles of Ship Propulsion (2011), fig. 9: an 80 000 dwt tanker at 14.5 knots, shaft power by diameter.
MAN = {7.2: 8820, 7.4: 8690}
#: The power measured in the textbook's example 15, kW.
MEASURED_KW = 1.35
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/propeller"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def hovering(mass_kg: float, area_m2: float) -> e.PropellerFigures:
    return e.figures(e.Propeller(math.sqrt(4 * area_m2 / math.pi), mass_kg * G))


def test_at_rest_four_times_the_disc_is_half_the_power():
    small, large = e.figures(PAGE), e.figures(replace(PAGE, diameter_m=4.0))
    assert (PAGE.diameter_m, PAGE.thrust_n, PAGE.speed_m_s, PAGE.density) == (2, 1000, 0, 1.225)
    assert large.area_m2 == pytest.approx(4 * small.area_m2, rel=1e-12)
    assert large.power_w == pytest.approx(small.power_w / 2, rel=1e-12) == small.fourfold_w
    assert large.flow_kg_s == pytest.approx(2 * small.flow_kg_s, rel=1e-12)
    assert large.jet_m_s == pytest.approx(small.jet_m_s / 2, rel=1e-12)
    assert f"{small.power_w / 1000:.1f}" == "11.4" and f"{large.power_w / 1000:.1f}" == "5.7"
    assert f"{small.disc_m_s:.1f} {small.jet_m_s:.1f} {large.jet_m_s:.1f}" == "11.4 22.8 11.4"
    assert f"{small.flow_kg_s:.0f} {large.flow_kg_s:.0f}" == "44 88"
    assert small.useful_pct == 0
    assert f"{PAGE.thrust_n / G:.0f}" == "102"


def test_in_sea_water_the_same_disc_needs_0_39_kw():
    assert f"{e.figures(replace(PAGE, density=1025.0)).power_w / 1000:.2f}" == "0.39"


def test_under_way_the_gain_is_smaller():
    small, large = (e.figures(replace(PAGE, diameter_m=d, speed_m_s=20.0)) for d in (2.0, 4.0))
    assert PAGE.thrust_n * 20 == 20_000
    assert f"{small.power_w / 1000:.1f}" == "25.2" and f"{large.power_w / 1000:.1f}" == "21.5"
    assert small.fourfold_w == pytest.approx(large.power_w, rel=1e-12)
    for speed in (0.0, 1.0, 5.0, 20.0, 60.0):
        f = e.figures(replace(PAGE, speed_m_s=speed))
        assert 0.5 * f.power_w <= f.fourfold_w * (1 + 1e-12) and f.fourfold_w > PAGE.thrust_n * speed


@pytest.mark.parametrize("propeller", [PAGE, ODD, BOAT, e.Propeller(0.3, 3000.0), e.Propeller(12.0, 50.0, 60.0)])
def test_momentum_and_energy_balance(propeller: e.Propeller):
    f = e.figures(propeller)
    gained = f.jet_m_s - propeller.speed_m_s
    assert f.flow_kg_s * gained == pytest.approx(propeller.thrust_n, rel=1e-9)
    energy = f.flow_kg_s * (f.jet_m_s**2 - propeller.speed_m_s**2) / 2
    assert energy == pytest.approx(f.power_w, rel=1e-9)
    assert f.disc_m_s == pytest.approx((propeller.speed_m_s + f.jet_m_s) / 2, rel=1e-12)
    assert f.useful_pct == pytest.approx(100 * propeller.thrust_n * propeller.speed_m_s / f.power_w, rel=1e-12)


def test_a_light_helicopter_needs_73_w_a_kilogram_a_heavy_one_165():
    for (mass, area), load, watts in ((R22, "14", "73"), (MI26, "71", "165")):
        assert f"{mass / area:.0f}" == load
        assert f"{hovering(mass, area).power_w / mass:.0f}" == watts


def test_the_atlas_would_need_851_w_far_from_the_ground():
    mass = ATLAS["aircraft_kg"] + ATLAS["pilot_kg"]
    f = hovering(mass, 4 * math.pi * ATLAS["radius_m"] ** 2)
    assert f"{f.power_w:.0f}" == "851" and f"{2 * ATLAS['radius_m']:.1f}" == "20.4"
    assert ATLAS["planned_w"] < ATLAS["flown_w"] < f.power_w


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"diameter_m": 0.0}, r"diameter_m must be 0\.1 to 50"),
        ({"thrust_n": 0.0}, "thrust_n must be 1 to"),
        ({"speed_m_s": -1.0}, "speed_m_s must be 0 to 100"),
        ({"density": math.nan}, r"density must be 0\.5 to 1100"),
    ],
)
def test_the_engine_refuses_what_is_no_propeller(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("propeller")}
    assert list(found) == ["static", "flight", "small", "large", "boat", "fourfold"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['static'].expected:.0f}" == "860" and found["static"].expected < 1000 * MEASURED_KW
    assert f"{found['flight'].expected:.1f}" == "106.4" and 1800 * 55 == 99_000
    assert f"{found['small'].expected - found['large'].expected:.1f}" == "9.3"
    assert f"{found['boat'].expected:.0f}" == "75" and f"{found['fourfold'].expected:.1f}" == "5.7"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    text = words(code)
    page, cases = text["propeller"], text["checks"]["cases"]["propeller"]
    figures = {
        page["sweet"]["rest"]: ("11.4 kW", "0.39 kW"),
        page["sweet"]["moving"]: ("20 kW", "25.2 kW", "21.5 kW"),
        page["sweet"]["ship"]: ("14.5", *(str(v) for pair in MAN.items() for v in pair)),
        page["model"]["numbers"]: ("44 kg", "88 kg", "11.4 m/s", "22.8 m/s"),
        page["model"]["helicopters"]: ("14 kg", "71 kg", "73 W", "165 W"),
        page["model"]["atlas"]: ("20.4 m", "55 kg", "80 kg", "851 W", "550 W", "700 W"),
        page["play"]["thrust_n_hint"]: ("1000 N", "100 kg"),
        cases["static"]["title"]: ("860 W",),
        cases["static"]["why"]: ("1.35 kW",),
        cases["flight"]["why"]: ("106.4 kW", "99 kW"),
        cases["large"]["why"]: ("9.3 kW",),
        cases["fourfold"]["step"]: ("11.4 kW", "5.7 kW"),
    }
    for sentence, numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in sentence, (number, sentence)
