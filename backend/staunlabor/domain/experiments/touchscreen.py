"""The finger in the field (the page ``touch``): a phone's glass that feels no pressure. Under
it two layers of wires cross without touching; between every column and row a little electric
field stands, and a finger draws part of it away through itself to earth.

**What a finger takes** (:func:`stolen_ff`). Microchip's *Capacitive Touch Sensor Design Guide*
(AN2934, §2.1) replaces the capacitance ``Cxy`` of a crossing by two of ``2Cxy`` in series with
the finger's way to earth between them: ``4Cxy²/(4Cxy + Cf) + Cxyt`` is left. ``Cf`` is the
finger's contact in series with the body's and the phone's capacitance to earth, ``Cxyt`` the
finger's own bridge from column to row. The bridge is worked out here as one conductor's that
lies half on the columns, half on the rows (a star of capacitors, derived):
``cx·cy/(C + Cb)``. With the way to earth missing, as under a drop of water, only the bridge is
left and the reading *rises*: the guide's "anti-touch".

**The contact** (:func:`contact_pf`). The fingertip is the guide's disc of 8 mm, a plate over
the glass, ``ε₀·A/(d/ε + d_g/ε_g)``: a glove is one more layer in series (US patent 8,766,948
reckons both so). The guide says plainly that the plate formula does not carry over to the
crossings of a grid, whose edges' fields no simple formula gives: it stands here for how the
contact falls with thickness, and the picofarads are the model's, not a phone's.

**Its spread over the crossings** (:func:`spread`) is a Gaussian, an assumption: so wide that a
wire 5 mm away gets a tenth, as Microchip's example values have it (TB3064, table 1: 0.5 to
1.0 pF on the wire touched, 0.05 pF beside it). The shares add up to the whole contact.

**The place** (:func:`touches`). A crossing that reads more than its eight neighbours is a peak;
the nine readings together must pass the threshold, a share of what a bare finger on a crossing
gives; the place is their centre of gravity, where TB3064 takes a ratio of three readings.

**Rows and columns alone** (:func:`line_ff`). The older way reads each wire against earth. Two
fingers then give two columns and two rows, which cross four times.

**Left out**: the wires' shape and resistance, the display's own noise, a finger's edge at the
glass's rim (:func:`reach` keeps fingers off it), a palm, a drop joined to earth, two fingers'
common body, and everything a phone's software does over time.

Only the standard library; bad inputs raise ``ValueError``.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.random_walk import uniforms

#: The vacuum's permittivity, pF per millimetre.
EPS0_PF_MM = 8.8541878128e-3
#: The glass's relative permittivity (the patent's cover glass) and the glove's (the guide's plastic).
GLASS_ER = 4.0
GLOVE_ER = 2.0
#: A fingertip's contact, a disc (the guide), and the drop's, chosen, mm.
FINGER_MM = 8.0
DROP_MM = 4.0
#: A crossing untouched, pF: chosen.
CROSSING_PF = 1.0
#: The body's and the phone's capacitance to earth (the guide's example: 100 pF each), pF.
#: Assumed for the phone: the guide gives as little as about 1 pF for a small battery-powered device,
#: and with less the finger takes less away.
BODY_PF = 100.0
PHONE_PF = 100.0
#: The Gaussian's width, mm: at :data:`NEXT_MM` a tenth is left.
NEXT_MM = 5.0
NEXT_SHARE = 0.1
SPREAD_MM = NEXT_MM / math.sqrt(-2 * math.log(NEXT_SHARE))
#: The piece of glass, mm.
WIDTH_MM = 60.0
HEIGHT_MM = 45.0
#: Reading one wire, and one crossing, ms (TB3064, tables 2 and 3).
LINE_MS = 0.4
CROSSING_MS = 1.0
#: A place found this near a finger's middle, half a fingertip, is taken for that finger's, mm.
OWN_MM = 4.0
#: The most seeds, as Mulberry32 takes them.
SEEDS = 2**32

Read = Literal["crossings", "lines"]
Place = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """The glass, the glove, the wires and how they are read."""

    cover_mm: float = 1.0
    glove_mm: float = 0.0
    pitch_mm: float = 5.0
    noise_ff: float = 5.0
    threshold_pct: float = 50.0
    seed: int = 1
    read: Read = "crossings"


@dataclass(frozen=True)
class Touch:
    """A place found: where, how strong against a bare finger's reading, and how far the
    noise shifts it along one direction (the root of the mean square)."""

    x_mm: float
    y_mm: float
    share: float
    jitter_mm: float


@dataclass(frozen=True)
class Figures:
    """What the page shows: the wires, every reading in fF (positive where field is taken
    away), the places found, and the time one picture takes."""

    columns_mm: tuple[float, ...]
    rows_mm: tuple[float, ...]
    crossings_ff: tuple[tuple[float, ...], ...]
    column_ff: tuple[float, ...]
    row_ff: tuple[float, ...]
    touches: tuple[Touch, ...]
    misses_mm: tuple[float | None, ...]
    extra: int
    contact_pf: float
    share: float
    readings: int
    scan_ms: float


def check_setup(at: Setup) -> None:
    """Refuses what the page's sliders cannot set."""
    if not 0.3 <= at.cover_mm <= 3:
        raise ValueError("the glass is 0.3 to 3 mm thick")
    if not 0 <= at.glove_mm <= 3:
        raise ValueError("a glove is at most 3 mm thick")
    if not 4 <= at.pitch_mm <= 10:
        raise ValueError("the wires lie 4 to 10 mm apart")
    if not 0 <= at.noise_ff <= 50:
        raise ValueError("the noise is at most 50 fF")
    if not 10 <= at.threshold_pct <= 90:
        raise ValueError("the threshold is 10 to 90 % of a bare finger")
    if at.seed != int(at.seed) or not 0 <= at.seed < SEEDS:
        raise ValueError("a seed is a whole number of 32 bits")
    if at.read not in ("crossings", "lines"):
        raise ValueError("read the crossings or the lines")


