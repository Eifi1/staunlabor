"""The rope into space (``space_elevator.py``): every figure the page states, the engine against its own differential
equations, its refusals, and its checks held to their words."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import space_elevator as engine

pytestmark = pytest.mark.unit

PAGE = engine.Rope()
STEEL = replace(PAGE, strength_gpa=5.0, density=7900.0)
KEVLAR = replace(PAGE, strength_gpa=3.6, density=1440.0)
HOPED = replace(PAGE, strength_gpa=130.0)


def test_the_geostationary_orbit_is_35_786_km_up_and_nothing_pulls_there():
    assert f"{engine.GEO_KM:.0f}" == "35786"
    assert abs(engine.pull_m_s2(engine.GEO_KM)) < 1e-12
    assert engine.pull_m_s2(engine.GEO_KM - 100) > 0 > engine.pull_m_s2(engine.GEO_KM + 100)


def test_the_page_s_rope_is_the_strongest_bundle_at_half_its_strength():
    assert engine.Rope(43.0, 1300.0, 2.0, 1.0, 100_000.0, 400.0) == PAGE
    shown = engine.figures(PAGE)
    assert shown.work_gpa == 21.5
    assert f"{shown.taper:.1f}" == "18.7"
    assert f"{1000 * shown.foot_m:.2f}" == "0.76" and f"{1000 * shown.middle_m:.1f}" == "3.3"
    assert f"{shown.rope_kg / 1000:.0f}" == "762" and f"{shown.counter_kg / 1000:.0f}" == "105"
    # Evenly thick it would need three times what it may bear, and hang from 2313 km only.
    assert f"{shown.even_gpa:.1f}" == "62.9" and 2.9 < shown.even_gpa / shown.work_gpa < 3.0
    assert shown.even_km is not None and f"{shown.even_km:.0f}" == "2313"


def test_half_the_stress_squares_the_ratio():
    full, half = engine.figures(replace(PAGE, margin=1.0)), engine.figures(PAGE)
    assert f"{full.taper:.1f}" == "4.3"
    assert half.taper == pytest.approx(full.taper**2, rel=1e-12)


def test_loaded_to_the_limit_steel_needs_a_ratio_with_34_digits_and_kevlar_one_of_258_million():
    steel, kevlar, hoped = (engine.figures(replace(r, margin=1.0)) for r in (STEEL, KEVLAR, HOPED))
    assert f"{steel.taper:.1e}" == "1.7e+33"
    assert f"{kevlar.taper / 1e6:.0f}" == "258"
    assert f"{hoped.taper:.1f}" == "1.6"
    # The steel rope would be heavier than the Sun.
    assert steel.rope_kg > 1.99e30
    assert [f"{shown.breaking_km:.0f}" for shown in (steel, kevlar, hoped)] == ["65", "255", "10197"]
    assert f"{engine.figures(replace(PAGE, margin=1.0)).breaking_km:.0f}" == "3373"
    # The even steel rope: 383 GPa, over 75 times its strength; it hangs from 65 km.
    assert f"{steel.even_gpa:.0f}" == "383" and steel.even_gpa / 5 > 75
    assert steel.even_km is not None and f"{steel.even_km:.0f}" == "65"


def test_a_steel_rope_is_heavier_than_the_earth_a_kevlar_rope_is_not():
    assert engine.figures(STEEL).earths > 1
    assert engine.figures(KEVLAR).earths == pytest.approx(engine.figures(KEVLAR).rope_kg / 5.97e24)
    assert engine.figures(KEVLAR).earths < 1


def test_only_the_hoped_for_nanotubes_would_do_evenly_thick():
    assert engine.figures(HOPED).even_km is None
    assert f"{engine.figures(HOPED).taper:.1f}" == "2.6"
    assert engine.figures(replace(PAGE, strength_gpa=80.0, margin=1.0)).even_km is None


def test_the_lift_to_the_middle_costs_as_much_as_4938_km_in_the_gravity_at_the_ground():
    assert f"{engine.work_j_kg(engine.GEO_KM) / engine.G0 / 1000:.0f}" == "4938"
    assert max(engine.work_j_kg(1000 * k) for k in range(144)) < engine.work_j_kg(engine.GEO_KM)


def test_an_even_rope_of_143_781_km_needs_neither_a_counterweight_nor_an_anchor():
    assert f"{engine.BALANCE_KM:.0f}" == "143781"
    assert abs(engine.work_j_kg(engine.BALANCE_KM)) < 1e-6


def test_the_cabin_weighs_88_per_cent_400_km_up_and_is_flung_out_past_the_middle():
    assert f"{100 * engine.figures(PAGE).felt:.0f}" == "88"
    assert engine.figures(replace(PAGE, place_km=0.0)).felt == 1.0
    top = engine.figures(replace(PAGE, place_km=100_000.0)).felt
    assert f"{100 * top:.1f}" == "-5.4"


def test_at_300_km_an_hour_the_cabin_needs_five_days_to_the_middle():
    assert f"{engine.GEO_KM / 300 / 24:.1f}" == "5.0"


def test_a_longer_rope_needs_a_lighter_counterweight():
    ends = [engine.figures(replace(PAGE, top_km=km)) for km in (40_000.0, 60_000.0, 100_000.0, 143_000.0)]
    assert [shown.counter_kg for shown in ends] == sorted((s.counter_kg for s in ends), reverse=True)
    assert [shown.rope_kg for shown in ends] == sorted(shown.rope_kg for shown in ends)
    assert f"{ends[1].counter_kg / 1000:.0f}" == "561"


def test_twice_the_load_is_twice_the_rope():
    one, two = engine.figures(PAGE), engine.figures(replace(PAGE, load_t=2.0))
    assert two.rope_kg == pytest.approx(2 * one.rope_kg) and two.counter_kg == pytest.approx(2 * one.counter_kg)
    assert two.taper == one.taper


@pytest.mark.parametrize("rope", [PAGE, STEEL, HOPED])
def test_every_slice_of_the_rope_is_in_balance(rope: engine.Rope):
    """``T dA = rho A pull dr``: what the cross-section grows by carries the slice."""
    work = rope.strength_gpa * 1e9 / rope.margin
    for km in (100.0, 5000.0, 35_000.0, 60_000.0):
        d = 0.01
        grown = (engine.area_ratio(rope, km + d) - engine.area_ratio(rope, km - d)) / (2000 * d)
        carried = rope.density * engine.pull_m_s2(km) * engine.area_ratio(rope, km) / work
        assert grown == pytest.approx(carried, rel=1e-3)


def test_the_foot_carries_the_load_and_the_counterweight_the_upper_end():
    shown = engine.figures(PAGE)
    foot = math.pi * shown.foot_m**2 / 4
    assert foot * shown.work_gpa * 1e9 == pytest.approx(1000 * engine.pull_m_s2(0))
    # All forces on the rope, the load, and the counterweight add up to naught.
    steps = 20_000
    width = PAGE.top_km / steps
    pulled = sum(
        PAGE.density * foot * engine.area_ratio(PAGE, h) * engine.pull_m_s2(h) * 1000 * width
        for h in ((k + 0.5) * width for k in range(steps))
    )
    held = -shown.counter_kg * engine.pull_m_s2(PAGE.top_km)
    assert pulled + 1000 * engine.pull_m_s2(0) == pytest.approx(held, rel=1e-5)


def test_the_weakest_heaviest_rope_still_has_figures():
    worst = engine.figures(engine.Rope(2.0, 8000.0, 3.0, 20.0, 143_000.0, 0.0))
    assert math.isfinite(worst.rope_kg) and math.isfinite(worst.middle_m) and worst.earths > 1


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"strength_gpa": 1.9}, "2 to 150 GPa"),
        ({"density": 8001.0}, "900 to 8000"),
        ({"margin": 0.9}, "1 to 3"),
        ({"load_t": math.nan}, "0.1 to 20 t"),
        ({"top_km": 35_786.0}, "40 000 to 143 000"),
        ({"place_km": 100_001.0}, "between the ground"),
        ({"place_km": -1.0}, "between the ground"),
    ],
)
def test_refuses_what_is_out_of_bounds(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_refuses_a_height_off_the_rope():
    for km in (-1.0, 143_800.0, math.nan):
        with pytest.raises(ValueError, match="the height is"):
            engine.pull_m_s2(km)


def test_the_checks_hold_and_say_what_they_say():
    held = {result.key: result for result in results("spaceelevator")}
    assert list(held) == ["steel", "even", "cable", "counter", "hanging", "cabin"]
    assert all(result.deviation <= result.tolerance for result in held.values())
    assert f"{held['even'].measured:.0f}" == "383"
    assert f"{held['cable'].measured / 1000:.1f}" == "97.4" and f"{held['counter'].measured / 1000:.1f}" == "51.9"
    # Aravind's ratio is one of cross-sections; and his Earth, 6370 km and 7.27e-5 a second, makes the counterweight's 1.6 %.
    assert f"{held['counter'].deviation:.1%}" == "1.6%"
    radius, turn, end, stress = 6.37e6, 7.27e-5, 1e8, 50e9
    work = engine.GM * (1 / radius - 1 / end) - turn**2 * (end**2 - radius**2) / 2
    load = 1000 * (engine.GM / radius**2 - turn**2 * radius)
    weight = load * math.exp(1500 * work / stress) / (turn**2 * end - engine.GM / end**2)
    assert weight == pytest.approx(52_700, rel=1e-3)
    assert f"{held['hanging'].expected:.0f}" == "2313" and f"{held['cabin'].expected:.3f}" == "0.885"


#: What the engine does not take: the space station's height and the Moon's distance, km.
ISS_KM, MOON_KM = 400.0, 384_400.0


def _words(language: str) -> dict:
    path = Path(__file__).parents[3] / f"frontend/src/shared/i18n/locales/exhibits/spaceelevator/{language}.json"
    return json.loads(path.read_text(encoding="utf-8"))["experiments"]


@pytest.mark.parametrize(
    ("language", "mark", "gap"),
    [
        ("de-CH", ".", " "),
        ("en", ".", ","),
        ("es", ",", " "),
        ("fr", ",", " "),
        ("it", ",", " "),
        ("hu", ",", " "),
        ("zh", ".", " "),
    ],
)
def test_the_page_s_sentences_say_the_engine_s_figures(language: str, mark: str, gap: str):
    words, cases = _words(language)["spaceelevator"], _words(language)["checks"]["cases"]["spaceelevator"]

    def states(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert figure.replace(".", mark).replace("_", gap) in text, (figure, text)

    states(words["at"]["rope"], "100_000 km")
    states(words["at"]["you"], "35_786 km")
    assert 0.24 < 100_000 / MOON_KM < 0.27
    states(words["chart"]["caption"], "143_781 km")
    states(words["play"]["place_hint"], f"{ISS_KM:.0f} km", "35_786 km")
    states(words["play"]["strength_hint"], "100 kg")
    assert pytest.approx(100, rel=0.03) == 1e9 * 1e-6 / engine.G0
    states(words["sweet"]["hangs"], "35_786 km")
    states(words["sweet"]["carries"], "1.7 · 10³³", "2.58" if language == "zh" else "258", "4.3")
    states(words["sweet"]["answer"], "300 km/h", "5", "100_000 km")
    states(words["model"]["pull"], "35_786 km")
    states(words["model"]["to_geostation"], "35_786 km")
    states(words["model"]["even"], "4938 km")
    states(words["model"]["materials"], "5 GPa", "3.6 GPa", "130 GPa", "383 GPa", "75", "65 km", "2007")
    states(words["model"]["measured"], "2018", "43 GPa", "1300 kg/m³", "0.76 mm", "3.3 mm", "762 t")
    states(words["model"]["cabin"], "400 km", "88")
    states(words["computed"]["mass"], str(engine.PANELS))
    states(words["computed"]["even"], str(engine.HALVINGS))
    states(cases["counter"]["why"], "1.6")
    states(cases["hanging"]["step"], "1300 kg/m³", "21.5 GPa", "43 GPa", "2313 km")
    states(cases["cabin"]["step"], "9.798", "0.034", "9.764", "8.676", "0.036", "8.640", "0.885")


def test_the_cabin_s_step_adds_up():
    for km, gravity, flung, left in ((0.0, "9.798", "0.034", "9.764"), (400.0, "8.676", "0.036", "8.640")):
        r = engine.RADIUS_M + 1000 * km
        assert f"{engine.GM / r**2:.3f}" == gravity and f"{engine.OMEGA**2 * r:.3f}" == flung
        assert f"{engine.pull_m_s2(km):.3f}" == left
