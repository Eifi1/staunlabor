"""The electric fence (``electricfence``): every figure the page, its checks and its section in the docs state, from the engine:
the pulse of 8 kV and 3 J through 500 Ω, its charge against the line from which fibrillation sets in, the socket beside it, and
that more volts at the same energy mean less charge."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import electricfence as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fence_pulse as e

pytestmark = pytest.mark.unit

PAGE = e.Fence()
CORNERS = [e.Fence(u, j, r) for u in e.VOLTAGE_KV for j in e.ENERGY_J for r in e.BODY_OHM]
GUIDE_AT_500_OHM_KV = (3.5, 5.0)
"""The guide "Sichere Weidezäune", table 2: 12-volt energizers at 500 Ω."""
GUIDE_KV, GUIDE_J = (7.0, 15.0), (1.0, 8.0)
"""The same table: their voltage at most on the untouched fence, and what they store."""
APART_S = 0.3
"""Maytum (2018) on IEC TS 60479-2: pulses further apart than this are treated as single ones."""
STANDARD_J = 5.0
"""IS 302-2-76:1999, 5.101: the most a pulse may give the 500 Ω."""
LIMITS_MC = (2.5, 4.0)
"""New Zealand's (US patent 5,767,592) and the one Kroll and others name for short pulses (2020)."""


def test_the_page_s_pulse():
    f = e.figures(PAGE)
    assert (PAGE.voltage_kv, PAGE.energy_j, PAGE.body_ohm, e.INSIDE_OHM) == (8.0, 3.0, 500.0, 500.0)
    assert f"{f.capacitance_nf:.0f}" == "94" and f"{f.tau_ms:.3f}" == "0.094"
    assert f.peak_a == 8.0 and f.touched_kv == 4.0 and f.body_j == 1.5
    assert f"{f.duration_ms:.2f}" == "0.14"
    assert f.charge_mc == f.mean_ma == 0.75
    assert GUIDE_KV[0] <= PAGE.voltage_kv <= GUIDE_KV[1] and GUIDE_J[0] <= PAGE.energy_j <= GUIDE_J[1]
    assert f"{100 * e.current_a(PAGE, f.tau_ms) / f.peak_a:.0f}" == "37"
    assert e.PERIOD_S > APART_S
    assert GUIDE_AT_500_OHM_KV[0] <= f.touched_kv <= GUIDE_AT_500_OHM_KV[1]


def test_a_second_stretched_to_a_day_has_twelve_seconds_of_current():
    assert f"{e.figures(PAGE).duration_ms / 1000 / e.PERIOD_S * 86_400:.0f}" == "12"


def test_the_current_adds_up_to_the_charge_and_the_energy():
    for f in (PAGE, *CORNERS):
        n, end = 40_000, 20 * e.tau_ms(f)
        amps = [e.current_a(f, end * (k + 0.5) / n) for k in range(n)]
        step = end / n
        assert sum(amps) * step == pytest.approx(e.figures(f).charge_mc, rel=1e-6)
        assert sum(a * a for a in amps) * f.body_ohm * step / 1000 == pytest.approx(e.figures(f).body_j, rel=1e-6)
        held = [a * a for a in amps[: round(e.figures(f).duration_ms / step)]]
        assert sum(held) / sum(a * a for a in amps) == pytest.approx(0.95, abs=1e-4)


def test_the_page_s_pulse_stays_at_63_percent_of_the_line():
    f = e.figures(PAGE)
    assert f"{100 * f.nearest:.1f}" == "62.7" and f"{f.nearest_ms:.2f}" == "0.30"


def test_the_nearest_point_is_the_nearest():
    for f in (PAGE, *CORNERS):
        shown = e.figures(f)
        shares = [e.charge_mc(f, t) / e.line_mc(t) for t in (shown.nearest_ms * k / 200 for k in range(1, 2000))]
        assert max(shares) == pytest.approx(shown.nearest, rel=1e-6)
        assert max(shares) <= shown.nearest * (1 + 1e-12)


