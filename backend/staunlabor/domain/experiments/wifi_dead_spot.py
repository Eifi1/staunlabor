"""The dead spot in the room: a router's wave reaches the phone straight and off the walls, and a hand's breadth decides
whether the parts add up or cancel.

The exhibit is a patch of 60 cm by 40 cm in a room of 5 m by 4 m, seen from above. The reader moves a phone over it and reads
the level; under −82 dBm the connection breaks off.

**The waves** (:func:`waves`). Mirroring the router in a wall gives the place the reflected wave seems to come from; mirroring
it twice gives the waves reflected twice. With the direct one these are thirteen. Each is a wave of one frequency with an
amplitude that falls as ``1/r`` and a phase of ``r/λ`` turns, times what the walls leave of it. That share is the reflection
coefficient of Recommendation ITU-R P.2040-4 for a wave that swings upright, along the walls, ``(cos θ − √(ε − sin² θ))/(cos θ
+ √(ε − sin² θ))`` (its equation 37a), with the ε of its table 3 for concrete (5.24) and plasterboard (2.73). It is negative:
the wave comes back upside down.

**The level** (:func:`level_dbm`). The amplitudes are added as arrows; the level is what a transmitter of 100 mW, the most
allowed in Europe at 2.4 GHz (German Wikipedia, "Wireless Local Area Network"), leaves of itself on the way (Wikipedia,
"Free-space path loss"), less a loss that is the same for all the waves. Two antennas: the better of the two counts
(Wikipedia, "Antenna diversity").

**When it breaks off.** At −82 dBm, the least a receiver must manage at the slowest rate in a channel of 20 MHz (IEEE Std
802.11-2020, table 21-25, as MathWorks quotes it). Real receivers often manage less.

**What it leaves out.** The floor, the ceiling, furniture and people; waves reflected three times and more; the wall's
thickness, its far side and its conductivity; what an antenna's own pattern does. The router stands in the same room, where a
real one would be far too strong to break off; the loss stands for the walls it would really have to pass, and is chosen
(45 dB). One frequency is reckoned, not a channel 20 MHz wide, whose parts do not all fade at the same place.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

LIGHT_M_S = 299_792_458.0
#: The middle of channel 6 and of channel 36, MHz.
BANDS_MHZ = {"2.4": 2437.0, "5": 5180.0}
#: The real part of the walls' relative permittivity (ITU-R P.2040-4, table 3).
PERMITTIVITY = {"concrete": 5.24, "plasterboard": 2.73}
#: Which walls reflect: none, only the one behind the phone, all four.
WALLS = ("none", "one", "all")
#: 100 mW, and the least level at which the connection holds.
SENT_DBM = 20.0
HOLDS_DBM = -82.0
#: The arrows' sum may come out as naught: no level is given below this one.
LOWEST_DBM = -160.0
#: The room, the router in it, the patch's lower left corner, all in metres; the patch in centimetres.
ROOM_M = (5.0, 4.0)
ROUTER_M = (0.5, 1.8)
PATCH_M = (3.8, 1.6)
PATCH_CM = (60.0, 40.0)
#: How often a wave is followed off a wall.
MOST_BOUNCES = 2
#: The two antennas' distance, cm, and the loss, dB.
APART_CM = (1.0, 15.0)
LOSS_DB = (0.0, 70.0)
#: The map's cells and the steps along the line, in cm.
CELL_CM = 0.5
STEP_CM = 0.1


@dataclass(frozen=True)
class Setup:
    band: str = "2.4"
    walls: str = "all"
    material: str = "concrete"
    antennas: int = 1
    #: How far right of the first antenna the second one sits.
    apart_cm: float = 12.0
    loss_db: float = 45.0
    #: The phone on the patch, from its lower left corner.
    x_cm: float = 29.0
    y_cm: float = 20.0

    def __post_init__(self) -> None:
        if self.band not in BANDS_MHZ:
            raise ValueError("the band is 2.4 or 5")
        if self.walls not in WALLS:
            raise ValueError("no wall reflects, one or all")
        if self.material not in PERMITTIVITY:
            raise ValueError("the walls are of concrete or plasterboard")
        if self.antennas not in (1, 2):
            raise ValueError("the phone has one antenna or two")
        _within("the antennas' distance", self.apart_cm, APART_CM)
        _within("the loss", self.loss_db, LOSS_DB)
        _within("the phone's place across", self.x_cm, (0.0, PATCH_CM[0]))
        _within("the phone's place up", self.y_cm, (0.0, PATCH_CM[1]))


def _within(what: str, value: float, bounds: tuple[float, float]) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{what} is {bounds[0]:g} to {bounds[1]:g}")


@dataclass(frozen=True)
class Wave:
    #: Where the wave seems to come from: the router or its mirror image.
    x_m: float
    y_m: float
    #: How many walls it has been off.
    bounces: int
    #: Its way to the phone.
    way_m: float
    #: Its amplitude against the direct wave's; minus where it comes upside down.
    share: float
    #: How many wavelengths its way is.
    turns: float


def wavelength_m(band: str) -> float:
    """``λ = c/f``."""
    return LIGHT_M_S / (BANDS_MHZ[band] * 1e6)


def reflection(cos_angle: float, permittivity: float) -> float:
    """``(cos θ − √(ε − sin² θ))/(cos θ + √(ε − sin² θ))``: what a wall leaves of a wave that swings upright."""
    root = math.sqrt(permittivity - 1 + cos_angle * cos_angle)
    return (cos_angle - root) / (cos_angle + root)


def _images(place: float, size: float) -> list[tuple[float, int]]:
    """One coordinate of the router and of its mirror images in two facing walls, with the reflections each stands for."""
    return [(place, 0), (-place, 1), (2 * size - place, 1), (place + 2 * size, 2), (place - 2 * size, 2)]


def sources(walls: str) -> list[tuple[float, float, int, int]]:
    """The router and its images: where each stands, and how often its wave goes off the walls across and along."""
    (x, y), (wide, deep) = ROUTER_M, ROOM_M
    if walls == "none":
        return [(x, y, 0, 0)]
    if walls == "one":
        return [(x, y, 0, 0), (2 * wide - x, y, 1, 0)]
    return [
        (at_x, at_y, off_x, off_y)
        for at_x, off_x in _images(x, wide)
        for at_y, off_y in _images(y, deep)
        if off_x + off_y <= MOST_BOUNCES
    ]


def _place_m(x_cm: float, y_cm: float) -> tuple[float, float]:
    return PATCH_M[0] + x_cm / 100, PATCH_M[1] + y_cm / 100


def waves(s: Setup, x_cm: float, y_cm: float) -> list[Wave]:
    """The waves that meet at this place, the direct one first."""
    px, py = _place_m(x_cm, y_cm)
    permittivity = PERMITTIVITY[s.material]
    length = wavelength_m(s.band)
    direct = math.hypot(px - ROUTER_M[0], py - ROUTER_M[1])
    out = []
    for x, y, across, along in sources(s.walls):
        way = math.hypot(px - x, py - y)
        left = (
            reflection(abs(px - x) / way, permittivity) ** across * reflection(abs(py - y) / way, permittivity) ** along
        )
        out.append(Wave(x, y, across + along, way, left * direct / way, way / length))
    return out


def alone_dbm(s: Setup, x_cm: float, y_cm: float) -> float:
    """``P = P₀ − 20·lg(4πr/λ) − loss``: the level of the direct wave by itself."""
    px, py = _place_m(x_cm, y_cm)
    way = math.hypot(px - ROUTER_M[0], py - ROUTER_M[1])
    return SENT_DBM - 20 * math.log10(4 * math.pi * way / wavelength_m(s.band)) - s.loss_db


def one_dbm(s: Setup, x_cm: float, y_cm: float) -> float:
    """The level at one antenna: the waves added as arrows, against the direct one by itself."""
    here = waves(s, x_cm, y_cm)
    right = sum(wave.share * math.cos(2 * math.pi * wave.turns) for wave in here)
    up = sum(wave.share * math.sin(2 * math.pi * wave.turns) for wave in here)
    ratio = math.hypot(right, up)
    if ratio == 0:
        return LOWEST_DBM
    return max(LOWEST_DBM, alone_dbm(s, x_cm, y_cm) + 20 * math.log10(ratio))


def level_dbm(s: Setup, x_cm: float, y_cm: float) -> float:
    """The level the phone has at this place: its one antenna's, or the better of two."""
    here = one_dbm(s, x_cm, y_cm)
    return here if s.antennas == 1 else max(here, one_dbm(s, x_cm + s.apart_cm, y_cm))


