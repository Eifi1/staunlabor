"""Two flashes, one place (the page ``positron``): a ring of detectors finds a
hidden source from pairs of flashes, each of which only gives a line.

**The pair** (:func:`flash_kev`). A positron meets an electron, both vanish, and
in the most common case two gamma photons fly off in opposite directions, each with an electron's rest
energy, ``E = m·c²`` = 511 keV (Wikipedia, "Electron–positron annihilation";
CODATA by NIST). Two detectors of the ring that see a flash at nearly the same
time name a straight line on which the pair arose (Wikipedia, "Positron emission
tomography", §Localization), never the place on it.

**The run** (:func:`pairs_of`). Sources of radius :data:`SPOT_MM`, or a ring, lie in a plane
inside a ring of detectors 800 mm across ("in the widely used whole-body PET
scanners", Zhu et al. 2026). Mulberry32 draws for each pair where in the sources
it arises, in which direction it flies and how wrong the clock is, so a browser
repeats a run bit for bit.

**The picture** (:func:`picture`). The pairs are counted by direction
(:data:`DIRECTIONS` over half a turn) and by distance from the ring's middle
(:data:`BINS` of :data:`BIN_MM`): the shadows, a sinogram. Each shadow is smeared
back along its lines and all are added (back-projection, the dual of the Radon
transform, Wikipedia, "Radon transform"). A small source then leaves a hill that
falls off only as ``1/r``. Sharpened first with the ramp filter — every bin gives
its neighbours at odd distances a negative share, Kak and Slaney's ``h(nτ)``
(*Principles of Computerized Tomographic Imaging*, 1988, eq. 61) — the hills
cancel outside the source. The sharpened shadow is smoothed with ¼, ½, ¼ against
the noise.

**The clock** (:func:`piece_mm`). The flash that has less far to go arrives first: a
pair ``x`` off the middle of its line is told by ``Δt = 2x/c``, so a clock good to
``Δt`` tells the place on the line to ``c·Δt/2`` (Konstantinou and Lecoq 2026, eq.
1). The third way to a picture lays every pair down as a piece of its line that
long, a bell-shaped one, and sharpens nothing.

**What it leaves out**: flashes swallowed or bounced aside in the body, pairs matched
wrongly, the detectors' own size, the third dimension; the positron's way before it
meets an electron, 0.7 mm on average for fluorine-18 (Konstantinou and Lecoq); and
that the two directions are not quite opposite, 0.5° across at half height (Toussaint
et al. 2024), which blurs by :func:`acollinear_mm` = 1.7 mm in a ring of 800 mm. Both are under the
picture's pixel of 4 mm.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

Scene = Literal["spot", "three", "ring"]
Way = Literal["lines", "sharp", "timed"]
Shadows = Sequence[Sequence[float]]

#: The electron's mass, kg (CODATA 2022); the speed of light, m/s, and the elementary charge, C, exact.
ELECTRON_KG = 9.1093837139e-31
LIGHT_M_S = 299792458.0
CHARGE_C = 1.602176634e-19

#: How far a positron of fluorine-18 gets on average, mm (Konstantinou and Lecoq 2026); not in the model.
POSITRON_MM = 0.7

#: The ring of detectors, across, and the disc in which sources may lie, mm.
RING_MM = 800.0
BODY_MM = 160.0
#: A round source's radius; the ring-shaped source's inner and outer one, mm.
SPOT_MM = 10.0
INNER_MM, OUTER_MM = 32.0, 64.0
#: How far from the middle a round source and the ring-shaped one may lie, and how far apart the three, mm.
SPOT_OUT_MM, RING_OUT_MM, APART_MM = 120.0, 60.0, 70.0

#: The picture's pixels a side and the shadows' bins, both of this size, mm; the directions over half a turn.
SIDE = 81
BINS = 81
BIN_MM = 4.0
DIRECTIONS = 90

MOST_PAIRS = 20000
#: From this many pairs on, the page reads the picture's brightest place.
FEW_PAIRS = 10
#: The clock's error, picoseconds: its width at half height.
CLOCK_PS = (20.0, 600.0)
#: How far from opposite the two flashes fly, degrees at half height, in water (Toussaint et al. 2024).
ACOLLINEAR_DEG = 0.5
#: A bell curve's width at half height over its standard deviation.
FWHM = 2 * math.sqrt(2 * math.log(2))

_STEP, _MASK = 0x6D2B79F5, 0xFFFFFFFF
#: Draws a pair takes: which source, two for the place, the direction, two for the clock's error.
_DRAWS = 6
#: The sources' own draws come from a seed of their own.
_PLACES = 0x9E3779B9
MOST_SEED = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """What the page sets: which sources, where (the seed), how many pairs have been seen, the way
    from pairs to a picture, and how good the clock is."""

    scene: Scene = "spot"
    seed: int = 1
    pairs: int = 0
    way: Way = "lines"
    clock_ps: float = 179.0

    def __post_init__(self) -> None:
        if self.scene not in ("spot", "three", "ring"):
            raise ValueError("the sources are one spot, three or a ring")
        if self.way not in ("lines", "sharp", "timed"):
            raise ValueError("the picture is made of lines, of sharpened lines or of timed pieces")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= MOST_SEED):
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")
        if not (isinstance(self.pairs, int) and 0 <= self.pairs <= MOST_PAIRS):
            raise ValueError(f"naught to {MOST_PAIRS} pairs")
        if not CLOCK_PS[0] <= self.clock_ps <= CLOCK_PS[1]:
            raise ValueError(f"the clock is good to {CLOCK_PS[0]} to {CLOCK_PS[1]} ps")


@dataclass(frozen=True)
class Source:
    """A source, evenly bright between its inner and outer radius, mm; its middle from the ring's."""

    x: float
    y: float
    inner: float
    outer: float


