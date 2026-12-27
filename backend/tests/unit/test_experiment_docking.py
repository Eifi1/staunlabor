"""The engine of the ship that brakes to catch up, against the physics its page states.

Every figure in the page's sentences is asserted here. Beside them the model itself: the closed solution against the
equations it solves, and against the Earth's pull integrated step by step for both ship and station; the refusals; and the
checks' figures.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import docking_figures, docking_fly, docking_meets_s, orbital_rendezvous

pytestmark = pytest.mark.unit

Approach = orbital_rendezvous.Approach
Push = orbital_rendezvous.Push
PAGE = Approach()
F = docking_figures(PAGE)
LAP = 60 * F.lap_min
FORWARDS = (Push(0.0, 0.3, 0.0),)
BRAKE = (Push(0.0, -F.brake_m_s, 0.0),)
N = orbital_rendezvous.motion(400.0)


def test_left_alone_the_ship_keeps_its_distance():
    for seconds in (0.0, 1000.0, 5 * LAP):
        assert docking_fly(PAGE, (), seconds) == pytest.approx((-5000, 0, 0, 0))
    assert docking_meets_s(PAGE, ()) is None


def test_the_station_flies_round_in_an_hour_and_a_half():
    assert f"{F.lap_min:.1f}" == "92.6" and f"{F.speed_km_s:.2f}" == "7.67"


def test_a_push_forwards_helps_for_ten_minutes_and_costs_five_kilometres():
    assert f"{F.gain_m:.0f}" == "127" and f"{F.gain_min:.1f}" == "10.6" and f"{F.even_min:.0f}" == "19"
    ways = [docking_fly(PAGE, FORWARDS, 10.0 * i)[0] for i in range(120)]
    assert max(ways) + 5000 == pytest.approx(F.gain_m, abs=0.01)
    assert abs(10 * ways.index(max(ways)) / 60 - F.gain_min) < 0.1
    assert docking_fly(PAGE, FORWARDS, 60 * F.even_min)[0] == pytest.approx(-5000, abs=1e-6)
    even = orbital_rendezvous.EVEN_RAD
    assert 4 * math.sin(even) == pytest.approx(3 * even)
    ahead, up, _, _ = docking_fly(PAGE, FORWARDS, LAP)
    assert (
        f"{F.lost_m / 1000:.1f}" == "5.0"
        and ahead == pytest.approx(-5000 - F.lost_m)
        and up == pytest.approx(0, abs=1e-6)
    )
    assert f"{-ahead / 1000:.1f}" == "10.0"
    # Half a lap on it is a good kilometre above.
    assert f"{docking_fly(PAGE, FORWARDS, LAP / 2)[1]:.0f}" == "1061"
    assert docking_meets_s(PAGE, FORWARDS) is None


def test_a_brake_of_the_same_size_brings_it_there_in_a_lap():
    assert f"{F.brake_m_s:.2f}" == "0.30" and f"{F.both_m_s:.2f}" == "0.60" and f"{F.depth_m:.0f}" == "1061"
    ahead, up, v, u = docking_fly(PAGE, BRAKE, LAP)
    assert (ahead, up) == pytest.approx((0, 0), abs=1e-6) and (v, u) == pytest.approx((-F.brake_m_s, 0))
    # The second push stops it there for good.
    stopped = (*BRAKE, Push(LAP, F.brake_m_s, 0.0))
    assert docking_fly(PAGE, stopped, 3 * LAP) == pytest.approx((0, 0, 0, 0), abs=1e-6)
    # One's own 0.30 is near enough.
    assert docking_meets_s(PAGE, (Push(0.0, -0.3, 0.0),)) is not None
    seconds = docking_meets_s(PAGE, BRAKE)
    assert seconds is not None and f"{seconds / 60:.0f}" == "90"


def test_it_passes_below_the_station_and_comes_to_it_from_the_front():
    way = [docking_fly(PAGE, BRAKE, 10.0 * i) for i in range(int(LAP / 10))]
    furthest = max(way)
    # As far ahead as a push forwards of the same size first gains.
    assert furthest[0] == pytest.approx(F.gain_m * F.brake_m_s / 0.3, abs=0.02) and f"{furthest[0]:.0f}" == "127"
    below = next(s for s in way if s[0] > 0)
    assert f"{-below[1]:.0f}"[:2] == "37"
    assert docking_fly(PAGE, BRAKE, docking_meets_s(PAGE, BRAKE) or 0)[0] > 0


def test_the_lap_is_two_thirds_of_a_second_shorter_and_that_is_five_kilometres():
    assert f"{F.shorter_s:.2f}" == "0.65"
    assert F.shorter_s * F.speed_km_s == pytest.approx(5)
    # From Kepler's third law: a lap's share 3·Δv/v.
    assert F.shorter_s / LAP == pytest.approx(3 * F.brake_m_s / (1000 * F.speed_km_s))
    # On average the orbit is half the depth lower, which makes the way round 3.3 km shorter.
    assert f"{F.depth_m / 2:.0f}" == "531" and f"{math.pi * F.depth_m / 1000:.1f}" == "3.3"


def test_more_laps_cost_less_and_a_hurry_much_more():
    three = docking_figures(replace(PAGE, laps=3))
    assert f"{three.brake_m_s:.2f}" == "0.10" and f"{three.both_m_s:.2f}" == "0.20" and f"{three.depth_m:.0f}" == "354"
    for laps in (1, 2, 3):
        f = docking_figures(replace(PAGE, laps=laps))
        assert docking_fly(PAGE, (Push(0.0, -f.brake_m_s, 0.0),), laps * LAP)[0] == pytest.approx(0, abs=1e-6)
    # In ten minutes: ahead and down at first, as the matrix's inverse has it, and there to the metre.
    turn = N * 600
    s, c = math.sin(turn), math.cos(turn)
    both = s * (4 * s - 3 * turn) + 4 * (1 - c) ** 2
    first = Push(0.0, 5000 * N * s / both, -5000 * N * 2 * (1 - c) / both)
    assert first.ahead_m_s > 0 > first.up_m_s and math.hypot(first.ahead_m_s, first.up_m_s) == pytest.approx(
        F.hurry_m_s / 2
    )
    assert docking_fly(PAGE, (first,), 600.0)[:2] == pytest.approx((0, 0), abs=1e-6)
    assert f"{F.hurry_m_s:.1f}" == "17.6" and f"{F.hurry_m_s / F.both_m_s:.0f}" == "29"


def test_pushed_up_it_falls_behind_and_is_back_after_a_lap():
    up = (Push(0.0, 0.0, 0.3),)
    assert f"{-docking_fly(PAGE, up, LAP / 2)[0]:.0f}" == "6061"
    assert docking_fly(PAGE, up, LAP)[:2] == pytest.approx((-5000, 0), abs=1e-6)
    down = (Push(0.0, 0.0, -0.3),)
    assert f"{-docking_fly(PAGE, down, LAP / 2)[0]:.0f}" == "3939"


def test_a_kilometre_lower_a_round_orbit_gains_nine_kilometres_a_lap():
    # A round orbit x lower drifts ahead by 3/2·n·x: 3π·x a lap.
    start = (0.0, -1000.0, 1.5 * N * 1000, 0.0)
    ahead, below, _, _ = orbital_rendezvous.drift(N, start, LAP)
    assert below == pytest.approx(-1000) and f"{ahead / 1000:.1f}" == "9.4"


def test_the_drift_solves_the_equations():
    start = (-5000.0, 300.0, 0.4, -0.2)
    h = 0.5
    for t in (0.0, 700.0, 4000.0):
        before, at, after = (orbital_rendezvous.drift(N, start, t + d) for d in (-h, 0.0, h))
        ahead, up = ((after[i] - before[i]) / (2 * h) for i in (2, 3))
        assert ahead == pytest.approx(-2 * N * at[3], abs=1e-9)
        assert up == pytest.approx(3 * N * N * at[1] + 2 * N * at[2], abs=1e-9)
        assert ((after[0] - before[0]) / (2 * h), (after[1] - before[1]) / (2 * h)) == pytest.approx(at[2:], abs=1e-6)


def _pulled(gap_m: float, brake_m_s: float, seconds: float, steps: int) -> tuple[float, float]:
    """Ahead along the orbit and up, m, by Runge–Kutta under the Earth's pull itself, for a ship braked at the start."""
    mu, a = 3.986004418e14, 6_778_137.0
    v = math.sqrt(mu / a)
    s = (a, 0.0, 0.0, v - brake_m_s)
    dt = seconds / steps

    def slope(p: tuple[float, ...]) -> tuple[float, ...]:
        r3 = math.hypot(p[0], p[1]) ** 3
        return p[2], p[3], -mu * p[0] / r3, -mu * p[1] / r3

    def on(p: tuple[float, ...], k: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(x + h * y for x, y in zip(p, k, strict=True))

    for _ in range(steps):
        k1 = slope(s)
        k2 = slope(on(s, k1, dt / 2))
        k3 = slope(on(s, k2, dt / 2))
        k4 = slope(on(s, k3, dt))
        s = tuple(p + dt / 6 * (q + 2 * w + 2 * e + r) for p, q, w, e, r in zip(s, k1, k2, k3, k4, strict=True))
    turned = math.atan2(s[1], s[0]) - v / a * seconds
    turned = (turned + math.pi) % (2 * math.pi) - math.pi
    return a * turned - gap_m, math.hypot(s[0], s[1]) - a


@pytest.mark.parametrize(("share", "off"), [(0.25, 1.0), (0.5, 1.0), (1.0, 1.0)])
def test_the_earth_s_own_pull_brings_it_to_the_same_places(share: float, off: float):
    ahead, up = _pulled(5000, F.brake_m_s, share * LAP, 4000)
    drifted = docking_fly(PAGE, BRAKE, share * LAP)
    assert (ahead, up) == pytest.approx(drifted[:2], abs=off)


def test_at_the_widest_gap_the_simplified_equations_miss_by_metres():
    wide = Approach(gap_km=20.0)
    ahead, _ = _pulled(20_000, docking_figures(wide).brake_m_s, LAP, 4000)
    assert abs(ahead) < 15


def test_it_refuses_what_it_cannot_reckon():
    for change, words in (
        ({"height_km": 100.0}, "the height is 200 to 1000"),
        ({"gap_km": 21.0}, "the gap is 1 to 20"),
        ({"push_m_s": 0.0}, "the push is 0.01 to 2"),
        ({"push_m_s": math.nan}, "the push is"),
        ({"laps": 4}, "the number of laps is 1 to 3"),
        ({"laps": 1.5}, "the laps are whole"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="one after the other"):
        docking_fly(PAGE, (Push(10.0, 0.1, 0.0), Push(5.0, 0.1, 0.0)), 20.0)


def test_the_checks_hold_and_print_the_figures_their_words_state():
    checks = {r.key: r for r in results("docking")}
    assert list(checks) == ["rate", "above", "behind", "phasing", "upwards", "hurry"]
    for r in checks.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{checks['rate'].measured:.6f}" == "0.001128"
    assert f"{checks['above'].expected:.0f}" == "1061" and f"{checks['behind'].expected:.0f}" == "-9998"
    assert f"{checks['phasing'].expected:.5f}" == "0.30014" and f"{checks['phasing'].measured:.5f}" == "0.30010"
    assert f"{checks['upwards'].expected:.0f}" == "-6061" and f"{checks['hurry'].expected:.1f}" == "17.6"
    # Steps: 1.2 m/s over n; the gap's time; the lower orbit; 38.9° in ten minutes and each push.
    assert f"{N:.7f}" == "0.0011314" and f"{math.degrees(N * 600):.1f}" == "38.9"
    assert f"{F.hurry_m_s / 2:.2f}" == "8.79"
