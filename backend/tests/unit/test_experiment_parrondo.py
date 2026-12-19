"""Two losing games that win: the engine against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: the coins'
0.495, 0.095 and 0.745 at the page's ε = 0.005; game A alone losing 0.01 a
round, one chip in 100; game B alone at the bad coin 5/13 of the time at ε = 0
and fair, 38.36 % and losing 0.0087 a round at 0.005, 1.39 in 100; Key's
products, 9/160 each, 0.0527 against 0.0588, 0.1134 against 0.1018 mixed; the
break-even share 37.69 %; two of A and two of B at 34.67 %, B's rounds gaining
0.0393, the pattern 0.0147 a round and 1.39 in 100; switched at random 245/709,
18/709, 0.0157 a round and 1.29 in 100; A B losing 0.0067 and the only mixed
pattern fair at ε = 0; A A A B B 2.05 in 100; A B B 2416/35601; A B A B B
3613392/47747645 and the best of every pattern up to eight games; the critical
0.0124 and 0.0121; the start forgotten by 0.661 and 0.872 a round, in 11 and 34
rounds; the trick's shares; the crowd against the exact mean; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import parrondo, parrondo_figures

pytestmark = pytest.mark.unit

G = parrondo.Games
PAGE = G()
ROUNDS = parrondo.START_ROUNDS


def shown(epsilon: float, pattern: str, rounds: int = ROUNDS) -> parrondo.ParrondoFigures:
    return parrondo_figures(G(epsilon=epsilon, pattern=pattern), rounds)


def test_the_page_starts_at_harmer_and_abbott_s_two_and_two_with_a_thousand_players():
    assert PAGE.epsilon == 0.005 and PAGE.pattern == "AABB" and ROUNDS == 100
    assert parrondo.START_PLAYERS == 1000 and parrondo.START_SEED == 1999 and parrondo.MODULUS == 3
    assert parrondo.coins(0.0) == (0.5, 0.1, 0.75)
    assert [f"{c:.3f}" for c in parrondo.coins(0.005)] == ["0.495", "0.095", "0.745"]


def test_game_a_alone_loses_twice_epsilon_a_round_one_chip_in_100():
    f = shown(0.005, "A")
    assert f.rate == pytest.approx(-0.01, abs=1e-15) and f.rate_a == f.rate
    assert f.mean == pytest.approx(-1.0, abs=1e-12)
    assert f.bad_share is None and f.critical is None and f.critical_rounds is None
    assert shown(0.0, "A").rate == 0.0


def test_game_b_alone_tosses_its_bad_coin_5_13_of_the_time_and_is_fair_at_naught():
    pi = parrondo.stationary(G(epsilon=0.0, pattern="B"))
    assert pi == pytest.approx((5 / 13, 2 / 13, 6 / 13), abs=1e-15)
    assert pi[0] > 1 / 3
    p1, p2 = 0.1, 0.75
    assert pi[0] * p1 + (pi[1] + pi[2]) * p2 == pytest.approx(0.5, abs=1e-15)
    assert abs(shown(0.0, "B").rate) < 1e-15


def test_at_0_005_game_b_tosses_the_bad_coin_38_36_percent_and_loses_0_0087():
    f = shown(0.005, "B")
    assert f"{100 * f.bad_share:.2f}" == "38.36" and f"{f.bad_share:.6f}" == "0.383612"
    assert f"{1 - f.bad_share:.4f}" == "0.6164"
    assert f"{-f.rate:.4f}" == "0.0087" and f.rate == f.rate_b
    assert f"{-f.mean:.2f}" == "1.39"


def test_key_s_products_decide_the_same_as_the_rate():
    """Key, Klosek and Abbott: wins, fair or loses as the products of the chances
    to win and to lose round the remainders compare; game B's are both 9/160 at
    naught, exactly."""
    win = Fraction(1, 10) * Fraction(3, 4) ** 2
    lose = Fraction(9, 10) * Fraction(1, 4) ** 2
    assert win == lose == Fraction(9, 160)
    a, bad, good = parrondo.coins(0.005)
    assert f"{bad * good**2:.4f}" == "0.0527" and f"{(1 - bad) * (1 - good) ** 2:.4f}" == "0.0588"
    mixed = [0.5 * (a + bad), 0.5 * (a + good)]
    assert f"{mixed[0] * mixed[1] ** 2:.4f}" == "0.1134" and f"{(1 - mixed[0]) * (1 - mixed[1]) ** 2:.4f}" == "0.1018"
    for epsilon in (0.001, 0.005, 0.0123, 0.02, 0.05):
        for pattern in ("A", "B", "random"):
            chances = [parrondo.chance(parrondo.CYCLES[pattern], r, epsilon) for r in range(3)]
            ratio = math.prod(chances) / math.prod(1 - p for p in chances)
            assert (ratio > 1) == (parrondo.rate(G(epsilon=epsilon, pattern=pattern)) > 0), (epsilon, pattern)


def test_the_rate_is_a_s_rounds_and_b_s_rounds_with_b_s_break_even_at_37_69_percent():
    for epsilon in (0.0, 0.005, 0.03):
        a, bad, good = parrondo.coins(epsilon)
        for pattern in parrondo.CYCLES:
            f = shown(epsilon, pattern)
            b = f.bad_share or 0.0
            gain = f.share_a * (2 * a - 1) + (1 - f.share_a) * (2 * (b * bad + (1 - b) * good) - 1)
            assert f.rate == pytest.approx(gain, abs=1e-14), (epsilon, pattern)
            if f.bad_share is not None and f.rate > parrondo.NONE_GAINED:
                assert f.bad_share < f.break_even
    f = shown(0.005, "AABB")
    assert f"{100 * f.break_even:.2f}" == "37.69" and f.break_even == pytest.approx(5 / 13 - 20 * 0.005 / 13)
    assert f"{100 * f.bad_share:.2f}" == "34.67"
    assert f"{2 * (f.bad_share * 0.095 + (1 - f.bad_share) * 0.745) - 1:.4f}" == "0.0393"
    assert f"{f.rate:.4f}" == "0.0147" and f"{f.mean:.2f}" == "1.39"


def test_switched_at_random_245_709_at_the_bad_coin_and_18_709_a_round():
    pi = parrondo.stationary(G(epsilon=0.0, pattern="random"))
    assert pi == pytest.approx((245 / 709, 180 / 709, 284 / 709), abs=1e-15)
    assert f"{100 * pi[0]:.1f}" == "34.6" and f"{pi[0]:.3f}" == "0.346" and f"{5 / 13:.3f}" == "0.385"
    assert parrondo.rate(G(epsilon=0.0, pattern="random")) == pytest.approx(18 / 709, abs=1e-15)
    assert f"{18 / 709:.4f}" == "0.0254"
    f = shown(0.005, "random")
    assert f"{f.rate:.4f}" == "0.0157" and f"{f.mean:.2f}" == "1.29"


def test_the_patterns_ab_loses_and_alone_of_the_mixed_ones_is_fair_at_naught():
    assert f"{-shown(0.005, 'AB').rate:.4f}" == "0.0067"
    assert abs(shown(0.0, "AB").rate) < 1e-15
    for pattern in ("AABB", "AAABB", "ABB", "ABABB", "random"):
        assert shown(0.0, pattern).rate > 0.005, pattern
    assert f"{shown(0.005, 'AAABB').mean:.2f}" == "2.05"
    assert shown(0.0, "ABB").rate == pytest.approx(2416 / 35601, abs=1e-15) and f"{2416 / 35601:.4f}" == "0.0679"
    assert shown(0.0, "ABABB").rate == pytest.approx(3613392 / 47747645, abs=1e-15)
    assert f"{3613392 / 47747645:.4f}" == "0.0757"


def _rate_by_power(cycle: str, epsilon: float = 0.0) -> float:
    """A cycle's long-run gain the long way round: the engine's round on the
    remainders, its matrix's fixed point by repeated multiplication rather
    than the engine's minors."""
    shares = (1.0, 0.0, 0.0)
    for _ in range(400):
        for game in cycle:
            shares, _ = parrondo.step(shares, game, epsilon)
    total = 0.0
    for game in cycle:
        shares, gain = parrondo.step(shares, game, epsilon)
        total += gain
    return total / len(cycle)


