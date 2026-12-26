"""The wind along the coast against the physics its page states.

Every figure in the page's sentences is asserted here: the page's coast at 15° south with 6.5 m/s of wind, 0.058 N/m²,
1.5 m³ a second for every metre of coast; 26.5 km of bent layer, 4.9 m a day, the cold water up after 10.2 days and 51.5 km
wide after 30;
the same day at every latitude; the warm water against the coast with the wind turned; the warm water's volume, the
equations the profile comes from, the spiral summed; the refusals; the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ekman_transport as engine
from staunlabor.domain.experiments import upwelling_figures

pytestmark = pytest.mark.unit

Coast = engine.Coast
PAGE = Coast()
F = 2 * 7.2921e-5 * math.sin(math.radians(15))
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/upwelling/de-CH.json"
#: What is a source's alone, in the words of the page: the winter's coldest water between Pisco and Punta San Juan (Manay and
#: others 2021); the measured surface angle (Wikipedia, "Ekman transport"); the catch and the usual rise ("Upwelling").
SOURCED = {
    "at.coast": ("Pisco", "16 °C"),
    "sweet.real": ("5 bis 20 Grad",),
    "sweet.fish": ("ein Viertel", "fünf Auftriebsgebieten", "ein Zwanzigstel der Meeresfläche"),
    "model.numbers": ("etwa 5 bis 10 m am Tag",),
}


def test_the_page_s_wind_moves_one_and_a_half_cubic_metres_a_second_for_every_metre_of_coast():
    f = upwelling_figures(PAGE, 0)
    assert f"{f.stress_pa:.3f}" == "0.058" and f"{f.transport_m2_s:.1f}" == "1.5"
    assert f.offshore and f.coast_m == 50.0 and f.front_km == 0.0
    assert f"{f.radius_km:.1f}" == "26.5" and f"{f.reach_m:.0f}" == "40" and f"{f.rise_m_day:.1f}" == "4.9"
    # The surface runs at 17 cm/s, a fortieth of the wind.
    assert f"{100 * f.drift_m_s:.0f}" == "17" and 38 < 6.5 / f.drift_m_s < 40


def test_the_cold_water_is_up_after_ten_days_and_51_and_a_half_km_wide_after_thirty():
    f = upwelling_figures(PAGE, 30)
    assert f"{f.surface_days:.1f}" == "10.2" and f"{f.front_km:.1f}" == "51.5" and f.coast_m == 0.0
    assert f"{upwelling_figures(PAGE, 5).coast_m:.0f}" == "25"
    # From then on the front goes out as fast as the warm layer far off: 2.6 km a day.
    assert f"{upwelling_figures(PAGE, 31).front_km - f.front_km:.1f}" == "2.6"
    assert f.transport_m2_s / 50 * 86.4 == pytest.approx(upwelling_figures(PAGE, 31).front_km - f.front_km)


@pytest.mark.parametrize("latitude", [-60.0, -40.0, -10.0])
def test_the_latitude_changes_the_strip_s_width_but_not_the_day(latitude):
    f = upwelling_figures(Coast(latitude_deg=latitude), 30)
    assert f.surface_days == pytest.approx(upwelling_figures(PAGE, 0).surface_days)
    assert f.front_km * math.sin(math.radians(-latitude)) == pytest.approx(
        upwelling_figures(PAGE, 30).front_km * math.sin(math.radians(15))
    )


def test_the_water_goes_to_the_left_of_the_wind_in_the_south_and_to_the_right_in_the_north():
    assert engine.offshore(PAGE) and engine.offshore(Coast(-6.5, 37.0))
    assert not engine.offshore(Coast(-6.5, -15.0)) and not engine.offshore(Coast(6.5, 37.0))


def test_the_wind_turned_drives_the_warm_water_against_the_coast():
    f = upwelling_figures(Coast(wind_m_s=-6.5), 30)
    assert not f.offshore and f.surface_days is None and f.front_km == 0.0
    # As much thicker as it had got thinner, day for day: 50 m and thirty times 4.9 m.
    assert f.coast_m == pytest.approx(50 + 30 * f.rise_m_day)
    assert f"{f.coast_m:.0f}" == "197"


@pytest.mark.parametrize("coast", [PAGE, Coast(-6.5), Coast(12, -10, 20), Coast(-3, 60, 100), Coast(-9, 37, 30)])
@pytest.mark.parametrize("days", [0.0, 4.0, 11.0, 40.0])
def test_as_much_warm_water_lies_between_a_drifting_bit_and_the_coast_as_before(coast, days):
    for start in (0.0, 15.0, 120.0):
        now = engine.water_km(coast, days, start)
        if now > 900:
            continue
        steps = 4000
        front = upwelling_figures(coast, days).front_km
        width = (now - front) / steps
        summed = sum(engine.layer_m(coast, days, front + (k + 0.5) * width) for k in range(steps)) * width
        assert summed == pytest.approx(start * coast.layer_m, rel=1e-5, abs=1e-6)


@pytest.mark.parametrize("days", [6.0, 25.0])
def test_the_profile_keeps_the_spin_and_lies_in_balance_with_the_current(days):
    """Their equations 17, 19 and 21, by differences: ``f·v = g′·dh/dx``, ``v + f·x = f·X + I``, ``f + dv/dx = f·h/H``."""
    impulse = upwelling_figures(PAGE, 0).stress_pa * days * 86_400 / (1027 * 50)
    step = 0.01

    def v(km: float) -> float:
        slope = (engine.layer_m(PAGE, days, km + step) - engine.layer_m(PAGE, days, km - step)) / (2000 * step)
        return 0.02 * slope / F

    front = upwelling_figures(PAGE, days).front_km
    for start in (3.0, 30.0, 90.0):
        km = engine.water_km(PAGE, days, start)
        assert km > front
        assert v(km) + F * km * 1000 == pytest.approx(F * start * 1000 + impulse, rel=1e-5)
        bend = (v(km + step) - v(km - step)) / (2000 * step)
        assert F + bend == pytest.approx(F * engine.layer_m(PAGE, days, km) / 50, rel=1e-4)


def test_every_layer_of_the_spiral_goes_its_own_way_and_together_they_go_at_right_angles():
    along, across = engine.spiral(0)
    assert math.degrees(math.atan2(across, along)) == pytest.approx(45)
    # As deep as the wind reaches the water runs the other way, at 4 % of the speed.
    assert engine.spiral(1) == pytest.approx((-along * math.exp(-math.pi), -across * math.exp(-math.pi)))
    assert f"{100 * math.exp(-math.pi):.0f}" == "4"
    steps = 20_000
    layers = [engine.spiral((k + 0.5) * 2 / steps) for k in range(steps)]
    forward, aside = (sum(layer[i] for layer in layers) * 2 / steps for i in (0, 1))
    assert abs(forward) < 0.002 * aside * 2
    f = upwelling_figures(PAGE, 0)
    assert aside * f.drift_m_s * f.reach_m == pytest.approx(f.transport_m2_s, rel=2e-3)


def test_the_two_pieces_of_the_wind_s_drag_meet_at_six_metres_a_second():
    below, above = (engine.stress_pa(Coast(wind_m_s=u)) for u in (5.999999, 6.0))
    assert below == pytest.approx(above, rel=0.01)


def test_a_stronger_wind_reaches_deeper_than_the_warm_layer():
    assert upwelling_figures(PAGE, 0).reach_m < 50 < upwelling_figures(Coast(wind_m_s=9), 0).reach_m


def test_the_layer_thins_without_a_jump_as_the_cold_water_comes_up():
    day = upwelling_figures(PAGE, 0).surface_days
    assert engine.layer_m(PAGE, day - 1e-6, 20) == pytest.approx(engine.layer_m(PAGE, day + 1e-6, 20), abs=1e-4)
    assert engine.layer_m(PAGE, 30, 51) == 0.0 and engine.layer_m(PAGE, 30, 300) == pytest.approx(50, abs=0.01)


@pytest.mark.parametrize(
    "values",
    [
        *((2.9, -15.0, 50.0), (12.1, -15.0, 50.0), (6.5, 9.0, 50.0), (6.5, -61.0, 50.0)),
        *((6.5, -15.0, 19.0), (math.nan, -15.0, 50.0), (6.5, -15.0, math.inf)),
    ],
)
def test_a_coast_outside_the_model_is_refused(values):
    with pytest.raises(ValueError, match=" is "):
        Coast(*values)


def test_days_places_and_depths_outside_the_model_are_refused():
    with pytest.raises(ValueError, match="0 to 40 days"):
        upwelling_figures(PAGE, 41)
    with pytest.raises(ValueError, match="0 to 1000 km"):
        engine.layer_m(PAGE, 1, -1)
    with pytest.raises(ValueError, match="0 to 1000 km"):
        engine.water_km(PAGE, 1, math.nan)
    with pytest.raises(ValueError, match="0 to 2 times"):
        engine.spiral(2.1)


def test_the_page_s_words_on_its_sources_hold():
    """Manay and others (2021): the stress off southern Peru "alcanza aproximadamente los 0.06" N/m² at most. Cushman-Roisin and
    others (1994): a numerical model whose drive was 1.73 m/s when the cold water was nearly up, where the formula asks 1.15."""
    assert upwelling_figures(PAGE, 0).stress_pa == pytest.approx(0.06, rel=0.05)
    share = 1.15 / 1.73
    assert share == pytest.approx(2 / 3, abs=0.01)
    # The cold water is 2 parts in a thousand heavier; the drag is about a thousandth.
    assert f"{1000 * engine.REDUCED_G / 9.8:.0f}" == "2"
    assert upwelling_figures(PAGE, 0).stress_pa / (1.3 * 6.5**2) == pytest.approx(0.001, rel=0.1)


def test_the_german_words_carry_the_sources_figures():
    words = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["upwelling"]
    for key, figures in SOURCED.items():
        part, name = key.split(".")
        text = words[part][name].replace("\u00a0", " ")
        assert all(figure in text for figure in figures), key


def test_the_checks_agree_and_carry_the_figures_their_words_state():
    shown = {r.key: r for r in results("upwelling")}
    assert all(r.deviation <= r.tolerance for r in shown.values())
    says = {key: f"{r.expected:.1f}" for key, r in shown.items()}
    assert says == {
        "transport": "1.5",
        "radius": "25.7",
        "surfaces": "10.2",
        "front": "51.5",
        "rise": "4.9",
        "spiral": "1.5",
    }
    assert f"{shown['radius'].measured:.1f}" == "26.5"
