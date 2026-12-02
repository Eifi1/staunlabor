"""Newton's cannon: the closed forms against the sources' figures, the time
loop against the tests' own integrator, the energy and the angular momentum it
keeps, where a slow shot lands against the orbit equation and a straight fall
against the radial Kepler fall, the speeds either side of landing and of
escape, every figure the page's prose states, and its checks.

The figures are asserted twice where the catalogue states them: the engine's
number, and the German sentence that quotes it (the fallback language, from
which the six others are translated), so a sentence cannot keep a figure the
engine no longer gives.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import newton_cannon as nc
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
DE = json.loads((ROOT / "frontend/src/shared/i18n/locales/de-CH.json").read_text(encoding="utf-8"))["experiments"]
PAGE = DE["orbit"]
CASES = DE["checks"]["cases"]["orbit"]

#: The Earth, written out again as the checks do.
MU = 3.986004418e14
R = 6.371e6

#: The page's mountain.
H = 200e3


def _de(x: float, digits: int) -> str:
    """A number as the German page writes it: a decimal point."""
    return f"{x:.{digits}f}"


def _until(c: nc.Cannon, done) -> nc.Flight:
    """The page's loop, step by step, until ``done(flight, lap)``."""
    flight = nc.begin(c)
    for _ in range(round(nc.MAX_S / nc.STEP_S)):
        flight, lap = nc.advance(flight)
        if done(flight, lap):
            return flight
    raise AssertionError("never got there")


def _landed(c: nc.Cannon) -> nc.Flight:
    flight = _until(c, lambda f, _lap: f.outcome != "flying")
    assert flight.outcome == "landed"
    return flight


def _first_lap(c: nc.Cannon) -> tuple[nc.Flight, nc.Lap]:
    flight = nc.begin(c)
    for _ in range(round(nc.MAX_S / nc.STEP_S)):
        flight, lap = nc.advance(flight)
        if lap is not None:
            return flight, lap
    raise AssertionError("no lap")


def _pull(_t: float, y: list[float]) -> list[float]:
    x, z, vx, vz = y
    r2 = x * x + z * z
    a = -MU / (r2 * math.sqrt(r2))
    return [vx, vz, a * x, a * z]


def _by_hand_landing_m(height_m: float, speed_m_s: float) -> float:
    """The orbit equation: launched level and slower than the circle, the
    mountain is the far end; the ball lands where r = R, cos ψ = (1 − p/R)/e."""
    r0 = R + height_m
    p = (r0 * speed_m_s) ** 2 / MU
    e = 1 - p / r0
    return R * math.acos((1 - p / R) / e)


# ── the closed forms ─────────────────────────────────────────────────────────


def test_the_circle_and_the_escape_speed_are_the_sources_figures():
    # Escape velocity (Wikipedia): 11.186 km/s from the ground, √2 times the circle.
    assert nc.escape_speed_m_s(0.0) / 1000 == pytest.approx(11.186, abs=5e-4)
    for h in (0.0, H, nc.MAX_HEIGHT_M):
        assert nc.escape_speed_m_s(h) == pytest.approx(math.sqrt(2) * nc.circular_speed_m_s(h), rel=1e-15)
        assert nc.circular_speed_m_s(h) == pytest.approx(math.sqrt(MU / (R + h)), rel=1e-15)
    # "about 11.0 km/s at a low Earth orbit of 200 km", "approximately 7.8 km/s".
    assert round(nc.escape_speed_m_s(H) / 1000, 1) == 11.0
    assert round(nc.circular_speed_m_s(H) / 1000, 1) == 7.8


def test_a_lap_just_above_the_ground_takes_schuler_s_84_minutes():
    # Schuler tuning (Wikipedia): "about 84.4 minutes", with g = 9.81 m/s².
    assert nc.circular_period_s(0.0) / 60 == pytest.approx(84.35, abs=0.005)
    assert 2 * math.pi * math.sqrt(R / 9.81) / 60 == pytest.approx(84.4, abs=0.05)
    assert nc.circular_period_s(H) / 60 == pytest.approx(88.35, abs=0.005)


