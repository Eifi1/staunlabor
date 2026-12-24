"""Strength laid by: a bow, drawn slowly by an arm and emptied by its string in
a hundredth of a second.

**What is stored** (:func:`stored_j`). The work the arm does is the area under
the force over the distance the string is drawn (H. O. Meyer, "Applications of
Physics to Archery", arXiv:1511.02250, Eq. 10). Three bows of the same greatest
force and the same draw store different amounts, by the shape of that curve
(:data:`BOWS`): each is a table of 21 forces, as shares of the greatest one,
read off a published figure and joined by straight lines:

* the straight longbow, B. W. Kooi's computed "KL bow" (*On the Mechanics of the
  Bow and Arrow*, thesis, Groningen 1983, figure 4.13), the readings eased by at
  most 0.02 so that their area is the one his text states (q = 0.407);
* the recurve, a competition bow measured by C. Tuijn and B. W. Kooi (Eur. J.
  Phys. 13, 127, 1992, figure 5a, the Greenhorn bow);
* the compound, Meyer's own bow as he measured it while the string goes back
  (his figure 9), so its friction is already taken off.

**What the arrow gets** (:func:`speed_ms`). Limbs and string have to be set
moving too. P. E. Klopsteg put all of that into one number, the virtual mass
``K``: the mass that at the arrow's speed would have just the energy left in the
bow. Then ``W = ½(m + K)v²``. ``K`` is 5 g for Meyer's bow, 5.8 g for Tuijn and
Kooi's OK2 bow, and 6.1 g for the KL bow (from the share of 0.765 that Kooi's
computation gives an arrow of twice 0.0769 limb masses of 0.13 kg, 20 g).

**How long it takes** (:func:`push`). The same balance holds at every place on
the way, so the speed there is known; the time is added up over short slices.

**The flight** (:func:`fly`). At 45°, with a drag that grows as the square of
the speed, ``dv/dt = −κv²``, κ = 0.00231 /m as Meyer measured for his arrow of
20.62 g. Every arrow here has that arrow's outside, so κ goes as one over the
mass.

**The spear** to compare with is the longest throw of the men's javelin final in
Seville in 1999: 29.71 m/s, 89.52 m (J. Campos, G. Brizuela, V. Ramón, New
Studies in Athletics 19); a men's javelin has 800 g.

**Assumed**: the draw takes one second (:data:`DRAW_S`), at an even pace.

**Left out**: the friction in the limbs (small in modern bows, more in wooden
ones), the arrow's bending, the bow's recoil, lift on the arrow and wind, the
heights of bow and target. ``K`` is taken as fixed; in Kooi's finer computation it
grows for a light arrow, so there this model promises too much. The three bows are
three examples, not their kinds: Kooi found the kinds to differ little.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The arm draws for so long, an assumption of this page.
DRAW_S = 1.0
#: The slices the string's way back is cut into.
SLICES = 200
#: The arrow whose drag was measured: its mass, kg, and how its speed decays, 1/m.
SAMPLE_KG = 0.02062
SAMPLE_DECAY = 0.00231
#: The flight: the angle it starts at, its step.
CLIMB_DEG = 45.0
FLIGHT_STEP_S = 0.02
#: The javelin: its mass, kg, the speed and the length of the longest throw of the 1999 final.
JAVELIN_KG = 0.8
JAVELIN_MS = 29.71
JAVELIN_M = 89.52


@dataclass(frozen=True)
class Bow:
    """A bow: its force along the draw, shares of the greatest, evenly spaced
    from the string at rest to the full draw; and its virtual mass, kg."""

    shape: tuple[float, ...]
    virtual_kg: float


# fmt: off
BOWS: dict[str, Bow] = {
    "longbow": Bow(
        shape=(
            0.0, 0.085, 0.15, 0.21, 0.26, 0.315, 0.355, 0.39, 0.43, 0.47, 0.51,
            0.55, 0.595, 0.64, 0.69, 0.735, 0.785, 0.84, 0.89, 0.945, 1.0,
        ),
        virtual_kg=0.0061,
    ),
    "recurve": Bow(
        shape=(
            0.0, 0.1, 0.195, 0.27, 0.335, 0.395, 0.45, 0.495, 0.54, 0.58, 0.615,
            0.65, 0.685, 0.72, 0.76, 0.795, 0.835, 0.875, 0.915, 0.955, 1.0,
        ),
        virtual_kg=0.0058,
    ),
    "compound": Bow(
        shape=(
            0.0, 0.15, 0.315, 0.495, 0.635, 0.77, 0.86, 0.93, 0.98, 0.995, 1.0,
            0.985, 0.97, 0.95, 0.92, 0.88, 0.84, 0.755, 0.645, 0.505, 0.355,
        ),
        virtual_kg=0.005,
    ),
}
# fmt: on


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the bow, its greatest force, N, how far the string
    is drawn, m, and the arrow, kg."""

    bow: str = "recurve"
    force_n: float = 170.0
    draw_m: float = 0.48
    arrow_kg: float = 0.02

    def __post_init__(self) -> None:
        if self.bow not in BOWS:
            raise ValueError("the bow is a longbow, a recurve or a compound")
        if not (10 <= self.force_n <= 1000):
            raise ValueError("the bow pulls with 10 to 1000 newtons at most")
        if not (0.1 <= self.draw_m <= 1):
            raise ValueError("the string is drawn 0.1 to 1 metre")
        if not (0.001 <= self.arrow_kg <= 2):
            raise ValueError("the arrow has 1 gram to 2 kilograms")


