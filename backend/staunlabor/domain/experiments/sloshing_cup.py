"""Why coffee spills (the page ``coffeespill``): the coffee in a carried cup swings from wall to wall by itself, and one's
steps push it, with a beat of their own and with a second one twice as fast.

**The coffee's own swing** (:func:`slosh_hz`). In an upright round cup, ``R`` its radius and ``h`` the coffee's depth, the
slowest swing, up at one wall and down at the other, has ``ω² = (g·k/R)·tanh(k·h/R)`` with ``k`` = 1.841, the first place
where ``J₁`` stops rising (F. T. Dodge, *The New "Dynamic Behavior of Liquids in Moving Containers"*, SwRI 2000,
eq. 1.40 and 1.41). Surface tension is left out; in J. Han's form (*Achievements in the Life Sciences* 10, 2016, eq. 1) it
would make a mug's coffee less than one per cent faster.

**The push.** Han's spectra of a carried mug hold, along the way one walks, the beat of the steps and its multiples; the
second, 3.5 to 4 Hz, is the one he finds at the coffee's own beat. So the cup goes ``x = X₁·cos Ωt + X₂·cos 2Ωt``,
``Ω = 2πf`` with ``f`` the steps a second. He gives no lengths: ``X₁`` and ``X₂`` are assumed, and the page says so.

**The wave** (:func:`beats`, :func:`wave_mm`). How high the coffee stands at the wall obeys ``a'' + 2γa' + ω²a = −Γx''``,
``Γ = 2k·tanh(kh/R)/(k² − 1)``: the first term of M. Reclari et al. (*Physics of Fluids* 26, 052104, 2014, eq. 4), with the
damping put in as Dodge does (section 2.1). It is linear, so each beat has its own steady height, ``Γ·X·Ω²`` over
``√((ω² − Ω²)² + (2γΩ)²)``, and a start from rest adds a free swing that dies away as ``e^{−γt}``: a closed form, no steps
in time.

**The spill** (:func:`spill_s`). The first moment the wave at the front or the back wall reaches the rim.

Left out: the wave's higher forms (at a slow push the first one carries 84 % of the tilt), everything that is not
proportional (Dodge has the damping independent of the wave up to a tenth of the radius; a spilling wave is higher), the
swirl and the up and down of walking, a cup that tilts in the hand, uneven steps, a cup that widens upwards.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Gravity, m/s².
G = 9.81
#: k: the first place where J₁ stops rising (Dodge's 1.841).
ROOT = 1.8411837813406593
#: How tall every vessel here is, cm (Han's mug).
TALL_CM = 9.5
#: The page's ends: how far across, how deep the coffee, steps a second, the cup's way to either side with each beat, and
#: how fast a wave dies away, 1/s.
ACROSS_CM = (4.0, 25.0)
DEPTH_CM = (1.0, 9.0)
STEPS_HZ = (1.0, 2.5)
SWAY_MM = (0.0, 10.0)
SECOND_MM = (0.0, 2.0)
DYING = (0.1, 4.0)
#: How long the page watches, s, and how often it looks whether the rim is reached, 1/s.
WATCH_S = 30.0
LOOKS_HZ = 500
#: How many moments of a step the steady wave is looked at.
PHASES = 180


@dataclass(frozen=True)
class Walk:
    """A cup and how it is carried."""

    #: Inside, wall to wall, and the coffee's depth.
    across_cm: float = 8.2
    depth_cm: float = 8.0
    #: f: steps a second.
    steps_hz: float = 1.7
    #: X₁ and X₂: how far the cup goes to either side with the steps, and with twice their beat.
    sway_mm: float = 5.0
    second_mm: float = 0.7
    #: γ: how fast a wave left alone dies away, 1/s.
    dying: float = 0.67

    def __post_init__(self) -> None:
        for value, (low, high), words in (
            (self.across_cm, ACROSS_CM, "the cup is 4 to 25 cm across"),
            (self.depth_cm, DEPTH_CM, "the coffee is 1 to 9 cm deep"),
            (self.steps_hz, STEPS_HZ, "one takes 1 to 2.5 steps a second"),
            (self.sway_mm, SWAY_MM, "the cup goes 0 to 10 mm with the steps"),
            (self.second_mm, SECOND_MM, "the cup goes 0 to 2 mm with the second beat"),
            (self.dying, DYING, "a wave dies away at 0.1 to 4 a second"),
        ):
            if not low <= value <= high:
                raise ValueError(words)


@dataclass(frozen=True)
class Beat:
    """One beat of the push and the steady wave it keeps up."""

    #: Ω, rad/s; the wave's height at the wall, mm; how far it lags behind the cup, rad.
    omega: float
    high_mm: float
    lag: float


@dataclass(frozen=True)
class SpillFigures:
    #: The coffee's own swings a second, those of the second beat, and the coffee's swings with each step.
    slosh_hz: float
    second_hz: float
    swings: float
    #: Once settled: the wave at the wall from the steps alone, from the second beat alone, and both together.
    steps_mm: float
    second_mm: float
    most_mm: float
    #: From the coffee to the rim.
    rim_mm: float
    #: When it first spills, and with which step; None where it does not within :data:`WATCH_S`.
    spill_s: float | None
    spill_step: int | None
    #: The steps a second whose second beat is the coffee's own.
    worst_hz: float


def _tanh(walk: Walk) -> float:
    return math.tanh(2 * ROOT * walk.depth_cm / walk.across_cm)


def slosh_hz(walk: Walk) -> float:
    """How often a second the coffee swings by itself."""
    return math.sqrt(G * ROOT / (walk.across_cm / 200) * _tanh(walk)) / (2 * math.pi)


def beats(walk: Walk) -> tuple[Beat, Beat]:
    """The steady waves of the steps' beat and of the second one."""
    own = 2 * math.pi * slosh_hz(walk)
    share = 2 * ROOT * _tanh(walk) / (ROOT * ROOT - 1)

    def beat(omega: float, way_mm: float) -> Beat:
        stiff, rubbed = own * own - omega * omega, 2 * walk.dying * omega
        return Beat(omega, share * way_mm * omega * omega / math.hypot(stiff, rubbed), math.atan2(rubbed, stiff))

    pace = 2 * math.pi * walk.steps_hz
    return beat(pace, walk.sway_mm), beat(2 * pace, walk.second_mm)


