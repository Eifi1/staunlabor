"""The Pulfrich pendulum: a pendulum swinging in a plane seems to go round an
oval when one eye looks through a dark glass.

The exhibit is a pendulum swinging left and right across the visitor's view.
With a dark glass before one eye, both eyes open, the bob seems to travel
round an oval, farther away while it swings one way and nearer while it swings
back; the glass on the other eye turns the oval round.

**Why.** The eye behind the glass gets less light, and a dimmer picture
reaches the brain later (Pulfrich 1922): about 15 ms for a factor of ten in
the light, a glass of optical density 1 (Wikipedia, "Pulfrich effect", after
Lit 1949 and Rogers & Anstis 1972). That eye sees the bob where it was ``Δt``
before, so the two eyes see it at two places of the pendulum's plane,
``Δx = x(t) − x(t − Δt)`` apart, about ``v·Δt``: a disparity. The bob is seen
where the two lines of sight cross. With the eyes ``b`` apart and the plane
``D`` away they cross at ``z = D·b/(b − Δx)`` while the dark eye's picture
lags on the far side of the bare eye's (behind the plane) and at
``D·b/(b + Δx)`` while it lags on the near side (in front of it). The bob is
fastest in the middle and stands at the ends, so the depth is greatest in the
middle and naught near the ends: the path seen is an oval round the true
straight one. With the glass on the left eye it runs clockwise seen from
above, farther while the bob swings to the right; on the right eye the other
way round.

**The model.** The bob's sideways swing a sine, ``x = A·sin ωt``, ``ω =
√(g/L)``, the small-angle pendulum; the bob a point in the plane ``z = D``;
the eyes two points ``b`` = 63 mm apart on a line parallel to it; the delay
``Δt = k·d`` for a glass of optical density ``d`` (a share ``10^−d`` of the
light through it), ``k`` = 15 ms, straight in the density; and the bob seen
where the two lines of sight cross. Closed forms throughout, no time loop.

**What it leaves out.** That the delay depends on how bright the scene is and
differs from one person to the next, and that the source gives it for a
factor of ten only: the straight line in the density is the model's. That a
shift too large for the brain to fuse into one picture is seen double, not
deep. The other cues to depth the brain weighs too (the bob's size, the rod,
the frame). The bob's rise at the ends of its arc, which moves it up, not in
depth; a pendulum losing its swing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The eye's delay behind a dark glass, seconds per unit of its optical
#: density: "about a 15 ms delay for a factor of ten difference in average
#: retinal illuminance" (Wikipedia, "Pulfrich effect"); a glass of density 1
#: lets a tenth of the light through.
DELAY_S_PER_DENSITY = 0.015
#: Between the pupils, m: the adult mean is "around 63 mm" (Dodgson 2004).
EYES_M = 0.063
#: Which eye wears the glass; "none" is the exhibit with the glass put down.
GLASS_EYES = ("none", "left", "right")
#: Points round one swing for the path seen and the way it turns.
PATH_POINTS = 240
#: A path seen enclosing less than this, m², turns neither way: the glass
#: makes no shift worth a name (floats leave some 10⁻¹⁷ on a straight line).
FLAT_M2 = 1e-12


@dataclass(frozen=True)
class Pulfrich:
    #: The pendulum's length, pivot to bob, m: it sets the swing's period.
    length_m: float = 1.0
    #: How far the bob swings out to either side, m.
    amplitude_m: float = 0.2
    #: From the eyes to the plane the pendulum swings in, m.
    distance_m: float = 2.0
    #: The glass's optical density: it lets a share ``10^−density`` of the light through.
    density: float = 1.0
    #: Which eye looks through it: "left", "right", or "none".
    eye: str = "left"

    def __post_init__(self) -> None:
        if not 0.2 <= self.length_m <= 10:
            raise ValueError("the pendulum is 0.2 to 10 m long")
        if not 0 < self.amplitude_m <= self.length_m / 2:
            raise ValueError("the bob swings out by more than nothing and at most half the pendulum's length")
        if not 0.5 <= self.distance_m <= 20:
            raise ValueError("the pendulum swings 0.5 to 20 m from the eyes")
        if not 0 <= self.density <= 4:
            raise ValueError("the glass's optical density is 0 to 4")
        if self.eye not in GLASS_EYES:
            raise ValueError("the glass is on the left eye, the right eye, or none")
        if largest_shift_m(self) >= EYES_M:
            raise ValueError(
                "the dark eye's picture lags by more than the eyes are apart: the lines of sight never cross"
            )


def omega_rad_s(length_m: float) -> float:
    """The small-angle pendulum's angular frequency, ``√(g/L)``."""
    return math.sqrt(G / length_m)


def period_s(length_m: float) -> float:
    """The small-angle pendulum's period, ``2π·√(L/g)``."""
    return 2 * math.pi / omega_rad_s(length_m)


def delay_s(density: float) -> float:
    """How much later the eye behind a glass of this density sees: ``k·d``."""
    return DELAY_S_PER_DENSITY * density


def lag_s(p: Pulfrich) -> float:
    """The delay between the two eyes: the glass's, or none with the glass put down."""
    return 0.0 if p.eye == "none" else delay_s(p.density)


def light_share(density: float) -> float:
    """The share of the light a glass of this optical density lets through, ``10^−d``."""
    return 10.0 ** (-density)


