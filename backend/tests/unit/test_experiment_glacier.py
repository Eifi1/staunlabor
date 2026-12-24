"""The glacier flows (``glacier_flow.py``): Glen's law, the half-round valley and the
sliding, and every number the page's sentences state."""

import math
from dataclasses import replace

import pytest

from staunlabor.domain.experiments import glacier_flow as m

START = m.Glacier()
YEAR_S = 365.25 * 86_400


def surface(g: m.Glacier) -> float:
    return m.figures(g).surface_m_a


def test_the_page_starts_as_the_aletsch_below_the_konkordiaplatz() -> None:
    f = m.figures(START)
    assert (START.thickness_m, START.slope_deg, START.slide_share, START.valley) == (800, 2.7, 0.28, True)
    assert round(f.surface_m_a) == 205 and round(f.slide_m_a) == 57 and round(f.creep_m_a) == 147
    assert round(f.bed_kpa) == 170 and round(f.bed_pa_s / 1e12, 1) == 7.3
    assert (round(f.bed_kpa, 1), round(f.creep_m_a, 1), round(f.surface_m_a, 1)) == (169.5, 147.4, 204.7)
    assert 5 * f.surface_m_a == pytest.approx(1000, rel=0.03), "a kilometre in five years"
    assert f.day_cm == pytest.approx(100 * f.surface_m_a / 365.25)
    assert f.km_years == pytest.approx(1000 / f.surface_m_a)
    assert round(surface(replace(START, slope_deg=3.2))) == 341
    assert 1.5 * f.bed_kpa < m.MOST_KPA < m.figures(replace(START, valley=False)).bed_kpa


def test_pushed_twice_as_hard_ice_shears_eight_times_as_fast() -> None:
    a = m.rate_factor(0.0)
    shear = [2 * a * (kpa * 1000) ** 3 * YEAR_S for kpa in (100, 200)]
    assert [round(100 * s) for s in shear] == [15, 121]
    assert shear[1] / shear[0] == pytest.approx(8)


def test_the_speed_adds_up_the_shearing_of_every_layer() -> None:
    a = m.rate_factor(START.temperature_c)
    steps = 4000
    dz = START.thickness_m / steps
    added = sum(2 * a * m.stress_pa(START, (k + 0.5) * dz) ** 3 * dz for k in range(steps)) * YEAR_S
    assert added == pytest.approx(m.creep_m_a(START, 0.0), rel=1e-6)
    assert m.creep_m_a(START, START.thickness_m) == 0
    assert m.speed_m_a(START, START.thickness_m) == pytest.approx(m.slide_m_a(START))


def test_the_half_round_valley_balances_the_ice_it_carries() -> None:
    # A half-round valley's bed is half the circumference: pi·H·tau carries rho·g·pi·H²/2·sin.
    h = START.thickness_m
    weight = 917 * 9.81 * math.pi * h**2 / 2 * math.sin(math.radians(2.7))
    assert math.pi * h * m.stress_pa(START, h) == pytest.approx(weight)


def test_most_of_the_way_down_the_ice_rides_along() -> None:
    assert round(100 * m.shape(m.GLEN, 0.5)) == 94 and round(100 * m.shape(m.HONEY, 0.5)) == 75
    assert m.creep_m_a(START, 400.0) / m.creep_m_a(START, 0.0) == pytest.approx(m.shape(m.GLEN, 0.5))
    assert round(100 * (1 - m.shape(m.GLEN, 50 / 137)), 1) == 1.8
    assert round(100 * (1 - m.shape(m.HONEY, 50 / 137))) == 13
    # Perutz's tube came 38 m along from August 1948 to October 1949, some ten times the slab's 3.3 m a year.
    firn = surface(m.Glacier(137.0, 4.0, 0.0, 0.0, False))
    assert f"{firn:.1f}" == "3.3" and round(38 / (14 / 12) / firn) == 10
    assert (800 / 50) ** 2 == 256, "a sixteenth of the stress is 256 times the viscosity"


def test_the_thickness_counts_with_its_fourth_power() -> None:
    half = replace(START, thickness_m=400.0)
    assert surface(START) / surface(half) == pytest.approx(16)
    assert round(surface(half), 1) == 12.8
    thinner = replace(START, thickness_m=720.0)
    assert round(100 * (1 - surface(thinner) / surface(START))) == 34
    assert surface(replace(START, slope_deg=5.4)) / surface(START) == pytest.approx(8, rel=0.01)
    wide = replace(START, valley=False)
    assert m.creep_m_a(wide, 0.0) / m.creep_m_a(START, 0.0) == pytest.approx(8)


def test_cold_ice_is_stiffer_and_frozen_to_its_bed() -> None:
    melting = m.rate_factor(0.0)
    assert melting == pytest.approx(2.4e-24, rel=0.01)
    assert m.rate_factor(-10.0) == pytest.approx(3.5e-25)
    assert [round(100 * m.rate_factor(t) / melting) for t in (-5.0, -10.0, -20.0)] == [39, 15, 5]
    # The rest of the recommended table: -2, -5, -15 and -20 °C.
    for t, a in ((-2.0, 1.7e-24), (-5.0, 9.3e-25), (-15.0, 2.1e-25), (-20.0, 1.2e-25)):
        assert m.rate_factor(t) == pytest.approx(a, rel=0.03)
    cold = m.figures(replace(START, temperature_c=-1.0))
    assert cold.slide_m_a == 0 and cold.surface_m_a == cold.creep_m_a


def test_greves_slab_moves_as_he_says_with_his_ice() -> None:
    slab = m.Glacier(100.0, 10.0, -10.0, 0.0, False)
    assert round(surface(slab), 1) == 2.1
    # His lecture's softness 1e-16 a^-1 Pa^-3 and density 910.
    his = surface(slab) * (1e-16 / (m.rate_factor(-10.0) * YEAR_S)) * (910 / 917) ** 3
    assert round(his, 1) == 18.6


def test_the_film_ends_where_the_ice_leaves_the_drawing() -> None:
    assert m.film_years(START, 5.0) == 5.0
    fast = replace(START, valley=False)
    assert m.film_years(fast, 5.0) * surface(fast) == pytest.approx(m.OUT_OF_SIGHT * 800)


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"thickness_m": 19.0}, "20 to 1000 m thick"),
        ({"slope_deg": 0.4}, "0.5 to 15 degrees"),
        ({"temperature_c": 0.1}, "-30 to 0"),
        ({"slide_share": 0.95}, "nine tenths"),
        ({"thickness_m": math.nan}, "20 to 1000 m thick"),
    ],
)
def test_it_refuses_a_glacier_outside_its_bounds(change: dict[str, float], said: str) -> None:
    with pytest.raises(ValueError, match=said):
        replace(START, **change)


def test_it_refuses_places_outside_the_ice_and_no_time() -> None:
    with pytest.raises(ValueError, match="in the ice"):
        m.speed_m_a(START, 801.0)
    with pytest.raises(ValueError, match="in the ice"):
        m.stress_pa(START, -1.0)
    with pytest.raises(ValueError, match="0 to 1"):
        m.shape(m.GLEN, 1.1)
    with pytest.raises(ValueError, match="some years"):
        m.film_years(START, 0.0)
    with pytest.raises(ValueError, match="-30 to 0"):
        m.rate_factor(-31.0)
