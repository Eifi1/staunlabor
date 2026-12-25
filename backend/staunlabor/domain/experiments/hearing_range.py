"""The tone only the young hear (the page ``hearingage``): how strong a tone of a given pitch must be for the typical ear of a
given age, and so up to which age a rising tone is still heard.

**The young ear** (:data:`QUIET_DB`): the faintest tone the median of young people with normal hearing hears, both ears open to a
sound from the front, ISO 389-7's values as K. Kurakata, T. Mizunami and K. Matsushita print them ("Percentiles of normal
hearing-threshold distribution under free-field listening conditions in numerical form", *Acoust. Sci. & Tech.* 26, 447, 2005,
table 2, P50).

**What the years add** (:func:`loss_db`), a power of the years since 18, a different one for each pitch::

    H = α·(Y − 18)^β

Up to 8 kHz α and β are ISO 7029:2017's (formula 1 and table 1, read in the open sample of the standard), for men and for women.
From 9 to 16 kHz they are those M. Jilek, D. Šuta and J. Syka fitted to 411 people of 16 to 70 years ("Reference hearing
thresholds in an extended frequency range as a function of age", *J. Acoust. Soc. Am.* 136, 1821, 2014, abstract), one fit for
both. Both were measured on people with healthy ears.

**The step of this page**: the two are added, and between the thirteen pitches the sum runs straight over the logarithm of the
pitch. A tone of ``L`` decibels is heard where the sum is ``L`` or less. The ear's upper end at that strength
(:func:`edge_hz`) and the last age that still hears it (:func:`last_age`) follow.

**Left out**: how widely ears of one age differ (at 16 kHz by a standard deviation of 17.5 dB among the young already, in the
same paper), noise, illness, what lies above 16 kHz, where no fit was found, and any loudspeaker. Other people measured
differ, some by tens of decibels up there. Not a hearing test.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The pitches with a measured value, Hz.
PITCHES_HZ = (
    *(1000.0, 1500.0, 2000.0, 3000.0, 4000.0, 6000.0, 8000.0),
    *(9000.0, 10000.0, 11200.0, 12500.0, 14000.0, 16000.0),
)
#: The faintest tone the median young ear hears at each, dB.
QUIET_DB = (2.4, 2.4, -1.3, -5.8, -5.4, 4.3, 12.6, 13.9, 13.9, 13.0, 12.3, 18.4, 40.2)
#: α and β up to 8 kHz, ISO 7029:2017.
MEN = (
    *((7.02e-4, 2.494), (1.09e-3, 2.446), (1.56e-3, 2.404), (2.54e-3, 2.350), (3.40e-3, 2.325), (4.53e-3, 2.315)),
    (5.06e-3, 2.328),
)
WOMEN = (
    *((2.21e-4, 2.805), (2.53e-4, 2.813), (3.12e-4, 2.792), (4.88e-4, 2.728), (7.37e-4, 2.660), (1.47e-3, 2.539)),
    (2.53e-3, 2.439),
)
#: And from 9 kHz on, Jilek, Šuta and Syka 2014.
HIGH = ((0.021, 2.0), (0.024, 2.0), (0.029, 2.0), (0.24, 1.5), (0.32, 1.5), (0.36, 1.5))

#: The ages the fits begin with and end at, years.
FIRST_AGE = 18.0
LAST_AGE = 70.0
#: The six people on the page.
AGES = (20.0, 30.0, 40.0, 50.0, 60.0, 70.0)
#: How strong the page's tone can be, dB.
LEVEL_DB = (40.0, 80.0)
#: Halvings of the span of ages: far below a second of a life.
HALVINGS = 60

Ears = Literal["men", "women"]


@dataclass(frozen=True)
class Tone:
    """A pure tone of ``hz``, ``level_db`` strong where the listener is, and whose ears hear it."""

    hz: float = 1000.0
    level_db: float = 60.0
    ears: Ears = "men"

    def __post_init__(self) -> None:
        # Written so that not-a-number is refused too.
        if not PITCHES_HZ[0] <= self.hz <= PITCHES_HZ[-1]:
            raise ValueError("the tone has 1000 to 16000 Hz")
        if not LEVEL_DB[0] <= self.level_db <= LEVEL_DB[1]:
            raise ValueError("the tone is 40 to 80 dB strong")
        if self.ears not in ("men", "women"):
            raise ValueError("the ears are men's or women's")


@dataclass(frozen=True)
class HearingFigures:
    """``hears``: which of the six typical ears hear the tone; ``edges_hz``: the highest tone of this strength each of them
    hears, 16 kHz standing for that and more; ``last_age``: up to which age the tone is heard, 70 standing for that and more,
    None if at no age from 18 on; ``young_db`` and ``middle_db``: how strong this pitch must be at 20 and at 40."""

    hears: tuple[bool, ...]
    edges_hz: tuple[float, ...]
    last_age: float | None
    young_db: float
    middle_db: float


def loss_db(index: int, age: float, ears: Ears) -> float:
    """What the years since 18 have added to the faintest tone heard at the pitch ``index``, dB."""
    alpha, beta = ((MEN if ears == "men" else WOMEN) + HIGH)[index]
    return alpha * (age - FIRST_AGE) ** beta


def _measured_db(index: int, age: float, ears: Ears) -> float:
    return QUIET_DB[index] + loss_db(index, age, ears)


def needed_db(hz: float, age: float, ears: Ears) -> float:
    """The faintest tone of ``hz`` the typical ear of ``age`` hears, dB."""
    k = 1
    while PITCHES_HZ[k] < hz:
        k += 1
    low, high = _measured_db(k - 1, age, ears), _measured_db(k, age, ears)
    return low + (high - low) * math.log(hz / PITCHES_HZ[k - 1]) / math.log(PITCHES_HZ[k] / PITCHES_HZ[k - 1])


def edge_hz(level_db: float, age: float, ears: Ears) -> float:
    """The highest tone of ``level_db`` the typical ear of ``age`` hears, Hz; 16 kHz if it hears that one too."""
    # 1000 Hz is heard at every age and strength the page has.
    low = _measured_db(0, age, ears)
    for k in range(1, len(PITCHES_HZ)):
        high = _measured_db(k, age, ears)
        if high > level_db:
            return PITCHES_HZ[k - 1] * (PITCHES_HZ[k] / PITCHES_HZ[k - 1]) ** ((level_db - low) / (high - low))
        low = high
    return PITCHES_HZ[-1]


def last_age(tone: Tone) -> float | None:
    """Up to which age the typical ear hears the tone, by halving the span: every year adds to what is needed."""
    low, high = FIRST_AGE, LAST_AGE
    if needed_db(tone.hz, low, tone.ears) > tone.level_db:
        return None
    if needed_db(tone.hz, high, tone.ears) <= tone.level_db:
        return high
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if needed_db(tone.hz, middle, tone.ears) <= tone.level_db:
            low = middle
        else:
            high = middle
    return low


def figures(tone: Tone) -> HearingFigures:
    """The page's figures for one tone."""
    return HearingFigures(
        hears=tuple(needed_db(tone.hz, age, tone.ears) <= tone.level_db for age in AGES),
        edges_hz=tuple(edge_hz(tone.level_db, age, tone.ears) for age in AGES),
        last_age=last_age(tone),
        young_db=needed_db(tone.hz, AGES[0], tone.ears),
        middle_db=needed_db(tone.hz, AGES[2], tone.ears),
    )
