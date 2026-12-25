"""Whoever has less is likelier to lose: the engine against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: 25 % and 300 rounds for ten against thirty, 2500 for fifty
against fifty; on red 9.3 % and 2.8 %, 0.45 % for a hundred against a hundred and no more with any purse; 232 chips staked
and 6.3 lost; everything staked, 23.7 % after 1.5 rounds and 19.7 chips; ten chips lasting 370 rounds against an endless
bank; the trick's 23.0, 9.3 and 1.3 %; the drawn games; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gamblers_ruin as ruin
from staunlabor.domain.experiments import ruin_figures

pytestmark = pytest.mark.unit

T = ruin.Table


def shown(mine: int, other: int, coin: str = "fair", stake: str = "one") -> ruin.RuinFigures:
    return ruin_figures(T(mine, other, coin, stake))


def test_the_page_starts_with_ten_chips_against_thirty_and_a_fair_coin():
    assert T() == T(10, 30, "fair", "one") and ruin.START_SEED == 1657
    # 18 of 37 and of 38 pockets are red; the zero takes 1/37 or 2/38 of a stake, the steps grow by 19/18 or 10/9.
    for coin, pockets, edge, ratio in (("zero", 37, 1 / 37, 19 / 18), ("zeros", 38, 2 / 38, 10 / 9)):
        p = ruin.COINS[coin]
        assert p == 18 / pockets and (1 - p) / p == pytest.approx(ratio)
        assert shown(10, 30, coin).edge == pytest.approx(edge)


def test_the_fair_chance_is_the_share_and_the_rounds_the_purses_product():
    f = shown(10, 30)
    assert f.chance == f.share == 0.25 and f.ruin == 0.75 and f.rounds == f.staked == 300
    assert f.kept == 10 and f.lost == 0 and f.ceiling == 1
    even = shown(50, 50)
    assert even.chance == 0.5 and even.rounds == 2500
    # Of a hundred games 75 lose ten chips and 25 win thirty: nobody gains.
    assert 100 * f.ruin * 10 == 100 * f.chance * 30 == 750


def _solved(mine: int, total: int, p: float) -> tuple[float, float]:
    """The chance and the rounds the long way round: each chip number the mean of its neighbours, swept until still."""
    chances, rounds = [0.0] * total + [1.0], [0.0] * (total + 1)
    for _ in range(6000):
        for k in range(1, total):
            chances[k] = p * chances[k + 1] + (1 - p) * chances[k - 1]
            rounds[k] = 1 + p * rounds[k + 1] + (1 - p) * rounds[k - 1]
    return chances[mine], rounds[mine]


def test_the_formulas_solve_the_step_from_chip_to_chip():
    for coin, p in ruin.COINS.items():
        for mine, other in ((3, 9), (10, 30), (20, 5)):
            f = shown(mine, other, coin)
            chance, rounds = _solved(mine, mine + other, p)
            assert f.chance == pytest.approx(chance, rel=1e-9) and f.rounds == pytest.approx(rounds, rel=1e-9), coin


def test_on_red_ten_against_thirty_falls_to_9_3_and_2_8_percent():
    assert f"{100 * shown(10, 30, 'zero').chance:.1f}" == "9.3"
    assert f"{100 * shown(10, 30, 'zeros').chance:.1f}" == "2.8"


def test_a_hundred_against_a_hundred_has_0_45_percent_and_no_purse_gets_past_it():
    f = shown(100, 100, "zero")
    assert f"{100 * f.chance:.2f}" == f"{100 * f.ceiling:.2f}" == "0.45"
    for coin in ("zero", "zeros"):
        for other in (1, 7, 30, 100):
            bounds = [shown(mine, other, coin) for mine in range(1, 101)]
            assert all(b.chance < b.ceiling for b in bounds)
            # One chip more on the other side, and the bound shrinks by p/q.
            if other < 100:
                p = ruin.COINS[coin]
                assert shown(5, other + 1, coin).ceiling == pytest.approx(bounds[0].ceiling * p / (1 - p))


def test_from_a_purse_of_ten_232_chips_are_staked_and_a_37th_of_them_lost():
    f = shown(10, 30, "zero")
    assert f"{f.staked:.0f}" == "232" and f"{f.lost:.1f}" == "6.3"
    assert f.lost == pytest.approx(f.staked / 37) and f.staked == f.rounds
    for coin in ruin.COINS:
        for stake in ruin.STAKES:
            for mine, other in ((1, 1), (10, 30), (10, 100), (99, 100), (100, 1)):
                g = shown(mine, other, coin, stake)
                assert mine - g.kept == pytest.approx(g.lost, abs=1e-9), (coin, stake, mine, other)


def _bold(x: Fraction, p: Fraction, depth: int = 60) -> Fraction:
    """Siegrist's rule for the chance, as he writes it."""
    if x in (0, 1):
        return x
    if depth == 0:
        return Fraction(0)
    if x < Fraction(1, 2):
        return p * _bold(2 * x, p, depth - 1)
    return p + (1 - p) * _bold(2 * x - 1, p, depth - 1)


