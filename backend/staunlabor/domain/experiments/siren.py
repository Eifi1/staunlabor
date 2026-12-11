"""The siren: a disc with rings of holes turns, and a jet of air on a ring whistles.

The exhibit is a disc with several rings of holes, each ring's holes equally
spaced. It turns; a nozzle blows air at one ring. Each time a hole passes the
nozzle a puff of air goes through: the faster the disc, the higher the tone.
Four rings whose holes stand in the ratio 4 : 5 : 6 : 8 give a major chord,
whatever the speed.

**The tone** (:func:`tone_hz`). A ring of ``N`` holes on a disc turning ``n``
times a second lets ``N·n`` puffs through a second: the tone's frequency,
``f = N·n`` (German Wikipedia, "Sirene (Gerät)": the turns a second times the
number of ports; its E 57, 9 ports at 2800 turns a minute, sounds 420 Hz).
Two rings blown together sound in the ratio of their holes, ``N₁ : N₂``, at
every speed: 24, 30, 36 and 48 holes give 4 : 5 : 6 : 8, a major chord in just
intonation with its octave (Wikipedia, "Major chord", "Siren disk").

**A puff** (:func:`puff`). The air let through follows how much of the nozzle
a hole uncovers. Hole and nozzle are taken as slits with straight edges, the
hole ``a`` of the spacing between two holes wide, the nozzle ``b``: as the hole
slides over the nozzle the open share rises linearly, stays while one covers
the other, and falls again, a trapezoid (with ``b = 0`` a rectangle, with
``a = b`` a triangle). Its share of the time is ``max(a, b)``, and its spectrum
at ``ν`` cycles per spacing ``G(ν) = max(a, b)·sinc(πνa)·sinc(πνb)``,
``sinc x = sin x / x``: the convolution of two rectangles.

**The puffs' lines** (:func:`lines`). A ring of evenly spaced holes repeats
with every hole: its lines stand at ``k·f``, ``k = 1, 2, 3 …``, each of
amplitude ``2·|G(k)|`` (the open share's Fourier series). With ``b = 0`` that is
the rectangular pulse wave's ``(2/π)·sin(πka)/k`` (Wikipedia, "Pulse wave"),
with ``a = b = ½`` the triangle wave's odd lines falling as ``1/k²`` (Wikipedia,
"Triangle wave"; "Siren (alarm)": a mechanical siren's sound a triangle wave,
its harmonics at odd multiples).

**Seebeck's ring** (:class:`Ring`'s ``shift``). August Seebeck (Annalen der
Physik und Chemie 53, 1841) set rings of 36 holes whose gaps were alternately
9° and 11°, or 9½° and 10½°: every second gap a share ``ε`` of the mean
spacing shorter, the next as much longer. The pattern then repeats every two
holes, at ``f/2``, and the lines stand at ``m·f/2``, of amplitude
``2·|G(m/2)|·|cos(πm(1 − ε)/2)|``: the even ones nearly the even ring's, the
odd ones, the lower octave and its odd multiples, weak for a small ``ε``.
Seebeck heard both tones, an octave apart, and the lower one, which the lines
make weak, the stronger on the ring of 9° and 11° (Annalen 60, 1843). The
engine gives the lines; what the ear makes of them it says no more of.

**Names** (:func:`note`). A frequency is named by the nearest note of the
equal-tempered scale, A4 at 440 Hz, and how many cents it lies above or below
it.

**The exhibit's disc** (:data:`CHORD`, :data:`SEEBECK_HOLES`, :data:`HOLE`,
:data:`NOZZLE`). Four rings of 24, 30, 36 and 48 holes for the chord, inside
them Seebeck's ring of 18 holes, its gaps alternately 10 % shorter and longer
(his 9° and 11°). The rings stand at radii in the ratio of their holes, so the
holes stand equally far apart on every ring: one hole and one nozzle are the
same share of the spacing on each. The holes a fifth of the spacing wide
(Seebeck's holes about 2° across, every 10°), the nozzle a tenth (his glass
tube "etwas enger als die Löcher"). The disc turns 11 times a second, within
Seebeck's 6 to 12: the rings play 264, 330, 396 and 528 Hz, C, E, G and C
just above middle C with A at 440 Hz.

**What it leaves out.** The holes' and the nozzle's round shapes, which open
and close more gently than straight edges; how a puff becomes sound in the
room, the room itself and the ear's own loudness; the air's speed through the
nozzle and how much of it each puff carries; the disc's speeding up and
slowing down. No time loop: every number is a closed form.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The tuning the notes are named by.
A4_HZ = 440.0
SEMITONES = 12
#: A4's number when the notes are counted from C0 (MIDI's numbering).
A4_NUMBER = 69
#: The rings of the chord: 4 : 5 : 6 : 8.
CHORD = (24, 30, 36, 48)
#: Seebeck's ring: 18 holes, every second gap 10 % shorter, the next 10 % longer.
SEEBECK_HOLES = 18
SEEBECK_SHIFT = 0.1
#: The hole and the nozzle, each as a share of the spacing between two holes.
HOLE = 0.2
NOZZLE = 0.1
#: The page's speed: 11 turns a second, the 24 holes at 264 Hz.
TURNS_PER_S = 11.0
#: The bounds: holes as Seebeck's discs had them (12 to 120) and down to two;
#: a hole at most half the spacing, a nozzle as wide; gaps at most a quarter
#: shorter and longer (Seebeck's widest, 5° and 7°, are a sixth).
FEWEST_HOLES = 2
MOST_HOLES = 120
NARROWEST_HOLE = 0.05
WIDEST_HOLE = 0.5
WIDEST_NOZZLE = 0.5
MOST_SHIFT = 0.25
FASTEST_TURNS_PER_S = 40.0
#: The lines the page draws of a ring: its first twelve harmonics.
HARMONICS = 12


@dataclass(frozen=True)
class Ring:
    #: How many holes round the ring.
    holes: int
    #: Every second gap this share of the mean spacing shorter, the next as
    #: much longer: 0 for evenly spaced holes, Seebeck's 9° and 11° are 0.1.
    shift: float = 0.0

    def __post_init__(self) -> None:
        if (
            isinstance(self.holes, bool)
            or not isinstance(self.holes, int)
            or not FEWEST_HOLES <= self.holes <= MOST_HOLES
        ):
            raise ValueError(f"a ring has a whole {FEWEST_HOLES} to {MOST_HOLES} holes")
        if not 0 <= self.shift <= MOST_SHIFT:
            raise ValueError(f"every second gap is shorter by 0 to {MOST_SHIFT:g} of the spacing")
        if self.shift > 0 and self.holes % 2:
            raise ValueError("gaps that alternate need an even number of holes")


#: The page's rings: Seebeck's inside, then the chord's.
EXHIBIT_RINGS = (Ring(SEEBECK_HOLES, SEEBECK_SHIFT), *(Ring(n) for n in CHORD))


@dataclass(frozen=True)
class Disc:
    rings: tuple[Ring, ...] = EXHIBIT_RINGS
    #: The hole's width, as a share of the spacing between two holes.
    hole: float = HOLE
    #: The nozzle's width, likewise; 0 for a nozzle narrower than anything.
    nozzle: float = NOZZLE

    def __post_init__(self) -> None:
        if not self.rings or not all(isinstance(r, Ring) for r in self.rings):
            raise ValueError("a disc has at least one ring")
        if len({r.holes for r in self.rings}) != len(self.rings):
            raise ValueError("each ring of the disc has its own number of holes")
        if not NARROWEST_HOLE <= self.hole <= WIDEST_HOLE:
            raise ValueError(f"a hole is {NARROWEST_HOLE:g} to {WIDEST_HOLE:g} of the spacing wide")
        if not 0 <= self.nozzle <= WIDEST_NOZZLE:
            raise ValueError(f"the nozzle is 0 to {WIDEST_NOZZLE:g} of the spacing wide")


@dataclass(frozen=True)
class Line:
    #: Where it stands, and its number: the multiple of the ring's repeat rate.
    hz: float
    order: int
    #: Its amplitude, in units of the open share's full swing (0 to 1).
    amplitude: float


@dataclass(frozen=True)
class Note:
    #: The nearest note of the equal-tempered scale: 0 for C to 11 for B, its
    #: octave (C4 is middle C), and how far above it the frequency lies.
    key: int
    octave: int
    cents: float


def _turns(turns_per_s: float) -> None:
    if not 0 <= turns_per_s <= FASTEST_TURNS_PER_S:
        raise ValueError(f"the disc turns 0 to {FASTEST_TURNS_PER_S:g} times a second")


def tone_hz(holes: int, turns_per_s: float) -> float:
    """The puffs a second, the tone: ``f = N·n``. Any whole number of holes,
    or a siren's ports, and any speed."""
    if isinstance(holes, bool) or not isinstance(holes, int) or holes < 1:
        raise ValueError("a ring has a whole number of holes, at least one")
    if not (math.isfinite(turns_per_s) and turns_per_s >= 0):
        raise ValueError("a disc turns forward, a finite number of times a second")
    return holes * turns_per_s