def wave_mm(walk: Walk, t_s: float) -> float:
    """How high the coffee stands at the wall ``t_s`` after the first step, from rest; at the other wall as much lower."""
    if not 0 <= t_s <= WATCH_S:
        raise ValueError("the walk is watched for 30 s")
    own, both = 2 * math.pi * slosh_hz(walk), beats(walk)
    # The free swing that leaves height and speed naught at the start.
    even = -sum(b.high_mm * math.cos(b.lag) for b in both)
    odd = walk.dying * even - sum(b.high_mm * b.omega * math.sin(b.lag) for b in both)
    free = math.sqrt(own * own - walk.dying * walk.dying)
    swing = even * math.cos(free * t_s) + odd / free * math.sin(free * t_s)
    steady = sum(b.high_mm * math.cos(b.omega * t_s - b.lag) for b in both)
    return steady + math.exp(-walk.dying * t_s) * swing


def most_mm(walk: Walk) -> float:
    """The highest the wave stands at either wall once it has settled."""
    both = beats(walk)
    return max(
        abs(sum(b.high_mm * math.cos((i + 1) * 2 * math.pi * k / PHASES - b.lag) for i, b in enumerate(both)))
        for k in range(PHASES)
    )


def spill_s(walk: Walk) -> float | None:
    """When the wave first reaches the rim, at the front or the back; None where it does not while the page watches."""
    rim = 10 * (TALL_CM - walk.depth_cm)
    for k in range(int(WATCH_S * LOOKS_HZ) + 1):
        if abs(wave_mm(walk, k / LOOKS_HZ)) >= rim:
            return k / LOOKS_HZ
    return None


def figures(walk: Walk) -> SpillFigures:
    """The page's numbers for ``walk``."""
    own = slosh_hz(walk)
    first, second = beats(walk)
    spilled = spill_s(walk)
    return SpillFigures(
        slosh_hz=own,
        second_hz=2 * walk.steps_hz,
        swings=own / walk.steps_hz,
        steps_mm=first.high_mm,
        second_mm=second.high_mm,
        most_mm=most_mm(walk),
        rim_mm=10 * (TALL_CM - walk.depth_cm),
        spill_s=spilled,
        spill_step=None if spilled is None else math.floor(spilled * walk.steps_hz) + 1,
        worst_hz=own / 2,
    )
