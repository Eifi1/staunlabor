"""The reckoned planet's engine against the physics its page states.

Every figure in the page's sentences is asserted here. Beside them the model itself: the closed answer against Uranus's way
integrated step by step on a circle, and what the ellipse left out does to the direction found; the older sightings
against the second place; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    neptune_discovery,
    neptune_figures,
    neptune_reading,
    neptune_search,
    neptune_valley,
)

pytestmark = pytest.mark.unit

Planet = neptune_discovery.Planet
NEPTUNE = Planet(**neptune_discovery.NEPTUNE)
ERRORS = dict(zip(neptune_discovery.YEARS, neptune_discovery.ERRORS, strict=True))
#: Adams's older sightings, his §9, without 1690, which he left out as well.
OLDER = {1712: 84.5, 1715: 67.2, 1750: -51.8, 1753: -43.2, 1756: -50.1, 1764: -37.8, 1769: -20.5, 1771: -2.4}
#: JPL, "Approximate Positions of the Planets", table 1: eccentricity, mean longitude and perihelion, degrees, at 2000, and
#: their changes a century.
URANUS_JPL = ((0.04725744, 313.23810451, 170.95427630), (-0.00004397, 428.48202785, 0.40805281))
NEPTUNE_JPL = ((0.00859048, -55.12002969, 44.96476227), (0.00005105, 218.45945325, -0.32241464))


def aside(direction: float) -> float:
    """How far a direction lies from where Neptune stood, degrees."""
    return abs(math.remainder(direction - NEPTUNE.direction_deg, 360))


def test_uranus_ran_ahead_and_then_fell_behind():
    assert len(ERRORS) == 21 and (min(ERRORS), max(ERRORS)) == (1780, 1840)
    assert max(ERRORS, key=ERRORS.__getitem__) == 1816 and ERRORS[1816] == 22.5 and ERRORS[1840] == -73.09
    assert all(ERRORS[year] > 0 for year in range(1780, 1829, 3)) and all(ERRORS[y] < 0 for y in range(1831, 1841, 3))
    # The Moon is about 31 minutes of arc across.
    assert f"{31 * 60 / 73.09:.0f}" == "25"


def test_no_ordinary_orbit_explains_the_errors():
    none = neptune_reading(Planet(mass_earths=0.0))
    assert f"{none.rms:.1f}" == "7.3" and f"{none.greatest:.1f}" == "13.5"


def test_the_page_starts_with_a_planet_that_makes_it_worse():
    start = neptune_reading(Planet())
    assert f"{start.rms:.1f}" == "11.4" and start.best_mass == 0


def test_at_neptune_s_distance_the_errors_lead_to_neptune():
    found = neptune_search(30.07)
    assert f"{found.direction_deg:.1f}" == "326.5" and f"{found.mass_earths:.1f}" == "18.2"
    assert f"{aside(found.direction_deg):.1f}" == "0.9"
    left = neptune_reading(found)
    assert f"{left.rms:.1f}" == "1.0" and f"{left.greatest:.1f}" == "2.0"
    assert f"{neptune_reading(NEPTUNE).rms:.1f}" == "1.1"


def test_the_errors_know_the_year_but_not_the_distance():
    found = {a: neptune_search(a) for a in (25.0, 28.0, 30.07, 33.0, 36.154, 38.8, 42.0, 45.0)}
    for planet in found.values():
        assert f"{neptune_reading(planet).rms:.1f}" == "1.0"
        assert math.floor(neptune_figures(planet).overtaken) == 1823
    near, bode, far = found[25.0], found[38.8], found[45.0]
    assert (round(near.direction_deg), round(near.mass_earths)) == (343, 5)
    assert (round(far.direction_deg), round(far.mass_earths)) == (302, 117)
    assert (round(bode.direction_deg), round(bode.mass_earths)) == (310, 63)
    assert round(aside(bode.direction_deg)) == 18
    assert pytest.approx(neptune_discovery.BODE_AU) == 0.4 + 0.3 * 2**7


def _seen(planet: tuple, year: float, ellipse: bool) -> float:
    """A planet's direction from the Sun, degrees: on its ellipse, or evenly on a circle."""
    ecc, mean, perihelion = (at + a_century * (year - 2000) / 100 for at, a_century in zip(*planet, strict=True))
    if not ellipse:
        return mean
    turn = math.radians(mean - perihelion)
    inner = turn
    for _ in range(40):
        inner = turn + ecc * math.sin(inner)
    return perihelion + math.degrees(math.atan2(math.sqrt(1 - ecc**2) * math.sin(inner), math.cos(inner) - ecc))


