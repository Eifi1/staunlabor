"""The flu in the boarding school's engine against the epidemiology its page states.

Every figure in the page's catalogue sentences is asserted here: the school's
763 boys, one ill on 21 January, the 512 counted ill and the fourteen counts in
bed with 298 on 27 January; the least-squares fit on a grid of hundredths,
R₀ 3.77 and 2.26 days, β 1.668 and γ 0.442 a day, 17.2 boys off on average, the
case study's 3.23 within reach; the first boy two after 0.567 days; 292 ill at
once on day 6.35, 287 of the model in bed on 27 January; the wave turning at
202 susceptible, 73.5 % immune; over after 23.8 days; 744 ever ill, 97.5 %, 19
never against the school's 512, 67 %; the herd threshold for R₀ 2 and 10, 50 %
and 90 %, a flu of R₀ 2 over three days leaving a fifth; 73.4 % vaccinated
holding off any wave, half the boys leaving 90 never ill and 292 ill; the run
against the final-size relation and the first integral; Runge–Kutta against a
step ten times finer; the moments between samples; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import epidemic_figures, epidemic_sir

pytestmark = pytest.mark.unit

E = epidemic_sir
PAGE = E.Outbreak()
N = E.BOYS


def test_the_school_is_763_boys_one_ill_512_counted_and_fourteen_days_in_bed():
    assert N == 763 and E.FIRST_ILL == 1 and E.COUNTED_ILL == 512
    assert E.IN_BED == (3, 8, 26, 76, 225, 298, 258, 233, 189, 128, 68, 29, 14, 4)
    assert max(E.IN_BED) == E.IN_BED[5] == 298, "the most in bed on day 6, 27 January"
    assert f"{100 * E.COUNTED_ILL / N:.0f}" == "67"
    assert E.start(PAGE) == (762.0, 1.0, 0.0)
    assert (PAGE.r0, PAGE.days_ill, PAGE.vaccinated) == (3.77, 2.26, 0.0)
    f = epidemic_figures(PAGE)
    assert f"{f.beta_per_day:.3f}" == "1.668" and f"{f.gamma_per_day:.3f}" == "0.442"
    assert f.beta_per_day / f.gamma_per_day == pytest.approx(3.77, rel=1e-15)


def test_the_fit_is_the_least_squares_of_the_fourteen_counts_on_a_grid_of_hundredths():
    best = epidemic_figures(PAGE).bed_rmse
    assert f"{best:.1f}" == "17.2"
    for dr in (-0.01, 0.0, 0.01):
        for dd in (-0.01, 0.0, 0.01):
            if dr or dd:
                near = E.Outbreak(r0=round(3.77 + dr, 2), days_ill=round(2.26 + dd, 2))
                assert epidemic_figures(near).bed_rmse > best, (dr, dd)
    # The case study's Bayesian fit, R₀ 3.23 (2.75 to 3.84): the least squares lie inside it, 17 % above.
    assert 2.75 < PAGE.r0 < 3.84 and f"{PAGE.r0 / 3.23 - 1:.2f}" == "0.17"
    # Its means, β 1.73 and γ 0.54 a day, miss the beds by more: 31.8 boys.
    stan = E.Outbreak(r0=1.73 / 0.54, days_ill=1 / 0.54)
    assert f"{epidemic_figures(stan).bed_rmse:.1f}" == "31.8"


def test_the_first_boy_becomes_two_in_0_567_days_as_the_early_growth_rate_says():
    f = epidemic_figures(PAGE)
    assert f.doubled_d is not None and f"{f.doubled_d:.3f}" == "0.567"
    assert f"{24 * f.doubled_d:.0f}" == "14", "some 14 hours"
    rate = f.gamma_per_day * (3.77 * 762 / 763 - 1)
    assert f.doubled_d == pytest.approx(math.log(2) / rate, rel=2e-3)
    assert f"{f.start_reproduction:.2f}" == "3.77" and f.wave


def test_292_are_ill_at_once_on_27_january_the_model_s_287_against_the_298_in_bed():
    r = E.run(PAGE)
    assert f"{r.peak.ill:.1f}" == "292.3" and f"{r.peak.day:.2f}" == "6.35"
    assert math.floor(r.peak.day) == 6, "day 6 is 27 January"
    day6 = r.ill[6 * E.SAMPLE_EVERY]
    assert r.day[6 * E.SAMPLE_EVERY] == pytest.approx(6.0, abs=1e-12)
    assert f"{day6:.0f}" == "287" and f"{1 - day6 / 298:.3f}" == "0.037"
    # The top is a top: the samples around it lie below it.
    k = round(r.peak.day / (E.STEP_D * E.SAMPLE_EVERY))
    assert max(r.ill) <= r.peak.ill and r.ill[k - 1] < r.peak.ill > r.ill[k + 1]


def test_the_wave_turns_where_202_can_still_catch_it_73_5_percent_immune():
    f = epidemic_figures(PAGE)
    assert f"{f.threshold:.1f}" == "202.4" and f"{f.peak.susceptible:.1f}" == "202.4"
    assert f"{f.threshold:.0f}" == "202"
    assert f"{100 * f.herd_share:.1f}" == "73.5"
    assert 1 - f.peak.susceptible / N == pytest.approx(f.herd_share, rel=1e-5)
    # dI/dt = (R₀·S/N − 1)·γ·I: the ill grow on every sample before the top, fall on every one after.
    r = E.run(PAGE)
    for s, before, after in zip(r.susceptible[:-1], r.ill[:-1], r.ill[1:], strict=True):
        if s > f.threshold * 1.001:
            assert after > before
        elif s < f.threshold * 0.999:
            assert after < before


def test_744_catch_it_and_19_never_against_the_512_the_school_counted():
    f = epidemic_figures(PAGE)
    assert f"{f.caught:.0f}" == "744" and f"{100 * f.caught_share:.1f}" == "97.5"
    assert f"{f.never:.0f}" == "19" and f"{100 * f.never_share:.1f}" == "2.5"
    assert f.caught + f.never == pytest.approx(N, rel=1e-15)
    assert f.caught / E.COUNTED_ILL > 1.45, "the model has 45 % more ill than the school counted"
    assert f.over_d is not None and f"{f.over_d:.1f}" == "23.8"


def test_the_run_ends_as_the_final_size_relation_says():
    for o in (
        PAGE,
        E.Outbreak(vaccinated=0.5),
        E.Outbreak(r0=2.0, days_ill=3.0),
        E.Outbreak(r0=10.0, days_ill=10.0),
        E.Outbreak(r0=0.5),
    ):
        s0, _, immune = E.start(o)
        r = E.run(o)
        s_inf = E.final_share(o.r0, s0 / N, immune / N)
        assert r.never / N == pytest.approx(s_inf, rel=1e-6, abs=1e-9), o
        # s∞ = s₀·e^{−R₀·(r∞ − r₀)}: the relation itself.
        assert s_inf == pytest.approx(s0 / N * math.exp(-o.r0 * (1 - s_inf - immune / N)), rel=1e-12)
        assert epidemic_figures(o).relation_never_share == s_inf


def test_the_first_integral_holds_along_the_run():
    # I + S − ρ·ln S = const (German Wikipedia's "erstes Integral"), along every sample.
    r = E.run(PAGE)
    rho = N / PAGE.r0
    first = r.ill[0] + r.susceptible[0] - rho * math.log(r.susceptible[0])
    for s, i in zip(r.susceptible, r.ill, strict=True):
        assert i + s - rho * math.log(s) == pytest.approx(first, rel=1e-9)
    assert r.peak.ill == pytest.approx(N - rho + rho * math.log(rho / 762), rel=1e-8)


def test_the_herd_threshold_is_half_for_r0_two_and_nine_tenths_for_ten():
    assert epidemic_figures(E.Outbreak(r0=2.0)).herd_share == 0.5
    assert epidemic_figures(E.Outbreak(r0=10.0)).herd_share == pytest.approx(0.9, rel=1e-15)
    flu = epidemic_figures(E.Outbreak(r0=2.0, days_ill=3.0))
    assert f"{100 * flu.never_share:.0f}" == "20" and f"{flu.peak.ill:.0f}" == "118"
    assert f"{100 * flu.caught_share:.0f}" == "80"
    assert f"{flu.peak.day:.0f}" == "19"
    assert epidemic_figures(E.Outbreak(r0=0.5)).herd_share == 0.0


def test_vaccinating_73_4_percent_holds_off_any_wave_and_half_leaves_90_never_ill():
    f = epidemic_figures(PAGE)
    assert f"{100 * f.herd_vaccinated:.1f}" == "73.4"
    held = epidemic_figures(E.Outbreak(vaccinated=0.74))
    assert not held.wave and held.peak.day == 0.0 and held.peak.ill == 1.0 and held.doubled_d is None
    assert held.start_reproduction < 1
    small = epidemic_figures(E.Outbreak(vaccinated=0.73))
    assert small.wave and small.peak.ill < 1.03
    half = epidemic_figures(E.Outbreak(vaccinated=0.5))
    assert f"{half.never:.0f}" == "90" and f"{100 * half.never_share:.1f}" == "11.8"
    assert f"{half.caught:.0f}" == "292" and f"{half.peak.ill:.1f}" == "51.6"
    assert f"{half.peak.day:.1f}" == "14.3"


def test_runge_kutta_at_a_hundredth_of_a_day_against_a_step_ten_times_finer():
    s, i, _ = E.start(PAGE)
    fine_s, fine_i = s, i
    for day in range(1, 11):
        for _ in range(100):
            s, i = E.advance(PAGE, s, i)
        for _ in range(1000):
            fine_s, fine_i = E.advance(PAGE, fine_s, fine_i, E.STEP_D / 10)
        assert i == pytest.approx(fine_i, rel=1e-8), day
        assert s == pytest.approx(fine_s, rel=1e-8), day
    r = E.run(PAGE)
    assert r.ill[100] == i and r.susceptible[100] == s


def test_the_days_ill_change_how_fast_the_wave_runs_not_how_many_it_reaches():
    slow = epidemic_figures(E.Outbreak(days_ill=5.0))
    fast = epidemic_figures(PAGE)
    assert slow.caught == pytest.approx(fast.caught, rel=1e-6)
    assert slow.peak.day > 2 * fast.peak.day and slow.peak.ill == pytest.approx(fast.peak.ill, rel=1e-6)


def test_a_moment_lies_between_its_samples_and_the_end_holds_after_the_run():
    r = E.run(PAGE)
    a, b = E.moment(r, 6.0), E.moment(r, 6.1)
    mid = E.moment(r, 6.05)
    assert mid.ill == pytest.approx((a.ill + b.ill) / 2, rel=1e-15)
    assert a.ill == r.ill[60] and a.susceptible + a.ill + a.immune == pytest.approx(N, rel=1e-15)
    assert E.moment(r, -1.0) == E.moment(r, 0.0)
    assert E.moment(r, 1e9).susceptible == r.never
    assert r.end_d >= E.SCHOOL_D and r.ill[-1] < E.END_ILL


def test_a_wave_still_growing_after_a_year_is_its_largest_so_far():
    r = E.run(E.Outbreak(r0=1.05, days_ill=30.0))
    assert r.end_d == pytest.approx(365.0, rel=1e-12) and r.over_d is None
    assert r.peak.day == r.end_d and r.peak.ill == r.ill[-1] > 1


def test_the_final_share_s_bracket():
    assert E.final_share(0.5, 1.0, 0.0) == pytest.approx(1.0, rel=1e-15), "nobody ill, R₀ below one: none falls ill"
    assert E.final_share(3.0, 0.0, 0.5) == 0.0
    assert E.final_share(2.0, 1.0, 0.0) == pytest.approx(0.2031878699, rel=1e-9), "R₀ 2: a fifth never ill"


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match=r"R₀ is 0\.1 to 20"):
        E.Outbreak(r0=0.0)
    with pytest.raises(ValueError, match=r"R₀ is 0\.1 to 20"):
        E.Outbreak(r0=math.nan)
    with pytest.raises(ValueError, match=r"0\.5 to 30 days"):
        E.Outbreak(days_ill=31.0)
    with pytest.raises(ValueError, match="naught to one"):
        E.Outbreak(vaccinated=1.1)
    with pytest.raises(ValueError, match="a tenth of a day"):
        E.advance(PAGE, 762.0, 1.0, 0.2)
    with pytest.raises(ValueError, match="finite day"):
        E.moment(E.run(PAGE), math.inf)
    with pytest.raises(ValueError, match="more than naught"):
        E.final_share(0.0, 1.0, 0.0)
    with pytest.raises(ValueError, match="naught to one in all"):
        E.final_share(2.0, 0.8, 0.3)


def test_the_six_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("epidemic")}
    assert list(found) == ["peak", "threshold", "final", "doubling", "school", "textbook"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['peak'].expected:.1f}" == "292.3" and f"{N / 3.77:.2f}" == "202.39"
    assert f"{found['threshold'].expected:.4f}" == "0.7347"
    assert f"{100 * found['final'].expected:.1f}" == "11.8" and f"{found['final'].measured * N:.0f}" == "90"
    assert f"{found['doubling'].expected:.3f}" == "0.567"
    assert f"{100 * found['doubling'].deviation:.1f}" == "0.1"
    assert f"{found['school'].measured:.1f}" == "286.9" and f"{100 * found['school'].deviation:.1f}" == "3.7"
    assert f"{found['textbook'].measured:.0f}" == "744" and f"{100 * found['textbook'].deviation:.1f}" == "1.9"
    assert found["school"].tolerance == 0.06 and f"{17.16 / 298:.3f}" == "0.058"
    assert found["doubling"].derived is False and all(not r.derived for r in found.values())
