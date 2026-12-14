"""The theremin: a hand that nears an upright antenna raises the tone, from a
growl to a whistle, and nothing is touched.

**Two oscillators** (:func:`fixed_hz`, :func:`variable_hz`). Inside the
instrument two tuned circuits, each a coil and a capacitor, swing at
``f = 1/(2π·√(LC))`` (Wikipedia, "LC circuit"), some hundred kilohertz, far
above hearing. One is fixed. The other's capacitance is its own capacitor's,
the antenna's (Moog's Etherwave: "typically 10-15 picofarads") and the hand's:
the player's body is joined to the ground, so the hand is the grounded plate of
a small capacitor with the antenna, and the nearer it comes, the larger that
capacitance and the lower the variable oscillator. This is the simplest kind of
theremin, its antenna joined straight to the tuned circuit (Wikipedia,
"Theremin"); Moog's and the classic instruments put a coil between the two that
makes the hand's few tenths of a picofarad count for more, which is left out.

**The tone** (:func:`tone_hz`). A mixer multiplies the two oscillations, and
``cos a·cos b = ½·cos(a − b) + ½·cos(a + b)`` (Wikipedia, "Heterodyne"): a
filter keeps the difference, ``f_fixed − f_variable``, which is in the range of
hearing. The fixed oscillator is tuned to the variable one with the hand far
off, so a hand at a great distance plays no tone and every hand nearer plays
the difference. Written as ``f₀·x/((√(1 + x) + 1)·√(1 + x))``, ``x = C_h/C``,
it is that difference exactly, without taking two numbers of 285 kHz from one
another; for a small ``x`` it is ``f₀·C_h/(2C)``, so the tone follows the
hand's capacitance almost in proportion.

**The hand's capacitance** (:func:`hand_f`). The hand is taken as a ball of
radius ``b``, a fist, and the antenna, seen from so small a hand at so short a
distance, as a flat conductor. The capacitance between a ball and a wall whose
middle is ``d`` from it is Maxwell's series
``4πε₀b·Σₙ sinh u / sinh(n·u)``, ``cosh u = d/b`` (Wikipedia, "Capacitance",
"Sphere in front of wall"; Maxwell, *Treatise*, 1873): its first term is the
ball's own ``4πε₀b``, which it has far from anything, and the hand adds the
rest, ``n ≥ 2``, the images of its charge in the wall. Far off the first image
is all, ``C_h ≈ 2πε₀b²/d``: twice as far, half the capacitance and an octave
lower. Near, the images crowd in and the capacitance grows as
``−2πε₀b·ln(2d/b − 2)``: without bound as the hand touches. The series is summed
until its terms no longer change the sum, some 80 with the hand 5 mm off.

**Names** (:func:`note`). A tone is named by the nearest note of the
equal-tempered scale, A4 at 440 Hz, and how many cents it lies above or below.

**The page's instrument** (:class:`Theremin`). An illustrative build, not a
published one: an antenna of 12 pF (Moog's 10–15 pF), a capacitor of 220 pF and
a coil of 1.35 mH, which put the fixed oscillator at 284.4 kHz, near the
Etherwave's "about 285 kHz", and the tone with the hand a centimetre off at
about 2.9 kHz, near its "about 3 kHz"; the hand a ball 10 cm across. It plays
103 Hz at 80 cm and 3.86 kHz at 5 mm.

**What it leaves out.** The antenna's real shape, a rod, which reaches less far
than a wall and makes the far tone fall faster; the arm and the body; the
volume antenna and its loudness; the coil that straightens the pitch field in
the classic instruments; the oscillators' own departures from ``1/(2π√(LC))``,
their drift and their pulling on each other; the mixer's other products and
the waveform, which the speaker plays as a pure sine; air's permittivity,
0.06 % above the vacuum's. No time loop: every number is a closed form or a
series summed to the last digit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The vacuum's permittivity, F/m (CODATA 2022).
EPSILON_0 = 8.8541878188e-12
#: The tuning the notes are named by.
A4_HZ = 440.0
SEMITONES = 12
#: A4's number when the notes are counted from C0 (MIDI's numbering).
A4_NUMBER = 69
#: The page's instrument: the coil, the tuned circuit's own capacitor, the
#: antenna's capacitance to the ground (Moog: 10-15 pF), the hand as a ball.
COIL_H = 1.35e-3
TANK_F = 220e-12
ANTENNA_F = 12e-12
HAND_M = 0.05
#: Where the page's hand starts, m, from the antenna to the hand's near side:
#: 30 cm, where it plays middle C.
START_GAP_M = 0.3
#: The hand's reach: 5 mm short of the antenna, where the tone stands at
#: 3.86 kHz, under the 4 kHz a speaker plays here (touching, the hand grounds
#: the antenna), to 80 cm, beyond Moog's "two feet or so".
NEAREST_GAP_M = 5e-3
FARTHEST_GAP_M = 0.8
#: The instrument's bounds, wide around the page's.
LEAST_COIL_H = 1e-4
MOST_COIL_H = 1e-2
LEAST_TANK_F = 10e-12
MOST_TANK_F = 2e-9
LEAST_ANTENNA_F = 1e-12
MOST_ANTENNA_F = 50e-12
SMALLEST_HAND_M = 0.01
LARGEST_HAND_M = 0.1
#: The series' terms are summed until one no longer changes the sum; it never
#: takes this many within the bounds (some 80 at 5 mm).
MOST_TERMS = 100_000
#: Halvings that find the gap of a tone: far below a micrometre.
HALVINGS = 100


@dataclass(frozen=True)
class Theremin:
    #: The coil of both tuned circuits, H.
    coil_h: float = COIL_H
    #: Each tuned circuit's own capacitor, F.
    tank_f: float = TANK_F
    #: The antenna's capacitance to the ground with no hand near, F; the fixed
    #: oscillator carries as much, so the two agree with the hand far off.
    antenna_f: float = ANTENNA_F
    #: The hand, as a ball of this radius, m.
    hand_m: float = HAND_M

    def __post_init__(self) -> None:
        if not LEAST_COIL_H <= self.coil_h <= MOST_COIL_H:
            raise ValueError(f"the coil has {LEAST_COIL_H:g} to {MOST_COIL_H:g} H")
        if not LEAST_TANK_F <= self.tank_f <= MOST_TANK_F:
            raise ValueError(f"the capacitor has {LEAST_TANK_F:g} to {MOST_TANK_F:g} F")
        if not LEAST_ANTENNA_F <= self.antenna_f <= MOST_ANTENNA_F:
            raise ValueError(f"the antenna has {LEAST_ANTENNA_F:g} to {MOST_ANTENNA_F:g} F")
        _hand(self.hand_m)


@dataclass(frozen=True)
class Note:
    #: The nearest note of the equal-tempered scale: 0 for C to 11 for B, its
    #: octave (C4 is middle C), and how far above it the frequency lies.
    key: int
    octave: int
    cents: float


@dataclass(frozen=True)
class ThereminFigures:
    gap_m: float
    #: What the hand adds to the variable oscillator's capacitance, F.
    hand_f: float
    fixed_hz: float
    variable_hz: float
    #: The difference the speaker plays.
    tone_hz: float
    #: How far the variable oscillator has fallen, as a share of the fixed one's.
    detuning: float
    #: The tone's nearest note; ``None`` with no tone at all.
    note: Note | None


def _hand(hand_m: float) -> None:
    if not SMALLEST_HAND_M <= hand_m <= LARGEST_HAND_M:
        raise ValueError(f"the hand is a ball of {SMALLEST_HAND_M:g} to {LARGEST_HAND_M:g} m")


def _gap(gap_m: float) -> None:
    if not NEAREST_GAP_M <= gap_m <= FARTHEST_GAP_M:
        raise ValueError(f"the hand is {NEAREST_GAP_M:g} to {FARTHEST_GAP_M:g} m from the antenna")


def frequency_hz(coil_h: float, capacitance_f: float) -> float:
    """A tuned circuit's frequency, ``1/(2π·√(LC))``."""
    if not (coil_h > 0 and capacitance_f > 0 and math.isfinite(coil_h * capacitance_f)):
        raise ValueError("a tuned circuit has a coil and a capacitor of more than nothing")
    return 1 / (2 * math.pi * math.sqrt(coil_h * capacitance_f))


