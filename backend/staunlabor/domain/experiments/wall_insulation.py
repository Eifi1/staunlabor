"""Heat finds the gap (the page ``thermalbridge``): an insulated wall that one strip of concrete, steel or wood runs
through. How much heat the storey loses, what ten centimetres more wool save and what closing the gap saves, and how
cold the wall is inside in front of it.

The wall is the cavity wall that Wikipedia's "Thermal transmittance" works out, bricks, glass wool and concrete blocks,
with the wool as thick as one likes; its surfaces' resistances, 0.13 and 0.04 m²·K/W, are those of EN ISO 6946. Without a
gap the resistances add up and nothing else is needed. With one, heat flows sideways too, and the steady temperatures are
solved on a grid: what flows into a cell flows out of it again, each pair of cells joined through the resistance between
their middles. One elimination, no iteration, so the browser's port comes to the same digits. By symmetry half a storey
is enough, from the middle of the strip to halfway to the next one. The solver (:func:`temperatures`) is held to the
second test case of ISO 10211 in the tests.

Beside it the usual sum, strip by strip, which knows no sideways flow and comes out too low. The humidity at the surface
uses the August–Roche–Magnus formula with Alduchov and Eskridge's constants (Wikipedia, "Dew point"); the limit of 80 %
is the Austrian mould guide's.

Assumed: a storey of 2.5 m with one strip, flush with both faces and as deep as the wall. Left out: corners, windows,
the floor behind the strip and a balcony before it, air through leaks, sun, water in the wall, the wall's heat capacity.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass, replace
from itertools import pairwise
from typing import Literal

Bridge = Literal["none", "wood", "concrete", "steel"]
Row = list[float]

#: Conductivities, W/(m·K): bricks, glass wool and blocks as Wikipedia's worked wall has them.
BRICK_W_MK = 0.77
WOOL_W_MK = 0.04
BLOCK_W_MK = 1.13
#: And what may run through: softwood; reinforced concrete, the upper value of ISO 10456; carbon steel.
BRIDGE_W_MK = {"wood": 0.12, "concrete": 2.5, "steel": 50.0}
#: The surfaces' resistances, m²·K/W, heat flowing sideways (EN ISO 6946).
INNER_R = 0.13
OUTER_R = 0.04
#: The two leaves, m each, and a storey's height, m; the loss is that of a piece of wall one metre long.
LEAF_M = 0.1
STOREY_M = 2.5
#: What the page adds to the wool to compare, cm.
MORE_CM = 10.0
#: The air's humidity at the wall from which many moulds can grow, %.
MOULD_PERCENT = 80.0
#: Saturated vapour, ``e_s ∝ exp(B·T/(T + C))``, T in °C.
MAGNUS_B = 17.625
MAGNUS_C = 243.04

#: The page's bounds.
WOOL_CM = (0.0, 40.0)
WIDTH_CM = (0.3, 30.0)
OUTSIDE_C = (-20.0, 15.0)
INSIDE_C = (16.0, 24.0)
HUMIDITY = (20.0, 80.0)

#: The grid: cells through a leaf and through the wool, along half the strip and along the wall beside it; the wool's
#: first cell is no thicker than this, m; halvings for the cells' growth.
LEAF_CELLS = 6
WOOL_CELLS = 14
STRIP_CELLS = 5
BESIDE_CELLS = 27
WOOL_FIRST_M = 0.004
HALVINGS = 60


@dataclass(frozen=True)
class Wall:
    """The wool's thickness, cm, what runs through the wall and how thick it is, cm, the air outside and inside, °C, and
    the room's humidity, %."""

    wool_cm: float = 10.0
    bridge: Bridge = "concrete"
    width_cm: float = 20.0
    outside_c: float = -5.0
    inside_c: float = 20.0
    humidity: float = 50.0

    def __post_init__(self) -> None:
        if self.bridge != "none" and self.bridge not in BRIDGE_W_MK:
            raise ValueError("the strip is none, wood, concrete or steel")
        for name, value, (low, high) in (
            ("the wool, cm, is", self.wool_cm, WOOL_CM),
            ("the strip, cm, is", self.width_cm, WIDTH_CM),
            ("the air outside, °C, is", self.outside_c, OUTSIDE_C),
            ("the room, °C, is", self.inside_c, INSIDE_C),
            ("the humidity, %, is", self.humidity, HUMIDITY),
        ):
            if not low <= value <= high:
                raise ValueError(f"{name} {low:g} to {high:g}")


@dataclass(frozen=True)
class Field:
    """The wall's temperatures: the cells' thickness from the room outwards and along the wall from the strip's middle, m;
    each cell's temperature, °C, one row for each step along the wall; the inner face's, °C; the heat of a storey, W."""

    across: Row
    along: Row
    celsius: list[Row]
    face_c: Row
    heat_w: float


