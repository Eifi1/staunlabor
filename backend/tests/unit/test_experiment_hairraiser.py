"""The hair-raising ball (``van_de_graaff.py``, the page ``hairraiser``): the climb against small steps in time, its sparks, the pull on the
hair against the ball's energy, the figures the page's texts state, in seven languages, and what the engine refuses."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import hairraiser as checks
from staunlabor.domain.experiments import van_de_graaff as engine

PAGE = engine.Machine()
DAMP = replace(PAGE, leak_gohm=5.0)
DRY = replace(PAGE, leak_gohm=300.0)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hairraiser"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: Van de Graaff's first model, 1929 (Wikipedia, "Van de Graaff generator", §Initial development: "It achieved 80,000 volts").
FIRST_V = 80_000


def words(code: str) -> str:
    """All the page's words in one language, points for the decimal commas and plain spaces for the hard ones."""

    def texts(node: object) -> list[str]:
        return [t for v in node.values() for t in texts(v)] if isinstance(node, dict) else [str(node)]

    text = " ".join(texts(json.loads((WORDS / f"{code}.json").read_text(encoding="utf8")))).replace("\u00a0", " ")
    return re.sub(r"(\d),(\d)", r"\1.\2", text)


def stepped(machine: engine.Machine, kv: float, seconds: float, steps: int = 200_000) -> float:
    """``C·dU/dt = I − U/R`` in small steps, without sparks."""
    farad, ampere, ohm = engine.capacity_f(machine), engine.current_ua(machine) * 1e-6, machine.leak_gohm * 1e9
    volts, dt = kv * 1000, seconds / steps
    for _ in range(steps):
        volts += dt * (ampere - volts / ohm) / farad
    return volts / 1000


@pytest.mark.parametrize(("machine", "kv"), [(PAGE, 0.0), (DAMP, 90.0), (DRY, 10.0)])
def test_the_climb_is_the_equation_solved_in_small_steps(machine: engine.Machine, kv: float) -> None:
    after, sparks = engine.advance(machine, kv, 0.4)
    assert sparks == 0
    assert after == pytest.approx(stepped(machine, kv, 0.4), rel=1e-4)


def test_the_climb_does_not_care_how_the_time_is_cut() -> None:
    kv, sparks = 0.0, 0
    for _ in range(1000):
        kv, more = engine.advance(DRY, kv, 0.01)
        sparks += more
    whole, all_sparks = engine.advance(DRY, 0.0, 10.0)
    assert kv == pytest.approx(whole, rel=1e-9)
    assert sparks == all_sparks == 5


def test_a_spark_falls_at_the_airs_limit_and_empties_the_ball() -> None:
    period = engine.time_to_s(DRY, 450.0)
    assert period == pytest.approx(1.786, abs=0.001)
    assert engine.advance(DRY, 0.0, period * 0.999)[1] == 0
    after, sparks = engine.advance(DRY, 0.0, period * 1.001)
    assert sparks == 1
    assert after < 5
    assert engine.advance(DRY, 450.0, 0.0) == (0.0, 1)


def test_the_leak_forbids_the_spark_where_it_ends_the_climb_below() -> None:
    assert engine.figures(PAGE, 0.0).spark_s is None
    assert engine.advance(PAGE, 0.0, 1000.0) == (pytest.approx(100.0), 0)
    assert engine.time_to_s(PAGE, 100.0) is None
    # On the page's machine the spark begins above 90 GΩ, the slider's mark.
    assert engine.leak_kv(replace(PAGE, leak_gohm=90.0)) == pytest.approx(engine.spark_kv(PAGE))


def test_the_pull_on_all_the_hair_is_what_the_balls_energy_gives_for_a_larger_ball() -> None:
    def energy(radius_m: float) -> float:
        return 2 * math.pi * engine.EPSILON_0 * radius_m * 1e5**2

    for reach_m in (0.15, 0.25, 0.35):
        whole = (energy(reach_m + 1e-6) - energy(reach_m - 1e-6)) / 2e-6
        assert whole / engine.GRAVITY * 1000 == pytest.approx(engine.figures(PAGE, 100.0).coat_g, rel=1e-6)
    # The same, hair by hair: as many on the whole ball, each pulled by its lift times its weight.
    hairs = 4 * math.pi * 15**2 * 5
    weight_g = 1.32 * math.pi * 35e-4**2 * 20
    assert hairs * weight_g * engine.figures(PAGE, 100.0).lift == pytest.approx(engine.figures(PAGE, 100.0).coat_g)


