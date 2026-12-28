"""Rock, paper, scissors against a notebook: the circle of throws, the notebook against a count by hand, the best reply against all
nine meetings, the lots, the stand-in's habit, the statistics against exact ones, and every figure the page's texts state."""

from __future__ import annotations

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.rockpaper import CASES
from staunlabor.domain.experiments import rock_paper_scissors as rps

PAGE = rps.Setup()
ROCK, PAPER, SCISSORS = range(3)
DRAW, WIN, LOSS = range(3)


def _game(setup: rps.Setup, rounds: int) -> tuple[rps.Throws, rps.Throws]:
    you: rps.Throws = ()
    computer: rps.Throws = ()
    for _ in range(rounds):
        yours, its = rps.stand_in(you, computer, setup), rps.reply(you, computer, setup.seed)
        you, computer = (*you, yours), (*computer, its)
    return you, computer


def _chance(rounds: int, *, watched: bool) -> float:
    """How often pure thirds end outside the band, or, watched, are outside it at least once."""
    inside, out = {0: 1.0}, 0.0
    for n in range(1, rounds + 1):
        after: dict[int, float] = {}
        for at, p in inside.items():
            for step in (-1, 0, 1):
                if watched and abs(at + step) > rps.luck(n):
                    out += p / 3
                else:
                    after[at + step] = after.get(at + step, 0.0) + p / 3
        inside = after
    return out if watched else sum(p for at, p in inside.items() if abs(at) > rps.luck(rounds))


def _text(*keys: str) -> str:
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/rockpaper/en.json"
    here = json.loads(path.read_text(encoding="utf-8"))["experiments"]["rockpaper"]
    for key in keys:
        here = here[key]
    return here.replace("\u00a0", " ")


def test_each_throw_beats_the_one_before_it_in_the_circle() -> None:
    assert rps.ITEMS == ("rock", "paper", "scissors")
    for winner, loser in ((PAPER, ROCK), (SCISSORS, PAPER), (ROCK, SCISSORS)):
        assert rps.result(winner, loser) == WIN and rps.result(loser, winner) == LOSS
        assert rps.lead((loser,), (winner,)) == 1 and rps.lead((winner,), (loser,)) == -1
    assert all(rps.result(item, item) == DRAW for item in range(3))


def test_the_notebook_holds_what_came_after_each_result() -> None:
    #       won, then the same; lost, then down; drew, then up; and the last round, not yet followed.
    you = (ROCK, ROCK, SCISSORS, ROCK)
    computer = (SCISSORS, PAPER, SCISSORS, ROCK)
    assert rps.notebook(you, computer) == ((0, 1, 0), (1, 0, 0), (0, 0, 1))
    assert rps.notebook((), ()) == ((0, 0, 0),) * 3


@pytest.mark.parametrize("row", [(0, 0, 0), (5, 0, 0), (4, 4, 1), (3, 4, 4), (1, 2, 3)])
def test_the_points_are_those_of_all_meetings_played_out(row: rps.Row) -> None:
    for last in range(3):
        for step in range(3):
            throws = [(last + s) % 3 for s, count in enumerate(row) for _ in range(count)]
            its = ((last + step) % 3,) * len(throws)
            assert rps.points(row)[step] == rps.lead(tuple(throws), its)


def test_the_best_reply_is_not_always_against_the_most_frequent_step() -> None:
    # Up 4, down 5: the throw that beats down (the same again) loses to up; the one that beats up beats nothing else but draws with down.
    won = rps.points((0, 4, 5))
    assert won == (1, -5, 4) and max(won) == won[2]


def test_the_computer_chooses_before_and_from_the_past_alone_by_lot_where_it_knows_nothing() -> None:
    first = [rps.reply((), (), seed) for seed in range(3000)]
    unknown = [rps.reply((ROCK,), (ROCK,), seed) for seed in range(3000)]
    for thrown in (first, unknown):
        assert all(thrown.count(item) == pytest.approx(1000, abs=100) for item in range(3))
    # Once it has seen up after a draw it plays what beats that, whatever the lot.
    you, computer = (ROCK, PAPER, PAPER), (ROCK, SCISSORS, PAPER)
    assert {rps.reply(you, computer, seed) for seed in range(50)} == {ROCK}


