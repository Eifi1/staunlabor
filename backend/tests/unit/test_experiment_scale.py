"""The chain falling on a scale: its engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
ideal chain of 1 m and 100 g, landing after 0.452 s at 4.43 m/s with the scale
at 300 g, three times the pile at every moment (75 g half-way, after 0.226 s,
the push 50 g; at the end 200 g); Hamm and Géminard's chain of 1.898 m and
29.6 g, 0.622 s and 88.8 g as an ideal chain; as their ball chain (γ 0.83,
links of 4.46 mm) 0.585 s, 37.1 ms early (0.940 of the free fall; their eq. 5
alone 0.9397, 37.5 ms; measured 38 ms), a ball let go with it still 21.9 cm up,
11.6 % of the chain (they: 12 %); 2.66 times the pile at the start, 2.90
half-way, three times once 60.5 % lies on the pan, 5.5 weights 3.5 ms before
the last link, 4.0 cm up, and at the last link 14.8 m/s and 12.7 weights; the
page's chain as a ball chain 26.7 ms early and 10.5 weights; their loop chain
with γ 0.95, 11.7 ms early; the bound γ = ½, 0.847; the refusals; and the
checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chain_scale as cs
from staunlabor.domain.experiments import scale_figures

from .ode import rk4

pytestmark = pytest.mark.unit

G = cs.G
PAGE = cs.Chain()
BALL = cs.chain_of("ball")
HG_IDEAL = cs.chain_of("ideal", cs.HG_LENGTH_M, cs.HG_MASS_KG)
HG_BALL = cs.chain_of("ball", cs.HG_LENGTH_M, cs.HG_MASS_KG)


def _eq9(alpha: float) -> float:
    """Pantaleone's eq. (9): the fall time over a free fall's."""
    a = 1 + 2 * alpha
    return 0.5 * math.sqrt(math.pi / a) * math.gamma((1 + alpha) / a) / math.gamma((3 + 4 * alpha) / (2 + 4 * alpha))


def _hg(gamma: float) -> cs.Chain:
    """Hamm and Géminard's own law, eq. 5, all but without the fade: a link of a picometre."""
    return cs.Chain(length_m=cs.HG_LENGTH_M, mass_kg=cs.HG_MASS_KG, gamma=gamma, link_m=1e-12)


def test_the_page_s_chain_is_an_ideal_one_of_1_m_and_100_g_landing_after_0_452_s_with_300_g():
    assert (PAGE.length_m, PAGE.mass_kg, PAGE.gamma, PAGE.link_m) == (1.0, 0.1, 1.0, 0.0)
    assert cs.START_CHAIN == "ideal" and cs.chain_of(cs.START_CHAIN) == PAGE
    f = scale_figures(PAGE)
    assert f"{f.fall_s:.3f}" == "0.452" and f.fall_s == f.free_s and f.early_s == 0
    assert f"{f.end_speed_m_s:.2f}" == "4.43" and f.end_speed_m_s == f.free_speed_m_s
    assert f.end_g == pytest.approx(300.0, rel=1e-12) and f.rest_g == 100.0
    assert f.end_weights == pytest.approx(3.0, rel=1e-12) and f.half_ratio == pytest.approx(3.0, rel=1e-12)
    assert f.ball_gap_m == pytest.approx(0.0, abs=1e-15) and f.mu_kg_m == pytest.approx(0.1)


