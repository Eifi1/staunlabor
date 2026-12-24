"""Two coins that made no agreement: every figure the page's texts state."""

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bell_inequality as e

PLAN = e.Game()
PAIR = e.Game(partners="pair")
BEST = math.cos(math.pi / 8) ** 2
SEED = e.EXHIBIT_SEED


def turned(left: float, left_star: float, right: float, right_star: float, purity: float = 1.0) -> e.Game:
    return e.Game("pair", "HHHH", left, left_star, right, right_star, purity)


def test_none_of_the_sixteen_plans_wins_more_than_three_of_the_four_pairs_of_cards():
    won = [e.plan_wins(plan) for plan in e.PLANS]
    assert len(set(e.PLANS)) == 16
    assert won.count(3) == 8 and won.count(1) == 8
    for plan, count in zip(e.PLANS, won, strict=True):
        assert e.figures(replace(PLAN, plan=plan)).win == count / 4
        # Four heads or one tails among them lose an odd number.
        assert e.figures(replace(PLAN, plan=plan)).tell is None


def test_a_mixture_of_plans_drawn_by_shared_chance_wins_no_more():
    # Any weights: a mean of numbers of at most three quarters. A thousand lots of seeded ones.
    for seed in range(1000):
        weights = [e._draw(seed, i) for i in range(16)]
        mean = sum(w * e.plan_wins(p) / 4 for w, p in zip(weights, e.PLANS, strict=True)) / sum(weights)
        assert mean <= e.PLAN_WIN


def test_the_entangled_pair_wins_85_in_a_hundred_at_every_pair_of_cards():
    f = e.figures(PAIR)
    assert f.wins == pytest.approx((BEST,) * 4, abs=1e-12)
    assert round(100 * f.win) == 85 and round(100 * f.win, 1) == 85.4 and round(100 * (1 - f.win), 1) == 14.6
    assert round(f.s, 2) == 2.83 and e.figures(PLAN).s == 2


def test_no_setting_of_the_four_filters_wins_more():
    steps = [k * 11.25 for k in range(-8, 9)]
    most = max(e.figures(turned(0.0, a, b, c)).win for a, b, c in itertools.product(steps, repeat=3))
    assert most == pytest.approx(BEST, abs=1e-12)


def test_only_the_angles_between_the_filters_count():
    for turn in (-40.0, 10.0, 45.0):
        assert e.figures(turned(turn, 45 + turn, 22.5 + turn, turn - 22.5)).win == pytest.approx(BEST, abs=1e-12)
    # All four alike: always the same coins, so as good as "always heads".
    assert e.figures(turned(30, 30, 30, 30)).wins == pytest.approx((1, 1, 1, 0), abs=1e-12)
    # The filters far off lose more than any plan would.
    assert e.figures(turned(0, 45, 22.5, 67.5)).win == pytest.approx(0.5, abs=1e-12)
    assert e.figures(turned(0, 45, -67.5, 67.5)).win == pytest.approx(1 - BEST, abs=1e-12)


def test_three_steps_of_the_dial_lose_less_together_than_a_note_would():
    assert [round(100 * e.same_chance(d), 1) for d in (0, 22.5, 45, 67.5, 90)] == [100.0, 85.4, 50.0, 14.6, 0.0]
    assert [e.note_same(d) for d in (0, 22.5, 45, 67.5, 90)] == [1, 0.75, 0.5, 0.25, 0]
    # A quarter lost at each step, three quarters at the third: the note wins three in four.
    assert (3 * e.note_same(22.5) + 1 - e.note_same(67.5)) / 4 == 0.75
    assert (3 * e.same_chance(22.5) + 1 - e.same_chance(67.5)) / 4 == pytest.approx(BEST, abs=1e-12)


def test_the_notes_straight_line_is_what_a_shared_direction_gives():
    def heads(filter_deg: float, direction: float) -> bool:
        apart = abs(filter_deg - direction) % 180
        return min(apart, 180 - apart) < 45

    for deg in (0, 22.5, 45, 67.5, 90):
        directions = [(k + 0.5) / 100 for k in range(18_000)]
        same = sum(heads(0, d) == heads(deg, d) for d in directions) / len(directions)
        assert same == pytest.approx(e.note_same(deg), abs=2e-4)


def test_each_partners_own_coin_is_fair_whatever_the_other_does():
    for right, right_star, purity in itertools.product((-90.0, -22.5, 13.0, 70.0), (0.0, 41.0, 90.0), (0.3, 1.0)):
        f = e.figures(turned(5.0, 45.0, right, right_star, purity))
        assert f.left_heads == pytest.approx(0.5, abs=1e-12) and f.right_heads == pytest.approx(0.5, abs=1e-12)
        assert f.signal < 1e-12
    for plan in e.PLANS:
        assert e.figures(replace(PLAN, plan=plan)).signal == 0
    for x, y in e.CARDS:
        assert sum(e.joint(PAIR, x, y)) == pytest.approx(1, abs=1e-12)


def test_a_noisy_pair_beats_the_plans_from_71_percent_on():
    limit = 1 / math.sqrt(2)
    assert round(100 * limit) == 71 and round(100 * limit, 1) == 70.7
    assert e.figures(replace(PAIR, purity=limit)).win == pytest.approx(0.75, abs=1e-12)
    assert e.figures(replace(PAIR, purity=0.70)).win < 0.75 < e.figures(replace(PAIR, purity=0.71)).win
    assert e.figures(replace(PAIR, purity=0.0)).win == pytest.approx(0.5, abs=1e-12)
    # The dial's law with noise, and the win share with it.
    for purity in (0.0, 0.4, 1.0):
        f = e.figures(replace(PAIR, purity=purity))
        assert f.wins[0] == pytest.approx(e.same_chance(22.5, purity), abs=1e-12)
        assert f.win == pytest.approx(0.5 + purity / math.sqrt(8), abs=1e-12)