@dataclass(frozen=True)
class Pair:
    """A pair of flashes: where it arose, mm, the direction of its line, radians in [0, π), and the
    clock's error in standard deviations."""

    x: float
    y: float
    angle: float
    error: float


@dataclass(frozen=True)
class Picture:
    """The brightness row by row from the top left, pairs per mm² (``sharp``, ``timed``) or lines per
    mm (``lines``); naught outside the round field."""

    values: tuple[float, ...]


@dataclass(frozen=True)
class Figures:
    """The page's numbers: the last pair's difference in arrival and how far off its line's middle that is;
    the length of line the clock leaves; the picture's brightest place, how far it is from the middle of the
    nearest source and, for the ring, how bright its empty middle is; the light that lies in the sources."""

    late_ps: float | None
    off_mm: float | None
    piece_mm: float
    peak_x: float | None
    peak_y: float | None
    miss_mm: float | None
    hole_share: float | None
    inside_share: float | None


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def flash_kev() -> float:
    """What one flash carries: an electron's rest energy, keV."""
    return ELECTRON_KG * LIGHT_M_S**2 / CHARGE_C / 1000


def piece_mm(clock_ps: float) -> float:
    """The piece of a line that a clock good to ``clock_ps`` leaves, mm: ``c·Δt/2``."""
    return LIGHT_M_S * 1000 * clock_ps * 1e-12 / 2


def late_ps(off_mm: float) -> float:
    """How much later the farther detector sees its flash, ps, for a pair ``off_mm`` from its line's middle."""
    return 2 * off_mm / (LIGHT_M_S * 1000) * 1e12


def acollinear_mm(ring_mm: float) -> float:
    """How far a line through the two detectors misses a pair in the middle, mm at half height: one flash
    ends ``D/2`` times the angle aside, and the line passes the middle at half of that."""
    return ring_mm / 4 * math.radians(ACOLLINEAR_DEG)


def sources_of(scene: Scene, seed: int) -> tuple[Source, ...]:
    """The sources from ``seed``: drawn evenly over the disc they may lie in, the three apart."""
    if scene == "ring":
        out, angle = RING_OUT_MM * math.sqrt(_draw(seed ^ _PLACES, 0)), 2 * math.pi * _draw(seed ^ _PLACES, 1)
        return (Source(out * math.cos(angle), out * math.sin(angle), INNER_MM, OUTER_MM),)
    found: list[Source] = []
    index = 0
    while len(found) < (1 if scene == "spot" else 3):
        out = SPOT_OUT_MM * math.sqrt(_draw(seed ^ _PLACES, index))
        angle = 2 * math.pi * _draw(seed ^ _PLACES, index + 1)
        x, y = out * math.cos(angle), out * math.sin(angle)
        if all(math.hypot(x - s.x, y - s.y) >= APART_MM for s in found):
            found.append(Source(x, y, 0.0, SPOT_MM))
        index += 2
    return tuple(found)