def test_the_ideal_chain_reads_three_times_its_pile_at_every_moment():
    # Hamm and Géminard's eq. 1: the pile's weight and μ·v², with v² = 2·g·x.
    for share in (0.01, 0.2, 0.5, 0.9, 1.0):
        y = PAGE.length_m * (1 - share)
        assert cs.reading_n(PAGE, y) == pytest.approx(3 * cs.pile_n(PAGE, y), rel=1e-12)
        assert cs.push_n(PAGE, y) == pytest.approx(2 * cs.pile_n(PAGE, y), rel=1e-12)
        assert cs.tension_n(PAGE, y) == 0.0
    # Half-way through the fall, 0.226 s: 75 g on the scale for 25 g on the pan.
    half = cs.free_s(PAGE) / 2
    m = cs.moment(PAGE, half)
    assert f"{half:.3f}" == "0.226" and m.hanging_m == pytest.approx(0.75, rel=1e-12)
    assert f"{m.reading_n / G * 1000:.0f}" == "75" and f"{m.pile_n / G * 1000:.0f}" == "25"
    # The push, 50 g half-way and 200 g at the last link, beside 100 g of pile.
    assert f"{m.push_n / G * 1000:.0f}" == "50" and f"{cs.push_n(PAGE, 0.0) / G * 1000:.0f}" == "200"
    assert m.reading_n == pytest.approx(1.5 * 0.1 * G**2 * half**2, rel=1e-12)


def test_the_reading_drops_to_the_chain_s_weight_once_the_last_link_has_landed():
    end = cs.free_s(PAGE)
    before, after = cs.moment(PAGE, end * (1 - 1e-9)), cs.moment(PAGE, end)
    assert not before.landed and before.reading_n == pytest.approx(3 * cs.weight_n(PAGE), rel=1e-6)
    assert after.landed and after.reading_n == cs.weight_n(PAGE) and after.speed_m_s == 0.0
    rest = cs.moment(PAGE, 0.0)
    assert rest.reading_n == 0.0 and rest.hanging_m == PAGE.length_m and not rest.landed
    assert cs.moment(PAGE, 5.0).landed and cs.moment(PAGE, 5.0).ball_m == 0.0


def test_hamm_and_geminard_s_chain_as_an_ideal_one_lands_after_0_622_s_with_88_8_g():
    f = scale_figures(HG_IDEAL)
    assert (cs.HG_LENGTH_M, cs.HG_MASS_KG, cs.BALL_LINK_M, cs.BALL_GAMMA) == (1.898, 0.0296, 4.46e-3, 0.83)
    assert f"{f.fall_s:.3f}" == "0.622" and f"{f.end_g:.1f}" == "88.8" and f"{f.rest_g:.1f}" == "29.6"


def test_their_ball_chain_lands_37_1_ms_early_with_a_ball_still_21_9_cm_up():
    f = scale_figures(HG_BALL)
    assert f"{f.fall_s:.3f}" == "0.585" and f"{1000 * f.early_s:.1f}" == "37.1"
    assert f"{f.share:.3f}" == "0.940"
    # Their eq. 5 alone: 0.9397, 37.5 ms; they computed 36 ms and measured 38 ms.
    assert f"{_eq9(0.17):.4f}" == "0.9397" and f"{1000 * (1 - _eq9(0.17)) * f.free_s:.1f}" == "37.5"
    # The ball let go with the top: 21.9 cm up, 11.6 % of the chain ("12% of the total length").
    assert f"{100 * f.ball_gap_m:.1f}" == "21.9" and f"{100 * f.ball_gap_m / cs.HG_LENGTH_M:.1f}" == "11.6"
    assert f.ball_gap_m == pytest.approx(cs.HG_LENGTH_M - G * f.fall_s**2 / 2, rel=1e-12)


def test_the_ball_chain_reads_less_than_three_times_at_first_and_more_from_60_5_percent():
    f = scale_figures(HG_BALL)
    assert f"{f.half_ratio:.2f}" == "2.90"
    # At the start it falls freely, and the pan gives only γ of the push, a link's
    # fade the less: 1 + 2·(1 − (1 − γ)·L/(L + ℓ)), 2.66.
    top = HG_BALL.length_m * (1 - 1e-9)
    start = 1 + 2 * (1 - 0.17 * HG_BALL.length_m / (HG_BALL.length_m + HG_BALL.link_m))
    assert cs.reading_n(HG_BALL, top) / cs.pile_n(HG_BALL, top) == pytest.approx(start, rel=1e-6)
    assert f"{start:.2f}" == "2.66"

    def ratio(y: float) -> float:
        return cs.reading_n(HG_BALL, y) / cs.pile_n(HG_BALL, y) - 3

    lo, hi = 0.05, 1.5
    assert ratio(lo) > 0 > ratio(hi)
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if ratio(mid) > 0 else (lo, mid)
    assert f"{100 * (1 - lo / HG_BALL.length_m):.1f}" == "60.5"


