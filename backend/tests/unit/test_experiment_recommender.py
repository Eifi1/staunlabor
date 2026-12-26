"""Who likes what you like: the engine against the counting its page states.

Every figure in the page's sentences is asserted here: the first reader's 4.0 stars against the crowd's 2.9, Dan's likeness of
−0.91; the paper's 4.56; what the three rules miss by in the first town after two, five and forty films, and in the town without
tastes; and what the page quotes of the Netflix Prize, as its source has it.
"""

from __future__ import annotations

import itertools
import json
import math
import statistics
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import nearest_taste as e
from staunlabor.domain.experiments import recommender_guess as guess
from staunlabor.domain.experiments import recommender_town as town

pytestmark = pytest.mark.unit

PAGE = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/recommender"


def test_the_first_reader_is_told_four_stars_where_the_crowd_gives_2_9():
    said = guess(PAGE.stars, PAGE.table)
    assert said.mean == 3.2
    assert said.value == said.stars == pytest.approx(4.0232, abs=1e-4)
    assert said.everyone == 2.875
    names = dict(zip("ABCDEFGH", said.voices, strict=True))
    assert max(names, key=lambda name: abs(names[name].likeness)) == "D"
    dan = names["D"]
    assert (round(dan.likeness, 2), round(dan.above, 1), round(dan.push, 2)) == (-0.91, -1.8, 0.29)
    assert (round(names["A"].likeness, 2), names["A"].above, round(names["A"].push, 2)) == (0.87, 2.0, 0.31)


def test_the_pushes_lead_from_the_mean_to_the_guess_and_the_weights_are_python_s_correlations():
    for stars in ((5, 2, 4, 4, 1), (1, 1, 2, 5, 3), (2, 3, 2, 3, 2)):
        said = guess(stars, "eight")
        assert said.value == pytest.approx(said.mean + sum(voice.push for voice in said.voices))
        for voice, row in zip(said.voices, e.EIGHT, strict=True):
            assert voice.likeness == pytest.approx(statistics.correlation(stars, row[:5]))
            assert voice.common == 5


def test_turning_every_star_round_turns_the_guess_round_and_a_milder_reader_gets_a_star_more():
    for stars in itertools.product(range(1, 6), repeat=5):
        said = guess(stars, "eight").value
        turned = guess([6 - star for star in stars], "eight").value
        if said is None or turned is None:
            assert len(set(stars)) == 1 and said is turned
            continue
        assert said + turned == pytest.approx(6)
        if max(stars) < 5:
            milder = guess([star + 1 for star in stars], "eight")
            assert milder.value == pytest.approx(said + 1)
            # The guess shown rises by the star too, as long as it stays on the scale.
            if 1 <= said <= 4:
                assert milder.stars == pytest.approx(said + 1)


def test_the_guess_is_kept_on_the_scale():
    beyond = 0
    for stars in itertools.product(range(6), repeat=5):
        if not any(stars):
            continue
        said = guess(stars, "eight")
        if said.value is None or said.stars is None:
            assert said.value is said.stars
            continue
        assert said.stars == min(5, max(1, said.value))
        beyond += said.value != said.stars
    assert beyond > 0


def test_one_who_gives_every_film_the_same_or_rates_one_film_only_cannot_be_compared():
    for stars in ((3, 3, 3, 3, 3), (0, 0, 0, 5, 0), (4, 0, 4, 0, 0)):
        said = guess(stars, "eight")
        assert said.value is None and said.stars is None
        assert all(voice.likeness == voice.push == 0 for voice in said.voices)


def test_with_two_films_in_common_every_likeness_is_all_or_nothing():
    for one, two in itertools.combinations(range(5), 2):
        stars = [0] * 5
        stars[one], stars[two] = 2, 4
        assert {round(voice.likeness, 12) for voice in guess(stars, "eight").voices} <= {-1.0, 0.0, 1.0}


def test_the_paper_s_nan_counts_for_nothing_as_nan_has_not_rated_the_sixth():
    lee, meg, nan = guess((1, 5, 0, 2, 4), "paper").voices
    assert (lee.common, meg.common, nan.common) == (4, 2, 4)
    assert (nan.likeness, nan.push) == (0, 0)
    assert guess((4, 2, 1, 5, 1), "paper").voices[2].push == 0


