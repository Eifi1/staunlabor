"""Which machine pays more: the engine against the mathematics its page states.

Every figure in the page's sentences is asserted here: two machines of 60 and 40 in a hundred and a hundred coins, 10
points given away with no test and with a test to the last coin, 6.6 with 3 coins each, 4.9 with the best 13, the
wrong pick then 15 %, 7 to 21 each at most a tenth more; a thousand coins, 50 each and 13.9; 55 against 50 in a
hundred, 17 each, 2.1 instead of 2.5; 90 against 10, 3 each; a hundred players of each lasting rule after 1000 and
10,000 coins; the two bounds; Villar, Bowden and Wason's trial; the exact chances against every outcome counted; UCB1
by hand; the generator; a round's machines; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bandit_figures, birthday
from staunlabor.domain.experiments import learning_bandit as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
SIXTY_FORTY = (0.6, 0.4)


@pytest.fixture(scope="module")
def lasting() -> dict[str, engine.Players]:
    """The page's hundred players of each rule, played once: three million coins take seconds."""
    return {rule: engine.players(rule, SIXTY_FORTY, PAGE.seed, engine.PLAYERS) for rule in engine.LASTING}


def _by_counting(better: Fraction, worse: Fraction, tries: int) -> Fraction:
    """The wrong pick's chance, every outcome of every coin counted."""
    total = Fraction(0)
    for coins in itertools.product((0, 1), repeat=2 * tries):
        chance = Fraction(1)
        for i, won in enumerate(coins):
            p = better if i < tries else worse
            chance *= p if won else 1 - p
        good, bad = sum(coins[:tries]), sum(coins[tries:])
        total += chance * (1 if bad > good else Fraction(1, 2) if bad == good else 0)
    return total


def test_the_page_starts_with_3_coins_each_and_6_6_points_given_away():
    assert (PAGE.chance_a, PAGE.chance_b, PAGE.coins, PAGE.tries) == (0.6, 0.4, 100, 3)
    f = bandit_figures(PAGE)
    assert f"{f.waste:.1f}" == "6.6" and f"{100 * f.wrong:.0f}" == "32"
    assert f.waste == pytest.approx(f.testing + f.picking) and f.points == pytest.approx(60 - f.waste)


def test_13_each_is_the_best_test_for_a_hundred_coins_and_7_to_21_cost_at_most_a_tenth_more():
    f = bandit_figures(replace(PAGE, tries=13))
    assert f.best_tries == 13 and f"{f.waste:.1f}" == "4.9" and f"{100 * f.wrong:.0f}" == "15"
    assert f"{f.testing:.1f} {f.picking:.1f}" == "2.6 2.3"
    waste = engine.bill(PAGE).waste
    assert [m for m, w in enumerate(waste) if w <= 1.1 * f.best_waste] == list(range(7, 22))


@pytest.mark.parametrize(("a", "b", "coins"), [(0.6, 0.4, 100), (0.55, 0.5, 1000), (0.05, 0.95, 10)])
def test_no_test_and_a_test_to_the_last_coin_give_away_the_same_as_chance(a, b, coins):
    waste = engine.bill(engine.Setup(a, b, coins, 0)).waste
    assert waste[0] == pytest.approx(abs(a - b) * coins / 2) and waste[-1] == pytest.approx(waste[0])
    assert max(waste[1:-1]) < waste[0]


def test_more_coins_and_a_smaller_difference_ask_for_a_longer_test():
    thousand = bandit_figures(engine.Setup(0.6, 0.4, 1000, 50))
    assert thousand.best_tries == 50 and f"{thousand.waste:.1f}" == "13.9"
    # The tested share falls from 26 to 10 in a hundred.
    assert 2 * 13 / 100 == 0.26 and 2 * 50 / 1000 == 0.1
    near = bandit_figures(engine.Setup(0.55, 0.5, 100, 17))
    assert near.best_tries == 17 and f"{near.waste:.1f} {near.gap * 50:.1f}" == "2.1 2.5"
    assert bandit_figures(engine.Setup(0.9, 0.1, 100, 3)).best_tries == 3


def test_the_wrong_pick_is_every_outcome_counted():
    for better, worse in ((Fraction(3, 5), Fraction(2, 5)), (Fraction(9, 10), Fraction(1, 5))):
        exact = [float(_by_counting(better, worse, m)) for m in range(6)]
        assert engine.wrong_picks(float(better), float(worse), 5) == pytest.approx(exact, rel=1e-12)