def test_ababb_is_the_best_of_every_pattern_up_to_eight_games():
    """Dinis's sequence, against every cycle of A and B up to eight games."""
    cycles = ("".join(c) for n in range(1, 9) for c in itertools.product("AB", repeat=n))
    best = max(cycles, key=_rate_by_power)
    assert best in {"ABABB", "BABAB", "ABBAB", "BABBA", "BBABA"}
    assert _rate_by_power(best) == pytest.approx(3613392 / 47747645, abs=1e-12)
    for pattern in parrondo.CYCLES:
        assert _rate_by_power(parrondo.CYCLES[pattern], 0.005) == pytest.approx(shown(0.005, pattern).rate, abs=1e-12)


def test_two_and_two_wins_up_to_0_0124_in_the_long_run_0_0121_after_100_rounds():
    f = shown(0.005, "AABB")
    assert f"{f.critical:.4f}" == "0.0124" and f"{f.critical_rounds:.4f}" == "0.0121"
    assert f"{f.critical_rounds:.3f}" == "0.012"
    assert parrondo.rate(G(epsilon=f.critical, pattern="AABB")) == pytest.approx(0.0, abs=1e-14)
    assert parrondo.mean_after(G(epsilon=f.critical_rounds, pattern="AABB"), 100) == pytest.approx(0.0, abs=1e-12)
    # The case's setting, ε = 0.012, is just still ahead.
    assert parrondo.mean_after(G(epsilon=0.012, pattern="AABB"), 100) > 0


