"""The wedge that splits (the page ``wedge``): a push down turned into two pushes sideways, and what friction leaves of them.

The exhibit is a log with a wedge in its end, seen from the side. The reader sets the wedge's angle, how rough steel and wood are on each
other, the push and how deep the wedge is; the blow over, the wedge stays in the wood or is squeezed out of it.

**The balance.** A symmetric wedge of the full angle ``α`` is pushed with ``P``. The wood presses on each face with ``N``, at right angles to it,
and rubs along it with ``T = μ·N`` (J. Kováč and others, *Drvna industrija* 65, 263, 2014, equation 1: ``T = f·F₁``). Down and up balance as
``P = 2·N·(sin(α/2) + μ·cos(α/2))``; sideways each half of the log gets ``Q = N·(cos(α/2) − μ·sin(α/2))``. With the friction angle ``tan φ = μ``
that is ``Q = P/(2·tan(α/2 + φ))``. Without friction ``N/P = 1/(2·sin(α/2))``, the slope's length over the wedge's width, as Wikipedia's "Wedge"
gives the mechanical advantage. However thin the wedge, ``Q`` stays under ``P/(2·μ)``.

**Whether it sticks.** The push gone, friction points the other way. The wedge stays while ``α < 2·φ`` (NPTEL, *Mechanics*, lesson 16: "2φ > α for
self-locking"), and pulling it out takes ``2·Q·tan(φ − α/2)`` if the wood presses back as hard as it was pushed apart: an assumption of ours, and
the page says so. Below naught that is the force with which the wood squeezes the wedge out. The lesson's own wedge has one slanting face; two of
them back to back are ours (derived). The same lesson goes on to ``α < arctan μ``, and Wikipedia's "Wedge" has a wedge bind below ``arctan μ``:
half of what the lesson's inequality gives, and not used.

**Opening and work.** ``z`` deep, the wedge holds the wood ``2·z·tan(α/2)`` apart. Of the work of the push the share
``tan(α/2)/tan(α/2 + φ)`` opens the crack, friction takes the rest.

**The numbers.** Smooth, dry wood on hard, smooth surfaces has a friction coefficient of 0.3 to 0.5, near fibre saturation of 0.7 to 0.9 (USDA,
*Wood Handbook*, FPL-GTR-190, 2010, chapter 4); splitting mauls have an included angle of 30 to 35° (A. R. Ennos and J. A. Ventura Oliveira, EXARC
Journal 2017/4). The slender wedge of 15° is one of the angles they tested, not a measured axe's.

**What it leaves out.** The wood itself: how it cracks, how much force that takes, that the crack runs ahead of the wedge, whereupon the wood lets go
of the faces. The blow's course in time (:mod:`hammer_nail` has a hammer's). Sticking and sliding friction are one number here. The wedge's weight,
curved cheeks, a blunt edge.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sliders' ends: the full angle, degrees; the friction coefficient; the push, N; the depth, mm.
ANGLE = (5.0, 60.0)
FRICTION = (0.0, 0.9)
PUSH = (500.0, 10_000.0)
DEPTH = (10.0, 80.0)

#: The page's two tools: a slender wedge and a splitting maul's head, the full angle in degrees.
THIN_DEG = 15.0
MAUL_DEG = 35.0


@dataclass(frozen=True)
class Setup:
    #: α: the full angle between the wedge's two faces.
    angle_deg: float = THIN_DEG
    #: μ: the friction coefficient between wedge and wood.
    friction: float = 0.4
    #: P: the push down.
    push_n: float = 4000.0
    #: z: how deep the wedge is in the wood.
    depth_mm: float = 40.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.angle_deg, ANGLE, "the wedge's angle is {:g} to {:g} degrees"),
            (self.friction, FRICTION, "the friction coefficient is {:g} to {:g}"),
            (self.push_n, PUSH, "the push is {:g} to {:g} N"),
            (self.depth_mm, DEPTH, "the wedge is {:g} to {:g} mm deep"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what.format(low, high))


def side_share(angle_deg: float, friction: float) -> float:
    """``Q/P = 1/(2·tan(α/2 + φ))``: the push on each half of the log over the push down."""
    return 1 / (2 * math.tan(math.radians(angle_deg) / 2 + math.atan(friction)))


@dataclass(frozen=True)
class WedgeFigures:
    #: N: how hard the wood presses on each face, at right angles to it.
    normal_n: float
    #: Q: the push sideways on each half, and what it would be without friction.
    side_n: float
    smooth_side_n: float
    #: 2φ: a wedge under this angle stays in the wood by itself, and whether this one does.
    stick_deg: float
    holds: bool
    #: What it takes to pull the wedge out; below naught the wood squeezes it out with so much.
    pull_n: float
    #: How far apart the wood is held at its top.
    opening_mm: float
    #: The share of the push's work that opens the crack.
    opens: float


def figures(s: Setup) -> WedgeFigures:
    """The page's numbers for ``s``."""
    half, phi = math.radians(s.angle_deg) / 2, math.atan(s.friction)
    side = s.push_n * side_share(s.angle_deg, s.friction)
    return WedgeFigures(
        normal_n=s.push_n / (2 * (math.sin(half) + s.friction * math.cos(half))),
        side_n=side,
        smooth_side_n=s.push_n * side_share(s.angle_deg, 0.0),
        stick_deg=2 * math.degrees(phi),
        holds=half < phi,
        pull_n=2 * side * math.tan(phi - half),
        opening_mm=2 * s.depth_mm * math.tan(half),
        opens=math.tan(half) / math.tan(half + phi),
    )
