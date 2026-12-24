"""What the ear leaves out: which tones of a sound another one hides, and how few
bits are enough for the rest (the page ``masking``).

**The threshold in quiet** (:func:`quiet_db`). How loud a tone must be for a young
listener with acute hearing to hear it with nothing else sounding: Terhardt's
approximation as T. Painter and A. Spanias print it ("Perceptual coding of digital
audio", *Proc. IEEE* 88(4), 2000, eq. 1),
``T_q = 3.64·f^−0.8 − 6.5·e^(−0.6(f − 3.3)²) + 10⁻³·f⁴`` with ``f`` in kHz.

**The ear's own scale** (:func:`bark`). The inner ear sorts pitches by place; equal
steps along it are not equal steps in hertz. Zwicker's critical band rate, eq. 3 there:
``z = 13·arctan(0.00076·f) + 3.5·arctan((f/7500)²)``, in Bark, 24 of them up to
15.5 kHz; the bands' edges are Zwicker's rounded table (Wikipedia, "Bark scale").

**What a tone hides** (:func:`masked_db`). The threshold a tone of level ``P`` raises
round itself, by MPEG-1's psychoacoustic model 1 for tones (eqs. 30 and 31 there):
``P − 0.275·z − 6.025 + SF(Δz, P)``, ``SF`` made of straight pieces over the distance in
Bark: steep below the tone, gentle above it, and the gentler the louder. The source cuts
``SF`` off three Bark below and eight above, "for computational efficiency"; here the
outer pieces go on (**this module's own step**), or a loud tone's threshold would end in
a cliff.

**Together** (:func:`threshold_db`). The quiet threshold and every tone's own add as
powers (eq. 33).

**Who is heard** (:func:`judge`). From the loudest down, a tone is kept if it reaches the
threshold the ones kept so far leave; only kept tones hide others. So what is left out is
hidden by what remains (derived; the standard drops maskers by other rules).

**The bits** (:func:`bits_by_band`, derived). A number of ``b`` bits puts its rounding
noise ``20·log₁₀2 = 6.02`` dB a bit below the signal (Wikipedia, "Quantization (signal
processing)"). In every critical band the noise has to stay under the lowest threshold
in it: ``b = ⌈(P − T_low)/6.02⌉`` for the band's strongest tone, at least one, and naught in a
band without a heard one. A band ``B`` hertz wide needs ``2·B`` numbers a second, so the bits a second are
``Σ 2·B·b``, against 16 bits 44,100 times a second for one channel of a CD.

**What it leaves out.** The ear as it is: the threshold in quiet and the masking differ
from one person to the next, and near each other two tones beat, which is heard although
the model hides one. Noise as a masker, which hides more than a tone. Masking in time: 1 to
2 ms before a loud sound, 50 to 300 ms after it (Painter and Spanias, II-D), which mp3 uses
too. That a tone hides noise less well than the formula says: measured, 1 kHz at 80 dB just
hides a band of noise at 56 dB. Of mp3 itself its filter bank, its packing of the numbers
without loss, the two channels' likeness, its real allocation. How loud the page is played.

No random number, no time loop: closed forms, so the browser port
(``simulate/masking.ts``) gives the same figures.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

Kind = Literal["two", "chord"]
KINDS: tuple[Kind, ...] = ("two", "chord")
State = Literal["heard", "masked", "quiet"]

#: Zwicker's critical bands: their edges, Hz.
EDGES_HZ = (20, 100, 200, 300, 400, 510, 630, 770, 920, 1080, 1270, 1480, 1720)
EDGES_HZ += (2000, 2320, 2700, 3150, 3700, 4400, 5300, 6400, 7700, 9500, 12000, 15500)
#: Into how many steps a band is cut to find the lowest threshold in it.
CUTS = 8

#: What one more bit takes off the rounding noise, dB.
DB_PER_BIT = 20 * math.log10(2)
#: The CD: bits a sample, samples a second, channels; and a usual mp3, kbit/s, both channels.
CD_BITS = 16
CD_HZ = 44_100
CD_CHANNELS = 2
MP3_KBIT = 128

#: The chord: a major triad in equal temperament, ten partials to each note.
TRIAD = (0, 4, 7)
PARTIALS = 10

#: What a source measured and the page tells: the noise 1 kHz at 80 dB just hides, dB;
#: masking before a loud sound and after it, ms.
NOISE_HIDDEN_DB = 56
BEFORE_MS = (1, 2)
AFTER_MS = (50, 300)

#: The bounds of a sound.
HZ = (50.0, 15_000.0)
DB = (0.0, 90.0)
ROOT_HZ = (50.0, 800.0)
FALL_DB = (3.0, 24.0)


@dataclass(frozen=True)
class Sound:
    """What sounds: two tones, or a chord whose partials get weaker upwards."""

    kind: Kind = "two"
    #: The two tones' pitches and levels.
    a_hz: float = 1000.0
    a_db: float = 80.0
    b_hz: float = 1200.0
    b_db: float = 50.0
    #: The chord's lowest note (C2), its strongest partials, their fall per octave.
    root_hz: float = 65.4
    chord_db: float = 80.0
    fall_db: float = 12.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("two tones or a chord")
        for hz in (self.a_hz, self.b_hz):
            _within("a tone's pitch in Hz", hz, HZ)
        for db in (self.a_db, self.b_db, self.chord_db):
            _within("a level in dB", db, DB)
        _within("the lowest note in Hz", self.root_hz, ROOT_HZ)
        _within("the fall per octave in dB", self.fall_db, FALL_DB)


def _within(what: str, value: float, bounds: tuple[float, float]) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{what} is {bounds[0]:g} to {bounds[1]:g}")


#: A tone: its pitch, Hz, and its level, dB.
Tone = tuple[float, float]


def quiet_db(hz: float) -> float:
    """The threshold in quiet, dB."""
    k = hz / 1000
    return 3.64 * k**-0.8 - 6.5 * math.exp(-0.6 * (k - 3.3) ** 2) + 1e-3 * k**4


def bark(hz: float) -> float:
    """The critical band rate ``z``, Bark."""
    return 13 * math.atan(0.00076 * hz) + 3.5 * math.atan((hz / 7500) ** 2)


def spread_db(apart: float, level_db: float) -> float:
    """``SF``: how far the threshold falls ``apart`` Bark above a tone of ``level_db``."""
    if apart < -1:
        return 17 * apart - 0.4 * level_db + 11
    if apart < 0:
        return (0.4 * level_db + 6) * apart
    if apart < 1:
        return -17 * apart
    return (0.15 * level_db - 17) * apart - 0.15 * level_db


def masked_db(hz: float, tone: Tone) -> float:
    """The threshold at ``hz`` that ``tone`` alone raises, dB."""
    pitch, level = tone
    z = bark(pitch)
    return level - 0.275 * z - 6.025 + spread_db(bark(hz) - z, level)


def threshold_db(hz: float, tones: tuple[Tone, ...]) -> float:
    """The threshold at ``hz`` in quiet and under ``tones``, their powers added, dB."""
    power = 10 ** (quiet_db(hz) / 10) + sum(10 ** (masked_db(hz, tone) / 10) for tone in tones)
    return 10 * math.log10(power)


def tones_of(s: Sound) -> tuple[Tone, ...]:
    """The tones of ``s``: the two, or the chord's partials note by note."""
    if s.kind == "two":
        return ((s.a_hz, s.a_db), (s.b_hz, s.b_db))
    return tuple(
        (s.root_hz * 2 ** (semitones / 12) * n, s.chord_db - s.fall_db * math.log2(n))
        for semitones in TRIAD
        for n in range(1, PARTIALS + 1)
    )


