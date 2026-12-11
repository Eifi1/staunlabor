"""The balancing forks: two forks hooked into each other hang from a toothpick
whose tip rests on a glass's rim (the page ``forks``).

The exhibit is two table forks pushed into each other by their tines, a
toothpick wedged between the tines, and a glass. The toothpick's tip is laid
on the rim; the forks hang out in the air beside the glass, and they stay
there. The part of the toothpick over the glass can even be burnt away, back
to the rim.

**Why it holds.** The forks reach back towards the glass and down, so the
common centre of mass of forks and toothpick lies below the toothpick, under
the rim. The rim is the one point the whole thing rests on: it hangs from it
like a pendulum, and comes to rest tilted so that its centre of mass is
straight below the rim. Pushed, it swings back. It can hang only while its
centre of mass lies below the toothpick's line: above it, no tilt would bring
it below the rim with the toothpick still lying on top of the rim, and it
turns over and falls.

**The model.** A side view of rigid bodies, the rim's point the pivot. Every
part is placed in the body's own frame: from the rim along the toothpick,
outwards (``x``), and across it, up while the toothpick lies level (``z``).
Each fork is straight in the side view and leaves the toothpick at the
forks' joint, ``crossing_m`` out from the rim, at ``angle_deg`` below the
toothpick, back towards the glass: its head (tines and neck) a block, its
handle a rod, its mass spread evenly along its length. The two forks lie one
behind the other in the side view: for a swing about the rim, whose axis runs
across the side view, only how far each part lies along and across the
toothpick counts, never how far it lies to the side. The toothpick is a rod
from the joint back across the rim and into the glass; burnt, it ends at the
rim. The centre of mass is ``Σ mᵢ·rᵢ / Σ mᵢ``; at rest the toothpick is
tilted by ``tan θ = x_S/(−z_S)`` (outer end down for ``θ > 0``), the centre
``d = |r_S|`` below the rim; the moment of inertia about the rim is each
part's own plus ``mᵢ·rᵢ²`` (Steiner), and a small swing has the compound
pendulum's period ``2π·√(I/(m·g·d))``. The swing is computed in closed form;
nothing here is stepped.

**What it leaves out.** Sliding: the toothpick lies on the rim and only
friction keeps it from sliding along it; the steeper it lies, the more it
takes, ``μ ≥ |tan θ|``, and the model takes the rim to hold it wherever it
rests (``figures`` says how much friction that needs). The rim's roundness
(its point of contact moves a little as the toothpick tilts), the swing's
dying away (friction at the rim and the air), turning about the vertical and
rocking sideways (a side view sees neither), the glass and the table in the
way of the handles, the forks bending, and the fork's real shape: its mass
is taken as spread evenly along it, its head as a block 1 cm high.

**The values.** The fork, 20.5 cm long and 38 g, is the ZWILLING Nova dinner
fork as its maker states it (item 07141-002-9: 20.5 cm, net weight
0.038 kg), close to the "about 35 grams" a physicist gives for the forks of
this trick (Chad Orzel, ScienceBlogs, 2007); its head of 6 cm is assumed.
The toothpick is assumed: 6.5 cm, 2 mm thick, of birch at about 650 kg/m³,
0.13 g.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from staunlabor.domain.experiments.constants import G

#: The forks' angle below the toothpick that the page offers, degrees: from
#: the handles 30° up (the centre of mass above the toothpick) to 100° down,
#: a little past straight down, out from the glass.
ANGLE_DEG = (-30.0, 100.0)
#: The nearest the forks' joint comes to the rim, m.
NEAREST_M = 0.01


@dataclass(frozen=True)
class TableFork:
    """One table fork, seen from the side: its length, its mass spread evenly
    along it, its head (tines and neck, at the joint's end) a block."""

    length_m: float = 0.205
    mass_kg: float = 0.038
    head_m: float = 0.06
    #: The head's height seen from the side, across the fork.
    head_height_m: float = 0.01

    def __post_init__(self) -> None:
        if not 0.05 <= self.length_m <= 0.5:
            raise ValueError("a fork is 5 to 50 cm long")
        if not 0.001 <= self.mass_kg <= 0.5:
            raise ValueError("a fork weighs 1 g to 500 g")
        if not 0 < self.head_m < self.length_m:
            raise ValueError("a fork's head is part of it")
        if not 0 <= self.head_height_m <= 0.05:
            raise ValueError("a fork's head is at most 5 cm high")


@dataclass(frozen=True)
class Toothpick:
    length_m: float = 0.065
    mass_kg: float = 0.00013

    def __post_init__(self) -> None:
        if not 0.02 <= self.length_m <= 0.3:
            raise ValueError("a toothpick is 2 to 30 cm long")
        if not 0 <= self.mass_kg <= 0.01:
            raise ValueError("a toothpick weighs at most 10 g")


@dataclass(frozen=True)
class ForkBalance:
    """The two forks, the toothpick and how they are put together on the rim."""

    fork: TableFork = field(default_factory=TableFork)
    toothpick: Toothpick = field(default_factory=Toothpick)
    #: From the rim out along the toothpick to the forks' joint, m.
    crossing_m: float = 0.05
    #: The forks' angle below the toothpick, back towards the glass, degrees.
    angle_deg: float = 60.0
    #: Whether the toothpick is burnt back to the rim.
    burnt: bool = False

    def __post_init__(self) -> None:
        if not NEAREST_M <= self.crossing_m <= self.toothpick.length_m:
            raise ValueError(f"the forks hold the toothpick {NEAREST_M * 100:g} cm to its length out from the rim")
        if not ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]:
            raise ValueError(f"the forks leave the toothpick at {ANGLE_DEG[0]:g}° to {ANGLE_DEG[1]:g}° below it")