def test_every_test_coin_costs_the_same_and_the_first_reduce_the_wrong_pick_the_most():
    for a, b in ((0.6, 0.4), (0.55, 0.5), (0.9, 0.1)):
        lengths = engine.bill(engine.Setup(a, b, 100, 0))
        assert lengths.testing == pytest.approx([(a - b) * m for m in range(51)])
        saved = [x - y for x, y in itertools.pairwise(lengths.wrong)]
        assert saved == sorted(saved, reverse=True) and saved[0] == pytest.approx((a - b) / 2)


def test_two_machines_that_pay_alike_give_nothing_away():
    f = bandit_figures(engine.Setup(0.5, 0.5, 100, 20))
    assert (f.gap, f.waste, f.best_tries, f.best_waste) == (0, 0, 0, 0) and f.wrong == pytest.approx(0.5)
    assert engine.bounds((0.5, 0.5), 100) == engine.Bounds(0.0, 0.0)
    alike = engine.players("greedy", (0.5, 0.5), 1, 3, 50)
    assert set(alike.waste) == {0} and alike.stuck == 0


def test_a_hundred_players_after_ten_thousand_coins(lasting):
    after = {rule: dict(zip(engine.MARKS, p.waste, strict=True)) for rule, p in lasting.items()}
    assert {rule: f"{w[10_000]:.0f}" for rule, w in after.items()} == {"greedy": "560", "epsilon": "107", "ucb": "61"}
    assert lasting["greedy"].stuck == 0.28 and lasting["epsilon"].stuck == lasting["ucb"].stuck == 0
    # After a thousand coins the rule with one coin in ten at random is still ahead, and the known best test before both.
    assert f"{after['epsilon'][1000]:.0f} {after['ucb'][1000]:.0f}" == "17 26" and after["greedy"][1000] > 50
    assert bandit_figures(engine.Setup(0.6, 0.4, 1000, 50)).waste < after["epsilon"][1000]
    # UCB1 comes to the front between 3000 and 5000 coins.
    assert after["ucb"][3000] > after["epsilon"][3000] and after["ucb"][5000] < after["epsilon"][5000]


def test_the_random_coins_go_on_costing_while_ucb1_s_loss_flattens(lasting):
    epsilon, ucb = lasting["epsilon"].waste, lasting["ucb"].waste
    at = engine.MARKS.index(1000)
    # A random coin goes into the worse machine half the time: 0.1/2·0.2 of a point a coin, 90 over 9000 coins.
    assert epsilon[-1] - epsilon[at] == pytest.approx(90, rel=0.05)
    assert f"{ucb[-1] - ucb[at]:.0f}" == "36"


def test_the_bounds_are_23_and_369_points_and_ucb1_lies_between(lasting):
    b = engine.bounds(SIXTY_FORTY, engine.LONG_RUN)
    assert f"{b.floor:.0f} {b.ceiling:.0f}" == "23 369"
    assert b.floor < lasting["ucb"].waste[-1] < b.ceiling
    assert engine.bounds((0.4, 0.6), engine.LONG_RUN) == b


def test_ucb1_adds_the_root_of_2_ln_n_over_the_machine_s_coins():
    # 90 coins at 0.6 and 10 at 0.4: √(2·ln 100/90) = 0.320, √(2·ln 100/10) = 0.960; B is tried again.
    tally = engine.Tally(90, 10, 54, 4)
    a, b = 0.6 + math.sqrt(2 * math.log(100) / 90), 0.4 + math.sqrt(2 * math.log(100) / 10)
    assert f"{a:.2f} {b:.2f}" == "0.92 1.36"
    assert engine.pick("ucb", tally, 1) == 1 and engine.pick("greedy", tally, 1) == 0
    assert engine.pick("ucb", engine.Tally(60, 40, 36, 16), 1) == 0


