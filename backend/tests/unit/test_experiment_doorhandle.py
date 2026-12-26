"""The shock from the door handle (``doorhandle``): every figure the page, its checks and its section in the docs state, from the
engine: fifteen steps to ten thousand volts, a millionth of a coulomb gone within a microsecond, the spark's length, the shoes
that leave no charge, and what of it can be felt."""

from __future__ import annotations

import math
from itertools import pairwise, product

import pytest

from staunlabor.domain.checks import doorhandle as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fence_pulse, paschen
from staunlabor.domain.experiments import static_shock as e

pytestmark = pytest.mark.unit

PAGE = e.Walk()
CORNERS = [e.Walk(*w) for w in product(e.STEPS, e.STEP_UC, e.LEAK_GOHM, e.BODY_PF)]
COMMON_KV, BEST_KV = (1.0, 10.0), (20.0, 25.0)
"""English Wikipedia, "Static electricity": what a body commonly reaches, and in optimal conditions."""
CORONA_KV = (35.0, 40.0)
VAPOUR_MJ = (0.2, 2.0)
"""The same article: the energy that ignites hydrocarbon vapours."""
VOLUNTEERS = {2.0: 0.2, 4.0: 1.0, 6.0: 2.0, 8.0: 4.0}
"""Viheriäkoski and others 2025: kV, and the energy in mJ that the measured shocks stayed below."""
UNPLEASANT = 2.3
"""Reilly and Larkin 1984, table 1: so many times the finger's threshold was called unpleasant."""


def test_fifteen_steps_make_ten_thousand_volts():
    f = e.figures(PAGE)
    assert (PAGE.steps, PAGE.step_uc, PAGE.leak_gohm, PAGE.body_pf) == (15, 0.08, 200.0, 100.0)
    assert f"{f.voltage_kv:.1f}" == "10.0" and PAGE.steps * e.STEP_S == 7.5
    assert f.settled_kv == 32.0 and f.leak_s == 20.0
    assert f"{f.charge_uc:.2f}" == "1.00" and f"{f.energy_mj:.1f}" == "5.0"
    assert f"{f.peak_a:.1f}" == "6.7" and f.tau_ns == 150.0
    assert f"{f.gap_mm:.1f}" == "2.5"
    assert f.level == "painful"


def test_the_voltage_is_what_adding_up_the_steps_current_gives():
    for w in (PAGE, *CORNERS):
        n, end = 20_000, w.steps * e.STEP_S
        # Implicit steps: the leak may be far shorter than one of them.
        u, dt = 0.0, end / n
        for _ in range(n):
            u = (u + w.step_uc / e.STEP_S * 1000 / w.body_pf * dt) / (1 + dt / e.leak_s(w))
        assert u == pytest.approx(e.figures(w).voltage_kv, rel=3e-3)


def test_the_current_adds_up_to_the_charge_and_the_energy():
    f = e.figures(PAGE)
    n, end = 40_000, 20 * f.tau_ns
    amps = [e.current_a(PAGE, end * (k + 0.5) / n) for k in range(n)]
    assert sum(amps) * end / n / 1000 == pytest.approx(f.charge_uc, rel=1e-6)
    assert sum(a * a for a in amps) * e.SHOCK_OHM * end / n / 1e6 == pytest.approx(f.energy_mj, rel=1e-6)


def test_after_a_microsecond_a_thousandth_of_the_current_is_left():
    assert f"{100 * e.current_a(PAGE, 1000.0) / e.current_a(PAGE, 0.0):.2f}" == "0.13"
    assert f"{100 * e.current_a(PAGE, 150.0) / e.current_a(PAGE, 0.0):.0f}" == "37"


def test_leaky_soles_keep_the_voltage_down():
    volts = [1000 * e.figures(e.Walk(leak_gohm=r)).voltage_kv for r in (0.1, 1.0, 10.0, 200.0)]
    assert [f"{v:.0f}" for v in volts] == ["16", "160", "1599", "10007"]
    assert e.figures(e.Walk(leak_gohm=0.1)).level == e.figures(e.Walk(leak_gohm=1.0)).level == "under"
    assert e.figures(e.Walk(leak_gohm=0.1)).gap_mm == 0


def test_every_walk_stays_where_the_sources_and_the_table_are():
    most = max(e.figures(w).voltage_kv for w in CORNERS)
    assert f"{most:.1f}" == "19.0"
    assert most < BEST_KV[0] < CORONA_KV[0]
    assert COMMON_KV[0] < e.figures(PAGE).voltage_kv < COMMON_KV[1] * 1.01
    assert f"{paschen.paschen_1889()[-1][1] / 1000:.1f}" == "19.8"
    assert max(e.figures(w).gap_mm for w in CORNERS) < 5.7


