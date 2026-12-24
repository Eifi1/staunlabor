"""Fast when near, slow when far (``kepler_areas.py``, the page ``areas``): the closed form against
the path stepped by Runge-Kutta, equal areas over many paths, Newton's triangles, every figure the
page's words state, and what the engine refuses."""

from __future__ import annotations

import math
from itertools import pairwise, product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import kepler_areas as e

COMET = e.Orbit()
MERCURY = e.Orbit(*e.BODIES["mercury"])
EARTH = e.Orbit(*e.BODIES["earth"])
#: "Halley's orbital period has varied between 74 and 80 years since 240 BC." (Wikipedia, "Halley's Comet")
HALLEY_LAPS_Y = (74, 80)
KM_S = e.AU_KM / e.DAY_S


def _orbits():
    for a, ecc, parts in product((0.3, 1, 20), (0, 0.0167, 0.5, 0.9673, e.MOST_E), (2, 7, 24)):
        yield e.Orbit(a, ecc, parts)


def _fan(places):
    """The area between the sun and a line of places, triangle by triangle."""
    return sum(p[0] * q[1] - q[0] * p[1] for p, q in pairwise(places)) / 2


def _pull(state):
    x, y, vx, vy = state
    k = -e.GM_AU3_D2 / math.hypot(x, y) ** 3
    return (vx, vy, k * x, k * y)


def _rk4(state, h):
    def moved(k, by):
        return tuple(s + by * d for s, d in zip(state, k, strict=True))

    k1 = _pull(state)
    k2 = _pull(moved(k1, h / 2))
    k3 = _pull(moved(k2, h / 2))
    k4 = _pull(moved(k3, h))
    return tuple(s + h / 6 * (a + 2 * b + 2 * c + d) for s, a, b, c, d in zip(state, k1, k2, k3, k4, strict=True))


# ── the path ────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("orbit", [EARTH, MERCURY, e.Orbit(3.0, 0.7)])
def test_the_closed_form_is_the_path_the_pull_makes(orbit):
    first = e.at(orbit, 0.0)
    state = (first.x_au, first.y_au, first.vx_km_s / KM_S, first.vy_km_s / KM_S)
    steps = 20_000
    for i in range(1, steps + 1):
        state = _rk4(state, e.period_d(orbit) / steps)
        if i % 2500 == 0:
            moment = e.at(orbit, i / steps)
            assert (moment.x_au, moment.y_au) == pytest.approx(state[:2], abs=1e-6)
            assert (moment.vx_km_s, moment.vy_km_s) == pytest.approx((state[2] * KM_S, state[3] * KM_S), abs=1e-4)


def test_keplers_equation_holds_and_the_speed_is_the_energys():
    for orbit in _orbits():
        for i in range(101):
            share = i / 100
            angle = e.helper_angle(orbit.e, share)
            assert angle - orbit.e * math.sin(angle) == pytest.approx(math.tau * share, abs=1e-12)
            moment = e.at(orbit, share)
            assert moment.r_au == pytest.approx(math.hypot(moment.x_au, moment.y_au))
            energys = math.sqrt(e.GM_AU3_D2 * (2 / moment.r_au - 1 / orbit.a_au)) * KM_S
            assert moment.speed_km_s == pytest.approx(energys)


def test_newtons_method_settles_within_twelve_steps_for_every_path():
    # The engine stops at 60; were they used up, the equation above would not hold to 1e-12 either.
    for ecc, i in product((0.0, 0.2, 0.8, 0.9673, e.MOST_E), range(1, 500)):
        mean, angle, steps = math.pi * i / 500, math.pi, 0
        while True:
            steps += 1
            step = (angle - ecc * math.sin(angle) - mean) / (1 - ecc * math.cos(angle))
            angle -= step
            if abs(step) < 1e-14:
                break
        assert steps <= 12


# ── the areas ───────────────────────────────────────────────────────────────