def series(*parts: float) -> float:
    """Capacitors in series: the reciprocals add."""
    return 1 / sum(1 / c for c in parts)


def contact_pf(across_mm: float, cover_mm: float, glove_mm: float) -> float:
    """A disc ``across_mm`` wide on the glass, a glove between: a plate capacitor of two layers."""
    area = math.pi * across_mm * across_mm / 4
    return EPS0_PF_MM * area / (cover_mm / GLASS_ER + glove_mm / GLOVE_ER)


def wires(pitch_mm: float, length_mm: float) -> tuple[float, ...]:
    """The wires' places along ``length_mm``: as many as fit, centred."""
    count = math.floor(length_mm / pitch_mm + 1e-9)
    start = (length_mm - count * pitch_mm) / 2
    return tuple(start + (k + 0.5) * pitch_mm for k in range(count))


def reach(pitch_mm: float) -> tuple[float, float, float, float]:
    """Where a finger may lie, left, right, top and bottom: its nearest wire is never the outermost."""
    xs, ys = wires(pitch_mm, WIDTH_MM), wires(pitch_mm, HEIGHT_MM)
    half = pitch_mm / 2
    return xs[1] - half, xs[-2] + half, ys[1] - half, ys[-2] + half


def spread(pitch_mm: float, off_mm: float) -> float:
    """The share of a contact that falls to a wire ``off_mm`` from its middle."""
    s = SPREAD_MM
    return pitch_mm / (s * math.sqrt(2 * math.pi)) * math.exp(-off_mm * off_mm / (2 * s * s))


def left_pf(taken_pf: float, bridge_pf: float) -> float:
    """What is left of a crossing: the guide's equation 2-1."""
    c = CROSSING_PF
    return 4 * c * c / (4 * c + taken_pf) + bridge_pf


def stolen_ff(contact: float, over_x: float, over_y: float, *, earthed: bool) -> float:
    """What one conductor takes from a crossing, fF: ``contact`` pF in all, of which the
    column gets the share ``over_x`` and the row ``over_y``. A rise is negative."""
    here = contact * over_x * over_y
    if here <= 0:
        return 0.0
    earth = series(BODY_PF, PHONE_PF) if earthed else 0.0
    taken = series(here, earth) if earthed else 0.0
    bridge = (contact * over_x / 2) * (contact * over_y / 2) / (contact + earth)
    return 1000 * (CROSSING_PF - left_pf(taken, bridge))