def test_the_far_side_and_the_lap_follow_from_the_energy_and_the_angular_momentum():
    c = nc.Cannon(height_m=H, speed_m_s=10_000.0)
    r0, v0 = c.radius_m, c.speed_m_s
    far = nc.far_side_m(c)
    assert far is not None
    # Both apsides: the same energy and r·v.
    assert 0.5 * (r0 * v0 / far) ** 2 - MU / far == pytest.approx(0.5 * v0**2 - MU / r0, rel=1e-12)
    # Vis-viva's semi-major axis, and Kepler's third law on it.
    a = 1 / (2 / r0 - v0**2 / MU)
    assert (r0 + far) / 2 == pytest.approx(a, rel=1e-12)
    period = nc.period_s(c)
    assert period == pytest.approx(2 * math.pi * math.sqrt(a**3 / MU), rel=1e-12)
    # On the circle the far side is the mountain, and from the escape speed on there is none.
    on_circle = nc.Cannon(height_m=H, speed_m_s=nc.circular_speed_m_s(H))
    assert nc.far_side_m(on_circle) == pytest.approx(on_circle.radius_m, rel=1e-12)
    assert nc.far_side_m(nc.Cannon(height_m=H, speed_m_s=nc.escape_speed_m_s(H))) is None
    assert nc.period_s(nc.Cannon(height_m=H, speed_m_s=11_100.0)) is None


def test_the_grazing_speed_s_ellipse_touches_the_ground_on_the_far_side():
    v = nc.grazing_speed_m_s(H)
    far = nc.far_side_m(nc.Cannon(height_m=H, speed_m_s=v))
    assert far == pytest.approx(R, rel=1e-12)
    assert nc.grazing_speed_m_s(0.0) == pytest.approx(nc.circular_speed_m_s(0.0), rel=1e-15)


# ── the time loop ────────────────────────────────────────────────────────────


def test_the_loop_flies_the_ellipse_as_a_ten_times_finer_integrator_does():
    c = nc.Cannon(height_m=H, speed_m_s=10_000.0)
    flight = nc.begin(c)
    for _ in range(25_000):
        flight, _lap = nc.advance(flight)
    ref = rk4(_pull, list(nc.start(c)), 0.1, 25_000.0, sample_every=250_000)
    gap = math.hypot(flight.y[0] - ref.states[0][-1], flight.y[1] - ref.states[1][-1])
    # The constants' comment: far below a millimetre a lap.
    assert gap < 1e-3


def test_energy_and_angular_momentum_stay_over_a_whole_ellipse():
    c = nc.Cannon(height_m=H, speed_m_s=10_000.0)
    y0 = nc.start(c)
    after, lap = _first_lap(c)
    assert nc.energy_per_kg(after.y) == pytest.approx(nc.energy_per_kg(y0), rel=1e-9)
    assert nc.angular_momentum_per_kg(after.y) == pytest.approx(nc.angular_momentum_per_kg(y0), rel=1e-9)
    # The lap is Kepler's, to the interpolated step.
    assert lap.period_s == pytest.approx(nc.period_s(c), rel=1e-9)


def test_the_circle_keeps_its_height_and_its_lap():
    for h in (0.0, H):
        c = nc.Cannon(height_m=h, speed_m_s=nc.circular_speed_m_s(h))
        flight = nc.begin(c)
        lowest = highest = c.radius_m
        laps = []
        for _ in range(3 * round(nc.circular_period_s(h))):
            flight, lap = nc.advance(flight)
            r = math.hypot(flight.y[0], flight.y[1])
            lowest, highest = min(lowest, r), max(highest, r)
            if lap:
                laps.append(lap.period_s)
        assert flight.outcome == "flying", "the circle from the ground skims it without landing"
        assert highest - lowest < 1e-6
        assert len(laps) >= 2
        for period in laps:
            assert period == pytest.approx(nc.circular_period_s(h), rel=1e-12)