@dataclass(frozen=True)
class WallFigures:
    #: The heat a storey loses for each metre of wall, W: as it is, with the gap closed, with more wool.
    heat_w: float
    closed_w: float
    thicker_w: float
    #: What closing the gap and what more wool save, W.
    closing_saves_w: float
    wool_saves_w: float
    #: The usual sum, strip by strip, W.
    strips_w: float
    #: The strip's share of the wall's face and its extra loss's share of the heat, %.
    face_share: float
    heat_share: float
    #: The wall's thermal transmittance beside the gap and with it, W/(m²·K); the extra for each metre of strip, W/(m·K).
    plain_u: float
    mean_u: float
    psi: float
    #: The inner face at its coldest and far from any gap, °C.
    coldest_c: float
    plain_face_c: float
    #: The room's air at the coldest place: its humidity, %; where it reaches 80 % and where it drops water, °C.
    face_humidity: float
    mould_c: float
    dew_c: float


def growing(total: float, first: float, cells: int) -> Row:
    """``cells`` widths that fill ``total``, each larger than the one before by the same factor, the first about ``first``."""
    if first * cells >= total:
        return [total / cells] * cells
    low, high = 1.0, 8.0
    for _ in range(HALVINGS):
        factor = (low + high) / 2
        if first * sum(_powers(factor, cells)) < total:
            low = factor
        else:
            high = factor
    sizes = _powers(low, cells)
    whole = sum(sizes)
    return [total * size / whole for size in sizes]


def _powers(factor: float, count: int) -> Row:
    out, power = [], 1.0
    for _ in range(count):
        out.append(power)
        power *= factor
    return out


