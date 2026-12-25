"""Sulphur makes the tyre (the page ``vulcanise``): how few bridges between its long molecules turn sticky raw rubber
into one elastic piece, and how many more make it stiff and short of stretch.

Raw rubber is long chains of isoprene lying through one another. Heated with sulphur it gets bridges of sulphur from
chain to chain (Wikipedia, "Vulcanization"). The page asks what each bridge is worth, and counts.

**One piece** (:func:`share`). ``b`` bridges for each chain are thrown at random between chains of one length: a random
graph, the chains its nodes, the bridges its edges, ``2b`` bridge ends on a chain on average. Below half a bridge a
chain there are only small clusters; from there on one of them holds the share ``P = 1 − e^(−2bP)`` of all chains
(Wikipedia, "Giant component"). The equation is solved by halving.

**Loops** (:func:`loops`). A bridge between two pieces only joins them; one inside the great piece closes a loop, and
only loops can hold a pull. Their number is the graph's cyclomatic number, bridges less chains plus one (Wikipedia,
"Cyclomatic number"): of the bridges a share ``1 − (1 − P)²`` lies in the great piece, of the chains ``P``, so there are
``ξ = b·(1 − (1 − P)²) − P`` loops a chain (derived).

**Stiffness** (:func:`stiffness_pa`). Each loop is counted as two springy sections of chain, each adding ``kT``:
``G = 2ξ·ρRT/M``. Where nearly all chains hang together that is ``2(b − 1)·ρRT/M``, the count L. A. Wood used for his
measurements (J. Res. NBS 80A, 451, 1976: "(2X/N − 2)"), whose measured rise is 6.7 % steeper. Between half a bridge and
some three a chain the two differ: Wood set the start of the net at one bridge a chain. That two sections go with each
loop also there is the page's own simplification.

**The limit of stretch** (:func:`limit`). Between two bridges lie ``n`` isoprene units, 2.2 of them to one stiff link
(Wikipedia, "Rubber elasticity"); a coil of ``n/2.2`` links pulled straight is ``√(n/2.2)`` times as long as it was across.

**The strip** (:func:`stretch`). A kilogram hangs on a square centimetre of it: ``mg/A = G·(λ − 1/λ²)`` (the same article),
solved by halving, and stopped at the limit. **The sulphur** (:func:`sulphur_g`): so many atoms in every bridge.

**The picture** (:func:`net`, :func:`cluster`). Forty wandering lines in a flat box, seeded (Mulberry32); a bridge is
put at one of their crossings, drawn at random. Its pieces are counted, not reckoned.

**The rubber** is Wood's: 193 kg/mol (from his "7.14 (fp − 0.31)" bridges a molecule), 1/1.1074 g/cm³, 25 °C.

**What it leaves out.** What raw rubber resists with for a while without any net (Wood found 0.27 MPa at the start of
the net); chains of unequal length; bridges within a chain, dangling ends and tangles as such; crystals, in the cold and
on stretching; tearing; the soot, the cords and the steel of a tyre; time and heat of the vulcanising; oxygen.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

GAS_J_MOL_K = 8.314462618
G0 = 9.80665
#: Wood's room, 298.15 K, and his rubber's density, 1/1.1074 g/cm³.
ROOM_K = 298.15
DENSITY_KG_M3 = 903.0
#: One isoprene unit, C₅H₈, and one sulphur atom, g/mol.
UNIT_G_MOL = 68.12
SULPHUR_G_MOL = 32.06
#: Isoprene units in one stiff link.
UNITS_A_LINK = 2.2
#: The strip: a kilogram on a square centimetre.
LOAD_PA = G0 / 1e-4

MOST_BRIDGES = 200.0
LEAST_MASS = 100.0
MOST_MASS = 1000.0
MOST_ATOMS = 8.0
HALVINGS = 80

#: The picture: its box, its chains, their steps, and the bridges it can show, three for each chain.
BOX_W = 100.0
BOX_H = 60.0
CHAINS = 40
STEPS = 40
STEP = 2.6
TURN = 1.7
SEED = 7
DRAWN = 120

#: Wood's rubber: bridges a molecule (his table 1, 1 to 5 parts of peroxide), and how far its stiffness had risen
#: since the start of the net, MPa, by the line through his measurements, 0.1766·(fp − 0.45).
MEASURED: tuple[tuple[float, float], ...] = (
    (4.93, 0.0971),
    (12.1, 0.2737),
    (19.2, 0.4503),
    (26.3, 0.6269),
    (33.5, 0.8035),
)
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Rubber:
    #: b: bridges for each chain, on average.
    bridges: float = 0.0
    #: M: a chain's mass, kg/mol.
    mass_kg_mol: float = 193.0
    #: Sulphur atoms in one bridge.
    atoms: float = 4.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.bridges) and 0 <= self.bridges <= MOST_BRIDGES):
            raise ValueError("0 to 200 bridges a chain")
        if not (math.isfinite(self.mass_kg_mol) and LEAST_MASS <= self.mass_kg_mol <= MOST_MASS):
            raise ValueError("a chain weighs 100 to 1000 kg/mol")
        if not (math.isfinite(self.atoms) and 1 <= self.atoms <= MOST_ATOMS):
            raise ValueError("a bridge has 1 to 8 sulphur atoms")


def share(bridges: float) -> float:
    """``P = 1 − e^(−2bP)``: the share of the chains in the one great piece; naught up to half a bridge a chain."""
    if bridges <= 0.5:
        return 0.0
    # The root above naught: at the curve's greatest height over the diagonal the difference is still positive.
    low, high = math.log(2 * bridges) / (2 * bridges), 1.0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if -math.expm1(-2 * bridges * mid) > mid:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def loops(bridges: float) -> float:
    """``ξ = b·(1 − (1 − P)²) − P``: the independent loops of the great piece, for each chain there is."""
    p = share(bridges)
    # The difference of two nearly equal numbers just above the start; it is never below naught.
    return max(0.0, bridges * p * (2 - p) - p)


def stiffness_pa(rubber: Rubber) -> float:
    """``G = 2ξ·ρRT/M``: the shear modulus the bridges give."""
    chains = DENSITY_KG_M3 / rubber.mass_kg_mol
    return 2 * loops(rubber.bridges) * chains * GAS_J_MOL_K * ROOM_K


def units_between(rubber: Rubber) -> float | None:
    """``n = N/(2b)``: isoprene units from bridge to bridge along a chain; None without a bridge."""
    if rubber.bridges == 0:
        return None
    return 1000 * rubber.mass_kg_mol / UNIT_G_MOL / (2 * rubber.bridges)


def limit(rubber: Rubber) -> float | None:
    """``√(n/2.2)``: how many times its length the net can be stretched until its sections are straight; None where
    there is no net."""
    units = units_between(rubber)
    return None if units is None or rubber.bridges <= 0.5 else math.sqrt(units / UNITS_A_LINK)


def stretch(rubber: Rubber) -> float | None:
    """How many times its length the strip has with the kilogram on it, at most the limit; None where it flows."""
    most, stiff = limit(rubber), stiffness_pa(rubber)
    if most is None or stiff == 0:
        return None
    pull = LOAD_PA / stiff
    if most - 1 / most**2 <= pull:
        return most
    low, high = 1.0, most
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if mid - 1 / mid**2 < pull:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def sulphur_g(rubber: Rubber) -> float:
    """The sulphur in the bridges, g for each kilogram of rubber."""
    return rubber.bridges * rubber.atoms * SULPHUR_G_MOL / rubber.mass_kg_mol


# ── the picture ──────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Net:
    #: Every chain's points, x and y in the box.
    chains: tuple[tuple[tuple[float, float], ...], ...]
    #: The bridges in the order they come: the two chains, and where they cross.
    bridges: tuple[tuple[int, int, float, float], ...]


@dataclass(frozen=True)
class Cluster:
    #: The chains of the largest piece.
    members: tuple[int, ...]
    #: The bridges, by their place in the order, that closed a loop: their two chains hung together already.
    closing: tuple[int, ...]


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def _wander(draw: Callable[[], float]) -> tuple[tuple[float, float], ...]:
    """One chain: steps of one length, each turned a little from the last, thrown back at the box's walls."""
    x, y, heading = draw() * BOX_W, draw() * BOX_H, draw() * 2 * math.pi
    points = [(x, y)]
    for _ in range(STEPS):
        heading += (draw() - 0.5) * TURN
        if not 0 <= x + STEP * math.cos(heading) <= BOX_W:
            heading = math.pi - heading
        if not 0 <= y + STEP * math.sin(heading) <= BOX_H:
            heading = -heading
        x, y = x + STEP * math.cos(heading), y + STEP * math.sin(heading)
        points.append((x, y))
    return tuple(points)