def repeat_hz(ring: Ring, turns_per_s: float) -> float:
    """How often the ring's pattern comes round: with every hole for evenly
    spaced ones, every second hole for Seebeck's."""
    _turns(turns_per_s)
    f = tone_hz(ring.holes, turns_per_s)
    return f / 2 if ring.shift > 0 else f


def _sinc(x: float) -> float:
    return 1.0 if x == 0 else math.sin(x) / x


def puff(disc: Disc, nu: float) -> float:
    """``G(ν)``: one puff's spectrum at ``ν`` cycles per spacing,
    ``max(a, b)·sinc(πνa)·sinc(πνb)``; ``G(0)``, the time a puff takes up."""
    return max(disc.hole, disc.nozzle) * _sinc(math.pi * nu * disc.hole) * _sinc(math.pi * nu * disc.nozzle)


def _ring(disc: Disc, holes: int) -> Ring:
    for ring in disc.rings:
        if ring.holes == holes:
            return ring
    raise ValueError(f"the disc has no ring of {holes} holes")


def lines(disc: Disc, holes: int, turns_per_s: float, count: int = HARMONICS) -> tuple[Line, ...]:
    """The puffs' lines of the ring of ``holes``, up to ``count`` times its
    tone: ``2·|G(k)|`` at ``k·f`` for evenly spaced holes,
    ``2·|G(m/2)|·|cos(πm(1 − ε)/2)|`` at ``m·f/2`` for Seebeck's."""
    ring = _ring(disc, holes)
    if isinstance(count, bool) or not isinstance(count, int) or count < 1:
        raise ValueError("a ring's lines are counted in whole harmonics, at least one")
    rate = repeat_hz(ring, turns_per_s)
    if ring.shift == 0:
        return tuple(Line(hz=k * rate, order=k, amplitude=2 * abs(puff(disc, k))) for k in range(1, count + 1))
    return tuple(
        Line(
            hz=m * rate,
            order=m,
            amplitude=2 * abs(puff(disc, m / 2)) * abs(math.cos(math.pi * m * (1 - ring.shift) / 2)),
        )
        for m in range(1, 2 * count + 1)
    )


