"""Seven bridges, one walk: the numbers of bridges and Euler's rule against every walk
tried out; Königsberg's seven, one more and one fewer, and what is bridged today; Euler's
example of fifteen and the walk he gives; the house and the star; Hierholzer's walk; the
fewest bridges to cross twice, against every choice of them; the refusals, the checks and
the figures the page's words name."""

from __future__ import annotations

import random
from itertools import combinations, pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import euler_bridges as e

ALTSTADT, KNEIPHOF, VORSTADT, LOMSE = range(4)
KAISERBRUECKE = 7
OLD, TODAY, HOUSE, STAR, EULER = (e.net_of(name) for name in ("old", "today", "house", "star", "euler"))
#: Euler, §15: "Indeed, the walk can be done thus". The places are capitals, the bridges small letters.
HIS_WALK = "EaFbBcFdAeFfCgAhCiDkAmEnApBqElD"


def _drawn(count: int = 200) -> list[e.Net]:
    """Nets drawn at random, some in parts, of up to nine bridges."""
    chance = random.Random(1736)
    nets = []
    for _ in range(count):
        name = chance.choice(["old", "house", "own"])
        sites = range(len(e.SITES[name]))
        nets.append(e.net_of(name, sorted(chance.sample(sites, chance.randint(1, 9)))))
    return nets


def _places(net: e.Net, walk: e.Walk) -> list[int]:
    """The places a walk passes; fails where a bridge does not begin at the last one."""
    places = [walk.start]
    for bridge in walk.bridges:
        assert places[-1] in net.bridges[bridge]
        places.append(sum(net.bridges[bridge]) - places[-1])
    return places


def _tried(net: e.Net) -> tuple[list[int], list[int]]:
    """Every walk gone through one by one: how many are complete by start, and how many end after how many bridges."""
    full, ends = [0] * net.places, [0] * (len(net.bridges) + 1)

    def on(start: int, place: int, used: frozenset[int]) -> None:
        nexts = [k for k, bridge in enumerate(net.bridges) if k not in used and place in bridge]
        for k in nexts:
            on(start, sum(net.bridges[k]) - place, used | {k})
        if not nexts:
            ends[len(used)] += 1
            full[start] += len(used) == len(net.bridges)

    for start in range(net.places):
        on(start, start, frozenset())
    return full, ends


# ── the numbers of bridges and the rule ──────────────────────────────────────


def test_the_page_opens_with_koenigsberg_whose_places_have_3_5_3_and_3_bridges() -> None:
    assert e.Task() == e.Task(net="old")
    assert e.counts(OLD) == (3, 5, 3, 3) and e.odd(OLD) == (ALTSTADT, KNEIPHOF, VORSTADT, LOMSE)
    assert len(OLD.bridges) == 7 and sum(e.counts(OLD)) == 14
    assert e.starts(OLD) == () and e.letters(OLD) == 9 > 7 + 1


def test_the_rule_says_of_every_net_what_trying_all_walks_says() -> None:
    kinds = set()
    for net in (OLD, TODAY, HOUSE, *_drawn()):
        full, ends = _tried(net)
        assert e.ways(net) == tuple(full) and e.attempts(net) == tuple(ends)
        assert e.starts(net) == tuple(place for place, count in enumerate(full) if count)
        kinds.add((e.pieces(net) == 1, len(e.odd(net))))
    # Round trips, walks from one to the other, four odd places and six; joined and in parts.
    assert kinds >= {(True, 0), (True, 2), (True, 4), (False, 2), (False, 4)}


def test_the_counts_add_up_to_twice_the_bridges_and_eulers_sum_to_e_and_half_the_odd_places() -> None:
    for net in (OLD, TODAY, HOUSE, STAR, EULER, *_drawn()):
        bridges, odd = len(net.bridges), len(e.odd(net))
        assert sum(e.counts(net)) == 2 * bridges and odd % 2 == 0
        assert e.letters(net) == bridges + odd // 2


def test_one_bridge_more_or_fewer_makes_a_walk_wherever_it_is() -> None:
    for gone in range(7):
        assert len(e.starts(e.net_of("old", [site for site in range(7) if site != gone]))) == 2
    for pair in combinations(range(4), 2):
        more = e.Net(4, (*OLD.bridges, pair))
        assert e.starts(more) == tuple(place for place in range(4) if place not in pair)


