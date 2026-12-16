"""Sinking with closed eyes: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import sinking_felt_direction
from staunlabor.domain.experiments import vestibular as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

PAGE = e.Platform()
PLATFORMS = (
    PAGE,
    e.Platform(accel_m_s2=0.06),
    e.Platform(eyes_open=True),
    e.Platform(drop_m=0.1, accel_m_s2=0.05, top_m_s=0.5),
    e.Platform(drop_m=3.0, accel_m_s2=2.0, top_m_s=1.0),
    e.Platform(drop_m=0.1, accel_m_s2=0.01, top_m_s=0.02),
    e.Platform(drop_m=2.0, accel_m_s2=0.1, top_m_s=0.3),
)


def _stepped(p: e.Platform, until_s: float, steps: int) -> tuple[float, float]:
    """The felt speed and way by classical Runge–Kutta on ``dv̂/dt = â − v̂/τ``,
    ``dẑ/dt = v̂``, phase by phase so no step straddles a jump of the
    acceleration, the sensed one read from the phase: a reader's own
    integration, against the engine's closed forms."""
    v = z = 0.0
    for ph in e.phases(p):
        span = min(until_s, ph.start_s + ph.duration_s) - ph.start_s
        if span <= 0:
            continue
        sensed = e.sensed_m_s2(ph.accel_m_s2)
        h = span / steps

        def dv(v: float, sensed: float = sensed) -> float:
            return sensed - v / e.TIME_CONSTANT_S

        for _ in range(steps):
            a1 = dv(v)
            a2 = dv(v + h / 2 * a1)
            a3 = dv(v + h / 2 * a2)
            a4 = dv(v + h * a3)
            # ẑ' = v̂: its stages are the speed's stages.
            z += h / 6 * (v + 2 * (v + h / 2 * a1) + 2 * (v + h / 2 * a2) + (v + h * a3))
            v += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
    return v, z


def test_the_platform_starts_sinks_steadily_and_brakes_to_its_drop():
    for p in PLATFORMS:
        start, steady, brake, rest = e.phases(p)
        peak = e.peak_m_s(p)
        assert start.duration_s == brake.duration_s == pytest.approx(peak / p.accel_m_s2, rel=1e-15)
        assert steady.start_s == start.duration_s and rest.start_s == pytest.approx(brake.start_s + brake.duration_s)
        # Each phase begins where the last one ends.
        for before, after in zip((start, steady, brake), (steady, brake, rest), strict=True):
            end = e.state(p, after.start_s - 1e-12)
            assert end.z_m == pytest.approx(after.z_m, abs=1e-9) and end.v_m_s == pytest.approx(after.v_m_s, abs=1e-9)
            assert before.duration_s >= 0
        assert e.state(p, rest.start_s + 5).z_m == -p.drop_m and e.state(p, rest.start_s + 5).v_m_s == 0


def test_a_drop_too_short_for_the_top_speed_brakes_at_the_peak():
    short = e.Platform(drop_m=0.1, accel_m_s2=0.05, top_m_s=0.5)
    # √(a·H) = √0.005 m/s: half the way speeding up, half braking.
    assert e.peak_m_s(short) == pytest.approx(math.sqrt(0.005), rel=1e-15)
    assert e.phases(short)[1].duration_s == pytest.approx(0.0, abs=1e-12)
    assert e.peak_m_s(PAGE) == PAGE.top_m_s


def test_the_inner_ear_feels_g_plus_the_platform_s_acceleration():
    f = e.figures(PAGE)
    assert f.start_force_m_s2 == G - 0.3 and f.brake_force_m_s2 == G + 0.3
    assert e.state(PAGE, 3.0).specific_force_m_s2 == G and e.state(PAGE, 20.0).specific_force_m_s2 == G
    # The page's 9.51 and 10.11 m/s², 3.1 % lighter and heavier than standing still.
    assert round(f.start_force_m_s2, 2) == 9.51 and round(f.brake_force_m_s2, 2) == 10.11
    assert round(0.3 / G * 100, 1) == 3.1


def test_an_acceleration_under_the_threshold_goes_unnoticed():
    assert e.THRESHOLD_M_S2 == 0.067
    under = e.Platform(accel_m_s2=0.066)
    assert not e.figures(under).noticed
    for t in (0.5, 3.0, 10.0, 15.0, 40.0):
        s = e.state(under, t)
        assert s.felt_accel_m_s2 == s.felt_v_m_s == s.felt_z_m == 0.0
        assert sinking_felt_direction(under, s) == "still"
    assert e.figures(e.Platform(accel_m_s2=0.067)).noticed
    assert e.sensed_m_s2(-0.067) == -0.067 and e.sensed_m_s2(0.0669) == 0.0


def test_the_felt_speed_is_the_leak_s_first_order_solution():
    for p in PLATFORMS[:2] + PLATFORMS[3:]:
        until = e.figures(p).stop_s + 3.0
        v, z = _stepped(p, until, 400)
        s = e.state(p, until)
        assert s.felt_v_m_s == pytest.approx(v, abs=1e-12) and s.felt_z_m == pytest.approx(z, abs=1e-11)


def test_the_felt_speed_falls_by_e_in_two_seconds_while_it_sinks_steadily():
    assert e.TIME_CONSTANT_S == 2.0
    begin = e.phases(PAGE)[1].start_s
    for dt in (0.5, 1.0, 2.0, 4.0):
        ratio = e.state(PAGE, begin + dt).felt_v_m_s / e.state(PAGE, begin).felt_v_m_s
        assert ratio == pytest.approx(math.exp(-dt / 2.0), rel=1e-13)


