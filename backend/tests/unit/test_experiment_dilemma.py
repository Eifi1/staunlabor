"""The prisoner's dilemma's engine against the game theory its page states.

Every figure in the page's catalogue sentences is asserted here: Axelrod's
payoffs 5, 3, 1, 0 and his w = 0.99654, 289 rounds on average; generous tit
for tat forgiving a third; the rules (1, 0, 1, 0), (1, 0, 0, 1), (1, 0, 0, 0),
28 pairs, 2 and 10 000 rounds on average, the single round's 29/7, 16.5/7,
22.75/7 and 134.25/49; the page's round robin without mistakes, grim first
with 2.71 a round, tit for tat second with 2.61, always defect sixth of seven
with 2.34, random last with 2.09, always defect never behind a partner and tit
for tat never ahead, 1.01 against 1.00 when they meet and 3.00 for two tit
for tats; the population, always defect under a thousandth from the 20th
generation, random from the 18th; with mistakes in one move in a hundred,
always defect first in the round robin with 2.35 and still gone by the 56th,
win-stay, lose-shift 99.7 % after 200 generations and grim 99.99 % after 1000,
a temptation of 4.5 keeping win-stay, lose-shift; tit for tat stable from w =
2/3, three rounds on average; always defect getting 3 a round from win-stay,
lose-shift; two tit for tats at 2.25 with mistakes; the duels' slip in the
fourth of 16 rounds; the single round, always defect first with 4.14 and alone
from the 15th generation; the exact match against the series summed round by
round, the seeded games and duels, the refusals, and the checks' figures.
"""

from __future__ import annotations

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dilemma, dilemma_figures

pytestmark = pytest.mark.unit

S = dilemma.STRATEGIES
PAGE = dilemma.Payoffs()
W = dilemma.AXELROD_W


def ix(name: str) -> int:
    return S.index(name)


def cell(t: dilemma.Tournament, one: str, other: str) -> float:
    return t.table[ix(one)][ix(other)]


def test_axelrod_s_payoffs_and_his_second_round_s_289_rounds_on_average():
    assert (PAGE.temptation, PAGE.reward, PAGE.punishment, PAGE.sucker) == (5.0, 3.0, 1.0, 0.0)
    assert W == 0.99654 and dilemma.START_W == W and dilemma.START_MISTAKE == 0.0
    assert f"{1 / (1 - W):.0f}" == "289"
    assert dilemma.START_OPPONENT == "tft" and dilemma.START_GENERATIONS == 200 and dilemma.EXHIBIT_SEED == 1980


def test_generous_tit_for_tat_forgives_a_third_of_defections():
    assert dilemma.generosity(PAGE) == pytest.approx(1 / 3, rel=1e-15)
    assert f"{100 * dilemma.generosity(PAGE):.0f}" == "33"
    assert dilemma.rule("gtft", PAGE).after == (1.0, dilemma.generosity(PAGE), 1.0, dilemma.generosity(PAGE))
    # The other bound takes over for a smaller temptation: (R − P)/(T − P) at T = 3.5.
    assert dilemma.generosity(dilemma.Payoffs(temptation=3.5)) == pytest.approx(0.8, rel=1e-15)


def test_without_mistakes_grim_wins_the_round_robin_and_always_defect_comes_sixth_of_seven():
    t = dilemma_figures(S, PAGE, 0.0, W, 200).tournament
    scores = {n: f"{s:.2f}" for n, s in zip(S, t.scores, strict=True)}
    assert scores["grim"] == "2.71" and scores["tft"] == "2.61" and scores["alld"] == "2.34"
    assert scores["random"] == "2.09"
    assert dict(zip(S, t.ranks, strict=True)) == {
        "grim": 1,
        "tft": 2,
        "wsls": 3,
        "gtft": 4,
        "allc": 5,
        "alld": 6,
        "random": 7,
    }


def test_always_defect_never_scores_less_than_its_partner_and_tit_for_tat_never_more():
    for eps in (0.0, 0.01, 0.05, 0.5):
        for w in (0.0, 0.5, W, dilemma.MOST_W):
            t = dilemma.tournament(S, PAGE, eps, w)
            assert t.never_behind[ix("alld")], (eps, w)
            # It wins all six other matches and draws against itself; only when every
            # move is a coin, at a half, is every match a draw.
            wins = sum(cell(t, "alld", n) > cell(t, n, "alld") + dilemma.TIE for n in S)
            assert wins == (6 if eps < 0.5 else 0), (eps, w)
    for w in (0.0, 0.5, W, dilemma.MOST_W):
        t = dilemma.tournament(S, PAGE, 0.0, w)
        assert t.never_ahead[ix("tft")] and not t.never_behind[ix("tft")]
    t = dilemma.tournament(S, PAGE, 0.0, W)
    assert f"{cell(t, 'alld', 'tft'):.2f}" == "1.01" and f"{cell(t, 'tft', 'alld'):.2f}" == "1.00"
    assert f"{cell(t, 'tft', 'tft'):.2f}" == "3.00"


