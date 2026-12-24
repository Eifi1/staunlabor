"""The lynx and the hare's engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: Howard's fit
(0.5486, 0.0283, 0.8375, 0.0264) from 1900's 30.0 thousand hares and 4.0
thousand lynxes; the balance at 31.7 and 19.4 thousand; ``T₀`` 9.27 years
against the page's cycle of 10.30; the lynxes 1.49 years behind, 14 % of it,
a quarter only near the balance (0.249); the hares between 9.4 and 75.6
thousand, the lynxes between 4.0 and 54.8; their means the balance; the peaks
in 1902.7, 1904.2, 1913.0 and 1914.5 against the pelts' 1903, 1904, 1913 and
1915; the misses' 757.9 against Howard's 744.8; ``V`` −2.704, the same a
hundred years on; twice the hares' growth doubling the lynxes' balance to 38.9
and leaving the hares' at 31.7; food for 100 thousand hares, the lynxes at
13.24 thousand, halving every 7.97 years, swinging in 11.36; the lynxes dying
out where the food feeds 31.7 thousand or fewer; the lynx returns' 9.6 years;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import predator_figures, predator_prey

pytestmark = pytest.mark.unit

PAGE = predator_prey.Woods()
NEAR = predator_prey.Woods(hares=32.0, lynxes=19.4)
FED = predator_prey.Woods(limited=True, capacity=100.0)


def year(t_yr: float) -> str:
    return f"{predator_prey.START_YEAR + t_yr:.1f}"


def test_the_page_starts_from_howard_s_fit_and_1900_s_pelts():
    assert (PAGE.alpha, PAGE.beta, PAGE.gamma, PAGE.delta) == (0.5486, 0.0283, 0.8375, 0.0264)
    assert (PAGE.hares, PAGE.lynxes) == predator_prey.PELTS[0][1:] == (30.0, 4.0)
    assert not PAGE.limited and PAGE.capacity == 100.0
    assert len(predator_prey.PELTS) == 21 and predator_prey.PELTS[-1][0] == 1920
    # The pelts' peaks: the hares in 1903 and 1913, the lynxes in 1904 and 1915.
    hares = {y: h for y, h, _ in predator_prey.PELTS}
    lynxes = {y: n for y, _, n in predator_prey.PELTS}
    assert max(range(1900, 1910), key=hares.__getitem__) == 1903 and hares[1903] == 77.4
    assert max(range(1910, 1921), key=hares.__getitem__) == 1913 and hares[1913] == 76.6
    assert max(range(1900, 1910), key=lynxes.__getitem__) == 1904 and lynxes[1904] == 59.4
    assert max(range(1910, 1921), key=lynxes.__getitem__) == 1915 and lynxes[1915] == 51.1


def test_the_balance_and_the_small_cycle():
    f = predator_figures(PAGE)
    assert f"{f.hares_eq:.1f}" == "31.7" and f"{f.lynxes_eq:.1f}" == "19.4"
    assert f"{f.hares_eq:.2f}" == "31.72" and f"{f.lynxes_eq:.2f}" == "19.39"
    assert f"{f.small_period_yr:.2f}" == "9.27"
    # Neither number changes on the balance.
    assert predator_prey.rates(PAGE, f.hares_eq, f.lynxes_eq) == pytest.approx((0.0, 0.0), abs=1e-12)


def test_the_page_s_cycle_takes_10_30_years_the_lynxes_1_49_behind():
    c = predator_figures(PAGE).cycle
    assert c is not None
    assert f"{c.period_yr:.2f}" == "10.30" and f"{c.lag_yr:.2f}" == "1.49"
    assert f"{100 * c.lag_share:.0f}" == "14" and f"{c.lag_share:.3f}" == "0.144"
    assert f"{c.hares_min:.1f}" == "9.4" and f"{c.hares_max:.1f}" == "75.6"
    assert f"{c.lynxes_min:.1f}" == "4.0" and f"{c.lynxes_max:.1f}" == "54.8"
    # Longer than near the balance; the lynxes' peak where the hares fall through γ/δ.
    assert c.period_yr > predator_prey.small_period_yr(PAGE)
    r = predator_prey.run(PAGE)
    assert r.t_yr[-1] == 40.0 and predator_figures(PAGE).span_yr == 40
    peaks = [(e.kind, year(e.t_yr)) for e in r.events[:4]]
    assert peaks == [("hare_peak", "1902.7"), ("lynx_peak", "1904.2"), ("hare_peak", "1913.0"), ("lynx_peak", "1914.5")]
    lynx_peak = r.events[1]
    assert lynx_peak.hares == pytest.approx(PAGE.gamma / PAGE.delta, rel=1e-12)
    assert r.events[0].lynxes == pytest.approx(PAGE.alpha / PAGE.beta, rel=1e-12)


def test_the_means_over_a_cycle_are_the_balance():
    for w in (PAGE, NEAR, predator_prey.Woods(alpha=1.2, beta=0.05, gamma=0.3, delta=0.02, hares=80.0, lynxes=2.0)):
        c = predator_figures(w).cycle
        assert c is not None
        x_eq, y_eq = predator_prey.balance(w)
        assert c.hares_mean == pytest.approx(x_eq, rel=1e-9) and c.lynxes_mean == pytest.approx(y_eq, rel=1e-9)


def test_near_the_balance_a_quarter_and_t0():
    c = predator_figures(NEAR).cycle
    assert c is not None
    assert f"{c.period_yr:.2f}" == "9.27" and f"{c.lag_share:.3f}" == "0.249"
    assert c.period_yr == pytest.approx(predator_prey.small_period_yr(NEAR), rel=1e-5)
    # The further out, the further from a quarter.
    assert abs(c.lag_share - 0.25) < abs(predator_figures(PAGE).cycle.lag_share - 0.25)  # type: ignore[union-attr]


def test_v_stays_what_it_was_a_hundred_years_on():
    f = predator_figures(PAGE)
    assert f"{f.conserved:.3f}" == "-2.704"
    r = predator_prey.run(PAGE, 100.0)
    assert predator_prey.conserved(PAGE, r.hares[-1], r.lynxes[-1]) == pytest.approx(f.conserved, rel=1e-10)
    # It is least on the balance, where Wikipedia's K* = exp(−V) is greatest.
    x_eq, y_eq = predator_prey.balance(PAGE)
    k_star = (PAGE.alpha / (PAGE.beta * math.e)) ** PAGE.alpha * (PAGE.gamma / (PAGE.delta * math.e)) ** PAGE.gamma
    assert math.exp(-predator_prey.conserved(PAGE, x_eq, y_eq)) == pytest.approx(k_star, rel=1e-12)


def test_the_misses_against_the_pelts_are_757_9_against_howard_s_744_8():
    f = predator_figures(PAGE)
    assert f"{f.misfit:.1f}" == "757.9" and f"{100 * (f.misfit / 744.7935 - 1):.1f}" == "1.8"
    # Summed by hand from the page's run at each whole year.
    r = predator_prey.run(PAGE, 20.0)
    by_hand = sum(
        (r.hares[20 * j] - hares) ** 2 + (r.lynxes[20 * j] - lynxes) ** 2
        for j, (_, hares, lynxes) in enumerate(predator_prey.PELTS)
    )
    assert f.misfit == pytest.approx(by_hand, rel=1e-12)


def test_better_for_the_hares_is_better_for_the_lynxes():
    # Twice the page's 0.5486, as the slider sets it.
    richer = predator_prey.Woods(alpha=1.10)
    x_eq, y_eq = predator_prey.balance(richer)
    assert f"{richer.alpha / PAGE.alpha:.1f}" == "2.0" and f"{x_eq:.1f}" == "31.7" and f"{y_eq:.1f}" == "38.9"


def test_with_food_for_100_thousand_hares_it_spirals_in():
    f = predator_figures(FED)
    assert f.cycle is None and f.settle is not None and f.settle.kind == "spiral"
    assert f"{f.hares_eq:.1f}" == "31.7" and f"{f.lynxes_eq:.2f}" == "13.24"
    assert f"{f.settle.halving_yr:.2f}" == "7.97" and f"{f.settle.swing_yr:.2f}" == "11.36"
    r = predator_prey.run(FED, 200.0)
    assert r.lynxes[-1] == pytest.approx(f.lynxes_eq, rel=1e-7)

    # A swing later, at the same phase, the distance from the balance is 2^(−11.36/7.97) of what it was.
    def gap(t: float) -> float:
        m = predator_prey.moment(r, t)
        return math.hypot(m.hares / f.hares_eq - 1, m.lynxes / f.lynxes_eq - 1)

    shrink = 2 ** (-f.settle.swing_yr / f.settle.halving_yr)
    assert gap(80.0 + f.settle.swing_yr) / gap(80.0) == pytest.approx(shrink, rel=1e-3)


def test_too_little_food_and_the_lynxes_die_out():
    starved = predator_prey.Woods(limited=True, capacity=30.0)
    assert f"{PAGE.gamma / PAGE.delta:.1f}" == "31.7"
    f = predator_figures(starved)
    assert f.settle is not None and f.settle.kind == "starve" and (f.hares_eq, f.lynxes_eq) == (30.0, 0.0)
    r = predator_prey.run(starved, 300.0)
    assert r.lynxes[-1] < 1e-3 * PAGE.lynxes and r.hares[-1] == pytest.approx(30.0, rel=1e-3)
    # Food for little more than the balance's hares: no swing, a slide.
    slide = predator_figures(predator_prey.Woods(alpha=1.5, gamma=0.2, delta=0.01, limited=True, capacity=22.0))
    assert slide.settle is not None and slide.settle.kind == "node" and slide.settle.swing_yr == 0.0


def test_the_lynx_returns_cycle_is_9_6_years_the_page_s_7_longer():
    c = predator_figures(PAGE).cycle
    assert c is not None
    assert f"{100 * (c.period_yr / 9.6 - 1):.0f}" == "7"


def test_on_the_balance_nothing_moves():
    x_eq, y_eq = predator_prey.balance(PAGE)
    resting = predator_prey.Woods(alpha=0.5, beta=0.025, gamma=0.75, delta=0.025, hares=30.0, lynxes=20.0)
    assert predator_prey.still(resting)
    c = predator_figures(resting).cycle
    assert c is not None and c.lag_share == 0.25 and c.hares_max == c.hares_min == 30.0
    assert not predator_prey.still(PAGE) and (x_eq, y_eq) != (PAGE.hares, PAGE.lynxes)


def test_the_slowest_corner_closes_its_cycle_within_the_search():
    slow = predator_prey.Woods(alpha=0.2, beta=0.06, gamma=0.2, delta=0.06, hares=100.0, lynxes=100.0)
    c = predator_figures(slow).cycle
    assert c is not None and f"{c.period_yr:.0f}" == "307"
    assert c.first_peak_yr + c.period_yr < predator_prey.MOST_YEARS
    assert predator_figures(slow).span_yr == predator_prey.SPAN_YEARS[1]


def test_a_step_and_a_moment():
    x, y = predator_prey.step(PAGE, 30.0, 4.0, 0.005)
    dx, dy = predator_prey.rates(PAGE, 30.0, 4.0)
    assert x == pytest.approx(30.0 + 0.005 * dx, rel=1e-5) and y == pytest.approx(4.0 + 0.005 * dy, rel=1e-4)
    r = predator_prey.run(PAGE, 1.0)
    halfway = predator_prey.moment(r, 0.025)
    assert halfway.hares == pytest.approx((r.hares[0] + r.hares[1]) / 2, rel=1e-12)
    assert predator_prey.moment(r, 5.0) == predator_prey.Moment(r.hares[-1], r.lynxes[-1])


def test_the_refusals():
    with pytest.raises(ValueError, match=r"0\.2 to 1\.5 a year"):
        predator_prey.Woods(alpha=0.1)
    with pytest.raises(ValueError, match=r"0\.01 to 0\.06 of the hares"):
        predator_prey.Woods(beta=math.nan)
    with pytest.raises(ValueError, match=r"die at 0\.2 to 1\.5"):
        predator_prey.Woods(gamma=2.0)
    with pytest.raises(ValueError, match=r"0\.01 to 0\.06 a year per thousand hares"):
        predator_prey.Woods(delta=0.1)
    with pytest.raises(ValueError, match="hares start at 1 to 100"):
        predator_prey.Woods(hares=0.5)
    with pytest.raises(ValueError, match="lynxes start at 1 to 100"):
        predator_prey.Woods(lynxes=101.0)
    with pytest.raises(ValueError, match="limits the hares or not"):
        predator_prey.Woods(limited=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="20 to 500 thousand"):
        predator_prey.Woods(capacity=10.0)
    with pytest.raises(ValueError, match="at most a 200th"):
        predator_prey.step(PAGE, 30.0, 4.0, 0.01)
    with pytest.raises(ValueError, match="more than naught"):
        predator_prey.step(PAGE, 0.0, 4.0, 0.005)
    with pytest.raises(ValueError, match="more than naught"):
        predator_prey.conserved(PAGE, 30.0, -1.0)
    with pytest.raises(ValueError, match="at most 300 years"):
        predator_prey.run(PAGE, 301.0)
    with pytest.raises(ValueError, match="naught or more years"):
        predator_prey.moment(predator_prey.run(PAGE, 1.0), -1.0)


def test_the_six_checks_hold():
    found = results("predator")
    assert [r.key for r in found] == ["means", "small", "quarter", "conserved", "pelts", "food"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("predator")}
    assert f"{found['means'].expected:.2f}" == "31.72"
    assert f"{found['small'].expected:.2f}" == "9.27" and f"{found['small'].deviation:.0e}" == "8e-06"
    assert f"{found['quarter'].measured:.3f}" == "0.249" and f"{100 * found['quarter'].deviation:.1f}" == "0.4"
    assert f"{found['conserved'].expected:.3f}" == "-2.704" and f"{found['conserved'].deviation:.0e}" == "7e-12"
    assert f"{found['pelts'].measured:.1f}" == "757.9" and f"{100 * found['pelts'].deviation:.1f}" == "1.8"
    assert found["pelts"].expected == 744.7935 and found["pelts"].tolerance == 0.03
    assert f"{found['food'].expected:.2f}" == "13.24" and f"{found['food'].deviation:.1e}" == "2.6e-08"
    assert found["food"].setting["limited"] == "on" and found["small"].setting["hares"] == 32.0
    for r in found.values():
        assert r.setting["alpha"] == 0.5486 and r.setting["capacity"] == 100.0
