"""Why ice is slippery (the page ``slipperyice``): the figures its texts state, the two frictions and where they meet, the ice that
yields before it melts, the push's way against small steps, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import slipperyice as checks
from staunlabor.domain.experiments import ice_friction as engine
from staunlabor.domain.experiments.ice_friction import Setup, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/slipperyice"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
SEVEN = Setup(temperature_c=-7.0)
FROZEN = Setup(temperature_c=-100.0)
SMALL = Setup(radius_mm=0.75, load_n=2.5)
LARGE = Setup(radius_mm=6.0, load_n=2.5)
#: The sliding speed of both papers' measurements over the temperature, m/s.
MEASURED_M_S = 0.38e-3
CORNERS = [Setup(*c) for c in itertools.product(engine.TEMPERATURE_C, engine.RADIUS_MM, engine.LOAD_N)]


def test_the_page_starts_with_the_steel_ball_at_minus_twenty() -> None:
    shown = figures(PAGE)
    assert (PAGE.temperature_c, PAGE.radius_mm, PAGE.load_n) == (-20.0, 2.4, 1.0)
    assert f"{shown.friction:.3f} {shown.ice_mm:.1f} {shown.glass_mm:.1f}" == "0.035 14.4 1.0"
    assert f"{shown.ice_s:.2f} {shown.glass_s:.2f}" == "0.29 0.02"
    assert shown.surface > shown.groove


def test_at_minus_seven_it_slides_eighteen_times_as_far_as_on_glass() -> None:
    shown = figures(SEVEN)
    assert f"{shown.friction:.3f} {shown.ice_mm:.1f}" == "0.028 18.5"
    assert round(shown.ice_mm / shown.glass_mm) == 18
    # The loose layer alone, which the texts compare with the measured 0.01.
    assert f"{shown.surface:.3f}" == "0.027"


def test_at_minus_a_hundred_ice_is_nearly_as_blunt_as_glass() -> None:
    shown = figures(FROZEN)
    assert f"{shown.friction:.2f} {shown.ice_mm:.1f}" == "0.44 1.2"
    # The top layer sixteen times as mobile at −7 °C.
    assert round(figures(SEVEN).mobility / shown.mobility) == 16


def test_each_ball_has_its_best_temperature_where_the_curves_meet() -> None:
    assert [f"{figures(s).best_c:.1f}" for s in (PAGE, SMALL, LARGE)] == ["-7.4", "-54.2", "-1.0"]
    for s in CORNERS:
        best = figures(s).best_c
        assert engine.TEMPERATURE_C[0] < best < engine.TEMPERATURE_C[1]
        there = figures(replace(s, temperature_c=best))
        assert there.surface == pytest.approx(there.groove, rel=1e-6)
        assert there.friction == pytest.approx(figures(s).best_friction, rel=1e-6)
        for away in (best - 0.1, best + 0.1):
            assert figures(replace(s, temperature_c=away)).friction > there.friction


def test_ice_yields_before_it_melts_but_for_the_last_degree_and_a_half() -> None:
    shown = figures(SEVEN)
    assert f"{shown.hardness_mpa:.0f} {shown.melting_mpa:.1f}" == "26 94.5"
    assert engine.hardness_mpa(-1.6) < engine.melting_mpa(-1.6)
    assert engine.hardness_mpa(-1.5) == engine.melting_mpa(-1.5)
    # Joly's skate: 47 MPa at −3.5 °C; at −30 °C it would take more than eight times as much.
    assert f"{466 * 0.101325:.0f}" == "47"
    assert 8 < engine.melting_mpa(-30) / (466 * 0.101325) < 9


def test_pressed_fast_ice_bears_more_than_it_takes_to_melt_it() -> None:
    """Liefferink and others' fit of the hardness over the temperature, °C, and the indentation speed, m/s (their equation A2)."""

    def hardness(c: float, speed: float) -> float:
        v = math.log(speed)
        fixed = 8.041e8 + 1.465e8 * v + 8.936e6 * v**2 + 1.792e5 * v**3
        return (fixed - c * (3.337e6 + 2.645e5 * v + 6.282e3 * v**2)) / 1e6

    # At the slow speed of the page's straight line it gives that line.
    assert hardness(-7.0, 3.8e-6) == pytest.approx(engine.hardness_mpa(-7.0), rel=0.03)
    # Pushed in at 0.4 mm/s, as under a ball sliding at 1 cm/s (4 per cent of it, by the paper), ice at −7 °C bears "far more".
    assert hardness(-7.0, 4e-4) > engine.melting_mpa(-7.0) > engine.hardness_mpa(-7.0)
    # The push is some 260 times as fast as the balls whose friction was measured.
    assert pytest.approx(260, abs=5) == engine.PUSH_M_S / MEASURED_M_S


