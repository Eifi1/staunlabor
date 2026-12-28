"""Current runs on the outside: the engine's laws, and every figure the page states."""

from __future__ import annotations

import cmath
import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.skin_effect import (
    HOLE_PCT,
    LAYERS,
    METALS,
    MU_0,
    HollowwireFigures,
    Setup,
    curve,
    figures,
    layers,
    march,
    skin_m,
    steady_share,
    times_direct,
)

PAGE = Setup()


def at(**change: float | str) -> HollowwireFigures:
    return figures(replace(PAGE, **change))  # type: ignore[arg-type]


def solid_at(area_m2: float, hz: float, resistivity: float) -> float:
    """The solid bar's resistance over its own with direct current, for any resistivity."""
    return times_direct(math.sqrt(area_m2 / math.pi) / math.sqrt(resistivity / (math.pi * hz * MU_0)), 0.0)


def test_the_page_starts_with_a_solid_bar_whose_middle_carries_a_third() -> None:
    now = figures(PAGE)
    assert (PAGE.diameter_mm, PAGE.frequency_hz, PAGE.hole_pct, PAGE.metal) == (50.0, 50.0, 0, "copper")
    assert round(now.skin_mm, 1) == 9.2
    assert round(100 * now.middle) == 32
    assert round(now.solid_times, 2) == 1.62
    assert now.hollow_share == 1.0


def test_a_hole_of_two_centimetres_takes_sixteen_per_cent_of_the_metal_and_lowers_the_resistance() -> None:
    now = at(hole_pct=40)
    assert now.saved == pytest.approx(0.16)
    assert round(100 * (now.hollow_share - 1)) == -4
    # With direct current the same hole costs a fifth.
    assert round(100 * (steady_share(40) - 1)) == 19
    # Drilled wider, the hole costs: 60 % takes 36 % of the metal for 5 % more, 80 % takes 64 % for 73 % more.
    assert round(100 * (at(hole_pct=60).hollow_share - 1)) == 5
    assert round(100 * (at(hole_pct=80).hollow_share - 1)) == 73


def test_the_best_hole_leaves_a_wall_of_about_one_and_a_half_skin_depths() -> None:
    shares = curve(PAGE)
    best = shares.index(min(shares))
    assert best == 41
    assert 25 * (1 - best / 100) == pytest.approx(15, abs=0.3)
    assert 25 * (1 - best / 100) / figures(PAGE).skin_mm == pytest.approx(1.6, abs=0.05)
    # In a flat wall it is π/2 skin depths, and 8 % less than a very thick bar.
    flat = [
        (math.sinh(2 * b) + math.sin(2 * b)) / (math.cosh(2 * b) - math.cos(2 * b)) for b in (1.4, math.pi / 2, 1.7)
    ]
    assert flat[1] < min(flat[0], flat[2])
    assert round(100 * (1 - flat[1])) == 8


def test_the_middle_lags_a_quarter_of_a_cycle_behind_the_whole_current() -> None:
    _, along, across = layers(PAGE, 0)[0]
    assert round(math.degrees(cmath.phase(complex(along, across)))) == -92
    # When the whole current is at its most, hardly anything flows in the middle.
    assert abs(along) < 0.02


def test_fast_currents_leave_the_middle_empty() -> None:
    hob = at(frequency_hz=25e3)
    assert round(hob.skin_mm, 2) == 0.41
    assert hob.middle == 0.0
    assert round(hob.solid_times) == 31
    # A tube with a wall of 2.5 mm, a fifth of the metal, is as good as the solid bar.
    assert at(frequency_hz=25e3, hole_pct=90).hollow_share == pytest.approx(1, abs=5e-4)
    assert round(1 - at(hole_pct=90).saved, 2) == 0.19
    assert round(1000 * at(frequency_hz=1e6).skin_mm) == 65
    # Four times the frequency, half the skin.
    assert at(frequency_hz=200.0).skin_mm == pytest.approx(at().skin_mm / 2)


