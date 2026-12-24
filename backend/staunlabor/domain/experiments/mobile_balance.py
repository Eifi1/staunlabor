"""A mobile of four rods and five leaves (the page ``mobile``): which way every rod tilts, and
where its thread has to hold it so that it hangs level.

The mobile is a tree. The top rod carries a rod at either end; the left one (rod 2) carries the
leaves A and B, the right one (rod 3) the leaf C and one more rod (rod 4) with the leaves D and E.
Each rod hangs from a single thread, as Wikipedia's "Mobile (sculpture)" has it ("Each rod hangs
from only one string"), and its threads hang plumb.

**One rod** (:func:`_rod`). The loads ``l`` and ``r`` hang at its ends, its own weight ``m`` acts at
its middle. The thread holds it ``p`` from the left end, by a stiff bail that stands ``h`` above the
rod. All weights are then ``h`` below the thread's point, and their centre lies
``x = (r·(L − p) − l·p + m·(L/2 − p))/(l + r + m)`` beside it. A body that hangs freely comes to rest with
its centre straight below its support (Wikipedia, "Center of mass"): ``tan θ = x/h``, the right end down
for ``θ > 0``. It is level where ``x = 0``: with a rod that weighs nothing, that is the law of the lever,
``l·p = r·(L − p)`` (Wikipedia, "Lever"), or ``p = L·(r + m/2)/(l + r + m)``.

**The whole mobile** (:func:`figures`). A plumb thread hands on the weight below it and nothing else:
not how it is spread, nor how the rod below hangs. So the loads are added up from the leaves to the
ceiling, and every rod is then solved by itself. Written as an energy, the height of all the weights
is a sum with one angle in each term, ``−gΣ Mᵢ·(xᵢ·sin θᵢ + h·cos θᵢ)``, with its only minimum at the
tilts above.

**The puzzles** (:data:`PUZZLES`): places of the four threads for which, with rods that weigh nothing,
exactly one choice of whole grams from 1 to 9 makes all four rods level. They are the site's own.

**What it leaves out.** The swinging before it rests, the turning of the rods about their threads,
draughts, friction where a thread is tied, the threads' and bails' own weight, rods that bend. A
sculptor's bent rod takes the stiff bail's place: its ends hang lower than the thread's point. The rods
stay in one plane and may pass through each other; in a real mobile the parts must not touch. The
lengths of the rods, the weights and the bail are the site's own choice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The rods' lengths, from the top one: rod 1, rod 2 (left), rod 3 (right), rod 4 (under rod 3).
LENGTHS_CM = (40.0, 18.0, 24.0, 12.0)
#: The leaves' weights, how high the bail stands over the rod and what a centimetre of rod weighs.
LEAVES_G = (1.0, 9.0)
BAILS_CM = (2.0, 12.0)
RODS_G_PER_CM = (0.0, 0.2)
#: A rod tilted by no more than this counts as level, degrees: a choice, about what the eye lets pass.
LEVEL_DEG = 0.5
#: The puzzles: where the threads of rods 1 to 4 stay, from each rod's left end, cm.
PUZZLES = ((24.0, 6.0, 16.0, 2.0), (16.0, 14.0, 16.0, 9.0), (24.0, 4.5, 16.0, 7.5))


@dataclass(frozen=True)
class Mobile:
    #: The leaves A to E, grams.
    leaves_g: tuple[float, ...] = (2.0, 4.0, 2.0, 3.0, 1.0)
    #: Where the threads hold rods 1 to 4, from each rod's left end.
    threads_cm: tuple[float, ...] = (20.0, 12.0, 16.0, 3.0)
    #: h: how high the thread's point stands above the rod.
    bail_cm: float = 6.0
    #: What a centimetre of rod weighs.
    rod_g_per_cm: float = 0.0

    def __post_init__(self) -> None:
        if len(self.leaves_g) != 5 or not all(_within(m, LEAVES_G) for m in self.leaves_g):
            raise ValueError("the mobile has five leaves of 1 to 9 grams")
        if len(self.threads_cm) != len(LENGTHS_CM) or not all(
            _within(p, (0.0, length)) for p, length in zip(self.threads_cm, LENGTHS_CM, strict=True)
        ):
            raise ValueError("each of the four threads holds its rod between its ends")
        if not _within(self.bail_cm, BAILS_CM):
            raise ValueError("the bail stands 2 to 12 cm above the rod")
        if not _within(self.rod_g_per_cm, RODS_G_PER_CM):
            raise ValueError("a centimetre of rod weighs 0 to 0.2 grams")


@dataclass(frozen=True)
class RodFigures:
    #: l and r: what hangs at the left and the right end.
    left_g: float
    right_g: float
    #: What the rod's own thread carries, the rod included.
    carried_g: float
    #: x: how far the centre of mass lies to the right of the thread's point, along the rod.
    offset_cm: float
    #: θ: the tilt, the right end down where it is positive.
    tilt_deg: float
    #: Where the thread would have to hold the rod for it to hang level, from the left end.
    level_cm: float


@dataclass(frozen=True)
class MobileFigures:
    #: Rods 1 to 4.
    rods: tuple[RodFigures, ...]
    #: How many of them hang level, to LEVEL_DEG.
    level: int
    #: The rod that tilts most, 0 for rod 1; the first of them where several tilt alike.
    steepest: int


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(value) and bounds[0] <= value <= bounds[1]


def _rod(m: Mobile, k: int, left_g: float, right_g: float) -> RodFigures:
    """Rod ``k`` with ``left_g`` and ``right_g`` at its ends, at rest."""
    length, thread = LENGTHS_CM[k], m.threads_cm[k]
    own = m.rod_g_per_cm * length
    carried = left_g + right_g + own
    level = length * (right_g + own / 2) / carried
    offset = (right_g * (length - thread) - left_g * thread + own * (length / 2 - thread)) / carried
    return RodFigures(
        left_g=left_g,
        right_g=right_g,
        carried_g=carried,
        offset_cm=offset,
        tilt_deg=math.degrees(math.atan2(offset, m.bail_cm)),
        level_cm=level,
    )


def figures(m: Mobile) -> MobileFigures:
    """All four rods at rest, solved from the leaves up to the ceiling."""
    a, b, c, d, e = m.leaves_g
    fourth = _rod(m, 3, d, e)
    third = _rod(m, 2, c, fourth.carried_g)
    second = _rod(m, 1, a, b)
    first = _rod(m, 0, second.carried_g, third.carried_g)
    rods = (first, second, third, fourth)
    tilts = [abs(rod.tilt_deg) for rod in rods]
    return MobileFigures(
        rods=rods,
        level=sum(tilt <= LEVEL_DEG for tilt in tilts),
        steepest=tilts.index(max(tilts)),
    )