def test_every_piece_of_a_lap_has_the_same_area():
    for orbit in _orbits():
        shown = e.figures(orbit)
        assert shown.piece_au2 * orbit.parts == pytest.approx(math.pi * orbit.a_au * e.half_width_au(orbit))
        for k in range(orbit.parts):
            places = e.sweep(orbit, k / orbit.parts, (k + 1) / orbit.parts, 801)
            assert _fan(places) == pytest.approx(shown.piece_au2, rel=2e-5)


def test_near_and_far_distance_times_speed_is_the_same_and_twice_the_area_a_day():
    for orbit in _orbits():
        shown = e.figures(orbit)
        assert shown.near_au * shown.near_km_s == pytest.approx(shown.far_au * shown.far_km_s)
        assert shown.near_au * shown.near_km_s / KM_S / 2 == pytest.approx(shown.piece_au2 / shown.piece_d)
        assert shown.ratio == pytest.approx(shown.near_km_s / shown.far_km_s)
        for i in range(20):
            m = e.at(orbit, i / 20)
            swept = (m.x_au * m.vy_km_s - m.y_au * m.vx_km_s) / KM_S / 2
            assert swept == pytest.approx(shown.piece_au2 / shown.piece_d)


def test_the_near_half_takes_the_share_the_triangle_leaves_it():
    for orbit in _orbits():
        # The end of the short axis: a quarter of the helper angle round.
        shown = e.figures(orbit)
        moment = e.at(orbit, shown.near_half / 2)
        assert moment.x_au == pytest.approx(-orbit.a_au * orbit.e, abs=1e-9)
        assert moment.y_au == pytest.approx(e.half_width_au(orbit))


def test_a_tug_of_any_size_towards_the_sun_keeps_the_triangles_area():
    a, b = (3.0, -1.0), (2.5, 0.8)
    first = _fan([a, b])
    for tug in (0.0, 0.2, 0.36, 1.0, 5.0, -0.7):
        # On as far again, straight ahead; and from there along the line from b to the sun.
        c = (2 * b[0] - a[0], 2 * b[1] - a[1])
        moved = (c[0] - tug * b[0], c[1] - tug * b[1])
        assert _fan([b, c]) == pytest.approx(first)
        assert _fan([b, moved]) == pytest.approx(first)
    # One that does not point at the sun changes it.
    assert _fan([b, (c[0] + 0.3, c[1])]) != pytest.approx(first)


def test_the_days_within_a_distance_are_those_of_the_path():
    for orbit in (COMET, MERCURY, EARTH, e.Orbit(3.0, 0.7)):
        for r in (0.4, 0.9, 1.0, 1.4, 30.07):
            days = e.inside_d(orbit, r)
            share = days / e.period_d(orbit) / 2
            if 0 < share < 0.5:
                assert e.at(orbit, share).r_au == pytest.approx(r)
    assert e.inside_d(e.Orbit(2.0, 0.1), 1.0) == 0
    assert e.inside_d(MERCURY, 1.0) == e.period_d(MERCURY)
    assert e.inside_d(e.Orbit(1.0, 0.0), 1.0) == 0


# ── the page's figures ──────────────────────────────────────────────────────


def test_the_comet_rushes_past_in_months_and_dawdles_for_decades():
    shown = e.figures(COMET)
    assert shown.period_d / e.YEAR_D == pytest.approx(76.0, abs=0.05)
    assert HALLEY_LAPS_Y[0] < shown.period_d / e.YEAR_D < HALLEY_LAPS_Y[1]
    assert shown.near_au == pytest.approx(0.59, abs=0.005)
    assert shown.far_au == pytest.approx(35.3, abs=0.05)
    assert shown.near_km_s == pytest.approx(54.5, abs=0.05)
    assert shown.far_km_s == pytest.approx(0.91, abs=0.005)
    assert shown.ratio == pytest.approx(60, abs=0.5)
    # Nearer the sun than the earth: 78 days. Beyond Neptune (30.07 au): 36 years.
    assert shown.inside_d == pytest.approx(78, abs=0.5)
    assert (shown.period_d - e.inside_d(COMET, 30.07)) / e.YEAR_D == pytest.approx(36, abs=0.05)
    assert shown.near_half == pytest.approx(0.192, abs=0.0005)
    assert shown.near_half * shown.period_d / e.YEAR_D == pytest.approx(14.6, abs=0.05)
    # The sun's pull in the units of the page's legends, m³/s² and km³/s².
    assert pytest.approx(1.327e20, rel=0.0005) == e.GM_AU3_D2 * (e.AU_KM * 1000) ** 3 / e.DAY_S**2
    assert shown.piece_d / e.YEAR_D == pytest.approx(6.3, abs=0.05)
    assert shown.piece_au2 == pytest.approx(21.4, abs=0.05)


