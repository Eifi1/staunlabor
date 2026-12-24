"""The cricket that tells the temperature (the page ``cricket``): count its chirps, add a number, read degrees.

The snowy tree cricket of North America (*Oecanthus fultoni*) chirps evenly, the faster the warmer it is.

**The line** (:func:`rate_min`). T. J. Walker recorded crickets from Ohio in the laboratory and drew a straight
line through their chirps a minute over the temperature (Ann. Entomol. Soc. Am. 55, 1962, Fig. 12):
``N = 4.560·F − 184.53``, ``F`` in degrees Fahrenheit. The same species west of the Great Plains sings faster: its
line here is the recipe of Walker's "Singing Insects of North America" turned round (count for 12.5 s, add 38, so
``N = 4.8·(F − 38)``). Riley's tree cricket, which looks almost the same, sings far slower: its line is read off
line C of Walker's Fig. 13, B. B. Fulton's data from Oregon, ``N = 2.8·F − 104.7``, good to about two chirps.

**The recipe** (:data:`RECIPES`). A line ``N = k·(F − F₀)`` read backwards is ``F = N/k + F₀``. Whoever counts for
``60/k`` seconds counts exactly ``F − F₀`` chirps, and has only to add ``F₀``. Walker's line has ``60/k`` = 13.2 s
and ``F₀`` = 40.5 °F, hence his "13 seconds, add 40"; in Celsius the same line has 7.3 s and 4.7 °C, which the page
rounds to 7 and 5 (derived here, no source has it). A. E. Dolbear's rule of 1897, ``T = 50 + (N − 40)/4``, is
"15 seconds, add 40"; Walker found it too slow and doubted it.

**The count** (:func:`chirps`). Whole chirps only: the count begins half a gap before the first one, so it is
the expected number rounded.

**The spread** (:func:`spread_c`). The 35 recordings that can be told apart in Walker's Fig. 12, read off the print
(:data:`MEASURED`; the lean of the scan taken out, to half a degree Fahrenheit and about one chirp), lie about the
line by a root mean square given here in degrees.

**Against a fixed Q10** (:func:`steady_min`). Chemical reactions often speed up by the same factor for every ten
degrees. The curve that does so and meets the line at 15 and 25 °C has the factor :func:`q10`; a straight line has
no fixed one, so the two part in the cold and in the heat.

**Where it ends.** Fulton (1925) names 48 °F as "near the lower limit of the singing range": below it the model is
silent. The recordings of Fig. 12 run from 64 to 88 °F; below and above them Walker's line is only drawn on, and
the figures say so for the eastern cricket (``below``, ``beyond``). How far the other two were measured is not said.

**What it leaves out.** Differences from one cricket to the next (told as the spread, not drawn), a cricket warmer
or colder than the air, the bend towards faster chirps the Besseys saw below 60 °F (1898), pauses, and the grouping
of the pulses within a chirp. Riley's cricket is given the snowy one's pulse rate; Walker found it slightly lower.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The crickets' lines, chirps a minute over °F: slope and intercept.
LINES = {"east": (4.560, -184.53), "west": (4.8, -182.4), "riley": (2.8, -104.7)}
#: Pulses in the commonest chirp of each (Walker 1962: 8 in three quarters of the snowy cricket's, 11 in Riley's).
PULSES = {"east": 8, "west": 8, "riley": 11}
#: The pulses a second within a chirp over °F (Walker 1962, Fig. 10).
PULSE_LINE = (1.243, -43.94)
#: The recipes: how long to count, s; what to add; whether the sum is °F or °C.
RECIPES = {
    "celsius": (7.0, 5.0, "C"),
    "walker": (13.0, 40.0, "F"),
    "west": (12.5, 38.0, "F"),
    "dolbear": (15.0, 40.0, "F"),
}
#: The coldest it sings, and the coolest and the warmest recorded in Fig. 12, °F.
COLDEST_F = 48.0
COOLEST_F = 64.0
WARMEST_F = 88.0
#: The slider's ends, °C.
TEMP_C = (5.0, 35.0)
#: Where the curve with a fixed Q10 meets the line, °C; the second place is ten degrees on.
MEETS_C = 15.0
#: Walker's Fig. 12, read off the print: °F and chirps a minute.
MEASURED = (
    (64.0, 111.0),
    (64.0, 109.0),
    (66.0, 111.0),
    (66.0, 109.0),
    (68.0, 129.0),
    (69.0, 135.0),
    (70.0, 137.0),
    (70.0, 136.0),
    (70.0, 136.0),
    (70.0, 135.0),
    (70.0, 132.0),
    (70.0, 129.0),
    (74.0, 153.0),
    (75.0, 158.0),
    (75.0, 156.0),
    (75.0, 155.0),
    (75.5, 159.0),
    (75.5, 165.0),
    (76.0, 166.0),
    (76.0, 175.0),
    (76.0, 155.0),
    (77.0, 169.0),
    (79.0, 180.0),
    (79.0, 184.0),
    (79.0, 170.0),
    (80.0, 183.0),
    (80.0, 181.0),
    (79.5, 179.0),
    (80.0, 179.0),
    (80.0, 177.0),
    (80.0, 174.0),
    (84.0, 200.0),
    (85.0, 207.0),
    (88.0, 229.0),
    (88.0, 209.0),
)


@dataclass(frozen=True)
class Setup:
    #: The temperature, °C; which cricket sings (:data:`LINES`); which recipe is used (:data:`RECIPES`).
    temp_c: float = 20.0
    singer: str = "east"
    recipe: str = "celsius"

    def __post_init__(self) -> None:
        if not TEMP_C[0] <= self.temp_c <= TEMP_C[1]:
            raise ValueError("the evening is 5 to 35 degrees Celsius warm")
        if self.singer not in LINES:
            raise ValueError("the cricket is an eastern or a western snowy tree cricket or Riley's")
        if self.recipe not in RECIPES:
            raise ValueError("the recipe is one of the page's four")


def fahrenheit(temp_c: float) -> float:
    return temp_c * 9 / 5 + 32


def celsius(temp_f: float) -> float:
    return (temp_f - 32) * 5 / 9


def rate_min(singer: str, temp_c: float) -> float:
    """``N = k·F + b``: chirps a minute on the cricket's straight line."""
    slope, intercept = LINES[singer]
    return slope * fahrenheit(temp_c) + intercept