def test_with_the_kaiserbruecke_one_walks_from_the_altstadt_to_the_kneiphof_or_back() -> None:
    eight = e.net_of("old", [*e.START["old"], KAISERBRUECKE])
    assert e.SITES["old"][KAISERBRUECKE] == (VORSTADT, LOMSE)
    assert e.starts(eight) == (ALTSTADT, KNEIPHOF)
    assert _places(eight, e.route(eight, ALTSTADT))[-1] == KNEIPHOF


def test_five_of_the_seven_sites_are_bridged_today_and_a_walk_goes_from_island_to_island() -> None:
    assert len(set(e.START["today"]) & set(e.START["old"])) == 5 == len(TODAY.bridges)
    # The Schmiede- and the Köttelbrücke, both to the Kneiphof, are gone.
    assert [e.SITES["old"][site] for site in (1, 3)] == [(ALTSTADT, KNEIPHOF), (KNEIPHOF, VORSTADT)]
    assert set(e.START["old"]) - set(e.START["today"]) == {1, 3}
    assert e.counts(TODAY) == (2, 3, 2, 3) and e.starts(TODAY) == (KNEIPHOF, LOMSE)
    assert e.ways(TODAY) == (0, 6, 0, 6)


def test_bridges_that_do_not_hang_together_have_no_walk_though_every_place_is_even() -> None:
    apart = e.net_of("own", [0, 1, 28, 29])
    assert e.odd(apart) == () and e.pieces(apart) == 2 and e.starts(apart) == ()
    empty = e.net_of("own")
    assert e.pieces(empty) == 0 and e.starts(empty) == () and e.letters(empty) == 0


# ── trying every walk ────────────────────────────────────────────────────────


def test_of_the_372_walks_through_koenigsberg_256_cross_six_bridges_and_none_seven() -> None:
    assert e.attempts(OLD) == (0, 0, 0, 4, 24, 88, 256, 0) and sum(e.attempts(OLD)) == 372
    # The overview's walk is one of the 256: the Honigbrücke is left over.
    overview = e.Walk(ALTSTADT, (0, 1, 5, 6, 2, 3))
    last = _places(OLD, overview)[-1]
    assert all(last not in bridge for k, bridge in enumerate(OLD.bridges) if k not in overview.bridges)
    assert set(range(7)) - set(overview.bridges) == {4} and OLD.bridges[4] == (KNEIPHOF, LOMSE)


def test_eulers_example_has_six_places_and_the_bridges_of_the_walk_he_gives() -> None:
    letters, small = HIS_WALK[::2], HIS_WALK[1::2]
    pairs = sorted(tuple(sorted(("ABCDEF".index(a), "ABCDEF".index(b)))) for a, b in pairwise(letters))
    assert pairs == sorted(EULER.bridges) and len(set(small)) == 15 == len(EULER.bridges)
    assert e.counts(EULER) == (8, 4, 4, 3, 5, 6) and e.letters(EULER) == 16
    assert e.starts(EULER) == (3, 4) == tuple(sorted("ABCDEF".index(end) for end in (letters[0], letters[-1])))


def test_eulers_example_would_mean_2531770_walks_of_which_481536_succeed() -> None:
    tried = e.attempts(EULER)
    assert sum(tried) == 2_531_770 and tried[-1] == 481_536 == sum(e.ways(EULER))


def test_the_house_is_drawn_in_44_ways_from_either_lower_corner_and_lost_in_ten() -> None:
    assert e.ways(HOUSE) == (44, 44, 0, 0, 0)
    # Wikipedia (deutsch), "Haus vom Nikolaus": from one corner 44 succeed and "nur 10" are lost.
    corner = e.attempts(HOUSE)
    assert corner[-1] == 88 and _lost_from(HOUSE, 0) == 10 == _lost_from(HOUSE, 1)