def test_the_real_comet_comes_back_half_a_year_sooner_than_the_model_has_it():
    # Horizons' two nearest points: 9 February 1986 and 28 July 2061.
    real = 2474034.220118932426 - 2446470.958959587850
    assert real / e.YEAR_D == pytest.approx(75.5, abs=0.05)
    assert e.period_d(COMET) / e.YEAR_D - real / e.YEAR_D == pytest.approx(0.5, abs=0.05)


def test_mercury_and_the_earth_as_nasa_has_them():
    shown = e.figures(MERCURY)
    assert shown.period_d == pytest.approx(87.969, abs=0.002)
    assert shown.near_km_s == pytest.approx(58.97, abs=0.006)
    assert shown.far_km_s == pytest.approx(38.86, abs=0.006)
    assert shown.ratio == pytest.approx(1.52, abs=0.005)
    shown = e.figures(EARTH)
    assert shown.period_d == pytest.approx(365.256, abs=0.002)
    assert shown.near_km_s == pytest.approx(30.29, abs=0.005)
    assert shown.far_km_s == pytest.approx(29.29, abs=0.005)
    assert shown.near_au * e.AU_KM / 1e6 == pytest.approx(147.1, abs=0.05)
    assert shown.far_au * e.AU_KM / 1e6 == pytest.approx(152.1, abs=0.05)


def test_the_northern_winter_half_of_the_year_is_seven_and_a_half_days_shorter():
    p = e.EARTH_PERIHELION_DEG
    winter = e.days_between(EARTH, 360 - p, 540 - p)
    summer = e.days_between(EARTH, 180 - p, 360 - p)
    assert winter == pytest.approx(179, abs=0.5)
    assert summer == pytest.approx(186, abs=0.5)
    assert summer - winter == pytest.approx(7.6, abs=0.05)
    assert winter + summer == pytest.approx(e.period_d(EARTH))


def test_on_a_circle_nothing_is_near_or_far():
    shown = e.figures(e.Orbit(5.0, 0.0))
    assert shown.ratio == 1
    assert shown.near_half == 0.5
    assert shown.near_km_s == pytest.approx(shown.far_km_s)
    assert e.at(e.Orbit(5.0, 0.0), 0.3).speed_km_s == pytest.approx(shown.near_km_s)


# ── the bounds, the checks ──────────────────────────────────────────────────


def test_it_refuses_what_is_out_of_bounds():
    for a in (0.2, 21, math.nan):
        with pytest.raises(ValueError, match=r"0\.3 to 20 au"):
            e.Orbit(a_au=a)
    for ecc in (-0.1, 0.99, math.nan):
        with pytest.raises(ValueError, match=r"0 to 0\.98"):
            e.Orbit(e=ecc)
    for parts in (1, 25, 3.5):
        with pytest.raises(ValueError, match="2 to 24 pieces"):
            e.Orbit(parts=parts)
    for share in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="one lap"):
            e.at(COMET, share)
    with pytest.raises(ValueError, match="a later end"):
        e.sweep(COMET, 0.5, 0.4, 10)
    with pytest.raises(ValueError, match="two places"):
        e.sweep(COMET, 0.4, 0.5, 1)


def test_the_checks_hold():
    results = {r.key: r for r in checks.results("areas")}
    assert list(results) == ["nearest", "farthest", "millennium", "mercury", "winter", "piece"]
    for result in results.values():
        assert result.deviation <= result.tolerance, result.key
    assert results["farthest"].deviation == pytest.approx(0.0042, abs=0.0002)
    assert results["millennium"].deviation == pytest.approx(0.0008, abs=0.0001)