def q10(singer: str) -> float:
    """How many times faster the line is at 25 °C than at 15 °C."""
    return rate_min(singer, MEETS_C + 10) / rate_min(singer, MEETS_C)


def steady_min(singer: str, temp_c: float) -> float:
    """``N = N₁₅·Q10^((T − 15)/10)``: chirps a minute if ten degrees always gave the same factor."""
    return rate_min(singer, MEETS_C) * q10(singer) ** ((temp_c - MEETS_C) / 10)


def chirps(rate: float, seconds: float) -> int:
    """Whole chirps begun after ``seconds``, at ``rate`` a minute, the first of them half a gap after the start."""
    return math.floor(rate * seconds / 60 + 0.5)


def spread_c() -> float:
    """How far Walker's recordings lie from his line, root mean square, as degrees Celsius."""
    slope, _ = LINES["east"]
    squares = [(n - rate_min("east", celsius(f))) ** 2 for f, n in MEASURED]
    return math.sqrt(sum(squares) / len(squares)) / slope * 5 / 9


@dataclass(frozen=True)
class CricketFigures:
    #: Whether it sings at all; whether it is cooler or warmer than at any recording of Fig. 12
    #: (the eastern cricket's alone, as its line is).
    sings: bool
    below: bool
    beyond: bool
    #: Chirps a minute on the line, and with a fixed Q10; naught when silent.
    rate_min: float
    steady_min: float
    #: The pulses in a chirp, and how many a second it makes; naught when silent.
    pulses: int
    pulse_rate_s: float
    #: Whole chirps in the recipe's time; the reading, °C and °F, and how much too warm it is, °C; None when silent.
    count: int
    reading_c: float | None
    reading_f: float | None
    error_c: float | None
    #: What one chirp more adds to the reading, °C, and how far crickets lie from the line, °C.
    worth_c: float
    spread_c: float
    #: How many times faster the cricket is at 25 °C than at 15 °C.
    q10: float


def figures(s: Setup) -> CricketFigures:
    """The page's numbers for one evening, one cricket and one recipe."""
    warm_f = fahrenheit(s.temp_c)
    sings = warm_f >= COLDEST_F
    rate = rate_min(s.singer, s.temp_c) if sings else 0.0
    seconds, add, scale = RECIPES[s.recipe]
    count = chirps(rate, seconds)
    total = count + add
    reading_c = total if scale == "C" else celsius(total)
    return CricketFigures(
        sings=sings,
        below=sings and s.singer == "east" and warm_f < COOLEST_F,
        beyond=s.singer == "east" and warm_f > WARMEST_F,
        rate_min=rate,
        steady_min=steady_min(s.singer, s.temp_c) if sings else 0.0,
        pulses=PULSES[s.singer] if sings else 0,
        pulse_rate_s=PULSE_LINE[0] * warm_f + PULSE_LINE[1] if sings else 0.0,
        count=count,
        reading_c=reading_c if sings else None,
        reading_f=fahrenheit(reading_c) if sings else None,
        error_c=reading_c - s.temp_c if sings else None,
        worth_c=1.0 if scale == "C" else 5 / 9,
        spread_c=spread_c(),
        q10=q10(s.singer),
    )
