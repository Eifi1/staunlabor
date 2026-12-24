"""The sewing machine's lockstitch (the page ``sewing``): a needle that goes in and
comes out on the same side, and two threads that hold each other all the same, because
the whole bobbin of the lower thread passes through the loop of the upper one.

**One stitch** (:func:`moment`), by the turn of the handwheel, the needle at its top at
naught. The hook turns twice for one turn of the wheel ("a rotation speed K twice as high
as a rotation speed of the spindle", US patent 5,784,989) and its point takes the needle's
thread when the wheel has turned "about 200°" (the same). It leads the loop once round the
bobbin; the take-up lever then pulls the stitch tight and the cloth moves on.

**The loop round the bobbin.** Seen along the hook's axis the bobbin's case is a disc of
radius 1 and the needle's hole a point :data:`HOLE` above its middle. The loop is two
straight strands from the hole to the hook's point, one before the disc, one behind it.
Their length over the start's gives how far the loop is drawn out (:func:`drawn_out`); the
part of the disc they have swept is the part of the bobbin that has gone through the loop
(:func:`gone_through`). After one turn of the hook that is all of it, and the lower thread,
which leads from the bobbin to the cloth, lies in the loop. A bobbin on a fixed axle
stops the strand before it (:data:`BLOCKED`) and no stitch comes about: "The bobbin case
has to be free-floating (not attached to an axle)" (Wikipedia, "Bobbin"). Derived.

**The thread in the seam** (:func:`figures`). Each thread lies straight along the cloth and
straight down to where the two cross, a rectangle's sides: a stitch of length ``s`` in
cloth of thickness ``h``, crossing at depth ``d``, takes ``s + 2d`` of the needle's thread
and ``s + 2(h − d)`` of the bobbin's, together ``2(s + h)`` wherever they cross. Derived;
the literature's better models round the corners.

**Where they cross** (:func:`crossing`): in the middle if both threads pull alike; harder
pulled, the needle's thread draws the crossing up. That it moves evenly and reaches the
surface at :data:`REACH` more or less pull than the bobbin's is assumed, not measured.

**To and fro.** For the loop the needle's eye lets :data:`DRAWN` of thread down, and all but
the stitch's own goes up again (US patent 2,394,511: "approximately 4½ inches"), so each
piece passes the eye that length over the thread of a stitch times, down and up.

The hook that leads the loop round a bobbin at rest is Allen B. Wilson's, US patent 9,041 of
1 June 1852; before it a shuttle carried the bobbin through the loop (Wikipedia, "Rotary hook").

What it leaves out: the threads' thickness and stretch, the cloth's being pressed together,
friction, the oscillating hook and the shuttle of other machines, the loop's slack. The
angles at which the stitch is tight and the cloth moves are chosen for the drawing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The hook's turns for one of the handwheel.
HOOK_TURNS = 2
#: Where the hook's point takes the thread, in turns of the wheel from the needle's top.
CATCH = 200 / 360
#: How long the stitch is pulled tight after the loop is off, then how long the cloth moves: chosen.
TIGHTEN = 35 / 360
FEED = 25 / 360
#: The needle's hole above the middle of the bobbin's case, in the case's radii: chosen.
HOLE = 1.7
#: The hook's turn at which the strand in front lies against a fixed axle.
BLOCKED = 0.47
#: The thread drawn down through the eye for one stitch, in mm: 4½ inches.
DRAWN = 114.3
#: How much more or less the needle's thread pulls when the crossing reaches a surface: assumed.
REACH = 0.5

#: The page's limits: stitch and cloth in mm, the pull against the bobbin's, stitches a
#: minute, the bobbin's thread in m.
STITCH = (1.0, 5.0)
CLOTH = (0.2, 6.0)
PULL = (0.25, 1.75)
RATE = (100.0, 6000.0)
BOBBIN = (10.0, 100.0)
#: The most turns of the wheel a moment is asked for.
MOST_TURNS = 100_000.0


@dataclass(frozen=True)
class Seam:
    #: The stitch's length and the cloth's thickness, mm.
    stitch: float = 2.5
    cloth: float = 1.0
    #: The needle's thread's pull, the bobbin's being 1.
    pull: float = 1.0
    #: Stitches a minute.
    rate: float = 1000.0
    #: Thread on the bobbin, m.
    bobbin: float = 50.0
    #: Whether the bobbin lies loose in the hook, or sits on a fixed axle.
    loose: bool = True

    def __post_init__(self) -> None:
        _within("the stitch", self.stitch, STITCH)
        _within("the cloth", self.cloth, CLOTH)
        _within("the pull", self.pull, PULL)
        _within("the stitches a minute", self.rate, RATE)
        _within("the bobbin's thread", self.bobbin, BOBBIN)


def _within(what: str, value: float, bounds: tuple[float, float]) -> None:
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError(f"{what} lies between {bounds[0]:g} and {bounds[1]:g}")


def crossing(pull: float) -> float:
    """How deep the threads cross, 0 at the cloth's top and 1 at its underside."""
    return min(1.0, max(0.0, 0.5 - (pull - 1) / (2 * REACH)))