def _layer(total: float, first: float, cells: int) -> Row:
    """A layer's cells, fine at both its faces."""
    half = growing(total / 2, first, cells // 2)
    return half + half[::-1]


def _joints(sizes: Row, conductivity: Row, face: float) -> Row:
    """The conductance from each cell to the next in a line, W/K for a metre's depth, over a face of ``face``."""
    halves = [size / 2 / k for size, k in zip(sizes, conductivity, strict=True)]
    return [face / (one + two) for one, two in pairwise(halves)]


def temperatures(
    across: Row, along: Row, conductivity: list[Row], inner: tuple[float, float], outer: tuple[float, float]
) -> list[Row]:
    """The steady temperature of every cell of a wall ``across`` by ``along``, °C, for each cell's conductivity (one row for
    each step along the wall), with the air ``(°C, m²·K/W)`` on both faces and no heat through the two ends."""
    n, rows = len(across), len(along)
    size = n * rows
    # Each cell's balance, kept as its own coefficient and those of the next n cells: the matrix is symmetric.
    band = [[0.0] * (n + 1) for _ in range(size)]
    heat = [0.0] * size
    for j, tall in enumerate(along):
        line = conductivity[j]
        first = j * n
        last = first + n - 1
        for i, joint in enumerate(_joints(across, line, tall)):
            _join(band, first + i, 1, joint)
        for cell, (air, resistance), half in (
            (first, inner, across[0] / 2 / line[0]),
            (last, outer, across[-1] / 2 / line[-1]),
        ):
            joint = tall / (resistance + half)
            band[cell][0] += joint
            heat[cell] += joint * air
        if j + 1 < rows:
            for i, wide in enumerate(across):
                joint = wide / (tall / 2 / line[i] + along[j + 1] / 2 / conductivity[j + 1][i])
                _join(band, first + i, n, joint)
    solved = _eliminate(band, heat)
    return [solved[j * n : (j + 1) * n] for j in range(rows)]


def _join(band: list[Row], cell: int, step: int, joint: float) -> None:
    band[cell][0] += joint
    band[cell + step][0] += joint
    band[cell][step] -= joint


def _eliminate(band: list[Row], heat: Row) -> Row:
    """The solution of the symmetric banded system, by Gauss's elimination; ``band`` and ``heat`` are used up."""
    size, wide = len(band), len(band[0]) - 1
    for p, line in enumerate(band):
        for q in range(1, min(wide, size - 1 - p) + 1):
            factor = line[q] / line[0]
            below = band[p + q]
            for r in range(q, wide + 1):
                below[r - q] -= factor * line[r]
            heat[p + q] -= factor * heat[p]
    out = [0.0] * size
    for p in range(size - 1, -1, -1):
        rest = heat[p]
        for q in range(1, min(wide, size - 1 - p) + 1):
            rest -= band[p][q] * out[p + q]
        out[p] = rest / band[p][0]
    return out


def _layers(wool_cm: float) -> list[tuple[Row, float]]:
    """The wall from the room outwards: each layer's cells, m, and its conductivity."""
    leaf = _layer(LEAF_M, LEAF_M / LEAF_CELLS / 2, LEAF_CELLS)
    wool = wool_cm / 100
    middle = [(_layer(wool, min(WOOL_FIRST_M, wool / WOOL_CELLS), WOOL_CELLS), WOOL_W_MK)] if wool > 0 else []
    return [(leaf, BLOCK_W_MK), *middle, (leaf, BRICK_W_MK)]


def field(wall: Wall, more_cm: float = 0.0) -> Field:
    """The temperatures in the wall, with ``more_cm`` of wool added."""
    layers = _layers(wall.wool_cm + more_cm)
    across = [size for sizes, _ in layers for size in sizes]
    plain = [k for sizes, k in layers for _ in sizes]
    half = wall.width_cm / 200
    first = half / STRIP_CELLS / 2
    along = growing(half, first, STRIP_CELLS)[::-1] + growing(STOREY_M / 2 - half, first, BESIDE_CELLS)
    through = plain if wall.bridge == "none" else [BRIDGE_W_MK[wall.bridge]] * len(across)
    conductivity = [through] * STRIP_CELLS + [plain] * BESIDE_CELLS
    celsius = temperatures(across, along, conductivity, (wall.inside_c, INNER_R), (wall.outside_c, OUTER_R))
    flux = [
        (wall.inside_c - row[0]) / (INNER_R + across[0] / 2 / line[0])
        for row, line in zip(celsius, conductivity, strict=True)
    ]
    face = [wall.inside_c - q * INNER_R for q in flux]
    # Twice the half that is computed.
    heat = 2 * sum(q * tall for q, tall in zip(flux, along, strict=True))
    return Field(across, along, celsius, face, heat)


def plain_u(wool_cm: float) -> float:
    """The thermal transmittance of the wall without a gap, W/(m²·K): the resistances add up."""
    return 1 / (INNER_R + LEAF_M / BLOCK_W_MK + wool_cm / 100 / WOOL_W_MK + LEAF_M / BRICK_W_MK + OUTER_R)


def _strip_u(wall: Wall) -> float:
    """The same through the strip alone, as if no heat went sideways."""
    if wall.bridge == "none":
        return plain_u(wall.wool_cm)
    return 1 / (INNER_R + (2 * LEAF_M + wall.wool_cm / 100) / BRIDGE_W_MK[wall.bridge] + OUTER_R)


def _vapour(celsius: float) -> float:
    """How much vapour air holds, over what it holds at 0 °C."""
    return math.exp(MAGNUS_B * celsius / (MAGNUS_C + celsius))


def _reaches(inside_c: float, humidity: float, percent: float) -> float:
    """The temperature at which the room's air, cooled, has a humidity of ``percent``, °C."""
    level = math.log(_vapour(inside_c) * humidity / percent)
    return MAGNUS_C * level / (MAGNUS_B - level)


def figures(wall: Wall, shown: Field) -> WallFigures:
    """The page's figures for ``wall`` and its temperatures ``shown`` (:func:`field`)."""
    warmer = wall.inside_c - wall.outside_c
    u = plain_u(wall.wool_cm)
    closed = u * STOREY_M * warmer
    # Without a gap the grid says the same as the sum, but for the last digits.
    bridged = wall.bridge != "none"
    heat = shown.heat_w if bridged else closed
    thicker = field(wall, MORE_CM).heat_w if bridged else plain_u(wall.wool_cm + MORE_CM) * STOREY_M * warmer
    width = wall.width_cm / 100
    plain_face = wall.inside_c - u * INNER_R * warmer
    coldest = min(shown.face_c) if bridged else plain_face
    room = _vapour(wall.inside_c) * wall.humidity
    return WallFigures(
        heat_w=heat,
        closed_w=closed,
        thicker_w=thicker,
        closing_saves_w=heat - closed,
        wool_saves_w=heat - thicker,
        strips_w=(_strip_u(wall) * width + u * (STOREY_M - width)) * warmer,
        face_share=100 * width / STOREY_M if bridged else 0.0,
        heat_share=100 * (heat - closed) / heat,
        plain_u=u,
        mean_u=heat / STOREY_M / warmer,
        psi=(heat - closed) / warmer,
        coldest_c=coldest,
        plain_face_c=plain_face,
        face_humidity=min(100.0, room / _vapour(coldest)),
        mould_c=_reaches(wall.inside_c, wall.humidity, MOULD_PERCENT),
        dew_c=_reaches(wall.inside_c, wall.humidity, 100.0),
    )


def losses(wall: Wall, wools_cm: Sequence[float]) -> list[tuple[float, float]]:
    """For the page's chart: the heat of a storey with the gap and with it closed, W, for each thickness of the wool."""
    warmer = wall.inside_c - wall.outside_c
    return [(field(replace(wall, wool_cm=wool)).heat_w, plain_u(wool) * STOREY_M * warmer) for wool in wools_cm]
