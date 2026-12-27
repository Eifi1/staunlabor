"""The triangle nobody drew: three notched discs, and when the eye joins their edges.

Three black discs stand at the corners of an equal-sided triangle, a wedge cut out of each. Turned so that the wedges
face one another, most people see a white triangle lying on the discs, with edges across the paper between them where
nothing is drawn (G. Kanizsa, 1955). The page turns the discs, opens the wedges and changes the discs' size.

**What is modelled is geometry, not the eye**: whether two drawn edges can be joined, and how much of a side is drawn.

* **Relatable edges** (P. J. Kellman and T. F. Shipley, 1991, as Kellman, Garrigan and Shipley, *Psychol. Rev.* 112, 586
  (2005) give it): two edges are joined if and only if ``0 <= R cos(theta) <= r``, ``R`` and ``r`` the perpendiculars at
  their ends. Kellman, Guttman and Wickens (2001) unpack it: a smooth curve that bends one way only, by at most 90
  degrees. For the discs here that is worked out in closed form: with a wedge ``2b`` wider (or narrower) than 60 degrees,
  the discs' radius ``r`` and the side ``L``, all three may be turned the same way by ``b - asin(r sin(2b)/L)``.
* **The tolerance** (Shipley and Kellman, *J. Exp. Psychol. Hum. Percept. Perform.* 18, 106 (1992)): parallel edges
  out of line are still joined, but rapidly more weakly, up to about 15 minutes of arc. Its authors doubt that a fixed angle at
  the eye is the true measure; so does the page. For edges that are not parallel it is carried over here: the distance
  by which one edge's line misses the other's end.
* **The support ratio** (Shipley and Kellman, *Percept. Psychophys.* 52, 97 (1992), as the 2001 chapter and
  T. Takiura, *Tohoku Psychol. Folia* 72, 26 (2013) define it): the drawn length over the whole length of a side.
  How clear the edge looks grows with it. The curve between the drawn ends is a circular arc and a straight piece, the
  form Kellman and Shipley's geometry allows; what people see may differ.

Left out: how bright the triangle looks, how far in front it seems to lie, corners rounded off, how long one looks, where
one looks, and everything the brain does. No strength is computed: the sources give no law with numbers for this figure.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A wedge that fits the corner of an equal-sided triangle, degrees.
CORNER_DEG = 60.0
#: Beyond this much out of line two parallel edges are hardly joined any more, minutes of arc (Shipley and Kellman, 1992).
TOLERANCE_ARCMIN = 15.0
#: A joining curve bends by no more than this, degrees (Kellman and Shipley, 1991).
MOST_BEND_DEG = 90.0
#: The settings' bounds: the triangle's side, cm, the discs' diameter as a share of it, the wedge, how far each disc is
#: turned, degrees, and the eye's distance, cm.
SIDE_CM = (1.5, 20.0)
SHARE = (0.1, 0.95)
NOTCH_DEG = (10.0, 180.0)
TURN_DEG = (0.0, 180.0)
DISTANCE_CM = (20.0, 200.0)
#: Pieces the arc is drawn with.
ARC_PIECES = 24


@dataclass(frozen=True)
class Discs:
    """Three notched discs: the triangle's side from middle to middle and the discs' diameter as a share of it, the wedge
    cut out, how far every disc is turned (all the same way) and how far away the eye is."""

    side_cm: float = 8.0
    share: float = 0.6
    notch_deg: float = 60.0
    turn_deg: float = 0.0
    distance_cm: float = 60.0


@dataclass(frozen=True)
class DiscsFigures:
    """What the page reads off. ``state``: ``joins`` (relatable), ``close`` (out of line, within the tolerance),
    ``apart`` (further out), ``sharp`` (the curve would bend too far), ``away`` (the edges no longer lead to each other).
    ``free_deg`` is how far the discs may be turned with the edges still relatable, ``limit_deg`` with the tolerance (both
    none where the bend is too sharp); ``miss_arcmin`` how far they are out of line (none where that says nothing);
    ``gap_cm`` the invented piece of a side and ``support`` the drawn share, none if nothing is joined."""

    state: str
    bend_deg: float
    free_deg: float | None
    limit_deg: float | None
    miss_arcmin: float | None
    gap_cm: float | None
    support: float | None
    picture_deg: float


def _check(discs: Discs) -> None:
    bounds = (
        (discs.side_cm, SIDE_CM, "the side is 1.5 to 20 cm"),
        (discs.share, SHARE, "the discs are 0.1 to 0.95 of the side across"),
        (discs.notch_deg, NOTCH_DEG, "the wedge is 10 to 180 degrees"),
        (discs.turn_deg, TURN_DEG, "the discs are turned by 0 to 180 degrees"),
        (discs.distance_cm, DISTANCE_CM, "the eye is 20 to 200 cm away"),
    )
    for value, (low, high), what in bounds:
        if not (math.isfinite(value) and low <= value <= high):
            raise ValueError(what)


def _half(discs: Discs) -> float:
    """How far each drawn edge leans off the side, radians: outwards if the wedge is wider than the corner."""
    return math.radians(discs.notch_deg - CORNER_DEG) / 2


def _overlap(discs: Discs) -> float:
    """``r sin(2|b|)`` over the side: what the bend takes away from the turn."""
    return discs.share / 2 * math.sin(2 * abs(_half(discs)))


def _limits(discs: Discs) -> tuple[float, float]:
    """The turn, radians, up to which the edges are relatable, and up to which they are out of line by the tolerance."""
    half = abs(_half(discs))
    shift = discs.distance_cm * math.tan(math.radians(TOLERANCE_ARCMIN / 60)) / discs.side_cm
    free = half - math.asin(_overlap(discs))
    return free, min(half + math.asin(shift - _overlap(discs)), math.pi / 2 - half)


def _tangents(discs: Discs) -> tuple[float, float]:
    """From the first and the second edge's end to where their lines meet, cm; half the gap each if they are one line."""
    half = _half(discs)
    radius = discs.share * discs.side_cm / 2
    if half == 0:
        return discs.side_cm / 2 - radius, discs.side_cm / 2 - radius
    turn = math.radians(discs.turn_deg)
    whole = discs.side_cm / math.sin(2 * half)
    return whole * math.sin(half - turn) - radius, whole * math.sin(half + turn) - radius