def test_in_the_first_town_two_films_are_too_few_five_help_a_little_and_forty_much():
    misses = town(PAGE.seed, PAGE.taste, PAGE.chance)
    assert len(misses) == e.MOST_RATED - 1
    after = {films: [f"{miss:.2f}" for miss in misses[films - 2]] for films in (2, 5, 40)}
    assert after[2] == ["0.99", "1.00", "1.01"]
    assert after[5] == ["0.99", "0.96", "0.92"]
    assert after[40][0] == "0.99" and after[40][2] == "0.71"
    # Two films say too little: the likeness does not beat the plain mean there, from three on it does.
    assert misses[0][2] > misses[0][0]
    assert all(like < film for film, _, like in misses[1:])


def test_where_all_have_one_taste_asking_the_like_minded_makes_it_worse():
    misses = town(PAGE.seed, 0, PAGE.chance)
    film, strict, like = misses[PAGE.rated - 2]
    assert f"{film:.2f} {strict:.2f} {like:.2f}" == "0.81 0.71 0.85"


def test_with_one_taste_the_harm_is_smaller_in_most_other_towns_and_gone_after_forty_films():
    """The first town and the six that "another town" brings next."""
    towns = [town(PAGE.seed + k, 0, PAGE.chance) for k in range(7)]
    gaps = [misses[PAGE.rated - 2][2] - misses[PAGE.rated - 2][1] for misses in towns]
    assert min(gaps) > 0
    assert sum(gap < gaps[0] for gap in gaps[1:]) > 3
    assert all(abs(misses[-1][2] - misses[-1][1]) < 0.005 for misses in towns)


def test_the_town_s_shares_are_as_large_as_they_say():
    rows = e._ratings(PAGE.seed, 0, 0)
    assert len(rows) == e.CROWD + e.NEWCOMERS and all(len(row) == e.MOST_RATED + e.GUESSED for row in rows)
    assert {star for row in e._ratings(PAGE.seed, 1, 1) for star in row} == {1, 2, 3, 4, 5}
    draws = [2 * e._draw(7, i) - 1 for i in range(60_000)]
    luck = [math.sqrt(6) * (a + b) / 2 for a, b in zip(draws[::2], draws[1::2], strict=True)]
    assert statistics.pstdev(luck) == pytest.approx(1, abs=0.02)
    tastes = [3 / math.sqrt(2) * (a * b + c * d) for a, b, c, d in itertools.batched(draws, 4, strict=True)]
    assert statistics.pstdev(tastes) == pytest.approx(1, abs=0.03)
    assert statistics.pstdev(math.sqrt(3) * draw for draw in draws) == pytest.approx(1, abs=0.01)


def test_the_page_quotes_the_netflix_prize_as_its_source_has_it():
    # Wikipedia, "Netflix Prize": "a training data set of 100,480,507 ratings that 480,189 users gave to 17,770 movies"; the grand
    # prize of US$1,000,000 went to the team "which bested Netflix's own algorithm for predicting ratings by 10.06%".
    ratings, users, better = 100_480_507, 480_189, 10.06
    text = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["recommender"]["model"]["prize"]
    text = text.replace("\u00a0", " ")
    assert f"{ratings // 1_000_000} million" in text
    assert f"{round(users, -3):,}" in text
    assert f"{better:.0f} %" in text or f"{better:.0f}%" in text


def test_a_question_without_an_answer_is_refused():
    for stars in ((5, 2, 4, 4), (5, 2, 4, 4, 6), (5, 2, 4, 4, -1), (5, 2, 4, 4, 2.5)):
        with pytest.raises(ValueError, match="5 films with 0 to 5 stars"):
            guess(stars, "eight")
    with pytest.raises(ValueError, match="at least one film"):
        guess((0, 0, 0, 0, 0), "eight")
    for taste, chance in ((-0.1, 0), (1.1, 0), (0, 1.1), (math.nan, 0)):
        with pytest.raises(ValueError, match="from 0 to 1 star"):
            town(1994, taste, chance)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {result.key: result for result in results("recommender")}
    assert list(found) == ["ken", "lee", "meg", "turned", "strict", "shares"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert f"{found['ken'].measured:.2f}" == "4.56"
    assert found["lee"].measured == pytest.approx(-0.8)
    assert found["meg"].measured == 1
    assert f"{found['turned'].measured:.2f}" == "1.44"
    assert f"{found['strict'].measured:.2f}" == "3.46"
    assert f"{guess((5, 3, 4, 4, 2), 'eight').value:.2f}" == "4.46"
    assert f"{found['shares'].expected:.3f} {found['shares'].measured:.3f}" == "0.577 0.573"
