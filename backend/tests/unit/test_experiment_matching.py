"""Who goes with whom: who would rather have each other; the round of asking against all
placings tried one by one, whoever asks; the paper's examples and the Nobel committee's;
the most asks and rounds; what comes out for a hundred; the four room-mates; the refusals;
the checks and the figures the page's words name."""

from __future__ import annotations

from functools import cache
from itertools import permutations, product
from math import factorial, log

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import stable_matching as m

START = m.drawn(m.Task().n, m.Task().seed)
MANY = [m.drawn(n, seed) for n in range(m.LEAST, m.MOST + 1) for seed in range(40)] + list(m.EXAMPLES.values())

crowd = cache(m.crowd)


def _placing(wishes: m.Wishes, side: str) -> m.Placing:
    return m.placing_of(side, m.to_the_end(wishes, side))


def _mean(values: tuple[int, ...]) -> float:
    return sum(values) / len(values)


# ── who would rather have each other ─────────────────────────────────────────


def test_two_would_rather_if_each_stands_higher_on_the_others_list_than_the_one_they_have() -> None:
    wishes = m.EXAMPLES["three"]
    # Every firm has its first wish and will not move, though every apprentice has the last.
    assert m.rather(wishes, (2, 0, 1)) == ()
    for placing in permutations(range(3)):
        by_hand = tuple(
            (a, f)
            for a in range(3)
            for f in wishes.apprentices[a]
            if wishes.apprentices[a].index(f) < wishes.apprentices[a].index(placing[a])
            and wishes.firms[f].index(a) < wishes.firms[f].index(placing.index(f))
        )
        assert m.rather(wishes, placing) == by_hand


def test_whoever_has_no_place_yet_does_not_count() -> None:
    assert m.rather(START, (m.NOBODY,) * 5) == ()
    for firm in range(5):
        assert m.rather(START, (firm, *(m.NOBODY,) * 4)) == ()


def test_the_page_opens_with_five_apprentices_and_three_stable_placings_of_120() -> None:
    assert (m.Task().n, m.Task().ask) == (5, "apprentices")
    assert len(m.stable(START)) == 3 and factorial(5) == 120 and factorial(6) == 720


# ── the round of asking ──────────────────────────────────────────────────────


@pytest.mark.parametrize("side", m.SIDES)
def test_the_round_always_ends_stable_with_the_best_for_the_askers_and_the_worst_for_the_asked(side: str) -> None:
    mine, theirs = (0, 1) if side == "apprentices" else (1, 0)
    for wishes in MANY:
        all_stable = m.stable(wishes)
        placing = _placing(wishes, side)
        assert placing in all_stable
        found = m.places(wishes, placing)
        every = [m.places(wishes, p) for p in all_stable]
        for one in range(len(placing)):
            assert found[mine][one] == min(p[mine][one] for p in every)
            assert found[theirs][one] == max(p[theirs][one] for p in every)


@pytest.mark.parametrize("side", m.SIDES)
def test_an_asker_has_asked_as_many_as_the_partners_place_says_and_a_no_stays_a_no(side: str) -> None:
    for wishes in MANY:
        asking = m.begin(len(wishes.firms))
        while now := m.asks(wishes, side, asking):
            after = m.answered(wishes, side, asking)
            theirs = wishes.firms if side == "apprentices" else wishes.apprentices
            for one, (old, new) in enumerate(zip(asking.kept, after.kept, strict=True)):
                # Whoever was asked once is never without anybody again, and only betters the lot.
                assert old == m.NOBODY or theirs[one].index(new) <= theirs[one].index(old)
            assert after.asked == asking.asked + len(now) and after.rounds == asking.rounds + 1
            asking = after
        places = m.places(wishes, m.placing_of(side, asking))[0 if side == "apprentices" else 1]
        assert sum(places) == asking.asked and tuple(r + 1 for r in asking.refused) == places
        n = len(wishes.firms)
        assert asking.asked <= m.most_asks(n) and asking.rounds <= m.most_rounds(n)
        assert m.answered(wishes, side, asking) == asking


def test_both_sides_get_the_same_placing_only_when_there_is_one_stable_placing() -> None:
    for wishes in MANY:
        assert (_placing(wishes, "apprentices") == _placing(wishes, "firms")) == (len(m.stable(wishes)) == 1)


def test_about_half_of_all_drawings_of_five_have_only_one_stable_placing() -> None:
    lone = sum(len(m.stable(m.drawn(5, seed))) == 1 for seed in range(1000)) / 1000
    assert 0.45 < lone < 0.55


def test_who_asks_decides_on_the_page_as_it_opens() -> None:
    ends = {side: m.to_the_end(START, side) for side in m.SIDES}
    assert (ends["apprentices"].rounds, ends["apprentices"].asked) == (4, 8)
    assert (ends["firms"].rounds, ends["firms"].asked) == (2, 7)
    means = {side: [_mean(p) for p in m.places(START, m.placing_of(side, ends[side]))] for side in m.SIDES}
    assert means == {"apprentices": [1.6, 3.4], "firms": [3.6, 1.4]}


# ── the sources' examples ────────────────────────────────────────────────────


def test_the_papers_three_have_three_stable_placings_all_first_all_second_all_third() -> None:
    wishes = m.EXAMPLES["three"]
    assert sorted(m.places(wishes, p) for p in m.stable(wishes)) == [
        ((1, 1, 1), (3, 3, 3)),
        ((2, 2, 2), (2, 2, 2)),
        ((3, 3, 3), (1, 1, 1)),
    ]