def test_the_course_is_the_chain_stepped_and_the_long_run_is_t_s_fixed_point():
    for pattern in parrondo.CYCLES:
        games = G(epsilon=0.005, pattern=pattern)
        c = parrondo.course(games, 60)
        assert all(sum(s) == pytest.approx(1.0, abs=1e-14) for s in c.shares)
        assert c.means[-1] == parrondo.mean_after(games, 60)
        t = parrondo.cycle_matrix(games)
        pi = parrondo.stationary(games)
        after = tuple(sum(t[i][j] * pi[j] for j in range(3)) for i in range(3))
        assert after == pytest.approx(pi, abs=1e-14), pattern
        # Far from the start the course gains the rate each cycle.
        long = parrondo.course(games, 1000).means
        cycle = len(parrondo.CYCLES[pattern])
        assert (long[1000] - long[1000 - 20 * cycle]) / (20 * cycle) == pytest.approx(parrondo.rate(games), abs=1e-9)


def test_the_start_is_forgotten_by_0_661_a_round_in_11_rounds_0_872_and_34_for_b():
    f = shown(0.005, "AABB")
    assert f"{f.forgetting:.3f}" == "0.661" and f"{f.forgotten_rounds:.0f}" == "11"
    b = shown(0.005, "B")
    assert f"{b.forgetting:.3f}" == "0.872" and f"{b.forgotten_rounds:.0f}" == "34"
    # Two starts' difference shrinks by that a round: T applied 300 times to e₀ − e₁.
    t = parrondo.cycle_matrix(G(epsilon=0.005, pattern="B"))
    v = (1.0, -1.0, 0.0)
    for _ in range(300):
        v = tuple(sum(t[i][j] * v[j] for j in range(3)) for i in range(3))
    assert math.hypot(*v) ** (1 / 300) == pytest.approx(b.forgetting, rel=0.02)


