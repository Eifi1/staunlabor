"""The pattern behind the crystal (the page ``bragg``): X-rays through a small grain,
the rays that leave it, and the picture they make on a film.

**The rule** (:func:`deflection_deg`). Rows of atoms ``d`` apart throw rays of the
wavelength ``λ`` back in step where ``2d·sin θ = λ``; the ray leaves ``2θ`` away from the
straight way (W. L. Bragg 1912). As no sine passes 1, a wave longer than ``2d`` finds no such
direction (:func:`longest_pm`).

**The grain** (:func:`atoms`). A flat round grain 1 to 5 nm wide, the rays in its plane, in
one of four arrangements. ``salt``: rock salt seen along an edge of its cube, where every
column holds as much sodium as chlorine, so all columns are alike and stand half a cell
apart (the cell 5.6402 Å, Swanson and Fuyat 1953); its dots are the lines (200), (220), (400) … of
the powder table, those with ``l = 0``. ``graphite``: one layer, a honeycomb with 142 pm
from atom to atom. ``quasi``: an atom on every corner of a Penrose tiling, ordered and
never repeating; its edge, 400 pm, is the page's choice, no measured alloy.
``glass``: as many atoms as in salt, thrown at random, none nearer to another than
220 pm, which is assumed.

**The pattern** (:func:`intensity`, :func:`pattern`). Every atom sends out the same small
wave; they add up to ``I(s) = |Σ exp(2πi·s·r)|²/N²``, 1 where all are in step, with ``|s| =
2·sin θ/λ``. The page's film is the plane of ``s``: as far from the middle as ``sin θ``, in the
direction the rows' normal has in the crystal. That is the picture without
distortion which instruments put together from many positions of crystal and detector. For one position
of the crystal only a circle through the middle is met (:func:`ray`, Ewald's
construction), so the crystal has to turn (:func:`turn_deg`); :func:`detector` reads that circle.

**What it leaves out.** That atoms are clouds of electrons, chlorine's bigger than sodium's,
and that they tremble: both make the outer dots weaker than here. The third dimension:
dots with ``l ≠ 0``, among them salt's (111), are not in this plane. Rays thrown twice, rays
swallowed, rays that change their colour on the way (Compton), the background. Real grains
are far bigger, their dots far sharper. And how the arrangement is found when it is not known
beforehand: a film keeps how bright, not in which step the waves came (the phase problem).
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from typing import Literal, get_args

__all__ = [
    "BOND_PM",
    "CELL_PM",
    "COPPER_PM",
    "EDGE_PM",
    "GLASS_PM",
    "GREEN_PM",
    "LEAST_NM",
    "LEAST_PM",
    "MOST_NM",
    "MOST_PM",
    "RINGS",
    "SPOKES",
    "Arrangement",
    "CrystalFigures",
    "Setup",
    "Spot",
    "atoms",
    "climb",
    "deflection_deg",
    "detector",
    "dot_deg",
    "figures",
    "intensity",
    "longest_pm",
    "mean_profile",
    "pattern",
    "ray",
    "rows",
    "stack",
    "turn_deg",
    "ways",
]

Arrangement = Literal["salt", "graphite", "quasi", "glass"]

#: Rock salt's cell (Swanson and Fuyat 1953); half of it from column to column.
CELL_PM = 564.02
#: From atom to atom in a layer of graphite.
BOND_PM = 142.0
#: The edge of the ordered pattern without repetition: the page's choice.
EDGE_PM = 400.0
#: No two atoms of the glass are nearer: assumed.
GLASS_PM = 220.0
#: Copper's ray Kα₁ (NIST), and green light.
COPPER_PM = 154.059290
GREEN_PM = 550_000.0
#: The bounds: the X-rays' wavelength and the grain's width.
LEAST_PM = 70.0
MOST_PM = 600.0
LEAST_NM = 1.0
MOST_NM = 5.0
#: The film: so many directions in half a turn (the other half is the same), so many steps outwards.
SPOKES = 600
RINGS = 240

#: How many times the pattern repeats itself in half a turn.
_REPEATS: dict[str, int] = {"salt": 2, "graphite": 3, "quasi": 5, "glass": 1}
_GOLDEN = (1 + math.sqrt(5)) / 2
#: de Bruijn's shift of the five sets of lines: the pattern with a fivefold middle.
_SHIFT = 0.4
_SEED = 1912
_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5
#: A round grain's dot is ``1.029/width`` wide at half its height.
_ROUND = 1.0290

Atom = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """How the atoms lie, the wavelength of the rays, and how wide the grain is."""

    arrangement: Arrangement = "salt"
    wavelength_pm: float = COPPER_PM
    width_nm: float = 4.0

    def __post_init__(self) -> None:
        if self.arrangement not in get_args(Arrangement):
            raise ValueError("salt, graphite, quasi or glass")
        if not (LEAST_PM <= self.wavelength_pm <= MOST_PM or self.wavelength_pm == GREEN_PM):
            raise ValueError(f"X-rays of {LEAST_PM:g} to {MOST_PM:g} pm, or green light")
        if not LEAST_NM <= self.width_nm <= MOST_NM:
            raise ValueError(f"the grain is {LEAST_NM:g} to {MOST_NM:g} nm wide")


@dataclass(frozen=True)
class Spot:
    """A place on the film: its two coordinates in ``1/pm``, how far apart the rows are that
    make it, how far its ray is turned off the straight way, and how bright it is (1: all in step)."""

    x: float
    y: float
    rows_pm: float
    deflection_deg: float
    brightness: float


@dataclass(frozen=True)
class CrystalFigures:
    #: How many atoms (or columns of them) the grain has.
    count: int
    #: The longest wave that still makes a dot; none where no distance comes back regularly.
    longest_pm: float | None
    #: The first dot's distance from the middle, and how wide it is; none if the wave is too long.
    first_deg: float | None
    dot_deg: float | None


def rows(arrangement: Arrangement) -> tuple[float, ...]:
    """How far apart the rows are that make the strongest dots, from the widest on, in pm."""
    if arrangement == "salt":
        # (200), (220), (400), (420) of the cell.
        return tuple(CELL_PM / math.sqrt(n) for n in (4, 8, 16, 20))
    if arrangement == "graphite":
        # (10), (11), (20), (21) of the honeycomb.
        return tuple(1.5 * BOND_PM / math.sqrt(n) for n in (1, 3, 4, 7))
    if arrangement == "quasi":
        return tuple(EDGE_PM / 2 * _GOLDEN**n for n in (1, 0, -1))
    return ()


def ways(arrangement: Arrangement) -> tuple[float, ...]:
    """In which direction from the film's middle one of the dots of each of the :func:`rows` lies, in degrees."""
    if arrangement == "salt":
        return (0.0, 45.0, 0.0, math.degrees(math.atan2(1, 2)))
    if arrangement == "graphite":
        return (30.0, 0.0, 30.0, 30 - math.degrees(math.atan2(math.sqrt(3), 5)))
    return (18.0, 18.0, 18.0) if arrangement == "quasi" else ()


