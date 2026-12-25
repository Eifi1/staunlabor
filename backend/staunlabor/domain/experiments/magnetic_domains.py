"""Iron's hidden magnets (the magnetic domains): a nail cut into small regions,
each fully magnetic all the time, one way or the other; a coil's field turns
them over in jerks, and after the field some stay turned.

The exhibit is a nail in a coil. Iron needs no field to be magnetic: it is
divided into regions, the domains, "around 10⁻⁴ - 10⁻⁶ m" across in most
materials (Wikipedia, "Magnetic domain"), and within each the atoms' magnets
all point one way. In a nail that pulls at nothing the regions point different
ways and cancel. Magnetising it makes no magnetism; it turns regions round.

**The model** is Sethna, Dahmen and Myers's "caricature of a magnetic material"
("Crackling noise", Nature 410, 242, 2001, arXiv:cond-mat/0102091), the
random-field Ising model without heat: a grid of domains ``S_i``, each with its
north pole one way (+1) or the other (−1). On domain ``i`` press the coil's
field ``H``, its neighbours, ``J`` each, and the dirt and the shapes of its
surroundings, a field ``h_i`` of its own, drawn once from a normal distribution
of standard deviation ``R``: ``H + J·Σ S_j + h_i``. They take a cube of domains
with six neighbours; here it is a flat strip, 24 by 72, with four (two or three
at the nail's edges), so their three-dimensional critical disorder, 2.16 J, does
not hold here and is not used.

**The grip** ``K`` is this exhibit's addition (:attr:`Nail.grip`): a domain
turns only when the pressure against it exceeds ``K``, up when
``H + J·Σ S_j + h_i ≥ K``, down when it is ``≤ −K``. It stands for what makes
steel hard and pure iron soft: walls that "become 'pinned' to defects in the
crystal lattice" (Wikipedia, "Magnetic domain"). On a sweep from one full
magnetisation to the other every turn comes exactly ``K`` later than without
grip, in the same order and the same jumps: the loop's half width grows by
``K`` and its jumps stay as they are (derived).

**The field turned slowly** (:func:`drive`). The field goes to where the next
domain gives way; that one turns, presses on its neighbours, some of them turn
too, until all is quiet: one jump. Then the field moves on. Because every
neighbour presses the same way, the order in which they turn does not matter
(the "no passing" rule: Sethna et al., Phys. Rev. Lett. 70, 3347, 1993), and a
field that goes back and comes again to its highest value finds the nail exactly
as it left it, domain by domain, the return-point memory of the same paper. That
holds only while the detour stays within the range already travelled: a new nail
taken from 0 to 1, back to −1 and to 1 again is another nail.

**A blow** (:func:`struck`). A hammer shakes the walls loose; the model shakes
every domain once with a random field of standard deviation ``BLOW``, lets the
nail settle under it, takes it away and lets it settle again. Assumed: the
strength is chosen, no source gives it. **Heating** (:func:`heated`): above the
Curie point there are no domains; cooled again, each comes back either way at
random (assumed: evenly) and then settles in the field there is.

**The full magnetisation** (:data:`FULL_T`): 217.6 J/(T·kg) at room temperature
(Crangle and Goodman, Proc. R. Soc. A 321, 477, 1971) times iron's
7874 kg/m³ (Wikipedia, "Iron") times ``μ₀``, 2.15 T. Every domain has it all the
time; the nail has it times the mean of the ``S_i``.

**What it leaves out.** The field and the forces are numbers in units of the
model (``J`` = 1 as the page starts), not amperes a metre. The nail's own field,
which pushes back along a short nail and is the reason there are domains at
all: here a nail without a field could be a single domain. Directions other
than two: iron's crystal has several easy axes, and a strong field also turns
the magnetism inside a domain. Walls that slide: here a whole region turns or
stays. Heat's own shaking, eddy currents, and time: a jump has a size, no length.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The mass magnetisation of iron full at room temperature, J/(T·kg) (Crangle, Goodman 1971).
FULL_J_T_KG = 217.6
#: Iron's density, kg/m³, and the magnetic constant, T·m/A.
DENSITY_KG_M3 = 7874.0
MU0 = 4e-7 * math.pi
#: μ₀·M: what every domain has all the time, tesla.
FULL_T = MU0 * FULL_J_T_KG * DENSITY_KG_M3

#: How hard a blow shakes the domains: the standard deviation of its random field.
BLOW = 2.0
#: The most domains along and across a nail.
MOST_SIDE = 120
#: A field beyond every pressure the model allows: drives the nail full.
FAR = 1e6

_MASK = 0xFFFFFFFF

#: The regions, row by row: +1 along the coil's field, −1 against it.
Regions = tuple[int, ...]


@dataclass(frozen=True)
class Nail:
    #: Domains across and along the nail.
    rows: int = 24
    cols: int = 72
    #: R: the spread of the domains' own fields.
    spread: float = 2.0
    #: J: how hard a neighbour presses.
    coupling: float = 1.0
    #: K: the pressure a domain withstands before it turns.
    grip: float = 0.0
    #: Which nail: the seed of the domains' own fields.
    seed: int = 436

    def __post_init__(self) -> None:
        for side in (self.rows, self.cols):
            if isinstance(side, bool) or not isinstance(side, int) or not 1 <= side <= MOST_SIDE:
                raise ValueError(f"a nail is 1 to {MOST_SIDE} domains long and wide")
        if not (math.isfinite(self.spread) and 0 <= self.spread <= 10):
            raise ValueError("the domains' own fields spread by 0 to 10")
        if not (math.isfinite(self.coupling) and 0 <= self.coupling <= 10):
            raise ValueError("a neighbour presses with 0 to 10")
        if not (math.isfinite(self.grip) and 0 <= self.grip <= 10):
            raise ValueError("the grip is 0 to 10")
        _seeded(self.seed)


@dataclass(frozen=True)
class Jump:
    """One jump: the field it came at, and how many domains turned together."""

    field: float
    size: int


@dataclass(frozen=True)
class Loop:
    """What a sweep from full to full and back shows."""

    #: The magnetisation left at no field after a full one.
    remanence: float
    #: Half the loop's width where the magnetisation goes through naught.
    coercivity: float
    #: The jumps on the way up, and the largest of them.
    jumps: int
    largest: int
    #: The way up and the way down: the field and the magnetisation after each jump.
    up: tuple[tuple[float, float], ...]
    down: tuple[tuple[float, float], ...]


def _seeded(seed: int) -> None:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 4294967295")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32's uniforms on [0, 1), the browser's own bits."""
    a = seed & _MASK
    while True:
        a = (a + 0x6D2B79F5) & _MASK
        t = ((a ^ (a >> 15)) * (a | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def _normals(seed: int) -> Iterator[float]:
    """Standard normals by Marsaglia's polar method, both of a pair in turn."""
    draws = _draws(seed)
    while True:
        u = 2 * next(draws) - 1
        v = 2 * next(draws) - 1
        q = u * u + v * v
        if 0 < q < 1:
            f = math.sqrt(-2 * math.log(q) / q)
            yield u * f
            yield v * f


def own_fields(nail: Nail) -> tuple[float, ...]:
    """h: the field of its own each domain sits in, fixed for this nail."""
    normals = _normals(nail.seed)
    return tuple(nail.spread * next(normals) for _ in range(nail.rows * nail.cols))


def _neighbours(nail: Nail, i: int) -> list[int]:
    row, col = divmod(i, nail.cols)
    out = []
    if row > 0:
        out.append(i - nail.cols)
    if row < nail.rows - 1:
        out.append(i + nail.cols)
    if col > 0:
        out.append(i - 1)
    if col < nail.cols - 1:
        out.append(i + 1)
    return out


def _gives_at(nail: Nail, own: tuple[float, ...], regions: list[int], i: int) -> float:
    """The coil's field at which domain ``i`` turns over: from this up if it
    points against the field, from this down if it points along it."""
    push = nail.coupling * sum(regions[j] for j in _neighbours(nail, i)) + own[i]
    return (nail.grip if regions[i] < 0 else -nail.grip) - push


def _topple(nail: Nail, own: tuple[float, ...], regions: list[int], first: int, field: float) -> list[int]:
    """Domain ``first`` turns, and with it all it topples at this field: which."""
    was = regions[first]
    regions[first] = -was
    turned = [first]
    for i in turned:
        for j in _neighbours(nail, i):
            if regions[j] != was:
                continue
            at = _gives_at(nail, own, regions, j)
            if (at <= field) if was < 0 else (at >= field):
                regions[j] = -was
                turned.append(j)
    return turned


def _checked(nail: Nail, regions: Regions) -> list[int]:
    if len(regions) != nail.rows * nail.cols or any(s not in (-1, 1) for s in regions):
        raise ValueError("every domain of the nail points one way (1) or the other (-1)")
    return list(regions)


def drive(
    nail: Nail, own: tuple[float, ...], regions: Regions, start: float, field: float
) -> tuple[Regions, tuple[Jump, ...]]:
    """The coil's field brought slowly from ``start``, where the nail is at
    rest, to ``field``: the domains then, and the jumps in turn, each at the
    field at which it broke loose."""
    if not (math.isfinite(start) and math.isfinite(field)):
        raise ValueError("the field is a finite number")
    now = _checked(nail, regions)
    if field == start:
        return regions, ()
    was = -1 if field > start else 1
    # From here on, turned upside down on the way down: the next is always the least.
    gives = {i: -was * _gives_at(nail, own, now, i) for i, s in enumerate(now) if s == was}
    jumps: list[Jump] = []
    while gives:
        first = min(gives, key=gives.__getitem__)
        if gives[first] > -was * field:
            break
        at = -was * gives[first]
        turned = _topple(nail, own, now, first, at)
        jumps.append(Jump(at, len(turned)))
        for i in turned:
            del gives[i]
        for i in turned:
            for j in _neighbours(nail, i):
                if now[j] == was:
                    gives[j] = -was * _gives_at(nail, own, now, j)
    return tuple(now), tuple(jumps)


def _settled(nail: Nail, own: tuple[float, ...], regions: list[int], field: float) -> list[int]:
    """The domains brought to rest at ``field`` from any state: row by row, each
    that is pressed over turns, again and again until none is. Every turn
    lowers the energy, so it comes to an end."""
    moved = True
    while moved:
        moved = False
        for i, s in enumerate(regions):
            at = _gives_at(nail, own, regions, i)
            if (at < field) if s < 0 else (at > field):
                regions[i] = -s
                moved = True
    return regions


def magnetisation(regions: Regions) -> float:
    """The mean of the domains: 1 all along the field, −1 all against, 0 cancelled."""
    return sum(regions) / len(regions)


def heated(nail: Nail, own: tuple[float, ...], field: float, seed: int) -> Regions:
    """The nail heated through its Curie point and cooled in ``field``: every
    domain back either way, evenly at random, and settled."""
    _seeded(seed)
    draws = _draws(seed)
    return tuple(_settled(nail, own, [1 if next(draws) < 0.5 else -1 for _ in own], field))


def struck(nail: Nail, own: tuple[float, ...], regions: Regions, field: float, seed: int) -> Regions:
    """The nail after a blow in ``field``: shaken by a random field on every
    domain, settled, the shaking gone, settled again."""
    _seeded(seed)
    normals = _normals(seed)
    shaken = tuple(h + BLOW * next(normals) for h in own)
    now = _settled(nail, shaken, _checked(nail, regions), field)
    return tuple(_settled(nail, own, now, field))


def _crossing(count: int, jumps: tuple[Jump, ...]) -> float:
    """The field at which half the domains have turned."""
    turned = 0
    for jump in jumps:
        turned += jump.size
        if 2 * turned >= count:
            return jump.field
    raise ValueError("the sweep did not turn the nail over")


def _branch(count: int, jumps: tuple[Jump, ...], way: int) -> tuple[tuple[float, float], ...]:
    """The magnetisation after each jump of a sweep that starts full against ``way``."""
    out, turned = [], 0
    for jump in jumps:
        turned += jump.size
        out.append((jump.field, way * (2 * turned / count - 1)))
    return tuple(out)


def loop(nail: Nail) -> Loop:
    """The nail swept from full to full and back: what it keeps, how wide its
    loop is and how it crackles on the way up."""
    own = own_fields(nail)
    count = len(own)
    rest, back = drive(nail, own, (1,) * count, FAR, 0.0)
    down, further = drive(nail, own, rest, 0.0, -FAR)
    _, jumps = drive(nail, own, down, -FAR, FAR)
    return Loop(
        remanence=magnetisation(rest),
        coercivity=(_crossing(count, jumps) - _crossing(count, back + further)) / 2,
        jumps=len(jumps),
        largest=max(jump.size for jump in jumps),
        up=_branch(count, jumps, 1),
        down=_branch(count, back + further, -1),
    )
