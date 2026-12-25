"""The picture in the pattern: a single flat page of coloured dots in which a figure stands out in depth, once
the two eyes look at a point behind the page.

**The depth** (:func:`depth_mm`). Where a pattern repeats every ``s`` along a row, the two eyes, ``e`` apart and
``D`` before the page, can each take the neighbouring copy for the same thing. Their lines of sight then meet
behind the page; by similar triangles ``s/e = d/(D + d)``, so ``d = D·s/(e − s)``. It is the relation Thimbleby,
Inglis and Witten build their algorithm on ("Displaying 3D Images", *Computer* 27(10), 1994), who write it for a
point ``μzD`` before a far plane as far behind the page as the eyes are in front: ``s = (1 − μz)·E/(2 − μz)``.
At ``s = e`` the lines are parallel, beyond it the eyes would have to turn outwards: no depth. With crossed eyes
the lines meet before the page, ``s/e = q/(D − q)``, ``q = D·s/(e + s)`` (derived the same way): a narrower
repeat lies nearer the page there, so what stood out sinks in.

**The pattern** (:func:`repeats`, :func:`picture`). Wikipedia's rule ("Autostereogram"): a dot takes the colour of
the dot one repeat to its left, and the repeat is the strip's width less the height wanted there.
``c(x) = c(x − s(x))``, ``s(x) = 80 − n``, the first 80 dots of a row drawn at random from four colours. The
height ``n`` is read at the middle of the pair, half a strip to the left of ``x``, where the visitor sees it.
Heights are whole dots, so the depths come in planes: from 80 to 64 dots there are 17 of them. Right of
an edge lie dots of the background that only the right eye sees past the figure: they have no counterpart and are
drawn afresh. That stands for the paper's hidden-surface removal, which it needs for the same reason: without
it the pairs link on, dot by dot, to false figures ("echoes") in the figure's own plane.

**The slid copy** (:func:`comparison`). Laid over itself and slid by ``k`` dots, the pattern agrees with itself
in every dot whose repeat is ``k``, and elsewhere only by chance, one dot in four or so. It shows the figure to an
eye without stereo vision too: the authors' own advice for a reader who sees nothing is to slide two
transparencies over each other.

**The page's start** (:class:`Setup`). Eyes 65 mm apart (Wikipedia's "approximately 6.5 cm"), the page 50 cm away,
the background repeated every 32.5 mm, half the eyes' distance, as the paper has it. The figure is 16 of 80 dots
narrower, 26 mm, which is the paper's near plane with ``μ = 1/3``.

**What it leaves out.** The slant of the lines of sight away from the middle of the page. How deep a person sees
it: the model says where the lines of sight meet, the rest is the brain's. That the eyes must focus on the page while they point behind it, which is what makes it hard. The size of
the visitor's screen, which no page can know: the distance of the two marks is measured and set by hand.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The picture in dots, and the strip that is repeated.
WIDTH = 480
HEIGHT = 240
STRIP = 80
#: The heights cover the page but for half a strip on either side: this many dots, drawn by hand in cells of 20.
MAP_WIDTH = WIDTH - STRIP
CELL = 20
COLUMNS = MAP_WIDTH // CELL
ROWS = HEIGHT // CELL
COLOURS = 4

#: The hidden figures: a flat ring, four steps, half a ball, the visitor's own.
SHAPES = ("ring", "steps", "dome", "own")
GAZES = ("behind", "crossed")

#: The figures' measures in dots: the ring's radii, the ball's, the steps' margin and width.
RING = (50, 95)
DOME = 100
STEPS = (40, 80)

#: What the page may be set to.
RAISES = (1, 20)
REPEATS_MM = (8.0, 60.0)
DISTANCES_MM = (250.0, 1000.0)
EYES_MM = (50.0, 75.0)

#: The drawing the page starts with, a face: two eyes as high as the figure goes, a mouth half as high.
FACE = "0" * 60 + "00000022000022000000" * 2 + "0" * 40 + "00000110000001100000" + "00000011111111000000" + "0" * 60

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    shape: str = "ring"
    #: How many dots narrower the repeat is where the figure is highest.
    raise_dots: int = 16
    #: The background's repeat on the paper or the screen, the distance of the two marks.
    repeat_mm: float = 32.5
    distance_mm: float = 500.0
    eye_mm: float = 65.0
    #: Whether the lines of sight meet behind the page or, crossed, before it.
    gaze: str = "behind"
    #: The visitor's own figure, row by row: 0 flat, 1 half as high, 2 as high as it goes.
    cells: str = FACE
    seed: int = 1

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError("the figure is one of " + ", ".join(SHAPES))
        if self.gaze not in GAZES:
            raise ValueError("the eyes look behind the page or are crossed")
        if isinstance(self.raise_dots, bool) or not isinstance(self.raise_dots, int):
            raise ValueError("the figure is raised by whole dots")
        if not RAISES[0] <= self.raise_dots <= RAISES[1]:
            raise ValueError(f"the figure is raised by {RAISES[0]} to {RAISES[1]} dots")
        if not (math.isfinite(self.repeat_mm) and REPEATS_MM[0] <= self.repeat_mm <= REPEATS_MM[1]):
            raise ValueError("the pattern repeats every 8 to 60 mm")
        if not (math.isfinite(self.distance_mm) and DISTANCES_MM[0] <= self.distance_mm <= DISTANCES_MM[1]):
            raise ValueError("the page is 25 cm to 1 m away")
        if not (math.isfinite(self.eye_mm) and EYES_MM[0] <= self.eye_mm <= EYES_MM[1]):
            raise ValueError("the eyes are 50 to 75 mm apart")
        if len(self.cells) != COLUMNS * ROWS or set(self.cells) - set("012"):
            raise ValueError(f"the drawing is {COLUMNS * ROWS} cells of 0, 1 or 2")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= _MASK):
            raise ValueError("the seed is a whole number of 32 bits")


@dataclass(frozen=True)
class MagiceyeFigures:
    #: The highest part's repeat, mm.
    near_mm: float
    #: From the page to the background and to the highest part: behind it, or before it with crossed eyes;
    #: None where the eyes would have to turn outwards.
    back_mm: float | None
    figure_mm: float | None
    #: How far apart the two lie.
    rise_mm: float | None
    #: The background against a plane one dot narrower: the finest step.
    step_mm: float | None
    #: How many planes there are, the background with them.
    planes: int
    #: Whether nothing is raised (an empty drawing).
    flat: bool


@dataclass(frozen=True)
class Comparison:
    #: Of the dots repeated at this very distance, the part that agrees; None if there are none.
    same: float | None
    #: Of all others, the part that agrees by chance.
    other: float | None


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def height_at(setup: Setup, column: int, row: int) -> float:
    """How high the figure stands over the background at a dot of the height map, naught to one."""
    if setup.shape == "own":
        return int(setup.cells[row // CELL * COLUMNS + column // CELL]) / 2
    if setup.shape == "steps":
        margin, wide = STEPS
        inside = margin <= column < MAP_WIDTH - margin and margin <= row < HEIGHT - margin
        return ((column - margin) // wide + 1) / 4 if inside else 0.0
    out2 = (column + 0.5 - MAP_WIDTH / 2) ** 2 + (row + 0.5 - HEIGHT / 2) ** 2
    if setup.shape == "ring":
        return 1.0 if RING[0] ** 2 <= out2 <= RING[1] ** 2 else 0.0
    return math.sqrt(1 - out2 / DOME**2) if out2 < DOME**2 else 0.0


def repeats(setup: Setup, row: int) -> list[int]:
    """``s(x)`` along a row: how many dots to the left each dot has its counterpart, naught for one drawn afresh."""
    heights = [math.floor(setup.raise_dots * height_at(setup, c, row) + 0.5) for c in range(MAP_WIDTH)]
    out = [0] * STRIP
    # How far to the right the figure so far still hides a dot at height naught from the left eye.
    reach = -1
    for column, height in enumerate(heights):
        out.append(0 if reach - column >= height else STRIP - height)
        reach = max(reach, column + height)
    return out


def picture(setup: Setup) -> list[list[int]]:
    """The pattern, row by row: ``c(x) = c(x − s(x))``, and a colour at random where there is no ``s``."""
    draw = _mulberry(setup.seed)
    rows: list[list[int]] = []
    for row in range(HEIGHT):
        line: list[int] = []
        for x, back in enumerate(repeats(setup, row)):
            line.append(line[x - back] if back else int(draw() * COLOURS))
        rows.append(line)
    return rows


def comparison(setup: Setup, dots: int) -> Comparison:
    """The pattern over its copy slid by ``dots``: how many dots agree, of those repeated at that distance and of
    the rest."""
    if isinstance(dots, bool) or not isinstance(dots, int) or not STRIP - RAISES[1] <= dots <= STRIP:
        raise ValueError(f"the copy is slid by {STRIP - RAISES[1]} to {STRIP} dots")
    met, all_of = [0, 0], [0, 0]
    for row, line in enumerate(picture(setup)):
        back = repeats(setup, row)
        for x in range(STRIP, WIDTH):
            kind = 0 if back[x] == dots else 1
            all_of[kind] += 1
            met[kind] += line[x] == line[x - dots]
    same, other = (m / n if n else None for m, n in zip(met, all_of, strict=True))
    return Comparison(same, other)


def depth_mm(setup: Setup, repeat_mm: float) -> float | None:
    """Where the lines of sight through two dots ``repeat_mm`` apart meet, from the page: ``D·s/(e − s)`` behind it,
    or ``D·s/(e + s)`` before it with crossed eyes; None where they never meet."""
    if setup.gaze == "crossed":
        return setup.distance_mm * repeat_mm / (setup.eye_mm + repeat_mm)
    if repeat_mm >= setup.eye_mm:
        return None
    return setup.distance_mm * repeat_mm / (setup.eye_mm - repeat_mm)


def _top_dots(setup: Setup) -> int:
    """How many dots narrower the repeat is where the figure is highest: less in a drawing of half-high cells alone."""
    share = int(max(setup.cells)) / 2 if setup.shape == "own" else 1.0
    return math.floor(setup.raise_dots * share + 0.5)


def figures(setup: Setup) -> MagiceyeFigures:
    """The page's figures."""
    dot = setup.repeat_mm / STRIP
    top = _top_dots(setup)
    near = dot * (STRIP - top)
    back, figure = depth_mm(setup, setup.repeat_mm), depth_mm(setup, near)
    finer = depth_mm(setup, dot * (STRIP - 1))
    return MagiceyeFigures(
        near_mm=near,
        back_mm=back,
        figure_mm=figure,
        rise_mm=None if back is None or figure is None else back - figure,
        step_mm=None if back is None or finer is None else back - finer,
        planes=top + 1,
        flat=top == 0,
    )
