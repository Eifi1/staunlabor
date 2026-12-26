"""A few long links, and everyone is near: the engine against the counting its page states.

Every figure in the page's sentences is asserted here: the first town's 12.9 handshakes that ten moved links bring to 6.1 while
the circles of acquaintances fall only from 50 to 45 %; the ring that grows fivefold; the estimate for the whole world; and what
the page quotes of the letters of 1969 and of Facebook, as the sources have it.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import small_world as e
from staunlabor.domain.experiments import smallworld_curve as curve
from staunlabor.domain.experiments import smallworld_measure as measure
from staunlabor.domain.experiments import smallworld_moves as moves
from staunlabor.domain.experiments import smallworld_town as town

pytestmark = pytest.mark.unit

PAGE = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/smallworld"


def net(people: int, friends: int, moved: int) -> e.Net:
    return measure(town(people, moves(people, friends, PAGE.seed), moved))


def words() -> dict:
    text = (LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["smallworld"]


def test_ten_moved_links_halve_the_way_and_leave_the_circles_nearly_whole():
    start, some, all_ = (net(PAGE.people, PAGE.friends, moved) for moved in (0, 10, 200))
    assert (round(start.mean, 1), start.farthest, start.clique) == (12.9, 25, 0.5)
    assert (round(some.mean, 1), round(100 * some.clique)) == (6.1, 45)
    assert (round(all_.mean, 1), round(100 * all_.clique)) == (3.5, 3)
    assert some.mean < start.mean / 2
    answer = words()["sweet"]["few"]
    assert all(figure in answer for figure in ("12.9", "6.1", "50%", "45%", "3.5", "3%", "200"))


def test_the_first_link_shortens_the_way_to_the_person_across_from_25_to_17():
    plan = moves(PAGE.people, PAGE.friends, PAGE.seed)
    ways = [len(e.way(town(PAGE.people, plan, moved), 0, PAGE.other)) - 1 for moved in (0, 1, 2, 10)]
    assert ways == [25, 17, 11, 6]
    assert all(figure in words()["sweet"]["one"] for figure in ("25", "17", "11"))


def test_a_ring_of_five_times_the_people_is_five_times_as_wide_but_links_at_random_hardly_notice():
    ring, large = net(100, 4, 0).mean, net(500, 4, 0).mean
    mixed, large_mixed = net(100, 4, 200).mean, net(500, 4, 1000).mean
    assert (round(ring, 1), round(large, 1)) == (12.9, 62.9)
    assert (round(mixed, 1), round(large_mixed, 1)) == (3.5, 4.8)
    assert all(figure in words()["model"]["size"] for figure in ("12.9", "62.9", "3.5", "4.8"))


def test_the_world_would_be_40_million_handshakes_round_as_a_ring_and_five_at_random():
    assert e.ring_rule(e.WORLD, e.WORLD_FRIENDS) == 40_000_000
    assert e.random_rule(e.WORLD, e.WORLD_FRIENDS) == pytest.approx(4.95, abs=0.005)
    assert e.WORLD_FRIENDS**5 == 10_000_000_000 > e.WORLD


def test_the_letters_are_the_64_of_the_paper():
    assert sum(e.CHAINS) == 64
    assert e.letters() == pytest.approx(5.156, abs=1e-3)
    # 5.2 people in between are 6.2 handshakes; 64 of 217 sent on are 29 %.
    assert round(100 * 64 / 217) == 29
    told = words()["sweet"]["letters"]
    assert all(figure in told for figure in ("296", "217", "64", "5.2", "6.2"))


def test_facebook_s_mean_way_is_quoted_as_its_paper_has_it():
    # Backstrom and others, "Four Degrees of Separation" (2012): "≈ 721 million users"; "The average distance we observe is 4.74,
    # corresponding to 3.74 intermediaries".
    told = words()["sweet"]["facebook"]
    assert all(figure in told for figure in ("721 million", "4.74"))


def test_the_film_actors_are_quoted_as_the_paper_of_1998_has_them():
    # Watts and Strogatz 1998, table 1: "Film actors 3.65 2.99 0.79 0.00027", n = 225,226.
    told = words()["model"]["real"]
    assert all(figure in told for figure in ("225,226", "3.65", "2.99", "79%", "0.027%"))


@pytest.mark.parametrize("people", e.PEOPLE)
@pytest.mark.parametrize("friends", e.FRIENDS)
def test_a_town_keeps_its_links_and_everyone_keeps_half_of_theirs(people: int, friends: int):
    plan = moves(people, friends, 7)
    links = people * friends // 2
    assert len(plan) == links
    for moved in (0, 1, links // 3, links):
        known = town(people, plan, moved)
        assert sum(map(len, known)) == 2 * links
        assert min(map(len, known)) >= friends // 2
        for a, row in enumerate(known):
            assert a not in row and len(set(row)) == len(row)
            assert all(a in known[b] for b in row)


def test_a_way_is_as_long_as_the_handshakes_and_goes_from_acquaintance_to_acquaintance():
    known = town(100, moves(100, 4, 3), 30)
    far = e.handshakes(known, 0)
    for end in range(1, 100):
        path = e.way(known, 0, end)
        assert (path[0], path[-1], len(path) - 1) == (0, end, far[end])
        assert all(b in known[a] for a, b in itertools.pairwise(path))


def test_two_circles_without_a_link_between_them_count_as_apart():
    triangles = [[1, 2], [0, 2], [0, 1], [4, 5], [3, 5], [3, 4]]
    assert measure(triangles) == e.Net(mean=1.0, farthest=1, clique=1.0, apart=9)
    assert e.way(triangles, 0, 4) == []
    assert e.handshakes(triangles, 0) == [0, 1, 1, -1, -1, -1]


def test_the_curve_runs_from_the_ring_to_all_links_moved():
    plan = moves(20, 6, 5)
    rows = curve(20, plan)
    assert [moved for moved, _, _ in rows] == [0, 1, 2, 3, 4, 6, 9, 13, 19, 28, 42, 60]
    assert rows[0][1:] == (measure(town(20, plan, 0)).mean, pytest.approx(0.6))


def test_what_the_page_does_not_offer_is_refused():
    for people, friends in ((50, 4), (100, 5), (100, 0)):
        with pytest.raises(ValueError, match="acquaintances"):
            moves(people, friends, 1)
    plan = moves(20, 4, 1)
    for moved in (-1, 41):
        with pytest.raises(ValueError, match="links moved"):
            town(20, plan, moved)


def test_the_check_cases_hold():
    found = {result.key: result for result in results("smallworld")}
    assert set(found) == {"sketch", "ring", "clique", "cubed", "random", "letters"}
    assert all(result.deviation <= result.tolerance for result in found.values())
    # What the cases' own words say of the page's side.
    assert round(found["sketch"].measured, 3) == 2.895
    assert round(found["ring"].measured, 2) == 25.45
    assert round(found["cubed"].expected, 3) == 0.486
    assert round(found["cubed"].measured, 3) == 0.491
    assert round(found["random"].measured, 2) == 2.94
    assert math.isclose(found["random"].expected, 2.699, abs_tol=5e-4)