# ── the grain ────────────────────────────────────────────────────────────────


def _salt(radius: float) -> list[Atom]:
    apart = CELL_PM / 2
    n = math.floor(radius / apart)
    return [(i * apart, j * apart) for i in range(-n, n + 1) for j in range(-n, n + 1)]


def _graphite(radius: float) -> list[Atom]:
    """The honeycomb about the middle of one of its rings."""
    side = BOND_PM * math.sqrt(3)
    n = math.floor(radius / BOND_PM) + 2
    found = []
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            x, y = side * (i + j / 2), 1.5 * BOND_PM * j
            found += [(x, y + BOND_PM), (x, y - BOND_PM)]
    return found


def _quasi(radius: float) -> list[Atom]:
    """de Bruijn's way to a Penrose tiling: five sets of lines, evenly spaced; where two
    lines cross, one rhomb's four corners."""
    way = [(math.cos(2 * math.pi * j / 5), math.sin(2 * math.pi * j / 5)) for j in range(5)]
    n = math.floor(0.8 * radius / EDGE_PM) + 3
    found: dict[tuple[int, ...], Atom] = {}
    for j in range(5):
        for k in range(j + 1, 5):
            across = way[j][0] * way[k][1] - way[j][1] * way[k][0]
            for a in range(-n, n + 1):
                for b in range(-n, n + 1):
                    p, q = a - _SHIFT, b - _SHIFT
                    x = (p * way[k][1] - q * way[j][1]) / across
                    y = (q * way[j][0] - p * way[k][0]) / across
                    at = [math.ceil(x * e[0] + y * e[1] + _SHIFT) for e in way]
                    for at[j] in (a, a + 1):
                        for at[k] in (b, b + 1):
                            found[tuple(at)] = (
                                EDGE_PM * sum(c * e[0] for c, e in zip(at, way, strict=True)),
                                EDGE_PM * sum(c * e[1] for c, e in zip(at, way, strict=True)),
                            )
    return list(found.values())