def test_everything_staked_gives_23_7_percent_after_1_5_rounds_and_19_7_chips():
    f = shown(10, 30, "zero", "all")
    assert f"{100 * f.chance:.1f}" == "23.7" and f"{f.rounds:.1f}" == "1.5" and f"{f.staked:.1f}" == "19.7"
    assert f.chance < f.share and f.lost > 0 and f.ceiling is None
    assert shown(10, 30, "fair", "all").chance == 0.25
    p = Fraction(18, 37)
    for mine, other in ((1, 7), (3, 5), (10, 30), (10, 100), (99, 100)):
        exact = float(_bold(Fraction(mine, mine + other), p))
        assert shown(mine, other, "zero", "all").chance == pytest.approx(exact, rel=1e-12)
    # Only the share counts: the same quarter in finer chips has the same chance.
    assert shown(25, 75, "zero", "all").chance == pytest.approx(shown(1, 3, "zero", "all").chance, rel=1e-15)


def test_no_way_of_staking_whole_chips_beats_everything_at_once():
    """Every stake allowed in every state, improved until nothing gets better: the best chance is the bold one."""
    p, total = ruin.COINS["zero"], 24
    best = [0.0] * total + [1.0]
    for _ in range(400):
        for k in range(1, total):
            best[k] = max(p * best[k + s] + (1 - p) * best[k - s] for s in range(1, min(k, total - k) + 1))
    for k in range(1, total):
        assert best[k] == pytest.approx(shown(k, total - k, "zero", "all").chance, abs=1e-12)


def test_ten_chips_last_370_rounds_against_a_bank_that_never_runs_dry():
    # The mean rounds as the other purse grows: a/(q - p), and the chance falls to naught.
    assert 10 / shown(10, 30, "zero").edge == pytest.approx(370)
    p, total = ruin.COINS["zero"], 10 + 3000
    chance = ruin.chance(10, 3000, "zero", "one")
    assert chance < 1e-60 and (10 - total * chance) / (1 - 2 * p) == pytest.approx(370)
    # With the fair coin the chance falls to naught as well, only slowly.
    assert ruin.chance(10, 10**9, "fair", "one") == pytest.approx(1e-8, rel=1e-6)


def test_the_trick_the_same_quarter_in_finer_chips():
    red = [100 * ruin.chance(n, 3 * n, "zero", "one") for n in range(1, 26)]
    assert [f"{red[n - 1]:.1f}" for n in (1, 10, 25)] == ["23.0", "9.3", "1.3"]
    assert red == sorted(red, reverse=True)
    assert all(ruin.chance(n, 3 * n, "fair", "one") == 0.25 for n in range(1, 26))


def test_a_curve_s_ends_are_naught_and_one():
    for coin in ruin.COINS:
        for stake in ruin.STAKES:
            assert ruin.chance(0, 40, coin, stake) == 0 and ruin.chance(40, 0, coin, stake) == 1


def test_the_drawn_games_are_played_to_an_end_and_counted():
    for table in (T(), T(coin="zero"), T(10, 30, "zeros", "all"), T(7, 6, "fair", "all")):
        total = table.mine + table.other
        run = ruin.begin(table, 5)
        games = won = played = 0
        while run.games < 40:
            before = run
            run = ruin.toss(table, run)
            start = before.chips if 0 < before.chips < total else table.mine
            stake = 1 if table.stake == "one" else min(start, total - start)
            assert abs(run.chips - start) == stake and 0 <= run.chips <= total
            if run.chips in (0, total):
                games, won, played = games + 1, won + (run.chips == total), played + run.rounds
        assert (run.games, run.won, run.played) == (games, won, played)
        assert ruin.games(table, ruin.begin(table, 5), 40) == run


def test_a_hundred_games_scatter_by_some_percentage_points():
    table = T(5, 15)
    shares = []
    run = ruin.begin(table, 11)
    for _ in range(30):
        after = ruin.games(table, run, 100)
        shares.append(after.won - run.won)
        run = after
    mean = sum(shares) / 30
    spread = math.sqrt(sum((s - mean) ** 2 for s in shares) / 29)
    assert 2 < spread < 7 and abs(mean - 25) < 4


def test_mulberry32_s_first_draw_and_the_state_wrapping_round():
    state, u = ruin._draw(1)
    assert state == 1 + 0x6D2B79F5 and u == 0.6270739405881613
    assert ruin._draw(2**32 - 1)[0] == 0x6D2B79F4


def test_the_engine_refuses_what_no_table_can_be():
    for chips in (0, 101, 2.5, True):
        with pytest.raises(ValueError, match="1 to 100 whole chips"):
            T(mine=chips)  # type: ignore[arg-type]
        with pytest.raises(ValueError, match="1 to 100 whole chips"):
            T(other=chips)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="the coin is one of"):
        T(coin="bent")
    with pytest.raises(ValueError, match="the stake is one of"):
        T(stake="half")
    with pytest.raises(ValueError, match="a seed is"):
        ruin.begin(T(), -1)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("ruin")}
    assert list(found) == ["pennies", "long", "zero", "finer", "bold", "drawn"]
    for r in found.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    assert f"{found['pennies'].measured:.4f}" == "0.3846" and found["long"].measured == 2500
    assert f"{found['zero'].measured:.4f}" == "0.0932" and f"{100 * found['finer'].measured:.1f}" == "2.6"
    assert f"{found['bold'].measured:.4f}" == "0.1151" and found["drawn"].measured == 0.263
    # Three standard errors of a thousand games, as a share of the quarter: a little under the 17 % allowed.
    assert 0.16 < 3 * math.sqrt(0.25 * 0.75 / 1000) / 0.25 < found["drawn"].tolerance == 0.17
