"""The league that is all luck: the engine against what its page states.

Every figure in the page's sentences is asserted here: the spreads and chances of small and large schools, the thousand years of the
page's league, the league with real differences, the two hospitals; and what the page quotes of Tversky and Kahneman and of Wainer.
"""

from __future__ import annotations

import json
from math import comb
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import small_samples as e
from staunlabor.domain.experiments import smallvillages_gather as gather
from staunlabor.domain.experiments import smallvillages_league as league
from staunlabor.domain.experiments import smallvillages_year as year

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/smallvillages"
PAGE = e.Setup()


def words() -> dict:
    text = (LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def told(text: str, *figures: str) -> None:
    assert [figure for figure in figures if figure not in text] == []


@pytest.mark.parametrize(("pupils", "chance"), [(6, 0.3), (10, 0.1), (45, 0.5), (100, 0.6), (1000, 0.9)])
def test_the_counts_follow_the_binomial_distribution(pupils: int, chance: float):
    first, chances = e.odds(pupils, chance)
    assert sum(chances) == pytest.approx(1)
    for k, found in enumerate(chances, first):
        assert found == pytest.approx(comb(pupils, k) * chance**k * (1 - chance) ** (pupils - k), rel=1e-9)
    mean = sum(k * part for k, part in enumerate(chances, first))
    variance = sum((k - mean) ** 2 * part for k, part in enumerate(chances, first))
    assert mean == pytest.approx(pupils * chance)
    assert variance**0.5 / pupils == pytest.approx(e.spread(pupils, chance))


def test_the_spread_is_eleven_points_for_twenty_pupils_and_one_and_a_half_for_a_thousand():
    assert round(100 * e.spread(20, 0.6), 1) == 11.0
    assert round(100 * e.spread(1000, 0.6), 1) == 1.5
    assert e.spread(80, 0.6) == pytest.approx(e.spread(20, 0.6) / 2)
    told(words()["smallvillages"]["model"]["example"], "60%", "11.0 points for 20", "1.5 for 1000")
    # One more who passes, in points.
    assert (100 / 20, 100 / 1000) == (5, 0.1)
    told(words()["smallvillages"]["sweet"]["answer"], "20 pupils", "5 points", "1000 by 0.1")


def test_a_share_far_off_is_common_in_small_schools_and_unheard_of_in_large_ones():
    # The bars of the page's chart: 70 % or more, and 50 % or fewer, where 60 % is the chance.
    for pupils, high, low in ((10, 7, 5), (20, 14, 10), (50, 35, 25), (100, 70, 50)):
        below, above = e.extremes(pupils, 0.6)
        assert above == pytest.approx(
            sum(comb(pupils, k) * 0.6**k * 0.4 ** (pupils - k) for k in range(high, pupils + 1))
        )
        assert below == pytest.approx(sum(comb(pupils, k) * 0.6**k * 0.4 ** (pupils - k) for k in range(low + 1)))
    assert max(e.extremes(10, 0.6)) < 0.4
    assert max(map(abs, e.extremes(1000, 0.6))) < 1e-9
    told(words()["smallvillages"]["chance"]["best"], "70% or more")
    told(words()["smallvillages"]["chance"]["worst"], "50% or fewer")


def test_the_page_s_league_runs_from_twenty_to_a_thousand_pupils_all_equally_good():
    schools = league(PAGE)
    sizes = [school.size for school in schools]
    assert (len(sizes), sizes[0], sizes[-1]) == (100, 20, 1000)
    assert sizes == sorted(sizes)
    assert {school.chance for school in schools} == {0.6}
    told(words()["smallvillages"]["at"]["league"], "60 in 100")


def test_the_page_s_first_year_has_small_schools_at_both_ends():
    first = year(PAGE, league(PAGE), 0)
    assert sum(i < e.GROUP for i in first.ranking[: e.PICKED]) == 6
    assert sum(i < e.GROUP for i in first.ranking[-e.PICKED :]) == 7
    assert first.outside == 0
    assert sorted(first.ranking) == list(range(e.SCHOOLS))


def test_over_a_thousand_years_the_twenty_smallest_fill_half_of_both_ends():
    tally = gather(PAGE, 0, 1000)
    assert sum(tally.best) == sum(tally.worst) == 10_000
    assert (round(tally.best[0] / 100), round(tally.worst[0] / 100)) == (50, 49)
    assert (round(tally.best[-1] / 100, 1), round(tally.worst[-1] / 100, 1)) == (0.4, 0.4)
    told(words()["smallvillages"]["sweet"]["long_run"], "20 to 1000", "50%", "49%", "0.4%")
    # Other dice say the same.
    other = gather(e.Setup(seed=11), 0, 300)
    assert min(other.best[0], other.worst[0]) / 3000 > 0.45


def test_with_real_differences_the_funnel_shows_the_large_schools():
    same, differing = gather(PAGE, 0, 1000), gather(e.Setup(differ=0.05), 0, 1000)
    assert (round(same.outside / 1000, 1), round(differing.outside / 1000)) == (0.3, 12)
    told(words()["smallvillages"]["model"]["real"], "5 points", "12 schools in 100", "0.3")
    setup = e.Setup(differ=0.05)
    schools = league(setup)
    wide = [3 * e.spread(school.size, 0.6) for school in schools]
    out = [0] * 100
    for number in range(200):
        passed = year(setup, schools, number).passed
        for i, (count, school) in enumerate(zip(passed, schools, strict=True)):
            out[i] += abs(count / school.size - 0.6) > wide[i]
    assert sum(out[60:]) > 0.7 * sum(out)


def test_the_real_differences_are_as_wide_as_asked_and_know_nothing_of_the_size():
    drawn = [school.chance - 0.5 for seed in range(100) for school in league(e.Setup(0.5, 0.05, 20, seed))]
    assert sum(drawn) / len(drawn) == pytest.approx(0, abs=0.002)
    assert (sum(d * d for d in drawn) / len(drawn)) ** 0.5 == pytest.approx(0.05, rel=0.03)
    small = [d for i, d in enumerate(drawn) if i % 100 < 20]
    assert sum(small) / len(small) == pytest.approx(0, abs=0.004)


def test_if_all_schools_are_of_one_size_every_fifth_gets_its_share():
    tally = gather(e.Setup(smallest=1000), 0, 1000)
    for places in (*tally.best, *tally.worst):
        assert places == pytest.approx(2000, rel=0.06)
    told(words()["smallvillages"]["fifths"]["caption"], "20%")


def test_the_two_hospitals():
    assert round(365 * e.at_least(15, 0.5, 10)) == 55
    assert round(365 * e.at_least(45, 0.5, 28)) == 25
    # More than 60 per cent: of 15 more than 9, of 45 more than 27.
    assert (15 * 60 / 100, 45 * 60 / 100) == (9, 27)
    # Tversky and Kahneman 1974: the larger hospital (21), the smaller hospital (21), about the same (53), undergraduates.
    assert 21 + 21 + 53 == 95
    told(
        words()["smallvillages"]["sweet"]["hospitals"],
        "1974",
        "about 45",
        "about 15",
        "95 students 53",
        "55 days",
        "25 in",
    )


def test_what_wainer_found_is_quoted_as_he_has_it():
    # "the 1,662 separate schools that provide 5th grade reading scores"; "of the top-scoring 50 schools (the top 3 percent) six were
    # among the smallest 3 percent of the schools. This is an over-representation by a factor of four"; "the 50 lowest-scoring schools.
    # Nine of these (18 percent) were among the 50 smallest schools".
    assert round(100 * 50 / 1662) == 3
    assert 100 * 6 / 50 == 12 == 4 * 3
    assert 100 * 9 / 50 == 18 > 12
    told(
        words()["smallvillages"]["sweet"]["schools"], "1662", "50 best", "four times", "50 worst even more", "eleventh"
    )
    told(words()["smallvillages"]["sweet"]["counties"], "2007")


def test_the_same_dice_give_the_same_years_and_a_run_can_be_taken_in_parts():
    whole = gather(PAGE, 0, 30)
    parts = [gather(PAGE, 0, 11), gather(PAGE, 11, 19)]
    assert whole.best == [a + b for a, b in zip(parts[0].best, parts[1].best, strict=True)]
    assert whole.outside == parts[0].outside + parts[1].outside
    assert gather(PAGE, 1000, 30) != whole


def test_what_the_page_does_not_offer_is_refused():
    nan = float("nan")
    for setup in (e.Setup(0.05), e.Setup(nan), e.Setup(differ=0.11), e.Setup(smallest=9), e.Setup(smallest=1001)):
        with pytest.raises(ValueError, match=r"a chance from 0\.1 to 0\.9"):
            league(setup)
    for pupils, chance in ((0, 0.5), (10, 0.0), (10, 1.0)):
        with pytest.raises(ValueError, match="at least one pupil"):
            e.odds(pupils, chance)


def test_the_check_cases_hold():
    found = {result.key: result for result in results("smallvillages")}
    assert set(found) == {"coin", "spread", "small", "large", "funnel", "equal"}
    assert all(result.deviation <= result.tolerance for result in found.values())
    # What the cases' own words say.
    cases = words()["checks"]["cases"]["smallvillages"]
    assert round(15 * 0.0081 * 0.49, 6) == 0.059535
    assert sum(comb(15, k) for k in range(10, 16)) == 4944
    assert 2**15 == 32_768
    told(cases["small"]["step"], "4944", "32,768", f"{100 * 4944 / 2**15:.1f}%")
    told(cases["large"]["step"], f"{100 * sum(comb(45, k) for k in range(28, 46)) / 2**45:.1f}%")
    assert round(found["funnel"].measured, 1) == 99.7