def _overtakes(ellipse: bool) -> float:
    """The year between 1815 and 1830 in which Uranus passes Neptune."""
    low, high = 1815.0, 1830.0
    for _ in range(40):
        year = (low + high) / 2
        behind = math.remainder(_seen(URANUS_JPL, year, ellipse) - _seen(NEPTUNE_JPL, year, ellipse), 360) < 0
        low, high = (year, high) if behind else (low, year)
    return low


def test_uranus_really_overtook_neptune_around_1822_and_circles_make_it_later():
    # Krajnović takes 1822 too. On circles it is well over two years later, more than the model's 1823 is off.
    assert _overtakes(ellipse=True) == pytest.approx(1821.7, abs=0.1)
    assert _overtakes(ellipse=False) == pytest.approx(1824.6, abs=0.1)
    assert math.floor(neptune_figures(NEPTUNE).overtaken) == 1824


def test_le_verrier_s_ellipse_brought_the_planet_to_33_au():
    # Both began at twice Uranus's distance, or Bode's.
    assert f"{2 * neptune_discovery.URANUS_AU:.0f}" == "38" and pytest.approx(38, abs=1) == neptune_discovery.BODE_AU
    # His elements of 31 August 1846 (Laskar): 36.154 au, e = 0.10761, perihelion 284°45′; the planet at 326°32′, 33.06 au.
    past = math.radians(326 + 32 / 60 - 284 - 45 / 60)
    assert 36.154 * (1 - 0.10761**2) / (1 + 0.10761 * math.cos(past)) == pytest.approx(33.06, abs=0.05)


def test_a_valley_at_the_same_year_for_every_distance():
    years = tuple(float(y) for y in range(1790, 1861))
    for distance in (25.0, 30.07, 45.0):
        lefts = neptune_valley(distance, years)
        assert years[lefts.index(min(lefts))] in (1823, 1824) and min(lefts) < 1.1
        assert lefts[years.index(1805)] == pytest.approx(neptune_reading(Planet(mass_earths=0.0)).rms)
    kept = neptune_search(30.07)
    left = neptune_valley(30.07, (neptune_figures(kept).overtaken,))[0]
    assert left == pytest.approx(neptune_reading(kept).rms)


def test_a_second_place_would_do_nearly_as_well_but_for_the_older_sightings(monkeypatch):
    twin = Planet(204.0, 30.07, 111.0)
    assert f"{neptune_reading(twin).rms:.1f}" == "1.4"
    errors = OLDER | ERRORS
    monkeypatch.setattr(neptune_discovery, "YEARS", tuple(errors))
    monkeypatch.setattr(neptune_discovery, "_ORDINARY", neptune_discovery._ordinary())
    unexplained = neptune_discovery._without_ordinary(list(errors.values()))
    monkeypatch.setattr(neptune_discovery, "_UNEXPLAINED", unexplained)
    parts = neptune_discovery._parts(30.07)

    def least(directions: range) -> float:
        bends = [neptune_discovery._bend(parts, float(d), 30.07) for d in directions]
        rests = [neptune_discovery._rest(b, neptune_discovery._mass_for(b)) for b in bends]
        return min(math.sqrt(sum(r * r for r in rest) / len(rest)) for rest in rests)

    assert least(range(290, 360, 2)) < 4.5 < 10 < least(range(90, 270, 2))


def test_neptune_s_pull_is_tiny_and_swings_uranus_far():
    f = neptune_figures(NEPTUNE)
    assert f"{f.pull_ppm:.0f}" == "160" and f"{1e6 / f.pull_ppm:.0f}" == "6242"
    assert f"{f.lap_years:.1f}" == "164.8" and f"{f.meets_years:.0f}" == "171"
    assert f"{f.swing_arcsec:.0f}" == "887"
    # The other parts: the next greatest is a twenty-fifth of it.
    parts = [abs(p) for p in neptune_discovery._parts(30.07)]
    assert parts.index(max(parts)) == 1 and sorted(parts)[-1] / sorted(parts)[-2] > 25
    assert f"{360 / neptune_discovery.URANUS_DEG_YEAR:.2f}" == "84.02"
    # Uranus's time round goes nearly twice into Neptune's.
    assert f"{f.lap_years * 4.28482 / 360:.2f}" == "1.96"


