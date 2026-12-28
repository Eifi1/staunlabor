"""Why the hare does not sink in: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import snowshoe as checks
from staunlabor.domain.experiments import snowshoe_figures
from staunlabor.domain.experiments import snowshoe_pressure as engine

PAGE = engine.Walk()
#: What the page says of 17 kPa and 3.5 kPa (Wikipedia), and of the coyote's load over the hare's (Murray and Boutin).
SHOES, SNOWSHOES = 17.0, 3.5
COYOTE_OVER_HARE = (5.8, 8.1)
#: What the sources count and measure: new snow and ice, kg/m³ (Shenvi and others 2022), Gold's readings and their spread (1956), and the
#: tracks of Sullender's table 2.1.
NEW_SNOW, ICE = (70, 150), 917
READINGS, SPREAD = 2000, "thousandfold"
TRACKS = {"coyote": 185, "wolf": 130, "moose": 150}
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/snowshoe/en.json"


def test_the_page_starts_with_a_person_25_cm_down_and_the_hare_on_top():
    assert engine.Walk("person", 1.0, 150.0, 60.0) == PAGE
    f = snowshoe_figures(PAGE)
    assert f"{f.sink_cm:.0f} {f.carries:.0f} {f.load:.0f}" == "25 257 173" and f.hare_cm == 0
    assert f"{engine.carries(engine.HARE):.0f}" == "121"


def test_on_snowshoes_three_centimetres_are_enough():
    assert f"{SHOES / SNOWSHOES:.1f}" == f"{engine.SNOWSHOES}" == "4.9"
    f = engine.figures(replace(PAGE, sole=engine.SNOWSHOES))
    assert f"{f.sink_cm:.0f} {f.carries:.0f} {f.load:.0f} {f.kpa:.1f}" == "3 158 35 3.5"


def test_in_new_snow_the_hare_sinks_too():
    f = engine.figures(replace(PAGE, density=100.0))
    assert f"{f.strength:.1f} {f.hare_cm:.0f}" == "18.6 10" and f.strength < engine.HARE


def test_the_hares_load_is_the_coyotes_over_what_the_study_found():
    low, high = (engine.LOADS["coyote"] / times for times in reversed(COYOTE_OVER_HARE))
    assert f"{low:.0f} {high:.0f}" == "20 28" and low < engine.HARE < high


def test_twice_as_dense_snow_carries_15_times_as_much_and_twice_the_load_needs_1_19_times_the_density():
    assert f"{engine.strength(400.0) / engine.strength(200.0):.0f}" == "15"
    for load in (100.0, 173.0, 325.0):
        assert f"{engine.carries(2 * load) / engine.carries(load):.2f}" == "1.19"


def test_the_strength_grows_without_a_jump_and_carries_turns_it_round():
    densities = [50.0 + k for k in range(351)]
    values = [engine.strength(d) for d in densities]
    assert all(0 < b / a - 1 < 0.07 for a, b in pairwise(values))
    for density, value in zip(densities, values, strict=True):
        assert engine.carries(value) == pytest.approx(density, rel=1e-12)
    # The page's own piece between Gold's two: its power, and both its ends.
    between = math.log(engine.strength(180.0) / engine.strength(160.0)) / math.log(180 / 160)
    assert f"{between:.2f}" == "2.55"
    assert engine.strength(150.0) == pytest.approx(6.67 * math.exp(1.536))
    assert engine.strength(200.0) == pytest.approx(3.55e4 * 0.2**3.92)


def test_no_snow_is_lost_under_the_sole():
    for walker in engine.LOADS:
        for density in (60.0, 150.0, 220.0, 400.0):
            f = engine.figures(replace(PAGE, walker=walker, density=density))
            left = PAGE.depth_cm - f.sink_cm
            dense = density * PAGE.depth_cm / left
            assert engine.strength(dense) >= f.load * (1 - 1e-12)
            assert f.sink_cm == 0 or engine.strength(dense) == pytest.approx(f.load, rel=1e-9)


def test_soles_as_large_as_needed_keep_the_walker_on_top():
    needed = engine.figures(PAGE).sole_needed
    assert f"{needed:.1f}" == "5.6"
    assert engine.figures(replace(PAGE, sole=needed * 1.0001)).sink_cm == 0
    assert engine.figures(replace(PAGE, sole=needed * 0.999)).sink_cm > 0


def test_the_lightest_load_is_carried_by_any_snow():
    f = engine.figures(engine.Walk("lynx", 6.0, 60.0, 60.0))
    assert f.carries == 0 and f.sink_cm == 0


def test_the_moose_presses_3_7_times_as_hard_and_sinks_35_cm():
    f = engine.figures(replace(PAGE, walker="moose"))
    assert f"{f.sink_cm:.0f} {f.load / engine.LOADS['person']:.1f}" == "35 3.7"


def test_on_one_leg_the_person_would_sink_31_cm():
    assert f"{engine.sink_cm(2 * engine.LOADS['person'], 150.0, 60.0):.0f}" == "31"


def test_a_stiletto_heel_presses_13_5_times_as_hard_as_an_elephant():
    assert engine.HEAVY_KPA == {"elephant": 240.0, "stiletto": 3250.0}
    assert f"{engine.HEAVY_KPA['stiletto'] / engine.HEAVY_KPA['elephant']:.1f}" == "13.5"


def test_the_ladder_of_pressures_climbs_as_drawn():
    ladder = [engine.HARE, engine.LOADS["person"] / engine.SNOWSHOES]
    ladder += [engine.LOADS[who] for who in ("coyote", "person", "wolf", "deer", "moose")]
    kpa = [engine.KPA * load for load in ladder] + list(engine.HEAVY_KPA.values())
    assert kpa == sorted(kpa) and kpa[0] > 1 and kpa[-1] < 10_000


def test_the_model_beside_the_measured_animals():
    model = {animal: engine.carries(engine.LOADS[animal]) for animal in engine.MEASURED}
    assert {animal: round(value) for animal, value in model.items()} == {
        "coyote": 252,
        "wolf": 260,
        "caribou": 263,
        "deer": 335,
        "moose": 360,
    }
    off = {animal: round(100 * (model[animal] / value - 1)) for animal, (value, _, _) in engine.MEASURED.items()}
    assert off == {"coyote": 15, "wolf": -4, "caribou": -27, "deer": 12, "moose": -12}
    # The wolf and the deer lie within the measurement's range, the other three outside.
    assert {a for a, (_, low, high) in engine.MEASURED.items() if low <= model[a] <= high} == {"wolf", "deer"}
    # All of them on the comparison's axis.
    assert all(150 < value < 460 for row in engine.MEASURED.values() for value in row)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"walker": "yeti"}, "nobody of that name"),
        ({"sole": 0.9}, "1 to 6 times"),
        ({"sole": math.nan}, "1 to 6 times"),
        ({"density": 401.0}, "50 to 400 kg"),
        ({"depth_cm": 9.0}, "10 to 100 cm"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_what_the_check_cases_say_in_words():
    spelt = [f"{c.expected():.{d}f}" for c, d in zip(checks.CASES, (0, 1, 0, 0, 0, 1), strict=True)]
    assert spelt == ["317", "18.6", "220", "270", "410", "25.0"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    f = engine.figures(PAGE)
    assert f"{f.load:.1f} {f.carries:.1f} {60 * 150 / f.carries:.1f}" == "173.4 257.3 35.0"


def test_the_page_quotes_the_sources_counts():
    said = json.loads(WORDS.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]
    page, cases = said["snowshoe"], said["checks"]["cases"]["snowshoe"]
    assert f"about {NEW_SNOW[0]} to {NEW_SNOW[1]} kg a cubic metre, pure ice {ICE}" in page["play"]["density_hint"]
    assert f"about {READINGS} measurements" in page["model"]["strength_intro"] and SPREAD in page["computed"]["scatter"]
    assert "{} to {} times".format(*COYOTE_OVER_HARE) in page["computed"]["sources"]
    assert all(f"{count} real tracks" in cases[animal]["why"] for animal, count in TRACKS.items())
