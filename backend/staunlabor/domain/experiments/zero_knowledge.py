"""Proving without telling (the page ``zeroknowledge``): somebody claims to know how a map is coloured with three colours so that
no two neighbours are alike. Every country is covered; the visitor names one border, the two caps on it are lifted, and all
colours are swapped among each other before the next round.

**The proof.** Oded Goldreich, Silvio Micali and Avi Wigderson, "Proofs that yield nothing but their validity" (Journal of the ACM
38, 1991, 690–728; here after Wikipedia, "Zero-knowledge proof", Rafael Pass's lecture notes at Cornell, lecture 17 of 2011, and
Matthew Green's "Zero Knowledge Proofs: An illustrated primer" of 2014, which has the hats). Who knows a colouring passes every
round. Who knows none has at least one border with the same colour on both sides, and passes a round with ``1 − 1/m`` at best, ``m``
being the number of borders (:func:`figures`). What the visitor sees is two different colours out of three, each pair as likely as
any other: that much can be made up without any map (:func:`invented_tape`).

**The cheat** (:func:`covered`). As good as one can be: a colouring with just one border wrong, another border drawn every round, so
that no way of asking finds it sooner than another.

**Without the swap** the colours of all rounds belong together, and the notes of the visitor fill up to the whole colouring
(:func:`seen`, ``Figures.known``).

**The maps** are this site's own, drawn with straight lines: 7, 12 and 17 countries with 10, 20 and 30 borders, and lakes. Three
colours are enough on each, and for each border there is a colouring wrong there only. A colouring is found by trying one country
after another (:func:`_colouring`). Chance is Mulberry32's, so that the browser draws the same.

**Left out.** On maps so small anybody finds a colouring; the proof is of use where no computer does. Caps that cannot be looked under
nor changed are taken for granted: between computers sealed messages take their place, as safe as the cipher behind them."""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache

#: The maps: for every country the corners of its outline, in the drawing's units. Two countries that share a side are neighbours.
MAPS = {
    "small": (
        "8,8 117,8 92,116 8,125",
        "117,8 161,8 205,111 191,132 123,144 92,116",
        "276,8 372,8 372,109 301,120 268,96",
        "107,242 8,242 8,125 92,116 123,144",
        "239,242 107,242 123,144 191,132",
        "301,120 275,242 239,242 191,132 205,111 268,96",
        "372,109 372,242 275,242 301,120",
    ),
    "middle": (
        "8,8 93,8 63,88 8,89",
        "93,8 119,8 148,88 134,111 89,115 63,88",
        "119,8 218,8 209,77 148,88",
        "218,8 281,8 298,67 284,94 231,104 209,77",
        "89,115 69,166 8,185 8,89 63,88",
        "316,145 299,169 236,177 219,156 231,104 284,94",
        "372,68 372,139 316,145 284,94 298,67",
        "133,242 8,242 8,185 69,166 131,214",
        "131,214 69,166 89,115 134,111 161,160",
        "236,177 230,242 133,242 131,214 161,160 219,156",
        "323,242 230,242 236,177 299,169",
        "372,139 372,242 323,242 299,169 316,145",
    ),
    "large": (
        "8,8 57,8 57,82 8,96",
        "57,8 110,8 119,59 84,93 57,82",
        "110,8 190,8 191,41 155,74 119,59",
        "217,112 164,110 155,74 191,41 227,73",
        "76,157 53,165 8,152 8,96 57,82 84,93 93,118",
        "155,74 164,110 150,129 93,118 84,93 119,59",
        "300,98 273,130 228,129 217,112 227,73 273,55",
        "338,163 313,181 287,173 273,130 300,98 317,101",
        "372,76 372,166 338,163 317,101",
        "55,242 8,242 8,152 53,165",
        "110,242 55,242 53,165 76,157 113,186",
        "150,129 155,163 113,186 76,157 93,118",
        "177,242 110,242 113,186 155,163 181,182",
        "250,242 177,242 181,182 215,169 251,199",
        "287,173 251,199 215,169 228,129 273,130",
        "322,242 250,242 251,199 287,173 313,181",
        "372,166 372,242 322,242 313,181 338,163",
    ),
}
#: Who sits opposite: somebody who knows a colouring, or a cheat.
PROVERS = ("knows", "cheats")
#: The most rounds played in a row.
MOST_ROUNDS = 400
#: The chance left to a cheat at which the page calls it enough, %.
ENOUGH_PERCENT = 1.0
#: The six ways to swap three colours.
SWAPS = ((1, 2, 3), (1, 3, 2), (2, 1, 3), (2, 3, 1), (3, 1, 2), (3, 2, 1))
_SEEDS = 2**32
#: What is drawn in a round: the swap, the cheat's wrong border, the border asked for, and a round made up.
_SWAP, _WRONG, _ASK, _INVENT = range(4)


