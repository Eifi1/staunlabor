"""One voice against the orchestra (the page ``singersformant``): a man sings a vowel over an orchestra's average spectrum. If he
draws the third to fifth resonance of his vocal tract together near 2.8 kHz, his partials there rise above the orchestra,
at the same overall level at which the spoken vowel's all lie under it.

**The orchestra** (:func:`orchestra_line_db`). Sundberg (*STL-QPSR* 13(2–3), 61, 1972) averaged three recordings: "a curve with a
peak at 450 Hz and an average slope of about 9 dB/octave above this frequency". As he reckons there (90 dB overall, 65 at
3 kHz), the line's peak is put at the overall level; no single band can hold more, so this favours the orchestra. Below
450 Hz the line is held level, this page's own step (his three curves fall a little there).

**The voice** (:func:`envelope_db`). A source whose partials fall 12 dB an octave, radiation at the lips adding 6, and the
vocal tract's resonances: five as Klatt's product (:func:`vowel_tubes.transfer`, with his widths), those above the fifth of a
17.5 cm tube, which "occur at the odd multiples of 500 Hz" (Sundberg, *The NATS Journal*, March/April 1988), with no
width. The lowest two stay at 500 and 1000 Hz; the other three stand evenly spaced, ``centre ∓ span/2``. Speaking: 2.5, 3.5
and 4.5 kHz, normal in Sundberg's *STL-QPSR* 36(2–3), 83 (1995). Singing: 2.5, 2.8 and 3.1 kHz, after one bass's [a] of 2.48,
2.73 and 3.10 kHz (*STL-QPSR* 11(4), 21, 1970, Table III-A-I, B1, mezzo-forte).

**Heard** is every partial that reaches the orchestra's line: Sundberg's rough rule of 1972 ("every partial that is of the
same order of magnitude as the masker spectral level is likely to contribute").

What the model leaves out: that a louder voice gains more at the top than at the bottom (12 to 15 dB there for 10 overall),
that several partials in one of the ear's bands help each other, vibrato, words, the hall, and that an orchestra's level
moves; its answer for loud singing is therefore too small, and the page says so. No time loop, no route: the page's port
(``simulate/singersformant.ts``) gives the same figures.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.vowel_tubes import transfer

#: The orchestra's average spectrum: where it is strongest, Hz, and how it falls above, dB an octave.
PEAK_HZ = 450.0
FALL_DB = 9.0
#: The voice's source and what the lips add, dB an octave.
SOURCE_DB = -12.0
LIPS_DB = 6.0
#: The two lowest resonances, which make the vowel, Hz.
VOWEL_HZ = (500.0, 1000.0)
#: The upper three as in speech: the middle one and how far the outer two lie apart, Hz.
SPEAKING_HZ = (3500.0, 2000.0)
#: And as a bass sang them.
SINGING_HZ = (2800.0, 600.0)
#: A straight tube's lowest resonance, Hz, and the last of those above the fifth that is multiplied out.
TUBE_HZ = 500.0
LAST = 100
#: From here on a partial counts as high, Hz, and up to here partials are reckoned.
HIGH_HZ = 2000.0
TOP_HZ = 5000.0
#: How far the third resonance must stand above what speech lets one expect for Sundberg to call it a singer's formant, dB.
CLEAR_DB = 6.0

VOICE_DB = (70.0, 100.0)
ORCHESTRA_DB = (70.0, 100.0)
PITCH_HZ = (80.0, 400.0)
CENTRE_HZ = (2200.0, 3800.0)
SPAN_HZ = (500.0, 2000.0)


def _within(what: str, value: float, bounds: tuple[float, float]) -> None:
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError(f"{what} is {bounds[0]:g} to {bounds[1]:g}")


@dataclass(frozen=True)
class Setup:
    """The voice and the orchestra; the page starts with a voice whose resonances stand as in speech."""

    #: The voice's level, all partials together, dB.
    voice_db: float = 87.0
    #: The orchestra's level, dB.
    orchestra_db: float = 90.0
    #: The note, Hz.
    pitch_hz: float = 147.0
    #: The fourth resonance, Hz, and how far the third and the fifth lie apart.
    centre_hz: float = SPEAKING_HZ[0]
    span_hz: float = SPEAKING_HZ[1]

    def __post_init__(self) -> None:
        _within("the voice's level in dB", self.voice_db, VOICE_DB)
        _within("the orchestra's level in dB", self.orchestra_db, ORCHESTRA_DB)
        _within("the note in Hz", self.pitch_hz, PITCH_HZ)
        _within("the fourth resonance in Hz", self.centre_hz, CENTRE_HZ)
        _within("the span of the upper resonances in Hz", self.span_hz, SPAN_HZ)


def resonances_hz(centre_hz: float, span_hz: float) -> tuple[float, ...]:
    """The five lowest resonances, Hz: the vowel's two, and the upper three round ``centre_hz``."""
    return (*VOWEL_HZ, centre_hz - span_hz / 2, centre_hz, centre_hz + span_hz / 2)


