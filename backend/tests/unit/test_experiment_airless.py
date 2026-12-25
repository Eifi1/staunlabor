"""The engine of the page on where the air has gone, against the physics its sentences state.

Every figure of the page's prose is asserted here: the speeds and shares of nitrogen on the Moon and at the top of the Earth's
air, the times of nitrogen and helium at noon and of nitrogen at 270 K, as warm as the Moon radiates, and at 250 K, the Earth's hydrogen, Titan cold and as hot
as the Moon's noon; the figures quoted from sources as named constants; the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import airless_figures
from staunlabor.domain.experiments import atmospheric_escape as engine

pytestmark = pytest.mark.unit

HYDROGEN, HELIUM, NITROGEN, ARGON = 1.008, 4.0026, 28.014, 39.948
MOON = engine.Gas()
#: The page's buttons: 200, 1500 and 500 km above Mars, Titan and the Earth.
MARS = engine.Gas(4.9, 3596.0, 240.0, NITROGEN)
TITAN = engine.Gas(2.1, 4075.0, 152.0, NITROGEN)
EARTH = engine.Gas(10.8, 6871.0, 1000.0, NITROGEN)
#: GM, km³/s²: NASA's fact sheets; Titan's from its mass there, 1345.5 · 10²⁰ kg.
GM = {"moon": 4900.0, "mars": 42828.0, "titan": 8980.0, "earth": 398600.0}
#: NASA, "Moon Fact Sheet": the equator's coldest and hottest, the black-body temperature, K, and all the gas, kg.
MOON_K, MOON_RADIATES_K, MOON_GAS_KG = (95.0, 390.0), 270.4, 25_000.0
#: Grava et al. 2021 (Space Sci. Rev. 217, 61), after Benna et al. 2015: the lunar helium's escape time constant, days.
HELIUM_DAYS = 4.5
#: Wikipedia, "Atmospheric escape": the Earth's hydrogen, kg/s, and the share that leaves as the page reckons, %.
EARTH_HYDROGEN_KG_S, BY_HEAT_PERCENT = 3.0, (10.0, 40.0)
#: Gronoff et al. 2020, §2.1.1: the fast ones' absence lowers the escape by about this much.
DEPLETED = 0.25
#: Wikipedia, "Atmosphere of Titan": its mass, kg; Titan's and the Earth's radii, km; the Earth's air on a square metre, kg.
TITAN_AIR_KG, TITAN_KM, EARTH_COLUMN_KG = 9.1e18, 2575.0, 10_330.0


def one_in(gas: engine.Gas) -> str:
    return f"{10 ** -airless_figures(gas).share_log10:.2g}"


def years(gas: engine.Gas) -> float:
    return 10 ** airless_figures(gas).years_log10


def test_nitrogen_on_the_moon_at_noon():
    f = airless_figures(MOON)
    assert (f"{f.probable_km_s:.2f}", int(f.jeans), one_in(MOON), f.kind) == ("0.48", 24, "7.4e+09", "leaves")
    assert f"{years(MOON):.2g}" == "2.8e+04"
    assert f"{airless_figures(replace(MOON, mass_u=HELIUM)).probable_km_s:.2f}" == "1.27"
    assert MOON.kelvin == MOON_K[1]


def test_nitrogen_at_the_top_of_the_earths_air_never_leaves_by_heat():
    f = airless_figures(EARTH)
    assert (int(f.jeans), int(-f.share_log10), f.kind) == (196, 84, "stays")
    assert 4.5 < EARTH.escape_km_s / MOON.escape_km_s < 4.6
    assert f.years_log10 > 70


def test_at_270_k_it_takes_hundreds_of_millions_of_years_and_at_250_k_longer_than_the_solar_system_is_old():
    # The black-body temperature: what a Moon equally warm everywhere would need to radiate as much. No mean temperature.
    even = replace(MOON, kelvin=270.0)
    assert round(MOON_RADIATES_K) == 270
    assert f"{years(even):.2g}" == "8.5e+08"
    assert airless_figures(even).kind == "leaves"
    colder = replace(MOON, kelvin=250.0)
    assert f"{years(colder):.2g}" == "1.3e+10"
    assert years(colder) > engine.AGE_YEARS
    assert MOON_GAS_KG / 1000 == 25


def test_the_moons_helium_lasts_hours_at_noon_and_days_in_truth():
    hours = 24 * 365.25 * years(replace(MOON, mass_u=HELIUM))
    assert f"{hours:.0f}" == "3"
    night = 365.25 * years(replace(MOON, mass_u=HELIUM, kelvin=MOON_K[0]))
    assert hours / 24 < HELIUM_DAYS < night


def test_the_earths_hydrogen():
    gas = replace(EARTH, mass_u=HYDROGEN)
    assert one_in(gas) == "3.7e+02"
    # A layer that is gone in two days, and yet only 3 kg a second leave: it is refilled slowly.
    assert 365.25 * years(gas) < 2
    assert (EARTH_HYDROGEN_KG_S, BY_HEAT_PERCENT) == (3.0, (10.0, 40.0))


def test_titan_keeps_its_nitrogen_because_it_is_cold():
    assert TITAN.escape_km_s < MOON.escape_km_s
    assert airless_figures(TITAN).kind == "stays"
    assert f"{years(replace(TITAN, kelvin=390.0)):.2g}" == "4.7e+02"
    column = TITAN_AIR_KG / (4 * math.pi * (1000 * TITAN_KM) ** 2)
    assert column > 5 * EARTH_COLUMN_KG


def test_the_buttons_escape_speeds_are_the_worlds_own():
    places = {"moon": MOON, "mars": MARS, "titan": TITAN, "earth": EARTH}
    for key, gas in places.items():
        assert math.sqrt(2 * GM[key] / gas.radius_km) == pytest.approx(gas.escape_km_s, rel=5e-3)
    # From the Earth's ground.
    assert f"{math.sqrt(2 * GM['earth'] / 6371.0):.1f}" == "11.2"


def test_the_distance_changes_only_the_layer():
    near, far = airless_figures(MOON), airless_figures(replace(MOON, radius_km=2 * MOON.radius_km))
    assert (near.share_log10, near.jeans) == (far.share_log10, far.jeans)
    assert far.scale_km == pytest.approx(2 * near.scale_km)


def test_the_share_is_the_error_functions_on_both_sides_of_four():
    for lam in (0.01, 0.9, 2.5, 3.99, 4.01, 24.5, 196.0):
        by_hand = math.erfc(math.sqrt(lam)) + 2 * math.sqrt(lam / math.pi) * math.exp(-lam)
        speed = MOON.escape_km_s / math.sqrt(lam)
        kelvin = (1000 * speed) ** 2 * MOON.mass_u * engine.UNIT_KG / (2 * engine.BOLTZMANN)
        if engine.KELVIN[0] <= kelvin <= engine.KELVIN[1]:
            assert 10 ** airless_figures(replace(MOON, kelvin=kelvin)).share_log10 == pytest.approx(by_hand, rel=1e-11)


def test_the_forty_molecules():
    helium = airless_figures(replace(MOON, mass_u=HELIUM))
    # The card's picture: three of forty leave, as the share says.
    assert sum(high is None for high in helium.rises) == 3 == round(40 * 10**helium.share_log10)
    returning = [high for high in airless_figures(MOON).rises if high is not None]
    assert len(returning) == engine.DRAWN
    assert returning == sorted(returning, reverse=True)
    # Energy by hand: v² = v_e²·h/(1 + h) in radii.
    fastest = returning[0]
    speed = math.sqrt(fastest / (1 + fastest)) * MOON.escape_km_s
    share = 1 / (2 * engine.DRAWN)
    u = speed / airless_figures(MOON).probable_km_s
    assert math.erfc(u) + 2 * u / math.sqrt(math.pi) * math.exp(-u * u) == pytest.approx(share, rel=1e-9)


def test_the_curve_is_highest_at_the_most_frequent_speed():
    f = airless_figures(MOON)
    speed, height = max(f.curve, key=lambda point: point[1])
    assert speed == pytest.approx(f.probable_km_s, rel=0.04)
    assert height == pytest.approx(1, abs=1e-3)


def test_the_times_rise_with_the_mass():
    times = [log for _, log in airless_figures(EARTH).by_mass]
    assert times == sorted(times)
    here = airless_figures(replace(EARTH, mass_u=20.0))
    assert dict(airless_figures(EARTH).by_mass)[20.0] == here.years_log10


def test_the_three_fates():
    assert airless_figures(replace(MOON, mass_u=HYDROGEN)).kind == "flow"
    assert airless_figures(replace(MOON, mass_u=ARGON)).kind == "leaves"
    assert airless_figures(MARS).kind == "stays"
    assert engine.AGE_YEARS == 4.5e9


def test_the_fast_ones_absence_is_a_quarter():
    assert DEPLETED == 1 / 4


@pytest.mark.parametrize(
    "change",
    [
        {"escape_km_s": 0.9},
        {"escape_km_s": 12.1},
        {"radius_km": 999.0},
        {"radius_km": 10001.0},
        {"kelvin": 49.0},
        {"kelvin": math.nan},
        {"mass_u": 0.9},
        {"mass_u": 45.0},
    ],
)
def test_a_gas_out_of_bounds_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(MOON, **change)


def test_the_checks_hold():
    found = {r.key: r for r in results("airless")}
    assert set(found) == {"ratio", "rate", "hydrogen", "mars", "titan", "share"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {"ratio": "75.99", "rate": "0.41", "hydrogen": "4.97", "mars": "6.39", "titan": "48.88", "share": "7.43"}
    assert {key: f"{found[key].measured:.2f}" for key in said} == said


def test_the_figures_in_the_checks_words():
    hydrogen = airless_figures(replace(EARTH, mass_u=HYDROGEN))
    assert (f"{hydrogen.probable_km_s:.2f}", f"{math.sqrt(1.5):.2f}") == ("4.06", "1.22")
    assert f"{airless_figures(MOON).jeans:.2f}" == "24.47"
    assert f"{airless_figures(replace(MOON, kelvin=300.0, mass_u=28.01)).jeans:.0f}" == "32"
