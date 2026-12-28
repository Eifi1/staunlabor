"""The carpet that gets faster and faster (the page ``carpet``): a rolled carpet, nudged, unrolls over a level floor, and the smaller
the roll, the faster it runs.

**The roll.** A carpet of length ``L`` and thickness ``d``, wound without a core and without gaps, is a cylinder whose cross-section is
the carpet's own seen from the side, ``π·R² = L·d`` (The Math Doctors, "Finding the Length of a Rolled-up Carpet"). With ``s = r/R`` the
radius' share of its first value, the share ``s²`` of the carpet is still in the roll and ``x = L·(1 − s²)`` lies on the floor.

**The energy.** The carpet does not slide, and what lies is at rest. The roll moves as a full cylinder rolling, ``¾·m·v²``, its centre
``r`` above the floor. Without losses the height it gives up becomes its motion: the well-known examination question (Physics Forums,
"How Does the Velocity of a Carpet's Axis Change as It Unrolls?") finds ``√(14gR/3)`` at half the radius after a negligible push. With
a nudge ``v₀`` and a resistance ``C`` times the roll's weight against the motion (Wikipedia, "Rolling resistance", ``F = C·N``)::

    ¾·s²·v² = ¾·v₀² + g·R·(1 − s³) − ½·C·g·L·(1 − s⁴)

per kilogram of the whole carpet. This general form is derived here. The mass and the width drop out.

**Whether it gets through** (:func:`least_nudge`). Height is given up as ``3R·s²``, the resistance takes ``2·C·L·s³``: a big roll may be
braked and a small one, below ``s = 3R/(2CL)``, always gains. So it either stops while the roll is big, or runs to the end.

**The time.** ``dx/dt = v`` is one integral over ``s``. Put as ``s = 1 − (1 − z)·(1 − cos θ)/2``, ``z`` the share where the motion ends, and
``θ = π·u²·(3 − 2u)``, it has no singular ends, neither at a start from rest nor at a stop, and the cells lie closest where the roll is
slow; Gauss's two points a cell are enough. Without resistance it is
``t = (L/(g·R))·(s·v − v₀)``, which the checks hold it to.

**Where it ends.** The formula's speed has no limit as the roll shrinks. The engine stops where the radius is the carpet's own
thickness: such a thing is no cylinder any more.

**What it leaves out.** The stiffness of the carpet and the curl it keeps, slipping, the air, a core or a hollow in the roll, the half
thickness by which the lying carpet lifts the roll, and that the centre of a spiral is not quite its middle. The resistance as one fixed
share of the weight is a rule for wheels, taken over; no measured value for a carpet was found, so its size is the visitor's to choose.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

G = 9.80665
#: The cells of the time's integral, and Gauss's two points in one, as shares of it.
CELLS = 240
GAUSS = (0.5 - math.sqrt(3) / 6, 0.5 + math.sqrt(3) / 6)
#: A roll that would stop before it has shrunk by this share has not started.
STARTED = 1e-6
#: A ``(s·v)²`` below this, m²/s², is a roll at rest: at a stop only the rounding is left of it.
REST = 1e-12
#: Halvings that find where it stops, or the share at a given time.
HALVINGS = 60


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: L and d: the carpet's length and thickness.
    length_m: float = 5.0
    thick_mm: float = 10.0
    #: v₀: how fast the nudge sets the roll going.
    nudge_m_s: float = 0.3
    #: C: the force against the motion, as a share of the roll's weight.
    resist: float = 0.0

    def __post_init__(self) -> None:
        _within("length_m", self.length_m, 2, 10)
        _within("thick_mm", self.thick_mm, 4, 20)
        _within("nudge_m_s", self.nudge_m_s, 0, 2.5)
        _within("resist", self.resist, 0, 0.1)


@dataclass(frozen=True)
class Moment:
    #: r/R, the roll's radius, the share of the carpet still in it, and what lies on the floor.
    share: float
    radius_m: float
    rolled: float
    laid_m: float
    #: The roll's speed over the floor, and how often it has turned.
    speed_m_s: float
    turns: float
    #: Where the energy of the start is: still height, motion, or lost to the resistance. The three add up to one.
    height: float
    motion: float
    lost: float


@dataclass(frozen=True)
class Figures:
    #: R, and how many layers lie between the middle and the rim.
    radius_m: float
    layers: float
    #: Whether the roll gets through to the end, how long it moves, and how it is when that is over.
    through: bool
    time_s: float
    last: Moment
    #: The speed at half the radius; None where it stops before.
    half_m_s: float | None
    #: The least nudge that gets it through.
    least_m_s: float


def radius_m(c: Setup) -> float:
    """``R = √(L·d/π)``."""
    return math.sqrt(c.length_m * c.thick_mm / 1000 / math.pi)


def _end(c: Setup) -> float:
    """The share at which the roll's radius is the carpet's thickness."""
    return c.thick_mm / 1000 / radius_m(c)


def _gain(c: Setup, share: float) -> float:
    """``(4g/3)·(R·(1 − s³) − ½·C·L·(1 − s⁴))``: what the way down to ``share`` adds to ``(s·v)²``."""
    down = radius_m(c) * (1 - share**3) - c.resist * c.length_m * (1 - share**4) / 2
    return 4 * G / 3 * down


def _slowest(c: Setup) -> float:
    """The share at which ``s·v`` is least: ``3R/(2CL)``, from the start to the end."""
    if c.resist == 0:
        return 1.0
    return min(1.0, max(_end(c), 3 * radius_m(c) / (2 * c.resist * c.length_m)))


def least_nudge(c: Setup) -> float:
    """The least nudge that gets the roll over its slowest point; naught where it starts by itself."""
    return math.sqrt(max(0.0, -_gain(c, _slowest(c))))


def _stop(c: Setup) -> float:
    """The share at which the motion is over: the end, or where the resistance has used up the nudge."""
    low, high = _slowest(c), 1.0
    if low == 1 or c.nudge_m_s**2 + _gain(c, low) > 0:
        return _end(c)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if c.nudge_m_s**2 + _gain(c, middle) > 0:
            high = middle
        else:
            low = middle
    return high


def at_share(c: Setup, share: float) -> Moment:
    """The carpet when the roll's radius is ``share`` of its first."""
    if not (math.isfinite(share) and _stop(c) <= share <= 1):
        raise ValueError("the roll does not come to this share of its radius")
    r = radius_m(c)
    square = c.nudge_m_s**2 + _gain(c, share)
    if square < REST:
        square = 0.0
    whole = G * r + 0.75 * c.nudge_m_s**2
    return Moment(
        share=share,
        radius_m=r * share,
        rolled=share**2,
        laid_m=c.length_m * (1 - share**2),
        speed_m_s=math.sqrt(square) / share,
        turns=c.length_m * (1 - share) / (math.pi * r),
        height=G * r * share**3 / whole,
        motion=0.75 * square / whole,
        lost=c.resist * G * c.length_m * (1 - share**4) / 2 / whole,
    )