def test_the_exact_match_is_the_game_summed_round_by_round():
    """``π₀·Mᵗ`` stepped and weighted ``wᵗ`` until the weight is spent, against the solve."""
    for one, other, eps, w in (("tft", "wsls", 0.05, 0.9), ("gtft", "random", 0.02, 0.95), ("grim", "alld", 0.1, 0.5)):
        a = dilemma.trembling(dilemma.rule(one, PAGE), eps)
        b = dilemma.trembling(dilemma.rule(other, PAGE), eps)
        seen = (0, 2, 1, 3)

        def pair(x: float, y: float) -> list[float]:
            return [x * y, x * (1 - y), (1 - x) * y, (1 - x) * (1 - y)]

        now = pair(a.first, b.first)
        total = weight = 0.0
        for k in range(2000):
            weight = w**k
            total += weight * sum(now[s] * PAGE.points(s) for s in range(4))
            step = [pair(a.after[s], b.after[seen[s]]) for s in range(4)]
            now = [sum(now[s] * step[s][r] for s in range(4)) for r in range(4)]
        exact = dilemma.tournament((one, other), PAGE, eps, w).table[0][1]
        assert exact == pytest.approx((1 - w) * total, rel=1e-10)


def test_the_strategies_rules_and_the_page_s_bookkeeping():
    rules = {n: dilemma.rule(n, PAGE) for n in S}
    assert rules["tft"].after == (1.0, 0.0, 1.0, 0.0) and rules["wsls"].after == (1.0, 0.0, 0.0, 1.0)
    assert rules["grim"].after == (1.0, 0.0, 0.0, 0.0) and rules["random"] == dilemma.Rule(0.5, (0.5,) * 4)
    assert rules["allc"].after == (1.0,) * 4 and rules["alld"] == dilemma.Rule(0.0, (0.0,) * 4)
    # A round robin of seven solves 28 pairs, itself included.
    assert len(S) * (len(S) + 1) // 2 == 28
    # w = ½ is a game of 2 rounds on average, the longest w one of 10 000.
    assert 1 / (1 - 0.5) == 2 and f"{1 / (1 - dilemma.MOST_W):.0f}" == "10000"
    # The single round by hand: 29/7, 16.5/7 and 22.75/7 a round, 134.25/49 on average.
    t = dilemma.tournament(S, PAGE, 0.0, 0.0)
    assert t.scores[ix("alld")] == pytest.approx(29 / 7, rel=1e-15)
    assert all(t.scores[ix(n)] == pytest.approx(16.5 / 7, rel=1e-15) for n in ("allc", "tft", "gtft", "wsls", "grim"))
    assert t.scores[ix("random")] == pytest.approx(22.75 / 7, rel=1e-15)
    assert sum(t.scores) / 7 == pytest.approx(134.25 / 49, rel=1e-15)
    assert f"{100 * dilemma_figures(S, PAGE, 0.0, 0.0, 1).shares[ix('alld')]:.1f}" == "21.6"


def test_the_population_loses_always_defect_by_the_20th_generation_and_random_by_the_18th():
    f = dilemma_figures(S, PAGE, 0.0, W, 200)
    gone = dict(zip(S, f.gone_at, strict=True))
    assert gone["alld"] == 20 and gone["random"] == 18
    assert all(gone[n] is None for n in ("allc", "tft", "gtft", "wsls", "grim"))
    assert f.leader == "grim"
    series = dilemma.ecology(S, PAGE, 0.0, W, 200)
    assert len(series) == 201 and series[0] == tuple(1 / 7 for _ in S)
    assert all(sum(row) == pytest.approx(1, abs=1e-12) for row in series)