def drawn_out(hook: float) -> float:
    """How far the loop is drawn out, 0 to 1, ``hook`` turns after the hook took it."""
    far = math.sqrt(1 + HOLE**2 - 2 * HOLE * math.cos(2 * math.pi * hook))
    return (far - (HOLE - 1)) / 2


def gone_through(hook: float) -> float:
    """The share of the bobbin's case that has gone through the loop, ``hook`` turns after the
    hook took it: the disc's segment on the far side of the line from hole to hook."""
    at = 2 * math.pi * hook
    touch = math.acos(1 / HOLE)
    if at <= touch:
        return 0.0
    if at >= 2 * math.pi - touch:
        return 1.0
    # The line's other end on the rim: tan(at/2)·tan(other/2) = (HOLE − 1)/(HOLE + 1).
    other = 2 * math.atan((HOLE - 1) / (HOLE + 1) / math.tan(at / 2))
    return (at - other - math.sin(at - other)) / (2 * math.pi)


@dataclass(frozen=True)
class Moment:
    #: The needle's height, 1 at its top.
    needle: float
    #: The hook's turn since it last stood at the needle, 0 to 1.
    hook: float
    #: Whether the hook holds a loop, how far it is drawn out, the bobbin's share gone through.
    holds: bool
    out: float
    through: float
    #: How far the last stitch is pulled tight, 0 to 1.
    tight: float
    #: How often the bobbin has gone through a loop, and the stitches the cloth has moved on.
    passed: int
    fed: float


def moment(turns: float, loose: bool) -> Moment:
    """The machine after ``turns`` of the handwheel from the needle's top. With the bobbin on an
    axle the wheel stands still once the strand lies against it."""
    if not 0 <= turns <= MOST_TURNS:
        raise ValueError("the handwheel's turns are naught or more")
    if not loose:
        turns = min(turns, CATCH + BLOCKED / HOOK_TURNS)
    needle = (1 + math.cos(2 * math.pi * turns)) / 2
    begun = math.floor(turns - CATCH)
    since = turns - CATCH - begun
    hook = (HOOK_TURNS * since) % 1
    if begun < 0:
        return Moment(needle, hook, False, 0.0, 0.0, 0.0, 0, 0.0)
    round_ = 1 / HOOK_TURNS
    if since < round_:
        return Moment(needle, hook, True, drawn_out(hook), gone_through(hook), 0.0, begun, float(begun))
    tight = min(1.0, (since - round_) / TIGHTEN)
    moved = min(1.0, max(0.0, (since - round_ - TIGHTEN) / FEED))
    return Moment(needle, hook, False, 0.0, 1.0, tight, begun + 1, begun + moved)


@dataclass(frozen=True)
class SeamFigures:
    #: Depth of the crossing under the cloth's top, mm.
    depth: float
    #: Needle's and bobbin's thread in one stitch, mm, and both to a length of seam.
    needle_thread: float
    bobbin_thread: float
    ratio: float
    #: How often a piece of the needle's thread goes down through the eye before it stays.
    passes: float
    #: How far the bobbin reaches, m of seam, and in how many stitches.
    seam: float
    stitches: float
    #: One turn of the hook, ms, and the thread's mean speed through the eye, m/s.
    hook_turn: float
    eye_speed: float


def figures(s: Seam) -> SeamFigures:
    """The page's numbers for ``s``."""
    depth = crossing(s.pull) * s.cloth
    upper = s.stitch + 2 * depth
    lower = s.stitch + 2 * (s.cloth - depth)
    stitches = 1000 * s.bobbin / lower
    return SeamFigures(
        depth=depth,
        needle_thread=upper,
        bobbin_thread=lower,
        ratio=(upper + lower) / s.stitch,
        passes=DRAWN / upper,
        seam=stitches * s.stitch / 1000,
        stitches=stitches,
        hook_turn=60_000 / (HOOK_TURNS * s.rate),
        eye_speed=2 * DRAWN / 1000 * s.rate / 60,
    )