def _draw(index: int) -> float:
    """Mulberry32's draw ``index`` (from 0), in [0, 1)."""
    state = (_SEED + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _glass(radius: float) -> list[Atom]:
    """As many atoms as salt has columns on the same area, put down one after another; one
    that would come too near to another is thrown again."""
    wanted = round(math.pi * (2 * radius / CELL_PM) ** 2)
    found: list[Atom] = []
    index = 0
    while len(found) < wanted:
        x, y = radius * (2 * _draw(index) - 1), radius * (2 * _draw(index + 1) - 1)
        index += 2
        if x * x + y * y <= radius * radius and all(
            (x - u) ** 2 + (y - v) ** 2 >= GLASS_PM * GLASS_PM for u, v in found
        ):
            found.append((x, y))
    return found


_BUILD = {"salt": _salt, "graphite": _graphite, "quasi": _quasi, "glass": _glass}


def atoms(setup: Setup) -> list[Atom]:
    """Where the grain's atoms (salt: its columns) lie, in pm from its middle."""
    radius = 500 * setup.width_nm
    # A little over the radius, so that rounding takes no atom from the edge.
    return [(x, y) for x, y in _BUILD[setup.arrangement](radius) if math.hypot(x, y) <= radius * (1 + 1e-9)]


# ── the waves ────────────────────────────────────────────────────────────────


def intensity(grain: list[Atom], x: float, y: float) -> float:
    """``|Σ exp(2πi·s·r)|²/N²`` at the place ``s = (x, y)`` in ``1/pm``: 1 where all are in step."""
    wave = sum(cmath.exp(2j * math.pi * (x * u + y * v)) for u, v in grain)
    return abs(wave) ** 2 / len(grain) ** 2


def pattern(setup: Setup) -> list[list[float]]:
    """The film: for each direction of half a turn, the brightness at each step outwards,
    from the middle to the rim, where the ray comes straight back. What repeats is computed once."""
    grain = atoms(setup)
    own = SPOKES // _REPEATS[setup.arrangement]
    step = 2 / setup.wavelength_pm / RINGS
    found = []
    for k in range(own):
        turn = math.pi * k / SPOKES
        x, y = step * math.cos(turn), step * math.sin(turn)
        found.append([intensity(grain, r * x, r * y) for r in range(RINGS + 1)])
    return [found[k % own] for k in range(SPOKES)]


def mean_profile(film: list[list[float]]) -> list[float]:
    """The mean brightness round the film's middle, step by step outwards: what a powder of
    such grains, lying every way in the plane, would show."""
    return [math.fsum(spoke[r] for spoke in film) / len(film) for r in range(RINGS + 1)]


def detector(film: list[list[float]], turned_deg: float, side: int) -> list[float]:
    """What a detector round the turned crystal sees: the brightness of the rays that leave
    by ``2θ`` to the left (``side`` 1) or to the right (−1), at the film's steps of ``sin θ``."""
    found = []
    for r in range(RINGS + 1):
        way = 90 + side * math.degrees(math.asin(r / RINGS)) - turned_deg
        found.append(film[math.floor(way * SPOKES / 180 + 0.5) % SPOKES][r])
    return found


def climb(grain: list[Atom], wavelength_pm: float, x: float, y: float) -> Spot:
    """The top of the dot at which the place ``(x, y)`` lies: from there always the way up, in
    steps that are halved when none leads higher. It stays on the film."""
    rim = 2 / wavelength_pm
    best = intensity(grain, x, y)
    step = rim / RINGS
    while step > 1e-6 * rim:
        around = [(x + step, y), (x - step, y), (x, y + step), (x, y - step)]
        tried = [(intensity(grain, u, v), u, v) for u, v in around if math.hypot(u, v) <= rim]
        top = max(tried, key=lambda one: one[0], default=(0.0, x, y))
        if top[0] > best:
            best, x, y = top
        else:
            step /= 2
    s = math.hypot(x, y)
    return Spot(x, y, 1 / s if s > 0 else math.inf, math.degrees(2 * math.asin(min(1.0, s / rim))), best)


# ── the angles ───────────────────────────────────────────────────────────────


def deflection_deg(rows_pm: float, wavelength_pm: float) -> float | None:
    """``2θ`` with ``2d·sin θ = λ``: how far off the straight way the ray leaves; none if the wave is longer than 2d."""
    if not (rows_pm > 0 and wavelength_pm > 0):
        raise ValueError("a distance and a wavelength above naught")
    sine = wavelength_pm / (2 * rows_pm)
    return math.degrees(2 * math.asin(sine)) if sine <= 1 else None


def longest_pm(arrangement: Arrangement) -> float | None:
    """The longest wave that still makes a dot: twice the widest distance of rows that come back. A
    pattern that never repeats has no widest one: ever fainter dots lie ever nearer to the middle."""
    return 2 * rows(arrangement)[0] if arrangement in ("salt", "graphite") else None


def dot_deg(rows_pm: float, wavelength_pm: float, width_nm: float) -> float | None:
    """How wide a round grain's dot is at half its height, as an angle: ``1.029·λ/(D·cos θ)``."""
    turned = deflection_deg(rows_pm, wavelength_pm)
    if turned is None or turned > 179:
        return None
    return math.degrees(_ROUND * wavelength_pm / (1000 * width_nm * math.cos(math.radians(turned / 2))))


def turn_deg(x: float, y: float, wavelength_pm: float) -> float:
    """How far the crystal has to be turned for the place ``(x, y)`` of its film to be met,
    by a ray that leaves to the left of the straight way: ``90° + θ − ψ``."""
    sine = min(1.0, math.hypot(x, y) * wavelength_pm / 2)
    return (90 + math.degrees(math.asin(sine) - math.atan2(y, x))) % 360


def ray(turned_deg: float, leaves_deg: float, wavelength_pm: float) -> tuple[float, float]:
    """The place of the crystal's film met by the ray that leaves at an angle (−180° to
    180°) when the crystal is turned: on Ewald's circle, in ``1/pm``."""
    s = 2 * math.sin(math.radians(leaves_deg / 2)) / wavelength_pm
    way = math.radians(90 + leaves_deg / 2 - turned_deg)
    return s * math.cos(way), s * math.sin(way)


def stack(count: int, phase: float) -> float:
    """So many rows one behind the other, each ``phase`` waves later than the last:
    ``(sin(πNp)/(N·sin(πp)))²``."""
    if count < 1:
        raise ValueError("a row or more")
    below = count * math.sin(math.pi * phase)
    return 1.0 if abs(below) < 1e-12 else (math.sin(math.pi * count * phase) / below) ** 2


def figures(setup: Setup) -> CrystalFigures:
    """What the page shows for a setup."""
    found = rows(setup.arrangement)
    seen = bool(found) and deflection_deg(found[0], setup.wavelength_pm) is not None
    return CrystalFigures(
        count=len(atoms(setup)),
        longest_pm=longest_pm(setup.arrangement),
        first_deg=deflection_deg(found[0], setup.wavelength_pm) if seen else None,
        dot_deg=dot_deg(found[0], setup.wavelength_pm, setup.width_nm) if seen else None,
    )