def test_with_a_mistake_in_a_hundred_always_defect_tops_the_round_robin_but_dies_out():
    f = dilemma_figures(S, PAGE, 0.01, W, 200)
    t = f.tournament
    assert t.ranks[ix("alld")] == 1 and f"{t.scores[ix('alld')]:.2f}" == "2.35"
    assert f.gone_at[ix("alld")] == 56
    assert f.leader == "wsls" and f"{100 * f.shares[ix('wsls')]:.1f}" == "99.7"
    # In the long run grim, which after a mistake defects for good, takes over.
    later = dilemma_figures(S, PAGE, 0.01, W, 1000)
    assert later.leader == "grim" and f"{100 * later.shares[ix('grim')]:.2f}" == "99.99"
    assert later.gone_at[ix("wsls")] == 936
    # A temptation of 4.5 keeps win-stay, lose-shift.
    kept = dilemma_figures(S, dilemma.Payoffs(temptation=4.5), 0.01, W, 1000)
    assert kept.leader == "wsls" and kept.shares[ix("wsls")] > 0.999


def test_tit_for_tat_is_stable_from_w_two_thirds_three_rounds_on_average():
    t, r, p, s = PAGE.temptation, PAGE.reward, PAGE.punishment, PAGE.sucker
    least = max((t - r) / (t - p), (t - r) / (r - s))
    assert least == pytest.approx(2 / 3, rel=1e-15) and f"{1 / (1 - least):.0f}" == "3"
    # At w = ½ always defect earns as much against tit for tat as tit for tat against itself.
    half = dilemma.tournament(S, PAGE, 0.0, 0.5)
    assert cell(half, "alld", "tft") == pytest.approx(cell(half, "tft", "tft"), rel=1e-14)
    # A little longer and it earns less; a little shorter and it earns more.
    assert cell(dilemma.tournament(S, PAGE, 0.0, 0.51), "alld", "tft") < 3
    assert cell(dilemma.tournament(S, PAGE, 0.0, 0.49), "alld", "tft") > 3


def test_always_defect_gets_3_a_round_from_win_stay_lose_shift_as_much_as_it_gets_itself():
    t = dilemma.tournament(S, PAGE, 0.0, dilemma.MOST_W)
    assert f"{cell(t, 'alld', 'wsls'):.2f}" == "3.00" and f"{cell(t, 'wsls', 'wsls'):.2f}" == "3.00"
    assert (PAGE.temptation + PAGE.punishment) / 2 == PAGE.reward
    # With mistakes the defector gets more than the strategy from its own kind.
    noisy = dilemma.tournament(S, PAGE, 0.01, dilemma.MOST_W)
    assert cell(noisy, "alld", "wsls") > cell(noisy, "wsls", "wsls")


def test_two_tit_for_tats_with_mistakes_get_2_25_a_round_in_a_long_game():
    t = dilemma.tournament(S, PAGE, 0.05, dilemma.MOST_W)
    assert f"{cell(t, 'tft', 'tft'):.2f}" == "2.25"
    assert f"{cell(t, 'wsls', 'wsls'):.2f}" == "2.78"


def test_after_one_slip_two_tit_for_tats_echo_and_two_wsls_mend_in_one_round():
    assert dilemma.DUEL_ROUNDS == 16 and dilemma.DUEL_SLIP == 3
    echo = dilemma.duel("tft", "tft", 16, PAGE, 0.0, dilemma.EXHIBIT_SEED, (3,))
    assert [(r.mine, r.theirs) for r in echo[:3]] == [("C", "C")] * 3
    assert [(r.mine, r.theirs) for r in echo[3:]] == [("D", "C"), ("C", "D")] * 6 + [("D", "C")]
    assert echo[3].meant == "C" and echo[3].mine == "D"
    mend = dilemma.duel("wsls", "wsls", 16, PAGE, 0.0, dilemma.EXHIBIT_SEED, (3,))
    assert [(r.mine, r.theirs) for r in mend[3:6]] == [("D", "C"), ("D", "D"), ("C", "C")]
    assert all((r.mine, r.theirs) == ("C", "C") for r in mend[5:])


def test_in_a_single_round_always_defect_wins_and_takes_over_by_the_15th_generation():
    f = dilemma_figures(S, PAGE, 0.0, 0.0, 200)
    assert f.tournament.ranks[ix("alld")] == 1 and f"{f.tournament.scores[ix('alld')]:.2f}" == "4.14"
    assert f.leader == "alld" and max(g for g in f.gone_at if g is not None) == 15


