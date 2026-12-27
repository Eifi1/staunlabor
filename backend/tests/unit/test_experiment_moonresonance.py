"""The engine of the three moons in step against what its page states.

Every figure in the page's sentences is asserted here: the laps' ratios, 2.007 and 2.015; the meeting places' 0.74° a day and 487
days for once round; the angle's 180° to within 0.2°; the small swing's 5.6 years; 120° ahead that holds for twelve years and 125° that does not, and 120° lost
after 23;
0.2 % longer that holds and 0.2 % shorter that does not; two and a half minutes in a tenth of a percent; Ganymede a quarter of a
lap away. That the pull brings Io back is seen in its laps. One run is stepped again by Runge and Kutta's rule, without ellipses.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import moonresonance as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import laplace_resonance as engine
from staunlabor.domain.experiments import moonresonance_figures, moonresonance_run, moonresonance_sky

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
ALONE = replace(PAGE, pull=False)


@cache
def track(setup: engine.Setup) -> engine.Track:
    return moonresonance_run(setup)


@cache
def figures(setup: engine.Setup) -> engine.MoonFigures:
    return moonresonance_figures(track(setup))


def _text() -> dict:
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/moonresonance/de-CH.json"
    return json.loads(root.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["moonresonance"]


def angles(setup: engine.Setup) -> list[float]:
    return [moonresonance_sky(track(setup), day).angle for day in range(0, engine.RUN_DAYS + 1, engine.SAMPLE_DAYS)]


def test_one_two_four_is_only_nearly_right():
    f = figures(PAGE)
    assert f"{f.europa_days / f.io_days:.3f}" == "2.007"
    assert f"{f.ganymede_days / f.europa_days:.3f}" == "2.015"
    for found, measured in zip((f.io_days, f.europa_days, f.ganymede_days), engine.LAPS_DAYS, strict=True):
        assert found == pytest.approx(measured, rel=1e-6)


def test_both_meeting_places_wander_backwards_at_one_pace_once_round_in_487_days():
    f = figures(PAGE)
    assert f"{-f.inner_rate:.2f}" == f"{-f.outer_rate:.2f}" == "0.74"
    assert f"{360 / -f.inner_rate:.0f}" == "487"
    # Measured, by NASA's laps alone.
    io, europa, ganymede = (360 / lap for lap in engine.LAPS_DAYS)
    assert f"{io - 2 * europa:.2f}" == f"{europa - 2 * ganymede:.2f}" == "0.74"


def test_undisturbed_the_angle_stays_at_180_degrees_to_within_a_fifth():
    f = figures(PAGE)
    assert f.outcome == "kept"
    assert f"{max(f.highest - 180, 180 - f.lowest):.1f}" == "0.2"
    assert f.swing_days is None and f.lost_day is None


def test_ganymede_is_a_quarter_of_a_lap_away_whenever_io_and_europa_meet():
    for day in range(0, engine.RUN_DAYS, 73):
        now = moonresonance_sky(track(PAGE), day)
        assert now.onlooker - now.inner == pytest.approx(90, abs=0.15)
    # At such a meeting, both longitudes are the meeting place and Ganymede's is the onlooker's.
    row = track(PAGE)
    for k in range(5):
        # The days from the start until Io is once more round than Europa, k times.
        day = 360 * k / (360 / 1.769138 - 360 / 3.551181)
        now = moonresonance_sky(row, day)
        assert (now.io - now.europa) % 360 == pytest.approx(0, abs=0.1) or (now.io - now.europa) % 360 > 359.9
        assert abs((now.ganymede - now.onlooker + 90) % 180 - 90) < 0.3


@pytest.mark.parametrize("ahead", [1.0, 2.0, 5.0])
def test_a_small_swing_takes_5_6_years(ahead: float):
    f = figures(replace(PAGE, ahead_deg=ahead))
    assert f.outcome == "swings" and f"{(f.swing_days or 0) / 365:.1f}" == "5.6"


def test_a_large_swing_takes_longer_roughly_as_a_pendulum_s_does():
    small, large = (figures(replace(PAGE, ahead_deg=d)) for d in (5.0, 90.0))
    assert large.swing_days is not None and small.swing_days is not None
    # A pendulum let go at 90 degrees takes 1.18 times as long; here the moon has more ways to swing, and it is 1.10.
    assert 1.05 < large.swing_days / small.swing_days < 1.2


def test_io_ahead_runs_longer_laps_and_io_behind_shorter_ones():
    """The first 500 days: what brings it back."""

    def lap(ahead: float) -> float:
        row = track(replace(PAGE, ahead_deg=ahead)).io
        return 360 * 500 / (row[100] - row[0])

    assert lap(-60.0) < lap(0.0) < lap(60.0)


def test_how_far_io_may_be_put_out_of_step():
    assert [figures(replace(PAGE, ahead_deg=d)).outcome for d in (120.0, 125.0)] == ["swings", "lost"]
    assert [figures(replace(PAGE, longer_percent=p)).outcome for p in (0.2, -0.2)] == ["swings", "lost"]
    # A tenth of a percent of a lap.
    assert engine.LAPS_DAYS[0] * 86_400 * 0.001 / 60 == pytest.approx(2.5, abs=0.06)


def test_so_near_the_edge_the_step_is_lost_later(monkeypatch):
    """The page's twelve years are the run's length, not the model's limit: run twice as long, 120 degrees goes in year 23."""
    monkeypatch.setattr(engine, "RUN_DAYS", 2 * 4380)
    late = moonresonance_figures(moonresonance_run(replace(PAGE, ahead_deg=120.0)))
    assert late.outcome == "lost" and late.lost_day is not None
    assert f"{late.lost_day / 365.25:.0f}" == "23"
    limits = _text()["computed"]["limits"]
    assert "In den zwölf Jahren" in limits and "nach 23 Jahren" in limits


