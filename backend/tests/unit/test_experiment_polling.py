"""The poll of a thousand: the engine against what its page states.

Every figure in the page's sentences is asserted here: the margins in the country, the town and the village, the lopsided polls, the
ballots of 1936; and what the page quotes of Lohr and Brick, of Shirani-Mehr and others and of Wikipedia.
"""

from __future__ import annotations

import json
from dataclasses import replace
from fractions import Fraction
from math import comb, sqrt
from pathlib import Path

import pytest

from staunlabor.domain.checks import polling as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import poll_margin as e
from staunlabor.domain.experiments import polling_gather as gather
from staunlabor.domain.experiments import polling_margin as margin
from staunlabor.domain.experiments import polling_outlook as outlook
from staunlabor.domain.experiments import polling_poll as poll

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/polling"
PAGE = e.Setup()


def words() -> dict:
    text = (LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def told(part: str, key: str, *figures: str) -> None:
    text = words()["polling"][part][key]
    assert [figure for figure in figures if figure not in text] == []


def points(asked: int, people: int, share: float = 0.5) -> float:
    return 100 * margin(share, asked, people)


@pytest.mark.parametrize(
    ("share", "people", "asked", "eager"),
    [(0.55, 1000, 100, 1.0), (0.3, 1000, 990, 1.0), (0.55, 1000, 300, 2.5), (0.7, 1200, 900, 1.3)],
)
def test_the_long_run_is_that_of_the_distribution_counted_out(share: float, people: int, asked: int, eager: float):
    # Every count of yes with its exact number of ways, whole numbers of any length: the eagerness as a weight for every no.
    yes = round(share * people)
    counts = range(max(0, asked - (people - yes)), min(asked, yes) + 1)
    ways = [comb(yes, k) * comb(people - yes, asked - k) * Fraction(eager) ** (asked - k) for k in counts]
    whole = sum(ways)
    chances = [float(way / whole) for way in ways]
    mean = sum(k * chance for k, chance in zip(counts, chances, strict=True)) / asked
    spread = sqrt(sum((k / asked - mean) ** 2 * chance for k, chance in zip(counts, chances, strict=True)))
    found = outlook(e.Setup(share, people, asked, eager))
    assert found.lean == pytest.approx(mean - yes / people, abs=1e-9)
    assert found.scatter == pytest.approx(spread, rel=1e-8)


def test_a_fair_poll_leans_nowhere_and_is_worth_the_people_it_asks():
    for setup in (PAGE, replace(PAGE, people=20_000), replace(PAGE, people=1200), replace(PAGE, asked=2_500_000)):
        found = outlook(setup)
        assert found.lean == pytest.approx(0, abs=1e-12)
        assert found.worth == pytest.approx(setup.asked, rel=1e-8)
        assert e.Z95 * found.scatter == pytest.approx(margin(setup.share, setup.asked, setup.people), rel=1e-6)


def test_a_thousand_tell_almost_as_much_about_a_country_as_about_a_town():
    assert (round(points(1000, 8_000_000), 2), round(points(1000, 20_000), 2)) == (3.10, 3.02)
    assert (round(points(1000, 2000), 2), round(points(4000, 8_000_000), 2)) == (2.19, 1.55)
    told("sweet", "numbers", "1000 asked", "50%", "3.10", "3.02", "2.19", "1.55", "every second person")
    assert round(100 * (1 - points(1000, 20_000) / points(1000, 8_000_000)), 1) == 2.5
    told("model", "vanishes", "20,000", "2.5%")
    assert (round(points(1000, 8_000_000), 1), round(points(4000, 8_000_000), 1)) == (3.1, 1.5)
    assert points(10_000, 8_000_000) == pytest.approx(1, rel=0.03)
    told("model", "root", "3.1 points with 1000", "1.5 with 4000", "about 10,000")


def test_who_asks_everyone_errs_nowhere():
    for eager in (1.0, 2.5):
        everyone = e.Setup(0.55, 1000, 1000, eager)
        assert poll(everyone, 0) == e.Poll(550, 0.55, 0.0, True)
        assert (outlook(everyone).lean, outlook(everyone).worth) == (0, 1000)


def test_about_95_of_100_polls_hold_the_true_share():
    assert gather(PAGE, 0, 10_000) / 100 == pytest.approx(95, abs=0.5)
    assert gather(replace(PAGE, people=2000, seed=9), 0, 10_000) / 100 == pytest.approx(95, abs=0.7)
    told("model", "intro", "95 in 100", "five in 100")


def test_the_page_opens_with_fourteen_hits_of_sixteen():
    assert gather(PAGE, 0, 16) == 14
    told("at", "country", "8 million", "55%", "1000 people")


def test_more_people_do_not_cure_a_lopsided_sample():
    thousand, ten_thousand = replace(PAGE, eager=1.2), replace(PAGE, eager=1.2, asked=10_000)
    assert [round(100 * outlook(setup).lean, 1) for setup in (thousand, ten_thousand)] == [-4.5, -4.5]
    assert round(gather(thousand, 0, 10_000) / 100) == 17
    assert gather(ten_thousand, 0, 10_000) == 0
    told("sweet", "lopsided", "1.2 times", "4.5 points", "17 in 100", "10,000")
    # The chart's flat line.
    assert 100 * abs(outlook(replace(PAGE, eager=1.2, asked=100_000)).lean) > 4
    # The formula of the page, for a small part of a large country.
    for share, eager in ((0.55, 1.2), (0.3, 2.5), (0.7, 1.7)):
        lean = outlook(e.Setup(share, 1_000_000_000, 10_000, eager)).lean
        assert lean == pytest.approx(share / (share + eager * (1 - share)) - share, abs=1e-5)


def test_two_million_ballots_of_1936_were_worth_six_people():
    # Lohr and Brick 2017: "Ten million ballots", "almost 2.4 million ballots were returned", "a 24% response rate".
    assert round(2_400_000 / 10_000_000, 2) == 0.24
    ballots = checks.BALLOTS_ROOSEVELT + checks.BALLOTS_LANDON
    votes = checks.ROOSEVELT + checks.LANDON
    said, won = checks.BALLOTS_ROOSEVELT / ballots, checks.ROOSEVELT / votes
    assert (ballots, votes) == (2_266_566, 44_427_179)
    assert (round(100 * said, 1), round(100 * won, 1)) == (42.9, 62.5)
    told("sweet", "digest", "1936", "ten million", "2.4 million", "42.9%", "62.5%", "Six people")
    setup = e.Setup(0.6246, votes, ballots, 2.314)
    found = outlook(setup)
    assert round(100 * (0.6246 + found.lean), 1) == 42.9
    assert round(found.worth) == 6
    # Six people drawn by lot err as far: the binomial's spread.
    assert sqrt(won * (1 - won) / 6) == pytest.approx(won - said, rel=0.02)
    assert not poll(setup, 0).hit
    # Wikipedia, "The Literary Digest": Gallup's final poll had 55.7 % for Roosevelt, who got 62.5 %.
    assert round(62.5 - 55.7, 1) == 6.8
    told("sweet", "why", "24%", "2012", "42.9%", "50,000", "6.8 points")


def test_the_polls_of_today_are_quoted_as_their_authors_have_them():
    # Shirani-Mehr and others 2018: "4221 polls for 608 state-level presidential, senatorial, and gubernatorial elections between 1998
    # and 2014", all from the campaigns' final three weeks; "approximately 3.5 percentage points, about twice as large as that implied by
    # most reported margins of error".
    told(
        "sweet",
        "today",
        "4221 polls",
        "final three weeks",
        "608 state-level elections",
        "1998 to 2014",
        "3.5 points",
        "twice as large",
    )


def test_the_same_dice_give_the_same_polls_and_a_run_can_be_taken_in_parts():
    assert gather(PAGE, 0, 300) == gather(PAGE, 0, 110) + gather(PAGE, 110, 190)
    assert [poll(PAGE, i).yes for i in range(9)] != [poll(replace(PAGE, seed=5), i).yes for i in range(9)]


def test_what_the_page_does_not_offer_is_refused():
    wrong = ({"share": 0.2}, {"share": float("nan")}, {"people": 999}, {"asked": 99}, {"people": 1000, "asked": 1001})
    for change in (*wrong, {"eager": 0.9}, {"eager": 2.6}, {"asked": 2_500_001}):
        with pytest.raises(ValueError, match=r"a share from 0\.3 to 0\.7"):
            poll(replace(PAGE, **change), 0)
    for share, asked, people in ((1.1, 10, 100), (0.5, 0, 100), (0.5, 101, 100), (0.5, 1, 1)):
        with pytest.raises(ValueError, match="at least one person asked"):
            margin(share, asked, people)


def test_the_check_cases_hold():
    found = {result.key: result for result in results("polling")}
    assert set(found) == {"thousand", "ten_thousand", "quarter", "town", "cover", "digest"}
    assert all(result.deviation <= result.tolerance for result in found.values())
    cases = words()["checks"]["cases"]["polling"]
    assert round(0.98 / sqrt(1013), 4) == 0.0308
    assert (round(found["quarter"].measured, 2), round(98 / sqrt(72_000), 2)) == (0.32, 0.37)
    assert "0.32" in cases["quarter"]["title"]
    assert "0.37" in cases["quarter"]["why"]
    assert (round(sqrt(19_000 / 19_999), 4), 8_000_000 / 20_000) == (0.9747, 400)
    assert round(100 * (1 - sqrt((8_000_000 - 1000) / (8_000_000 - 1))), 3) == 0.006
    assert "0.9747" in cases["town"]["step"]
    assert (round(0.6246 * 0.3754, 4), round(0.2345 / 0.1953**2, 2)) == (0.2345, 6.15)
    assert "6.15" in cases["digest"]["step"]
