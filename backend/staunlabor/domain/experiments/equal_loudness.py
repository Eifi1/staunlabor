"""Equally loud is not equally strong: how strong a pure tone of any pitch must be to seem as loud as one of
1000 Hz, and what turning both down by the same amount does to the two.

**The contours** (:func:`level_db`). ISO 226 gives, for 29 pitches a third of an octave apart, the sound pressure level at
which a pure tone seems as loud as a 1000 Hz tone of ``L_N`` decibels; that is called ``L_N`` phon. The equation is the
one Suzuki, Takeshima and Kurakata print for the edition of 2003 ("Revision of ISO 226 'Normal Equal-Loudness-Level
Contours' from 2003 to 2023 edition", Acoust. Sci. & Tech. 45 (2024) 1, doi 10.1250/ast.e23.66)::

    L_f = 10/α·lg A + 94 − L_U,
    A   = 4.47e-3·(10^(0.025·L_N) − 1.15) + [0.4·10^((T_f + L_U)/10 − 9)]^α

with three numbers a pitch: the threshold ``T_f``, the ear's transfer ``L_U`` and the exponent ``α`` with which loudness
grows. They are read from two open programs that agree in all 87 numbers, the University of Surrey's
``iosr.auditory.iso226`` and the weblog The Cracked Bassoon's "Equal-loudness contours"; the standard itself is sold and was
not read. The edition of 2023 differs by 0.6 dB at most, says the review, whose authors worked on both. At 1000 Hz the level is the phon by definition.

**Backwards** (:func:`phon_of`). The same equation solved for ``L_N``: how loud a tone of a given strength is.

**Where it holds.** 20 to 90 phon up to 4000 Hz, 20 to 80 above; the page keeps to 20 to 80. Between the threshold and 20
phon there were few measurements, so there the page says "fainter than 20 phon" and gives no number.

**The A-weighting** (:func:`a_weight_db`). The one fixed curve a sound level meter takes a level's low pitches down by, at
any loudness: IEC 61672's formula as Wikipedia's "A-weighting" prints it.

Left out: noise, music and speech, which are no pure tones (their loudness adds up over the pitches), other ears than the
average of young people with normal hearing (the measured levels scatter by 5 to 6 dB), headphones and sound from the
side, and the pitches between the 29.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The 29 pitches, Hz.
HZ = (
    *(20.0, 25.0, 31.5, 40.0, 50.0, 63.0, 80.0, 100.0, 125.0, 160.0, 200.0, 250.0, 315.0, 400.0, 500.0, 630.0, 800.0),
    *(1000.0, 1250.0, 1600.0, 2000.0, 2500.0, 3150.0, 4000.0, 5000.0, 6300.0, 8000.0, 10000.0, 12500.0),
)
#: The exponent of loudness at each.
ALPHA = (
    *(0.532, 0.506, 0.480, 0.455, 0.432, 0.409, 0.387, 0.367, 0.349, 0.330, 0.315, 0.301, 0.288, 0.276, 0.267),
    *(0.259, 0.253, 0.250, 0.246, 0.244, 0.243, 0.243, 0.243, 0.242, 0.242, 0.245, 0.254, 0.271, 0.301),
)
#: What the ear passes on to the inner ear, dB against 1000 Hz.
TRANSFER_DB = (
    *(-31.6, -27.2, -23.0, -19.1, -15.9, -13.0, -10.3, -8.1, -6.2, -4.5, -3.1, -2.0, -1.1, -0.4, 0.0, 0.3, 0.5, 0.0),
    *(-2.7, -4.1, -1.0, 1.7, 2.5, 1.2, -2.1, -7.1, -11.2, -10.7, -3.1),
)
#: The faintest tone an average young ear hears, dB.
THRESHOLD_DB = (
    *(78.5, 68.7, 59.5, 51.1, 44.0, 37.5, 31.5, 26.5, 22.1, 17.9, 14.4, 11.4, 8.6, 6.2, 4.4, 3.0, 2.2, 2.4, 3.5),
    *(1.7, -1.3, -4.2, -6.0, -5.4, -1.5, 6.0, 12.6, 13.9, 12.3),
)
#: The pitch every other is compared with, Hz.
REFERENCE_HZ = 1000.0
#: The loudness levels the page keeps to, phon.
PHON = (20.0, 80.0)
#: Where the first loudness may stand, phon.
LOUD_PHON = (40.0, 80.0)

#: How a tone that was turned down is heard: with a loudness level, fainter than the contours reach, or not at all.
Heard = Literal["heard", "faint", "silent"]


@dataclass(frozen=True)
class Knob:
    """Two tones, 1000 Hz and ``hz``, both ``loud_phon`` loud, then both turned down by ``down_db``."""

    hz: float = 50.0
    loud_phon: float = 80.0
    down_db: float = 30.0

    def __post_init__(self) -> None:
        if self.hz not in HZ:
            raise ValueError("the pitch is one of the standard's 29, 20 Hz to 12.5 kHz")
        if not LOUD_PHON[0] <= self.loud_phon <= LOUD_PHON[1]:
            raise ValueError("the tones start at 40 to 80 phon")
        if not 0 <= self.down_db <= self.loud_phon - PHON[0]:
            raise ValueError("1000 Hz stays at 20 phon or more")


@dataclass(frozen=True)
class EqualloudFigures:
    """The page's figures: ``quiet_phon``, how loud 1000 Hz still is; ``mixed_db``, how strong the other tone was at first, and
    ``now_db`` is; ``needed_db``, how strong it would have to be now to be as loud as 1000 Hz, ``missing_db`` what it lacks;
    ``extra_db`` and ``power``, that strength over 1000 Hz's in decibels and as a ratio of powers; ``phon``, how loud it is
    now (below 20 the standard has no say, so read ``heard`` first; naught when it is not heard); ``weight_db``, what the A-weighting takes off at this pitch."""

    quiet_phon: float
    mixed_db: float
    now_db: float
    needed_db: float
    missing_db: float
    extra_db: float
    power: float
    phon: float
    heard: Heard
    weight_db: float


def _grown(alpha: float, threshold_db: float, transfer_db: float) -> float:
    """The equation's second term: what the threshold's strength comes to."""
    return (0.4 * 10 ** ((threshold_db + transfer_db) / 10 - 9)) ** alpha


def level_db(hz: float, phon: float) -> float:
    """How strong a tone of ``hz`` is that seems as loud as ``phon`` decibels at 1000 Hz, dB."""
    if hz == REFERENCE_HZ:
        return phon
    i = HZ.index(hz)
    alpha, transfer = ALPHA[i], TRANSFER_DB[i]
    a = 4.47e-3 * (10 ** (0.025 * phon) - 1.15) + _grown(alpha, THRESHOLD_DB[i], transfer)
    return 10 / alpha * math.log10(a) - transfer + 94


def phon_of(hz: float, db: float) -> float:
    """How loud a tone of ``hz`` and ``db`` is, phon; for tones over their threshold."""
    if hz == REFERENCE_HZ:
        return db
    i = HZ.index(hz)
    alpha, transfer = ALPHA[i], TRANSFER_DB[i]
    a = 10 ** (alpha * (db + transfer - 94) / 10)
    return 40 * math.log10((a - _grown(alpha, THRESHOLD_DB[i], transfer)) / 4.47e-3 + 1.15)


def _a_response(hz: float) -> float:
    f2 = hz * hz
    below = (f2 + 20.6**2) * math.sqrt((f2 + 107.7**2) * (f2 + 737.9**2)) * (f2 + 12194**2)
    return 12194**2 * f2 * f2 / below


def a_weight_db(hz: float) -> float:
    """What the A-weighting adds to a level at ``hz``, dB: naught at 1000 Hz, less than naught in the bass."""
    return 20 * math.log10(_a_response(hz) / _a_response(REFERENCE_HZ))


def figures(knob: Knob) -> EqualloudFigures:
    """Both tones before and after the knob is turned."""
    quiet = knob.loud_phon - knob.down_db
    mixed = level_db(knob.hz, knob.loud_phon)
    now, needed = mixed - knob.down_db, level_db(knob.hz, quiet)
    heard: Heard = "heard"
    if now < THRESHOLD_DB[HZ.index(knob.hz)]:
        heard = "silent"
    elif now < level_db(knob.hz, PHON[0]):
        heard = "faint"
    return EqualloudFigures(
        quiet_phon=quiet,
        mixed_db=mixed,
        now_db=now,
        needed_db=needed,
        missing_db=needed - now,
        extra_db=needed - quiet,
        power=10 ** ((needed - quiet) / 10),
        phon=0.0 if heard == "silent" else phon_of(knob.hz, now),
        heard=heard,
        weight_db=a_weight_db(knob.hz),
    )


def contour(phon: float) -> list[tuple[float, float]]:
    """One line of the chart: every pitch and how strong it must be."""
    if not PHON[0] <= phon <= PHON[1]:
        raise ValueError("the contours run from 20 to 80 phon")
    return [(hz, level_db(hz, phon)) for hz in HZ]
