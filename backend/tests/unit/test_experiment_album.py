"""The sticker album: the engine's chain against the closed forms and the
alternating sum of the sources, the filling against the binomial chance, the
friends' product against its own sum and against seeded collections, the
tail against inclusion and exclusion, the generator against galton's, and
every figure its page states.

The second computations are written here: ``n·H_n`` and ``n²·H_n^(2) − n·H_n``
in fractions; Sardy & Velenik's alternating sum in fractions; the chain's
first-step equations solved in fractions for a small album; the binomial
chances by ``math.comb``; the chance an album is short by inclusion and
exclusion over the stickers missing, in fractions.
"""

from __future__ import annotations

import itertools
import math
import statistics
from fractions import Fraction

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import album_collect, album_contents, album_each, galton
from staunlabor.domain.experiments import sticker_album as album

pytestmark = pytest.mark.unit

N, K = album.EXHIBIT_STICKERS, album.EXHIBIT_PACKET


def _harmonic(n: int, power: int = 1) -> Fraction:
    return sum((Fraction(1, i**power) for i in range(1, n + 1)), Fraction(0))


def _alternating(n: int, k: int) -> Fraction:
    whole = math.comb(n, k)
    return whole * sum(
        (Fraction((-1) ** (j + 1) * math.comb(n, j), whole - math.comb(n - j, k)) for j in range(1, n + 1)),
        Fraction(0),
    )


def _first_step(n: int, k: int) -> tuple[Fraction, Fraction]:
    """The packets' mean and variance from the chain's first-step equations,
    the self-loop solved by hand, in fractions: ``E_c = 1 + Σ_j p_j E_(c+j)``
    and ``S_c = E[T_c²] = 1 + 2·Σ_j p_j E_(c+j) + Σ_j p_j S_(c+j)``."""
    whole = math.comb(n, k)
    mean = [Fraction(0)] * (n + 1)
    square = [Fraction(0)] * (n + 1)
    for c in range(n - 1, -1, -1):
        p = [Fraction(math.comb(n - c, j) * math.comb(c, k - j), whole) for j in range(min(k, n - c) + 1)]
        on = sum((p[j] * mean[c + j] for j in range(1, len(p))), Fraction(0))
        on_sq = sum((p[j] * square[c + j] for j in range(1, len(p))), Fraction(0))
        mean[c] = (1 + on) / (1 - p[0])
        square[c] = (1 + 2 * (p[0] * mean[c] + on) + on_sq) / (1 - p[0])
    return mean[0], square[0] - mean[0] ** 2


def _short_exact(n: int, k: int, packets: int) -> Fraction:
    """Inclusion and exclusion: the album short after ``packets`` packets,
    ``Σ_j (−1)^(j+1)·C(n, j)·(C(n − j, k)/C(n, k))^p``."""
    whole = math.comb(n, k)
    return sum(
        (
            (-1) ** (j + 1) * math.comb(n, j) * Fraction(math.comb(n - j, k), whole) ** packets
            for j in range(1, n - k + 1)
        ),
        Fraction(0),
    )


def _product(n: int, k: int, m: int) -> float:
    """The friends' rounds by the product, its binomial chances by
    ``math.comb``: ``Σ_r (1 − (1 − P(B(m·r, k/n) < m))^n)``."""
    q = k / n
    total = 0.0
    r = 0
    while True:
        t = m * r
        below = sum(math.comb(t, i) * q**i * (1 - q) ** (t - i) for i in range(min(m, t + 1)))
        term = 1 - (1 - below) ** n
        total += term
        if r > 0 and term < 1e-15:
            return total
        r += 1


# ── the exhibit ──────────────────────────────────────────────────────────────


def test_the_exhibit_is_680_stickers_in_packets_of_five_alone_at_a_franc_from_the_seed_2010():
    assert (album.EXHIBIT_STICKERS, album.EXHIBIT_PACKET, album.EXHIBIT_COLLECTORS) == (680, 5, 1)
    assert (album.EXHIBIT_PRICE_CHF, album.EXHIBIT_SEED) == (1.0, 2010)
    assert (album.FEWEST_STICKERS, album.MOST_STICKERS, album.MOST_PACKET, album.MOST_COLLECTORS) == (50, 1000, 10, 20)


# ── alone ────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("n", [50, 51, 100, 660, 680, 1000])
def test_single_stickers_take_n_h_n_with_wikipedia_s_variance(n):
    s = album.spread(n, 1)
    assert s.mean == pytest.approx(float(n * _harmonic(n)), rel=1e-13)
    var = n * n * _harmonic(n, 2) - n * _harmonic(n)
    assert s.sd == pytest.approx(math.sqrt(var), rel=1e-11)
    assert s.sd**2 < math.pi**2 / 6 * n * n


