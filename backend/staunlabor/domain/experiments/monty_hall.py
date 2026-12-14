"""The three doors (the Monty Hall problem): staying wins one game in three, switching two.

The exhibit (the page ``doors``) is the game-show puzzle Steve Selvin posed in
two letters to *The American Statistician* in 1975, made famous by Marilyn vos
Savant's column in *Parade* in 1990. A car stands behind one of three doors,
a goat behind each of the others. The player picks a door; the host, who
knows where the car is, opens another door, always one with a goat, and
always offers a switch to the door still closed. Staying wins one game in
three, switching two.

**Why.** The first pick is right one time in three, and nothing the host then
does can change that: he can always open a goat's door, whatever is behind
the pick. So staying wins 1/3, and the other 2/3, the chance that the car is
behind one of the doors not picked, all rest on the one of them he leaves
closed. With ``n`` doors and ``k`` of them opened, staying wins ``1/n`` and
the ``(n − 1)/n`` left spread over the ``n − 1 − k`` doors still closed
besides the pick: a switch to one of them at random wins
``(n − 1)/(n·(n − 1 − k))`` (D. L. Ferguson's generalisation, in Selvin's
second letter): ``(n − 1)/(n·(n − 2))`` with one door opened, ``(n − 1)/n``
with all but one.

**A host who does not know** opens doors at random among those not picked
("Monty Fall", J. S. Rosenthal, *Math Horizons*, September 2008: the host
slips and falls against a door "which just happens not to contain the car").
Then a goat shown is luck, and tells as much about the pick as about any
other closed door: given only goats were shown, each of the ``n − k`` closed
doors holds the car with ``1/(n − k)``, staying and switching alike, a half
with three doors. The games in which he shows the car are not counted: the
question is asked only after a goat.

**How it is computed.** Exactly, by counting, in whole numbers: every door the
car may be behind and every first pick, ``n²`` pairs as likely as each other,
each split into the same number ``L = C(n − 1, k)·C(n − 2, k)·(n − 1 − k)`` of
equally likely cases. Each set of doors the host may open, listed one by one,
takes as many of them as ``L`` over the sets he chooses from (all ``k`` of
the doors not picked if he opens at random, only goats' if he knows), and
each door a switch may go to takes its ``1/(n − 1 − k)`` of those. So every
chance is a ratio of whole numbers; the closed forms above are the tests'
second computation, not this module's. The games come from a generator of
this module's own, Mulberry32 (galton's, dice's and the others', written again
here so a change there unchecks nothing here), whose 32-bit integer steps a
browser repeats bit for bit; its state is the seed plus one step per draw, so
a game's draws are had without the ones before it. Game ``i`` takes the
``k + 3`` draws from ``(k + 3)·i`` on: the car's door, the first pick, the
host's ``k`` (each a door among those still left to him), and the door a
switch goes to among the closed ones; a draw ``u`` takes place ``⌊m·u⌋`` of
``m`` doors in their order. The reader's own pick takes the place of the
second draw. Every game is scored both ways: staying wins when the car is
behind the pick, switching when it is behind the door the switch goes to.

**What it leaves out.** A host who, given a choice, prefers one door
(Rosenthal's "Monty Crawl", where the door he opens tells more), or who
offers the switch only when it suits him ("Monty from Hell", "Angelic Monty"
in Wikipedia's table); a player who switches to a door of their own choosing
among several rather than at random (each such door wins the same); and the
television show itself, whose host did not always open a door or offer a
switch. Not this module's question either: what to do once a particular door
has been opened rather than as a rule decided beforehand (the same here, by
the symmetry of the host's random choice).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import combinations
from typing import Literal

#: Who the host is: one who knows where the car is and opens only goats'
#: doors, or one who opens doors at random.
Host = Literal["knows", "random"]
HOSTS: tuple[Host, ...] = ("knows", "random")
#: The doors the page offers.
FEWEST_DOORS = 3
MOST_DOORS = 10
#: The exhibit: three doors, one opened by a host who knows, and its first
#: games' seed, the year of Selvin's letters.
EXHIBIT_DOORS = 3
EXHIBIT_OPENED = 1
EXHIBIT_HOST: Host = "knows"
EXHIBIT_SEED = 1975
#: The most games of one run.
MOST_GAMES = 10_000

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Count:
    """Every game, counted in equally likely cases (``count``)."""

    #: The cases staying wins, switching wins, and the host shows the car.
    stay: int
    switch: int
    void: int
    #: All the cases: ``n²·L``.
    cases: int


@dataclass(frozen=True)
class Chances:
    """What ``count`` comes to: the chances staying and switching win, among
    the games in which the host showed only goats, and the share of games in
    which he showed the car (none when he knows)."""

    stay: float
    switch: float
    void: float


@dataclass(frozen=True)
class Game:
    """One game, the doors numbered from 0."""

    car: int
    pick: int
    #: The doors the host opens, in order.
    opened: tuple[int, ...]
    #: The doors still closed besides the pick: where a switch may go.
    closed: tuple[int, ...]
    #: The one a switch goes to, drawn among them.
    switch: int
    #: The host showed the car: the game does not count.
    void: bool


@dataclass(frozen=True)
class Run:
    """Games of one seed, each scored for staying and for switching; ``k``
    entries after game ``k + 1``."""

    #: The games staying has won so far, and switching.
    stay: tuple[int, ...]
    switch: tuple[int, ...]
    #: The games counted so far: those in which the host showed only goats.
    counted: tuple[int, ...]


def _checked(doors: int, opened: int, host: str) -> None:
    if not FEWEST_DOORS <= doors <= MOST_DOORS:
        raise ValueError(f"the game has {FEWEST_DOORS} to {MOST_DOORS} doors")
    if not 1 <= opened <= doors - 2:
        raise ValueError("the host opens at least one door and leaves the pick and one other closed")
    if host not in HOSTS:
        raise ValueError(f"the host is one of {', '.join(HOSTS)}")


def _openable(doors: int, opened: int, host: str, car: int, pick: int) -> list[tuple[int, ...]]:
    """The sets of ``opened`` doors the host may open, in order: of the doors
    not picked, for a host who knows none of them the car's."""
    others = [d for d in range(doors) if d != pick and (host == "random" or d != car)]
    return list(combinations(others, opened))


