"""The wave from ahead that tips sideways: a container ship steers straight into the waves and begins to roll.

The exhibit is a ship in regular waves that come from the bow. Such waves do not push it sideways. But they change
how strongly it rights itself: with a wave trough amidships its flared ends lie deep, the waterline is wide and the
ship stands stiffly; with a crest amidships the ends come out, the waterline is narrow and it stands weakly. When a
crest passes about twice in every roll, the ship falls back hard and swings out softly, and a roll of two degrees
grows to thirty.

**The model** (:func:`advance`). One angle, the heel ``φ``, as W. N. France and others write it for a C11 class
container ship ("An Investigation of Head-Sea Parametric Rolling and its Influence on Container Lashing Systems",
SNAME annual meeting 2001, eq. (1) to (3)): ``GM(t) = GM₀·(1 + C·cos ωₑt)``, with the linear damping of the ABS
"Guide for the Assessment of Parametric Roll Resonance in the Design of Container Carriers" (2024)::

    φ'' + 2ζω₀φ' + ω₀²·(1 + C·cos θ)·φ·(1 − (φ/φᵥ)²) = 0,   θ' = ωₑ

``θ = 0`` is the trough amidships. For small angles this is Mathieu's equation with damping. The last bracket bends
the righting arm: it is naught again at ``φᵥ`` = 65° (:data:`VANISH_DEG`), and past that angle the ship of the model
turns over, where the run stops. ABS' computed arms of a sample container ship of the C11's length and beam vanish
between about 59° (crest amidships) and 70° (trough); one angle for all of them is this model's own simplification.

**The beat** (:func:`encounter_rate`). In deep water a wave of period ``T`` is ``g·T²/2π`` long; a ship that steams
at ``V`` against it, ``α`` off the bow, meets the crests at ``ωₑ = ω + ω²·V·cos α/g`` (ABS; IMO's MSC.1/Circ.1228 has
the same as ``Tₑ = 3T²/(3T + V·cos α)`` in knots).

**How far the stability swings** (:func:`swing`). ABS' sample ship in waves as long as itself and 15.06 m high: GM
swings by 3.77 m either way about a mean of 4.52 m, so ``C`` = 0.83. IMO: the loss on a crest is "nearly proportional
to the wave height" for waves 0.6 to 2.3 times as long as the ship; ``C`` is therefore taken proportional to the
height. Taken as the same for every length in that range and for every heading up to 60° is this model's assumption,
and so is the mean, which stays that of calm water (the sample's mean is higher).

**Does a small roll grow?** (:func:`growth`). By Floquet's theorem one encounter multiplies ``(φ, φ')`` by a fixed
matrix; the one of its two multipliers that is larger in size, squared, is what two waves make of a small roll. :func:`needed_m` halves
its way to the lowest wave at which it grows. The bounds (:data:`WAVES_S`, :data:`ROLLS_S`) keep the ship in the
first tongue, two waves a roll; the other one IMO names, one wave a roll, is out of reach.

**The ship.** 262 m long, 40 m wide, a roll of 25.7 s: the C11 of October 1998, whose storm had peak periods of 13.5
to 16.4 s. It did not capsize; it lost a third of almost 1300 containers on deck. The damping, 0.03 of the critical
one, is what ABS assumes where no measurement is at hand.

**What it leaves out.** Waves of many heights and lengths at once; the push of waves from the side; pitch and heave,
which in head seas add to the swing; damping that grows with the roll and with the speed; the speed the waves take
from the ship; the containers, the cargo that shifts and the water on deck.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The C11's length between perpendiculars, m (France et al.).
SHIP_M = 262.0
#: ABS' sample: how far GM swings either way about its mean, m, in waves this high, m.
SAMPLE_SWING_M = 3.77
SAMPLE_MEAN_M = 4.52
SAMPLE_WAVE_M = 15.06
#: The heel at which the righting arm is naught again: this model's choice between ABS' 59° and 70°.
VANISH_DEG = 65.0
#: A knot in m/s.
KNOT_M_S = 1852 / 3600

#: The bounds of the page: speed in knots, waves off the bow in degrees, wave period, wave height, roll period, damping.
SPEEDS_KN = (0.0, 25.0)
HEADINGS_DEG = (0.0, 60.0)
WAVES_S = (10.5, 17.0)
HEIGHTS_M = (0.0, 15.0)
ROLLS_S = (22.0, 34.0)
DAMPINGS = (0.0, 0.15)

#: The heel a small disturbance leaves, and the one a nudge adds, degrees.
NUDGE_DEG = 2.0
#: The step of the time loop, s: a hundredth of the shortest encounter and less; half of it changes a run's heel by
#: less than a thousandth of a degree.
STEP_S = 0.05
#: Steps over the one encounter :func:`growth` follows, and halvings of :func:`needed_m` (15 m to 1 mm).
STEPS_PER_WAVE = 60
HALVINGS = 14
#: Above this a small roll counts as growing: without damping it neither grows nor fades, to the step's error.
GROWS = 1 + 1e-6


@dataclass(frozen=True)
class Voyage:
    """What the bridge and the sea set: the ship's speed, the waves' angle off the bow, their period and height,
    the ship's own roll period and its damping as a share of the critical one."""

    speed_kn: float = 8.0
    heading_deg: float = 0.0
    wave_s: float = 15.1
    wave_m: float = 8.0
    roll_s: float = 25.7
    damping: float = 0.03

    def __post_init__(self) -> None:
        if not SPEEDS_KN[0] <= self.speed_kn <= SPEEDS_KN[1]:
            raise ValueError("the ship makes 0 to 25 knots")
        if not HEADINGS_DEG[0] <= self.heading_deg <= HEADINGS_DEG[1]:
            raise ValueError("the waves come from 0 to 60 degrees off the bow")
        if not WAVES_S[0] <= self.wave_s <= WAVES_S[1]:
            raise ValueError("the waves' period is 10.5 to 17 s")
        if not HEIGHTS_M[0] <= self.wave_m <= HEIGHTS_M[1]:
            raise ValueError("the waves are 0 to 15 m high")
        if not ROLLS_S[0] <= self.roll_s <= ROLLS_S[1]:
            raise ValueError("the ship rolls to and fro in 22 to 34 s")
        if not DAMPINGS[0] <= self.damping <= DAMPINGS[1]:
            raise ValueError("the damping is 0 to 0.15 of the critical one")