def _centres(ring: Ring) -> tuple[float, ...]:
    """Where the pattern's holes stand, in spacings from its start: one for
    evenly spaced holes over a pattern of one spacing, two for Seebeck's over
    two, the second ``1 − ε`` after the first."""
    return (0.0,) if ring.shift == 0 else (0.0, 1 - ring.shift)


def open_share(disc: Disc, holes: int, x: float) -> float:
    """How much of the nozzle stands open, 0 to 1, when the disc has turned
    ``x`` spacings past the pattern's first hole: the overlap of the hole and
    the nozzle over the narrower of them, the hole alone where the nozzle is
    narrower than anything."""
    ring = _ring(disc, holes)
    if not math.isfinite(x):
        raise ValueError("the disc stands somewhere")
    period = 1.0 if ring.shift == 0 else 2.0
    a, b = disc.hole, disc.nozzle
    at = x % period
    share = 0.0
    for c in _centres(ring):
        # The hole nearest the nozzle among this one's repeats.
        d = min(abs(at - c), abs(at - c - period), abs(at - c + period))
        if b == 0:
            share += 1.0 if d <= a / 2 else 0.0
        else:
            overlap = max(0.0, min(d + b / 2, a / 2) - max(d - b / 2, -a / 2))
            share += overlap / min(a, b)
    return share