@dataclass(frozen=True)
class Part:
    """One rigid part in the body's frame: its mass, its centre and its own
    moment of inertia about that centre, about the axis across the side view."""

    mass_kg: float
    x_m: float
    z_m: float
    own_kg_m2: float


Point = tuple[float, float]


@dataclass(frozen=True)
class ForkFigures:
    mass_kg: float
    #: The common centre of mass in the body's frame: along the toothpick from
    #: the rim, and across it (up while it lies level).
    centre_x_m: float
    centre_z_m: float
    #: How far the centre of mass lies from the rim: below it, at rest.
    distance_m: float
    #: The moment of inertia about the rim.
    inertia_kg_m2: float
    #: Whether it can hang from the rim: its centre of mass below the toothpick.
    hangs: bool
    #: The toothpick's tilt at rest, outer end down; None where it cannot hang.
    tilt_deg: float | None
    #: A small swing's period.
    period_s: float | None
    #: How far the forks' tines, at the joint, reach out past the rim,
    #: horizontally, at rest.
    reach_m: float | None
    #: How far the handles' ends reach back behind the rim at rest: as far as
    #: the tines reach out, give or take the toothpick, since the forks' own
    #: centre hangs under the rim.
    back_m: float | None
    #: The friction the rim must give to hold the toothpick where it rests:
    #: ``μ ≥ |tan θ|``.
    friction: float | None
    #: How much of the toothpick lies over the glass, inside the rim.
    inside_m: float


def _direction(b: ForkBalance) -> Point:
    """Along each fork from the joint, in the body's frame: back towards the
    glass and ``angle_deg`` below the toothpick."""
    a = math.radians(b.angle_deg)
    return -math.cos(a), -math.sin(a)


def joint(b: ForkBalance) -> Point:
    """Where the forks hold the toothpick, in the body's frame."""
    return b.crossing_m, 0.0


def handle_end(b: ForkBalance) -> Point:
    """The handles' ends, in the body's frame."""
    ux, uz = _direction(b)
    return b.crossing_m + b.fork.length_m * ux, b.fork.length_m * uz


def toothpick_ends(b: ForkBalance) -> tuple[Point, Point]:
    """The toothpick's inner end (over the glass, or at the rim once burnt)
    and its outer end at the joint, in the body's frame."""
    inner = 0.0 if b.burnt else b.crossing_m - b.toothpick.length_m
    return (inner, 0.0), (b.crossing_m, 0.0)


def parts(b: ForkBalance) -> list[Part]:
    """The two forks' heads and handles, one behind the other, and the toothpick."""
    f = b.fork
    ux, uz = _direction(b)
    head_kg = f.mass_kg * f.head_m / f.length_m
    handle_kg = f.mass_kg - head_kg
    handle_m = f.length_m - f.head_m
    head_at = f.head_m / 2
    handle_at = f.head_m + handle_m / 2
    head = Part(
        head_kg,
        b.crossing_m + head_at * ux,
        head_at * uz,
        head_kg * (f.head_m**2 + f.head_height_m**2) / 12,
    )
    handle = Part(handle_kg, b.crossing_m + handle_at * ux, handle_at * uz, handle_kg * handle_m**2 / 12)
    (inner, _), (outer, _) = toothpick_ends(b)
    stick_m = outer - inner
    stick_kg = b.toothpick.mass_kg * stick_m / b.toothpick.length_m
    stick = Part(stick_kg, (inner + outer) / 2, 0.0, stick_kg * stick_m**2 / 12)
    return [head, handle, head, handle, stick]


