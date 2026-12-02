"""Buffon's needle's engine against Buffon's and Barbier's results, and every
figure its page states.

The second computation is written here: the long needle's chance by the
source's other form, the variance of a needle's crossings by a sum over
angles and from a hundred thousand needles, the estimate's true spread by the
binomial distribution summed term by term, the generator against Mulberry32's
published first draw.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import needle

pytestmark = pytest.mark.unit

#: The angles the long needle's variance is summed over, as the page says.
ANGLES = 200_000


def _variance_by_angles(ratio: float, steps: int = ANGLES) -> float:
    """The variance of one needle's crossings, by the midpoint rule over the
    angle: at θ the needle spans x = λ·sin θ across the lines and crosses ⌊x⌋
    of them, or one more with the chance x − ⌊x⌋."""
    mean = square = 0.0
    for i in range(steps):
        x = ratio * math.sin((i + 0.5) / steps * math.pi / 2)
        m = math.floor(x)
        mean += x
        square += (2 * m + 1) * x - m * (m + 1)
    return square / steps - (mean / steps) ** 2


def _estimate_moments(ratio: float, count: int) -> tuple[float, float]:
    """The estimate 2λN/C's mean and standard deviation over the binomial
    distribution of C, summed term by term (a short needle; C = 0, which has
    no estimate, left out)."""
    p = 2 * ratio / math.pi
    log_p, log_q = math.log(p), math.log1p(-p)
    weights, values = [], []
    for c in range(1, count + 1):
        log_w = math.lgamma(count + 1) - math.lgamma(c + 1) - math.lgamma(count - c + 1) + c * log_p
        weights.append(math.exp(log_w + (count - c) * log_q))
        values.append(2 * ratio * count / c)
    total = sum(weights)
    mean = sum(w * v for w, v in zip(weights, values, strict=True)) / total
    var = sum(w * (v - mean) ** 2 for w, v in zip(weights, values, strict=True)) / total
    return mean, math.sqrt(var)


@pytest.fixture(scope="module")
def laid() -> tuple[needle.Needle, ...]:
    """The exhibit's hundred thousand needles."""
    return needle.needles(needle.MOST_NEEDLES, needle.EXHIBIT_SEED)


# ── the generator and the needles ────────────────────────────────────────────


def test_the_generator_is_mulberry32():
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert needle.uniforms(1, 1)[0] == 0.6270739405881613
    draws = needle.uniforms(needle.EXHIBIT_SEED, 10_000)
    assert all(0 <= u < 1 for u in draws)
    assert sum(draws) / len(draws) == pytest.approx(0.5, abs=0.01)
    assert needle.uniforms(needle.EXHIBIT_SEED, 10) == draws[:10], "the same seed, the same draws"


def test_a_needle_takes_its_centre_then_the_first_point_inside_the_circle():
    u = needle.uniforms(7, 40)
    first = needle.needles(1, 7)[0]
    assert (first.x, first.y) == (u[0] * needle.FLOOR_WIDTH, u[1] * needle.FLOOR_STRIPS)
    k = 2
    while not 0 < (2 * u[k] - 1) ** 2 + (2 * u[k + 1] - 1) ** 2 < 1:
        k += 2
    a, b = 2 * u[k] - 1, 2 * u[k + 1] - 1
    r = math.sqrt(a * a + b * b)
    assert (first.dx, first.dy) == (a / r, b / r)


def test_the_needles_lie_evenly_on_the_floor_and_point_every_way(laid):
    n = len(laid)
    assert all(0 <= x.x < needle.FLOOR_WIDTH and 0 <= x.y < needle.FLOOR_STRIPS for x in laid)
    assert all(abs(math.hypot(x.dx, x.dy) - 1) < 1e-15 for x in laid)
    # Uniform centres: the mean height in the middle of the floor, within four standard errors.
    mean_y = sum(x.y for x in laid) / n
    assert abs(mean_y - needle.FLOOR_STRIPS / 2) < 4 * needle.FLOOR_STRIPS / math.sqrt(12 * n)
    # Uniform directions: a third of them within 30° of the lines, |sin θ| < 1/2.
    flat = sum(1 for x in laid if abs(x.dy) < 0.5) / n
    assert abs(flat - 1 / 3) < 4 * math.sqrt(2 / 9 / n)


def test_the_same_needles_lie_there_whatever_their_length():
    assert needle.drop(0.5, 50, 3).needles == needle.drop(2.5, 50, 3).needles == needle.needles(50, 3)


def test_a_needle_crosses_the_whole_numbers_between_its_ends():
    upright = needle.Needle(x=0.0, y=0.3, dx=0.0, dy=1.0)
    assert needle.crossings(upright, 0.5) == 0  # 0.05 to 0.55
    assert needle.crossings(upright, 1.0) == 1  # −0.2 to 0.8
    assert needle.crossings(upright, 3.0) == 3  # −1.2 to 1.8
    flat = needle.Needle(x=0.0, y=0.3, dx=1.0, dy=0.0)
    assert needle.crossings(flat, 3.0) == 0
    on_a_line = needle.Needle(x=0.0, y=2.0, dx=1.0, dy=0.0)
    assert needle.crossings(on_a_line, 1.0) == 1