def test_without_the_pull_nothing_brings_the_angle_back():
    alone = angles(ALONE)
    assert figures(ALONE).outcome == "alone"
    # It moves on evenly, to one side, but for the small wobble of ellipses round a flattened planet.
    pace = (alone[-1] - alone[0]) / (len(alone) - 1)
    assert pace > 0 and all(abs(angle - 180 - pace * k) < 0.2 for k, angle in enumerate(alone))
    disturbed = replace(PAGE, longer_percent=0.1)
    assert figures(disturbed).outcome == "swings"
    # With the pull off, the same disturbance carries the angle more than twice round.
    without = angles(replace(disturbed, pull=False))
    assert abs(without[-1] - without[0]) > 720


def test_the_day_the_step_is_lost_is_the_first_on_which_the_meeting_places_fall_together():
    lost = replace(PAGE, longer_percent=-0.3)
    row, day = angles(lost), figures(lost).lost_day
    assert day is not None
    k = day // engine.SAMPLE_DAYS
    assert all(0 < angle < 360 for angle in row[:k]) and not 0 < row[k] < 360


def test_the_ends_of_the_sliders_all_have_an_answer():
    for ahead in (-150.0, 150.0):
        for longer in (-0.3, 0.3):
            f = figures(engine.Setup(ahead, longer))
            assert f.outcome in ("swings", "lost") and (f.lost_day is None) == (f.outcome == "swings")


def _pulls(state: list[float]) -> list[float]:
    """Places and velocities (km, km/s) of the three moons to their rates of change, straight from Newton."""
    out = list(state[6:])
    for i in range(3):
        x, y = state[2 * i], state[2 * i + 1]
        r = math.hypot(x, y)
        round_part = (engine.GM_JUPITER + engine.GM_MOONS[i]) / r**3
        flat_part = 1.5 * engine.J2 * engine.RADIUS_KM**2 * engine.GM_JUPITER / r**5
        ax, ay = -(round_part + flat_part) * x, -(round_part + flat_part) * y
        for j in range(3):
            if j != i:
                ox, oy, gm = state[2 * j], state[2 * j + 1], engine.GM_MOONS[j]
                gap, far = math.hypot(ox - x, oy - y), math.hypot(ox, oy)
                ax += gm * ((ox - x) / gap**3 - ox / far**3)
                ay += gm * ((oy - y) / gap**3 - oy / far**3)
        out += [ax, ay]
    return out