def pairs_of(scene: Scene, seed: int, count: int) -> list[Pair]:
    """The first ``count`` pairs of the run: every source as likely, every place in it, every direction."""
    sources = sources_of(scene, seed)
    pairs = []
    for n in range(count):
        u = [_draw(seed, n * _DRAWS + j) for j in range(_DRAWS)]
        s = sources[int(u[0] * len(sources))]
        r = math.sqrt(s.inner**2 + u[1] * (s.outer**2 - s.inner**2))
        turn = 2 * math.pi * u[2]
        error = math.sqrt(-2 * math.log(1 - u[4])) * math.cos(2 * math.pi * u[5])
        pairs.append(Pair(s.x + r * math.cos(turn), s.y + r * math.sin(turn), math.pi * u[3], error))
    return pairs


def off_mm(pair: Pair) -> float:
    """How far along its line the pair arose, mm from the line's middle."""
    return pair.x * math.cos(pair.angle) + pair.y * math.sin(pair.angle)


def shadows_of(pairs: Sequence[Pair]) -> list[list[float]]:
    """The pairs counted by the direction of their line and its distance from the ring's middle, as a
    density: per mm, and as if every direction had seen them all."""
    rows = [[0.0] * BINS for _ in range(DIRECTIONS)]
    for pair in pairs:
        k = min(DIRECTIONS - 1, int(pair.angle / math.pi * DIRECTIONS))
        # Counted in its row's direction, the row's middle one.
        angle = (k + 0.5) * math.pi / DIRECTIONS
        side = pair.y * math.cos(angle) - pair.x * math.sin(angle)
        b = math.floor(side / BIN_MM + BINS / 2)
        if 0 <= b < BINS:
            rows[k][b] += DIRECTIONS / BIN_MM
    return rows


def _under(side: float, radius: float) -> float:
    """The area, mm², of a disc's part at less than ``side`` from its middle."""
    s = max(-radius, min(radius, side))
    return s * math.sqrt(radius**2 - s**2) + radius**2 * math.asin(s / radius) + math.pi * radius**2 / 2


def ideal_shadows(inner: float, outer: float, directions: int) -> list[list[float]]:
    """The shadows of one source in the middle without any chance, per pair: what infinitely many show."""
    area = math.pi * (outer**2 - inner**2)
    row = []
    for b in range(BINS):
        low, high = (b - BINS / 2) * BIN_MM, (b + 1 - BINS / 2) * BIN_MM
        part = _under(high, outer) - _under(low, outer)
        if inner > 0:
            part -= _under(high, inner) - _under(low, inner)
        row.append(part / area / BIN_MM)
    return [list(row) for _ in range(directions)]


def sharpened(row: Sequence[float]) -> list[float]:
    """One shadow through the ramp filter, ``h(0) = 1/(4τ²)``, ``h(n) = −1/(n²π²τ²)`` for odd ``n``, naught for
    even (Kak and Slaney, eq. 61), then smoothed with ¼, ½, ¼; beyond the shadow's ends lies nothing."""
    n = len(row)
    raw = []
    for i in range(n):
        total = row[i] / 4
        for j in range((i + 1) % 2, n, 2):
            total -= row[j] / ((i - j) ** 2 * math.pi**2)
        raw.append(total / BIN_MM)
    return [
        (raw[i - 1] if i > 0 else raw[i]) / 4 + raw[i] / 2 + (raw[i + 1] if i < n - 1 else raw[i]) / 4 for i in range(n)
    ]


def _place(cell: int) -> float:
    """A column's or a bin's middle, mm from the picture's."""
    return (cell + 0.5 - SIDE / 2) * BIN_MM