def test_a_drop_counts_its_needles_crossings():
    d = needle.drop(2.0, 1000, 7)
    assert d.crossings == tuple(needle.crossings(x, 2.0) for x in d.needles)
    assert d.hits == sum(1 for c in d.crossings if c) and d.total == sum(d.crossings)
    assert d.total > d.hits, "long needles cross two lines"
    short = needle.drop(1.0, 1000, 7)
    assert short.total == short.hits, "short needles cross one line at most"
    assert needle.drop(1.0, 1000, 7) == short, "the same throw every time"


# ── the chance, the crossings, the spread ────────────────────────────────────


def test_a_short_needle_crosses_with_buffons_chance_and_a_long_one_with_his_long_formula():
    for ratio in (needle.SHORTEST, 0.5, 5 / 6, 1.0):
        assert needle.share(ratio) == pytest.approx(2 * ratio / math.pi, rel=1e-15)
    for ratio in (1.0 + 1e-9, 1.5, 2.0, 2.5, needle.LONGEST):
        # The source's second form, with the arccos.
        t = 1 / ratio
        second = 2 / math.pi * math.acos(t) + 2 / math.pi * ratio * (1 - math.sqrt(1 - t * t))
        assert needle.share(ratio) == pytest.approx(second, rel=1e-12)
    shares = [needle.share(0.2 + 0.01 * k) for k in range(280)] + [needle.share(needle.LONGEST)]
    assert all(a < b for a, b in itertools.pairwise(shares)), "longer needles cross more often"
    assert needle.share(needle.LONGEST) < 1


def test_the_crossings_average_two_l_over_pi_d_for_every_length(laid):
    n = len(laid)
    for ratio in (0.3, 1.0, 1.5, 2.0, 3.0):
        counts = [needle.crossings(x, ratio) for x in laid]
        mean = sum(counts) / n
        assert needle.mean(ratio) == 2 * ratio / math.pi
        assert abs(mean - needle.mean(ratio)) < 4 * math.sqrt(needle.variance(ratio) / n)


def test_the_variance_of_a_needles_crossings_is_the_sum_over_angles_and_the_needles(laid):
    n = len(laid)
    for ratio in (0.3, 1.0):
        p = needle.share(ratio)
        assert needle.variance(ratio) == pytest.approx(p * (1 - p), rel=1e-12)
    for ratio in (1.5, 2.0, 2.5, 3.0):
        assert needle.variance(ratio) == pytest.approx(_variance_by_angles(ratio), rel=1e-9)
        counts = [needle.crossings(x, ratio) for x in laid]
        mean = sum(counts) / n
        sample = sum((c - mean) ** 2 for c in counts) / (n - 1)
        # A sample variance from 100 000 needles: within 2 %.
        assert sample == pytest.approx(needle.variance(ratio), rel=0.02)


def test_the_band_is_siegrists_spread_turned_into_pis_and_shrinks_as_one_over_root_n():
    for ratio in (0.2, 0.5, 5 / 6, 1.0):
        for count in (1, 100, 3408):
            siegrist = math.pi**2 * math.sqrt((math.pi - 2 * ratio) / (2 * ratio * count * math.pi**2))
            assert needle.spread(ratio, count) == pytest.approx(siegrist, rel=1e-12)
    assert needle.spread(1.0, 100) / needle.spread(1.0, 10_000) == pytest.approx(10, rel=1e-15)


def test_the_first_order_band_is_narrower_than_the_true_spread_and_the_estimate_lies_high():
    for count in (10, 100, 1000):
        mean, sd = _estimate_moments(1.0, count)
        assert sd > needle.spread(1.0, count)
        assert mean > math.pi, "the estimate of π is biased upwards"
    # At a hundred needles the true spread is 3 % wider, at a thousand 0.3 %.
    assert round((_estimate_moments(1.0, 100)[1] / needle.spread(1.0, 100) - 1) * 100) == 3
    assert round((_estimate_moments(1.0, 1000)[1] / needle.spread(1.0, 1000) - 1) * 100, 1) == 0.3


def test_the_estimate_is_two_lambda_n_over_c():
    assert needle.estimate(1.0, 1000, 627) == 2000 / 627
    assert needle.estimate(5 / 6, 3408, 1808) == pytest.approx(355 / 113, rel=1e-15)


# ── the page's figures ───────────────────────────────────────────────────────


