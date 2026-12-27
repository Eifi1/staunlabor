"""Milking atoms: the page's figures, the balance step by step, the atoms' chance beside the average, the ends, the checks."""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from collections.abc import Iterator
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import isotope_generator as engine
from staunlabor.domain.experiments.isotope_generator import Cow, best_wait, course, figures, kinds, regrown

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/atommilk"


def _words() -> dict:
    """The German words of the page, hard spaces as plain ones."""
    text = (LOCALES / "de-CH.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def _full(wait: float) -> float:
    return regrown(0, wait) / regrown(0, best_wait())


def test_the_numbers_are_the_data_sheets():
    assert (engine.MOTHER_H, engine.DAUGHTER_H, engine.SHARE) == (65.932, 6.0066, 0.876)
    assert f"{engine.MOTHER_H:.0f}" == "66" and f"{engine.DAUGHTER_H:.0f}" == "6"
    assert f"{100 * engine.SHARE:.0f}" == "88"
    assert f"{engine.MOTHER_H / engine.DAUGHTER_H:.0f}" == "11"
    said = _words()["atommilk"]
    for figure in ("65.932 und 6.0066 Stunden", "87.6 %", "1.9 Prozentpunkte", "100 GBq"):
        assert figure in said["computed"]["data"]
    assert engine.START_GBQ == 100


def test_the_curve_solves_the_balance():
    # Births minus deaths, stepped by the midpoint rule, against the closed form.
    rate = math.log(2) / engine.DAUGHTER_H
    step, there = 0.01, 0.0
    for k in range(4800):
        middle = there + step / 2 * rate * (engine.born(k * step) - there)
        there += step * rate * (engine.born((k + 0.5) * step) - middle)
    assert there == pytest.approx(regrown(0, 48), rel=1e-6)


def test_the_column_is_fullest_after_22_8_hours_all_week_and_then_as_many_are_born_as_die():
    best = best_wait()
    assert f"{best:.1f}" == "22.8"
    for milked in (0.0, 24.0, 100.0):
        top = regrown(milked, milked + best)
        assert top == pytest.approx(engine.born(milked + best), rel=1e-12)
        assert top > max(regrown(milked, milked + best - 0.1), regrown(milked, milked + best + 0.1))


def test_the_peak_is_flat():
    assert all(_full(20 + k / 10) >= 0.99 for k in range(71))
    assert 1 - _full(24) < 1e-3
    assert f"{_full(4.5):.2f}" == "0.50"


def test_the_mother_and_a_bottle_without_one():
    assert [f"{engine.mother(h):.0f}" for h in (24, 72, 168)] == ["78", "47", "17"]
    alone = [100 * 2 ** (-h / engine.DAUGHTER_H) for h in (24, 72)]
    assert f"{alone[0]:.0f}" == "6" and f"{alone[1]:.2f}" == "0.02"


def test_the_portions_shrink_by_a_good_fifth_a_day_from_69_to_15():
    portions = [figures(Cow(24, 24.0 * day)).portion for day in range(1, 8)]
    assert f"{portions[0]:.0f}" == "69" and f"{portions[6]:.0f}" == "15"
    assert all(0.2 < 1 - after / before < 0.23 for before, after in pairwise(portions))


def test_more_milkings_give_smaller_portions_and_more_together():
    weeks = [figures(Cow(every, 168)) for every in (24, 12, 6, 3)]
    assert all(a.total < b.total and a.portion > b.portion for a, b in pairwise(weeks))
    twice = figures(Cow(12, 24)).total / figures(Cow(24, 24)).total
    assert f"{twice:.2f}" == "1.66"


def test_the_flask_is_not_refilled():
    assert figures(Cow(48, 72)).flask == pytest.approx(figures(Cow(48, 48)).portion * 0.0627, rel=1e-3)
    assert figures(Cow(24, 20)).flask == 0 == figures(Cow(24, 20)).count


def test_milking_by_hand_joins_the_clock():
    assert engine.milkings(0) == [] and engine.milkings(0, (30.5, 5.0)) == [5.0, 30.5]
    assert engine.milkings(72, (24.0, 72.0)) == [24.0, 72, 144]
    by_hand = figures(Cow(0, 24), (12.0, 24.0))
    assert by_hand == figures(Cow(12, 24))
    # A milking yet to come changes nothing now.
    assert figures(Cow(24, 30), (40.0,)) == figures(Cow(24, 30))


def test_the_week_has_two_points_at_every_milking():
    week = course(24)
    assert week[0].hours == 0 and week[-1].hours == 168
    same = [(a, b) for a, b in pairwise(week) if a.hours == b.hours]
    assert [a.hours for a, _ in same] == [24 * day for day in range(1, 8)]
    assert all(a.column > 0 == b.column for a, b in same)
    assert all(b.hours - a.hours <= 1 for a, b in pairwise(week))


def test_the_atoms_follow_the_average():
    cow, seeds = Cow(24, 30), range(1, 201)
    found = Counter(kind for seed in seeds for kind in kinds(cow, (), seed))
    shown = figures(cow)
    drawn = 400 * len(seeds)
    # A share's activity over its rate is its number: technetium decays eleven times as fast.
    slower = engine.DAUGHTER_H / engine.MOTHER_H
    expected = {
        engine.MOTHER: shown.mother / 100,
        engine.FRESH: shown.column / 100 * slower,
        engine.FLASK_FRESH: shown.flask / 100 * slower,
    }
    for kind, share in expected.items():
        scatter = math.sqrt(drawn * share * (1 - share))
        assert abs(found[kind] - drawn * share) < 4 * scatter, kind
    assert found[engine.GONE] == 0
    assert kinds(cow, (), 7) == kinds(cow, (), 7) != kinds(cow, (), 8)
    assert len(kinds(cow, (), 7)) == 400


def test_an_earlier_flask_is_gone():
    late = Counter(kinds(Cow(24, 60), (), 1))
    first = Counter(kinds(Cow(24, 24), (), 1))
    assert late[engine.GONE] == first[engine.FLASK_FRESH] + first[engine.FLASK_SPENT] > 0


@pytest.mark.parametrize("cow", [Cow(-1, 5), Cow(0.5, 5), Cow(73, 5), Cow(math.nan, 5), Cow(24, -1), Cow(24, 169)])
def test_the_ends_are_refused(cow: Cow):
    with pytest.raises(ValueError, match="hours"):
        figures(cow)
    with pytest.raises(ValueError, match="hours"):
        kinds(cow, (), 1)


def test_a_milking_outside_the_week_is_refused():
    with pytest.raises(ValueError, match="0 to 168 hours"):
        engine.milkings(24, (170.0,))


def test_the_step_told_beside_the_derived_check():
    twelve, day = (2 ** (-h / engine.MOTHER_H) - 2 ** (-h / engine.DAUGHTER_H) for h in (12, 24))
    left = 2 ** (-12 / engine.MOTHER_H)
    assert (f"{twelve:.3f}", f"{day:.3f}", f"{left:.3f}") == ("0.631", "0.714", "0.881")
    assert f"{0.631 * 1.881 / 0.714:.2f}" == "1.66"
    factor = engine.MOTHER_H / (engine.MOTHER_H - engine.DAUGHTER_H)
    assert f"{factor:.2f}" == "1.10"


def test_the_checks_hold():
    found = results("atommilk")
    assert [one.key for one in found] == ["fullest", "balance", "half_full", "three_more", "a_day", "twice"]
    for one in found:
        assert one.deviation <= one.tolerance, one.key


def _texts(tree: dict, path: str = "") -> Iterator[tuple[str, str]]:
    for key, value in tree.items():
        if isinstance(value, dict):
            yield from _texts(value, f"{path}.{key}")
        else:
            yield f"{path}.{key}", value


def _numbers(code: str) -> dict[str, set[str]]:
    """The figures of every text in one language, decimal commas as points, placeholders left out."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    if code in ("es", "fr", "it", "hu"):
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    texts = _texts(json.loads(re.sub(r"\{\{\w+\}\}", "", text)))
    return {path: set(re.findall(r"\d+(?:\.\d+)?", said)) for path, said in texts}


@pytest.mark.parametrize("code", ["en", "es", "fr", "it", "hu", "zh"])
def test_the_words_have_the_same_figures_in_every_language(code: str):
    german, other = _numbers("de-CH"), _numbers(code)
    assert german.keys() == other.keys()
    for path, figures_said in german.items():
        # Nine in the evening is 21 Uhr in some languages and 9 pm in others.
        evening = {"21", "9"} if path.endswith(".three_more.reads") else set()
        assert other[path] - evening == figures_said - evening, path


def test_the_german_words_state_the_figures():
    german = _words()["atommilk"]
    assert "22.8 Stunden" in german["sweet"]["balance"]
    assert "69 GBq" in german["sweet"]["week"]
    assert "1976 rechnet mit 95 %" in german["computed"]["left_out"]