def _above_fifth(hz: float) -> float:
    """What the tube's resonances above the fifth add at ``hz``, as a factor: ``Π 1/(1 − (f/f_n)²)``, the ones beyond the
    last multiplied out by the first term of their sum, ``Σ 1/(2n − 1)² ≈ 1/(4N)``."""
    x = hz / TUBE_HZ
    out = math.exp(x * x / (4 * LAST))
    for n in range(6, LAST + 1):
        out /= 1 - (x / (2 * n - 1)) ** 2
    return out


def envelope_db(hz: float, resonances: tuple[float, ...]) -> float:
    """How strong a partial at ``hz`` leaves the lips, dB against an arbitrary level: source, tract and lips."""
    tract = 20 * math.log10(transfer(hz, resonances) * _above_fifth(hz))
    return tract + (SOURCE_DB + LIPS_DB) * math.log2(hz / TUBE_HZ)


def orchestra_line_db(orchestra_db: float, hz: float) -> float:
    """The orchestra's average spectrum at ``hz``, dB: its level up to 450 Hz, 9 dB an octave less above."""
    return orchestra_db - FALL_DB * max(0.0, math.log2(hz / PEAK_HZ))


def _notes_hz(s: Setup) -> tuple[float, ...]:
    return tuple(n * s.pitch_hz for n in range(1, int(TOP_HZ / s.pitch_hz) + 1))


def offset_db(s: Setup) -> float:
    """What turns :func:`envelope_db` into levels: with it the partials' powers add up to the voice's level, dB."""
    resonances = resonances_hz(s.centre_hz, s.span_hz)
    return s.voice_db - 10 * math.log10(sum(10 ** (envelope_db(hz, resonances) / 10) for hz in _notes_hz(s)))


@dataclass(frozen=True)
class Partial:
    hz: float
    #: Its level, dB, and how far that stands above the orchestra's line.
    level_db: float
    over_db: float


def partials(s: Setup) -> tuple[Partial, ...]:
    """The note's partials up to :data:`TOP_HZ`."""
    resonances = resonances_hz(s.centre_hz, s.span_hz)
    offset = offset_db(s)
    levels = [(hz, envelope_db(hz, resonances) + offset) for hz in _notes_hz(s)]
    return tuple(Partial(hz, db, db - orchestra_line_db(s.orchestra_db, hz)) for hz, db in levels)


@dataclass(frozen=True)
class SingerFigures:
    #: The partial below 2 kHz and the one above that stand best against the orchestra: Hz, and dB over its line.
    low_hz: float
    low_db: float
    high_hz: float
    high_db: float
    #: How many partials reach the line, below 2 kHz and above.
    heard_low: int
    heard_high: int
    #: The overall level at which the first partial reaches the line, dB.
    needed_db: float
    #: What part of the voice's power lies above 2 kHz.
    high_share: float
    #: The third resonance's level against the first's, dB, and how far that is above speech's.
    third_db: float
    excess_db: float
    #: Whether that is enough for Sundberg's proposal of 1995 to speak of a singer's formant.
    ringing: bool


def _third_db(centre_hz: float, span_hz: float) -> float:
    resonances = resonances_hz(centre_hz, span_hz)
    return envelope_db(resonances[2], resonances) - envelope_db(resonances[0], resonances)


def figures(s: Setup) -> SingerFigures:
    """The page's numbers for ``s``."""
    every = partials(s)
    low = [p for p in every if p.hz < HIGH_HZ]
    high = [p for p in every if p.hz >= HIGH_HZ]
    best_low = max(low, key=lambda p: p.over_db)
    best_high = max(high, key=lambda p: p.over_db)
    third = _third_db(s.centre_hz, s.span_hz)
    excess = third - _third_db(*SPEAKING_HZ)
    return SingerFigures(
        low_hz=best_low.hz,
        low_db=best_low.over_db,
        high_hz=best_high.hz,
        high_db=best_high.over_db,
        heard_low=sum(p.over_db >= 0 for p in low),
        heard_high=sum(p.over_db >= 0 for p in high),
        needed_db=s.voice_db - max(best_low.over_db, best_high.over_db),
        high_share=sum(10 ** ((p.level_db - s.voice_db) / 10) for p in high),
        third_db=third,
        excess_db=excess,
        ringing=excess >= CLEAR_DB,
    )