def _angle(u: float) -> float:
    return math.pi * u * u * (3 - 2 * u)


def _share_at(stop: float, u: float) -> float:
    # The half angle's square: 1 − cos would lose the digits of a small angle.
    return 1 - (1 - stop) * math.sin(_angle(u) / 2) ** 2


def _piece(c: Setup, stop: float, start: float, width: float) -> float:
    """The time from ``u = start`` over ``width``, by Gauss's two points."""
    total = 0.0
    for at in GAUSS:
        u = start + at * width
        share = _share_at(stop, u)
        slope = (1 - stop) * math.sin(_angle(u)) / 2 * 6 * math.pi * u * (1 - u)
        square = c.nudge_m_s**2 + _gain(c, share)
        # So near to a rest that the digits are gone, the way there is naught as well.
        if square > 0:
            total += 2 * c.length_m * share**2 * slope / math.sqrt(square)
    return total * width / 2


def _times(c: Setup, stop: float) -> list[float]:
    """The time at every cell's edge, from the nudge to the end of the motion."""
    times = [0.0]
    if 1 - stop < STARTED:
        return times
    for i in range(CELLS):
        times.append(times[-1] + _piece(c, stop, i / CELLS, 1 / CELLS))
    return times


def time_at(c: Setup, share: float) -> float:
    """How long after the nudge the radius is ``share`` of its first."""
    stop = _stop(c)
    if not (math.isfinite(share) and stop <= share <= 1):
        raise ValueError("the roll does not come to this share of its radius")
    times = _times(c, stop)
    if len(times) == 1:
        return 0.0
    turned = 2 * math.asin(math.sqrt(min(1.0, (1 - share) / (1 - stop)))) / math.pi
    # θ/π = u²·(3 − 2u), turned round.
    u = 0.5 - math.sin(math.asin(1 - 2 * turned) / 3)
    cell = min(CELLS - 1, int(u * CELLS))
    return times[cell] + _piece(c, stop, cell / CELLS, u - cell / CELLS)


def moment(c: Setup, t_s: float) -> Moment:
    """The carpet ``t_s`` seconds after the nudge; once the motion is over, as it was then."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("t_s must be naught or more")
    stop = _stop(c)
    times = _times(c, stop)
    if t_s >= times[-1]:
        return at_share(c, stop if len(times) > 1 else 1.0)
    cell = bisect_right(times, t_s) - 1
    start = cell / CELLS
    low, high = 0.0, 1 / CELLS
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if times[cell] + _piece(c, stop, start, middle) < t_s:
            low = middle
        else:
            high = middle
    return at_share(c, max(stop, _share_at(stop, start + high)))


def figures(c: Setup) -> Figures:
    """The page's numbers for the carpet ``c``."""
    stop, r = _stop(c), radius_m(c)
    time = _times(c, stop)[-1]
    return Figures(
        radius_m=r,
        layers=r / (c.thick_mm / 1000),
        through=stop == _end(c),
        time_s=time,
        last=at_share(c, stop if time > 0 else 1.0),
        half_m_s=at_share(c, 0.5).speed_m_s if stop <= 0.5 else None,
        least_m_s=least_nudge(c),
    )
