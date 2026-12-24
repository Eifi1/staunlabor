"""Three counts, three winners: the counts against ballots counted one by one, the share of circles against every
possible election of a few voters, and every figure the page says."""

from __future__ import annotations

import math
from itertools import permutations, product

import pytest

from staunlabor.domain.checks import vote as checks
from staunlabor.domain.experiments import voting_paradox as e

A, B, C = 0, 1, 2
START = e.Setup()
CIRCLE = e.Setup((7, 0, 0, 7, 7, 0))
YEAR_1785 = e.Setup((30, 1, 29, 10, 10, 1))


def by_hand(votes):
    """The ballots laid out singly and read: the counts' scores, and who beats whom."""
    ballots = [order for order, n in zip(e.ORDERS, votes, strict=True) for _ in range(n)]
    firsts = [sum(b[0] == k for b in ballots) for k in range(3)]
    points = [sum(2 - b.index(k) for b in ballots) for k in range(3)]
    ahead = [[sum(b.index(x) < b.index(y) for b in ballots) for y in range(3)] for x in range(3)]
    return firsts, points, ahead


def test_the_orders_are_all_six():
    assert list(e.ORDERS) == list(permutations(range(3)))


@pytest.mark.parametrize("votes", list(product((0, 1, 3), repeat=6))[1::7])
def test_the_counts_are_those_of_ballots_read_one_by_one(votes):
    f = e.figures(e.Setup(votes))
    firsts, points, ahead = by_hand(votes)
    n = sum(votes)
    assert (f.ballots, list(f.firsts), list(f.points)) == (n, firsts, points)
    assert list(f.ahead) == [ahead[A][B], ahead[B][C], ahead[C][A]]
    # Borda's points are the ballots won in both duels.
    assert points == [sum(ahead[k][other] for other in range(3) if other != k) for k in range(3)]
    for scores, winner in ((firsts, f.by_most), (points, f.by_points)):
        best = [k for k in range(3) if scores[k] == max(scores)]
        assert winner == (best[0] if len(best) == 1 else None)
    both = [k for k in range(3) if all(2 * ahead[k][o] > n for o in range(3) if o != k)]
    assert f.champion == (both[0] if both else None)
    if f.finalists:
        one, other = f.finalists
        assert min(firsts[one], firsts[other]) > firsts[3 - one - other]
        won = {one: ahead[one][other], other: ahead[other][one]}
        assert f.by_runoff == (None if won[one] == won[other] else max(won, key=won.get))
    elif f.by_runoff is None:
        assert 2 * max(firsts) <= n and firsts.count(min(firsts)) > 1
    else:
        assert 2 * firsts[f.by_runoff] > n


def test_the_start_has_three_winners_and_a_fourth_answer_agrees_with_the_points():
    f = e.figures(START)
    assert f.ballots == 21
    assert (f.by_most, f.by_runoff, f.by_points) == (A, B, C)
    assert f.champion == C and f.finalists == (A, B)
    assert f.firsts == (8, 7, 6) and f.points == (16, 21, 26)
    # Without the lake: 13 to 8 for the town against the mountain, which had the most votes.
    assert f.ahead[2] == 13 and f.ballots - f.ahead[2] == 8


def test_a_second_place_worth_a_seventh_turns_the_start():
    f = e.figures(START)
    assert f.turns_at == pytest.approx(1 / 7)
    assert [a + b / 7 for a, b in zip(f.firsts, f.seconds, strict=True)] == pytest.approx([8, 8, 8])
    for worth, *scores in e.weighted(START):
        assert scores.index(max(scores)) == (A if worth < 1 / 7 else C)
    rows = {worth: scores for worth, *scores in e.weighted(START)}
    assert rows[0.0] == list(f.firsts)
    assert [2 * s for s in rows[0.5]] == list(f.points)


@pytest.mark.parametrize(
    ("votes", "turns"),
    [
        ((7, 0, 0, 7, 7, 0), None),  # nobody leads
        ((10, 10, 0, 1, 0, 0), None),  # led too far
        ((30, 1, 29, 10, 10, 1), 1.0),  # Condorcet: only a second place worth more than a first makes A win
    ],
)
def test_a_lead_that_no_second_place_turns(votes, turns):
    assert e.figures(e.Setup(votes)).turns_at == turns