def test_did_the_current_not_fall_the_line_would_be_reached_after_0_13_ms():
    at = e.WEISS_MC / (e.figures(PAGE).peak_a - e.WEISS_SLOPE)
    assert f"{at:.2f}" == "0.13"
    assert e.figures(PAGE).peak_a * at == pytest.approx(e.line_mc(at), rel=1e-12)


def test_the_socket_s_current_is_a_35th_and_reaches_the_line_after_0_43_s():
    f = e.figures(PAGE)
    assert f.socket_ma == 230.0 and f"{1000 * f.peak_a / f.socket_ma:.0f}" == "35"
    assert f"{f.socket_ms / 1000:.2f}" == "0.43"
    assert e.socket_mc(f.socket_ms) == pytest.approx(e.line_mc(f.socket_ms), rel=1e-12)
    for t in (0.001, 0.1, 1.0, 10.0, 100.0, 400.0):
        assert e.socket_mc(t) < e.line_mc(t)
    assert e.socket_mc(500.0) > e.line_mc(500.0) and e.socket_mc(10_000.0) > e.line_mc(10_000.0)


def test_twice_the_volts_at_the_same_energy_are_half_the_charge():
    low, high = e.figures(e.Fence(voltage_kv=5.0)), e.figures(e.Fence(voltage_kv=10.0))
    assert (low.charge_mc, high.charge_mc) == (1.2, 0.6)
    assert low.body_j == high.body_j == 1.5
    assert (low.peak_a, high.peak_a) == (5.0, 10.0)
    assert high.nearest < low.nearest


def test_the_body_s_resistance_changes_the_current_not_the_charge():
    bodies = [e.figures(e.Fence(body_ohm=r)) for r in (400.0, 500.0, 2000.0)]
    assert {b.charge_mc for b in bodies} == {0.75}
    assert bodies[0].peak_a > bodies[1].peak_a > bodies[2].peak_a


def test_5_kv_and_5_j_go_over_the_line_and_still_keep_the_other_limits():
    f = e.figures(e.Fence(voltage_kv=5.0, energy_j=5.0))
    assert f"{100 * f.nearest:.0f}" == "124" and f.charge_mc == 2.0
    for corner in CORNERS:
        shown = e.figures(corner)
        assert shown.body_j < STANDARD_J and shown.charge_mc < min(LIMITS_MC)
        assert shown.duration_ms < 10


def test_the_line_grows_without_a_jump():
    assert e.line_mc(0.0) == e.WEISS_MC == 1.0
    assert e.line_mc(1000.0) == e.PLATEAU_MC == 100.0
    assert e.line_mc(10_000.0) == 380.0
    times = [10 ** (k / 200 - 3) for k in range(1500)]
    values = [e.line_mc(t) for t in times]
    assert all(a <= b < 1.02 * a for a, b in pairwise(values))


def test_the_engine_refuses_what_makes_no_sense():
    for bad in ({"voltage_kv": 4.9}, {"voltage_kv": math.nan}, {"energy_j": 6.0}, {"body_ohm": 300.0}):
        with pytest.raises(ValueError):
            e.Fence(**bad)
    for t in (-1.0, math.nan, math.inf):
        for ask in (e.line_mc, e.socket_mc, lambda t: e.current_a(PAGE, t), lambda t: e.charge_mc(PAGE, t)):
            with pytest.raises(ValueError):
                ask(t)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {c.key: (c.expected(), c.measured(), c.tolerance, c.derived) for c in checks.CASES}
    for expected, measured, tolerance, _ in found.values():
        assert abs(measured - expected) <= tolerance * abs(expected)
    assert [k for k, row in found.items() if row[3]] == ["charge", "duration", "socket"]
    assert f"{found['touched'][1]:.0f}" == "4000"
    assert f"{found['duration'][1]:.4f}" == "0.1404"
    assert f"{found['short'][1]:.4f}" == "1.0005"
    assert f"{found['long'][1]:.1f}" == "11.4"
    assert f"{found['socket'][1]:.0f}" == "435"


def test_the_checks_are_in_the_catalogue():
    assert [r.key for r in results("electricfence")] == ["touched", "charge", "duration", "short", "long", "socket"]
