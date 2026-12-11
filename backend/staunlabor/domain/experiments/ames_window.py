"""The trapezoid window (the page ``trapezoid``): a flat window, cut and
painted as a rectangle seen at a slant, turns round and round on a thread;
seen with one eye it does not turn, it swings to and fro.

The exhibit is a flat window, one end taller than the other, with its panes
painted in the perspective of a rectangle seen at a slant. It hangs on a
thread and turns steadily, always the same way. Seen with one eye from a few
steps away, it seems to swing back and forth instead, its tall end always in
front (Ames 1951).

**Why.** An eye gets a picture, not the distances. Each end of the window
appears in it the smaller the farther it is (central projection,
``y = f·Y/z``). The eye takes every window for a rectangle, and in the picture
of a rectangle the taller end is the nearer one; so it slides each end along
its line of sight until both are equally tall: the short end farther, the tall
end nearer. The rectangle it gets is the only one with the same picture, up to
its size; its direction is the window the eye believes. Painted so strongly
that even turned straight away the tall end still looks taller than the short
one, the window can never show the eye its tall end at the back: the believed
window has to turn back before it gets there.

**The model.** A flat window ``w`` wide, its ends ``h₁`` (the tall) and
``h₂ = k·h₁`` high, turning about a vertical axis through its middle ``D``
from the eye, the eye level with the window's middle. Its turn ``α`` is
measured from the tall end pointing at the eye. The picture is the central
projection onto a pane ``f`` = 1 m before the eye; the rectangle with the same
picture gives the believed turn ``β`` (:func:`believed_rad`, from the picture
alone). Worked out, ``tan β = sin α/(cos α + D/D₀)`` with
``D₀ = (w/2)·(h₁ + h₂)/(h₁ − h₂)``: beyond ``D₀`` the believed window swings
through ``2·arcsin(D₀/D)`` and turns back where ``cos α = −D₀/D``; nearer, it
turns all the way round, unevenly. The panes painted on it in the perspective
of a rectangle (:func:`mullions`) stay, in every picture, the equal panes of
that believed rectangle. Closed forms throughout, no time loop.

**What it leaves out.** The second eye, which sees the two ends at their true
distances, and the eye's focusing up close: both weaken the illusion, and the
model knows one picture only. The eye's guess of the window's size and place,
which change as it seems to swing; the model asks only which way the
rectangle faces. The painted shadows and the thread; the eye looking straight
at the axis, level with the window's middle.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The pane the picture is drawn on, m before the eye: picture sizes scale with
#: it, ratios and directions do not.
PANE_M = 1.0
#: The panes painted across the window: three bars between them.
PANES = 4
#: Points of one turn in the believed path, both ends included.
PATH_POINTS = 360


@dataclass(frozen=True)
class Trapezoid:
    #: The window's width, end to end, m.
    width_m: float = 0.6
    #: Its tall end's height, m.
    tall_m: float = 0.4
    #: The short end's height as a share of the tall end's: 1 is a rectangle.
    taper: float = 0.5
    #: From the eye to the thread the window turns on, m.
    distance_m: float = 1.2
    #: How fast it turns, turns a minute.
    rpm: float = 5.0

    def __post_init__(self) -> None:
        if not 0.1 <= self.width_m <= 3:
            raise ValueError("the window is 0.1 to 3 m wide")
        if not 0.05 <= self.tall_m <= 3:
            raise ValueError("the window's tall end is 0.05 to 3 m high")
        if not 0.1 <= self.taper <= 1:
            raise ValueError("the short end is a tenth of the tall end's height to as high")
        if not self.width_m / 2 < self.distance_m <= 50:
            raise ValueError("the eye is outside the circle the window's ends turn on, at most 50 m away")
        if not 0 < self.rpm <= 60:
            raise ValueError("the window turns more than not at all and at most once a second")


def short_m(w: Trapezoid) -> float:
    """The short end's height, ``h₂ = k·h₁``."""
    return w.taper * w.tall_m


def ends_m(w: Trapezoid, turn_rad: float) -> tuple[tuple[float, float], tuple[float, float]]:
    """Where the tall end and the short end are, seen from above: ``(x, z)``,
    sideways (right positive) and away from the eye, m. At ``turn_rad`` = 0 the
    tall end points at the eye; turning on, it goes right, back and left."""
    half = w.width_m / 2
    across, along = half * math.sin(turn_rad), half * math.cos(turn_rad)
    return (across, w.distance_m - along), (-across, w.distance_m + along)


def picture_at(w: Trapezoid, turn_rad: float, share: float) -> tuple[float, float]:
    """Where a point of the window's middle line appears on the pane, ``f·x/z``,
    and how tall the window is there in the picture, ``f·h/z`` (central
    projection, the eye level with the middle): ``share`` 0 is the short end,
    1 the tall end, the height between them straight, as the window is cut."""
    tall, short = ends_m(w, turn_rad)
    x = short[0] + share * (tall[0] - short[0])
    z = short[1] + share * (tall[1] - short[1])
    height = short_m(w) + share * (w.tall_m - short_m(w))
    return PANE_M * x / z, PANE_M * height / z


