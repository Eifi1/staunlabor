"""The flour's engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: a kilogram of flour as a ball of 10.8 cm with 0.037 m²
and as ten thousand million grains with 79 m²; the 2160 times the surface and 4.7 million times the pace; the chosen
second for a millimetre, the milliseconds and the hours that follow; the measured times and how far the law is off them;
charcoal; timber; and the refusals.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dust_surface as engine
from staunlabor.domain.experiments import surface_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
#: The three flakes of straw, mm wide, read off Panahi's fig. 2 against the ruler beneath them.
FLAKES_MM = (1.6, 1.9, 1.6)
#: Dasappa's fig. 1: at this time some balls of 8 mm are burnt, others only to nine tenths, s.
STILL_BURNING_S = 270.0


def test_a_kilogram_of_flour_is_a_ball_of_10_8_cm_or_ten_thousand_million_grains():
    assert engine.Setup(grain_mm=0.05, mass_kg=1.0) == PAGE
    f = surface_figures(PAGE)
    assert f"{f.lump_mm / 10:.1f}" == "10.8" and f"{f.lump_area_m2:.3f}" == "0.037"
    # A little more than a sheet of paper of 18 by 20 cm.
    assert 1.0 < f.lump_area_m2 / (0.18 * 0.20) < 1.05
    assert 1.00e10 < f.grains < 1.02e10
    assert f"{f.area_m2:.0f}" == "79" and f"{f.more:.0f}" == "2163"
    # The grains together weigh what the ball weighs, and their surfaces add up.
    assert f.grains * math.pi / 6 * (0.05e-3) ** 3 * engine.FLOUR_KG_M3 == pytest.approx(1.0, rel=1e-12)
    assert f.grains * math.pi * (0.05e-3) ** 2 == pytest.approx(f.area_m2, rel=1e-12)
    assert f.area_m2 / f.lump_area_m2 == pytest.approx(f.more, rel=1e-12)


def test_half_the_diameter_is_twice_the_surface_and_a_quarter_of_the_time():
    whole, half = surface_figures(PAGE), surface_figures(engine.Setup(0.025))
    assert half.area_m2 == pytest.approx(2 * whole.area_m2)
    assert half.burn_s == pytest.approx(whole.burn_s / 4)
    # A long wire has four times its volume over its diameter: a hundredth as thick, a hundred times the surface.
    per_volume = [math.pi * d * 1.0 / (math.pi * d**2 / 4 * 1.0) for d in (2.0, 0.02)]
    assert per_volume[0] == pytest.approx(4 / 2.0) and per_volume[1] / per_volume[0] == pytest.approx(100)


def test_a_flour_grain_burns_for_2_5_ms_the_ball_for_3_2_hours():
    assert engine.GRAIN_S_MM2 == 1.0 and engine.burn_s(1.0) == 1.0
    f = surface_figures(PAGE)
    assert f.burn_s == pytest.approx(0.0025)
    assert f"{f.lump_s / 3600:.1f}" == "3.2"
    assert f"{f.faster / 1e6:.1f}" == "4.7" and f.faster == pytest.approx(f.more**2)
    # When the grains are gone, the ball has lost less than a millionth.
    assert 0 < 1 - f.lump_left < 1e-6


def test_what_is_left_falls_with_the_shrinking_grain():
    assert engine.mass_left(2.0, 0.0) == 1.0 and engine.mass_left(2.0, 4.0) == 0.0 == engine.mass_left(2.0, 9.0)
    # Three quarters of the time gone: half the diameter, an eighth of the mass.
    assert engine.mass_left(2.0, 3.0) == pytest.approx(1 / 8)
    # Stepped: a grain that loses mass as fast as its diameter lets the air in, dm/dt ∝ -d, comes to the same.
    mass, steps = 1.0, 20_000
    for _ in range(steps // 2):
        mass -= 1.5 * mass ** (1 / 3) / steps
    assert mass == pytest.approx(engine.mass_left(1.0, 0.5), rel=1e-3)


def test_the_law_is_near_the_cellulose_s_flame_and_near_straw_of_the_same_mass_but_not_of_the_same_width():
    times = [s for _, s in engine.CELLULOSE]
    assert f"{1000 * min(times):.2f} {1000 * max(times):.2f}" == "0.85 1.63"
    assert f"{1000 * sum(times) / 4:.1f}" == "1.1" and f"{1000 * engine.burn_s(0.031):.2f}" == "0.96"
    # The straw as balls of flour of the same mass.
    for (mm, _), mg in zip(engine.STRAW, (0.075, 0.067, 0.122), strict=True):
        assert engine.ball_mm(mg * 1e-6) == pytest.approx(mm, abs=0.0006)
    assert [f"{1000 * engine.burn_s(mm):.0f}" for mm, _ in engine.STRAW] == ["208", "193", "287"]
    assert [f"{1000 * s:.0f}" for _, s in engine.STRAW] == ["190", "190", "235"]
    # Good to a factor of two: the straw within a quarter, the slowest cellulose 1.7 times the law.
    assert all(1.0 < engine.burn_s(mm) / s < 1.25 for mm, s in engine.STRAW)
    assert 1.6 < max(times) / engine.burn_s(0.031) < 2
    # The flakes are three to four times as wide as those grains; by their width the law is over ten times too long.
    for wide, (mm, s) in zip(FLAKES_MM, engine.STRAW, strict=True):
        assert 2.9 < wide / mm < 4.4 and engine.burn_s(wide) > 10 * s


def test_charcoal_needs_no_chosen_constant_and_comes_within_a_sixth():
    assert f"{engine.coal_s(8.0):.0f}" == "204" and engine.COAL == ((8.0, 240.0),)
    assert 0.83 < engine.coal_s(8.0) / 240 < 0.86
    assert engine.COAL[0][1] < STILL_BURNING_S == 270
    # The legend's two properties of the hot gas: 1.7·10⁻⁴ m²/s and 0.35 kg/m³.
    diffusion_m2_s = engine.DIFFUSION[0] * engine.FILM_K ** engine.DIFFUSION[1] / 1e4
    assert f"{1e4 * diffusion_m2_s:.1f}" == "1.7"
    gas_kg_m3 = engine.PRESSURE_PA * engine.AIR_KG_MOL / (engine.GAS_J_MOL_K * engine.FILM_K)
    assert f"{gas_kg_m3:.2f}" == "0.35"
    assert f"{engine.coal_s(1.0):.1f}" == "3.2"
    assert pytest.approx(16 / 12) == engine.OXYGEN_PER_CARBON
    # Below a millimetre the law does not hold, and the page says nothing.
    assert surface_figures(engine.Setup(1.0)).coal_s is not None and surface_figures(engine.Setup(0.99)).coal_s is None


def test_timber_in_a_building_on_fire_is_through_sooner_than_the_law_says():
    # 0.65 mm a minute from outside in (Eurocode 5): the kilogram's ball in 83 minutes.
    minutes = surface_figures(PAGE).lump_mm / 2 / 0.65
    assert f"{minutes:.0f}" == "83" and minutes * 60 < surface_figures(PAGE).lump_s


def test_the_largest_grain_is_still_a_whole_one_of_the_least_flour():
    f = surface_figures(engine.Setup(engine.GRAIN_MM[1], engine.MASS_KG[0]))
    assert 1 < f.grains < 1.02 and 0 < f.lump_left < 0.01


@pytest.mark.parametrize("grain", [0.0, 0.009, 50.1, math.nan, math.inf])
def test_a_grain_too_small_or_too_big_is_refused(grain: float):
    with pytest.raises(ValueError, match=r"0\.01 to 50 mm"):
        engine.Setup(grain_mm=grain)


@pytest.mark.parametrize("mass", [0.0, 0.09, 50.1, math.nan])
def test_too_little_or_too_much_flour_is_refused(mass: float):
    with pytest.raises(ValueError, match=r"0\.1 to 50 kg"):
        engine.Setup(mass_kg=mass)


def test_the_checks_hold_and_miss_by_what_their_words_say():
    by_key = {r.key: r for r in results("surface")}
    assert list(by_key) == ["grains", "ball", "square", "cellulose", "straw", "charcoal"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['ball'].measured:.4f}" == "0.0484"
    assert f"{engine.ball_mm(1.51):.0f}" == "124" and f"{by_key['square'].expected / 1e6:.2f}" == "6.16"
    assert f"{100 * by_key['cellulose'].deviation:.0f}" == "11"
    assert f"{100 * by_key['straw'].deviation:.0f}" == "12"
    assert f"{1000 * by_key['straw'].expected:.0f} {1000 * by_key['straw'].measured:.0f}" == "205 230"
    assert f"{by_key['straw'].setting['grain_mm']:.2f}" == "0.48"
    assert f"{100 * by_key['charcoal'].deviation:.0f}" == "15"