def test_the_exhibit_is_needles_as_long_as_the_spacing_from_the_seed_1777():
    assert (needle.EXHIBIT_RATIO, needle.EXHIBIT_SEED) == (1.0, 1777)
    assert (needle.SHORTEST, needle.LONGEST, needle.MOST_NEEDLES) == (0.2, 3.0, 100_000)


def test_a_needle_as_long_as_the_spacing_crosses_two_in_pi_nearly_two_in_three():
    p = needle.share(1.0)
    assert round(p * 100, 1) == 63.7
    assert 0.6 < p < 2 / 3
    assert needle.estimate(1.0, 1000, 627) == 2 * 1000 / 627, "twice the needles over the crossings"


def test_twice_the_spacing_crosses_83_7_percent_and_1_27_lines_on_average():
    assert round(needle.share(2.0) * 100, 1) == 83.7
    assert round(needle.mean(2.0), 2) == 1.27


def test_the_spread_is_2_37_over_root_n_0_24_after_100_0_075_after_1000_0_024_after_10000():
    assert round(needle.figures(1.0).spread_one, 2) == 2.37
    assert round(needle.spread(1.0, 100), 2) == 0.24
    assert round(needle.spread(1.0, 1000), 3) == 0.075
    assert round(needle.spread(1.0, 10_000), 3) == 0.024


def test_lazzarinis_3408_needles_scatter_by_0_051_and_his_355_113_lies_190000_times_closer():
    assert 3408 == 213 * 16 and 1808 == 113 * 16 == 113 * 3408 // 213
    reported = needle.estimate(5 / 6, 3408, 1808)
    assert round(reported, 7) == 3.1415929
    assert f"{reported:.6f}" == f"{math.pi:.6f}" and f"{reported:.7f}" != f"{math.pi:.7f}", "wrong in the 7th"
    spread = needle.spread(5 / 6, 3408)
    assert round(spread, 3) == 0.051 and round(spread, 4) == 0.0506
    miss = abs(reported - math.pi)
    assert round(miss * 1e7, 1) == 2.7
    assert round(spread / miss, -4) == 190_000
    # The needles an honest throw would need to come that close: some 120 trillion.
    honest = (needle.figures(5 / 6).spread_one / miss) ** 2
    assert round(honest, -13) == 1.2e14


def test_the_drawing_is_nine_spacings_wide_and_six_strips_tall():
    assert (needle.FLOOR_WIDTH, needle.FLOOR_STRIPS) == (9, 6)


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_needle_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("needle")}
    assert set(results) == {"buffon", "long", "noodle", "lazzarini", "spread", "scatter"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    buffon = results["buffon"]
    assert round(buffon.expected, 5) == 0.63662 and buffon.measured == 0.63691
    assert round(buffon.deviation * 100, 2) == 0.05 and round(buffon.tolerance * 100, 2) == 0.72
    assert round(math.sqrt(buffon.expected * (1 - buffon.expected) / needle.MOST_NEEDLES), 4) == 0.0015
    long = results["long"]
    assert round(long.expected, 5) == 0.83725 and long.measured == 0.8373
    assert round(long.deviation * 100, 3) == 0.006 and round(long.tolerance * 100, 2) == 0.42
    noodle = results["noodle"]
    assert round(noodle.expected, 5) == 1.27324 and noodle.measured == 1.2735
    assert round(noodle.deviation * 100, 2) == 0.02 and round(noodle.tolerance * 100, 2) == 0.72
    mu = 4 / math.pi
    assert round(2 * mu - mu * mu, 3) == 0.925
    assert results["lazzarini"].measured == pytest.approx(355 / 113, rel=1e-15)
    assert round(355 / 113, 7) == 3.1415929
    assert round(results["spread"].expected, 4) == 0.0506
    scatter = results["scatter"]
    assert round(scatter.expected, 4) == 2.3134 and round(scatter.measured, 4) == 2.3541
    assert round(scatter.deviation * 100, 1) == 1.8 and round(scatter.tolerance * 100, 2) == 4.06
    p = 2 / math.pi
    assert round(3 + (1 - 6 * p * (1 - p)) / (10 * p * (1 - p)), 2) == 2.83


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: needle.share(0.0),
        lambda: needle.share(needle.LONGEST + 0.01),
        lambda: needle.mean(-1.0),
        lambda: needle.variance(4.0),
        lambda: needle.needles(0, 1),
        lambda: needle.needles(needle.MOST_NEEDLES + 1, 1),
        lambda: needle.needles(10, -1),
        lambda: needle.needles(10, 2**32),
        lambda: needle.uniforms(2**32, 1),
        lambda: needle.uniforms(0, -1),
        lambda: needle.drop(0.0, 10, 1),
        lambda: needle.estimate(1.0, 10, 0),
        lambda: needle.estimate(1.0, 0, 1),
        lambda: needle.spread(1.0, 0),
    ],
)
def test_the_needles_refuse_what_they_cannot_be(call):
    with pytest.raises(ValueError):
        call()