def test_a_household_wire_is_used_to_its_middle() -> None:
    thin = at(diameter_mm=1.4)
    assert thin.middle > 0.9999
    assert thin.solid_times == pytest.approx(1, abs=1e-5)


def test_a_strand_of_a_tenth_of_a_millimetre_is_filled_at_the_hob_frequency() -> None:
    skin = skin_m(replace(PAGE, frequency_hz=25e3))
    assert times_direct(0.05e-3 / skin, 0.0) == pytest.approx(1, abs=1e-5)


def test_the_thick_bar_is_nearly_a_skin_deep_layer_with_direct_current() -> None:
    # R ≈ ρ/(π(D − δ)δ), within 1 % at 25 kHz.
    now = at(frequency_hz=25e3)
    rough = 50**2 / 4 / ((50 - now.skin_mm) * now.skin_mm)
    assert rough == pytest.approx(now.solid_times, rel=0.01)
    # That tube with the alternating current itself has 8.5 % more than the solid bar.
    radius = 25 / now.skin_mm
    assert times_direct(radius, radius - 1) / now.solid_times == pytest.approx(1.085, abs=0.001)


def test_the_handbook_bar_of_ten_square_centimetres() -> None:
    # At 60 Hz the handbook has 23 % more for copper than with direct current; the model at 20 °C has 32, at 75 °C 23 (4.04e-3 per kelvin).
    copper = METALS["copper"]
    assert round(100 * (solid_at(1e-3, 60, copper) - 1)) == 32
    assert round(100 * (solid_at(1e-3, 60, copper * (1 + 4.04e-3 * 55)) - 1)) == 23


def test_the_layers_carry_the_whole_current() -> None:
    # The surface is the last layer and has the amplitude 1; the layers climb.
    for hole in (0, 60, 95):
        shown = layers(PAGE, hole)
        assert len(shown) == LAYERS + 1
        assert shown[-1][0] == pytest.approx(1)
        assert math.hypot(*shown[-1][1:]) == pytest.approx(1)
        assert all(a[0] < b[0] for a, b in pairwise(shown))
    # Q is the sum of 2i·x·J over the section: checked by adding up strips.
    path = march(5.0, 2.0)
    strips = sum((b[0] - a[0]) * 1j * (a[0] * a[1] + b[0] * b[1]) for a, b in pairwise(path))
    assert abs(strips - path[-1][2]) < 1e-3 * abs(path[-1][2])


def test_direct_current_costs_the_metal_that_is_gone() -> None:
    assert steady_share(0) == 1
    assert steady_share(50) == pytest.approx(4 / 3)
    slow = curve(Setup(1.0, 1.0, 0, "aluminium"))
    assert len(slow) == HOLE_PCT[1] + 1
    assert all(share == pytest.approx(steady_share(pct), rel=1e-6) for pct, share in enumerate(slow))


def test_the_check_cases_hold() -> None:
    held = {r.key: r for r in results("hollowwire")}
    assert list(held) == ["depth", "solid", "bessel", "thin_tube", "best_wall", "slow"]
    assert all(abs(r.deviation) <= r.tolerance for r in held.values())
    assert [round(r.measured, 3) for r in held.values()] == [65.234, 1.752, 1.615, 1.875, 0.919, 1.333]


def test_the_engine_refuses_what_is_no_bar() -> None:
    with pytest.raises(ValueError, match="1 to 60"):
        Setup(diameter_mm=61.0)
    with pytest.raises(ValueError, match="1 to a million"):
        Setup(frequency_hz=math.nan)
    with pytest.raises(ValueError, match="whole number from 0 to 95"):
        Setup(hole_pct=96)
    with pytest.raises(ValueError, match="whole number"):
        Setup(hole_pct=True)
    with pytest.raises(ValueError, match="copper or aluminium"):
        Setup(metal="iron")