def test_a_slow_shot_lands_where_the_orbit_equation_puts_it():
    for v in (1000.0, 3000.0, 6000.0, 7000.0, 7500.0, 7700.0):
        flight = _landed(nc.Cannon(height_m=H, speed_m_s=v))
        # A millimetre below the ground, on a way down at least 1° steep: under 6 cm.
        assert nc.ground_m(flight) == pytest.approx(_by_hand_landing_m(H, v), abs=0.06)
        assert math.hypot(flight.y[0], flight.y[1]) == pytest.approx(R, rel=1e-15)
    flight = _landed(nc.Cannon(height_m=nc.MAX_HEIGHT_M, speed_m_s=3000.0))
    assert nc.ground_m(flight) == pytest.approx(_by_hand_landing_m(nc.MAX_HEIGHT_M, 3000.0), abs=0.06)


def test_a_ball_let_fall_lands_at_the_foot_when_the_radial_kepler_fall_says():
    flight = _landed(nc.Cannon(height_m=H, speed_m_s=0.0))
    r0 = R + H
    x = R / r0
    fall = math.sqrt(r0**3 / (2 * MU)) * (math.sqrt(x * (1 - x)) + math.acos(math.sqrt(x)))
    assert flight.t == pytest.approx(fall, rel=1e-8)
    assert nc.ground_m(flight) == 0.0


def test_just_below_the_grazing_speed_the_ball_lands_and_just_above_it_flies_round():
    v = nc.grazing_speed_m_s(H)
    below = _landed(nc.Cannon(height_m=H, speed_m_s=v - 1.0))
    # Nearly halfway round, where the ellipse comes down to the ground; the
    # landing's millimetre of slack is a quarter of a metre on a way down this flat.
    assert below.around_rad > 0.9 * math.pi
    assert nc.ground_m(below) == pytest.approx(_by_hand_landing_m(H, v - 1.0), abs=0.3)
    above, _lap = _first_lap(nc.Cannon(height_m=H, speed_m_s=v + 1.0))
    assert above.outcome == "flying"


def test_a_ball_past_the_picture_leaves_it_whether_or_not_it_would_come_back():
    bound = nc.run(nc.Cannon(height_m=H, speed_m_s=10_800.0), 20_000.0)
    free = nc.run(nc.Cannon(height_m=H, speed_m_s=11_100.0), 20_000.0)
    assert bound.outcome == free.outcome == "away"
    assert math.hypot(bound.x_m[-1], bound.y_m[-1]) >= nc.FAR_M
    assert nc.period_s(nc.Cannon(height_m=H, speed_m_s=10_800.0)) is not None


def test_a_run_samples_every_thirty_steps_and_ends_at_the_landing():
    r = nc.run(nc.Cannon(), 3600.0)
    assert r.outcome == "landed"
    assert r.t[1] == nc.SAMPLE_EVERY * nc.STEP_S
    assert r.t[-1] == r.end_s
    assert r.ground_m == pytest.approx(_by_hand_landing_m(H, 6000.0), abs=0.06)


def test_the_engine_refuses_what_it_does_not_model():
    for bad in ({"height_m": -1.0}, {"height_m": 2_000_001.0}, {"speed_m_s": -1.0}, {"speed_m_s": 15_001.0}):
        with pytest.raises(ValueError):
            nc.Cannon(**bad)
    with pytest.raises(ValueError):
        nc.run(nc.Cannon(), 0.0)
    with pytest.raises(ValueError):
        nc.run(nc.Cannon(), nc.MAX_S + 1)


# ── the page's prose ─────────────────────────────────────────────────────────


def test_the_ball_falls_as_far_in_a_second_as_the_ground_drops_over_7_9_km():
    g = MU / R**2
    assert round(g, 2) == 9.82
    assert _de(0.5 * g, 1) == "4.9"
    assert _de(math.sqrt(R**2 + 7900.0**2) - R, 1) == "4.9"
    assert _de(nc.circular_speed_m_s(0.0) / 1000, 1) == "7.9"
    fall = PAGE["sweet"]["fall"]
    assert "4.9 m" in fall and "7.9 km" in fall
    assert "9.82 m/s²" in PAGE["model"]["gravity"]