def line_ff(contact: float, over: float, *, earthed: bool) -> float:
    """What a wire's capacitance to earth gains, fF, the other wires earthed: its part of the
    contact in series with all the rest of it and the way to earth."""
    part = contact * over / 2
    earth = series(BODY_PF, PHONE_PF) if earthed else 0.0
    return 1000 * part * (contact - part + earth) / (contact + earth)


def noises(seed: int, count: int) -> list[float]:
    """``count`` normal draws (Box and Muller), from Mulberry32."""
    u = uniforms(seed, 2 * count)
    return [math.sqrt(-2 * math.log(1 - u[2 * k])) * math.cos(2 * math.pi * u[2 * k + 1]) for k in range(count)]


def bare_ff(cover_mm: float, pitch_mm: float, read: Read) -> float:
    """What a bare finger on a crossing gives in the nine crossings (or three wires) round it."""
    c = contact_pf(FINGER_MM, cover_mm, 0.0)
    near = [spread(pitch_mm, k * pitch_mm) for k in (-1, 0, 1)]
    if read == "lines":
        return sum(line_ff(c, s, earthed=True) for s in near)
    return sum(stolen_ff(c, a, b, earthed=True) for b in near for a in near)


def _peaks(values: list[float], places: tuple[float, ...], least: float, noise: float) -> list[tuple[float, ...]]:
    """Along one row of wires: each inner peak's place, sum and jitter, if its three readings pass ``least``."""
    out = []
    for k in range(1, len(values) - 1):
        three = values[k - 1 : k + 2]
        total = sum(three)
        if three[1] <= three[0] or three[1] < three[2] or total < least:
            continue
        x = sum(v * p for v, p in zip(three, places[k - 1 : k + 2], strict=True)) / total
        jitter = noise * math.sqrt(sum((p - x) ** 2 for p in places[k - 1 : k + 2])) / total
        out.append((x, total, jitter))
    return out


def _is_peak(grid: list[list[float]], r: int, c: int) -> bool:
    """More than every earlier neighbour, no less than every later one: a tie counts once."""
    here = grid[r][c]
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if (dr, dc) < (0, 0) and here <= grid[r + dr][c + dc]:
                return False
            if (dr, dc) > (0, 0) and here < grid[r + dr][c + dc]:
                return False
    return True


def touches(
    grid: list[list[float]], xs: tuple[float, ...], ys: tuple[float, ...], bare: float, at: Setup
) -> list[Touch]:
    """The places found from the crossings: every inner peak whose nine readings pass the
    threshold, at their centre of gravity."""
    out = []
    for r in range(1, len(ys) - 1):
        for c in range(1, len(xs) - 1):
            if not _is_peak(grid, r, c):
                continue
            nine = [(grid[j][i], xs[i], ys[j]) for j in (r - 1, r, r + 1) for i in (c - 1, c, c + 1)]
            total = sum(v for v, _, _ in nine)
            if total < bare * at.threshold_pct / 100:
                continue
            x = sum(v * p for v, p, _ in nine) / total
            y = sum(v * p for v, _, p in nine) / total
            wide = sum((p - x) ** 2 + (q - y) ** 2 for _, p, q in nine) / 2
            out.append(Touch(x, y, total / bare, at.noise_ff * math.sqrt(wide) / total))
    return out


def crossings_of(columns: list[tuple[float, ...]], rows: list[tuple[float, ...]], bare: float) -> list[Touch]:
    """Every column found with every row found: with two of each, four, of which two are ghosts."""
    return [
        Touch(x, y, (sx + sy) / (2 * bare), math.sqrt((jx * jx + jy * jy) / 2))
        for y, sy, jy in rows
        for x, sx, jx in columns
    ]


def _things(at: Setup, fingers: tuple[Place, ...], drop: Place | None) -> list[tuple[float, Place, bool]]:
    """Everything on the glass: its contact, its place, whether it is joined to earth."""
    x0, x1, y0, y1 = reach(at.pitch_mm)
    for x, y in (*fingers, *((drop,) if drop else ())):
        if not (x0 - 1e-9 <= x <= x1 + 1e-9 and y0 - 1e-9 <= y <= y1 + 1e-9):
            raise ValueError("a finger or a drop lies at least a mesh off the edge")
    finger = contact_pf(FINGER_MM, at.cover_mm, at.glove_mm)
    out = [(finger, place, True) for place in fingers]
    if drop:
        out.append((contact_pf(DROP_MM, at.cover_mm, 0.0), drop, False))
    return out