def note(hz: float) -> Note:
    """The nearest equal-tempered note, A4 at 440 Hz, and the cents above it."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("a tone has a frequency above nothing")
    number = A4_NUMBER + SEMITONES * math.log2(hz / A4_HZ)
    nearest = math.floor(number + 0.5)
    return Note(key=nearest % SEMITONES, octave=nearest // SEMITONES - 1, cents=100 * (number - nearest))


def cents(low_hz: float, high_hz: float) -> float:
    """The interval from one tone up to another, in cents: ``1200·log₂(f₂/f₁)``."""
    if not (low_hz > 0 and high_hz > 0):
        raise ValueError("an interval is between two tones above nothing")
    return 1200 * math.log2(high_hz / low_hz)


@dataclass(frozen=True)
class SirenFigures:
    holes: int
    #: Puffs a second, one per hole passing the nozzle: ``N·n``.
    tone_hz: float
    #: How often the pattern comes round: the tone, or half of it on Seebeck's ring.
    repeat_hz: float
    #: The disc's turns a minute.
    rpm: float
    #: The tone's nearest note.
    note: Note
    #: Seebeck's ring: the line of the lower tone, ``f/2``, over the line of
    #: the higher, ``f``; ``None`` on evenly spaced holes, which have no lower.
    lower_share: float | None


def figures(disc: Disc, holes: int, turns_per_s: float) -> SirenFigures:
    """The page's numbers for the ring of ``holes``."""
    ring = _ring(disc, holes)
    if not turns_per_s > 0:
        raise ValueError("a tone needs the disc turning")
    f = tone_hz(holes, turns_per_s)
    lower = None
    if ring.shift > 0:
        # The higher line never vanishes: a hole and a nozzle at most half the
        # spacing wide, gaps at most a quarter shorter.
        first, second = lines(disc, holes, turns_per_s, 1)
        lower = first.amplitude / second.amplitude
    return SirenFigures(
        holes=holes,
        tone_hz=f,
        repeat_hz=repeat_hz(ring, turns_per_s),
        rpm=60 * turns_per_s,
        note=note(f),
        lower_share=lower,
    )


@dataclass(frozen=True)
class ChordFigures:
    #: The evenly spaced rings, fewest holes first, and their tones.
    holes: tuple[int, ...]
    tones_hz: tuple[float, ...]
    #: Each tone over the lowest: the holes' ratios, at any speed.
    ratios: tuple[float, ...]
    #: Each tone above the lowest, in cents.
    cents: tuple[float, ...]


def chord(disc: Disc, turns_per_s: float) -> ChordFigures:
    """The evenly spaced rings blown together."""
    _turns(turns_per_s)
    if not turns_per_s > 0:
        raise ValueError("a chord needs the disc turning")
    even = sorted(r.holes for r in disc.rings if r.shift == 0)
    if not even:
        raise ValueError("the disc has no ring of evenly spaced holes")
    tones = tuple(tone_hz(n, turns_per_s) for n in even)
    return ChordFigures(
        holes=tuple(even),
        tones_hz=tones,
        ratios=tuple(f / tones[0] for f in tones),
        cents=tuple(cents(tones[0], f) for f in tones),
    )