def test_the_stand_in_follows_its_habit_as_often_as_set() -> None:
    you, computer = (ROCK, ROCK), (ROCK, PAPER)
    for ends, habitual in (((ROCK, SCISSORS), ROCK), ((ROCK, ROCK), PAPER), ((ROCK, PAPER), SCISSORS)):
        history = (you[0], ends[0]), (computer[0], ends[1])
        thrown = [rps.stand_in(*history, rps.Setup(50, seed)) for seed in range(6000)]
        shares = [thrown.count(item) / 6000 for item in range(3)]
        assert shares[habitual] == pytest.approx(2 / 3, abs=0.02)
        assert all(shares[item] == pytest.approx(1 / 6, abs=0.02) for item in range(3) if item != habitual)
        assert {rps.stand_in(*history, rps.Setup(100, seed)) for seed in range(50)} == {habitual}


def test_the_statistics_are_the_texts() -> None:
    half, fifth, none = (rps.figures(rps.Setup(habit)) for habit in (50, 20, 0))
    assert (round(half.lead, 1), round(100 * half.computer_ahead)) == (9.6, 95)
    assert (round(fifth.lead, 1), round(100 * fifth.computer_ahead)) == (1.8, 60)
    assert abs(none.lead) < 0.05 and none.you_ahead == pytest.approx(none.computer_ahead, abs=0.03)
    learnt = _text("sweet", "learnt")
    for figure in ("9.6 points", "95 % of the games", "1.8 points", "60 %"):
        assert figure in learnt
    # Known from the start it would be 15; the scatter of a mean of 2000 games.
    assert 30 * max(rps.points((4, 1, 1))) / 6 == 15 and "15 points in 30 rounds" in _text("sweet", "known")
    assert round(math.sqrt(20 / rps.GAMES), 1) == 0.1 and "about 0.1 points" in _text("computed", "stand_in")
    assert rps.ROUNDS == 30 and rps.GAMES == 2000


def test_luck_is_two_standard_deviations_and_seldom_exceeded_at_the_end_but_more_often_on_the_way() -> None:
    assert round(rps.luck(30), 1) == 8.9 and "8.9 points" in _text("model", "luck")
    assert round(100 * _chance(30, watched=False)) == 6
    assert round(100 * _chance(30, watched=True)) == 24
    assert re.findall(r"about (\d+)", _text("lead", "caption")) == ["6", "24"]
    # "More than pure chance mostly does": outside the band, at every length of a game.
    assert max(_chance(n, watched=False) for n in range(1, 301)) < 0.08


def test_whoever_sees_the_cards_can_win_every_round() -> None:
    you: rps.Throws = ()
    computer: rps.Throws = ()
    for _ in range(300):
        its = rps.reply(you, computer, PAGE.seed)
        you, computer = (*you, (its + 1) % 3), (*computer, its)
    assert rps.lead(you, computer) == -300


def test_a_habit_shows_in_the_notebook() -> None:
    draw, win, loss = rps.notebook(*_game(rps.Setup(100), 40))
    assert draw[0] == draw[2] == win[1] == win[2] == loss[0] == loss[1] == 0 and loss[2] > 30


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected = case.expected()
    if expected == 0:
        assert abs(case.measured()) <= case.tolerance
    else:
        assert case.measured() == pytest.approx(expected, rel=case.tolerance)


def test_the_checks_titles_say_their_values() -> None:
    values = {case.key: case.expected() for case in CASES}
    assert round(values["ahead"], 1) == 45.6 and round(values["allhabit"], 1) == 26.7
    # 8.9 % of the courses end level.
    assert round(100 - 2 * values["ahead"], 1) == 8.9
    assert values["allhabit"] == pytest.approx(30 - 10 / 3)


def test_the_studies_figures_are_the_sources() -> None:
    """Dyson and others (2016) and Wang and others (2020), as they print them."""
    dyson = (
        "31 undergraduate students (26 female) participated in the study",
        "human participants played 225 rounds of RPS",
    )
    wang = (
        "We experimented with 52 different people, each playing 300 rounds",
        "could win against more than 95% of human opponents",
    )
    figures = {n for line in (*dyson, *wang) for n in re.findall(r"\d+", line)} - {"26"} | {"2016", "2020"}
    people = _text("sweet", "people")
    assert set(re.findall(r"\d+", people)) == figures
    # What drawing lots does by itself: the same step in a third of the rounds, so staying less often is a leaning.
    kept = sum(a == b for a, b in itertools.product(range(3), repeat=2)) / 9
    assert kept == pytest.approx(1 / 3) and "in a third of the rounds" in people


@pytest.mark.parametrize(
    "change", [{"habit_pct": -1}, {"habit_pct": 101}, {"habit_pct": 2.5}, {"seed": -1}, {"seed": 2**32}]
)
def test_it_refuses_what_is_no_habit_or_seed(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)
