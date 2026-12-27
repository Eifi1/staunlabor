"""Proving without telling (``zeroknowledge``): the maps and their colourings, the rounds of who knows and of a cheat, what the
notes give away with and without the swap, and every figure the page's words state."""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.zero_knowledge import (
    MAPS,
    MOST_ROUNDS,
    SWAPS,
    Setup,
    borders,
    covered,
    figures,
    invented_tape,
    play_on,
    real_tape,
    seen,
)

BLUFF = Setup(prover="cheats")


def _alike(setup: Setup, turn: int) -> list[int]:
    under = covered(setup, turn)
    return [k for k, (a, b) in enumerate(borders(setup.map)) if under[a] == under[b]]


def test_the_maps_have_the_countries_and_borders_the_page_names() -> None:
    assert [(len(MAPS[name]), len(borders(name))) for name in MAPS] == [(7, 10), (12, 20), (17, 30)]
    for name in MAPS:
        assert len(set(borders(name))) == len(borders(name))
        assert all(a < b for a, b in borders(name))
        # No country without a border, and two neighbours share one side only: two corners.
        assert {country for pair in borders(name) for country in pair} == set(range(len(MAPS[name])))
        for a, b in borders(name):
            assert len(set(MAPS[name][a].split()) & set(MAPS[name][b].split())) == 2


def test_who_knows_has_two_different_colours_at_every_border_in_every_round() -> None:
    for name in MAPS:
        for shuffle in (True, False):
            setup = Setup(map=name, shuffle=shuffle)
            assert all(_alike(setup, turn) == [] for turn in range(60))
            assert figures(setup, play_on(setup, (), MOST_ROUNDS)).rounds == MOST_ROUNDS
            assert figures(setup, play_on(setup, (), MOST_ROUNDS)).caught == 0


def test_a_cheat_has_just_one_border_wrong_and_each_in_its_turn() -> None:
    for name in MAPS:
        setup = replace(BLUFF, map=name)
        wrong = [_alike(setup, turn) for turn in range(MOST_ROUNDS)]
        assert all(len(one) == 1 for one in wrong)
        assert {one[0] for one in wrong} == set(range(len(borders(name))))


def test_a_cheat_passes_a_round_as_often_as_the_formula_says() -> None:
    for name in MAPS:
        many = len(borders(name))
        caught = [figures(s, play_on(s, (), 1)).caught for s in (replace(BLUFF, map=name, seed=k) for k in range(6000))]
        spread = math.sqrt(6000 * (1 / many) * (1 - 1 / many))
        assert abs(sum(caught) - 6000 / many) < 3.5 * spread
        # Always asking for the same border finds it no sooner.
        fixed = [figures(replace(BLUFF, map=name, seed=k), (0,)).caught for k in range(6000)]
        assert abs(sum(fixed) - 6000 / many) < 3.5 * spread


def test_the_play_ends_when_the_cheat_is_caught() -> None:
    asked = play_on(BLUFF, (), MOST_ROUNDS)
    shown = figures(BLUFF, asked)
    assert shown.caught == shown.rounds == len(asked) == 21
    assert play_on(BLUFF, asked, 20) == asked
    # The rounds drawn in one go or in two are the same.
    assert play_on(BLUFF, play_on(BLUFF, (), 5), 7) == play_on(BLUFF, (), 12)
    assert len(play_on(Setup(), (), MOST_ROUNDS)) == len(play_on(Setup(), (3,) * MOST_ROUNDS, 20)) == MOST_ROUNDS


def test_the_figures_the_page_states() -> None:
    def after(name: str, rounds: int) -> float:
        return figures(Setup(map=name), play_on(Setup(map=name), (), min(rounds, MOST_ROUNDS))).cheat_percent

    assert after("middle", 1) == pytest.approx(95)
    assert round(after("middle", 20), 1) == 35.8
    assert [figures(Setup(map=name), ()).needed for name in MAPS] == [44, 90, 136]
    for name in MAPS:
        needed = figures(Setup(map=name), ()).needed
        assert after(name, needed) <= 1 < after(name, needed - 1)
    assert after("middle", 270) < 1e-4 < after("middle", 269)
    # The cave: about one in a million after twenty rounds.
    half = figures(Setup(), play_on(Setup(), (), 20)).half_percent / 100
    assert 1 / half == pytest.approx(2**20)
    assert round(1 / half / 1e6, 1) == 1.0