def test_the_circle_has_no_winner_at_all():
    f = e.figures(CIRCLE)
    assert (f.by_most, f.by_runoff, f.by_points, f.champion, f.circle) == (None, None, None, None, 1)
    assert f.ahead == (14, 14, 14)
    assert e.figures(e.Setup((0, 7, 7, 0, 0, 7))).circle == -1


def test_condorcets_ballots_of_1785():
    f = e.figures(YEAR_1785)
    assert f.ballots == 81
    assert f.points == (101, 109, 33)
    assert f.by_points == f.by_most == B
    assert f.champion == f.by_runoff == A


def test_more_than_half_wins_at_once_and_a_level_place_that_decides_names_nobody():
    at_once = e.figures(e.Setup((12, 3, 0, 5, 0, 4)))
    assert at_once.finalists == () and at_once.by_runoff == A
    # 8, 5 and 5 first places: who meets the first is not settled.
    unsettled = e.figures(e.Setup((8, 0, 5, 0, 0, 5)))
    assert unsettled.finalists == () and unsettled.by_runoff is None and unsettled.by_most == A
    level = e.figures(e.Setup((5, 0, 0, 5, 1, 1)))
    assert level.finalists == (A, B) and level.by_runoff is None


@pytest.mark.parametrize("voters", [3, 5])
def test_the_share_of_circles_is_that_of_every_possible_election(voters):
    circles = 0
    for ballots in product(e.ORDERS, repeat=voters):
        ahead = [2 * sum(b.index(x) < b.index(y) for b in ballots) > voters for x, y in e.DUELS]
        circles += all(ahead) or not any(ahead)
    if voters == 3:
        assert circles == 12
    assert e.cycle_share(voters) == pytest.approx(circles / 6**voters, rel=1e-12)


def test_the_share_of_circles_grows_towards_its_limit():
    shares = [100 * e.cycle_share(n) for n in (3, 5, 11, 31, 101)]
    assert shares == sorted(shares) and shares[-1] < 100 * e.LIMIT
    assert f"{shares[0]:.1f}" == "5.6"
    assert f"{shares[-1]:.2f}" == "8.69"
    assert f"{100 * e.LIMIT:.2f}" == "8.77"
    # The same limit as Wikipedia's other form of it.
    assert math.isclose(math.asin(math.sqrt(6) / 9) / math.pi, e.LIMIT)


def test_the_drawn_elections_come_as_near_as_the_page_says():
    p = e.cycle_share(101)
    off = [100 * 1.96 * math.sqrt(p * (1 - p) / n) for n in (1000, 10_000)]
    assert [f"{o:.1f}" for o in off] == ["1.7", "0.6"]
    drawn = [e.cycles_drawn(101, batch) for batch in range(e.MOST_ELECTIONS // e.BATCH)]
    assert abs(sum(drawn[:10]) / 1000 - p) < off[0] / 100
    assert abs(sum(drawn) / 10_000 - p) < off[1] / 100


def test_575_of_the_10_000_elections_drawn_for_three_voters_go_round_in_a_circle():
    p = e.cycle_share(3)
    assert sum(e.cycles_drawn(3, batch) for batch in range(100)) == 575
    assert f"{100 * 1.96 * math.sqrt(p * (1 - p) / 10_000):.2f}" == "0.45"


def test_the_engine_refuses_what_is_no_election():
    for votes in ((1, 2, 3), (41, 0, 0, 0, 0, 0), (-1, 1, 1, 1, 1, 1)):
        with pytest.raises(ValueError, match="six orders"):
            e.Setup(votes)
    with pytest.raises(ValueError, match="at least one ballot"):
        e.Setup((0,) * 6)
    for voters in (1, 4, 103):
        for ask in (lambda n=voters: e.Setup(voters=n), lambda n=voters: e.cycle_share(n)):
            with pytest.raises(ValueError, match="odd number"):
                ask()
    for batch in (-1, 100):
        with pytest.raises(ValueError, match="10000 elections"):
            e.cycles_drawn(3, batch)


def test_what_others_counted_is_quoted_as_the_page_says_it():
    """883 elections and 0.7 % circles, Tideman and Plassmann by Wikipedia: a measured share, far under the lots'."""
    assert (e.REAL_ELECTIONS, e.REAL_CIRCLES_PCT) == (883, 0.7)
    assert 100 * e.cycle_share(3) > e.REAL_CIRCLES_PCT


def test_every_check_case_holds():
    assert [case.key for case in checks.CASES] == ["duel", "points", "three", "hundred", "worth", "drawn"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