def level_map(s: Setup) -> list[list[float]]:
    """The level at the middle of every cell of the patch, row by row from below."""
    columns, rows = round(PATCH_CM[0] / CELL_CM), round(PATCH_CM[1] / CELL_CM)
    return [
        [level_dbm(s, (column + 0.5) * CELL_CM, (row + 0.5) * CELL_CM) for column in range(columns)]
        for row in range(rows)
    ]


def dead_share(levels: list[list[float]]) -> float:
    """The share of the map's cells in which the connection breaks off."""
    cells = [level for row in levels for level in row]
    return sum(level < HOLDS_DBM for level in cells) / len(cells)


def level_line(s: Setup) -> list[float]:
    """The level along the patch at the phone's height, every millimetre from left to right."""
    return [level_dbm(s, step * STEP_CM, s.y_cm) for step in range(round(PATCH_CM[0] / STEP_CM) + 1)]


def dips_cm(line: list[float]) -> float | None:
    """How far apart the line's dips lie, on average; ``None`` with fewer than two."""
    dips = [k for k in range(1, len(line) - 1) if line[k] < line[k - 1] and line[k] <= line[k + 1]]
    return (dips[-1] - dips[0]) * STEP_CM / (len(dips) - 1) if len(dips) > 1 else None


def back_cm(s: Setup, line: list[float]) -> float | None:
    """How far along the line it is to the nearest place where the connection holds, plus to the right; naught where it holds
    here, ``None`` where it holds nowhere on the line."""
    if level_dbm(s, s.x_cm, s.y_cm) >= HOLDS_DBM:
        return 0.0
    ways = [k * STEP_CM - s.x_cm for k, level in enumerate(line) if level >= HOLDS_DBM]
    return min(ways, key=abs) if ways else None


