"""One tone made of many: up to ten partials added up, the wave they make, how
often it repeats, and what of it depends on their phases (the page ``timbre``).

**The sum** (:func:`pressure`). A steady tone of pitch ``f`` is a sum of partials
at the whole multiples of ``f``: ``p(t) = Σ aₙ·sin(2πnft + φₙ)`` (English
Wikipedia, "Harmonic series (music)", "Fourier series"). Each of them has gone
round a whole number of times after ``1/f``, so the sum repeats ``f`` times a
second whatever the ``aₙ`` and ``φₙ`` are. If some are missing it repeats at the
greatest common divisor of those there (:func:`repeats_hz`), at ``f`` itself also
without the first ("Missing fundamental").

**The mixes** (:func:`recipe`): the Fourier series of three simple shapes, their
first partial set to 1. A square wave has the odd partials with ``1/n``, a
triangle wave the odd ones with ``1/n²``, a sawtooth all of them with ``1/n``
("Square wave", "Triangle wave", "Sawtooth wave"). They stand for no instrument;
the page says which leans which way: a flute's tone approaches a simple one, a
clarinet's low notes have mostly odd partials (Helmholtz, *On the Sensations of
Tone*, chapter V; UNSW, "Clarinet acoustics"), a bow drives a string with a
sawtooth-like motion ("Sawtooth wave").

**The phases** (:data:`PHASES`). ``start``: every partial starts at naught, rising;
``crest``: every one starts on its crest; ``alternate``: the odd ones as ``start``,
the even ones as ``crest``. The last against either of the others is, after Plomp
and Steeneken (1969, doi 10.1121/1.1911705, read only as quoted on the AUDITORY
list), the greatest difference phases can make to a tone's quality, and a small one.
The mean square is ``½·Σaₙ²`` in all three (Parseval), the highest point is not.

**The overshoot.** Added up to a square wave, the partials shoot past its edge by
8.95 % of the jump, however many there are ("Gibbs phenomenon").

**What it leaves out**: how a tone begins and dies away, breath and bow noise,
vibrato, and partials that are no whole multiples. All of them help to tell
instruments apart ("Timbre", § Envelope). And loudness: equal mean squares are not
equally loud to the ear.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: How many partials there are at most, the fundamental counted.
PARTIALS = 10
RECIPES = ("triangle", "square", "sawtooth")
PHASES = ("start", "crest", "alternate")
#: The phases in which a mix's partials add up to the shape it is named after.
SHAPE_PHASE = {"triangle": "crest", "square": "start", "sawtooth": "start"}
#: The pitches the page takes (Hz).
PITCH_HZ = (100.0, 880.0)
#: Places in one period at which the highest point is looked for.
SAMPLES = 2000


def recipe(kind: str) -> tuple[float, ...]:
    """A shape's ten partials, the first of them 1."""
    if kind not in RECIPES:
        raise ValueError("the mix is a triangle's, a square's or a sawtooth's")
    power = 2 if kind == "triangle" else 1
    return tuple(1 / n**power if n % 2 or kind == "sawtooth" else 0.0 for n in range(1, PARTIALS + 1))


@dataclass(frozen=True)
class Mix:
    #: How strong each partial is, the first first: 0 to 1.
    levels: tuple[float, ...] = recipe("square")
    #: One of :data:`PHASES`.
    phase: str = "start"
    #: The lowest and the highest partial that sound; none if the lowest is the higher.
    lowest: int = 1
    highest: int = 1
    #: The fundamental, whether it sounds or not (Hz).
    pitch_hz: float = 220.0

    def __post_init__(self) -> None:
        if len(self.levels) != PARTIALS or not all(0 <= a <= 1 for a in self.levels):
            raise ValueError("ten partials, each from 0 to 1")
        if self.phase not in PHASES:
            raise ValueError("the partials start at naught, on their crests or in turn")
        if self.lowest not in range(1, PARTIALS + 1) or self.highest not in range(1, PARTIALS + 1):
            raise ValueError("a partial is a whole number from 1 to 10")
        if not PITCH_HZ[0] <= self.pitch_hz <= PITCH_HZ[1]:
            raise ValueError("the pitch is 100 to 880 Hz")


def sounding(m: Mix) -> list[float]:
    """The ten levels, naught for those left out."""
    return [a if m.lowest <= n <= m.highest else 0.0 for n, a in enumerate(m.levels, 1)]


def on_crest(phase: str, n: int) -> bool:
    """Whether partial ``n`` starts on its crest: a cosine, not a sine."""
    return phase == "crest" or (phase == "alternate" and n % 2 == 0)


def partial(m: Mix, n: int, turn: float) -> float:
    """Partial ``n`` alone, ``turn`` of the fundamental's period after the start."""
    angle = 2 * math.pi * n * turn
    return sounding(m)[n - 1] * (math.cos(angle) if on_crest(m.phase, n) else math.sin(angle))


def pressure(m: Mix, turn: float) -> float:
    """The sum of the partials, ``turn`` of the fundamental's period after the start."""
    return sum(partial(m, n, turn) for n in range(1, PARTIALS + 1))


def repeats_hz(m: Mix) -> float:
    """How often a second the wave repeats: at the greatest common divisor of the partials there."""
    return math.gcd(*(n for n, a in enumerate(sounding(m), 1) if a > 0)) * m.pitch_hz


def ideal(kind: str, turn: float) -> float:
    """The shape itself, all its partials added: the series' limit."""
    recipe(kind)
    share = turn % 1
    if kind == "square":
        return 0.0 if share in (0, 0.5) else math.copysign(math.pi / 4, 0.5 - share)
    if kind == "triangle":
        return math.pi**2 / 8 * (abs(4 * share - 2) - 1)
    return math.pi * (0.5 - share) if share else 0.0


@dataclass(frozen=True)
class TimbreFigures:
    #: The levels that sound, and how many are not naught.
    sounding: list[float]
    count: int
    #: How often a second the wave repeats, and the highest partial there (Hz); naught in silence.
    repeats_hz: float
    top_hz: float
    #: The first partial's share of the power.
    first_share: float
    #: The mean (root of the mean square) and the furthest swing, the first partial's full level being 1.
    rms: float
    peak: float


def figures(m: Mix) -> TimbreFigures:
    """The page's numbers for ``m``."""
    there = sounding(m)
    power = sum(a * a for a in there)
    return TimbreFigures(
        sounding=there,
        count=sum(1 for a in there if a > 0),
        repeats_hz=repeats_hz(m),
        top_hz=max(n if a > 0 else 0 for n, a in enumerate(there, 1)) * m.pitch_hz,
        first_share=there[0] ** 2 / power if power > 0 else 0.0,
        rms=math.sqrt(power / 2),
        peak=max(abs(pressure(m, i / SAMPLES)) for i in range(SAMPLES)),
    )