def test_ice_carries_further_than_glass_at_every_setting() -> None:
    for s in CORNERS:
        shown = figures(s)
        assert shown.friction < engine.GLASS_FRICTION
        assert shown.glass_mm < shown.ice_mm < 22
        # The groove is narrower than the ball.
        assert shown.width_mm < 2 * s.radius_mm


def test_the_status_line_has_a_setting_for_each_of_its_ends() -> None:
    # The page calls it the best where the friction is within 2 per cent of the least.
    near = {t: figures(replace(PAGE, temperature_c=t)) for t in (-20.0, -7.0, -1.0)}
    assert [f.friction < 1.02 * f.best_friction for f in near.values()] == [False, True, False]
    assert near[-20.0].surface > near[-20.0].groove
    assert near[-1.0].groove > near[-1.0].surface
    assert f"{near[-1.0].width_mm:.2f} {near[-1.0].ice_mm:.1f}" == "0.43 13.3"


def test_the_way_agrees_with_small_steps() -> None:
    friction, dt = figures(PAGE).friction, 1e-6
    x, v, t = 0.0, engine.PUSH_M_S, 0.0
    while v > 0:
        x += v * dt
        v -= friction * engine.G_M_S2 * dt
        t += dt
    assert t == pytest.approx(engine.stop_s(friction), rel=1e-4)
    assert 1000 * x == pytest.approx(engine.way_mm(friction, 9), rel=1e-4)
    assert engine.way_mm(friction, 0) == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"temperature_c": 0.0}, "-100 to -0.3"),
        ({"temperature_c": math.nan}, "-100 to -0.3"),
        ({"radius_mm": 0.7}, "0.75 to 6"),
        ({"load_n": 2.6}, "1 to 2.5"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("slipperyice")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["groove", "way"]
    said = {"cold": "0.442", "best": "-7.402", "joly": "47.250", "yields": "-1.537", "groove": "0.132", "way": "14.405"}
    assert {key: f"{r.measured:.3f}" for key, r in held.items()} == said


#: What the page tells beside the check cases, verbatim.
TOLD = (
    # Weber and others.
    "is as low as μ = 0.01 at temperatures around −7 °C",
    "the temperature at which most skating rinks are kept to provide the fastest skating times",
    "activation energy of ΔE ≈ 11.5 kJ mol−1",
    # Liefferink and others.
    "The minimum friction for the model ice skate is found for T = −7.7 ± 2.3 °C with μ = 0.039 ± 0.003.",
    "ice remains highly slippery at speeds as low as 1 μm/s for −20 °C",
    "At a constant sliding speed vs of 0.38 mm/s",
    # Rosenberg.
    "That inference had to wait until 1886, when a young engineer named John Joly",
    "skating is possible in climates as cold as −30 °C",
    # Bore, Persson and Sveinsson.
    "even under modest motion of 1 millimeter with velocities above 0.1 m/s",
    "no consensus has been reached on why ice is so slippery",
)


def test_the_sources_have_the_numbers_the_page_tells() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources) + " ".join(TOLD)
    for said in (
        "0.01",
        "−7.7 ± 2.3",
        "0.039",
        "1 μm/s",
        "1886",
        "466",
        "−30 °C",
        "above 0.1 m/s",
        "no consensus",
        "0.38 mm/s",
        "3.8 μm/s",
    ):
        assert said in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["slipperyice"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    has(words["model"]["surface_says"], "0.44", "0.027", "16")
    has(words["model"]["measured"], "0.01", "0.027", "7.4", "7.7", "2.3", "0.039")
    has(words["model"]["melting_says"], "94.5", "26", "1.5")
    has(words["model"]["hardness"], "19.2", "3.8")
    has(words["trick"]["caption"], "3.8", "1.5")
    has(words["computed"]["way"], "0.1", "0.38", "260", "0.5")
    has(words["sweet"]["answer"], "18.5", "1.0", "1.2", "100")
    has(words["sweet"]["pressure"], "1886", "466", "47", "3.5", "30")
    has(words["sweet"]["debate"], "2026", "0.1", "20")