def test_the_run_agrees_with_small_steps_of_runge_and_kutta():
    """Forty days from the page's start; the directions of the moons, not their mean longitudes, are compared."""
    state: list[float] = []
    speeds: list[float] = []
    for (axis, e, lam, near), gm in zip(engine.START, engine.GM_MOONS, strict=True):
        # Io and Europa start on the long axis, Ganymede a quarter on: Kepler's equation by steps.
        mean, angle = math.radians(lam - near), math.radians(lam - near)
        for _ in range(50):
            angle = mean + e * math.sin(angle)
        nu = 2 * math.atan2(math.sqrt(1 + e) * math.sin(angle / 2), math.sqrt(1 - e) * math.cos(angle / 2))
        p, turn = axis * (1 - e * e), math.radians(near)
        r, pace = p / (1 + e * math.cos(nu)), math.sqrt((engine.GM_JUPITER + gm) / p)
        u, v = -pace * math.sin(nu), pace * (e + math.cos(nu))
        state += [r * math.cos(nu + turn), r * math.sin(nu + turn)]
        speeds += [u * math.cos(turn) - v * math.sin(turn), u * math.sin(turn) + v * math.cos(turn)]
    state += speeds
    h, days = 432.0, 40
    for _ in range(int(days * 86_400 / h)):
        k1 = _pulls(state)
        k2 = _pulls([s + h / 2 * k for s, k in zip(state, k1, strict=True)])
        k3 = _pulls([s + h / 2 * k for s, k in zip(state, k2, strict=True)])
        k4 = _pulls([s + h * k for s, k in zip(state, k3, strict=True)])
        state = [s + h / 6 * (a + 2 * b + 2 * c + d) for s, a, b, c, d in zip(state, k1, k2, k3, k4, strict=True)]
    now = moonresonance_sky(track(PAGE), days)
    for i, mean in enumerate((now.io, now.europa, now.ganymede)):
        seen = math.degrees(math.atan2(state[2 * i + 1], state[2 * i]))
        # The true direction is off the mean longitude by at most 2e: 0.6, 1.1 and 0.2 degrees for these ellipses.
        assert abs((seen - mean + 180) % 360 - 180) < (0.7, 1.2, 0.3)[i]
    x, y, u, v = state[0], state[1], state[6], state[7]
    # Io's mean longitude as the engine reads it off, from the other integration's state: they agree to two hundredths of a degree.
    mu = engine.GM_JUPITER + engine.GM_MOONS[0]
    r = math.hypot(x, y)
    axis = 1 / (2 / r - (u * u + v * v) / mu)
    ex, ey = v * (x * v - y * u) / mu - x / r, -u * (x * v - y * u) / mu - y / r
    helper = math.atan2((x * u + y * v) / math.sqrt(mu * axis), 1 - r / axis)
    longitude = math.degrees(math.atan2(ey, ex) + helper - math.hypot(ex, ey) * math.sin(helper))
    assert abs((longitude - now.io + 180) % 360 - 180) < 0.02


def test_what_cannot_be_is_refused():
    with pytest.raises(ValueError, match="at most 150 degrees"):
        engine.Setup(ahead_deg=151)
    with pytest.raises(ValueError, match="at most 150 degrees"):
        engine.Setup(ahead_deg=math.nan)
    with pytest.raises(ValueError, match="longer or shorter"):
        engine.Setup(longer_percent=-0.31)
    for day in (-1, engine.RUN_DAYS + 1, math.inf):
        with pytest.raises(ValueError, match="days 0 to 4380"):
            moonresonance_sky(track(PAGE), day)


def test_the_checks_hold_and_say_what_their_sources_say():
    found = {case.key: case for case in results("moonresonance")}
    assert list(found) == [case.key for case in checks.CASES] == ["io", "europa", "places", "swing", "quarter", "alone"]
    for case in found.values():
        assert case.deviation <= case.tolerance, case.key
    assert "about 2000 days" in found["swing"].sources[0].quote and "0.03°" in found["swing"].sources[0].quote
    # The case's title, and the flattening's 0.13 percent its words name.
    assert f"{found['alone'].expected:.4f}" == "1.7733" and f"{100 * found['alone'].deviation:.2f}" == "0.13"
    # What the legends say of Jupiter.
    assert (f"{engine.J2:.4f}", engine.RADIUS_KM) == ("0.0148", 71_492.0)