def swing_m(p: Pulfrich, t: float) -> float:
    """Where the bob is at ``t``, sideways, m, right positive: ``A·sin ωt``, in the middle at 0, moving right."""
    return p.amplitude_m * math.sin(omega_rad_s(p.length_m) * t)


def eyes_see_m(p: Pulfrich, t: float) -> tuple[float, float]:
    """Where on the pendulum's plane the left eye and the right eye see the bob
    at ``t``, sideways: the eye behind the glass where it was ``Δt`` before."""
    now = swing_m(p, t)
    late = swing_m(p, t - lag_s(p))
    if p.eye == "left":
        return late, now
    if p.eye == "right":
        return now, late
    return now, now


def crossing_m(left_m: float, right_m: float, distance_m: float, eyes_m: float = EYES_M) -> tuple[float, float]:
    """Where the two lines of sight cross, ``(x, z)`` from the middle between
    the eyes: the left eye at ``(−b/2, 0)`` looking through ``(left_m, D)``,
    the right eye at ``(b/2, 0)`` through ``(right_m, D)``. Both reach the
    plane at the same share ``s`` of the way, ``z = s·D``, and meet where
    ``−b/2 + s·(left + b/2) = b/2 + s·(right − b/2)``, at ``s = b/(b + left − right)``."""
    # The pictures' distance first: two eyes seeing one place cross at the
    # plane exactly, where ``(b + x) − x`` would miss ``b`` by a rounding.
    gap = eyes_m + (left_m - right_m)
    if gap <= 0:
        raise ValueError("the lines of sight do not cross in front of the eyes")
    s = eyes_m / gap
    return -eyes_m / 2 + s * (left_m + eyes_m / 2), s * distance_m


def seen_m(p: Pulfrich, t: float) -> tuple[float, float]:
    """Where the bob is seen at ``t``: ``(x, z)``, sideways from the middle
    between the eyes and away from them, m."""
    left, right = eyes_see_m(p, t)
    return crossing_m(left, right, p.distance_m)


def depth_m(p: Pulfrich, t: float) -> float:
    """How far behind the pendulum's plane the bob is seen at ``t``, m;
    negative in front of it."""
    return seen_m(p, t)[1] - p.distance_m


def path_m(p: Pulfrich, points: int = PATH_POINTS) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The path seen over one swing, from the middle moving right: ``points``
    places evenly in time, as the sideways and the away coordinates."""
    period = period_s(p.length_m)
    seen = [seen_m(p, period * k / points) for k in range(points)]
    return tuple(x for x, _ in seen), tuple(z for _, z in seen)


def turn_m2(p: Pulfrich) -> float:
    """The area the path seen encloses, m², signed by the way it runs seen from
    above (the eyes at the bottom, the right to the right): positive
    anticlockwise. The shoelace formula round :func:`path_m`, written
    ``½·Σ x_k·(z_{k+1} − z_{k−1})``: a path all at one depth then encloses
    naught exactly, not the rounding of its sines. A plain loop, not ``sum``,
    whose compensated adding the port has not."""
    xs, zs = path_m(p)
    n = len(xs)
    area = 0.0
    for k in range(n):
        area += xs[k] * (zs[(k + 1) % n] - zs[k - 1])
    return area / 2


def sense(p: Pulfrich) -> str:
    """Which way the bob is seen to go round, from above: "clockwise",
    "anticlockwise", or "none" for a path that encloses nothing."""
    area = turn_m2(p)
    if abs(area) < FLAT_M2:
        return "none"
    return "anticlockwise" if area > 0 else "clockwise"


def largest_shift_m(p: Pulfrich) -> float:
    """The largest distance between the two pictures on the plane over a swing:
    ``x(t) − x(t − Δt) = 2A·sin(ωΔt/2)·cos(ω(t − Δt/2))``, at most
    ``2A·sin(ωΔt/2)``, when the bob is ``Δt/2`` past the middle."""
    return 2 * p.amplitude_m * abs(math.sin(omega_rad_s(p.length_m) * lag_s(p) / 2))


@dataclass(frozen=True)
class PulfrichFigures:
    #: The swing's period, s; the bob's speed in the middle, m/s.
    period_s: float
    speed_m_s: float
    #: The glass: the share of the light it lets through, and its eye's delay, s.
    light_share: float
    delay_s: float
    #: The two eyes' pictures, at most this far apart on the plane, m.
    shift_m: float
    #: The oval seen: how far behind the plane it reaches and how far in front,
    #: m, both positive, and its whole depth.
    farthest_m: float
    nearest_m: float
    depth_m: float
    #: Which way it runs, seen from above.
    sense: str


def figures(p: Pulfrich) -> PulfrichFigures:
    shift = largest_shift_m(p)
    farthest = p.distance_m * shift / (EYES_M - shift)
    nearest = p.distance_m * shift / (EYES_M + shift)
    return PulfrichFigures(
        period_s=period_s(p.length_m),
        speed_m_s=p.amplitude_m * omega_rad_s(p.length_m),
        light_share=light_share(p.density),
        delay_s=lag_s(p),
        shift_m=shift,
        farthest_m=farthest,
        nearest_m=nearest,
        depth_m=farthest + nearest,
        sense=sense(p),
    )