def hand_f(hand_m: float, gap_m: float) -> float:
    """What a ball of radius ``hand_m``, ``gap_m`` from a wall, adds to its
    capacitance: Maxwell's series less its first term, the ball's own,
    ``4πε₀b·Σ_{n ≥ 2} sinh u / sinh(n·u)``, ``cosh u = 1 + gap/b``."""
    _hand(hand_m)
    _gap(gap_m)
    x = gap_m / hand_m
    # acosh(1 + x), written so a small gap keeps its digits.
    u = math.log1p(x + math.sqrt(x * (2 + x)))
    head = math.sinh(u)
    total = 0.0
    for n in range(2, MOST_TERMS):
        term = head / math.sinh(n * u)
        if total + term == total:
            return 4 * math.pi * EPSILON_0 * hand_m * total
        total += term
    raise ValueError("the series did not settle")  # pragma: no cover - never within the bounds


def fixed_hz(theremin: Theremin) -> float:
    """The fixed oscillator: tuned to the variable one with no hand near."""
    return frequency_hz(theremin.coil_h, theremin.tank_f + theremin.antenna_f)


def variable_hz(theremin: Theremin, added_f: float) -> float:
    """The variable oscillator with the hand adding ``added_f``."""
    if not added_f >= 0:
        raise ValueError("a hand adds capacitance, never takes it away")
    return frequency_hz(theremin.coil_h, theremin.tank_f + theremin.antenna_f + added_f)