Point = tuple[float, float]


def _crossing(a: Point, b: Point, c: Point, d: Point) -> Point | None:
    """Where the stretch from a to b crosses the one from c to d."""
    ux, uy, vx, vy = b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]
    across = ux * vy - uy * vx
    if across == 0:
        return None
    s = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / across
    t = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / across
    return (a[0] + s * ux, a[1] + s * uy) if 0 <= s < 1 and 0 <= t < 1 else None


def net() -> Net:
    """The picture's chains, and its bridges at crossings of two chains drawn at random."""
    draw = _mulberry(SEED)
    chains = tuple(_wander(draw) for _ in range(CHAINS))
    found: list[tuple[int, int, float, float]] = []
    for i, one in enumerate(chains):
        for j in range(i + 1, CHAINS):
            other = chains[j]
            for k in range(STEPS):
                for m in range(STEPS):
                    # Two steps can only meet where they start within two steps of each other.
                    if abs(one[k][0] - other[m][0]) > 2 * STEP or abs(one[k][1] - other[m][1]) > 2 * STEP:
                        continue
                    at = _crossing(one[k], one[k + 1], other[m], other[m + 1])
                    if at is not None:
                        found.append((i, j, *at))
    for k in range(DRAWN):
        pick = k + math.floor(draw() * (len(found) - k))
        found[k], found[pick] = found[pick], found[k]
    return Net(chains, tuple(found[:DRAWN]))