def test_the_page_s_platform():
    f = e.figures(PAGE)
    assert (f.peak_m_s, round(f.ramp_s, 2), round(f.steady_s, 2), round(f.stop_s, 2)) == (0.1, 0.33, 5.67, 6.33)
    # Felt as the start ends: 0.092 m/s down, 92 % of the platform's 0.1.
    assert round(-f.felt_start_m_s, 3) == 0.092 and round(-f.felt_start_m_s / 0.1 * 100) == 92
    # Steadily on, the feeling fades under the line in 2.9 s; 0.0054 m/s are left as it brakes at 6.0 s.
    assert round(f.sinking_felt_s, 1) == 2.9 and round(-f.felt_brake_m_s, 4) == 0.0054
    assert round(e.phases(PAGE)[2].start_s, 1) == 6.0
    # As it stands: 0.088 m/s up, felt for 2.8 s.
    assert round(f.felt_stop_m_s, 3) == 0.088 and round(f.rising_felt_s, 1) == 2.8
    # Of the 60 cm, 19 cm are felt.
    assert round(-f.lowest_felt_m * 100) == 19
    assert round(e.NOTICED_M_S * 100, 1) == 2.1


def test_the_felt_way_up_is_as_long_as_the_felt_way_down():
    for p in PLATFORMS[:2] + PLATFORMS[3:]:
        stop = e.figures(p).stop_s
        # ∫v̂ dt = τ·(sensed start + sensed braking) = 0; left a minute, the rest is e^(−30).
        assert e.state(p, stop + 60.0).felt_z_m == pytest.approx(0.0, abs=1e-13 + 1e-12 * p.drop_m)
    lowest = e.figures(PAGE).lowest_felt_m
    times = [k * 0.001 for k in range(int(e.figures(PAGE).stop_s * 1000) + 3000)]
    assert min(e.state(PAGE, t).felt_z_m for t in times) == pytest.approx(lowest, abs=1e-9)


def test_it_feels_sinking_then_nothing_then_rising_then_nothing():
    f = e.figures(PAGE)
    start = e.phases(PAGE)[1].start_s
    seen = [sinking_felt_direction(PAGE, e.state(PAGE, t)) for t in (0.0, 1.0, 3.0, 4.0, 6.2, 7.0, 9.0, 12.0)]
    assert seen == ["still", "down", "down", "still", "up", "up", "up", "still"]
    # Where the feeling of sinking ends and the rising's: the felt speed at the line.
    fades = e.state(PAGE, start + f.sinking_felt_s).felt_v_m_s
    rises = e.state(PAGE, f.stop_s + f.rising_felt_s).felt_v_m_s
    assert fades == pytest.approx(-e.NOTICED_M_S, rel=1e-12) and rises == pytest.approx(e.NOTICED_M_S, rel=1e-12)
    assert e.direction(0.0) == e.direction(0.02) == "still" and e.direction(-0.03) == "down"


def test_with_open_eyes_the_felt_is_the_true():
    seeing = e.Platform(eyes_open=True)
    for t in (0.1, 3.0, 6.2, 9.0):
        s = e.state(seeing, t)
        assert (s.felt_accel_m_s2, s.felt_v_m_s, s.felt_z_m) == (s.accel_m_s2, s.v_m_s, s.z_m)
    assert sinking_felt_direction(seeing, e.state(seeing, 0.01)) == "down"
    f = e.figures(seeing)
    assert f.lowest_felt_m == -0.6 and f.sinking_felt_s == f.rising_felt_s == 0.0


def test_the_longer_it_sinks_steadily_the_more_its_stop_feels_like_rising():
    stops = [e.figures(e.Platform(drop_m=d)).felt_stop_m_s for d in (0.1, 0.2, 0.4, 0.6, 1.0, 2.0, 3.0)]
    assert all(a < b for a, b in itertools.pairwise(stops))
    # 0.036 m/s after 10 cm, 0.092 m/s after 2 m.
    assert round(stops[0], 3) == 0.036 and round(stops[5], 3) == 0.092
    # A leak of 2 s never builds Melvill Jones and Young's 21.6 cm/s below 0.108 m/s².
    assert 0.1079 * e.TIME_CONSTANT_S < 0.216 <= 0.108 * e.TIME_CONSTANT_S
    # At most what the braking builds from nothing: the felt start's speed.
    assert stops[-1] < -e.figures(PAGE).felt_start_m_s
    assert stops[-1] == pytest.approx(-e.figures(PAGE).felt_start_m_s, rel=1e-6)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"drop_m": 0.05}, "sinks"),
        ({"drop_m": 3.5}, "sinks"),
        ({"drop_m": math.nan}, "sinks"),
        ({"accel_m_s2": 0.0}, "brakes"),
        ({"accel_m_s2": 2.5}, "brakes"),
        ({"top_m_s": 0.01}, "top speed"),
        ({"top_m_s": 1.5}, "top speed"),
    ],
)
def test_the_engine_refuses_what_is_no_such_platform(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        e.Platform(**change)
    with pytest.raises(ValueError, match="starts at naught"):
        e.state(PAGE, -1.0)


def test_its_checks_hold():
    for result in checks.results("sinking"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("sinking")}
    assert round(by_key["specific_force"].expected, 2) == 9.51
    assert by_key["threshold"].expected == 0.067
    assert by_key["leak"].expected == 2.0
    assert round(by_key["start"].expected, 4) == 0.0921
    assert round(by_key["stop"].expected, 4) == 0.0875
    assert {r.key for r in by_key.values() if r.derived} == {"leak", "start", "stop"}
