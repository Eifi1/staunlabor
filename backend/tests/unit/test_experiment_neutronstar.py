"""A teaspoon like a mountain (``neutron_star_matter.py``, the page ``neutronstar``): every figure its prose states, and the
engine against what it does not know: the sources' measured radii, an atom's size, Newton's laws far from the limit."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import neutronstar as checks
from staunlabor.domain.experiments import neutron_star_matter as e

#: Miller and others 2021: the errors of the two radii, km.
TYPICAL_ERROR_KM, HEAVY_ERROR_KM = 0.65, 0.75
#: Wikipedia, "Atomic nucleus": uranium's atomic radius, pm; and the nucleons of uranium-238.
URANIUM_PM, URANIUM_NUCLEONS = 156.0, 238
BILLION_TONNES = 1e12


def named(name: str) -> e.StarFigures:
    return e.figures(e.Star(*e.STARS[name]))


def value(number: float | None) -> float:
    assert number is not None
    return number


def test_a_teaspoon_of_the_sun_weighs_seven_grams() -> None:
    sun = named("sun")
    assert sun.outcome == "thin"
    assert round(1000 * value(sun.spoon_kg), 1) == 7.0
    # "A little more than water": five millilitres of water are five grams.
    assert 5 < 1000 * value(sun.spoon_kg) < 10


def test_a_teaspoon_of_sirius_b_weighs_thirteen_and_a_half_tonnes() -> None:
    sirius = named("sirius")
    assert sirius.outcome == "thin"
    assert round(value(sirius.spoon_kg) / 1000, 1) == 13.5
    # Its radius is Bond and others' 0.008098 of the sun's.
    assert e.STARS["sirius"][1] == round(0.008098 * e.SUN_KM)


def test_a_teaspoon_of_a_neutron_star_weighs_as_much_as_a_mountain() -> None:
    typical, heavy = named("typical"), named("heavy")
    assert typical.outcome == heavy.outcome == "dense"
    assert round(value(typical.spoon_kg) / BILLION_TONNES, 1) == 1.7
    assert round(value(heavy.spoon_kg) / BILLION_TONNES, 1) == 2.6
    # "Around two billion tonnes", "almost 900 metres".
    assert round(value(typical.spoon_kg) / BILLION_TONNES) == 2
    assert round(value(typical.cube_m)) == 861


def test_the_measured_radius_leaves_the_teaspoon_between_one_and_a_half_and_two() -> None:
    mass, radius = e.STARS["typical"]
    assert (mass, radius) == (1.4, 12.45)
    assert e.STARS["heavy"] == (2.08, 12.35)
    spoons = [value(e.figures(e.Star(mass, radius + d)).spoon_kg) for d in (TYPICAL_ERROR_KM, -TYPICAL_ERROR_KM)]
    assert [round(kg / BILLION_TONNES, 1) for kg in spoons] == [1.5, 2.0]
    assert HEAVY_ERROR_KM == 0.75


def test_a_sun_squeezed_to_a_town_is_as_dense_as_a_nucleus_and_its_teaspoon_over_a_billion_tonnes() -> None:
    squeezed = e.figures(e.Star(1.0, 12.45))
    assert squeezed.outcome == "dense"
    assert value(squeezed.nuclei) == pytest.approx(1, abs=0.02)
    assert value(squeezed.spoon_kg) > BILLION_TONNES
    # Wikipedia's 1400 km/s after a metre, which it gives for 12 km without naming a mass.
    assert round(value(squeezed.drop_m_s) / 1000, -2) == 1400


def test_a_tenth_of_the_radius_makes_the_teaspoon_a_thousand_times_as_heavy() -> None:
    wide, narrow = e.figures(e.Star(1.4, 500_000.0)), e.figures(e.Star(1.4, 50_000.0))
    assert value(narrow.spoon_kg) / value(wide.spoon_kg) == pytest.approx(1000)
    assert value(narrow.cube_m) / value(wide.cube_m) == pytest.approx(10)


def test_the_pull_and_the_drop() -> None:
    typical = named("typical")
    assert round(value(typical.gravity_earths) / 1e9, -1) == 150
    assert round(value(typical.drop_m_s) / 1000, -1) == 1710
    pull = value(typical.gravity_earths) * e.EARTH_G
    assert 1.1e-6 < math.sqrt(2 * e.DROP_M / pull) < 1.3e-6
    # Einstein's part: 22 % for the neutron star, nothing to notice for the sun.
    newton = 1.4 * e.SUN_GM / 12_450.0**2
    assert round(100 * (pull / newton - 1)) == 22
    sun = value(named("sun").gravity_earths) * e.EARTH_G
    assert sun / (e.SUN_GM / (e.SUN_KM * 1000) ** 2) - 1 < 1e-5


def test_the_pressure_in_the_middle() -> None:
    assert round(value(named("typical").pressure_pa) / 1e33, 1) == 3.9
    assert round(checks._stepped_pressure() / 1e33, 3) == 3.896
    assert round(checks._drop_by_energy() / 1000) == 1713
    # Far from the limit it is Newton's 3GM²/(8πR⁴).
    kg = e.SUN_GM / e.G
    newton = 3 * e.G * kg**2 / (8 * math.pi * (e.SUN_KM * 1000) ** 4)
    assert value(named("sun").pressure_pa) == pytest.approx(newton, rel=1e-5)


def test_below_nine_eighths_of_the_schwarzschild_radius_nothing_holds() -> None:
    limit = e.figures(e.Star(1.4, 12.0)).limit_km
    assert round(limit, 1) == 4.7
    horizon = 2 * 1.4 * e.SUN_GM / e.LIGHT_M_S**2 / 1000
    assert limit == pytest.approx(9 / 8 * horizon)
    # There w is a third, and the pressure without end.
    assert math.sqrt(1 - horizon / limit) == pytest.approx(1 / 3)
    just_above = e.figures(e.Star(1.4, limit * 1.0001))
    assert value(just_above.pressure_pa) > 1e38
    below = e.figures(e.Star(1.4, limit * 0.9999))
    assert below.outcome == "falls"
    assert below.spoon_kg is below.pressure_pa is below.gravity_earths is None


def test_one_nucleus_as_heavy_as_the_star_would_be_a_little_larger() -> None:
    typical = named("typical")
    assert round(typical.nucleus_km, 1) == 13.9
    assert round(value(typical.nuclei), 1) == 1.4
    assert f"{e.NUCLEAR_KG_M3:.1e}" == "2.5e+17"
    # As dense as a nucleus, and as heavy: so the page's two ways to say it agree.
    assert (typical.nucleus_km / 12.45) ** 3 == pytest.approx(value(typical.nuclei))


def test_a_uranium_atom_is_some_20000_times_as_wide_as_its_nucleus() -> None:
    # A nucleus of the page's own density; Wikipedia's 11.7 fm across would make it almost twice as dense.
    nucleus_m = (3 * URANIUM_NUCLEONS * e.UNIT_KG / (4 * math.pi * e.NUCLEAR_KG_M3)) ** (1 / 3)
    assert round(nucleus_m * 1e15, 1) == 7.2
    assert round(URANIUM_PM * 1e-12 / nucleus_m, -4) == 20_000


def test_the_check_cases_settings_as_the_page_words_them() -> None:
    settings = {case.key: case.setting for case in checks.CASES}
    assert round(float(settings["light"]["mass_suns"]), 2) == 1.35
    assert round(float(settings["heavy"]["mass_suns"]), 2) == 2.11
    spoons = {
        key: value(e.figures(e.Star(float(s["mass_suns"]), float(s["radius_km"]))).spoon_kg)
        for key, s in settings.items()
    }
    assert round(spoons["light"] / BILLION_TONNES, 1) == 1.9
    assert round(spoons["heavy"] / BILLION_TONNES, 1) == 3.0


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "star", [(0.99, 12.0), (2.21, 12.0), (1.4, 2.9), (1.4, 700_001.0), (math.nan, 12.0), (1.4, math.nan)]
)
def test_refuses_a_star_outside_the_sliders(star: tuple[float, float]) -> None:
    with pytest.raises(ValueError, match="the star"):
        e.Star(*star)