def test_the_ball_chain_passes_their_measured_5_5_weights_3_5_ms_before_the_last_link():
    weight = cs.weight_n(HG_BALL)
    lo, hi = 0.0, HG_BALL.length_m
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if cs.reading_n(HG_BALL, mid) > 5.5 * weight else (lo, mid)
    assert f"{100 * lo:.1f}" == "4.0"
    assert f"{1000 * (cs.fall_s(HG_BALL) - cs.time_at(HG_BALL, lo)):.1f}" == "3.5"
    f = scale_figures(HG_BALL)
    assert f"{f.end_speed_m_s:.1f}" == "14.8" and f"{f.end_weights:.1f}" == "12.7" and f"{f.end_g:.0f}" == "377"
    # The pull is naught at the pan: the last link is stopped by the pan alone.
    assert cs.tension_n(HG_BALL, 0.0) == 0.0
    assert f.end_n == pytest.approx(weight + cs.mu(HG_BALL) * f.end_speed_m_s**2, rel=1e-12)


def test_the_page_s_chain_as_a_ball_chain_lands_26_7_ms_early_at_10_5_weights():
    f = scale_figures(BALL)
    assert f"{1000 * f.early_s:.1f}" == "26.7" and f"{f.share:.3f}" == "0.941"
    assert f"{100 * f.ball_gap_m:.1f}" == "11.5" and f"{f.end_weights:.1f}" == "10.5"


def test_the_time_integral_meets_pantaleone_s_closed_form_from_the_bound_to_the_ideal_chain():
    for gamma in (0.5, 0.6, 0.83, 0.88, 0.95, 0.99):
        assert scale_figures(_hg(gamma)).share == pytest.approx(_eq9(1 - gamma), rel=2e-7), gamma
    # Their loop chain, 1.890 m and 41.8 g with γ ≃ 0.95: 11.7 ms early, where they measured 8 ms.
    loop = cs.Chain(length_m=1.890, mass_kg=0.0418, gamma=0.95, link_m=1e-12)
    assert f"{1000 * scale_figures(loop).early_s:.1f}" == "11.7"
    # The bound where the energy is kept: 0.847 of the free fall (Hamm and Géminard).
    assert f"{scale_figures(_hg(0.5)).share:.3f}" == "0.847"
    # The ideal chain's closed form and the integral agree as γ goes to 1.
    near = cs.Chain(gamma=1 - 1e-9, link_m=1e-12)
    assert cs.fall_s(near) == pytest.approx(cs.free_s(PAGE), rel=1e-6)


def test_the_speed_s_closed_form_solves_the_law_of_motion():
    # ÿ = −g − (1 − γ)·ẏ²/(y + ℓ) stepped by the tests' own Runge–Kutta from rest.
    def law(_t: float, s: list[float]) -> list[float]:
        y, v = s
        return [v, -G - (1 - HG_BALL.gamma) * v * v / (y + HG_BALL.link_m)]

    for t in (0.1, 0.3, 0.5, 0.58):
        trace = rk4(law, [HG_BALL.length_m, 0.0], 1e-5, t, sample_every=10**9)
        y, v = trace.states[0][-1], trace.states[1][-1]
        assert cs.speed_sq(HG_BALL, y) == pytest.approx(v * v, rel=1e-8)
        assert cs.time_at(HG_BALL, y) == pytest.approx(t, rel=1e-8)
        assert cs.height_at(HG_BALL, t) == pytest.approx(y, rel=1e-8)