def figures(at: Setup, fingers: tuple[Place, ...], drop: Place | None = None) -> Figures:
    """One picture of the glass: every reading with its noise, and the places found in it.
    Each thing's changes are added, as if it were alone."""
    check_setup(at)
    if len(fingers) > 2:
        raise ValueError("at most two fingers")
    things = _things(at, fingers, drop)
    xs, ys = wires(at.pitch_mm, WIDTH_MM), wires(at.pitch_mm, HEIGHT_MM)
    p = at.pitch_mm
    over = [([spread(p, x - q[0]) for x in xs], [spread(p, y - q[1]) for y in ys]) for _, q, _ in things]
    n = noises(at.seed, len(xs) * len(ys) + len(xs) + len(ys))
    grid = [
        [
            sum(stolen_ff(c, sx[i], sy[j], earthed=e) for (c, _, e), (sx, sy) in zip(things, over, strict=True))
            + at.noise_ff * n[j * len(xs) + i]
            for i in range(len(xs))
        ]
        for j in range(len(ys))
    ]
    first = len(xs) * len(ys)
    lines = [
        sum(line_ff(c, s[k], earthed=e) for (c, _, e), s in zip(things, shares, strict=True))
        + at.noise_ff * n[from_ + k]
        for shares, count, from_ in (
            ([sx for sx, _ in over], len(xs), first),
            ([sy for _, sy in over], len(ys), first + len(xs)),
        )
        for k in range(count)
    ]
    columns, rows = lines[: len(xs)], lines[len(xs) :]
    bare = bare_ff(at.cover_mm, p, at.read)
    if at.read == "lines":
        least = bare * at.threshold_pct / 100
        found = crossings_of(_peaks(columns, xs, least, at.noise_ff), _peaks(rows, ys, least, at.noise_ff), bare)
    else:
        found = touches(grid, xs, ys, bare, at)
    misses, extra = matched(found, fingers)
    readings = len(xs) + len(ys) if at.read == "lines" else len(xs) * len(ys)
    return Figures(
        columns_mm=xs,
        rows_mm=ys,
        crossings_ff=tuple(map(tuple, grid)),
        column_ff=tuple(columns),
        row_ff=tuple(rows),
        touches=tuple(found),
        misses_mm=misses,
        extra=extra,
        contact_pf=contact_pf(FINGER_MM, at.cover_mm, at.glove_mm),
        share=glove_share(at.cover_mm, at.glove_mm, p, at.read),
        readings=readings,
        scan_ms=readings * (LINE_MS if at.read == "lines" else CROSSING_MS),
    )


def matched(found: list[Touch], fingers: tuple[Place, ...]) -> tuple[tuple[float | None, ...], int]:
    """For each finger how far the nearest place found is that no earlier finger took, ``None``
    beyond :data:`OWN_MM`; and how many places are left over, where no finger lies."""
    free = list(found)
    misses: list[float | None] = []
    for x, y in fingers:
        away = [math.hypot(t.x_mm - x, t.y_mm - y) for t in free]
        near = min(range(len(away)), key=away.__getitem__, default=None)
        if near is None or away[near] > OWN_MM:
            misses.append(None)
            continue
        misses.append(away[near])
        del free[near]
    return tuple(misses), len(free)


def glove_share(cover_mm: float, glove_mm: float, pitch_mm: float, read: Read) -> float:
    """A gloved finger's reading over a bare one's, both on a crossing, without noise."""
    c = contact_pf(FINGER_MM, cover_mm, glove_mm)
    near = [spread(pitch_mm, k * pitch_mm) for k in (-1, 0, 1)]
    if read == "lines":
        total = sum(line_ff(c, s, earthed=True) for s in near)
    else:
        total = sum(stolen_ff(c, a, b, earthed=True) for b in near for a in near)
    return total / bare_ff(cover_mm, pitch_mm, read)


#: The page's start: one bare finger, a second and a drop waiting beside.
START_FINGERS: tuple[Place, Place] = ((21.0, 24.0), (43.0, 13.0))
START_DROP: Place = (41.0, 32.0)
