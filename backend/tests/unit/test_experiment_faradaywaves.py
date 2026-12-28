"""Faraday's waves (the page ``faradaywaves``): the figures its texts state, the first-order reckoning against the Mathieu equation stepped
through and against the full theory of deep oil, the measured thresholds, what feeds a ripple, the refusals and the check cases."""

import cmath
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import faradaywaves as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments.faraday_wave import (
    G0,
    LIQUIDS,
    READ_OFF,
    REST,
    Setup,
    dish,
    figures,
    free_hz,
    gain,
    pattern,
    ripple,
    swell,
    threshold_g,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/faradaywaves"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()


def _one_shake(s: Setup, height: float, speed: float, steps: int = 2000) -> tuple[float, float]:
    """The damped Mathieu equation over one shake, by classical Runge-Kutta."""
    shown = figures(s)
    k, omega = 2000 * math.pi / shown.wave_mm, math.pi * s.hz
    pump = s.shake_g * G0 * k * math.tanh(k * s.depth_mm / 1000)
    dt = 1 / s.hz / steps

    def pull(t: float, z: float, v: float) -> float:
        return -2 * shown.damping_s * v - (omega**2 + pump * math.cos(2 * omega * t)) * z

    z, v = height, speed
    for i in range(steps):
        t = i * dt
        k1, l1 = v, pull(t, z, v)
        k2, l2 = v + dt / 2 * l1, pull(t + dt / 2, z + dt / 2 * k1, v + dt / 2 * l1)
        k3, l3 = v + dt / 2 * l2, pull(t + dt / 2, z + dt / 2 * k2, v + dt / 2 * l2)
        k4, l4 = v + dt * l3, pull(t + dt, z + dt * k3, v + dt * l3)
        z += dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        v += dt / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
    return z, v


def _multiplier(s: Setup) -> float:
    """By how much one shake multiplies the ripple that grows, with its sign (Floquet)."""
    a, b = _one_shake(s, 1.0, 0.0), _one_shake(s, 0.0, 1.0)
    half, product = (a[0] + b[1]) / 2, a[0] * b[1] - a[1] * b[0]
    return half + math.copysign(math.sqrt(half**2 - product), half)


def _full_threshold_g(liquid: str, hz: float) -> tuple[float, float]:
    """The threshold, g, and the ripple's length, mm, by the full linear theory of a deep viscous liquid (its ``√(ε + iω)`` not expanded),
    with the swings at one and three halves of the beat."""
    viscosity, tension = LIQUIDS[liquid]
    omega = math.pi * hz
    best = (math.inf, 0.0)
    for k in range(100, 3000, 4):
        eps = viscosity * k * k / omega
        own = (G0 * k + tension * k**3) / omega**2
        one, three = (own + (2 * eps + 1j * n) ** 2 - 4 * eps**1.5 * cmath.sqrt(eps + 1j * n) for n in (1, 3))
        q = abs(one)
        for _ in range(100):
            q = (q + abs(one - q * q / three)) / 2
        best = min(best, (2 * q * omega**2 / k / G0, 2000 * math.pi / k))
    return best


def test_the_pages_start() -> None:
    assert (PAGE.liquid, PAGE.hz, PAGE.depth_mm, PAGE.shake_g) == ("water", 60, 3, 0.5)
    shown = figures(PAGE)
    assert (shown.ripple_hz, shown.pattern) == (30, "squares")
    assert f"{shown.wave_mm:.1f} {shown.threshold_g:.2f} {shown.stroke_mm:.2f}" == "8.5 0.13 0.03"
    assert shown.double_shakes is not None
    assert f"{shown.double_shakes:.0f} {shown.growth_s:.2f} {shown.damping_s:.2f}" == "12 3.44 1.24"
    # From the trembling to full height, in shakes and in seconds of the real dish.
    full = math.log(1 / REST) / shown.growth_s
    assert f"{full * PAGE.hz:.0f} {full:.1f}" == "52 0.9"
    assert REST == 1 / 20
    assert f"{G0:.2f}" == "9.81"


def test_a_faster_beat_makes_finer_ripples() -> None:
    waves = [figures(replace(PAGE, hz=hz)).wave_mm for hz in (20, 60, 100)]
    assert [f"{w:.1f}" for w in waves] == ["20.0", "8.5", "5.9"]
    for hz in (20, 60, 100):
        assert free_hz("water", figures(replace(PAGE, hz=hz)).wave_mm, 3) == pytest.approx(hz / 2)


def test_a_thin_layer_holds_the_ripples_back() -> None:
    slow = {depth: threshold_g("water", 20, depth) for depth in (2, 10)}
    assert f"{slow[2]:.2f} {slow[10]:.3f}" == "0.17 0.015"
    assert 10 < slow[2] / slow[10] < 12
    # At a hundred shakes a second the ripples are short and hardly feel the bottom.
    assert threshold_g("water", 100, 2) / threshold_g("water", 100, 10) < 1.25


def test_oil_must_be_shaken_harder() -> None:
    assert (
        f"{threshold_g('water', 60, 3):.2f} {threshold_g('thin', 60, 3):.2f} {threshold_g('thick', 60, 3):.1f}"
        == "0.13 1.37 3.5"
    )
    assert figures(Setup("thin", shake_g=0.5)).growth_s < 0


def test_the_measured_threshold_within_five_per_cent() -> None:
    for hz, measured in READ_OFF:
        assert threshold_g("thin", hz, 3) == pytest.approx(measured, rel=0.05)


@pytest.mark.parametrize(("liquid", "off"), [("thin", 0.03), ("thick", 0.085)])
def test_the_expansion_against_the_full_theory_of_deep_oil(liquid: str, off: float) -> None:
    for hz in (20, 60, 100):
        limit, wave = _full_threshold_g(liquid, hz)
        assert threshold_g(liquid, hz, 10) == pytest.approx(limit, rel=off)
        assert figures(Setup(liquid, hz, 10)).wave_mm == pytest.approx(wave, rel=0.015)


@pytest.mark.parametrize(
    "s", [PAGE, replace(PAGE, shake_g=0.2), replace(PAGE, shake_g=1.0), Setup("thin", shake_g=2.0)]
)
def test_the_mathieu_equation_turns_the_ripple_over_with_every_shake(s: Setup) -> None:
    """Nothing about half the beat is put in: the growing solution comes back upside down after one shake, so it takes two to swing."""
    turned = _multiplier(s)
    assert turned < -1
    assert math.log(-turned) * s.hz == pytest.approx(figures(s).growth_s, rel=0.03)


def test_below_the_threshold_the_ripple_fades_in_the_equation_too() -> None:
    limit = threshold_g("water", 60, 3)
    assert (
        abs(_multiplier(replace(PAGE, shake_g=0.97 * limit)))
        < 1
        < abs(_multiplier(replace(PAGE, shake_g=1.03 * limit)))
    )


def test_the_ripple_swings_once_in_two_shakes() -> None:
    for shakes in (0.0, 0.3, 1.7):
        assert dish(shakes + 1) == pytest.approx(dish(shakes))
        assert ripple(0.5, shakes + 1) == pytest.approx(-ripple(0.5, shakes))
        assert ripple(0.5, shakes + 2) == pytest.approx(ripple(0.5, shakes))
    # Flat as the dish goes up through its middle; the dish starts at its lowest.
    assert dish(0) == -1
    assert ripple(0.5, 0.25) == pytest.approx(0, abs=1e-12)
    assert dish(0.25) == pytest.approx(0, abs=1e-12)


def test_only_at_half_the_beat_is_the_ripple_fed() -> None:
    steps = 1200

    def mean(share: float, shakes: int) -> float:
        return sum(gain(share, shakes * i / steps) for i in range(steps)) / steps

    assert min(gain(0.5, 2 * i / steps) for i in range(steps)) > -1e-12
    assert mean(0.5, 2) == pytest.approx(0.5)
    for share, shakes in ((1.0, 2), (0.25, 4), (1.5, 2), (1 / 3, 3)):
        assert mean(share, shakes) == pytest.approx(0, abs=1e-9)


def test_the_height_runs_between_the_trembling_and_the_pages_stop() -> None:
    growth = figures(PAGE).growth_s
    assert swell(PAGE, growth, REST, 0) == pytest.approx(REST)
    assert swell(PAGE, growth, REST, 12.0877) == pytest.approx(2 * REST, rel=1e-3)
    assert swell(PAGE, growth, REST, 1000) == 1
    assert swell(PAGE, -growth, 1, 1000) == pytest.approx(REST)


def test_the_patterns_seen() -> None:
    assert [pattern("thin", hz) for hz in (20, 40, 80)] == ["hexagons", "squares", "squares"]
    assert [pattern("thick", hz) for hz in (20, 40, 80)] == ["hexagons", "squares", "stripes"]
    assert {pattern("water", hz) for hz in (20, 40, 80)} == {"squares"}


@pytest.mark.parametrize(
    "change",
    [{"liquid": "milk"}, {"hz": 19.0}, {"hz": 101.0}, {"depth_mm": 1.9}, {"shake_g": 0.04}, {"shake_g": math.nan}],
)
def test_refuses_what_the_page_cannot_set(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)


@pytest.mark.parametrize(("height", "shakes"), [(0.0, 1.0), (1.1, 1.0), (0.5, -1.0), (0.5, math.nan)])
def test_refuses_a_height_or_time_out_of_bounds(height: float, shakes: float) -> None:
    with pytest.raises(ValueError, match="height must be"):
        swell(PAGE, 1.0, height, shakes)


def test_the_check_cases_hold() -> None:
    held = {r.key: r for r in results("faradaywaves")}
    assert set(held) == {case.key for case in checks.CASES}
    for r in held.values():
        assert r.deviation <= r.tolerance, r.key
    shown = {key: r.measured for key, r in held.items()}
    assert f"{shown['half']:.1f} {shown['reckoned']:.1f} {shown['slowest']:.1f}" == "15.5 20.9 17.1"
    assert f"{shown['oil']:.2f} {shown['growth']:.2f} {shown['fed']:.2f}" == "1.37 3.44 0.50"


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["faradaywaves"]

    def plain(part: str) -> str:
        text = json.dumps(words[part], ensure_ascii=False).replace("\u00a0", " ")
        return text.replace(",", ".") if code in ("es", "fr", "it", "hu") else text

    for figure in ("8.5 ", "0.13 g", "0.03 ", "20.0 ", "5.9 ", "0.17 g", "0.015 g", "1.37 g", "3.5 g", "15.5", "20.8"):
        assert figure in plain("model"), figure
    for figure in ("5 %", "8 %"):
        assert figure.replace(" ", "") in plain("computed").replace(" ", ""), figure