def picture(shadows: Shadows, sharp: bool) -> Picture:
    """Every shadow smeared back along its lines and added; first ``sharp``ened or not. The directions are
    spread evenly over half a turn."""
    rows = [sharpened(row) if sharp else row for row in shadows]
    count = len(rows)
    weight = math.pi / count if sharp else 1 / count
    turns = [((k + 0.5) * math.pi / count) for k in range(count)]
    ways = [(math.cos(a) / BIN_MM, math.sin(a) / BIN_MM, row) for a, row in zip(turns, rows, strict=True)]
    values = []
    for line in range(SIDE):
        y = -_place(line)
        for column in range(SIDE):
            x = _place(column)
            if x * x + y * y > BODY_MM**2:
                values.append(0.0)
                continue
            total = 0.0
            for cos, sin, row in ways:
                at = y * cos - x * sin + BINS / 2 - 0.5
                b = min(BINS - 2, max(0, math.floor(at)))
                total += row[b] + (at - b) * (row[b + 1] - row[b])
            values.append(total * weight)
    return Picture(tuple(values))


def timed_picture(pairs: Sequence[Pair], clock_ps: float) -> Picture:
    """Every pair laid down as a piece of its line, where the clock says and as long as it may err: a bell
    curve, in steps of a pixel, that adds up to the pair."""
    sigma = piece_mm(clock_ps) / FWHM
    reach = math.ceil(3 * sigma / BIN_MM)
    shares = [math.exp(-((i * BIN_MM / sigma) ** 2) / 2) for i in range(-reach, reach + 1)]
    whole = sum(shares) * BIN_MM**2
    values = [0.0] * (SIDE * SIDE)
    for pair in pairs:
        cos, sin = math.cos(pair.angle), math.sin(pair.angle)
        for i, share in enumerate(shares):
            along = pair.error * sigma + (i - reach) * BIN_MM
            x, y = pair.x + along * cos, pair.y + along * sin
            if x * x + y * y > BODY_MM**2:
                continue
            column, line = math.floor(x / BIN_MM + SIDE / 2), math.floor(SIDE / 2 - y / BIN_MM)
            values[line * SIDE + column] += share / whole
    return Picture(tuple(values))


def picture_of(setup: Setup, pairs: Sequence[Pair]) -> Picture:
    """The page's picture of the pairs seen so far, by the way chosen."""
    if setup.way == "timed":
        return timed_picture(pairs, setup.clock_ps)
    return picture(shadows_of(pairs), setup.way == "sharp")


def _light(shown: Picture, sources: Sequence[Source]) -> tuple[float, float, float | None]:
    """The light in the picture, what of it lies in the sources, and, for a ring, how bright its middle is
    against the ring. What the filter pushes under naught counts as dark."""
    total = inside = hole = 0.0
    cells = holes = 0
    for i, value in enumerate(shown.values):
        light = max(0.0, value)
        x, y = _place(i % SIDE), -_place(i // SIDE)
        total += light
        far = [math.hypot(x - s.x, y - s.y) for s in sources]
        if any(s.inner <= r <= s.outer for s, r in zip(sources, far, strict=True)):
            inside += light
            cells += 1
        elif far[0] <= sources[0].inner / 2:
            hole += light
            holes += 1
    return total, inside, hole / holes / (inside / cells) if holes and inside > 0 else None


def figures(setup: Setup) -> Figures:
    """The page's numbers at ``setup``."""
    pairs = pairs_of(setup.scene, setup.seed, setup.pairs)
    sources = sources_of(setup.scene, setup.seed)
    off = off_mm(pairs[-1]) if pairs else None
    late = None if off is None else late_ps(abs(off))
    piece = piece_mm(setup.clock_ps)
    if setup.pairs < FEW_PAIRS:
        return Figures(late, None if off is None else abs(off), piece, None, None, None, None, None)
    shown = picture_of(setup, pairs)
    best = max(range(SIDE * SIDE), key=lambda i: shown.values[i])
    x, y = _place(best % SIDE), -_place(best // SIDE)
    total, inside, hole = _light(shown, sources)
    miss = None if setup.scene == "ring" else min(math.hypot(x - s.x, y - s.y) for s in sources)
    return Figures(late, abs(off or 0.0), piece, x, y, miss, hole, inside / total)
