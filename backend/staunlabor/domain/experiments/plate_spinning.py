"""A plate spinning on the point of a stick (the page ``spinningplate``): how many turns a second it needs, by how high its centre of
mass lies over the point; how it slows, begins to stagger and slides off; and the plate that hangs and needs no turning at all.

The exhibit is one plate of a juggler's row: "as the plate slows its spin, it will start to wobble, causing the performer to run to it and
add spin" (International Jugglers' Association, "The Art of Plate Spinning"). Here the stick stands still.

**The model.** A stiff body, round about its axis ``e``, turns about a fixed point, the stick's; its centre of mass lies ``h`` along the axis
from there, above (``h > 0``) or below (a deep hollow, ``h < 0``). Per kilogram, since the mass drops out:

    ė = L × e / A,   L̇ = g·h·(ẑ × e) − C·α·e,   ω = L·e / C,

with ``ẑ`` upwards, ``α`` what the rubbing takes from ``ω`` each second, ``C`` the moment of inertia about the axis, ``R²/2`` for an even disc and ``R²`` for a hoop, and ``A = C/2 + h²`` about a line across
it through the point (Wikipedia, "List of moments of inertia"; OpenStax, *University Physics 1*, 10.5, the parallel axes). No angle in it
fails upright. Stepped by Runge and Kutta, a millisecond at a time (:func:`advance`).

**The least turning** (:func:`figures`): upright is steady if ``(C·ω)² > 4·A·g·h`` (Fowler's notes after Landau); for a plate much wider
than ``h`` that is nearly ``ω > 2·√(g·h)/R``. A hanging plate needs none. **A round of the axis** is the slower root of
``A·Ω² − C·ω·Ω + g·h = 0``, for a small tilt. A plate just too slow that loses no turning does not fall but nods: as far as
``cos(θ/2) = ω/ω_least`` (Fowler's exercise), which the run finds by itself.

**What it loses.** The point is a small disc of radius ``a`` under even pressure, ``M = (2/3)·μ·m·g·a`` (Penn State's Mechanics Map), the
same at every speed, so the turning falls along a straight line; below 0.5 rad/s the rubbing fades in, or a still plate would tremble.
``μ`` = 0.3 is OpenStax's for wood on wood. The radius of the point is **ours**, and every time on the page hangs on it.

**The end** is **ours** too: the plate is off once it leans as far as a slope on which wood begins to slide on wood, ``tan θ = 0.5`` with
OpenStax's 0.5 for wood at rest on wood. A hollow under a real plate holds it longer; that the plate's middle is itself speeding up is not
counted.

**What it leaves out.** The hand: a juggler leads the stick round to keep the plate turning and moves it under the plate. The stick's
bending. The air. That rubbing also damps the staggering. A plate's real shape, between disc and hoop, with a foot and a hollow.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: How the mass lies: ``C/(m·R²)``, for an even disc and for all of it at the rim.
SHAPES: dict[str, float] = {"disc": 0.5, "hoop": 1.0}
#: Wood on wood, sliding and at rest (OpenStax, table 6.1).
SLIDING = 0.3
STICKING = 0.5
#: The step, and the turning, rad/s, below which the rubbing fades in.
STEP_S = 0.001
SOFT_RAD_S = 0.5
#: The bounds.
TURNS_S = (0.0, 30.0)
HEIGHT_M = (-0.1, 0.2)
RADIUS_M = (0.03, 0.5)
POINT_M = (0.0, 0.02)
LEAN_DEG = (0.01, 20.0)

Vector = tuple[float, float, float]


@dataclass(frozen=True)
class Plate:
    #: Turns a second as it is let go.
    turns_s: float = 3.0
    #: h: the centre of mass over the stick's point; under it if negative.
    height_m: float = 0.01
    radius_m: float = 0.12
    shape: str = "disc"
    #: a: the radius of the stick's point, on which the plate rubs; naught rubs not at all.
    point_m: float = 0.003
    #: How far the plate leans as it is let go.
    lean_deg: float = 2.0

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("turns_s", TURNS_S),
            ("height_m", HEIGHT_M),
            ("radius_m", RADIUS_M),
            ("point_m", POINT_M),
            ("lean_deg", LEAN_DEG),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.shape not in SHAPES:
            raise ValueError(f"the plate is one of: {', '.join(SHAPES)}")


@dataclass(frozen=True)
class Motion:
    #: e, the plate's axis, up through its middle; L, the angular momentum per kilogram about the stick's point, m²/s.
    axis: Vector
    momentum: Vector
    #: Whether it has slid off.
    off: bool = False


@dataclass(frozen=True)
class PlateFigures:
    #: The least turns a second at which a small tilt stays small; naught for a plate that hangs.
    needed_turns_s: float
    #: What the rubbing takes, turns a second in each second.
    loss_turns_s2: float
    #: Until the turning is down to the least one: naught below it, None if it never gets there.
    left_s: float | None
    #: How long the axis takes for one round of its small cone; None where it makes none.
    round_s: float | None


def _inertias(plate: Plate) -> tuple[float, float]:
    """C about the axis and A across it through the stick's point, per kilogram, m²."""
    along = SHAPES[plate.shape] * plate.radius_m**2
    return along, along / 2 + plate.height_m**2