def test_the_reading_is_newton_s_second_law_for_the_whole_chain():
    # The scale's push less the chain's weight is the rate of its momentum, μ·d(y·ẏ)/dt.
    mu, weight = cs.mu(HG_BALL), cs.weight_n(HG_BALL)
    for t in (0.2, 0.4, 0.55):
        h = 1e-6
        heights = [cs.height_at(HG_BALL, s) for s in (t - h, t + h)]
        p = [-mu * y * math.sqrt(cs.speed_sq(HG_BALL, y)) for y in heights]
        rate = (p[1] - p[0]) / (2 * h)
        assert cs.moment(HG_BALL, t).reading_n == pytest.approx(weight + rate, rel=1e-5)
    # The pan's push and the curl's pull add up to μ·ẏ² (their eq. 12).
    y = 0.5
    assert cs.push_n(HG_BALL, y) + cs.tension_n(HG_BALL, y) == pytest.approx(mu * cs.speed_sq(HG_BALL, y), rel=1e-12)


def test_the_samples_run_from_the_release_to_the_last_link():
    s = cs.samples(HG_BALL)
    n = cs.SAMPLES + cs.TAIL
    assert len(s.t_s) == len(s.reading) == len(s.pile) == len(s.push) == n
    assert s.t_s[0] == 0.0 and s.t_s[-1] == pytest.approx(cs.fall_s(HG_BALL), rel=1e-12)
    assert all(b > a for a, b in zip(s.t_s, s.t_s[1:], strict=False))
    assert s.pile[0] == 0.0 and s.pile[-1] == pytest.approx(1.0) and s.reading[0] == 0.0
    assert s.reading[-1] == pytest.approx(scale_figures(HG_BALL).end_weights, rel=1e-12)
    ideal = cs.samples(PAGE)
    assert all(r == pytest.approx(3 * p, rel=1e-9, abs=1e-15) for r, p in zip(ideal.reading, ideal.pile, strict=True))


@pytest.mark.parametrize(
    ("changes", "words"),
    [
        ({"length_m": 0.05}, "0.1 to 5 m long"),
        ({"length_m": math.nan}, "0.1 to 5 m long"),
        ({"mass_kg": 0.0}, "1 g to 10 kg"),
        ({"gamma": 0.4}, "between ½"),
        ({"gamma": 1.01}, "between ½"),
        ({"link_m": -1e-3}, "naught to 5 cm"),
        ({"gamma": 0.9}, "needs links"),
    ],
)
def test_the_engine_refuses_what_lies_outside_its_bounds(changes: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        cs.Chain(**changes)


def test_the_engine_refuses_odd_heights_moments_and_chains():
    with pytest.raises(ValueError, match="naught to the whole chain"):
        cs.speed_sq(PAGE, 1.1)
    with pytest.raises(ValueError, match="naught to the whole chain"):
        cs.time_at(HG_BALL, -0.1)
    with pytest.raises(ValueError, match="finite time"):
        cs.height_at(HG_BALL, math.inf)
    with pytest.raises(ValueError, match="ideal or ball"):
        cs.chain_of("bound")


def test_the_five_checks_hold():
    found = results("scale")
    assert [r.key for r in found] == ["three_times", "last_link", "ball_time", "measured_early", "momentum"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("scale")}
    assert (
        f"{found['three_times'].expected:.4f}" == "0.7355" and f"{found['three_times'].setting['t_s']:.4f}" == "0.2258"
    )
    assert (
        f"{found['last_link'].expected:.4f}" == "0.8708" and f"{found['last_link'].expected / G * 1000:.1f}" == "88.8"
    )
    assert f"{found['ball_time'].expected:.5f}" == "0.93973" and f"{found['ball_time'].measured:.5f}" == "0.94042"
    assert f"{100 * found['ball_time'].deviation:.2f}" == "0.07"
    assert f"{1000 * found['measured_early'].measured:.1f}" == "37.1"
    assert f"{100 * found['measured_early'].deviation:.1f}" == "2.4"
    assert f"{100 * found['measured_early'].tolerance:.1f}" == "5.3"
    m = cs.moment(HG_BALL, 0.5)
    assert f"{m.hanging_m:.3f}" == "0.601" and f"{m.speed_m_s:.2f}" == "5.68"
    assert f"{found['momentum'].expected:.4f}" == "0.6160"
    assert f"{found['momentum'].expected / cs.weight_n(HG_BALL):.2f}" == "2.12"