@dataclass(frozen=True)
class Judged:
    hz: float
    db: float
    #: The threshold the louder tones that are heard leave at its pitch.
    threshold_db: float
    #: Heard, hidden by the others, or too soft even alone.
    state: State


def judge(tones: tuple[Tone, ...]) -> tuple[Judged, ...]:
    """Every tone with its threshold and whether it is heard, in the order given."""
    # Loudest first; of equally loud ones the lower, then the earlier.
    order = sorted(range(len(tones)), key=lambda i: (-tones[i][1], tones[i][0], i))
    kept: list[Tone] = []
    judged: dict[int, Judged] = {}
    for i in order:
        hz, db = tones[i]
        limit = threshold_db(hz, tuple(kept))
        # Judged by the louder ones alone: a softer one that comes later could lift the
        # threshold over a tone already kept, and the two would then hide each other.
        state: State = "heard" if db >= limit else "quiet" if db < quiet_db(hz) else "masked"
        judged[i] = Judged(hz, db, limit, state)
        if state == "heard":
            kept.append(tones[i])
    return tuple(judged[i] for i in range(len(tones)))


def bits_by_band(heard: tuple[Tone, ...]) -> tuple[int, ...]:
    """The bits a number needs in every critical band for its noise to stay unheard."""
    out = []
    for low, high in pairwise(EDGES_HZ):
        levels = [db for hz, db in heard if low <= hz < high]
        if not levels:
            out.append(0)
            continue
        least = min(threshold_db(low + (high - low) * i / CUTS, heard) for i in range(CUTS + 1))
        out.append(max(1, math.ceil((max(levels) - least) / DB_PER_BIT)))
    return tuple(out)


def rate_kbit(bits: tuple[int, ...]) -> float:
    """``Σ 2·B·b``: the bits a second for one channel, kbit/s."""
    return sum(2 * (high - low) * b for (low, high), b in zip(pairwise(EDGES_HZ), bits, strict=True)) / 1000


def cd_kbit(channels: int = CD_CHANNELS) -> float:
    """A CD's bits a second, kbit/s."""
    return CD_BITS * CD_HZ * channels / 1000


@dataclass(frozen=True)
class MaskingFigures:
    tones: tuple[Judged, ...]
    heard: int
    left_out: int
    #: The bits by critical band, the most, and in how many bands any are needed.
    bits: tuple[int, ...]
    most_bits: int
    bands: int
    #: One channel's bits a second for this sound, kbit/s, and as a share of the CD's.
    rate_kbit: float
    share: float
    #: The same if every band took as many bits as the dearest.
    filled_kbit: float


def figures(s: Sound) -> MaskingFigures:
    """The page's numbers for ``s``."""
    judged = judge(tones_of(s))
    bits = bits_by_band(tuple((j.hz, j.db) for j in judged if j.state == "heard"))
    heard = sum(j.state == "heard" for j in judged)
    rate = rate_kbit(bits)
    return MaskingFigures(
        tones=judged,
        heard=heard,
        left_out=len(judged) - heard,
        bits=bits,
        most_bits=max(bits),
        bands=sum(b > 0 for b in bits),
        rate_kbit=rate,
        share=rate / cd_kbit(1),
        filled_kbit=rate_kbit((max(bits),) * len(bits)),
    )