def _loss_rad_s2(plate: Plate) -> float:
    return 2 / 3 * SLIDING * G * plate.point_m / _inertias(plate)[0]


def figures(plate: Plate, turns_s: float) -> PlateFigures:
    """The page's numbers for ``plate`` while it makes ``turns_s`` turns a second."""
    if not 0 <= turns_s <= TURNS_S[1]:
        raise ValueError(f"the plate makes 0 to {TURNS_S[1]:g} turns a second")
    along, across = _inertias(plate)
    pull = G * plate.height_m
    needed = math.sqrt(4 * across * max(0.0, pull)) / along / (2 * math.pi)
    loss = _loss_rad_s2(plate) / (2 * math.pi)
    enough = turns_s >= needed
    left = 0.0 if not enough else None if needed == 0 or loss == 0 else (turns_s - needed) / loss
    spin = along * 2 * math.pi * turns_s
    root = spin + math.sqrt(max(0.0, spin**2 - 4 * across * pull))
    return PlateFigures(
        needed_turns_s=needed,
        loss_turns_s2=loss,
        left_s=left,
        # The slower root of A·Ω² − C·ω·Ω + g·h = 0, written so that two near numbers are not subtracted.
        round_s=2 * math.pi * root / (2 * abs(pull)) if enough and pull != 0 else None,
    )


def _cross(a: Vector, b: Vector) -> Vector:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _dot(a: Vector, b: Vector) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _plus(a: Vector, b: Vector, k: float) -> Vector:
    return (a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2])


def spun(plate: Plate, motion: Motion) -> Motion:
    """The plate brought back to ``plate.turns_s`` about its own axis, its staggering as it was."""
    along = _inertias(plate)[0]
    missing = along * 2 * math.pi * plate.turns_s - _dot(motion.momentum, motion.axis)
    return Motion(motion.axis, _plus(motion.momentum, motion.axis, missing), motion.off)


def start(plate: Plate) -> Motion:
    """The plate as it is let go: leaning, turning about its own axis only."""
    lean = math.radians(plate.lean_deg)
    return spun(plate, Motion((math.sin(lean), 0.0, math.cos(lean)), (0.0, 0.0, 0.0)))


def turning(plate: Plate, motion: Motion) -> float:
    """Turns a second about the plate's own axis."""
    return max(0.0, _dot(motion.momentum, motion.axis) / _inertias(plate)[0] / (2 * math.pi))


def tilt_deg(motion: Motion) -> float:
    """The lean of the plate's axis from the upright."""
    x, y, z = motion.axis
    return math.degrees(math.atan2(math.sqrt(x * x + y * y), z))


def advance(plate: Plate, motion: Motion, steps: int) -> Motion:
    """``steps`` milliseconds on; a plate that slides off on the way stays as it was at that moment."""
    along, across = _inertias(plate)
    pull, loss = G * plate.height_m, _loss_rad_s2(plate) * along

    def rates(e: Vector, m: Vector) -> tuple[Vector, Vector]:
        spin = _dot(m, e) / along
        rub = -loss * max(-1.0, min(1.0, spin / SOFT_RAD_S))
        turn = _cross(m, e)
        # The weight's torque about the point: h·e × (−g·ẑ).
        return (
            (turn[0] / across, turn[1] / across, turn[2] / across),
            (-pull * e[1] + rub * e[0], pull * e[0] + rub * e[1], rub * e[2]),
        )

    e, m = motion.axis, motion.momentum
    h = STEP_S
    for _ in range(0 if motion.off else steps):
        a1, b1 = rates(e, m)
        a2, b2 = rates(_plus(e, a1, h / 2), _plus(m, b1, h / 2))
        a3, b3 = rates(_plus(e, a2, h / 2), _plus(m, b2, h / 2))
        a4, b4 = rates(_plus(e, a3, h), _plus(m, b3, h))
        e = _plus(_plus(_plus(_plus(e, a1, h / 6), a2, h / 3), a3, h / 3), a4, h / 6)
        m = _plus(_plus(_plus(_plus(m, b1, h / 6), b2, h / 3), b3, h / 3), b4, h / 6)
        if math.sqrt(e[0] * e[0] + e[1] * e[1]) >= STICKING * e[2]:
            return Motion(e, m, True)
    return Motion(e, m, motion.off)