def count(doors: int, opened: int, host: str) -> Count:
    """Every game of ``doors`` doors, ``opened`` of them opened by the host,
    counted: each place of the car and each first pick split into the same
    number of equally likely cases, each set the host may open taking its
    share of them and each door a switch may go to its share of that."""
    _checked(doors, opened, host)
    closed = doors - 1 - opened
    split = math.comb(doors - 1, opened) * math.comb(doors - 2, opened) * closed
    stay = switch = void = 0
    for car in range(doors):
        for pick in range(doors):
            sets = _openable(doors, opened, host, car, pick)
            share = split // len(sets)
            for shown in sets:
                if car in shown:
                    void += share
                elif car == pick:
                    stay += share
                else:
                    # The car is behind one of the closed doors besides the
                    # pick: a switch at random finds it once in ``closed``.
                    switch += share // closed
    return Count(stay=stay, switch=switch, void=void, cases=doors * doors * split)


def chances(doors: int, opened: int, host: str) -> Chances:
    """The chances staying and switching win, among the games in which only
    goats were shown, and the share of games in which the car was."""
    c = count(doors, opened, host)
    shown = c.cases - c.void
    return Chances(stay=c.stay / shown, switch=c.switch / shown, void=c.void / c.cases)


def standard_error(p: float, games: int) -> float:
    """How far the share of ``games`` won scatters about the chance ``p`` of
    one: ``√(p·(1 − p)/N)``, the binomial distribution's spread over ``N``."""
    if not 0 <= p <= 1:
        raise ValueError("a chance lies between 0 and 1")
    if games < 1:
        raise ValueError("at least one game")
    return math.sqrt(p * (1 - p) / games)


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _game(doors: int, opened: int, host: str, seed: int, index: int, pick: int | None) -> Game:
    first = (opened + 3) * index
    car = int(_draw(seed, first) * doors)
    mine = int(_draw(seed, first + 1) * doors) if pick is None else pick
    left = [d for d in range(doors) if d != mine and (host == "random" or d != car)]
    shown = [left.pop(int(_draw(seed, first + 2 + j) * len(left))) for j in range(opened)]
    closed = tuple(d for d in range(doors) if d != mine and d not in shown)
    switch = closed[int(_draw(seed, first + 2 + opened) * len(closed))]
    return Game(car=car, pick=mine, opened=tuple(sorted(shown)), closed=closed, switch=switch, void=car in shown)


def game(doors: int, opened: int, host: str, seed: int, index: int, pick: int | None = None) -> Game:
    """Game ``index`` (from 0) of the run from ``seed``, with the reader's
    ``pick`` in place of the drawn one if given."""
    _checked(doors, opened, host)
    _seeded(seed)
    if not 0 <= index < MOST_GAMES:
        raise ValueError(f"a run has games 0 to {MOST_GAMES - 1}")
    if pick is not None and not 0 <= pick < doors:
        raise ValueError("the pick is one of the doors")
    return _game(doors, opened, host, seed, index, pick)


def play(doors: int, opened: int, host: str, games: int, seed: int) -> Run:
    """``games`` games from ``seed``, each scored for staying and for
    switching; a game in which the host shows the car is not counted."""
    _checked(doors, opened, host)
    _seeded(seed)
    if not 1 <= games <= MOST_GAMES:
        raise ValueError(f"a run is 1 to {MOST_GAMES} games")
    stay: list[int] = []
    switch: list[int] = []
    counted: list[int] = []
    won_staying = won_switching = shown = 0
    for i in range(games):
        g = _game(doors, opened, host, seed, i, None)
        if not g.void:
            shown += 1
            won_staying += g.car == g.pick
            won_switching += g.car == g.switch
        stay.append(won_staying)
        switch.append(won_switching)
        counted.append(shown)
    return Run(stay=tuple(stay), switch=tuple(switch), counted=tuple(counted))