def test_the_papers_four_have_one_stable_placing_the_circled_one_without_a_first_wish() -> None:
    wishes = m.EXAMPLES["four"]
    assert m.stable(wishes) == ((2, 3, 0, 1),)
    assert m.places(wishes, (2, 3, 0, 1)) == ((3, 2, 2, 2), (2, 2, 2, 2))


def test_the_most_rounds_and_asks_are_reached() -> None:
    ten, slowest = (m.to_the_end(m.EXAMPLES[key], "apprentices") for key in ("ten", "slowest"))
    assert (ten.rounds, ten.asked) == (m.most_rounds(4), m.most_asks(4)) == (10, 13)
    assert (slowest.rounds, slowest.asked) == (m.most_rounds(5), m.most_asks(5)) == (17, 21)
    assert _mean(m.places(m.EXAMPLES["slowest"], _placing(m.EXAMPLES["slowest"], "firms"))[1]) == 1
    # The first round takes n asks, every later one at least one.
    assert all(m.most_rounds(n) == 1 + m.most_asks(n) - n for n in range(2, 100))


def test_the_nobel_committees_doctors_end_as_its_picture_says() -> None:
    wishes = m.EXAMPLES["doctors"]
    assert _placing(wishes, "apprentices") == (0, 1, 2) and _placing(wishes, "firms") == (0, 2, 1)
    end = m.to_the_end(wishes, "apprentices")
    assert (end.rounds, end.asked) == (2, 5)
    assert m.asks(wishes, "apprentices", m.begin(3)) == ((0, 0), (1, 0), (2, 0))


def test_of_four_room_mates_nobody_may_find_a_stable_answer() -> None:
    """Gale and Shapley's example 3: one group that pairs up within itself. The fourth's list
    does not matter."""
    for last in permutations((0, 1, 2)):
        lists = ((1, 2, 3), (2, 0, 3), (0, 1, 3), last)
        for pairs in (((0, 1), (2, 3)), ((0, 2), (1, 3)), ((0, 3), (1, 2))):
            mate = dict([*pairs, *((b, a) for a, b in pairs)])
            better = [
                (a, b)
                for a, b in product(range(4), repeat=2)
                if a < b and lists[a].index(b) < lists[a].index(mate[a]) and lists[b].index(a) < lists[b].index(mate[b])
            ]
            assert better


# ── many of them ─────────────────────────────────────────────────────────────


def test_one_after_the_other_ends_as_by_rounds() -> None:
    for seed in range(30):
        wishes = m.drawn(6, seed)
        apprentices, firms = m.places(wishes, _placing(wishes, "apprentices"))
        assert m.crowd(6, 1, seed) == pytest.approx((_mean(apprentices), _mean(firms)))


def test_among_a_hundred_the_askers_get_about_the_fifth_wish_the_asked_about_the_twentieth() -> None:
    crowds = {n: crowd(n) for n in m.CROWDS}
    assert [round(value, 1) for value in crowds[100]] == [5.0, 20.1]
    assert round(crowds[100][0], 2) == 4.96 and m.CROWD_RUNS == 60
    assert [round(value, 1) for value in crowds[10]] == [2.3, 3.8]
    askers, asked = zip(*crowds.values(), strict=True)
    assert list(askers) == sorted(askers) and list(asked) == sorted(asked)
    assert all(asks < waits for asks, waits in crowds.values())


def test_the_askers_mean_place_keeps_to_wilsons_bound_and_grows_as_the_logarithm() -> None:
    harmonic = {n: sum(1 / k for k in range(1, n + 1)) for n in (*m.CROWDS, 100)}
    assert round(harmonic[100], 2) == 5.19
    for n in m.CROWDS:
        # Sixty drawings scatter a little; the bound is on the average of all.
        assert 0.75 * harmonic[n] < crowd(n)[0] < 1.03 * harmonic[n]
    assert crowd(100)[0] == pytest.approx(log(100), rel=0.1)


# ── the refusals and the checks ──────────────────────────────────────────────


def test_the_engine_refuses_what_the_page_does_not_offer() -> None:
    for n in (1, 7):
        with pytest.raises(ValueError, match="2 to 6 apprentices"):
            m.drawn(n, 1)
    for seed in (-1, 2**32):
        with pytest.raises(ValueError, match="32 bits"):
            m.Task(seed=seed)
    with pytest.raises(ValueError, match="those who ask"):
        m.Task(ask="schools")
    with pytest.raises(ValueError, match="2 to 6 apprentices"):
        m.Wishes(((0, 1), (1, 0)), ((0, 1),))
    with pytest.raises(ValueError, match="everyone of the other side once"):
        m.Wishes(((0, 1), (1, 1)), ((0, 1), (1, 0)))
    for placing in ((0, 0, 1, 2, 3), (0, 1, 2, 3), (0, 1, 2, 3, 5)):
        with pytest.raises(ValueError, match="a firm of their own or none"):
            m.rather(START, placing)
    with pytest.raises(ValueError, match="at least once"):
        m.crowd(5, 0)


def test_the_checks_hold_exactly() -> None:
    results = {r.key: (r.expected, r.measured) for r in checks.results("matching")}
    assert results == {
        "three": (3, 3),
        "turned": (3, 3),
        "four": (9, 9),
        "doctors": (5, 5),
        "ten": (10, 10),
        "slowest": (21, 21),
    }