def mass_kg(b: ForkBalance) -> float:
    return sum(p.mass_kg for p in parts(b))


def centre_m(b: ForkBalance) -> Point:
    """The common centre of mass, ``Σ mᵢ·rᵢ / Σ mᵢ``, in the body's frame."""
    ps = parts(b)
    m = sum(p.mass_kg for p in ps)
    return sum(p.mass_kg * p.x_m for p in ps) / m, sum(p.mass_kg * p.z_m for p in ps) / m


def inertia_kg_m2(b: ForkBalance) -> float:
    """About the rim's point: each part's own, moved there by Steiner."""
    return sum(p.own_kg_m2 + p.mass_kg * (p.x_m**2 + p.z_m**2) for p in parts(b))


def hangs(b: ForkBalance) -> bool:
    """Whether it can hang from the rim: its centre of mass below the
    toothpick's line, so a tilt of less than a right angle brings it straight
    below the rim with the toothpick still on top of it."""
    return centre_m(b)[1] < 0


def placed(point: Point, tilt_rad: float) -> Point:
    """A point of the body's frame in the glass's: from the rim, outwards and
    up, with the toothpick tilted by ``tilt_rad`` (outer end down)."""
    x, z = point
    c, s = math.cos(tilt_rad), math.sin(tilt_rad)
    return x * c + z * s, -x * s + z * c


def centre_height_m(b: ForkBalance, tilt_rad: float) -> float:
    """How high the centre of mass lies above the rim with the toothpick
    tilted by ``tilt_rad``: the potential energy over ``m·g``."""
    return placed(centre_m(b), tilt_rad)[1]


def rest_tilt_rad(b: ForkBalance) -> float | None:
    """The tilt at which the centre of mass hangs straight below the rim,
    ``tan θ = x_S/(−z_S)``; None where it cannot hang."""
    x, z = centre_m(b)
    return math.atan2(x, -z) if z < 0 else None


def period_s(b: ForkBalance) -> float | None:
    """A small swing about the rest: the compound pendulum, ``2π·√(I/(m·g·d))``."""
    if not hangs(b):
        return None
    return 2 * math.pi * math.sqrt(inertia_kg_m2(b) / (mass_kg(b) * G * math.hypot(*centre_m(b))))


def swing_rad(b: ForkBalance, amplitude_rad: float, t_s: float) -> float:
    """The tilt ``t_s`` after a nudge has set it swinging ``amplitude_rad``
    either side of its rest, small enough for the swing to be a cosine:
    ``θ(t) = θ₀ + A·cos(2π·t/T)``. Undamped: the friction that stops it is
    left out."""
    rest = rest_tilt_rad(b)
    period = period_s(b)
    if rest is None or period is None:
        raise ValueError("only forks that hang from the rim swing")
    if not 0 <= amplitude_rad <= math.radians(15):
        raise ValueError("a small swing is at most 15° either side")
    return rest + amplitude_rad * math.cos(2 * math.pi * t_s / period)


def figures(b: ForkBalance) -> ForkFigures:
    x, z = centre_m(b)
    tilt = rest_tilt_rad(b)
    reach = back = friction = None
    if tilt is not None:
        jx, _ = placed(joint(b), tilt)
        ex, _ = placed(handle_end(b), tilt)
        reach, back, friction = jx, -ex, abs(math.tan(tilt))
    return ForkFigures(
        mass_kg=mass_kg(b),
        centre_x_m=x,
        centre_z_m=z,
        distance_m=math.hypot(x, z),
        inertia_kg_m2=inertia_kg_m2(b),
        hangs=tilt is not None,
        tilt_deg=None if tilt is None else math.degrees(tilt),
        period_s=period_s(b),
        reach_m=reach,
        back_m=back,
        friction=friction,
        inside_m=0.0 if b.burnt else b.toothpick.length_m - b.crossing_m,
    )
