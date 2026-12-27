"""Friends of friends: the engine against the counting its page states.

Every figure in the page's sentences is asserted here: Feld's eight girls, his six people and his 146 girls of Marketville; the first
town, where 34 of 40 have fewer friends than their friends; and what the page quotes of Facebook, of the vaccinations and of the flu at
Harvard, as the sources have it.
"""

from __future__ import annotations

import json
from fractions import Fraction
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import friendsfriends_befriend as befriend
from staunlabor.domain.experiments import friendsfriends_circle as circle
from staunlabor.domain.experiments import friendsfriends_compare as compare
from staunlabor.domain.experiments import friendsfriends_draws as draws
from staunlabor.domain.experiments import friendsfriends_lists as lists
from staunlabor.domain.experiments import friendsfriends_tally as tally
from staunlabor.domain.experiments import friendship_paradox as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/friendsfriends"
TOWN = e.Setup(net="town")


def known_of(setup: e.Setup) -> list[list[int]]:
    return lists(circle(setup), e.PEOPLE[setup.net])


def words() -> dict:
    text = (LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["friendsfriends"]


def told(text: str, *figures: str) -> None:
    assert [figure for figure in figures if figure not in text] == []


def test_the_eight_girls_are_those_of_the_paper():
    known = known_of(e.Setup())
    betty, sue, alice, jane, dale, tina, carol, pam = range(8)
    assert known[sue] == [betty, alice, dale, pam]
    # Feld's table 1: each girl's number of friends and the mean of her friends'.
    table = {
        betty: (1, 4),
        sue: (4, 2.75),
        alice: (4, 3),
        jane: (2, 3.5),
        pam: (3, 10 / 3),
        dale: (3, 10 / 3),
        carol: (2, 2),
        tina: (1, 2),
    }
    for girl, (own, theirs) in table.items():
        assert (len(known[girl]), e.friends_mean(known, girl)) == (own, pytest.approx(theirs))
    means = compare(known)
    assert (means.mean, means.listed, round(means.each, 2)) == (2.5, 3.0, 2.99)
    assert (means.fewer, means.more, means.same, means.alone) == (5, 2, 1, 0)
    assert sum(map(len, known)) == 20
    assert sum(len(row) ** 2 for row in known) == 60
    told(words()["model"]["eight"], "20 names", "60 friends", "3.0", "2.5")
    told(words()["model"]["each"], "2.99")
    told(words()["at"]["class"], "Five of the eight", "only two")


def test_in_the_first_town_34_of_40_have_fewer_friends_than_their_friends():
    means = compare(known_of(TOWN))
    assert (means.fewer, means.more, means.same, means.alone) == (34, 5, 1, 0)
    assert (means.mean, round(means.each, 1)) == (4.0, 8.2)
    told(words()["model"]["most"], "40 people", "34", "4.0", "8.2")


def test_most_people_of_every_town_tried_have_fewer_friends_unless_friendships_fall_evenly():
    towns = [compare(known_of(e.Setup("town", 0.8, 80, seed))) for seed in range(200)]
    assert min(town.fewer for town in towns) == 25
    even = [compare(known_of(e.Setup("town", 0.0, 160, seed))) for seed in range(200)]
    assert min(town.fewer - town.more for town in even) == 0


def test_six_people_of_whom_four_have_more_friends_than_their_friends():
    known = known_of(e.Setup("six"))
    means = compare(known)
    assert (means.more, means.fewer) == (4, 2)
    assert sorted(map(len, known)) == [2, 2, 3, 3, 3, 3]
    assert round(e.friends_mean(known, 1), 2) == 2.67
    told(words()["model"]["exception"], "six people", "four")


def test_the_star_is_the_paper_s_wheel_of_ten():
    means = compare(known_of(e.Setup("star")))
    assert (means.mean, means.listed, means.each) == (1.8, 5.0, pytest.approx(8.2))
    assert means.spread**2 == pytest.approx(5.76)


def test_marketville_is_the_paper_s_figure():
    mean, listed, _ = tally(e.MARKETVILLE)
    names = [k * n for k, n in enumerate(e.MARKETVILLE, 1)]
    assert (sum(e.MARKETVILLE), sum(names)) == (146, 388)
    # Figure 3b's bars are each name's friends added up.
    assert [k * n for k, n in enumerate(names, 1)] == [29, 212, 234, 320, 350, 108, 49]
    assert (round(mean, 1), round(listed, 1)) == (2.7, 3.4)
    # Those with four friends or more: of the girls, and of the names on the lists.
    assert (round(100 * sum(e.MARKETVILLE[3:]) / 146), round(100 * sum(names[3:]) / 388)) == (26, 45)
    # "Of the 146 girls who have any mutual friends, 80 have fewer … 41 have more; 25 have the same".
    assert 80 + 41 + 25 == 146
    told(words()["sweet"]["marketville"], "1961", "26%", "45%", "2.7", "3.4", "80 girls", "41", "25")
    told(words()["sweet"]["caption"], "146 girls", "1991")


def test_what_others_measured_is_quoted_as_the_sources_have_it():
    # Ugander and others, arXiv:1111.4503: "721 million active users", "May 2011"; "83.6% of users have less friends than the median
    # friend count of their friends"; "92.7% of users have less friends than the average friend count of their friends".
    told(words()["sweet"]["facebook"], "May 2011", "721 million", "92.7%", "83.6%", "middle one")
    # Christakis and Fowler, PLoS ONE 5, e12948: "744 students"; "14.7 days forward in time (95% C.I. 11.7–17.6)"; "self-reported flu
    # symptoms (3.2 days, 95% C.I. 2.2–4.3)".
    told(words()["sweet"]["flu"], "744", "late 2009", "estimated 14.7 days", "3.2 days")
    # Cohen, Havlin and ben-Avraham, Phys. Rev. Lett. 91, 247901 (2003).
    told(words()["sweet"]["use"], "2003")
    # Feld 1991, p. 1465: "those with 40 friends show up in each of 40 individual friendship networks".
    told(words()["sweet"]["answer"], "40 friends", "40 lists")


@pytest.mark.parametrize("uneven", [0.0, 0.5, 1.0])
@pytest.mark.parametrize("links", [40, 97, 160])
def test_a_town_has_its_friendships_once_each_and_nobody_without_a_friend(uneven: float, links: int):
    made = circle(e.Setup("town", uneven, links, 7))
    assert len({frozenset(link) for link in made}) == len(made) == links
    assert all(a != b for a, b in made)
    assert min(map(len, lists(made, 40))) >= 1


@pytest.mark.parametrize(
    "setup", [e.Setup(net) for net in e.PEOPLE] + [e.Setup("town", 0.0, 40, 3), e.Setup("town", 1.0, 160, 4)]
)
def test_both_means_over_friends_follow_the_page_s_formulas_and_never_fall_below_the_ordinary_one(setup: e.Setup):
    links = circle(setup)
    known = lists(links, e.PEOPLE[setup.net])
    means = compare(known)
    assert means.listed == pytest.approx(means.mean + means.spread**2 / means.mean)
    pairs = [Fraction(len(known[a]), len(known[b])) for a, b in links]
    assert min(pair + 1 / pair for pair in pairs) >= 2
    assert means.each == pytest.approx(float(sum(pair + 1 / pair for pair in pairs) / len(known)))
    assert means.listed >= means.mean
    assert means.each >= means.mean


def test_if_all_have_as_many_friends_the_means_agree():
    ring = lists([(i, (i + 1) % 5) for i in range(5)], 5)
    assert compare(ring) == e.Means(2.0, 0.0, 2.0, 2.0, 0, 0, 5, 0)


def test_a_friendship_is_ended_and_made_again_and_who_has_none_is_not_counted():
    links = circle(e.Setup())
    ended = befriend(links, 1, 0)
    assert len(ended) == 9
    assert {frozenset(link) for link in befriend(ended, 0, 1)} == {frozenset(link) for link in links}
    means = compare(lists(ended, 8))
    assert means.alone == 1
    assert means.fewer + means.more + means.same == 7
    assert means.mean == pytest.approx(18 / 7)


def test_a_friend_drawn_has_more_friends_than_a_person_drawn():
    known = known_of(TOWN)
    drawn = draws(known, 1, 20_000)
    assert all(friend in known[person] for person, friend in drawn)
    means = compare(known)
    assert sum(len(known[person]) for person, _ in drawn) / 20_000 == pytest.approx(means.mean, rel=0.03)
    assert sum(len(known[friend]) for _, friend in drawn) / 20_000 == pytest.approx(means.each, rel=0.03)


def test_the_page_s_draws_say_so_in_the_first_town_and_at_the_girls():
    # The page's own dice for the first run (`diceOf` in the page): 1000 times the seed, and 500.
    for setup in (TOWN, e.Setup()):
        known = known_of(setup)
        drawn = draws(known, 1500, 1000)
        people, friends = (sum(len(known[pair[side]]) for pair in drawn) / 1000 for side in (0, 1))
        assert friends > people


def test_what_the_page_does_not_offer_is_refused():
    with pytest.raises(ValueError, match="a net is one of"):
        circle(e.Setup("village"))
    for uneven, links in ((-0.1, 80), (1.1, 80), (0.5, 39), (0.5, 161), (float("nan"), 80)):
        with pytest.raises(ValueError, match="unevenness"):
            circle(e.Setup("town", uneven, links))
    with pytest.raises(ValueError, match="two people"):
        befriend([], 3, 3)
    with pytest.raises(ValueError, match="one friendship"):
        compare([[], []])
    with pytest.raises(ValueError, match="one friendship"):
        draws([[], []], 1, 1)


def test_the_check_cases_hold():
    found = {result.key: result for result in results("friendsfriends")}
    assert set(found) == {"listed", "each", "fewer", "star", "exception", "marketville"}
    assert all(result.deviation <= result.tolerance for result in found.values())
    # What the cases' own words say of the page's side.
    assert round(found["each"].measured, 4) == 2.9896
    assert round(found["marketville"].measured, 2) == 3.36
    assert sum(k * k * n for k, n in enumerate(e.MARKETVILLE, 1)) == 1302