@pytest.mark.parametrize(("n", "k"), [(50, 2), (50, 10), (100, 3), (660, 5), (680, 5), (1000, 10)])
def test_packets_take_the_alternating_sum_of_sardy_and_velenik(n, k):
    assert album.spread(n, k).mean == pytest.approx(float(_alternating(n, k)), rel=1e-12)


@pytest.mark.parametrize(("n", "k"), [(50, 1), (50, 5), (60, 10), (73, 4)])
def test_the_chain_s_mean_and_spread_are_its_first_step_equations_solved_in_fractions(n, k):
    mean, var = _first_step(n, k)
    s = album.spread(n, k)
    assert s.mean == pytest.approx(float(mean), rel=1e-13)
    assert s.sd == pytest.approx(math.sqrt(var), rel=1e-11)


def test_seeded_collections_scatter_about_the_chain_s_mean_and_spread():
    fills = [album_collect(100, 5, 1, seed, album.MOST_ROUNDS).full for seed in range(1500)]
    s = album.spread(100, 5)
    assert all(f is not None for f in fills)
    full = [f for f in fills if f is not None]
    assert abs(statistics.fmean(full) - s.mean) < 3 * s.sd / math.sqrt(len(full))
    # The sample's spread scatters by some 2.7 % over 1500 (a skewed
    # distribution's): three times that.
    assert statistics.stdev(full) == pytest.approx(s.sd, rel=0.08)