def _lost_from(net: e.Net, start: int) -> int:
    lost = 0
    ways = [(start, frozenset[int]())]
    while ways:
        place, used = ways.pop()
        nexts = [k for k, bridge in enumerate(net.bridges) if k not in used and place in bridge]
        ways += [(sum(net.bridges[k]) - place, used | {k}) for k in nexts]
        lost += not nexts and len(used) < len(net.bridges)
    return lost


def test_the_star_joins_every_two_of_five_dots_and_is_walked_from_any() -> None:
    assert sorted(STAR.bridges) == list(combinations(range(5), 2))
    assert e.starts(STAR) == (0, 1, 2, 3, 4) and e.ways(STAR) == (528,) * 5


# ── the walk ─────────────────────────────────────────────────────────────────


def test_the_walk_crosses_every_bridge_once_and_ends_where_the_rule_says() -> None:
    for net in (TODAY, HOUSE, STAR, EULER, *_drawn()):
        for start in e.starts(net):
            walk = e.route(net, start)
            places = _places(net, walk)
            assert sorted(walk.bridges) == list(range(len(net.bridges)))
            ends = e.odd(net)
            assert places[-1] == (sum(ends) - start if ends else start)


def _fewest(net: e.Net, most_odd: int) -> int:
    """The fewest bridges which, doubled, leave at most so many odd places: every choice tried."""
    for again in range(len(net.bridges) + 1):
        for chosen in combinations(net.bridges, again):
            if len(e.odd(e.Net(net.places, (*net.bridges, *chosen)))) <= most_odd:
                return again
    raise AssertionError("doubling every bridge makes every place even")


def test_no_choice_of_bridges_to_cross_twice_is_smaller_than_the_pages() -> None:
    joined = [net for net in (OLD, *_drawn()) if e.pieces(net) == 1]
    assert len([net for net in joined if len(e.odd(net)) > 2]) > 30
    for net in joined:
        assert len(e.twice(net)) == _fewest(net, 2)
        assert len(e.twice(net, round_trip=True)) == _fewest(net, 0)
        half = len(e.odd(net)) // 2
        assert len(e.twice(net)) >= half - 1 and len(e.twice(net, round_trip=True)) >= half
        walk = e.shortest(net)
        _places(net, walk)
        assert sorted(walk.bridges) == sorted([*range(len(net.bridges)), *e.twice(net)])


def test_in_koenigsberg_one_bridge_twice_does_for_a_walk_and_two_for_a_round_trip() -> None:
    assert len(e.twice(OLD)) == 1 and len(e.twice(OLD, round_trip=True)) == 2
    walk = e.shortest(OLD)
    assert len(walk.bridges) == 8 and all(a != b for a, b in pairwise(walk.bridges))


# ── the refusals and the checks ──────────────────────────────────────────────


def test_a_page_holds_six_places_and_sixteen_bridges() -> None:
    assert (max(e.PLACES.values()), e.MOST_PLACES, e.MOST_BRIDGES) == (6, 6, 16)
    assert e.net_of("own", range(16)).places == 6
    with pytest.raises(ValueError, match="at most 16 bridges"):
        e.net_of("own", range(17))


def test_the_engine_refuses_what_the_page_does_not_offer() -> None:
    with pytest.raises(ValueError, match="the nets are old, today"):
        e.Task("ring")
    for built in ([10], [-1], [3, 3]):
        with pytest.raises(ValueError, match="a site of its own"):
            e.net_of("old", built)
    for places in (1, 7):
        with pytest.raises(ValueError, match="2 to 6 places"):
            e.Net(places, ())
    for bridge in ((1, 1), (0, 4), (-1, 2)):
        with pytest.raises(ValueError, match="joins two places"):
            e.Net(4, (bridge,))
    with pytest.raises(ValueError, match="no walk over every bridge begins here"):
        e.route(OLD, 0)
    with pytest.raises(ValueError, match="do not hang together"):
        e.twice(e.net_of("own"))


def test_the_checks_hold_exactly() -> None:
    results = {r.key: r for r in checks.results("bridges")}
    assert {key: (r.expected, r.measured) for key, r in results.items()} == {
        "letters": (9, 9),
        "fifteen": (16, 16),
        "house": (44, 44),
        "star": (2640, 2640),
        "today": (12, 12),
        "round": (9, 9),
    }
