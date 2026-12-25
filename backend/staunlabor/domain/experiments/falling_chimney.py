"""The falling chimney (the page ``chimneyfall``): a tall column tips over about its foot, turns as one stiff
piece, and breaks on the way down where the bending pulls its front side apart.

**Sources.** G. Varieschi and K. Kamiya, "Toy models for the falling chimney", American Journal of Physics 71
(2003), read as arXiv:physics/0210033; the lecture demonstration "Hinged stick and falling ball" of the University
of California, Santa Barbara (28.37).

**Falling** (:func:`demand`, :func:`fall`). A uniform rod of height ``H`` on a hinge, ``θ`` from the
upright: ``θ'' = 3g/(2H)·sin θ`` (their eq. 3), stepped by fourth-order Runge–Kutta from rest at ``θ₀``; the speed
it has at ``θ`` is ``θ'² = 3g/H·(cos θ₀ − cos θ)``, their eq. (4) with a start that already leans.

**The forces inside.** At the share ``x`` of the height the part below hands the part above the bending moment
``m·g·H·¼·sin θ·x·(1 − x)²`` (their eq. 14; it opens the front side) and the push or pull along the axis
``m·g·(1 − x)·(1.5·(1 + x)·(cos θ₀ − cos θ) − cos θ)`` (their eq. 12a, again for a start that leans). In a solid
square column as wide as ``H/n`` the two add up at the front edge to (their eq. 16)
``σ = ρ·g·H·(1 − x)·(1.5·(1 + x)·(cos θ₀ − cos θ) − cos θ + 1.5·n·sin θ·x·(1 − x))``.
Along the height that is a cubic, so its highest point is a root of a quadratic (:func:`weakest`).

**Breaking.** The column breaks where and when that pull first reaches the strength it is given. After it the two
pieces turn on as two rods joined by a free hinge (Lagrange's equations, derived here), until one touches the ground.

**Assumed**: 2000 kg/m³, a round value for brickwork; the strength is the visitor's slider. **Left out**: the shear
force, which can break a chimney near its foot first; crushing at the back; a hollow or tapering shaft; a foot that
slides, lifts or is cut away; bending before the break and the time a crack takes; a second break; the air.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: Standard gravity, m/s².
G0 = 9.80665
#: The column's density, kg/m³: assumed.
DENSITY = 2000.0
#: The time loop's steps in one √(H/g).
STEPS = 200
#: The bounds: the height in m, the height over the width, the strength in kPa, the lean at the start in degrees.
HEIGHT_M = (0.5, 200.0)
SLENDER = (4.0, 60.0)
STRENGTH_KPA = (0.0, 5000.0)
TILT_DEG = (0.5, 85.0)


@dataclass(frozen=True)
class Chimney:
    height_m: float = 50.0
    #: The height over the width.
    slender: float = 10.0
    #: The pull at which the column breaks.
    strength_kpa: float = 200.0
    #: The lean from the upright at which it is let go, at rest.
    tilt_deg: float = 5.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.height_m, HEIGHT_M, "the height is 0.5 to 200 m"),
            (self.slender, SLENDER, "the height is 4 to 60 widths"),
            (self.strength_kpa, STRENGTH_KPA, "the strength is 0 to 5000 kPa"),
            (self.tilt_deg, TILT_DEG, "the lean at the start is 0.5 to 85 degrees"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Weakest:
    """Where the front side is pulled hardest: the share of the height, and the pull there in Pa (a push if negative)."""

    share: float
    pull_pa: float


@dataclass(frozen=True)
class Moment:
    """One step of the fall: the time, the lean of the lower and the upper piece (the same until it breaks), and
    how far a stone has dropped that was let go beside the top."""

    t: float
    lower: float
    upper: float
    stone_m: float


@dataclass(frozen=True)
class Fall:
    moments: tuple[Moment, ...]
    #: The break: its time, the lean and the share of the height; None if the column comes down whole.
    break_s: float | None
    break_rad: float | None
    break_share: float | None
    #: When a piece touches the ground, and when the stone does.
    ground_s: float
    stone_s: float
    #: How fast the top moves at that end.
    top_m_s: float


def lean(c: Chimney) -> float:
    """``θ₀``, in radians."""
    return math.radians(c.tilt_deg)


def demand(share: float) -> float:
    """``1.5·x``: what the stiff turn asks of the piece at the share ``x`` of the height, crosswise, in units of the
    ``g·sin θ`` gravity alone would give it: too much beyond two thirds, too little below."""
    return 1.5 * share


def bending(share: float, theta: float) -> float:
    """``¼·sin θ·x·(1 − x)²``: the bending moment at the share ``x`` of the height, in units of ``m·g·H``."""
    return math.sin(theta) * share * (1 - share) ** 2 / 4


def pull_pa(c: Chimney, theta: float, share: float) -> float:
    """``σ``: the pull along the front edge at the share ``x`` of the height; negative where it is pressed."""
    gone = math.cos(lean(c)) - math.cos(theta)
    along = (1 - share) * (1.5 * (1 + share) * gone - math.cos(theta))
    return DENSITY * G0 * c.height_m * (along + 6 * c.slender * bending(share, theta))


def weakest(c: Chimney, theta: float) -> Weakest | None:
    """The highest point of ``σ`` along the height, from ``dσ/dx = 0``: ``3B·x² − (4B + 2A)·x + B + cos θ = 0`` with
    ``A = 1.5·(cos θ₀ − cos θ)`` and ``B = 1.5·n·sin θ``; None while the pull only grows towards the top, where it is
    naught: then all of the front side is pressed."""
    a = 1.5 * (math.cos(lean(c)) - math.cos(theta))
    b = 1.5 * c.slender * math.sin(theta)
    half = 2 * b + a
    root = half * half - 3 * b * (b + math.cos(theta))
    if root < 0:
        return None
    share = (half - math.sqrt(root)) / (3 * b)
    return Weakest(share, pull_pa(c, theta, share)) if share < 1 else None


def breaks(c: Chimney, theta: float) -> bool:
    worst = weakest(c, theta)
    return worst is not None and worst.pull_pa >= c.strength_kpa * 1000


def top_drop(c: Chimney, theta: float) -> float:
    """How fast the unbroken column's top gains speed downwards, in units of ``g``: the turn's own
    ``1.5·sin²θ`` and the circle's ``3·cos θ·(cos θ₀ − cos θ)``."""
    return demand(1) * math.sin(theta) ** 2 + 3 * math.cos(theta) * (math.cos(lean(c)) - math.cos(theta))


