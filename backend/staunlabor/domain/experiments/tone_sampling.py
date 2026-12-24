"""How often must one listen? (the page ``sampling``): a pure tone turned into numbers and back.

A converter listens to a tone at even intervals, ``f_s`` times a second, and writes each value down as one of ``2^Q``
steps. From the numbers a tone is made again. Listened to more than twice a cycle the tone comes back; more seldom, and
another, lower one does.

**The fold** (:func:`returned_hz`). Tones of ``f`` and ``|f + N·f_s|`` have the same samples for every whole ``N``
(Wikipedia, "Aliasing": "the following functions of time (t) yield identical sets of samples"), and the reconstruction
"produces the smallest" of them: the distance from ``f`` to the nearest whole multiple of ``f_s``, never above half the
sampling rate, the Nyquist frequency.

**The way back** (:func:`rebuilt`). Each sample is replaced by a sinc, ``sin(πu)/(πu)``, and all are added up
("Whittaker–Shannon interpolation formula"). For a pure tone that sum is the lowest of the tones with these samples, so
the tone is taken in closed form; only what rounding added is summed, over the ``REACH`` nearest samples on each side,
faded out so that the cut makes no edge.

**The rounding** (:func:`code`). The range from −1 to 1 is cut into ``2^Q`` equal steps, and a value is written as the
middle of its step, so the error is at most half a step. With an error spread evenly over the step its power is
``Δ²/12``, and a full tone stands ``1.761 + 6.02·Q`` dB above it ("Quantization (signal processing)"). The page does
not use that formula: :func:`figures` adds up the errors of all the samples until they repeat.

**The filter.** Whatever lies at or above half the sampling rate is taken out before sampling, by an ideal filter; a real
one needs a band to fade in, which is why a CD's 44,100 samples a second are more than 40,000 ("44,100 Hz").

**What it leaves out.** Every sound that is not one steady tone; a tone's beginning and end; the noise added on purpose
before rounding (dither); the telephone's steps, finer for quiet sounds (G.711's companding); a converter's own faults.
The first sample is taken at a crest, which matters only where the tone is exactly half the sampling rate or a multiple
of it: a quarter of a cycle later every sample there would be naught.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The digital telephone's sampling rate (G.711) and the compact disc's, marked on the slider.
PHONE_HZ = 8_000
CD_HZ = 44_100
#: The page's bounds: the tone and the sampling rate, Hz, and the bits a value is written with.
TONES_HZ = (500, 12_000)
RATES_HZ = (4_000, CD_HZ)
BITS = (1, 16)
#: How many samples on each side the rounding's part of the rebuilt tone is summed over.
REACH = 16
#: A value within this share of a step under an edge counts as on it: the two languages' cosines differ in the last bit.
SLACK = 1e-9


@dataclass(frozen=True)
class Setup:
    #: f and f_s, whole hertz.
    tone_hz: int = 7_000
    rate_hz: int = PHONE_HZ
    #: Q: the bits of a value.
    bits: int = 16
    #: Whether what lies at or above half the sampling rate is taken out first.
    filtered: bool = False

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the tone in hertz", self.tone_hz, TONES_HZ),
            ("the samples a second", self.rate_hz, RATES_HZ),
            ("the bits of a value", self.bits, BITS),
        ):
            if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
                raise ValueError(f"{name}: a whole number from {low} to {high}")


def returned_hz(tone_hz: int, rate_hz: int) -> int:
    """The tone that comes back: the distance from ``f`` to the nearest multiple of ``f_s``."""
    over = tone_hz % rate_hz
    return min(over, rate_hz - over)


def removed(s: Setup) -> bool:
    """Whether the filter takes the tone out."""
    return s.filtered and 2 * s.tone_hz >= s.rate_hz


def wave(s: Setup, n: int) -> float:
    """Sample ``n`` before rounding, ``cos(2π·f·n/f_s)``, its whole cycles taken off exactly."""
    if removed(s):
        return 0.0
    return math.cos(2 * math.pi * returned_hz(s.tone_hz * n, s.rate_hz) / s.rate_hz)


def code(s: Setup, n: int) -> int:
    """The number written for sample ``n``: which of the ``2^Q`` steps between −1 and 1 it falls in, counted from the
    middle. The crest itself belongs to the topmost step."""
    half = 2 ** (s.bits - 1)
    return max(-half, min(half - 1, math.floor(wave(s, n) * half + SLACK)))


def rounding(s: Setup, n: int) -> float:
    """What rounding added to sample ``n``: the middle of its step less the value."""
    return (code(s, n) + 0.5) / 2 ** (s.bits - 1) - wave(s, n)


def rebuilt(s: Setup, t_s: float) -> float:
    """The tone made from the numbers, ``t_s`` seconds after the first sample; silence where the filter took it out."""
    if removed(s):
        return 0.0
    u = t_s * s.rate_hz
    first = math.floor(u) - REACH + 1
    total = math.cos(2 * math.pi * returned_hz(s.tone_hz, s.rate_hz) * t_s)
    for n in range(first, first + 2 * REACH):
        d = u - n
        sinc = 1.0 if abs(d) < 1e-9 else math.sin(math.pi * d) / (math.pi * d)
        total += rounding(s, n) * sinc * math.cos(math.pi * d / (2 * REACH)) ** 2
    return total


def error_db(s: Setup) -> float:
    """How far the rounding error lies under the tone, dB: the powers of both over the samples until they repeat."""
    count = s.rate_hz // math.gcd(s.tone_hz, s.rate_hz)
    tone = error = 0.0
    for n in range(count):
        tone += wave(s, n) ** 2
        error += rounding(s, n) ** 2
    return 10 * math.log10(tone / error)


@dataclass(frozen=True)
class SamplingFigures:
    #: What comes back: the tone itself ("same"), just that at the edge ("edge"), a lower one ("alias"), a constant
    #: value no one hears ("still"), or nothing, the filter having taken it out ("removed").
    kind: str
    #: The tone that comes back, Hz; naught where none does.
    returned_hz: int
    #: Half the sampling rate, Hz: the highest tone the numbers can hold lies under it.
    limit_hz: float
    #: The samples in one cycle of the tone.
    per_cycle: float
    #: 2^Q, the steps a value can have.
    levels: int
    #: How far the rounding error lies under the tone, dB; None where no tone comes back.
    error_db: float | None
    #: The bits written a second.
    bits_s: int


def kind(s: Setup) -> str:
    """What comes back, as :class:`SamplingFigures` names it."""
    if removed(s):
        return "removed"
    if 2 * s.tone_hz < s.rate_hz:
        return "same"
    if 2 * s.tone_hz == s.rate_hz:
        return "edge"
    return "alias" if s.tone_hz % s.rate_hz else "still"


def figures(s: Setup) -> SamplingFigures:
    """The page's numbers for ``s``."""
    what = kind(s)
    sounds = what not in ("removed", "still")
    return SamplingFigures(
        kind=what,
        returned_hz=returned_hz(s.tone_hz, s.rate_hz) if sounds else 0,
        limit_hz=s.rate_hz / 2,
        per_cycle=s.rate_hz / s.tone_hz,
        levels=2**s.bits,
        error_db=error_db(s) if sounds else None,
        bits_s=s.rate_hz * s.bits,
    )