def cluster(drawn: Net, count: int) -> Cluster:
    """The largest piece once the first ``count`` bridges are in, the one of the first chain among equals."""
    if isinstance(count, bool) or not isinstance(count, int) or not 0 <= count <= DRAWN:
        raise ValueError("the picture has 0 to 120 bridges")
    piece = list(range(CHAINS))
    closing: list[int] = []
    for k, (i, j, _, _) in enumerate(drawn.bridges[:count]):
        keep, gone = piece[i], piece[j]
        if keep == gone:
            closing.append(k)
        piece = [keep if of == gone else of for of in piece]
    sizes = [piece.count(of) for of in piece]
    largest = piece[sizes.index(max(sizes))]
    return Cluster(tuple(i for i, of in enumerate(piece) if of == largest), tuple(closing))


# ── the page ─────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class RubberFigures:
    #: P: the share of the chains in the one great piece.
    share: float
    #: ξ: loops for each chain, and the share of the bridges that close one.
    loops: float
    closing: float
    #: G, Pa.
    stiffness_pa: float
    #: Isoprene units from bridge to bridge.
    units: float | None
    #: Times its length: the most, and with the kilogram on the strip.
    limit: float | None
    stretch: float | None
    #: Sulphur in the bridges, g a kilogram.
    sulphur_g: float


def figures(rubber: Rubber) -> RubberFigures:
    """The page's numbers for one rubber."""
    held = loops(rubber.bridges)
    return RubberFigures(
        share=share(rubber.bridges),
        loops=held,
        closing=held / rubber.bridges if rubber.bridges > 0 else 0.0,
        stiffness_pa=stiffness_pa(rubber),
        units=units_between(rubber),
        limit=limit(rubber),
        stretch=stretch(rubber),
        sulphur_g=sulphur_g(rubber),
    )