@dataclass(frozen=True)
class WifiholeFigures:
    wavelength_cm: float
    #: The direct wave's way, and its level by itself.
    direct_m: float
    alone_dbm: float
    #: The level at the first antenna and, with two, at the second; the better one, and whether it is enough.
    first_dbm: float
    second_dbm: float | None
    level_dbm: float
    holds: bool
    #: What the wall behind the phone sends back of the wave's amplitude; naught where no wall reflects.
    wall_share: float
    #: Along the line: the dips' distance, and how far to where the connection holds.
    dips_cm: float | None
    back_cm: float | None


def figures(s: Setup) -> WifiholeFigures:
    """The page's numbers for the phone's place."""
    line = level_line(s)
    level = level_dbm(s, s.x_cm, s.y_cm)
    direct = waves(s, s.x_cm, s.y_cm)[0].way_m
    # The way to the phone by the wall behind it: from the router's image in that wall.
    px, py = _place_m(s.x_cm, s.y_cm)
    across, along = 2 * ROOM_M[0] - ROUTER_M[0] - px, py - ROUTER_M[1]
    steep = across / math.hypot(across, along)
    return WifiholeFigures(
        wavelength_cm=100 * wavelength_m(s.band),
        direct_m=direct,
        alone_dbm=alone_dbm(s, s.x_cm, s.y_cm),
        first_dbm=one_dbm(s, s.x_cm, s.y_cm),
        second_dbm=one_dbm(s, s.x_cm + s.apart_cm, s.y_cm) if s.antennas == 2 else None,
        level_dbm=level,
        holds=level >= HOLDS_DBM,
        wall_share=0.0 if s.walls == "none" else abs(reflection(steep, PERMITTIVITY[s.material])),
        dips_cm=dips_cm(line),
        back_cm=back_cm(s, line),
    )