def test_a_target_and_a_start_cut_the_chain_where_asked():
    whole = album.spread(N, K)
    assert album.spread(N, K, target=N).mean == whole.mean
    # The last sticker alone: a packet brings it with k/n, a geometric wait.
    last = album.spread(N, K, start=N - 1)
    assert last.mean == pytest.approx(N / K, rel=1e-13)
    assert last.sd == pytest.approx(math.sqrt((1 - K / N) / (K / N) ** 2), rel=1e-12)
    assert album.spread(50, 1, target=1).mean == 1.0
    assert album.spread(N, K, target=N // 2).mean < album.spread(N, K, target=N // 2 + 1).mean < whole.mean


# ── the filling ──────────────────────────────────────────────────────────────


def test_alone_the_share_filled_is_one_minus_the_chance_a_sticker_is_still_missing():
    shares = album.share(660, 5, 1, 932)
    assert shares[0] == 0.0
    for p in (1, 233, 466, 699, 932):
        assert shares[p] == pytest.approx(float(1 - Fraction(655, 660) ** p), rel=1e-12)


@pytest.mark.parametrize(("n", "k", "m"), [(50, 10, 20), (100, 3, 4), (680, 5, 10)])
def test_with_friends_the_share_filled_is_the_mean_of_min_b_m_over_m(n, k, m):
    shares = album.share(n, k, m, 120)
    q = Fraction(k, n)
    for r in (0, 1, 7, 40, 120):
        t = m * r
        pmf = [math.comb(t, i) * q**i * (1 - q) ** (t - i) for i in range(t + 1)]
        exact = sum((min(i, m) * p for i, p in enumerate(pmf)), Fraction(0)) / m
        assert shares[r] == pytest.approx(float(exact), rel=1e-11, abs=1e-15)
    assert list(shares) == sorted(shares) and shares[-1] <= 1.0


def test_a_seeded_collection_fills_as_the_share_says_on_average():
    m, rounds = 3, 30
    # A collection full before stops there, at every place filled: as it
    # would stand after the thirtieth round.
    places = [album_collect(80, 4, m, seed, rounds).filled[-1] for seed in range(400)]
    expected = album.share(80, 4, m, rounds)[-1] * 80 * m
    assert abs(statistics.fmean(places) - expected) < 3 * statistics.stdev(places) / math.sqrt(len(places))


# ── friends ──────────────────────────────────────────────────────────────────


def test_alone_each_is_the_chain_and_with_friends_the_product():
    rounds = album_each(100, 5, 6)
    assert rounds[0] == album.spread(100, 5).mean
    for m in (2, 3, 6):
        assert rounds[m - 1] == pytest.approx(_product(100, 5, m), rel=1e-10)
    assert list(rounds) == sorted(rounds, reverse=True)


@pytest.mark.parametrize(("n", "k"), [(50, 1), (50, 10), (680, 5), (1000, 1)])
def test_more_friends_need_fewer_packets_each_and_never_fewer_than_n_over_k(n, k):
    rounds = album_each(n, k)
    assert len(rounds) == album.MOST_COLLECTORS
    assert all(a > b for a, b in itertools.pairwise(rounds))
    assert rounds[-1] > n / k


def test_the_product_alone_is_0_06_percent_below_the_chain_for_680_and_under_0_9_percent_for_every_album():
    assert round(100 * (1 - _product(N, K, 1) / album.spread(N, K).mean), 2) == 0.06
    for n, k in [(50, 1), (50, 5), (50, 10), (100, 10), (1000, 1), (1000, 10)]:
        off = 1 - _product(n, k, 1) / album.spread(n, k).mean
        assert 0 < off < 0.009, (n, k)


def test_seeded_groups_of_ten_need_the_rounds_the_product_gives():
    fills = [album_collect(100, 5, 10, seed, album.MOST_ROUNDS).full for seed in range(400)]
    full = [f for f in fills if f is not None]
    assert len(full) == 400
    expected = album_each(100, 5, 10)[9]
    assert abs(statistics.fmean(full) - expected) < 3 * statistics.stdev(full) / math.sqrt(len(full))


# ── the tail ─────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(("n", "k", "p"), [(50, 1, 150), (50, 5, 60), (80, 3, 200), (660, 5, 1000)])
def test_the_chance_to_be_short_is_inclusion_and_exclusion_over_the_missing(n, k, p):
    assert album.beyond(n, k, p) == pytest.approx(float(_short_exact(n, k, p)), rel=1e-10)


def test_before_any_packet_the_album_is_short_and_the_chance_falls_packet_by_packet():
    assert album.beyond(50, 5, 0) == 1.0
    assert album.beyond(50, 5, 9) == pytest.approx(1.0, abs=1e-15), "nine packets of five hold 45 stickers"
    tail = [album.beyond(50, 5, p) for p in (20, 40, 80, 160)]
    assert tail == sorted(tail, reverse=True) and tail[0] < 1.0


def test_the_sum_of_the_tail_is_the_chain_s_mean():
    # Past 120 packets of ten the album is short with some 50·0.8^120 = 1e-10.
    total = sum(album.beyond(50, 10, p) for p in range(120))
    assert total == pytest.approx(album.spread(50, 10).mean, rel=1e-9)


# ── one collection ───────────────────────────────────────────────────────────


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it_any_draw_at_once():
    assert [album._draw(album.EXHIBIT_SEED, i) for i in range(60)] == list(galton.uniforms(album.EXHIBIT_SEED, 60))
    assert [album._draw(2**32 - 1, i) for i in range(8)] == list(galton.uniforms(2**32 - 1, 8))
    assert album._draw(7, 9999) == galton.uniforms(7, 10_000)[-1]


def test_packet_i_takes_k_draws_from_k_times_i_each_a_place_among_the_stickers_not_yet_in_it():
    u = galton.uniforms(album.EXHIBIT_SEED, 5 * 40)
    for i in range(40):
        left = list(range(N))
        by_hand = tuple(left.pop(int(u[5 * i + j] * (N - j))) for j in range(5))
        assert album_contents(N, 5, album.EXHIBIT_SEED, i) == by_hand


def test_a_packet_holds_k_different_stickers_of_the_album():
    for n, k, seed in [(50, 10, 0), (N, K, 2010), (1000, 1, 2**32 - 1)]:
        for i in (0, 1, 999):
            stickers = album_contents(n, k, seed, i)
            assert len(set(stickers)) == k and all(0 <= s < n for s in stickers)


def test_a_collection_is_its_packets_opened_round_by_round():
    m, rounds = 3, 12
    c = album_collect(50, 4, m, 9, rounds)
    copies = [0] * 50
    for r in range(rounds):
        for who in range(m):
            for s in album_contents(50, 4, 9, m * r + who):
                copies[s] += 1
        assert c.filled[r] == sum(min(x, m) for x in copies)
    assert c.copies == tuple(copies) and c.full is None
    assert sum(c.copies) == 4 * m * rounds


def test_a_collection_stops_in_the_round_that_fills_every_album():
    c = album_collect(N, K, 1, album.EXHIBIT_SEED, album.MOST_ROUNDS)
    assert c.full == len(c.filled) == 1104
    assert c.filled[-1] == N and c.filled[-2] < N
    assert min(c.copies) == 1
    ten = album_collect(N, K, 10, album.EXHIBIT_SEED, album.MOST_ROUNDS)
    assert ten.full == 311 and min(ten.copies) >= 10
    assert album_collect(50, 1, 3, 7, 0) == album.Collection(filled=(), copies=(0,) * 50, full=None)


# ── what the page states ─────────────────────────────────────────────────────


def test_the_exhibit_s_album_takes_963_packets_alone_give_or_take_173():
    s = album.spread(N, K)
    assert round(s.mean, 2) == 963.16 and round(s.mean) == 963
    assert round(s.sd) == 173
    # Bought as single stickers: 4828, give or take 869.
    singles = album.spread(N, 1)
    assert round(singles.mean) == 4828 and round(singles.sd) == 869
    assert 7 < singles.mean / N < 7.2, "more than seven times the album"
    # The doubles at the end: five stickers a packet, 680 of them glued in.
    assert round(K * s.mean - N) == 4136
    assert album.EXHIBIT_PRICE_CHF * s.mean == pytest.approx(963.16, abs=0.005)


def test_the_last_sticker_takes_136_packets_more_than_the_first_half_s_94():
    assert N / K == 136
    assert round(album.spread(N, K, start=N - 1).mean) == 136
    assert round(album.spread(N, K, target=N // 2).mean) == 94


def test_ten_collectors_need_311_packets_each_two_640_and_twenty_252():
    rounds = album_each(N, K)
    assert round(rounds[1]) == 640 and round(rounds[9]) == 311 and round(rounds[19]) == 252
    assert round(100 * (1 - rounds[9] / rounds[0])) == 68


def test_more_than_twice_the_mean_befalls_about_one_collector_in_2200():
    past = math.floor(2 * album.spread(N, K).mean)
    assert past == 1926
    chance = album.beyond(N, K, past)
    assert round(1 / chance, -2) == 2200
    assert chance == pytest.approx(N * (1 - K / N) ** past, rel=3e-4)


def test_ten_friends_with_a_hundred_packets_each_miss_a_sticker_28_percent_of_the_time():
    # Sardy & Velenik: "slightly more than 25% of the time", 660 stickers.
    chance = album.beyond(660, 5, 1000)
    assert round(100 * chance) == 28 and chance > 0.25


def test_sardy_and_velenik_s_table_is_547_8_640_9_656_8_and_659_4_stickers():
    shares = album.share(660, 5, 1, 932)
    assert [round(660 * shares[p], 1) for p in (233, 466, 699, 932)] == [547.8, 640.9, 656.8, 659.4]
    assert round(album.spread(660, 1).mean, 1) == 4666.3
    assert round(album.spread(660, 1).mean / 5, 2) == 933.27
    assert round(album.spread(660, 5).mean, 2) == 930.84
    # A packet never holds the same sticker twice: 2.4 packets saved.
    assert round(album.spread(660, 1).mean / 5 - album.spread(660, 5).mean, 1) == 2.4


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_album_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("album")}
    assert set(results) == {"fifty", "fifty_spread", "packets", "table", "exhibit", "twice"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(results["fifty"].expected, 4) == 224.9603
    assert round(results["fifty_spread"].expected, 2) == 61.95
    assert round(results["packets"].expected, 2) == 930.84
    assert round(results["table"].measured, 2) == 656.76
    assert round(results["table"].deviation * 100, 3) == 0.037
    assert round(results["table"].tolerance * 100, 3) == 0.076
    assert round(results["exhibit"].expected, 2) == 963.16
    assert round(results["twice"].expected * 1e4, 2) == 4.56
    assert round(results["twice"].deviation * 1e4, 1) == 2.2
    assert round(100 * results["twice"].expected, 4) == round(100 * results["twice"].measured, 4) == 0.0456
    assert results["twice"].tolerance == 1e-3
    assert results["twice"].derived and results["exhibit"].derived


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: album.spread(49, 1),
        lambda: album.spread(1001, 1),
        lambda: album.spread(50, 0),
        lambda: album.spread(50, 11),
        lambda: album.spread(50, 1, target=0),
        lambda: album.spread(50, 1, target=51),
        lambda: album.spread(50, 1, target=10, start=10),
        lambda: album.beyond(50, 1, -1),
        lambda: album.beyond(50, 1, album.MOST_ROUNDS + 1),
        lambda: album_each(50, 1, 0),
        lambda: album_each(50, 1, 21),
        lambda: album.share(50, 1, 1, -1),
        lambda: album.share(50, 1, 21, 1),
        lambda: album_contents(50, 1, -1, 0),
        lambda: album_contents(50, 1, 2**32, 0),
        lambda: album_contents(50, 1, 1, -1),
        lambda: album_collect(50, 1, 1, 1, album.MOST_ROUNDS + 1),
        lambda: album_collect(50, 1, 0, 1, 1),
    ],
)
def test_the_album_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