def _state(discs: Discs) -> str:
    half = abs(_half(discs))
    turn = math.radians(discs.turn_deg)
    if abs(discs.notch_deg - CORNER_DEG) > MOST_BEND_DEG:
        return "sharp"
    free, limit = _limits(discs)
    if turn <= free:
        return "joins"
    if turn <= limit:
        return "close"
    return "apart" if half + turn < math.pi / 2 else "away"


def _gap_cm(discs: Discs, state: str) -> float | None:
    """The invented piece of a side: the arc and the straight rest, or the straight way between edges out of line."""
    half = _half(discs)
    if state == "joins":
        first, second = _tangents(discs)
        short = min(first, second)
        arc = 2 * short if half == 0 else short / math.tan(abs(half)) * 2 * abs(half)
        return arc + abs(first - second)
    if state == "close":
        turn = math.radians(discs.turn_deg)
        across = 1 - discs.share * math.cos(half) * math.cos(turn)
        return discs.side_cm * math.hypot(across, discs.share * math.cos(half) * math.sin(turn))
    return None


def figures(discs: Discs) -> DiscsFigures:
    """The state and the figures of one side; the other two are the same, turned by a third."""
    _check(discs)
    state = _state(discs)
    half = abs(_half(discs))
    turn = math.radians(discs.turn_deg)
    miss = None
    if state == "joins":
        miss = 0.0
    elif state in ("close", "apart"):
        off = discs.side_cm * (math.sin(turn - half) + _overlap(discs))
        miss = 60 * math.degrees(math.atan(off / discs.distance_cm))
    free, limit = (None, None) if state == "sharp" else map(math.degrees, _limits(discs))
    gap = _gap_cm(discs, state)
    drawn = discs.share * discs.side_cm
    return DiscsFigures(
        state=state,
        bend_deg=abs(discs.notch_deg - CORNER_DEG),
        free_deg=free,
        limit_deg=limit,
        miss_arcmin=miss,
        gap_cm=gap,
        support=None if gap is None else drawn / (drawn + gap),
        picture_deg=2 * math.degrees(math.atan(discs.side_cm / 2 / discs.distance_cm)),
    )


def bridge(discs: Discs) -> list[tuple[float, float]]:
    """The invented piece of one side, from the first disc's drawn edge to the second's, in sides: along the side from the
    first disc's middle, and outwards. Empty where the edges are not relatable."""
    _check(discs)
    if _state(discs) != "joins":
        return []
    half = _half(discs)
    heading = half + math.radians(discs.turn_deg)
    radius = discs.share / 2
    x, y = radius * math.cos(heading), radius * math.sin(heading)
    points = [(x, y)]
    if half != 0:
        first, second = (length / discs.side_cm for length in _tangents(discs))
        straight = max(0.0, first - second)
        x, y = x + straight * math.cos(heading), y + straight * math.sin(heading)
        bow = min(first, second) / math.tan(half)
        for k in range(ARC_PIECES + 1):
            on = heading - 2 * half * k / ARC_PIECES
            points.append((x + bow * (math.sin(heading) - math.sin(on)), y + bow * (math.cos(on) - math.cos(heading))))
    lean = half - math.radians(discs.turn_deg)
    points.append((1 - radius * math.cos(lean), radius * math.sin(lean)))
    return points