def test_with_the_swap_every_pair_of_colours_is_as_likely_as_any_other() -> None:
    assert sorted(set(SWAPS)) == sorted(SWAPS)
    assert len({swap[:2] for swap in SWAPS}) == 6
    many = 12_000
    spread = math.sqrt(many / 6 * 5 / 6)
    real: Counter[tuple[int, int]] = Counter()
    made: Counter[tuple[int, int]] = Counter()
    for seed in range(many // 40):
        setup = Setup(seed=seed)
        real.update((a, b) for _, a, b in real_tape(setup, 40))
        made.update((a, b) for _, a, b in invented_tape(setup, 40))
    for tape in (real, made):
        assert len(tape) == 6
        assert all(a != b for a, b in tape)
        assert all(abs(count - many / 6) < 4 * spread for count in tape.values())


def test_with_the_swap_the_notes_level_out_and_without_it_they_tell_the_colouring() -> None:
    setup = Setup()
    asked = play_on(setup, (), MOST_ROUNDS)
    assert sum(map(sum, seen(setup, asked))) == 2 * MOST_ROUNDS
    assert all(min(notes) > 0 for notes in seen(setup, asked))
    assert figures(setup, asked).known == 0
    open_ = Setup(shuffle=False)
    asked = play_on(open_, (), 60)
    notes = seen(open_, asked)
    assert figures(open_, asked).known == 12
    assert tuple(next(k + 1 for k in range(3) if one[k]) for one in notes) == covered(open_, 0)
    assert all(sum(count > 0 for count in one) == 1 for one in notes)
    assert figures(open_, asked[:1]).known == 2


def test_the_films_have_the_borders_drawn_and_the_colours_shown() -> None:
    tape = real_tape(Setup(), 8)
    assert tuple(border for border, _, _ in tape) == play_on(Setup(), (), 8)
    assert len(invented_tape(Setup(), 8)) == 8
    for name in MAPS:
        drawn = {border for border, _, _ in invented_tape(Setup(map=name), MOST_ROUNDS)}
        assert drawn == set(range(len(borders(name))))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"map": "world"}, "the maps are"),
        ({"prover": "guesses"}, "opposite sits"),
        ({"prover": "cheats", "shuffle": False}, "always swaps"),
        ({"seed": -1}, "the seed"),
        ({"seed": 0.5}, "the seed"),
        ({"seed": 2**32}, "the seed"),
        ({"rounds": -1}, "whole rounds"),
        ({"rounds": 401}, "whole rounds"),
        ({"rounds": 1.5}, "whole rounds"),
    ],
)
def test_what_is_outside_is_refused(change: dict[str, float | str | bool], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(Setup(), **change)  # type: ignore[arg-type]


def test_a_border_that_is_none_is_refused() -> None:
    for asked in ((-1,), (20,), (0,) * 401):
        with pytest.raises(ValueError, match="one of the map's borders"):
            figures(Setup(), asked)
    with pytest.raises(ValueError, match="whole rounds"):
        invented_tape(Setup(), 401)


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import zeroknowledge

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"zeroknowledge": zeroknowledge.CASES})
    found = {r.key: r for r in results("zeroknowledge")}
    assert list(found) == ["one", "two", "many", "half", "honest", "enough"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["enough"]
    # As the cases' words round them.
    assert (round(found["two"].expected, 1), round(found["many"].expected, 3)) == (93.4, 0.515)
    assert round(math.log(100) / -math.log(0.95), 2) == 89.78
    assert (round(math.log(100), 4), round(-math.log(0.95), 6)) == (4.6052, 0.051293)
