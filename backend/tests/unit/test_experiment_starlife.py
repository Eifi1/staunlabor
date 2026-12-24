"""Big stars live short lives: the engine against what its page states.

Every figure in the prose is asserted here: ten suns and the Sun, the calculated stars beside
the rule, the clusters' ages and their heaviest burning star, and where the rule fails.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import star_lifetime as e
from staunlabor.domain.experiments import starlife_figures

PAGE = e.Setup()

#: Wikipedia, "Main sequence", the table of typical stars: mass, brightness and radius in the Sun's.
TABLE = (
    (35.0, 180_000.0, 9.8),
    (18.0, 20_000.0, 7.4),
    (6.5, 800.0, 3.8),
    (3.2, 80.0, 2.5),
    (2.1, 20.0, 1.7),
    (1.7, 6.0, 1.3),
    (1.3, 2.5, 1.2),
    (1.1, 1.26, 1.05),
    (0.93, 0.79, 0.93),
    (0.78, 0.40, 0.85),
    (0.69, 0.16, 0.74),
    (0.60, 0.072, 0.51),
    (0.15, 0.0027, 0.18),
)
#: Wikipedia, "Stellar evolution", after Adams, Bodenheimer and Laughlin 2005: a star of 0.1 suns, 10⁶ years.
SMALL_MYR = (6e6, 12e6)
#: Sirius A (Bond and others 2017): mass and brightness in the Sun's.
SIRIUS = (2.063, 24.74)
#: The star at M67's turn-off (Sandquist and others 2020), suns, and the cluster's age, 10⁶ years.
M67_STAR = 1.222
M67_AGES = (3500.0, 4000.0)


def _figures(mass: float, age: float = 124.53) -> e.StarlifeFigures:
    return starlife_figures(e.Setup(mass_sun=mass, age_myr=age))


def test_the_page_opens_with_the_sun_among_the_pleiades():
    f = starlife_figures(PAGE)
    assert (PAGE.mass_sun, PAGE.age_myr) == (1.0, e.CLUSTERS_MYR["pleiades"])
    assert (f.luminosity_sun, f.temperature_k, f.radius_sun, f.lifetime_myr) == (1.0, 5780.0, 1.0, 10_000.0)
    assert f.burning


def test_ten_suns_burn_out_in_23_million_years():
    f = _figures(10.0)
    assert f"{f.luminosity_sun:.2g}" == "4.4e+03"
    assert f"{f.lifetime_myr:.1f}" == "22.6" and round(f.lifetime_myr) == 23
    assert round(e.SUN_MYR / f.lifetime_myr, -1) == 440
    assert f.computed_myr is not None and round(f.computed_myr) == 22
    # "Some 20 million years" in the summary, by either reckoning.
    assert round(f.lifetime_myr, -1) == round(f.computed_myr, -1) == 20
    assert not f.burning


def test_the_rule_against_the_calculated_stars():
    over = {mass: e.lifetime_myr(mass) / myr - 1 for mass, myr in e.COMPUTED if mass <= 40}
    assert max(over, key=lambda mass: over[mass]) == 4.0 and round(100 * over[4.0]) == 47
    assert round(100 * min(share for mass, share in over.items() if mass <= 15)) == -26
    assert round(1 / (1 + over[40.0])) == 6
    twenty = _figures(20.0)
    assert (f"{twenty.lifetime_myr:.1f}", f"{twenty.computed_myr:.1f}") == ("4.0", "7.7")
    # Between the rows, the paper's own straight line for 7 to 15 suns without rotation (its table 3).
    assert e.computed_myr(10.0) == pytest.approx(10 ** (9.105 - 1.765) / 1e6, rel=0.03)
    # From 15 suns on, where the page says so, the rule is always too short.
    assert all(share < -0.2 for mass, share in over.items() if mass >= 15)


def test_rule_and_calculation_can_disagree_on_whether_a_star_still_burns():
    # The status names both: 40 suns in a cluster of a million years, and 4 suns in one of 200 million.
    heavy, middling = _figures(40.0, 1.0), _figures(4.0, 200.0)
    assert not heavy.burning and heavy.computed_myr is not None and heavy.computed_myr > 1.0
    assert f"{heavy.lifetime_myr:.1f}" == "0.7" and f"{heavy.computed_myr:.1f}" == "4.4"
    assert middling.burning and middling.computed_myr is not None and middling.computed_myr < 200.0


def test_a_small_star_outlasts_the_rule():
    f = _figures(0.1)
    assert round(f.lifetime_myr / 1e4) * 10 == 870
    assert f.lifetime_myr < SMALL_MYR[0] / 5 and f.computed_myr is None
    assert SMALL_MYR == (6000e3, 12_000e3)


def test_the_brightness_scatters_about_the_rule():
    mass, bright = SIRIUS
    rule = e.luminosity_sun(mass)
    assert (round(bright), round(rule), f"{rule:.1f}") == (25, 18, "17.7")
    assert round(100 * (1 - rule / bright)) == 29
    ratios = [e.luminosity_sun(m) / light for m, light, _ in TABLE]
    assert 1.95 < max(ratios) < 2.0 and min(ratios) > 0.9
    # Very heavy stars shine less than the rule says.
    assert all(ratio > 1.7 for ratio, (m, *_) in zip(ratios, TABLE, strict=True) if m >= 18)


def test_the_pieces_meet_within_four_per_cent_and_grow():
    for border in (0.43, 2.0):
        below, at = e.luminosity_sun(border * (1 - 1e-12)), e.luminosity_sun(border)
        assert at == pytest.approx(below, rel=0.04)
    masses = [0.08 * (55 / 0.08) ** (k / 300) for k in range(301)]
    masses[-1] = 55.0
    for a, b in itertools.pairwise(masses):
        assert e.temperature_k(a) < e.temperature_k(b)
        assert e.lifetime_myr(b) < e.lifetime_myr(a) * 1.0001 or a < 2 <= b


def test_temperature_and_radius_follow_the_table():
    for mass, kelvin in e.TYPICAL[:-1]:
        assert e.temperature_k(mass) == pytest.approx(kelvin, rel=1e-12)
    # Stefan and Boltzmann: twice as hot, sixteen times the light.
    assert 2**4 == 16
    for mass, _, radius in TABLE:
        assert e.radius_sun(mass) == pytest.approx(radius, rel=0.65)
    assert e.radius_sun(18.0) == pytest.approx(7.4, rel=0.08)


def test_the_heaviest_star_still_burning_tells_the_age():
    ages = e.CLUSTERS_MYR
    assert f"{e.turnoff_sun(ages['pleiades']):.2f}" == "5.05"
    assert f"{e.turnoff_sun(ages['pleiades']):.1f}" == "5.1"
    assert f"{e.turnoff_sun(ages['hyades']):.1f}" == "2.6"
    assert f"{e.turnoff_sun(ages['m67']):.2f}" == "1.39"
    assert sum(M67_AGES) / 2 == ages["m67"]
    assert {f"{e.turnoff_sun(age):.1f}" for age in M67_AGES} == {"1.4"} and f"{M67_STAR:.2f}" == "1.22"
    assert f"{e.turnoff_sun(e.UNIVERSE_MYR):.2f}" == "0.90"
    assert e.turnoff_sun(e.YOUNGEST_MYR) < 40


def test_the_turn_off_is_the_burning_time_solved_for_the_mass():
    for age in (1.0, 10.0, 124.53, 625.0, 1200.0, 1262.0, 1270.0, 3750.0, 13_800.0):
        last = e.turnoff_sun(age)
        assert e.lifetime_myr(last * (1 + 1e-9)) == pytest.approx(age, rel=0.011)
        assert _figures(last * 0.99, age).burning
        assert not _figures(last * 1.02, age).burning
    # The formula's border, 2 suns at 1.26 thousand million years.
    assert f"{e.lifetime_myr(2.0) / 1000:.2f}" == "1.26"
    assert e.turnoff_sun(1262.0) == pytest.approx(2.0, abs=1e-3) and e.turnoff_sun(1263.0) < 2


def test_the_suns_time_comes_from_a_tenth_of_its_fuel():
    years = 0.1 * 0.007 * 2e30 * 299_792_458.0**2 / 4e26 / 31_557_600.0
    assert round(years / 1e9) == 10


def test_it_refuses_what_the_rule_does_not_hold_for():
    for mass in (0.07, 55.1, math.nan, math.inf):
        with pytest.raises(ValueError, match=r"0\.08 to 55 times"):
            replace(PAGE, mass_sun=mass)
        with pytest.raises(ValueError, match=r"0\.08 to 55 times"):
            e.temperature_k(mass)
        with pytest.raises(ValueError, match=r"0\.08 to 55 times"):
            e.computed_myr(mass)
    for age in (0.9, 13_801.0, math.nan):
        with pytest.raises(ValueError, match="1 to 13800 million"):
            replace(PAGE, age_myr=age)
        with pytest.raises(ValueError, match="1 to 13800 million"):
            e.turnoff_sun(age)


def test_every_check_case_holds():
    found = {r.key: r for r in results("starlife")}
    assert list(found) == ["ten_suns", "sun_fuel", "nine_suns", "sirius", "m67", "pleiades"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["pleiades"]


def test_the_check_cases_words_say_how_far_off_the_rule_is():
    found = {r.key: r for r in results("starlife")}
    assert f"{found['ten_suns'].expected:.1f}" == "22.6"
    assert found["sun_fuel"].expected == pytest.approx(10_000, rel=0.002)
    # The lecture's seconds: 3.2·10¹⁸, where it writes 10¹⁷.
    assert f"{0.007 * 2e30 * 3e8**2 / 4e26:.1e}" in ("3.1e+18", "3.2e+18")
    assert round(100 * found["nine_suns"].deviation) == 12
    assert round(100 * found["sirius"].deviation) == 29
    assert round(100 * found["m67"].deviation) == 13
    assert f"{found['pleiades'].expected:.2f}" == "5.05"
    assert f"{1e10 / (1.4 * 1.2453e8):.2f}" == "57.36"