@dataclass(frozen=True)
class Moment:
    """The string on its way back: the time since the release, s, how much of the
    draw is left (1 to 0) and its speed, m/s."""

    t: float
    drawn: float
    speed: float


@dataclass(frozen=True)
class Flight:
    """The arrow's way through the air, metres along and up, each step, and its time, s."""

    places: tuple[tuple[float, float], ...]
    time_s: float


@dataclass(frozen=True)
class ShotFigures:
    """The page's numbers for a shot."""

    stored_j: float
    hold_n: float
    arrow_j: float
    share: float
    speed: float
    push_s: float
    arm_w: float
    string_w: float
    gain: float
    range_m: float
    flight_s: float


def _cell(bow: Bow, drawn: float) -> tuple[int, float]:
    """The table's cell at a share of the draw, and how far into it."""
    if not (0 <= drawn <= 1):
        raise ValueError("the string is drawn between naught and all the way")
    cells = len(bow.shape) - 1
    i = min(cells - 1, int(drawn * cells))
    return i, drawn * cells - i


def force_n(s: Setup, drawn: float) -> float:
    """The force at a share of the draw, N."""
    shape = BOWS[s.bow].shape
    i, into = _cell(BOWS[s.bow], drawn)
    return s.force_n * (shape[i] + (shape[i + 1] - shape[i]) * into)


def stored_j(s: Setup, drawn: float = 1.0) -> float:
    """The area under the force up to a share of the draw, J: the work done so far."""
    shape = BOWS[s.bow].shape
    i, into = _cell(BOWS[s.bow], drawn)
    whole = sum((a + b) / 2 for a, b in pairwise(shape[: i + 1]))
    begun = into * (shape[i] + (shape[i + 1] - shape[i]) * into / 2)
    return s.force_n * s.draw_m * (whole + begun) / (len(shape) - 1)


def speed_ms(s: Setup, left: float = 0.0) -> float:
    """The arrow's speed when a share of the draw is still left, m/s: what the bow
    has given so far moves the arrow and the virtual mass."""
    given = stored_j(s) - stored_j(s, left)
    return math.sqrt(2 * given / (s.arrow_kg + BOWS[s.bow].virtual_kg))


def push(s: Setup) -> tuple[Moment, ...]:
    """The string's way back: each slice at the mean of the speeds at its ends."""
    moments = [Moment(0.0, 1.0, 0.0)]
    for i in range(1, SLICES + 1):
        before = moments[-1]
        left = (SLICES - i) / SLICES
        speed = speed_ms(s, left)
        moments.append(Moment(before.t + 2 * (s.draw_m / SLICES) / (before.speed + speed), left, speed))
    return tuple(moments)


def _in_air(decay: float, z: tuple[float, ...]) -> tuple[float, ...]:
    _x, _y, u, v = z
    slowed = decay * math.hypot(u, v)
    return u, v, -slowed * u, -G - slowed * v


def fly(speed: float, mass_kg: float) -> Flight:
    """An arrow shot at 45° from the ground until it is down again."""
    if not (0 < speed <= 1000 and mass_kg > 0):
        raise ValueError("the arrow has a speed, 1000 m/s at most, and a mass")
    decay = SAMPLE_DECAY * SAMPLE_KG / mass_kg
    climb = math.radians(CLIMB_DEG)
    z: tuple[float, ...] = (0.0, 0.0, speed * math.cos(climb), speed * math.sin(climb))
    places = [(0.0, 0.0)]
    t = 0.0
    while True:
        after = rk4(lambda _t, y: _in_air(decay, y), t, z, FLIGHT_STEP_S)
        if after[1] <= 0:
            part = z[1] / (z[1] - after[1]) if z[1] > 0 else 1.0
            places.append((z[0] + part * (after[0] - z[0]), 0.0))
            return Flight(tuple(places), t + part * FLIGHT_STEP_S)
        t += FLIGHT_STEP_S
        z = after
        places.append((z[0], z[1]))


def figures(s: Setup) -> ShotFigures:
    """The page's numbers: what is stored, what the arrow gets, how fast each is, how far it flies."""
    stored = stored_j(s)
    speed = speed_ms(s)
    push_s = push(s)[-1].t
    flight = fly(speed, s.arrow_kg)
    arrow = s.arrow_kg * speed**2 / 2
    return ShotFigures(
        stored_j=stored,
        hold_n=force_n(s, 1.0),
        arrow_j=arrow,
        share=arrow / stored,
        speed=speed,
        push_s=push_s,
        arm_w=stored / DRAW_S,
        string_w=stored / push_s,
        gain=DRAW_S / push_s,
        range_m=flight.places[-1][0],
        flight_s=flight.time_s,
    )
