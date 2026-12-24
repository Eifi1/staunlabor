"""Ten violins, twice as loud (the page ``decibel``): how many violins play, how far off
one stands, what the level says and what the ear makes of it.

**The violin** is a point that sends ``P`` = 0.8 mW evenly to all sides in the open air
(a tutorial of the University of Edinburgh, "Musical Acoustics, Tutorial 5": "Average sound power playing forte (milliwatts) ... Violin 0.8", 58 dB at 10 m by
``I = P/4πR²``). J. Meyer's 89 dB of sound power at forte, printed by J. H. Rindel ("Rooms
for music"), is the same 0.8 mW.

**Adding** (:func:`level_db`). Players are never exactly in step, so their powers add, not
their pressures (Wikipedia, "Sound pressure": "n incoherent radiating sources"):
``L = 10·log₁₀(n·P/(4π·r²·I₀))``. Two give +3.01 dB, ten give +10 dB, one more on top of
``n`` gives ``10·log₁₀(1 + 1/n)`` (:func:`step_db`), and twice the distance takes 6.02 dB off.

**Loudness** (:func:`loudness_times`). The sone doubles with every 10 dB (Wikipedia, "Sone").
How many decibels are "twice as loud" is a judgement people are asked for, and the answers
differ: 10 dB in S. S. Stevens' collection of 1955, 6 dB in R. M. Warren's of 1970, 11.5 dB in
E. C. Poulton's of 1980. The page lets the reader choose (:data:`RULES`).

**Left out**: the walls (in a hall their echo stands everywhere and hardly falls with
distance), the air's own loss, the players' places beside each other, the violin's
direction, its many partials (the sone's simple rule holds for single tones from 40 dB up;
several sounds spread over many pitches are louder than it says), and masking.
No time loop: closed forms.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Rule = Literal["warren", "stevens", "poulton"]

#: How many decibels make a sound twice as loud, by whom one asks.
RULES: dict[str, float] = {"warren": 6.0, "stevens": 10.0, "poulton": 11.5}

#: The sound power of one violin played forte, W.
VIOLIN_W = 0.8e-3
#: The intensity of 0 dB, W/m².
QUIET_W_M2 = 1e-12
#: The violin everything is compared with stands this far off, m.
COMPARED_M = 10.0
#: The change of level just noticed, dB (Wikipedia, "Decibel": "around 1 dB").
NOTICED_DB = 1.0

#: What the sources tell and only the text uses. Suva, "Musik und Hörschäden" (2020), dB(A): classical
#: music in the audience seldom over, the violinist's own ear, protection at work from, the level that
#: half the time allows more, dB.
SUVA_AUDIENCE_DBA = 80
SUVA_VIOLINIST_DBA = 90
SUVA_PROTECTION_DBA = 85
SUVA_HALF_TIME_DB = 3
#: Edinburgh's trumpet, W, and its room's absorption, m²: 20 m by 10 m by 5 m, a tenth absorbed.
TRUMPET_W = 13e-3
ROOM_ABSORPTION_M2 = 70.0
#: A violin at 6.5 m, softest and loudest, dB (German Wikipedia, "Violine").
WIKIPEDIA_M = 6.5
WIKIPEDIA_SOFT_DB = (43, 45)
WIKIPEDIA_LOUD_DB = (73, 80)

#: The bounds of the page.
PLAYERS = (1, 100)
DISTANCE_M = (1.0, 50.0)


@dataclass(frozen=True)
class Players:
    """How many violins play, how far off the listener stands, and whose rule for "twice as loud"."""

    players: int = 1
    distance_m: float = 10.0
    rule: Rule = "stevens"

    def __post_init__(self) -> None:
        if not (PLAYERS[0] <= self.players <= PLAYERS[1] and self.players == int(self.players)):
            raise ValueError(f"the violins are a whole number from {PLAYERS[0]} to {PLAYERS[1]}")
        if not DISTANCE_M[0] <= self.distance_m <= DISTANCE_M[1]:
            raise ValueError(f"the distance in m is {DISTANCE_M[0]:g} to {DISTANCE_M[1]:g}")
        if self.rule not in RULES:
            raise ValueError("the rule is Warren's, Stevens' or Poulton's")


def level_db(players: int, distance_m: float) -> float:
    """The level of so many violins at that distance in the open, dB."""
    return 10 * math.log10(players * VIOLIN_W / (4 * math.pi * distance_m**2) / QUIET_W_M2)


def gain_db(players: float) -> float:
    """What so many equal sounds have over one, dB."""
    return 10 * math.log10(players)


def step_db(players: int) -> float:
    """What one more adds to so many, dB."""
    return 10 * math.log10(1 + 1 / players)


def loudness_times(more_db: float, doubling_db: float) -> float:
    """How many times as loud a sound ``more_db`` higher is, if ``doubling_db`` make it twice as loud."""
    return 2 ** (more_db / doubling_db)


@dataclass(frozen=True)
class DecibelFigures:
    """What the page shows."""

    level_db: float
    #: Over one violin at the same place.
    gain_db: float
    #: What one more would add, and whether that is noticed.
    step_db: float
    step_heard: bool
    #: Against one violin at :data:`COMPARED_M`: decibels, and times as loud.
    more_db: float
    loudness: float
    #: By the chosen rule: decibels, players and times the distance for twice and half as loud.
    doubling_db: float
    double_players: float
    half_distance: float


def figures(p: Players) -> DecibelFigures:
    """The figures of one setting."""
    doubling = RULES[p.rule]
    more = level_db(p.players, p.distance_m) - level_db(1, COMPARED_M)
    step = step_db(p.players)
    return DecibelFigures(
        level_db=level_db(p.players, p.distance_m),
        gain_db=gain_db(p.players),
        step_db=step,
        step_heard=step >= NOTICED_DB,
        more_db=more,
        loudness=loudness_times(more, doubling),
        doubling_db=doubling,
        double_players=10 ** (doubling / 10),
        half_distance=10 ** (doubling / 20),
    )