def tone_hz(theremin: Theremin, added_f: float) -> float:
    """The difference of the two, ``f_fixed − f_variable``, as
    ``f₀·x/((√(1 + x) + 1)·√(1 + x))`` with ``x = C_h/C``: the same number
    without the loss of taking two near ones from each other."""
    if not added_f >= 0:
        raise ValueError("a hand adds capacitance, never takes it away")
    x = added_f / (theremin.tank_f + theremin.antenna_f)
    root = math.sqrt(1 + x)
    return fixed_hz(theremin) * x / ((root + 1) * root)


def note(hz: float) -> Note:
    """The nearest equal-tempered note, A4 at 440 Hz, and the cents above it."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("a tone has a frequency above nothing")
    number = A4_NUMBER + SEMITONES * math.log2(hz / A4_HZ)
    nearest = math.floor(number + 0.5)
    return Note(key=nearest % SEMITONES, octave=nearest // SEMITONES - 1, cents=100 * (number - nearest))


def figures(theremin: Theremin, gap_m: float) -> ThereminFigures:
    """The page's numbers with the hand ``gap_m`` from the antenna."""
    added = hand_f(theremin.hand_m, gap_m)
    fixed = fixed_hz(theremin)
    tone = tone_hz(theremin, added)
    return ThereminFigures(
        gap_m=gap_m,
        hand_f=added,
        fixed_hz=fixed,
        variable_hz=variable_hz(theremin, added),
        tone_hz=tone,
        detuning=tone / fixed,
        note=note(tone) if tone > 0 else None,
    )


def gap_for_tone(theremin: Theremin, hz: float) -> float | None:
    """Where the hand plays ``hz``: the tone falls as the hand withdraws, so
    the gap is halved for (on a logarithmic scale); ``None`` for a tone the
    hand's reach does not play."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("a tone has a frequency above nothing")

    def played(gap: float) -> float:
        return tone_hz(theremin, hand_f(theremin.hand_m, gap))

    if not played(FARTHEST_GAP_M) <= hz <= played(NEAREST_GAP_M):
        return None
    near, far = math.log(NEAREST_GAP_M), math.log(FARTHEST_GAP_M)
    for _ in range(HALVINGS):
        middle = (near + far) / 2
        if played(math.exp(middle)) > hz:
            near = middle
        else:
            far = middle
    return math.exp((near + far) / 2)