def test_the_reader_s_game_is_seeded_and_ends_where_its_draw_says():
    moves = ["C", "C", "D", "C", "C"]
    g = dilemma.game("tft", moves, PAGE, 0.0, W, dilemma.EXHIBIT_SEED)
    assert [(r.mine, r.theirs) for r in g.rounds] == [("C", "C"), ("C", "C"), ("D", "C"), ("C", "D"), ("C", "C")]
    assert (g.mine, g.theirs, g.over) == (14.0, 14.0, False)
    assert dilemma.game("tft", moves, PAGE, 0.0, W, dilemma.EXHIBIT_SEED) == g
    # A game of one round on average ends after its first.
    short = dilemma.game("alld", moves, PAGE, 0.0, 0.0, 7)
    assert len(short.rounds) == 1 and short.over and short.rounds[0].my_points == 0.0
    # Every move can go wrong at a half; the record keeps what was meant.
    noisy = dilemma.game("allc", ["C"] * 200, PAGE, 0.5, dilemma.MOST_W, 42)
    assert {r.meant for r in noisy.rounds} == {"C"} and {r.mine for r in noisy.rounds} == {"C", "D"}
    # The longest game stops at its thousandth round.
    assert dilemma.game("tft", ["C"] * 1000, PAGE, 0.0, dilemma.MOST_W, 3).over in (True, False)
    assert len(dilemma.game("allc", ["C"] * 1000, PAGE, 0.0, dilemma.MOST_W, 3).rounds) <= 1000


def test_the_draws_are_mulberry32_s():
    # Mulberry32 from state 0 after one step, as its reference implementation gives it.
    assert dilemma.draw(0, 0) == pytest.approx(0.26642920868471265, abs=0)
    assert all(0 <= dilemma.draw(1980, i) < 1 for i in range(1000))


def test_the_engine_refuses_what_no_game_can_be():
    with pytest.raises(ValueError, match="T > R > P > S"):
        dilemma.Payoffs(temptation=2.0)
    with pytest.raises(ValueError, match="2R > T"):
        dilemma.Payoffs(temptation=6.5)
    with pytest.raises(ValueError, match="T > R > P > S ≥ 0"):
        dilemma.Payoffs(sucker=-1.0)
    with pytest.raises(ValueError, match="a number up to"):
        dilemma.Payoffs(temptation=float("nan"))
    with pytest.raises(ValueError, match="no strategy"):
        dilemma.rule("pavlov", PAGE)
    with pytest.raises(ValueError, match="mistake"):
        dilemma.tournament(("tft",), PAGE, 0.6, W)
    with pytest.raises(ValueError, match="another round"):
        dilemma.tournament(("tft",), PAGE, 0.0, 1.0)
    with pytest.raises(ValueError, match="different strategies"):
        dilemma.tournament(("tft", "tft"), PAGE, 0.0, W)
    with pytest.raises(ValueError, match="different strategies"):
        dilemma.tournament((), PAGE, 0.0, W)
    with pytest.raises(ValueError, match="generations"):
        dilemma.ecology(S, PAGE, 0.0, W, 2001)
    with pytest.raises(ValueError, match="each C or D"):
        dilemma.game("tft", ["X"], PAGE, 0.0, W, 1)
    with pytest.raises(ValueError, match="each C or D"):
        dilemma.game("tft", ["C"] * 1001, PAGE, 0.0, W, 1)
    with pytest.raises(ValueError, match="seed"):
        dilemma.game("tft", ["C"], PAGE, 0.0, W, -1)
    with pytest.raises(ValueError, match="slip"):
        dilemma.duel("tft", "tft", 4, PAGE, 0.0, 1, (4,))
    with pytest.raises(ValueError, match="rounds"):
        dilemma.duel("tft", "tft", 1001, PAGE, 0.0, 1)


def test_the_six_checks_hold():
    found = results("dilemma")
    assert [r.key for r in found] == ["invade", "echo", "repair", "exploited", "generous", "one_shot"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("dilemma")}
    assert found["invade"].expected == 3.0 and found["invade"].setting["w"] == 0.5
    assert found["echo"].expected == 2.25 and f"{100 * found['echo'].deviation:.3f}" == "0.035"
    assert f"{found['repair'].expected:.2f}" == "2.95" and f"{100 * found['repair'].deviation:.2f}" == "0.04"
    assert found["exploited"].expected == 3.0 and f"{found['exploited'].deviation:.1e}" == "3.3e-05"
    assert f"{found['generous'].expected:.4f}" == "0.3333"
    assert f"{found['one_shot'].expected:.4f}" == "0.2160" and found["one_shot"].setting["generations"] == 1.0
    assert found["one_shot"].expected == pytest.approx(29 / 134.25, rel=1e-15)
    for r in found.values():
        assert r.setting["temptation"] == 5.0 and all(s.url.startswith("https://") for s in r.sources)