@dataclass(frozen=True)
class Setup:
    map: str = "middle"
    prover: str = "knows"
    #: The colours are swapped among each other before every round.
    shuffle: bool = True
    seed: int = 1
    #: So many borders have been asked for at random when the page opens.
    rounds: int = 0

    def __post_init__(self) -> None:
        if self.map not in MAPS:
            raise ValueError(f"the maps are {', '.join(MAPS)}")
        if self.prover not in PROVERS:
            raise ValueError(f"opposite sits one of {', '.join(PROVERS)}")
        if self.prover == "cheats" and not self.shuffle:
            raise ValueError("a cheat always swaps the colours")
        if self.seed != int(self.seed) or not 0 <= self.seed < _SEEDS:
            raise ValueError("the seed is a whole number from 0 to 2³² − 1")
        _check_rounds(self.rounds)


def _check_rounds(rounds: int) -> None:
    if not 0 <= rounds <= MOST_ROUNDS or rounds != int(rounds):
        raise ValueError(f"0 to {MOST_ROUNDS} whole rounds")


def _draw(setup: Setup, turn: int, what: int) -> float:
    """Mulberry32's draw for one thing in one round, from 0 on, in [0, 1)."""
    state = (setup.seed + (4 * turn + what + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return (t ^ (t >> 14)) / _SEEDS


@cache
def borders(name: str) -> tuple[tuple[int, int], ...]:
    """The pairs of neighbours, the countries counted from 0: those whose outlines share a side."""
    owners: dict[frozenset[str], list[int]] = {}
    for country, outline in enumerate(MAPS[name]):
        corners = outline.split(" ")
        for k, corner in enumerate(corners):
            owners.setdefault(frozenset((corners[k - 1], corner)), []).append(country)
    return tuple(sorted((pair[0], pair[1]) for pair in owners.values() if len(pair) == 2))


@cache
def _colouring(name: str, wrong: int | None) -> tuple[int, ...]:
    """The first colouring in 1, 2, 3 found by trying country after country: right everywhere, or alike across the border ``wrong``
    and right everywhere else."""
    net = borders(name)
    colours: list[int] = []

    def fits(colour: int) -> bool:
        here = len(colours)
        return all((colours[a] == colour) == (k == wrong) for k, (a, b) in enumerate(net) if b == here)

    def go_on() -> bool:
        if len(colours) == len(MAPS[name]):
            return True
        for colour in (1, 2, 3):
            if fits(colour):
                colours.append(colour)
                if go_on():
                    return True
                colours.pop()
        return False

    go_on()
    return tuple(colours)


def covered(setup: Setup, turn: int) -> tuple[int, ...]:
    """What lies under the caps in a round, counted from 0: every country's colour, 1 to 3."""
    wrong = None
    if setup.prover == "cheats":
        wrong = math.floor(_draw(setup, turn, _WRONG) * len(borders(setup.map)))
    colours = _colouring(setup.map, wrong)
    if not setup.shuffle:
        return colours
    swap = SWAPS[math.floor(_draw(setup, turn, _SWAP) * len(SWAPS))]
    return tuple(swap[colour - 1] for colour in colours)


def _pair(setup: Setup, turn: int, border: int) -> tuple[int, int]:
    """The two colours under the caps of one border."""
    a, b = borders(setup.map)[border]
    under = covered(setup, turn)
    return under[a], under[b]


def _caught(setup: Setup, asked: Sequence[int]) -> int:
    """The round, counted from 1, in which two colours alike turn up; naught if none does."""
    for turn, border in enumerate(asked):
        first, second = _pair(setup, turn, border)
        if first == second:
            return turn + 1
    return 0


def play_on(setup: Setup, asked: Sequence[int], rounds: int) -> tuple[int, ...]:
    """The borders asked for so far and as many more, drawn at random; it ends when a cheat is caught, or after the most rounds."""
    _check_rounds(rounds)
    played = list(asked)
    over = _caught(setup, asked) > 0
    for turn in range(len(asked), min(MOST_ROUNDS, len(asked) + rounds)):
        if over:
            break
        border = math.floor(_draw(setup, turn, _ASK) * len(borders(setup.map)))
        played.append(border)
        first, second = _pair(setup, turn, border)
        over = first == second
    return tuple(played)


def seen(setup: Setup, asked: Sequence[int]) -> tuple[tuple[int, int, int], ...]:
    """The visitor's notes: how often each country showed each of the three colours."""
    notes = [[0, 0, 0] for _ in MAPS[setup.map]]
    net = borders(setup.map)
    for turn, border in enumerate(asked):
        for country, colour in zip(net[border], _pair(setup, turn, border), strict=True):
            notes[country][colour - 1] += 1
    return tuple((one, two, three) for one, two, three in notes)


def real_tape(setup: Setup, rounds: int) -> tuple[tuple[int, int, int], ...]:
    """A recording of a proof: each round's border and the two colours on it."""
    return tuple((border, *_pair(setup, turn, border)) for turn, border in enumerate(play_on(setup, (), rounds)))


def invented_tape(setup: Setup, rounds: int) -> tuple[tuple[int, int, int], ...]:
    """The same made up by somebody who knows no colouring: any border, and any two different colours."""
    _check_rounds(rounds)
    many = len(borders(setup.map))
    tape = []
    for turn in range(rounds):
        pick = math.floor(_draw(setup, turn, _INVENT) * many * len(SWAPS))
        first, second, _ = SWAPS[pick % len(SWAPS)]
        tape.append((pick // len(SWAPS), first, second))
    return tuple(tape)


@dataclass(frozen=True)
class Figures:
    countries: int
    borders: int
    rounds: int
    #: The round in which the cheat was caught, counted from 1; naught if not.
    caught: int
    #: The chance of a cheat to pass so many rounds: on this map, and where every second round finds it, %.
    cheat_percent: float
    half_percent: float
    #: After so many rounds the chance is down to one percent.
    needed: int
    #: So many countries' colours the visitor knows by now.
    known: int


def figures(setup: Setup, asked: Sequence[int]) -> Figures:
    """The page's numbers after the borders asked for."""
    many = len(borders(setup.map))
    if len(asked) > MOST_ROUNDS or not all(border in range(many) for border in asked):
        raise ValueError(f"at most {MOST_ROUNDS} rounds, each for one of the map's borders")
    passes = 1 - 1 / many
    return Figures(
        countries=len(MAPS[setup.map]),
        borders=many,
        rounds=len(asked),
        caught=_caught(setup, asked),
        cheat_percent=100 * passes ** len(asked),
        half_percent=100 * 0.5 ** len(asked),
        needed=math.ceil(math.log(ENOUGH_PERCENT / 100) / math.log(passes)),
        known=0 if setup.shuffle else sum(any(notes) for notes in seen(setup, asked)),
    )
