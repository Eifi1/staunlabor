"""One jump and gone: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import jumpoff as checks
from staunlabor.domain.experiments import escape_velocity as engine
from staunlabor.domain.experiments import jumpoff_figures

G0 = 9.80665
PAGE = engine.Leap()
WORLD = {name: replace(PAGE, diameter_m=d, density=rho) for name, (d, rho) in engine.WORLDS.items()}


def stepped(leap: engine.Leap, seconds: float, steps: int) -> float:
    """The height by Runge and Kutta, from the pull alone."""
    radius = leap.diameter_m / 2
    mu = 4 / 3 * math.pi * 6.6743e-11 * leap.density * radius**3
    h = seconds / steps
    x, v = radius, math.sqrt(2 * G0 * leap.jump_m)
    for _ in range(steps):
        a = -mu / x**2
        x2, v2 = x + h / 2 * v, v + h / 2 * a
        a2 = -mu / x2**2
        x3, v3 = x + h / 2 * v2, v + h / 2 * a2
        a3 = -mu / x3**2
        x4, v4 = x + h * v3, v + h * a3
        a4 = -mu / x4**2
        x += h / 6 * (v + 2 * v2 + 2 * v3 + v4)
        v += h / 6 * (a + 2 * a2 + 2 * a3 + a4)
    return x - radius


def test_the_jump_on_deimos():
    assert (PAGE.diameter_m, PAGE.density, PAGE.jump_m) == (12_540.0, 1395.0, 0.45)
    f = jumpoff_figures(PAGE)
    assert f"{f.speed_m_s:.1f} {3.6 * f.speed_m_s:.0f} {f.escape_m_s:.1f}" == "3.0 11 5.5"
    assert f"{f.top_m / 1000:.1f} {f.air_s / 60:.0f}" == "2.5 64"
    assert f.left_m_s is None and f.far_s is None
    # Somebody of 70 kg weighs there what 17 grams weigh here.
    assert f"{70_000 * f.gravity / G0:.0f}" == "17"


def test_the_largest_world_to_jump_off():
    def widest(density: float) -> float:
        return jumpoff_figures(replace(PAGE, density=density)).widest_m

    assert f"{widest(2000) / 1000:.1f} {widest(1395) / 1000:.1f} {widest(5513) / 1000:.1f}" == "5.6 6.7 3.4"
    # Four times as dense: half as large. Twice the height on Earth: larger by the root of two.
    assert widest(4000) == pytest.approx(widest(1000) / 2, rel=1e-12)
    higher = jumpoff_figures(replace(PAGE, jump_m=0.9)).widest_m
    assert higher / jumpoff_figures(PAGE).widest_m == pytest.approx(math.sqrt(2), rel=1e-12)


def test_at_the_largest_world_the_jump_turns_from_a_return_into_none():
    limit = jumpoff_figures(PAGE).widest_m
    assert jumpoff_figures(replace(PAGE, diameter_m=0.999 * limit)).top_m is None
    under = jumpoff_figures(replace(PAGE, diameter_m=1.001 * limit))
    assert under.top_m > 400 * limit / 2 and under.left_m_s is None


def test_bennu_the_moon_and_the_earth():
    bennu, moon, earth = (jumpoff_figures(WORLD[name]) for name in ("bennu", "moon", "earth"))
    assert f"{100 * bennu.escape_m_s:.0f} {bennu.left_m_s:.2f} {bennu.speed_m_s:.2f}" == "20 2.96 2.97"
    assert f"{bennu.speed_m_s / bennu.escape_m_s:.0f}" == "15"
    # To slip away from Bennu a jump of 2 mm on Earth would do.
    assert f"{1000 * bennu.escape_m_s**2 / (2 * G0):.0f}" == "2"
    assert f"{moon.top_m:.1f} {moon.air_s:.1f} {moon.escape_m_s / 1000:.1f}" == "2.7 3.7 2.4"
    assert f"{100 * earth.top_m:.0f} {earth.air_s:.1f} {earth.escape_m_s / 1000:.1f}" == "45 0.6 11.2"


def test_the_escape_speed_goes_with_the_size_and_the_root_of_the_density():
    f = jumpoff_figures(PAGE)
    assert jumpoff_figures(replace(PAGE, diameter_m=25_080.0)).escape_m_s == pytest.approx(2 * f.escape_m_s, rel=1e-12)
    assert jumpoff_figures(replace(PAGE, density=5580.0)).escape_m_s == pytest.approx(2 * f.escape_m_s, rel=1e-12)
    # Wikipedia's K, and OpenStax's √(2GM/R).
    assert f.escape_m_s == pytest.approx(2.364e-5 * 6270 * math.sqrt(1395), rel=1e-3)
    mass = 4 / 3 * math.pi * 6270**3 * 1395
    assert f.escape_m_s == pytest.approx(math.sqrt(2 * 6.6743e-11 * mass / 6270), rel=1e-12)
    assert f.gravity == pytest.approx(6.6743e-11 * mass / 6270**2, rel=1e-12)


def test_the_cyclist_on_deimos_leaves_the_ground_at_the_circles_speed():
    circle = math.sqrt(jumpoff_figures(PAGE).gravity * 6270)
    assert circle == pytest.approx(jumpoff_figures(PAGE).escape_m_s / math.sqrt(2), rel=1e-12)
    assert f"{3.6 * circle:.0f} {3.6 * jumpoff_figures(PAGE).escape_m_s:.0f}" == "14 20"


def test_the_jumper_on_the_force_plate():
    # Linthorne 2001: 2.71 m/s and 37.5 cm.
    assert f"{100 * 2.71**2 / (2 * 9.81):.0f}" == "37"
    assert jumpoff_figures(replace(PAGE, jump_m=0.375)).speed_m_s == pytest.approx(2.71, abs=0.005)


def test_what_the_page_says_it_leaves_out():
    # Legs that need not lift the weight, with the same push over 40 cm: √(2g(h + s)). Not enough for Deimos either.
    freed = math.sqrt(2 * G0 * (0.45 + 0.40))
    assert f"{freed:.1f}" == "4.1" and freed < jumpoff_figures(PAGE).escape_m_s
    # Bennu turns in 4.296 h.
    rim = math.pi * 490.06 / (4.296057 * 3600)
    assert f"{100 * rim:.0f}" == "10" and rim / jumpoff_figures(WORLD["bennu"]).escape_m_s == pytest.approx(
        0.5, abs=0.01
    )
    # Philae off the comet 67P (18.7 km³, 9.982·10¹² kg) at 38 cm/s: 360 m in the model, about a kilometre in truth.
    radius = (3 * 18.7e9 / (4 * math.pi)) ** (1 / 3)
    comet = engine.Leap(2 * radius, 9.982e12 / 18.7e9, 0.01)
    share = 0.38**2 / jumpoff_figures(comet).escape_m_s ** 2
    assert round(radius * share / (1 - share), -1) == 360


@pytest.mark.parametrize(
    ("leap", "times"),
    [
        (PAGE, (60.0, 1500.0, 1919.8, 3000.0)),
        (WORLD["bennu"], (1.0, 60.0, 1600.0)),
        (WORLD["moon"], (0.5, 1.8, 3.0)),
        (WORLD["earth"], (0.1, 0.3, 0.5)),
        (replace(PAGE, diameter_m=6800.0), (100.0, 5000.0)),
        (replace(PAGE, diameter_m=6700.0), (100.0, 5000.0)),
    ],
)
def test_the_flight_follows_the_pull(leap: engine.Leap, times: tuple[float, ...]):
    for t in times:
        assert engine.height_m(leap, t) == pytest.approx(stepped(leap, t, 20_000), rel=1e-7)


def test_the_flight_starts_and_ends_on_the_ground_with_its_top_halfway():
    for leap in (PAGE, WORLD["moon"], WORLD["earth"]):
        f = jumpoff_figures(leap)
        assert engine.height_m(leap, 0.0) == engine.height_m(leap, f.air_s) == engine.height_m(leap, 2 * f.air_s) == 0
        assert engine.height_m(leap, f.air_s / 2) == pytest.approx(f.top_m, rel=1e-9)


def test_who_is_gone_is_twenty_radii_up_at_the_time_given():
    for leap in (WORLD["bennu"], replace(PAGE, diameter_m=6700.0)):
        f = jumpoff_figures(leap)
        assert engine.height_m(leap, f.far_s) == pytest.approx(20 * leap.diameter_m / 2, rel=1e-9)
        assert f.top_m is None and f.air_s is None
        assert f.left_m_s**2 == pytest.approx(f.speed_m_s**2 - f.escape_m_s**2, rel=1e-9)


def test_just_at_the_escape_speed_the_flight_is_the_parabola():
    at = replace(PAGE, diameter_m=jumpoff_figures(PAGE).widest_m)
    near = replace(PAGE, diameter_m=at.diameter_m * (1 - 1e-6))
    for t in (100.0, 5000.0):
        assert engine.height_m(at, t) == pytest.approx(engine.height_m(near, t), rel=1e-5)
    # Rounding decides whether this one counts as gone; the time and the place hang together either way.
    gone = replace(at, diameter_m=at.diameter_m * (1 - 1e-8))
    far = jumpoff_figures(gone).far_s
    assert engine.height_m(gone, far) == pytest.approx(10 * gone.diameter_m, rel=1e-9)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    spelt = [f"{case.measured():.{digits}f}" for case, digits in zip(checks.CASES, (0, 2, 2, 0, 0, 0), strict=True)]
    assert spelt == ["11186", "5.54", "1.44", "4749", "2534", "3840"]
    salute = jumpoff_figures(checks._SALUTE)
    assert f"{salute.speed_m_s:.2f} {salute.top_m:.2f} {100 * checks._SALUTE.jump_m:.0f}" == "1.17 0.42 7"


def test_it_refuses_what_is_out_of_bounds():
    for change in (
        {"diameter_m": 9.0},
        {"diameter_m": math.nan},
        {"density": 99.0},
        {"density": 10_001.0},
        {"jump_m": 0.0},
        {"jump_m": 2.1},
    ):
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    for t in (-1.0, math.nan, math.inf):
        with pytest.raises(ValueError):
            engine.height_m(PAGE, t)
