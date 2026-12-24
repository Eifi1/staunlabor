"""The pole star will not stay: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the 43 km of the bulge; the
Sun's 15.9″ and the Moon's 34.7″ a year and their rounds; the round of an earth alike
all through; the nine stars' passages; how seldom one marks the pole; Polaris half a
round on; the 20 minutes between the two years; how far the simple circle is from the
long-term path; the refusals and the checks' words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import precession, results
from staunlabor.domain.experiments import axial_precession as e
from staunlabor.domain.experiments import precession_figures as figures

pytestmark = pytest.mark.unit

NOW = figures(e.Setup())
SUN, MOON = e.rates()


def test_the_year_2000():
    assert NOW.nearest == "polaris"
    assert NOW.marks
    # The page writes 0.7°.
    assert round(NOW.nearest_deg, 1) == round(NOW.polaris_deg, 1) == 0.7
    assert NOW.turned_deg == 0
    assert NOW.pole_deg == 90
    # The earth is 43 km wider across the equator than from pole to pole (WGS 84's two radii, km).
    assert round(2 * (6_378.137 - 6_356.752)) == 43
    assert round(e.TILT_DEG, 1) == 23.4


def test_the_moon_and_the_sun_turn_the_axis():
    assert (round(SUN, 1), round(MOON, 1), round(SUN + MOON, 1)) == (15.9, 34.7, 50.7)
    # The article's own reckoning, to its digits.
    assert pytest.approx(15.948788, abs=1e-6) == SUN
    assert pytest.approx(34.723638, abs=1e-6) == MOON
    # The Moon does a little more than two thirds.
    assert round(MOON / SUN, 1) == 2.2
    assert 2 / 3 < MOON / (SUN + MOON) < 0.7
    # A round in 25 600 years; by the Sun alone in 81 300, by the Moon alone in 37 300.
    assert round(NOW.period_years, -2) == 25_600
    assert round(figures(e.Setup(pull="sun")).period_years, -2) == 81_300
    assert round(figures(e.Setup(pull="moon")).period_years, -2) == 37_300
    # Measured: 50.29″ a year, 25 772 years.
    assert round(e.CIRCLE_ARCSEC / 50.28796195) == 25_772
    assert NOW.rate_arcsec / 50.28796195 == pytest.approx(1.0077, abs=1e-4)
    # One degree in some 71 years.
    assert round(3600 / NOW.rate_arcsec) == 71


def test_the_bulge_is_what_they_hold_on_to():
    for share in (0.05, 0.5, 1.7, 2.0):
        assert figures(e.Setup(bulge=share)).rate_arcsec == pytest.approx(share * NOW.rate_arcsec)
    round_earth = figures(e.Setup(year=e.LAST_YEAR, bulge=0.0))
    assert round_earth.rate_arcsec == round_earth.turned_deg == round_earth.shorter_min == 0
    assert round_earth.period_years is None
    assert (round_earth.nearest, round_earth.polaris_deg) == ("polaris", NOW.polaris_deg)
    # Twice the bulge, half the time.
    assert round(figures(e.Setup(bulge=2.0)).period_years, -2) == 12_800
    # From the shape alone, the earth alike all through: 24 900 years, some 3 % less than measured.
    even = e.CIRCLE_ARCSEC / e.rate_arcsec(e.EVEN_ELLIPTICITY / e.ELLIPTICITY)
    assert round(even, -2) == 24_900
    assert round(100 * (1 - even / 25_772)) == 3
    assert (f"{e.ELLIPTICITY:.5f}", f"{e.EVEN_ELLIPTICITY:.5f}") == ("0.00327", "0.00336")
    # The article's own way from the two radii, (b² − c²)/(b² + c²).
    b, c = 6_378_137.0, 6_356_752.0
    assert (b * b - c * c) / (b * b + c * c) == pytest.approx(e.EVEN_ELLIPTICITY, abs=1e-9)


def test_the_nine_stars_turns():
    turns = {star: e.passage(star) for star in e.STARS}
    assert {star: round(p.least_deg, 1) for star, p in turns.items()} == {
        "polaris": 0.5,
        "errai": 1.9,
        "alderamin": 2.4,
        "deneb": 6.7,
        "fawaris": 2.1,
        "vega": 4.8,
        "tau_herculis": 0.7,
        "thuban": 0.2,
        "kochab": 6.4,
    }
    # In tens of years, as the page's slider goes.
    assert [round(y, -1) for y in turns["polaris"].years] == [2100, 27_680]
    assert [round(y, -1) for y in turns["thuban"].years] == [-2790, 22_780]
    assert [round(y, -1) for y in turns["vega"].years] == [-11_880, 13_700]
    assert round(turns["errai"].years[0], -1) == 4120
    # Deneb and Kochab never come within 5°.
    assert {star for star, p in turns.items() if p.half_span is None} == {"deneb", "kochab"}
    for star, p in turns.items():
        for year in p.years:
            assert figures(e.Setup(year)).nearest == star
            assert figures(e.Setup(year)).nearest_deg == pytest.approx(p.least_deg, abs=1e-9)
        if p.half_span is not None:
            edge = e.pole_deg(e.Setup(p.years[0] + p.half_span))
            assert e.from_pole_deg(star, edge) == pytest.approx(e.NEAR_DEG)
    # Polaris stands within 5° for some 1800 years.
    assert round(2 * turns["polaris"].half_span, -2) == 1800
    with pytest.raises(ValueError, match="a star is one of"):
        e.passage("sirius")


def test_a_star_that_marks_the_pole_is_the_exception():
    turn = round(NOW.period_years, -1)
    away = [figures(e.Setup(e.START_YEAR + y)).nearest_deg for y in range(0, int(turn), 10)]
    # Within 1° one of the nine stands for some 900 years of a round, within 2° for some 2300.
    assert round(10 * sum(d < 1 for d in away), -2) == 900
    assert round(10 * sum(d < e.MARKS_DEG for d in away), -2) == 2300
    # The widest gap: 13° to the nearest of them.
    assert round(max(away)) == 13


def test_half_a_round_on_polaris_goes_from_just_above_the_horizon_to_almost_overhead():
    half = figures(e.Setup(e.START_YEAR + round(NOW.period_years / 2)))
    assert round(half.polaris_deg) == 47
    assert half.nearest == "vega"
    # The planets counted in: the pole of 14,788 after Vondrák, Capitaine and Wallace, worked out as below,
    # on the equator's axes of 2000, where Polaris stands at 37.95° and 89.26°.
    x, y, z = -0.00083, -0.70614, 0.70807
    ra, dec = math.radians(37.9546), math.radians(89.2641)
    beside = x * math.cos(dec) * math.cos(ra) + y * math.cos(dec) * math.sin(ra) + z * math.sin(dec)
    real = math.degrees(math.acos(beside))
    assert 45 < real < 45.6
    # Seen from 47° north: lowest just above the horizon, highest almost overhead.
    assert 1 < 47 - real < 2
    assert abs(47 - (90 - real)) < 3


def test_the_two_years_differ_by_20_minutes():
    assert round(NOW.shorter_min, 1) == 20.6
    # The article: 1224.5 s, 20 min 24.5 s, from the measured rate.
    assert NOW.shorter_min * 60 == pytest.approx(1224.5, rel=0.01)
    assert round(1224.5 / 60, 1) == 20.4
    # Over one round the difference is one whole year.
    assert NOW.shorter_min * NOW.period_years / 1440 == pytest.approx(e.TROPICAL_D)


def test_the_simple_circle_beside_the_long_term_path():
    """The pole after Vondrák, Capitaine and Wallace (2011), worked out once from the
    coefficients in ERFA's ``ltpequ.c``: x, y, z on the axes of 2000."""
    path = {
        -12_000: (0.09734, -0.74741, 0.65719),
        -4000: (-0.40298, -0.32843, 0.85425),
        8000: (0.38948, -0.32369, 0.86228),
        14_000: (0.07347, -0.70154, 0.70883),
        28_000: (0.08746, 0.01935, 0.99598),
    }
    tilt = math.radians(e.TILT_DEG)
    off = {}
    for year, real in path.items():
        lon = math.radians(e.pole_deg(e.Setup(year)))
        x, y, z = math.sin(tilt) * math.cos(lon), math.sin(tilt) * math.sin(lon), math.cos(tilt)
        ours = (x, math.cos(tilt) * y - math.sin(tilt) * z, math.sin(tilt) * y + math.cos(tilt) * z)
        off[year] = math.degrees(math.acos(min(1.0, sum(a * b for a, b in zip(ours, real, strict=True)))))
    assert off[-4000] < 0.6
    assert off[8000] < 0.6
    assert off[14_000] < 2
    assert all(2.8 < off[year] < 3.05 for year in (-12_000, 28_000))


@pytest.mark.parametrize(
    "bad",
    [(-12_001.0,), (28_001.0,), (math.nan,), (2000.0, -0.1), (2000.0, 2.1), (2000.0, math.nan), (2000.0, 1.0, "mars")],
)
def test_refuses_what_it_cannot_reckon(bad):
    with pytest.raises(ValueError, match=r"the year runs|the bulge is|the pull is"):
        e.Setup(*bad)


def test_the_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("precession")}
    assert list(found) == [c.key for c in precession.CASES]
    assert list(found) == ["rate", "sun", "moon", "polaris", "thuban", "vega"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(found["rate"].measured, 2) == 50.67
    assert round(found["moon"].measured, 2) == 34.72
    assert round(found["polaris"].measured, 3) == 0.459
    assert round(found["thuban"].measured) == 4792
    assert round(found["vega"].expected, 2) == 5.77
    assert round(found["vega"].measured, 2) == 4.83