def test_the_trick_s_shares_of_bad_tosses_pattern_by_pattern():
    shares = {p: shown(0.005, p).bad_share for p in parrondo.CYCLES if p != "A"}
    assert {p: f"{100 * s:.1f}" for p, s in shares.items()} == {
        "B": "38.4",
        "AB": "38.0",
        "AABB": "34.7",
        "AAABB": "32.7",
        "ABB": "30.7",
        "ABABB": "28.8",
        "random": "34.5",
    }
    assert f"{100 * parrondo.break_even(0.005):.1f}" == "37.7"
    assert {p for p, s in shares.items() if s > parrondo.break_even(0.005)} == {"B", "AB"}


def test_the_crowd_follows_the_exact_mean():
    crowd = parrondo.crowd(PAGE, 4000, ROUNDS, parrondo.START_SEED)
    expected = parrondo.mean_after(PAGE, ROUNDS)
    spread = math.sqrt(ROUNDS)
    assert abs(crowd.means[-1] - expected) < 4 * spread / math.sqrt(4000)
    assert len(crowd.means) == ROUNDS + 1 and crowd.means[0] == 0.0
    assert all(c % 2 == 0 for c in crowd.finals), "a hundred steps of one leave an even capital"
    assert sum(crowd.remainders) == pytest.approx(1.0) and 0 < crowd.ahead < 1
    # Player j's stream is its own: a crowd of three is the first three of a crowd of 4000.
    assert parrondo.crowd(PAGE, 3, ROUNDS, parrondo.START_SEED).finals == crowd.finals[:3]
    # Every pattern meets the same tosses: game A alone is one fixed walk per player.
    alone = parrondo.crowd(G(epsilon=0.0, pattern="A"), 50, 30, 7)
    assert parrondo.crowd(G(epsilon=0.0, pattern="A"), 50, 30, 7) == alone


def test_mulberry32_s_first_draws_and_the_seed_wrapping_round():
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it (galton's test).
    state, u = parrondo._draw(1)
    assert state == 1 + 0x6D2B79F5 and u == 0.6270739405881613
    top = parrondo.crowd(G(), 2, 3, 2**32 - 1)
    assert top.finals == (parrondo.crowd(G(), 1, 3, 2**32 - 1).finals[0], parrondo.crowd(G(), 1, 3, 0).finals[0])


def test_the_engine_refuses_what_no_game_can_be():
    with pytest.raises(ValueError, match=r"naught to 0\.1"):
        G(epsilon=-0.001)
    with pytest.raises(ValueError, match=r"naught to 0\.1"):
        G(epsilon=0.2)
    with pytest.raises(ValueError, match="one of"):
        G(pattern="C")
    with pytest.raises(ValueError, match="whole rounds"):
        parrondo.course(PAGE, 1001)
    with pytest.raises(ValueError, match="whole rounds"):
        parrondo.mean_after(PAGE, 2.5)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="whole players"):
        parrondo.crowd(PAGE, 0, 10, 1)
    with pytest.raises(ValueError, match="seed"):
        parrondo.crowd(PAGE, 10, 10, -1)
    with pytest.raises(ValueError, match="a coin choosing"):
        parrondo.chance("C", 0, 0.0)


def test_the_six_checks_hold():
    found = results("parrondo")
    assert [r.key for r in found] == ["alone", "switched", "steady", "best", "two_two", "critical"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("parrondo")}
    assert f"{found['alone'].expected:.4f}" == "0.3846"
    assert f"{found['switched'].expected:.4f}" == "0.3456"
    assert f"{found['steady'].measured:.6f}" == "0.383612"
    assert f"{found['best'].measured:.7f}" == "0.0756769"
    assert f"{found['two_two'].measured:.2f}" == "1.39" and found["two_two"].expected == 1.37
    assert found["two_two"].tolerance == 0.1
    assert f"{found['critical'].measured:.5f}" == "0.01206" and found["critical"].tolerance == 0.05
    assert found["critical"].setting["epsilon"] == 0.012
    for r in found.values():
        assert r.setting["rounds"] == 100.0
