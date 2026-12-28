"""Two equal figures in a drawn corridor (the page ``corridor``): the one that seems to stand farther back looks larger.

The visitor sets the far figure until both look equally tall, with the whole corridor behind them, with its edges
alone and with nothing. Beside it stands what the drawing says and how much of that the eye goes along with.

**What the drawing says** is central projection. A thing ``y`` tall at the distance ``d`` makes a picture that goes
with ``y/d``. Two pictures of one size, the first at ``a`` and the second at ``b``, are things whose heights stand as
``b/a``: with :data:`NEAR_M` and 9 m a figure of 0.9 m has a giant of 2.7 m behind it.

**What the eye makes of it** (:func:`figures`) is the power law with Thouless's index, as Battro and Reggini write it
(Perception 1978, abstract): the seen size ``p`` of a thing ``r`` tall is ``p = r·(t/d)^(1−i)``. For two pictures of one
size that leaves ``V = (b/a)^i``. At ``i = 0`` the picture alone counts, at ``i = 1`` the corridor is taken for real. If
seen size goes with seen distance, as the size-distance rule has it, the far figure is taken to stand at ``a·V``.

``i`` starts at 0.14, so that the page's corridor gives the 17 % Murray, Boyaci and Kersten measured in theirs (Nature
Neuroscience 2006). They do not say how deep theirs was; that one index does for every depth is this site's
assumption, and Battro and Reggini found it for open fields, not for pictures.

**Reading a setting** (:func:`reading`) turns the law round: ``i = −ln m / ln(b/a)`` for a far figure set to the share
``m`` of the near one. Mean and range of several settings come from ``size_illusions.summary``.

**What it leaves out**, and the page says: why the eye does it, on which there are two camps; that the near figure
looks a little smaller at the same time; the frame that converging lines make, which may act without any depth; the
cues one by one, of which the index is only the sum; and that people differ.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Where the near figure stands and how tall it is, metres.
NEAR_M = 3.0
FIGURE_M = 0.9
#: Where the far one stands in the visitor's own tries, metres.
RUN_FAR_M = 9.0
#: The tries' rounds, in the drawing's units: the near figure's height and the far one's at the start, too tall and too
#: small in turn, since a setting leans towards its start.
ROUNDS = (
    (66, 88),
    (72, 46),
    (62, 84),
    (75, 50),
    (69, 92),
    (64, 40),
    (74, 96),
    (60, 38),
    (70, 91),
    (65, 42),
)
#: The distances the page's chart runs over, metres.
FARS_M = tuple(3 + k / 2 for k in range(13))


def _far_ok(far_m: float) -> None:
    if not NEAR_M <= far_m <= 9:
        raise ValueError("the far figure stands 3 to 9 metres away")


@dataclass(frozen=True)
class Setup:
    #: b: how far away the drawing puts the far figure, metres.
    far_m: float = 9.0
    #: i: how much of the drawing's depth the eye goes along with, from 0 to 1.
    index: float = 0.14

    def __post_init__(self) -> None:
        _far_ok(self.far_m)
        if not 0 <= self.index <= 1:
            raise ValueError("the index runs from 0 to 1")


@dataclass(frozen=True)
class CorridorFigures:
    #: How tall the far figure would be if the corridor were real, metres.
    height_m: float
    #: V: how many times as tall as the near one it looks, and by how much taller, per cent.
    seen: float
    larger_pct: float
    #: At what distance the eye would then take it to stand, metres.
    believed_m: float
    #: How tall it has to be drawn to look equal, per cent of the near one.
    match_pct: float


def figures(s: Setup) -> CorridorFigures:
    deep = s.far_m / NEAR_M
    seen = deep**s.index
    return CorridorFigures(
        height_m=FIGURE_M * deep,
        seen=seen,
        larger_pct=100 * (seen - 1),
        believed_m=NEAR_M * seen,
        match_pct=100 / seen,
    )


@dataclass(frozen=True)
class Reading:
    #: By how much an equal far figure looked larger, per cent; below naught: smaller.
    larger_pct: float
    #: The index that makes this.
    index: float


def reading(far_m: float, share: float) -> Reading:
    """What a setting comes to: the far figure ``share`` times as tall as the near one when both looked equal."""
    _far_ok(far_m)
    if far_m == NEAR_M:
        raise ValueError("at one distance a setting tells nothing of the depth")
    if not (math.isfinite(share) and share > 0):
        raise ValueError("a share above naught")
    return Reading(larger_pct=100 * (1 / share - 1), index=-math.log(share) / math.log(far_m / NEAR_M))


def by_distance(index: float) -> list[tuple[float, float]]:
    """How many times as tall the far figure looks, over its distance in the drawing."""
    return [(far, figures(Setup(far_m=far, index=index)).seen) for far in FARS_M]