def test_the_rounds_it_takes_to_tell_the_pair_from_a_plan():
    assert e.figures(PAIR).tell == 158
    # At 158 rounds three standard errors of the best plan are the lead.
    error = math.sqrt(0.75 * 0.25 / 158)
    assert 3 * error < BEST - 0.75 < 3 * math.sqrt(0.75 * 0.25 / 157)
    assert e.figures(replace(PAIR, purity=0.70)).tell is None
    # Ten rounds in a row won is no proof: a plan does it once in eighteen.
    assert round(1 / e.luck(10, 10)) == 18


def test_the_first_rounds_of_the_page():
    plan, pair = e.tally(PLAN, SEED, 1000), e.tally(PAIR, SEED, 1000)
    assert (plan.running[-1], pair.running[-1]) == (748, 865)
    assert plan.won == (276, 251, 221, 0) and plan.played == pair.played == (276, 251, 221, 252)
    assert plan.left_heads == 1000 and abs(pair.left_heads - 500) < 48 and abs(pair.right_heads - 500) < 48
    assert e.luck(748, 1000) > 0.5 and e.luck(865, 1000) < 1e-15


def test_many_rounds_come_out_as_the_chances_say():
    for game in (PLAN, PAIR, replace(PAIR, purity=0.5), turned(10, 80, -30, 60)):
        f = e.figures(game)
        t = e.tally(game, 7, e.MOST_ROUNDS)
        assert sum(t.played) == e.MOST_ROUNDS and sum(t.won) == t.running[-1]
        for won, played, chance in zip(t.won, t.played, f.wins, strict=True):
            assert won / played == pytest.approx(chance, abs=4 * math.sqrt(0.25 / played))
    # One round is the tally's.
    first = [e.round_at(PAIR, SEED, i) for i in range(50)]
    assert [sum(r.won for r in first[: i + 1]) for i in range(50)] == list(e.tally(PAIR, SEED, 50).running)
    assert all(r.won == ((r.left_coin == r.right_coin) != (r.left_card == r.right_card == 1)) for r in first)


def test_luck_is_the_binomials_tail():
    for won, rounds in ((0, 0), (0, 5), (3, 4), (196, 245), (40, 40)):
        exact = sum(math.comb(rounds, k) * 0.75**k * 0.25 ** (rounds - k) for k in range(won, rounds + 1))
        assert e.luck(won, rounds) == pytest.approx(exact, rel=1e-9)
    assert e.luck(10_000, 10_000) == pytest.approx(0, abs=1e-300)


def test_the_two_laboratories():
    assert e.DELFT_WON / e.DELFT_ROUNDS == 0.8
    assert round(100 * e.luck(e.DELFT_WON, e.DELFT_ROUNDS), 1) == 3.9
    # Their S from the counts, 2.40, beside the 2.42 of the four separate averages.
    assert pytest.approx(2.4) == 8 * (e.DELFT_WON / e.DELFT_ROUNDS - 0.5)
    delft, zurich = e.lab_win("delft"), e.lab_win("zurich")
    assert (round(100 * delft[0], 1), round(100 * delft[1], 1)) == (80.2, 2.5)
    assert (round(100 * zurich[0], 2), round(100 * zurich[1], 2)) == (75.93, 0.04)
    assert zurich[0] - 0.75 > 22 * zurich[1]
    assert e.LABS["delft"].metres == 1280 and e.LABS["zurich"].metres == 30
    assert e.LABS["delft"].s == 2.42 and e.LABS["zurich"].s == 2.0747


def test_it_refuses_what_is_no_game():
    for bad in (
        replace(PLAN, partners="phone"),
        replace(PLAN, plan="HHH"),
        replace(PAIR, left_star_deg=91.0),
        replace(PAIR, right_star_deg=math.nan),
        replace(PAIR, purity=1.1),
    ):
        with pytest.raises(ValueError):
            e.figures(bad)
    with pytest.raises(ValueError):
        e.joint(PAIR, 0, 2)
    with pytest.raises(ValueError):
        e.plan_wins("XXXX")
    with pytest.raises(ValueError):
        e.note_same(91)
    with pytest.raises(ValueError):
        e.lab_win("geneva")
    with pytest.raises(ValueError):
        e.round_at(PAIR, SEED, e.MOST_ROUNDS)
    for seed, rounds in ((-1, 1), (SEED, e.MOST_ROUNDS + 1), (SEED, True)):
        with pytest.raises(ValueError):
            e.tally(PAIR, seed, rounds)
    with pytest.raises(ValueError):
        e.luck(5, 4)


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("entangled")}
    assert list(got) == ["plan", "pair", "sum", "delft", "noise", "silent"]
    assert [key for key, r in got.items() if r.derived] == ["silent"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert round(got["pair"].expected, 4) == 0.8536 and round(got["sum"].expected, 4) == 2.8284
    assert round(got["delft"].measured, 4) == 0.0391
    game = replace(PAIR, purity=float(got["delft"].setting["purity"]))
    assert e.tally(game, int(got["delft"].setting["seed"]), 245).running[-1] == 196
    assert round(e.figures(game).s, 2) == 2.42 and round(100 * e.figures(game).win) == 80
    # With the right partner's star at 70°, 22.5° too, the game is lost more often; the left coin stays fair.
    assert got["silent"].setting["right_star_deg"] == 70.0