@dataclass(frozen=True)
class Picture:
    """The window as one eye sees it: where each end appears on the pane, m,
    and how tall, m."""

    tall_x: float
    tall_h: float
    short_x: float
    short_h: float


def picture(w: Trapezoid, turn_rad: float) -> Picture:
    """The picture's two ends at ``turn_rad``."""
    tall_x, tall_h = picture_at(w, turn_rad, 1.0)
    short_x, short_h = picture_at(w, turn_rad, 0.0)
    return Picture(tall_x=tall_x, tall_h=tall_h, short_x=short_x, short_h=short_h)


def believed_rad(p: Picture) -> float:
    """Which way the rectangle with this picture faces: the turn of its first
    end (the picture's ``tall`` one) from pointing at the eye, in ``(−π, π]``.

    A rectangle's ends are equally tall, ``H``; one that appears ``y`` tall on
    the pane is ``z = f·H/y`` away, and sideways ``x·z/f``. So each end slides
    along its line of sight to ``(x/y, f/y)·H``, and the direction from the
    second end to the first is the rectangle's, whatever ``H``: the picture
    alone decides it."""
    across = p.tall_x / p.tall_h - p.short_x / p.short_h
    away = PANE_M * (1 / p.tall_h - 1 / p.short_h)
    return math.atan2(across, -away)


def believed_at_rad(w: Trapezoid, turn_rad: float) -> float:
    """The believed turn while the window is truly at ``turn_rad``."""
    return believed_rad(picture(w, turn_rad))


def turning_distance_m(w: Trapezoid) -> float | None:
    """``D₀ = (w/2)·(h₁ + h₂)/(h₁ − h₂)``: from here the tall end, turned straight
    away, looks as tall as the short end turned straight at the eye. Nearer, the
    picture's ends change places twice a turn; farther, never. None for a
    rectangle, whose ends change places from any distance."""
    if w.taper == 1:
        return None
    return w.width_m / 2 * (1 + w.taper) / (1 - w.taper)


def distance_ratio(w: Trapezoid) -> float:
    """``D/D₀``: above 1 the window seems to swing; 0 for a rectangle."""
    turning = turning_distance_m(w)
    return 0.0 if turning is None else w.distance_m / turning


def mullions(w: Trapezoid) -> tuple[float, ...]:
    """Where the bars between the painted panes stand, as shares of the width
    from the short end. Equal panes of a rectangle seen at a slant: their
    heights in its picture ``1/y`` straight in the pane's count ``t``, so on
    the window, whose height is straight in the share, ``k·t/(1 − (1 − k)·t)``."""
    k = w.taper
    return tuple(k * t / (1 - (1 - k) * t) for t in (j / PANES for j in range(1, PANES)))


def believed_path_deg(w: Trapezoid, points: int = PATH_POINTS) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The believed turn over one true turn, from the tall end pointing at the
    eye round to it again: ``points + 1`` true turns, degrees, and the believed
    ones, carried on past ±180° so the line does not jump where it goes round."""
    turns = tuple(360 * j / points for j in range(points + 1))
    believed: list[float] = []
    for turn in turns:
        b = math.degrees(believed_at_rad(w, math.radians(turn)))
        if believed:
            b += 360 * round((believed[-1] - b) / 360)
        believed.append(b)
    return turns, tuple(believed)


@dataclass(frozen=True)
class TrapezoidFigures:
    #: The short end's height, m.
    short_m: float
    #: ``D₀``, m, and ``D/D₀``; None and 0 for a rectangle.
    turning_distance_m: float | None
    distance_ratio: float
    #: Whether the believed window swings (``D > D₀``) rather than turns.
    swings: bool
    #: How far it swings, end to end, degrees; and the true turn at which it
    #: turns back, past the side, degrees (again at 360° less it). None if it turns.
    swing_deg: float | None
    reversal_deg: float | None
    #: Seen square-on, the window is taken for a rectangle turned this far, degrees.
    square_on_deg: float
    #: How much taller than the short end the tall end appears, turned straight
    #: away and straight at the eye.
    far_ratio: float
    near_ratio: float
    #: One turn, s.
    period_s: float


def figures(w: Trapezoid) -> TrapezoidFigures:
    half = w.width_m / 2
    ratio = distance_ratio(w)
    swings = ratio > 1
    return TrapezoidFigures(
        short_m=short_m(w),
        turning_distance_m=turning_distance_m(w),
        distance_ratio=ratio,
        swings=swings,
        swing_deg=2 * math.degrees(math.asin(1 / ratio)) if swings else None,
        reversal_deg=math.degrees(math.acos(-1 / ratio)) if swings else None,
        square_on_deg=math.degrees(math.atan(ratio)),
        far_ratio=(w.distance_m - half) / (w.taper * (w.distance_m + half)),
        near_ratio=(w.distance_m + half) / (w.taper * (w.distance_m - half)),
        period_s=60 / w.rpm,
    )