def test_the_closed_forms_the_model_quotes():
    circle, period, escape = PAGE["model"]["circle"], PAGE["model"]["period"], PAGE["model"]["escape"]
    assert f"{_de(nc.circular_speed_m_s(0.0) / 1000, 2)} km/s" in circle
    assert f"{_de(nc.circular_speed_m_s(H) / 1000, 2)} km/s" in circle
    assert f"{_de(nc.circular_period_s(0.0) / 60, 1)} Minuten" in period
    assert f"{_de(nc.circular_period_s(H) / 60, 1)} Minuten" in period
    assert f"{_de(nc.escape_speed_m_s(0.0) / 1000, 2)} km/s" in escape
    assert f"{_de(nc.escape_speed_m_s(H) / 1000, 2)} km/s" in escape


def test_the_landings_the_trick_quotes():
    lands = PAGE["sweet"]["lands"]
    for v, km in ((6000.0, 1936), (7000.0, 3310), (7500.0, 5911)):
        assert round(nc.ground_m(_landed(nc.Cannon(height_m=H, speed_m_s=v))) / 1000) == km
        assert f"{v / 1000:g} km/s nach {km} km" in lands
    assert f"Ab {_de(nc.grazing_speed_m_s(H) / 1000, 2)} km/s" in lands
    assert f"{_de(nc.circular_speed_m_s(H) / 1000, 2)} km/s der Kreisbahn" in lands


def test_the_ellipse_the_trick_quotes():
    c = nc.Cannon(height_m=H, speed_m_s=10_000.0)
    far = nc.far_side_m(c)
    assert far is not None
    ellipse = PAGE["sweet"]["ellipse"]
    assert f"bis {_de(far / R, 1)} Erdradien" in ellipse
    _flight, lap = _first_lap(c)
    assert f"nach {_de(lap.period_s / 3600, 1)} Stunden" in ellipse
    assert f"Ab {_de(nc.escape_speed_m_s(H) / 1000, 2)} km/s" in ellipse


def test_the_computed_part_states_the_tolerance_the_tests_hold():
    assert "10⁻⁹" in PAGE["computed"]["system"]
    assert "einer Sekunde" in PAGE["computed"]["system"] and nc.STEP_S == 1.0


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_check_meets_its_tolerance_and_its_words_quote_its_figures():
    results = {r.key: r for r in checks.results("orbit")}
    assert set(results) == {"circle", "low_lap", "escape", "energy", "lands"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{_de(results['circle'].expected, 3)} km/s" in CASES["circle"]["why"]
    assert f"{_de(results['circle'].expected, 3)} km/s" in CASES["circle"]["setting"]
    assert f"{_de(results['low_lap'].expected, 3)} Minuten" in CASES["low_lap"]["why"]
    assert f"{_de(nc.circular_speed_m_s(0.0) / 1000, 3)} km/s" in CASES["low_lap"]["setting"]
    assert f"{_de(results['escape'].expected, 3)} km/s" in CASES["escape"]["why"]
    assert f"−{_de(-results['energy'].expected, 3)} MJ/kg" in CASES["energy"]["why"]
    assert f"{_de(results['lands'].expected, 2)} km" in CASES["lands"]["why"]
    # The landing's millimetre of slack, along the shallow way down.
    slack = abs(results["lands"].measured - results["lands"].expected) * 1e6
    assert round(slack) == 9 and "9 mm" in CASES["lands"]["why"]
    assert f"{results['lands'].deviation:.0e}" == "3e-09" and "3 · 10⁻⁹" in CASES["lands"]["why"]


def test_the_energy_check_runs_round_the_ellipse_the_trick_names():
    c = nc.Cannon(height_m=H, speed_m_s=10_000.0)
    steps = math.ceil(nc.period_s(c) / nc.STEP_S)
    assert f"{steps // 1000} {steps % 1000:03d} Schritte" in CASES["energy"]["why"]
    assert f"bis {_de(nc.far_side_m(c) / R, 1)} Erdradien" in CASES["energy"]["setting"]
    assert f"{_de(nc.period_s(c) / 3600, 1)} Stunden" in CASES["energy"]["setting"]
