"""The pulse in the artery's engine against the physiology its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
heart, 75 beats a minute, 70 mL a stroke, 0.3 s of ejection, 1.08 mmHg·s/mL
(18 Wood units) and 1.1 mL/mmHg; 0.8 s a beat, 366.5 mL/s at the ejection's
middle, 5.25 L/min; 116/75 mmHg, the pulse 41.3, the mean 94.5 = CO·R at 48 %
of the way up; τ 1.19 s, halving in 0.82 s; 43.3 mL (62 %) of each stroke
flowing on after the valve has closed, 26.7 mL while it is open, 69.7 mL/s
still just before the next beat; a rigid pipe's 396 mmHg; SV/PP 1.69, 54 %
more than C; Bikia et al.'s estimate 1.17 s; 36.9 mmHg after the first beat
from empty, settled in 7; 38.4 mmHg after a skipped beat; the three-element
Windkessel's 123/70 with Z_c 0.061; stiff arteries' 152/71 and 159/66; 150 and
40 beats a minute; the textbook's 120/80; the closed form against the
equation stepped by Runge–Kutta; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heart_figures, windkessel

pytestmark = pytest.mark.unit

W = windkessel
PAGE = W.Heart()
THREE = W.Heart(three=True)
STIFF = W.Heart(compliance=W.COMPLIANCE / W.AGE_COMPLIANCE, resistance=W.RESISTANCE * W.AGE_RESISTANCE)
STIFF_THREE = W.Heart(
    compliance=W.COMPLIANCE / W.AGE_COMPLIANCE, resistance=W.RESISTANCE * W.AGE_RESISTANCE, three=True
)


def _f(x: float, digits: int) -> str:
    return f"{x:.{digits}f}"


def test_the_page_s_heart_beats_75_a_minute_70_ml_through_1_08_and_1_1():
    assert (PAGE.rate, PAGE.stroke, PAGE.resistance, PAGE.compliance, PAGE.three) == (75.0, 70.0, 1.08, 1.1, False)
    assert W.EJECTION_S == 0.3 and W.CHARACTERISTIC_SHARE == 0.06
    # 18 Wood units: mmHg·min/L to mmHg·s/mL; and 1440 dyn·s/cm⁵ (1 mmHg = 1333.22 dyn/cm²).
    assert _f(18 * 60 / 1000, 2) == "1.08" and _f(1.08 * 1333.22, 0) == "1440"
    f = heart_figures(PAGE)
    assert f.period_s == 0.8 and _f(f.peak_flow, 1) == "366.5" and _f(f.output_l_min, 2) == "5.25"


def test_the_half_sine_ejects_the_stroke_in_0_3_seconds():
    # Simpson over the inflow: 70 mL; nothing after the valve, nothing in a skipped beat.
    n = 2000
    h = W.EJECTION_S / n
    total = sum((4 if i % 2 else 2) * W.inflow(PAGE, i * h) for i in range(1, n)) * h / 3
    assert total == pytest.approx(70.0, rel=1e-12)
    assert W.inflow(PAGE, 0.5) == 0.0 and W.inflow(PAGE, 0.15, skipped=True) == 0.0
    assert W.drained_ml(PAGE, W.steady_start(PAGE), 0.8) == pytest.approx(70.0, rel=1e-12)


def test_the_closed_form_is_the_windkessel_equation_stepped_by_runge_kutta():
    for heart in (PAGE, THREE, STIFF, W.Heart(rate=40, compliance=5, resistance=3)):
        rp, c = W.peripheral(heart), heart.compliance

        def slope(t: float, p: float, heart: W.Heart = heart, rp: float = rp, c: float = c) -> float:
            q = W.peak_flow(heart) * math.sin(math.pi * t / W.EJECTION_S) if t < W.EJECTION_S else 0.0
            return (q - p / rp) / c

        p, t, step = 30.0, 0.0, 1e-4
        n = round(W.period_s(heart) / step)
        for i in range(n):
            k1 = slope(t, p)
            k2 = slope(t + step / 2, p + step / 2 * k1)
            k3 = slope(t + step / 2, p + step / 2 * k2)
            k4 = slope(t + step, p + step * k3)
            p += step / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
            t = (i + 1) * step
        assert p == pytest.approx(W.end_of_beat(heart, 30.0), rel=1e-9)


def test_three_elements_are_wikipedia_s_equation_with_z_c_six_percent():
    # (1 + R₁/R₂)·I + C·R₁·dI/dt = P/R₂ + C·dP/dt, at moments in the ejection, by central differences.
    r1, r2, c = W.characteristic(THREE), W.peripheral(THREE), THREE.compliance
    assert r1 / r2 == pytest.approx(0.06) and r1 + r2 == pytest.approx(1.08, rel=1e-15)
    assert _f(r1, 3) == "0.061"
    p0 = W.steady_start(THREE)
    d = 1e-6
    for t in (0.05, 0.15, 0.25):
        di = (W.inflow(THREE, t + d) - W.inflow(THREE, t - d)) / (2 * d)
        dp = (W.pressure(THREE, p0, t + d) - W.pressure(THREE, p0, t - d)) / (2 * d)
        left = (1 + r1 / r2) * W.inflow(THREE, t) + c * r1 * di
        right = W.pressure(THREE, p0, t) / r2 + c * dp
        assert left == pytest.approx(right, rel=1e-6)


def test_116_over_75_the_pulse_41_3_the_mean_94_5_at_48_percent():
    f = heart_figures(PAGE)
    assert (_f(f.systolic, 1), _f(f.diastolic, 1), _f(f.pulse, 1)) == ("116.0", "74.7", "41.3")
    assert f"{f.systolic:.0f}/{f.diastolic:.0f}" == "116/75"
    assert _f(f.mean, 1) == "94.5" and f.mean == pytest.approx(f.mean_by_resistance, rel=1e-12)
    assert f.mean_by_resistance == pytest.approx(75 / 60 * 70 * 1.08)
    assert _f(100 * f.mean_position, 0) == "48"
    # Klabunde's third: 80 + 40/3 = 93 for 120/80; the model's pulse is rounder.
    assert _f(80 + 40 / 3, 0) == "93"
    # The textbook's 120/80: the model 3 % and 7 % under.
    assert (W.TEXTBOOK_SYSTOLIC, W.TEXTBOOK_DIASTOLIC) == (120.0, 80.0)
    assert _f(100 * (1 - f.systolic / 120), 0) == "3" and _f(100 * (1 - f.diastolic / 80), 0) == "7"


def test_the_extremes_are_the_beat_s_highest_and_lowest_on_a_fine_grid():
    for heart in (PAGE, THREE, STIFF, STIFF_THREE, W.Heart(rate=150), W.Heart(rate=40, stroke=10)):
        f = heart_figures(heart)
        p0 = W.steady_start(heart)
        grid = [W.pressure(heart, p0, W.period_s(heart) * k / 20000) for k in range(20001)]
        assert max(grid) <= f.systolic + 1e-9 and max(grid) == pytest.approx(f.systolic, rel=1e-6)
        assert min(grid) >= f.diastolic - 1e-9 and min(grid) == pytest.approx(f.diastolic, rel=1e-6)


def test_the_steady_beat_is_the_beat_map_s_fixed_point_reached_in_seven_beats():
    p0 = W.steady_start(PAGE)
    assert W.end_of_beat(PAGE, p0) == pytest.approx(p0, rel=1e-13)
    seen = W.starts(PAGE, 0.0, 10)
    assert _f(seen[1], 1) == "36.9" and _f(heart_figures(PAGE).first_start, 1) == "36.9"
    # Each beat leaves e^{−T/τ} of what is missing.
    shrink = math.exp(-0.8 / 1.188)
    for n in range(11):
        assert seen[n] == pytest.approx(p0 * (1 - shrink**n), rel=1e-12, abs=1e-12)
    assert heart_figures(PAGE).settle_beats == 7
    assert p0 - seen[6] > 0.01 * p0 >= p0 - seen[7]
    assert _f(shrink, 2) == "0.51"


def test_tau_1_19_seconds_halving_in_0_82_longer_than_the_half_second_between():
    f = heart_figures(PAGE)
    assert _f(f.tau_s, 3) == "1.188" and _f(f.tau_s, 2) == "1.19" and _f(f.half_s, 2) == "0.82"
    assert f.tau_s > 2 * (f.period_s - W.EJECTION_S)


def test_43_ml_flow_on_after_the_valve_closes_26_7_while_it_is_open():
    f = heart_figures(PAGE)
    assert _f(f.stored_ml, 1) == "43.3" and _f(100 * f.stored_share, 0) == "62"
    assert _f(f.during_ejection_ml, 1) == "26.7" and f.stored_ml + f.during_ejection_ml == pytest.approx(70.0)
    # Just before the next beat 69.7 mL/s still flow on, 80 % of the mean 87.5.
    assert _f(f.last_outflow, 1) == "69.7" and _f(100 * f.last_outflow / 87.5, 0) == "80"
    # The outflow after the valve has closed, summed, is what was stored.
    p0 = W.steady_start(PAGE)
    n, a, b = 2000, W.EJECTION_S, 0.8
    h = (b - a) / n
    total = W.outflow(PAGE, p0, a) + W.outflow(PAGE, p0, b)
    total += sum((4 if i % 2 else 2) * W.outflow(PAGE, p0, a + i * h) for i in range(1, n))
    assert total * h / 3 == pytest.approx(f.stored_ml, rel=1e-10)


def test_a_rigid_pipe_would_peak_at_396_mmhg_and_fall_to_naught():
    f = heart_figures(PAGE)
    assert _f(f.rigid_peak, 0) == "396"
    # As the arteries stiffen, the Windkessel's peak climbs towards it.
    peaks = [heart_figures(W.Heart(compliance=c)).systolic for c in (2.0, 1.1, 0.5, 0.2, 0.1)]
    assert peaks == sorted(peaks) and peaks[-1] < f.rigid_peak


def test_stroke_over_pulse_overestimates_c_by_54_percent_bikia_s_tau_1_4_percent_off():
    f = heart_figures(PAGE)
    assert _f(f.sv_over_pp, 2) == "1.69" and _f(100 * f.overestimate, 0) == "54"
    assert _f(f.tau_estimate_s, 2) == "1.17" and _f(100 * (f.tau_s / f.tau_estimate_s - 1), 1) == "1.4"


def test_a_skipped_beat_leaves_38_4_mmhg_as_the_next_begins():
    f = heart_figures(PAGE)
    assert _f(f.skip_low, 1) == "38.4"
    p0 = W.steady_start(PAGE)
    assert W.starts(PAGE, p0, 2, skipped=(0,))[1] == pytest.approx(f.skip_low, rel=1e-14)
    assert W.pressure(PAGE, p0, 0.4, skipped=True) == pytest.approx(p0 * math.exp(-0.4 / 1.188), rel=1e-14)


def test_compliance_sets_the_pulse_not_the_mean():
    means, pulses = [], []
    for c in (0.3, 0.6, 1.1, 2.0, 4.0):
        f = heart_figures(W.Heart(compliance=c))
        means.append(f.mean)
        pulses.append(f.pulse)
        assert f.mean == pytest.approx(94.5, rel=1e-11)
    assert pulses == sorted(pulses, reverse=True)


def test_stiff_arteries_of_age_152_over_71_and_with_three_elements_159_over_66():
    assert (W.AGE_RESISTANCE, W.AGE_COMPLIANCE) == (1.15, 2.0)
    assert _f(STIFF.compliance, 2) == "0.55" and _f(STIFF.resistance, 3) == "1.242"
    f = heart_figures(STIFF)
    assert f"{f.systolic:.0f}/{f.diastolic:.0f}" == "152/71" and _f(f.pulse, 1) == "81.5"
    assert _f(f.mean, 1) == "108.7" and _f(100 * (f.mean / 94.5 - 1), 0) == "15"
    assert _f(f.stored_ml, 1) == "42.5" and _f(f.tau_s, 2) == "0.68"
    # The pulse pressure almost doubles: the stiff arteries' swing twice the young ones'.
    assert _f(f.pulse / heart_figures(PAGE).pulse, 2) == "1.97"
    g = heart_figures(STIFF_THREE)
    assert f"{g.systolic:.0f}/{g.diastolic:.0f}" == "159/66"
    # At the same R, half the compliance: the systolic up, the diastolic down (Klabunde).
    half = heart_figures(W.Heart(compliance=0.55))
    page = heart_figures(PAGE)
    assert half.systolic > page.systolic and half.diastolic < page.diastolic


def test_three_elements_123_over_70_the_same_mean():
    f = heart_figures(THREE)
    assert f"{f.systolic:.0f}/{f.diastolic:.0f}" == "123/70" and _f(f.pulse, 1) == "53.3"
    assert f.mean == pytest.approx(94.5, rel=1e-11)
    assert f.diastolic == f.start, "with three elements the pressure rises as the valve opens"


def test_faster_the_mean_doubles_and_the_pulse_shrinks_slower_it_falls_further():
    fast = heart_figures(W.Heart(rate=150))
    assert f"{fast.systolic:.0f}/{fast.diastolic:.0f}" == "201/177" and _f(fast.mean, 0) == "189"
    assert _f(fast.pulse, 1) == "23.3" and _f(100 * fast.mean_position, 0) == "50"
    slow = heart_figures(W.Heart(rate=40))
    assert f"{slow.systolic:.0f}/{slow.diastolic:.0f}" == "79/28" and _f(slow.mean, 1) == "50.4"


def test_the_page_s_numbers_lie_within_the_sources_ranges():
    # C within Liu et al.'s 0.47 to 1.86 (through Shi et al.) and the Asklepios cohort's 1.4 ± 0.5;
    # R within Liu et al.'s 0.89 to 1.99; Z_c within Westerhof et al.'s 5–7 %; age's 15 % within
    # their 10–20 %, its factor 2 within their 2–4.
    assert 0.47 <= W.COMPLIANCE <= 1.86 and 1.4 - 0.5 <= W.COMPLIANCE <= 1.4 + 0.5
    assert 0.89 <= W.RESISTANCE <= 1.99
    assert 0.05 <= W.CHARACTERISTIC_SHARE <= 0.07
    assert 0.10 <= W.AGE_RESISTANCE - 1 <= 0.20 and 2 <= W.AGE_COMPLIANCE <= 4
    # Bikia et al.'s k′ for all ages, and the preview's moment: 0.15 s into a beat, 96.7 mmHg.
    assert W.DECAY_K == 0.64
    assert _f(W.pressure(PAGE, W.steady_start(PAGE), 0.15), 1) == "96.7"


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match="40 to 150 times"):
        W.Heart(rate=30)
    with pytest.raises(ValueError, match="10 to 150 mL"):
        W.Heart(stroke=float("nan"))
    with pytest.raises(ValueError, match=r"0\.1 to 5 mL/mmHg"):
        W.Heart(compliance=0.0)
    with pytest.raises(ValueError, match=r"0\.3 to 3 mmHg"):
        W.Heart(resistance=4.0)
    with pytest.raises(ValueError, match="three elements or two"):
        W.Heart(three=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="within its beat"):
        W.pressure(PAGE, 80.0, 0.9)
    with pytest.raises(ValueError, match="naught to 10000 mmHg"):
        W.windkessel(PAGE, -1.0, 0.1)
    with pytest.raises(ValueError, match="naught to 1000 beats"):
        W.starts(PAGE, 0.0, 1001)


def test_the_five_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("heart")}
    assert list(found) == ["mean", "decay", "tau", "stored", "sv_pp"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert _f(found["mean"].expected, 1) == "94.5" and _f(75 / 60 * 70, 1) == "87.5"
    assert _f(found["decay"].expected, 4) == "0.3348" and _f(2 * 0.8 - 0.3, 1) == "1.3"
    assert _f(found["tau"].expected, 3) == "1.171" and _f(found["tau"].measured, 3) == "1.188"
    assert _f(100 * found["tau"].deviation, 1) == "1.4"
    assert _f(found["stored"].measured, 1) == "43.3" and _f(100 * found["stored"].deviation, 0) == "24"
    assert _f(found["sv_pp"].measured, 2) == "1.54" and _f(100 * found["sv_pp"].deviation, 1) == "3.7"
    assert _f(70 / heart_figures(PAGE).pulse, 3) == "1.694"
    assert all(not r.derived for r in found.values())
