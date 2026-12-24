"""The spark in the nerve's engine against the physiology its page states.

Every figure in the page's catalogue sentences is asserted here: Hodgkin and
Huxley's constants of 1952 and their rates scaled by 3.82 to 18.5 °C, the
membrane at rest with its gates and no current; their fibre, 238 µm in radius,
a space unit of 5.80 mm, 18.61 m/s against their 18.8 computed and 21.2
measured (a finer grid comes closer), K 10.30 a millisecond against their
10.47, a spike of 90.3 mV against their 90.5, its rise 421 V/s against 431;
four times thinner half as fast; a 1 µm pain fibre 0.853 m/s, a metre in
1.17 s; with myelin a node chain coupled at 424 a millisecond for every
fibre, 15.1 µs from node to node, a 10 µm touch fibre 66.2 m/s, a metre in
15.1 ms, 18 % over Boyd and Kalu's 56, twice as thick twice as fast, 24.5
times as fast as the same fibre bare; all or nothing from 17.96 mV (18.39
with myelin), the same spike from just over it to 100 mV; no second pulse
2 ms after the first, a slower one 3 ms after; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import nerve_figures, nerve_impulse, nerve_profile_at

pytestmark = pytest.mark.unit

N = nerve_impulse
SQUID = N.Fibre(diameter_um=476.0, myelin=False)
PAIN = N.Fibre(diameter_um=1.0, myelin=False)
TOUCH = N.Fibre()


def test_the_membrane_is_hodgkin_and_huxley_s_of_1952_scaled_to_18_5_degrees():
    assert (N.CAPACITY_UF, N.G_NA, N.G_K, N.G_LEAK) == (1.0, 120.0, 36.0, 0.3)
    assert (N.E_NA, N.E_K, N.E_LEAK) == (115.0, -12.0, 10.613)
    assert f"{N.PHI:.2f}" == "3.82" and N.PHI == 3 ** ((18.5 - 6.3) / 10)
    m, h, n = N.resting()
    assert (f"{m:.4f}", f"{h:.4f}", f"{n:.4f}") == ("0.0529", "0.5961", "0.3177")
    assert (f"{m:.3f}", f"{h:.3f}", f"{n:.3f}") == ("0.053", "0.596", "0.318")
    # A hundred compartments of four unknowns: 400 first-order equations.
    assert 4 * N.COMPARTMENTS == 400
    # Their V_l was chosen to make the ionic current naught at rest: to its three decimals.
    current = N.G_NA * m**3 * h * (0 - N.E_NA) + N.G_K * n**4 * (0 - N.E_K) + N.G_LEAK * (0 - N.E_LEAK)
    assert abs(current) < 0.005
    # The rates' limits at 10 and 25 mV, where eqns. (12) and (20) are 0/0.
    an = N.rates(10.0)[0]
    assert an == pytest.approx(0.1) and N.rates(25.0)[2] == pytest.approx(1.0)
    assert N.rates(10.0 + 1e-9)[0] == pytest.approx(an, rel=1e-8)


def test_a_step_from_rest_stays_at_rest_and_the_ends_are_sealed():
    m, h, n = N.resting()
    size = 7
    u, m2, _, n2 = N.advance([0.0] * size, [m] * size, [h] * size, [n] * size, 100.0)
    assert max(abs(x) for x in u) < 1e-4
    assert m2[0] == pytest.approx(m, abs=1e-9) and n2[-1] == pytest.approx(n, abs=1e-9)
    # A lift spreads to both sides alike and loses nothing through the ends at first.
    lifted = [0.0, 0.0, 0.0, 10.0, 0.0, 0.0, 0.0]
    u, *_ = N.advance(lifted, [m] * size, [h] * size, [n] * size, 100.0)
    assert u[2] == pytest.approx(u[4], rel=1e-12) and u[0] == pytest.approx(u[6], rel=1e-12)


def test_their_fibre_runs_at_18_61_m_s_against_their_18_8_and_the_21_2_measured():
    f = nerve_figures(SQUID)
    assert f"{f.space_mm:.2f}" == "5.80" and f"{f.spacing_mm:.3f}" == "0.580" and f"{f.length_mm:.1f}" == "57.4"
    assert f"{f.speed_m_s:.2f}" == "18.61" and f"{f.path_ms:.1f}" == "53.7"
    assert f"{f.k_per_ms:.2f}" == "10.30" and f"{1 - f.k_per_ms / 10.47:.3f}" == "0.016"
    by_hand = math.sqrt(10470 * 0.0238 / (2 * 35.4 * 1e-6)) / 100
    assert f"{by_hand:.2f}" == "18.76" and f"{1 - f.speed_m_s / by_hand:.3f}" == "0.008"
    assert f"{1 - f.speed_m_s / 21.2:.2f}" == "0.12" and f"{1 - 18.8 / 21.2:.2f}" == "0.11"
    assert f"{f.peak_mv:.1f}" == "90.3" and f"{f.rise_v_s:.0f}" == "421"
    assert f.node_us is None


def test_a_grid_twice_as_fine_with_steps_half_as_long_comes_closer(monkeypatch):
    monkeypatch.setattr(N, "STEP_MS", N.STEP_MS / 2)
    size, grid = 2 * N.COMPARTMENTS, N.GRID / 2
    m0, h0, n0 = N.resting()
    u, m, h, n = [0.0] * size, [m0] * size, [h0] * size, [n0] * size
    for k in range(2 * N.STIMULATED):
        u[k] = N.REFERENCE_MV
    near, far = 2 * N.NEAR, 2 * N.FAR
    passed: dict[int, float] = {}
    for step in range(round(3.5 / N.STEP_MS)):
        nu, m, h, n = N.advance(u, m, h, n, 1 / grid**2)
        for k in (near, far):
            if k not in passed and u[k] < N.LEVEL_MV <= nu[k]:
                passed[k] = (step + (N.LEVEL_MV - u[k]) / (nu[k] - u[k])) * N.STEP_MS
        u = nu
    speed = (far - near) * grid * N.space_unit_mm(476.0) / (passed[far] - passed[near])
    assert f"{speed:.2f}" == "18.69"


def test_four_times_thinner_is_half_as_fast_and_a_pain_fibre_takes_a_second_a_metre():
    thin = nerve_figures(N.Fibre(diameter_um=119.0, myelin=False))
    assert thin.speed_m_s == pytest.approx(nerve_figures(SQUID).speed_m_s / 2, rel=1e-12)
    f = nerve_figures(PAIN)
    assert f"{f.speed_m_s:.3f}" == "0.853" and f"{f.path_ms / 1000:.2f}" == "1.17"
    assert f"{f.space_mm:.3f}" == "0.266" and 0.5 <= f.speed_m_s <= 2.0
    assert f.speed_m_s == pytest.approx(nerve_figures(SQUID).speed_m_s * math.sqrt(1 / 476), rel=1e-12)


def test_with_myelin_every_fibre_takes_15_1_us_a_node_and_a_touch_fibre_runs_66_m_s():
    assert f"{N.coupling_per_ms(True):.1f}" == "423.7" and f"{N.coupling_per_ms(True):.0f}" == "424"
    assert N.coupling_per_ms(False) == pytest.approx(100.0)
    f = nerve_figures(TOUCH)
    assert f"{f.speed_m_s:.1f}" == "66.2" and f"{f.path_ms:.1f}" == "15.1" and f"{f.node_us:.1f}" == "15.1"
    assert f.spacing_mm == pytest.approx(1.0) and f.space_mm is None and f.k_per_ms is None
    assert f"{f.speed_m_s / (5.6 * 10) - 1:.2f}" == "0.18"
    double = nerve_figures(N.Fibre(diameter_um=20.0))
    assert double.speed_m_s == pytest.approx(2 * f.speed_m_s, rel=1e-12) and double.node_us == f.node_us
    bare = nerve_figures(N.Fibre(diameter_um=10.0, myelin=False))
    assert f"{bare.speed_m_s:.2f}" == "2.70" and f"{f.speed_m_s / bare.speed_m_s:.1f}" == "24.5"
    # Even at a micrometre the model's myelin wins: it leaves out what makes thin sheathed fibres slow.
    assert nerve_figures(N.Fibre(diameter_um=1.0)).speed_m_s > nerve_figures(PAIN).speed_m_s
    assert f"{f.peak_mv:.1f}" == "90.3"


def test_all_or_nothing_from_17_96_mv_the_same_spike_above():
    assert f"{N.threshold_mv(False):.2f}" == "17.96" and f"{N.threshold_mv(True):.2f}" == "18.39"
    assert f"{N.threshold_mv(False):.1f}" == "18.0" and f"{N.threshold_mv(True):.1f}" == "18.4"
    for myelin in (False, True):
        t = N.threshold_mv(myelin)
        assert N.fires(myelin, t + 0.02) and not N.fires(myelin, t - 0.02)
        below = N.run(myelin, N.Stimulus(t - 0.02))
        assert below.far_ms == () and below.peak_mv < 2.0
        spikes = [N.run(myelin, N.Stimulus(s)).peak_mv for s in (t + 0.05, 40.0, 100.0)]
        assert max(spikes) - min(spikes) < 2.5, spikes
    # The trial's early stop changes nothing: a full trial agrees.
    assert not N.fires(False, N.threshold_mv(False) - 0.02)


def test_a_second_stimulus_2_ms_after_starts_nothing_3_ms_after_a_slower_pulse():
    for myelin in (False, True):
        first = N.reference(myelin).far_ms[0]
        assert len(N.run(myelin, N.Stimulus(second_ms=2.0)).far_ms) == 1
        r = N.run(myelin, N.Stimulus(second_ms=3.0))
        assert len(r.far_ms) == 2 and r.far_ms[1] - 3.0 > first
        late = N.run(myelin, N.Stimulus(second_ms=10.0))
        assert late.far_ms[1] - 10.0 == pytest.approx(first, abs=0.01)
    r = N.run(False, N.Stimulus(second_ms=3.0))
    assert f"{r.far_ms[0]:.2f}" == "2.23" and f"{r.far_ms[1] - 3.0:.2f}" == "2.71"
    assert r.end_ms == pytest.approx(9.0) and r.steps == 1800


def test_a_run_s_samples_and_its_moments():
    r = N.reference(True)
    assert len(r.trace) == r.steps + 1 == 1201 and len(r.profiles) == r.steps // N.PROFILE_EVERY + 1
    assert r.profiles[0][: N.STIMULATED_NODES] == (40.0,) * N.STIMULATED_NODES
    assert f"{r.electrode_ms[0]:.3f}" == "0.957" and f"{r.near_ms[0]:.3f}" == "0.504"
    assert nerve_profile_at(r, -1.0) == r.profiles[0] and nerve_profile_at(r, 99.0) == r.profiles[-1]
    every = N.PROFILE_EVERY * N.STEP_MS
    assert nerve_profile_at(r, 3 * every) == pytest.approx(r.profiles[3], abs=1e-12)
    mid = nerve_profile_at(r, 3.5 * every)
    assert mid[40] == pytest.approx((r.profiles[3][40] + r.profiles[4][40]) / 2, rel=1e-12)


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match=r"0\.1 to 1000 µm"):
        N.Fibre(diameter_um=0.05, myelin=False)
    with pytest.raises(ValueError, match=r"0\.1 to 30 µm"):
        N.Fibre(diameter_um=31.0)
    with pytest.raises(ValueError, match=r"0\.1 to 30 µm"):
        N.Fibre(diameter_um=math.nan)
    with pytest.raises(ValueError, match="0 to 100 mV"):
        N.Stimulus(strength_mv=-1.0)
    with pytest.raises(ValueError, match=r"0\.2 to 20 ms"):
        N.Stimulus(second_ms=0.1)
    with pytest.raises(ValueError, match="finite time"):
        nerve_profile_at(N.reference(True), math.inf)


def test_the_six_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("nerve")}
    assert list(found) == ["velocity", "measured", "spike", "rise", "myelin", "pain"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert f"{found['velocity'].expected:.2f}" == "18.76" and f"{found['velocity'].measured:.2f}" == "18.61"
    assert f"{100 * found['velocity'].deviation:.1f}" == "0.8"
    assert f"{100 * found['measured'].deviation:.0f}" == "12"
    assert f"{found['spike'].measured:.2f}" == "90.29" and f"{100 * found['spike'].deviation:.1f}" == "0.2"
    assert f"{found['rise'].measured:.1f}" == "420.7" and f"{100 * found['rise'].deviation:.1f}" == "2.4"
    assert f"{found['myelin'].measured:.1f}" == "66.2" and f"{100 * found['myelin'].deviation:.0f}" == "18"
    assert f"{found['pain'].measured:.3f}" == "0.853" and f"{100 * found['pain'].deviation:.0f}" == "32"
    assert found["pain"].tolerance == pytest.approx(0.6)