def test_the_spark_s_length_goes_through_paschen_s_points():
    points = [(1000 * pd / paschen.ATM_PA, v / 1000) for pd, v in paschen.paschen_1889()]
    for d, v in points[1:]:
        assert e.gap_mm(v) == pytest.approx(d, rel=1e-12)
    assert f"{points[0][1]:.2f}" == "0.67" and e.gap_mm(0.66) == 0
    lengths = [e.gap_mm(k / 100) for k in range(68, 1980)]
    assert all(a < b for a, b in pairwise(lengths))
    assert f"{e.gap_mm(5.0):.2f}" == "0.99"


def test_the_thresholds_sort_the_charges():
    assert [e.level(q) for q in (0.0, 0.0899, 0.09, 0.2599, 0.26, 0.9, 0.92)] == [
        "under",
        "under",
        "maybe",
        "maybe",
        "felt",
        "felt",
        "painful",
    ]
    assert f"{e.PAINFUL * e.FELT_UC[1]:.2f}" == "0.91" and UNPLEASANT < e.PAINFUL
    assert [e.figures(e.Walk(steps=n)).level for n in (1, 3, 5, 15)] == ["under", "maybe", "felt", "painful"]


def test_100_pf_agree_with_what_the_volunteers_shocks_carried():
    # The most the model's body holds is what was measured, or less.
    for kv, below in VOLUNTEERS.items():
        assert e.energy_mj(100.0, kv) <= below


def test_a_larger_body_capacitance_means_fewer_volts_and_no_less_charge():
    small, large = e.figures(PAGE), e.figures(e.Walk(body_pf=300.0))
    assert f"{large.voltage_kv:.1f}" == "3.8" and f"{large.charge_uc:.2f}" == "1.13"
    assert large.voltage_kv < small.voltage_kv and large.charge_uc > small.charge_uc
    for r in (0.1, 5.0, 200.0, 1000.0):
        a, b = (e.figures(e.Walk(leak_gohm=r, body_pf=c)) for c in e.BODY_PF)
        assert b.voltage_kv <= a.voltage_kv and b.charge_uc >= a.charge_uc


def test_the_fence_s_pulse_carries_750_times_and_the_line_a_thousand_times_the_charge():
    f, fence = e.figures(PAGE), fence_pulse.figures(fence_pulse.Fence())
    assert 1000 * fence.charge_mc == 750.0 and f"{1000 * fence.charge_mc / f.charge_uc:.0f}" == "749"
    assert 1000 * fence_pulse.WEISS_MC == 1000.0 and f"{1000 * fence_pulse.WEISS_MC / f.charge_uc:.0f}" == "999"
    # The peaks are alike: 6.7 A here, 8 A there.
    assert fence.peak_a == 8.0


def test_the_spark_has_more_energy_than_petrol_vapour_needs():
    assert e.figures(PAGE).energy_mj > VAPOUR_MJ[1] > VAPOUR_MJ[0]


def test_the_smaller_figures_of_the_prose():
    f = e.figures(PAGE)
    # What the energy lifts by a gram, and the drawn quarter of a second against the shock's decay.
    assert f"{f.energy_mj / 1000 / (0.001 * 9.81):.1f}" == "0.5"
    assert 0.25 / (f.tau_ns * 1e-9) > 1e6
    # Electronic devices damaged at about 100 V (Wikipedia, "Body capacitance"), against the ESD shoes' 16 V; antistatic ones, up to 1 GΩ, leave more.
    assert 1000 * e.figures(e.Walk(leak_gohm=0.1)).voltage_kv < 100.0 < 1000 * f.voltage_kv
    assert 1000 * e.figures(e.Walk(leak_gohm=1.0)).voltage_kv > 100.0


def test_the_engine_refuses_what_makes_no_sense():
    bad = (
        {"steps": 0},
        {"steps": 21},
        {"steps": 2.5},
        {"step_uc": 0.2},
        {"leak_gohm": 0.05},
        {"leak_gohm": math.nan},
        {"body_pf": 99},
    )
    for change in bad:
        with pytest.raises(ValueError):
            e.Walk(**change)
    for t in (-1.0, math.nan, math.inf):
        for ask in (e.voltage_kv, e.current_a):
            with pytest.raises(ValueError):
                ask(PAGE, t)
    for kv in (-0.1, 19.9, math.nan):
        with pytest.raises(ValueError):
            e.gap_mm(kv)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {c.key: (c.expected(), c.measured(), c.tolerance, c.derived) for c in checks.CASES}
    for expected, measured, tolerance, _ in found.values():
        assert abs(measured - expected) <= tolerance * abs(expected)
    assert [k for k, row in found.items() if row[3]] == ["peak", "gone", "shoes"]
    assert found["felt"][1] == 0.2 and found["energy"][1] == 60.0
    assert f"{found['gap'][1]:.2f}" == "0.99"
    assert f"{found['peak'][1]:.2f}" == "1.33"
    assert f"{found['gone'][1]:.3f}" == "0.127"
    assert f"{found['shoes'][1]:.1f}" == "16.0"


def test_the_checks_are_in_the_catalogue():
    assert [r.key for r in results("doorhandle")] == ["felt", "energy", "gap", "peak", "gone", "shoes"]