def test_the_directions_are_counted_from_the_equinox_of_the_day():
    # JPL's mean longitude for the equinox of 2000, less the precession of 5028.8 seconds of arc a century.
    centuries = (1847 - 2000) / 100
    then = 313.23810451 + 428.48202785 * centuries + 5028.8 / 3600 * centuries
    assert then % 360 == pytest.approx(neptune_discovery.URANUS_DEG, abs=0.01)
    assert pytest.approx(428.48202785 / 100, abs=1e-5) == neptune_discovery.URANUS_DEG_YEAR


def _uranus(mass: float, ellipse: float) -> list[float]:
    """Uranus's direction in the 21 years, stepped (fourth-order Yoshida), Neptune on a circle: radians."""
    e = neptune_discovery
    sun = math.radians(e.URANUS_DEG_YEAR) ** 2 * e.URANUS_AU**3
    perihelion = math.radians(168.5)
    mean = math.radians(e.URANUS_DEG + e.URANUS_DEG_YEAR * (1780 - e.EPOCH)) - perihelion
    turned = mean
    for _ in range(40):
        turned = mean + ellipse * math.sin(turned)
    c, s, root = math.cos(turned), math.sin(turned), math.sqrt(1 - ellipse**2)
    speed = math.radians(e.URANUS_DEG_YEAR) * e.URANUS_AU / (1 - ellipse * c)
    spin = complex(math.cos(perihelion), math.sin(perihelion))
    place = e.URANUS_AU * complex(c - ellipse, root * s) * spin
    motion = speed * complex(-s, root * c) * spin

    def pull(at: complex, year: float) -> complex:
        way = math.radians(328.5 + e.deg_year(30.07) * (year - e.EPOCH))
        far = 30.07 * complex(math.cos(way), math.sin(way))
        return -sun * at / abs(at) ** 3 + sun * mass / e.SUN_EARTHS * (
            (far - at) / abs(far - at) ** 3 - far / abs(far) ** 3
        )

    cube = 2 ** (1 / 3)
    steps = [0.1 / (2 - cube), -0.1 * cube / (2 - cube), 0.1 / (2 - cube)]
    year, seen = 1780.0, [math.atan2(place.imag, place.real)]
    for step in range(1, 601):
        for h in steps:
            motion += pull(place, year) * h / 2
            place += motion * h
            year += h
            motion += pull(place, year) * h / 2
        if step % 30 == 0:
            seen.append(math.atan2(place.imag, place.real))
    return seen


def _found_from(errors: list[float], monkeypatch) -> neptune_discovery.Planet:
    monkeypatch.setattr(neptune_discovery, "_UNEXPLAINED", neptune_discovery._without_ordinary(errors))
    return neptune_search(30.07)


def test_the_closed_answer_is_the_stepped_one_on_a_circle(monkeypatch):
    pulled, alone = _uranus(17.15, 0.0), _uranus(0.0, 0.0)
    errors = [neptune_discovery.ARCSEC * math.remainder(p - a, math.tau) for p, a in zip(pulled, alone, strict=True)]
    found = _found_from(errors, monkeypatch)
    assert found.direction_deg == pytest.approx(328.5, abs=0.2)
    assert found.mass_earths == pytest.approx(17.15, rel=0.01)


def test_uranus_s_ellipse_left_out_shifts_the_direction_by_some_four_degrees(monkeypatch):
    e = 0.047
    pulled, alone = _uranus(17.15, e), _uranus(0.0, e)
    errors = []
    for p, a in zip(pulled, alone, strict=True):
        # As Adams did: into errors of the mean longitude, by r²/ab.
        r = (1 - e * e) / (1 + e * math.cos(a - math.radians(168.5)))
        errors.append(neptune_discovery.ARCSEC * math.remainder(p - a, math.tau) * r * r / math.sqrt(1 - e * e))
    found = _found_from(errors, monkeypatch)
    assert 3.5 < 328.5 - found.direction_deg < 5
    assert found.mass_earths == pytest.approx(17.15, rel=0.1)


def test_what_is_outside_the_bounds_is_refused():
    for change in ({"direction_deg": 361.0}, {"distance_au": 24.0}, {"mass_earths": -1.0}, {"distance_au": math.nan}):
        with pytest.raises(ValueError, match="is "):
            Planet(**change)


def test_its_checks_hold():
    got = {r.key: r for r in results("neptune")}
    assert set(got) == {"period", "direction", "mass", "swing", "meets", "pull"}
    for r in got.values():
        assert r.deviation <= r.tolerance, r.key
    # Le Verrier's place lay 52 minutes of arc beside.
    assert round((327 + 24 / 60 - 326 - 32 / 60) * 60) == 52