def _rates(c: Chimney, share: float | None, y: tuple[float, ...]) -> tuple[float, ...]:
    """The leans' and the turning rates' rates of change. Whole, one rod; broken at ``share``, two: the lower on the
    ground's hinge, the upper on the lower's end, their masses as their lengths ``a`` and ``b``."""
    lower, spin, upper, turn = y
    if share is None:
        speeding = 1.5 * G0 / c.height_m * math.sin(lower)
        return spin, speeding, turn, speeding
    a, b = share * c.height_m, (1 - share) * c.height_m
    m11 = a * a * (a / 3 + b)
    m12 = a * b * b / 2 * math.cos(lower - upper)
    m22 = b**3 / 3
    swing = a * b * b / 2 * math.sin(lower - upper)
    f1 = (a / 2 + b) * a * G0 * math.sin(lower) - swing * turn * turn
    f2 = b * b / 2 * G0 * math.sin(upper) + swing * spin * spin
    det = m11 * m22 - m12 * m12
    return spin, (m22 * f1 - m12 * f2) / det, turn, (m11 * f2 - m12 * f1) / det


def _down(share: float | None, y: tuple[float, ...]) -> bool:
    """Whether a piece touches the ground: the joint, or the top."""
    x = 1.0 if share is None else share
    return y[0] >= math.pi / 2 or x * math.cos(y[0]) + (1 - x) * math.cos(y[2]) <= 0


def _first(step: Callable[[float], tuple[float, ...]], over: Callable[[tuple[float, ...]], bool], h: float) -> float:
    """The part of the step ``h`` after which ``over`` first holds, by bisection: it holds after all of ``h``."""
    low, high = 0.0, h
    for _ in range(50):
        middle = (low + high) / 2
        if over(step(middle)):
            high = middle
        else:
            low = middle
    return high


def fall(c: Chimney) -> Fall:
    """The column let go at rest at ``θ₀`` until it, or one of its pieces, touches the ground."""
    start = lean(c)
    drop = c.height_m * math.cos(start)
    h = math.sqrt(c.height_m / G0) / STEPS
    t, y = 0.0, (start, 0.0, start, 0.0)
    broken: tuple[float, float, float] | None = None
    moments: list[Moment] = []

    def split(state: tuple[float, ...]) -> bool:
        return breaks(c, min(state[0], math.pi / 2))

    while True:
        if broken is None and split(y):
            worst = weakest(c, y[0])
            broken = (t, y[0], worst.share if worst else 0.0)
        share = broken[2] if broken else None
        moments.append(Moment(t, y[0], y[2], min(drop, G0 * t * t / 2)))
        if _down(share, y):
            break

        def step(part: float, state: tuple[float, ...] = y, at: float | None = share) -> tuple[float, ...]:
            return rk4(lambda _t, now: _rates(c, at, now), 0.0, state, part)

        def ended(state: tuple[float, ...], at: float | None = share) -> bool:
            return _down(at, state) or (at is None and split(state))

        ahead = step(h)
        part = _first(step, ended, h) if ended(ahead) else h
        t, y = t + part, step(part)
    low, high = (share or 0.0) * c.height_m, (1 - (share or 0.0)) * c.height_m
    across = low * math.cos(y[0]) * y[1] + high * math.cos(y[2]) * y[3]
    down = low * math.sin(y[0]) * y[1] + high * math.sin(y[2]) * y[3]
    return Fall(
        moments=tuple(moments),
        break_s=broken[0] if broken else None,
        break_rad=broken[1] if broken else None,
        break_share=broken[2] if broken else None,
        ground_s=t,
        top_m_s=math.hypot(across, down),
        stone_s=math.sqrt(2 * drop / G0),
    )
