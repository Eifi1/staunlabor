"""Pluto does not circle alone (the page ``dancingpair``): the figures its texts state, the balance of the two bodies about their point, a
step-by-step run of Newton's law against the closed forms, and the refusals."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dancingpair_figures as figures
from staunlabor.domain.experiments.barycentre import DISTANCE, PAIRS, G, Setup, border

#: How far the distance of the Earth and the Moon, and of the Sun and Jupiter, strays from its mean (Wikipedia, "Moon", "Jupiter").
MOON_ECCENTRICITY = 0.0549
JUPITER_ECCENTRICITY = 0.0489
#: The other planets' masses, kg, and mean distances from the Sun, km (NASA's planetary fact sheet).
OTHERS = {
    "mercury": (3.30e23, 5.79e7),
    "venus": (4.87e24, 1.082e8),
    "mars": (6.42e23, 2.28e8),
    "saturn": (5.68e26, 1.432e9),
    "uranus": (8.68e25, 2.867e9),
    "neptune": (1.02e26, 4.515e9),
}


def real(pair: str, distance: float = 1.0):
    return figures(Setup(pair, PAIRS[pair].ratio, distance))


def test_plutos_point_lies_943_km_over_its_surface():
    pluto = real("pluto")
    assert pluto.state == "outside"
    assert round(pluto.heavy_path_km, -1) == 2130
    assert round(pluto.light_path_km) == 17_464
    assert round(pluto.height_km) == 943
    assert round(pluto.reach, 2) == 1.79
    assert round(pluto.round_d, 2) == 6.39
    assert (round(pluto.heavy_m_s), round(pluto.light_m_s)) == (24, 199)
    assert round(100 * pluto.momentum_share, 1) == 10.9


def test_pluto_is_a_good_eight_times_as_heavy_and_the_arms_are_the_other_way_round():
    pluto = real("pluto")
    assert round(1 / PAIRS["pluto"].ratio, 1) == 8.2
    assert round(100 * PAIRS["pluto"].ratio, 1) == 12.2
    assert round(pluto.light_path_km / pluto.heavy_path_km, 1) == 8.2


def test_the_moons_point_lies_1700_km_under_the_ground():
    moon = real("moon")
    assert moon.state == "inside"
    assert round(moon.heavy_path_km, -1) == 4670
    assert round(moon.height_km, -2) == -1700
    assert round(moon.heavy_m_s, 1) == 12.4
    assert round(moon.heavy_m_s * 3.6) == 45
    assert round(moon.round_d, 1) == 27.3
    # On its ellipse the point wanders, and never comes out.
    near, far = (moon.heavy_path_km * (1 + sign * MOON_ECCENTRICITY) for sign in (-1, 1))
    assert (round(near, -2), round(far, -2)) == (4400, 4900)
    assert far < moon.heavy_km
    assert round(100 * MOON_ECCENTRICITY, 1) == 5.5


def test_the_moons_point_comes_out_of_the_earth_at_524000_km():
    moon = real("moon")
    assert round(moon.edge_km, -3) == 524_000
    assert round(moon.edge_km / moon.apart_km, 2) == 1.36
    assert real("moon", 1.36).state == "inside"
    assert real("moon", 1.37).state == "outside"
    assert real("moon", moon.edge_km / moon.apart_km).state == "surface"


def test_the_suns_point_with_jupiter_lies_just_outside_it():
    jupiter = real("jupiter")
    assert jupiter.state == "outside"
    assert round(jupiter.heavy_path_km, -3) == 742_000
    assert round(jupiter.height_km, -3) == 47_000
    assert round(100 * (jupiter.reach - 1)) == 7
    assert round(1 / PAIRS["jupiter"].ratio, -1) == 1050
    assert round(jupiter.round_d / 365.25, 1) == 11.9
    assert round(jupiter.heavy_m_s, 1) == 12.5
    assert jupiter.reach * (1 - JUPITER_ECCENTRICITY) > 1
    # A tenth nearer it would lie inside.
    assert real("jupiter", 0.9).state == "inside"


def test_no_other_planet_brings_the_point_out_of_the_sun():
    sun = PAIRS["jupiter"]
    reach = {name: far * kg / (sun.heavy_kg + kg) / sun.heavy_km for name, (kg, far) in OTHERS.items()}
    assert max(reach, key=reach.__getitem__) == "saturn"
    assert round(reach["saturn"], 2) == 0.59
    assert real("earth").reach < 1


def test_the_earth_hardly_moves_the_sun():
    earth = real("earth")
    assert earth.state == "inside"
    assert round(earth.heavy_path_km) == 449
    assert round(100 * earth.heavy_m_s) == 9
    assert round(1 / PAIRS["earth"].ratio, -3) == 333_000


@pytest.mark.parametrize("pair", PAIRS)
def test_two_equal_masses_share_one_circle(pair):
    for distance in DISTANCE:
        even = figures(Setup(pair, 1.0, distance))
        assert even.state == "middle"
        assert even.heavy_path_km == pytest.approx(even.light_path_km)
        assert even.heavy_m_s == pytest.approx(even.light_m_s)
        assert even.momentum_share == 0.5
        # Outside both of them, on the whole track.
        assert even.reach > 2
        assert even.light_path_km > even.light_km


@pytest.mark.parametrize("pair", PAIRS)
@pytest.mark.parametrize("ratio", [1e-6, 3e-3, 0.4, 1.0])
def test_the_two_balance_about_the_point(pair, ratio):
    p, shown = PAIRS[pair], figures(Setup(pair, ratio, 0.7))
    light_kg = ratio * p.heavy_kg
    assert shown.heavy_path_km + shown.light_path_km == pytest.approx(shown.apart_km)
    assert p.heavy_kg * shown.heavy_path_km == pytest.approx(light_kg * shown.light_path_km)
    assert p.heavy_kg * shown.heavy_m_s == pytest.approx(light_kg * shown.light_m_s)
    turning = [p.heavy_kg * shown.heavy_m_s * shown.heavy_path_km, light_kg * shown.light_m_s * shown.light_path_km]
    assert shown.momentum_share == pytest.approx(turning[0] / sum(turning))
    # The pull bends each path just so far.
    pull = G * light_kg / (1000 * shown.apart_km) ** 2
    assert shown.heavy_m_s**2 / (1000 * shown.heavy_path_km) == pytest.approx(pull)
    assert (shown.edge_km / p.heavy_km) == pytest.approx(border(ratio))


def test_newtons_law_step_by_step_closes_both_circles_after_one_round():
    p, shown = PAIRS["pluto"], real("pluto")
    kg = (p.heavy_kg, p.ratio * p.heavy_kg)
    x = [-1000 * shown.heavy_path_km, 1000 * shown.light_path_km]
    y = [0.0, 0.0]
    vx, vy = [0.0, 0.0], [-shown.heavy_m_s, shown.light_m_s]
    steps = 4000
    dt = shown.round_d * 86_400 / steps

    def pulls():
        dx, dy = x[1] - x[0], y[1] - y[0]
        r3 = math.hypot(dx, dy) ** 3
        return [(G * kg[1] * dx / r3, G * kg[1] * dy / r3), (-G * kg[0] * dx / r3, -G * kg[0] * dy / r3)]

    pull = pulls()
    for _ in range(steps):
        for i in (0, 1):
            vx[i] += pull[i][0] * dt / 2
            vy[i] += pull[i][1] * dt / 2
            x[i] += vx[i] * dt
            y[i] += vy[i] * dt
        pull = pulls()
        for i in (0, 1):
            vx[i] += pull[i][0] * dt / 2
            vy[i] += pull[i][1] * dt / 2
        assert math.hypot(x[0], y[0]) == pytest.approx(1000 * shown.heavy_path_km, rel=1e-4)
    assert x[1] == pytest.approx(1000 * shown.light_path_km, rel=1e-4)
    assert abs(y[1]) < 1e-4 * x[1]


def test_a_lighter_body_made_heavier_grows_as_its_density_stays():
    assert figures(Setup("pluto", 8 * 0.12205, 1.0)).light_km == pytest.approx(2 * 606.0)


def test_the_checks_hold():
    for result in results("dancingpair"):
        assert result.deviation <= result.tolerance, result.key


@pytest.mark.parametrize(
    ("setup", "says"),
    [
        ({"pair": "mars"}, "no such pair"),
        ({"ratio": 0.0}, "a millionth"),
        ({"ratio": 1.01}, "a millionth"),
        ({"ratio": math.nan}, "a millionth"),
        ({"distance": 0.2}, "0.25 to 4"),
        ({"distance": math.inf}, "0.25 to 4"),
    ],
)
def test_what_the_page_cannot_set_is_refused(setup, says):
    with pytest.raises(ValueError, match=says):
        Setup(**setup)