@dataclass(frozen=True)
class Roll:
    """The ship at one moment: the time, the wave's phase amidships (0 a trough, π a crest), heel and its rate in
    rad and rad/s, the largest heel so far and whether it has turned over."""

    t: float = 0.0
    phase: float = 0.0
    heel: float = math.radians(NUDGE_DEG)
    rate: float = 0.0
    largest: float = math.radians(NUDGE_DEG)
    over: bool = False


@dataclass(frozen=True)
class RollFigures:
    """The page's figures: the waves' length, the time from crest to crest as the ship meets them, the crests in one
    roll, the share by which the stability swings, what two waves make of a small roll, and the lowest wave that lets
    it grow (none up to 15 m)."""

    length_m: float
    encounter_s: float
    beats: float
    swing: float
    growth: float
    needed_m: float | None


def wave_length_m(wave_s: float) -> float:
    """Deep water: ``λ = g·T²/2π``."""
    return G * wave_s * wave_s / (2 * math.pi)


def encounter_rate(v: Voyage) -> float:
    """``ωₑ = ω + ω²·V·cos α/g``, rad/s: how fast the waves pass the ship that steams against them."""
    omega = 2 * math.pi / v.wave_s
    return omega + omega * omega * v.speed_kn * KNOT_M_S * math.cos(math.radians(v.heading_deg)) / G


def swing(wave_m: float) -> float:
    """``C``: the share of its mean by which the stability swings, proportional to the wave's height."""
    return SAMPLE_SWING_M / SAMPLE_MEAN_M * wave_m / SAMPLE_WAVE_M


def growth(v: Voyage) -> float:
    """What two waves make of a small roll: the larger Floquet multiplier's size, squared."""
    own = 2 * math.pi / v.roll_s
    beat = encounter_rate(v)
    share = swing(v.wave_m)
    h = 2 * math.pi / beat / STEPS_PER_WAVE

    def f(t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return y[1], -2 * v.damping * own * y[1] - own * own * (1 + share * math.cos(beat * t)) * y[0]

    a: tuple[float, ...] = (1.0, 0.0)
    b: tuple[float, ...] = (0.0, 1.0)
    for i in range(STEPS_PER_WAVE):
        a = rk4(f, i * h, a, h)
        b = rk4(f, i * h, b, h)
    half = (a[0] + b[1]) / 2
    det = a[0] * b[1] - a[1] * b[0]
    root = half * half - det
    # Two complex multipliers share one size, the root of the determinant.
    return det if root < 0 else (abs(half) + math.sqrt(root)) ** 2


def needed_m(v: Voyage) -> float | None:
    """The lowest wave in which a small roll grows, none if not even 15 m do."""
    low, high = HEIGHTS_M
    if growth(replace(v, wave_m=high)) <= GROWS:
        return None
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if growth(replace(v, wave_m=middle)) > GROWS:
            high = middle
        else:
            low = middle
    return high


def advance(v: Voyage, roll: Roll, steps: int) -> Roll:
    """The ship that many steps of :data:`STEP_S` later; one that has turned over stays as it is."""
    own = 2 * math.pi / v.roll_s
    beat = encounter_rate(v)
    share = swing(v.wave_m)
    vanish = math.radians(VANISH_DEG)
    y: tuple[float, ...] = (roll.phase, roll.heel, roll.rate)
    t, largest, over = roll.t, roll.largest, roll.over

    def f(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        arm = y[1] * (1 - (y[1] / vanish) ** 2)
        return beat, y[2], -2 * v.damping * own * y[2] - own * own * (1 + share * math.cos(y[0])) * arm

    for _ in range(steps):
        if over:
            break
        y = rk4(f, t, y, STEP_S)
        t += STEP_S
        largest = max(largest, abs(y[1]))
        over = abs(y[1]) >= vanish
    return Roll(t, y[0], y[1], y[2], largest, over)


def figures(v: Voyage) -> RollFigures:
    encounter = 2 * math.pi / encounter_rate(v)
    return RollFigures(
        length_m=wave_length_m(v.wave_s),
        encounter_s=encounter,
        beats=v.roll_s / encounter,
        swing=swing(v.wave_m),
        growth=growth(v),
        needed_m=needed_m(v),
    )