def test_every_rule_tries_both_machines_first_and_the_test_rule_seven_times_each():
    for rule in engine.RULES:
        assert engine.pick(rule, engine.Tally(), 5) == 0 and engine.pick(rule, engine.Tally(1, 0, 1, 0), 5) == 1
    chances, tally, picks = engine.machines(PAGE.seed), engine.Tally(), []
    for _ in range(engine.ROUND_COINS):
        machine = engine.pick("test", tally, PAGE.seed)
        picks.append(machine)
        tally = engine.put_in(tally, machine, PAGE.seed, chances)
    assert engine.ROUND_COINS == 50 and engine.ROUND_TRIES == 7
    assert picks[:14] == [0, 1] * 7 and set(picks[14:]) == {1}
    assert (tally.coins_a, tally.coins_b, tally.points_a + tally.points_b) == (7, 43, 13)


def test_a_tie_is_tossed_and_one_coin_in_ten_goes_in_at_random():
    even = engine.Tally(5, 5, 2, 2)
    assert {engine.pick("greedy", even, seed) for seed in range(20)} == {0, 1}
    assert {engine.pick("ucb", even, seed) for seed in range(20)} == {0, 1}
    ahead = engine.Tally(5, 5, 5, 0)
    strays = sum(engine.pick("epsilon", ahead, seed) for seed in range(20_000))
    assert strays / 20_000 == pytest.approx(engine.EPSILON / 2, abs=0.005)


def test_a_round_s_machines_are_10_to_35_in_a_hundred_apart_and_either_may_be_the_better():
    rounds = [engine.machines(seed) for seed in range(5000)]
    gaps = {round(100 * abs(a - b)) for a, b in rounds}
    assert (min(gaps), max(gaps)) == (10, 35)
    assert min(min(r) for r in rounds) == 0.1 and max(max(r) for r in rounds) == 0.85
    assert 0.47 < sum(a > b for a, b in rounds) / 5000 < 0.53
    assert engine.machines(PAGE.seed) == (0.23, 0.5)


def test_the_coins_fall_by_the_site_s_generator_the_same_for_every_rule():
    # The birthday page's Mulberry32: three draws set a round's machines, the coins' come after, four for each number.
    for machine, number in itertools.product((0, 1), range(6)):
        assert engine.pays(77, machine, number, 0.5) == (birthday._draw(77, 3 + 4 * number + machine) < 0.5)
    share = sum(engine.pays(9, 0, number, 0.6) for number in range(20_000)) / 20_000
    assert share == pytest.approx(0.6, abs=0.01)


def test_the_simulated_trial_of_148_patients_as_villar_bowden_and_wason_give_it():
    assert engine.TRIAL_PATIENTS == 148
    assert [f"{100 * x:.0f}" for x in (*engine.TRIAL_FIXED, *engine.TRIAL_INDEX)] == ["50", "81", "86", "36"]


@pytest.mark.parametrize(
    "change",
    [
        {"chance_a": 0.0},
        {"chance_b": 1.0},
        {"chance_a": math.nan},
        {"coins": 8},
        {"coins": 1002},
        {"coins": 101},
        {"tries": 51},
        {"tries": -1},
        {"seed": -1},
    ],
)
def test_a_setup_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_a_rule_players_and_bounds_out_of_bounds_are_refused():
    with pytest.raises(ValueError, match="a rule is one of"):
        engine.pick("luck", engine.Tally(), 1)
    for wrong in (
        (SIXTY_FORTY, 1, 0, 100),
        (SIXTY_FORTY, 1, 1, 10_001),
        ((1.0, 0.4), 1, 1, 10),
        (SIXTY_FORTY, -1, 1, 10),
    ):
        with pytest.raises(ValueError):
            engine.players("ucb", *wrong)
    for chances, coins in (((0.0, 0.4), 10), (SIXTY_FORTY, 0)):
        with pytest.raises(ValueError):
            engine.bounds(chances, coins)
    with pytest.raises(ValueError):
        engine.machines(-1)


def test_the_checks_hold_and_give_the_figures_their_words_name():
    found = {r.key: r for r in results("bandit")}
    assert list(found) == ["pick", "ends", "best", "bound", "floor", "explorer"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["pick", "ends", "best", "explorer"]
    assert f"{100 * found['pick'].expected:.4f}" == "18.6092"
    assert f"{found['ends'].expected:.0f} {found['best'].expected:.0f}" == "10 13"
    assert f"{found['bound'].expected:.2f} {found['floor'].expected:.2f}" == "369.27 22.72"
    assert f"{found['explorer'].expected:.0f} {found['explorer'].measured:.1f}" == "100 106.7"