def test_the_motor_gives_what_the_leak_and_the_ball_take() -> None:
    start = engine.figures(PAGE, 100.0)
    assert start.power_w == pytest.approx(100e3**2 / 20e9)
    assert start.drag_n * PAGE.speed_m_s == pytest.approx(start.power_w)


def test_the_figures_the_page_states() -> None:
    start = engine.figures(PAGE, 100.0)
    assert start.current_ua == pytest.approx(5.0)
    assert start.capacity_pf == pytest.approx(16.7, abs=0.05)
    assert start.full_kv == pytest.approx(100.0)
    assert start.spark_kv == pytest.approx(450.0)
    assert start.spoon_kv == pytest.approx(0.6, abs=0.005)
    assert 100 / start.spoon_kv == pytest.approx(167, abs=0.5)
    assert PAGE.charge_uc * engine.WIDTH_M * engine.SPOON_M == pytest.approx(0.01)
    assert start.power_w == pytest.approx(0.5)
    assert start.drag_n == pytest.approx(0.1)
    assert start.tau_s == pytest.approx(0.33, abs=0.005)
    assert engine.advance(PAGE, 0.0, 1.0)[0] == pytest.approx(95, abs=0.5)
    assert start.hair_kv == pytest.approx(50.3, abs=0.05)
    assert start.lift == pytest.approx(4, abs=0.1)
    assert engine.figures(replace(PAGE, hairs_cm2=200.0), 0.0).hair_kv == pytest.approx(318, abs=0.5)
    assert pytest.approx(26.6, abs=0.05) == engine.EPSILON_0 * engine.AIR_V_M * 1e6
    assert pytest.approx(0.07) == engine.HAIR_M * 1000
    assert pytest.approx(5) == engine.WIDTH_M * 100
    # Damp air: the hair lies; dry air: sparks.
    damp = engine.figures(DAMP, engine.figures(DAMP, 0.0).full_kv)
    assert damp.lift < 1
    assert engine.figures(DRY, 0.0).full_kv == pytest.approx(450.0)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    text = words(code)
    figures = "5 µA|16.7 pF|0.01 µC|0.6 kV|100 kV|450 kV|0.5 W|0.1 N|50 kV|318 kV|0.33 s|95 kV|20 GΩ|30 GΩ|150 kV|26.6|0.07 mm|5 cm"
    figures += "|22.24 pF|22.25 pF|6.64 µA|26.55 µC/m²|63.2 kV|50.3 kV|30 kV"
    for figure in figures.split("|"):
        number, _, unit = figure.partition(" ")
        assert re.search(rf"(?<![\d.]){re.escape(number)} ?{re.escape(unit)}", text), figure
    for number in ("167", "200", "1929"):
        assert number in text
    assert str(FIRST_V // 1000) in text


def test_a_hair_needs_more_the_denser_the_longer_and_the_larger_the_ball() -> None:
    base = engine.hair_kv(PAGE)
    assert engine.hair_kv(replace(PAGE, hairs_cm2=20.0)) == pytest.approx(2 * base)
    assert engine.hair_kv(replace(PAGE, hair_cm=5.0)) == pytest.approx(base / 2)
    assert engine.hair_kv(replace(PAGE, radius_cm=30.0)) == pytest.approx(2 * base)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case: checks.Case) -> None:
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * expected


@pytest.mark.parametrize(
    "change",
    [
        {"radius_cm": 9.0},
        {"speed_m_s": 11.0},
        {"charge_uc": 27.0},
        {"leak_gohm": math.nan},
        {"hairs_cm2": 0.0},
        {"hair_cm": 51.0},
    ],
)
def test_a_machine_outside_the_sliders_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)


def test_a_voltage_or_a_time_below_naught_is_refused() -> None:
    with pytest.raises(ValueError, match="voltage"):
        engine.advance(PAGE, -1.0, 1.0)
    with pytest.raises(ValueError, match="time"):
        engine.advance(PAGE, 0.0, -1.0)
