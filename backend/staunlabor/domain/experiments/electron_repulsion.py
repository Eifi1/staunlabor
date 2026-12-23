"""Why water is bent (the page ``molecules``): the pairs of electrons round a central atom
drawn as points on a ball that push one another away, and the molecule's shape read off
where they come to rest.

**The model** (:class:`Shell`). Round the central atom stand 2 to 6 pairs of electrons:
``bonds`` pairs that hold another atom each, and ``lone`` pairs that hold none. Every pair is
a point on a ball of radius one, and any two push each other with ``w_i·w_j/r²`` along the
line between them, so together they have the energy ``U = Σ w_i·w_j/r_ij`` (:func:`energy`).
A bond weighs 1, a lone pair ``push``, 1 to 2.5. With all weights 1 this is the problem J. J.
Thomson posed in 1904 (Wikipedia, "Thomson problem", whose table of least energies the checks
hold it to). That lone pairs push harder than bonds, lone against lone the hardest, is the
rule chemists call VSEPR (Wikipedia, "VSEPR theory"; Tsuchida 1939, Sidgwick and Powell 1940,
Gillespie and Nyholm 1957); one weight a pair gives just that order, ``push²``, ``push``, 1.

**How it comes to rest** (:func:`step`, :func:`settle`). Each pair goes a small way where the
others push it, less the part that points off the ball, and is put back on the ball; again and
again until nothing pushes any more. This is steepest descent: it ends in the valley it
starts in, which need not be the deepest. :func:`deepest` starts from every way of putting
the lone pairs on the corners of the resting shape of equal pairs, a little off, and
takes the lowest end.

**The one number that is fitted.** :data:`PAGE_PUSH`, 1.25, is chosen so that water comes out
right (104.4° for a measured 104.48°). The same number gives ammonia 106.7° for a measured
106.67°, and that hardly depends on the law: with ``1/r⁶`` in place of ``1/r`` another push
fits water, and ammonia comes out at 106.8° (``law``). But it is a rule and no law: nitrogen
trifluoride (102.4°) would need a push of about 1.7 and hydrogen sulphide (92.1°) one of 2.3
(:func:`push_for`), the two flat bonds of sulphur tetrafluoride come out 22° too far apart,
and for xenon tetrafluoride the model's deepest valley has the two lone pairs side by side
where the real molecule is a flat square with the lone pairs opposite each other.

:data:`MEASURED` holds what was measured: the NIST Computational Chemistry Comparison and
Benchmark Database's experimental geometries, and Wikipedia for the shapes of chlorine
trifluoride and xenon difluoride, for which that database gives no angle.

**Left out.** What an electron is: a pair is a cloud and no point, and what keeps pairs apart
is above all Pauli's exclusion principle, less the electric push (Gillespie, after Wikipedia's
"VSEPR theory"). The atoms' sizes, the bonds' lengths, double bonds (counted as one pair, as
the rule does), and any difference between one element and another: water and hydrogen
sulphide are the same setting here. The steps are no seconds of a real molecule.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from itertools import combinations
from typing import Literal

Vec3 = tuple[float, float, float]
Shape = Literal[
    "line",
    "bent",
    "triangle",
    "t",
    "pyramid",
    "tetrahedron",
    "square",
    "seesaw",
    "tripod",
    "canopy",
    "bipyramid",
    "open",
    "octahedron",
]

MOST_PAIRS = 6
LEAST_BONDS = 2
MOST_LONE = 3
LEAST_PUSH, MOST_PUSH = 1.0, 2.5
#: How hard a lone pair pushes against a bond's 1: chosen so that water comes out right.
PAGE_PUSH = 1.25
MOST_SEED = 2**31 - 1

#: How far a pair goes in one step for a push of 1, and at most, in ball radii.
STEP = 0.1
MOST_MOVE = 0.2
#: At rest nothing is pushed along the ball any harder than this; a descent ends then, or after so many steps.
REST = 1e-9
MOST_STEPS = 20_000
#: Two valleys whose energies differ by less than the first are as deep as each other; one is
#: deeper than where the pairs lie if it is so by the second. At a push of 1.05 two different
#: valleys differ by a ten-thousandth.
SAME = 1e-9
DEEPER = 1e-6

_MASK = 0xFFFFFFFF
_STEP32 = 0x6D2B79F5
_HALF = math.sqrt(3) / 2
_CORNER = 1 / math.sqrt(3)

#: Where equal pairs come to rest: a line, a triangle, a tetrahedron, a double pyramid, an octahedron.
CORNERS: dict[int, tuple[Vec3, ...]] = {
    2: ((1.0, 0.0, 0.0), (-1.0, 0.0, 0.0)),
    3: ((1.0, 0.0, 0.0), (-0.5, _HALF, 0.0), (-0.5, -_HALF, 0.0)),
    4: (
        (_CORNER, _CORNER, _CORNER),
        (_CORNER, -_CORNER, -_CORNER),
        (-_CORNER, _CORNER, -_CORNER),
        (-_CORNER, -_CORNER, _CORNER),
    ),
    5: ((0.0, 0.0, 1.0), (0.0, 0.0, -1.0), (1.0, 0.0, 0.0), (-0.5, _HALF, 0.0), (-0.5, -_HALF, 0.0)),
    6: ((0.0, 0.0, 1.0), (0.0, 0.0, -1.0), (1.0, 0.0, 0.0), (-1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, -1.0, 0.0)),
}


@dataclass(frozen=True)
class Molecule:
    """A real molecule: its formula, its shape, and the smallest angle between two of its
    bonds as measured, degrees; None where the source gives none."""

    formula: str
    shape: Shape
    angle_deg: float | None


#: By (bonds, lone pairs): NIST's CCCBDB; the shapes of ClF₃ and XeF₂ after Wikipedia.
MEASURED: dict[tuple[int, int], tuple[Molecule, ...]] = {
    (2, 0): (Molecule("CO₂", "line", 180.0),),
    (2, 1): (Molecule("SO₂", "bent", 119.5),),
    (2, 2): (Molecule("H₂O", "bent", 104.48), Molecule("H₂S", "bent", 92.11)),
    (2, 3): (Molecule("XeF₂", "line", 180.0),),
    (3, 0): (Molecule("BF₃", "triangle", 120.0),),
    (3, 1): (Molecule("NH₃", "pyramid", 106.67), Molecule("NF₃", "pyramid", 102.37)),
    (3, 2): (Molecule("ClF₃", "t", None),),
    (4, 0): (Molecule("CH₄", "tetrahedron", 109.47),),
    (4, 1): (Molecule("SF₄", "seesaw", 87.81),),
    (4, 2): (Molecule("XeF₄", "square", 90.0),),
    (5, 0): (Molecule("PF₅", "bipyramid", 90.0),),
    (5, 1): (Molecule("BrF₅", "open", 84.8),),
    (6, 0): (Molecule("SF₆", "octahedron", 90.0),),
}
#: Water's dipole moment, debye (CCCBDB): how one-sided its charge is as measured.
WATER_DIPOLE_D = 1.857


@dataclass(frozen=True)
class Shell:
    """The pairs round the central atom: those that hold an atom, those that hold none, and
    how hard one of the latter pushes against a bond's 1."""

    bonds: int = 2
    lone: int = 2
    push: float = PAGE_PUSH

    def __post_init__(self) -> None:
        if not (isinstance(self.bonds, int) and LEAST_BONDS <= self.bonds <= MOST_PAIRS):
            raise ValueError(f"the bonds are {LEAST_BONDS} to {MOST_PAIRS}")
        if not (isinstance(self.lone, int) and 0 <= self.lone <= MOST_LONE):
            raise ValueError(f"the lone pairs are 0 to {MOST_LONE}")
        if self.bonds + self.lone > MOST_PAIRS:
            raise ValueError(f"bonds and lone pairs are at most {MOST_PAIRS} together")
        if not (math.isfinite(self.push) and LEAST_PUSH <= self.push <= MOST_PUSH):
            raise ValueError(f"the push of a lone pair is {LEAST_PUSH:g} to {MOST_PUSH:g}")


def weights(shell: Shell) -> list[float]:
    """The pairs' weights, the bonds first."""
    return [1.0] * shell.bonds + [shell.push] * shell.lone


def _dot(a: Vec3, b: Vec3) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _unit(x: float, y: float, z: float) -> Vec3:
    size = math.sqrt(x * x + y * y + z * z)
    return (x / size, y / size, z / size)


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP32) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def thrown(pairs: int, seed: int) -> list[Vec3]:
    """``pairs`` places on the ball at random, every direction as likely as any other: a
    point is drawn in the cube until it lies in the ball, and then moved out to its surface."""
    if not (isinstance(seed, int) and 0 <= seed <= MOST_SEED):
        raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")
    if not 1 <= pairs <= MOST_PAIRS:
        raise ValueError(f"so many pairs cannot be thrown: 1 to {MOST_PAIRS}")
    draw = _draws(seed)
    places: list[Vec3] = []
    while len(places) < pairs:
        x, y, z = (2 * next(draw) - 1 for _ in range(3))
        if 0.01 < x * x + y * y + z * z <= 1:
            places.append(_unit(x, y, z))
    return places


def energy(places: Sequence[Vec3], weighed: Sequence[float], law: int = 1) -> float:
    """``Σ w_i·w_j/r_ij^law`` over all pairs of points."""
    return sum(
        weighed[i] * weighed[j] / math.dist(places[i], places[j]) ** law for i in range(len(places)) for j in range(i)
    )


def pushes(places: Sequence[Vec3], weighed: Sequence[float], law: int = 1) -> list[Vec3]:
    """What the others push each pair with along the ball, the part that points off it left out."""
    total = [[0.0, 0.0, 0.0] for _ in places]
    for i, a in enumerate(places):
        for j in range(i):
            b = places[j]
            x, y, z = a[0] - b[0], a[1] - b[1], a[2] - b[2]
            square = x * x + y * y + z * z
            # Two pairs in one place push in no direction; they never lie there but for a rounding.
            square = max(square, 1e-12)
            r = math.sqrt(square)
            f = weighed[i] * weighed[j] / (square * r)
            if law != 1:
                f *= law / r ** (law - 1)
            for own, sign in ((total[i], 1.0), (total[j], -1.0)):
                own[0] += sign * f * x
                own[1] += sign * f * y
                own[2] += sign * f * z
    along: list[Vec3] = []
    for (x, y, z), p in zip(total, places, strict=True):
        off = x * p[0] + y * p[1] + z * p[2]
        along.append((x - off * p[0], y - off * p[1], z - off * p[2]))
    return along


def step(places: Sequence[Vec3], weighed: Sequence[float], law: int = 1) -> tuple[list[Vec3], float]:
    """Every pair a small way where it is pushed, and how hard the hardest was."""
    after: list[Vec3] = []
    hardest = 0.0
    way = STEP / (law * law)
    for p, f in zip(places, pushes(places, weighed, law), strict=True):
        size = math.sqrt(_dot(f, f))
        hardest = max(hardest, size)
        go = way if way * size <= MOST_MOVE else MOST_MOVE / size
        after.append(_unit(p[0] + go * f[0], p[1] + go * f[1], p[2] + go * f[2]))
    return after, hardest


def settle(places: Sequence[Vec3], weighed: Sequence[float], law: int = 1) -> tuple[list[Vec3], int]:
    """The places where nothing pushes any more, reached from these, and the steps it took."""
    now = list(places)
    for k in range(MOST_STEPS):
        now, hardest = step(now, weighed, law)
        if hardest < REST:
            return now, k + 1
    return now, MOST_STEPS


def _starts(shell: Shell) -> list[list[Vec3]]:
    """Every way of putting the lone pairs on the corners of the shape of equal pairs that
    differs in energy, each a little off, so that no descent stays on a ridge by symmetry."""
    pairs = shell.bonds + shell.lone
    corners = CORNERS[pairs]
    nudge = thrown(pairs, 1)
    weighed = weights(shell)
    starts: list[list[Vec3]] = []
    seen: set[int] = set()
    for chosen in combinations(range(pairs), shell.lone):
        order = [i for i in range(pairs) if i not in chosen] + list(chosen)
        places = [corners[i] for i in order]
        mark = round(1e6 * energy(places, weighed))
        if mark in seen:
            continue
        seen.add(mark)
        starts.append(
            [_unit(*(c + 0.05 * n for c, n in zip(p, off, strict=True))) for p, off in zip(places, nudge, strict=True)]
        )
    return starts


def valleys(shell: Shell, law: int = 1) -> list[tuple[float, list[Vec3]]]:
    """Where the descents from all starts end, with their energies."""
    weighed = weights(shell)
    ends = [settle(start, weighed, law)[0] for start in _starts(shell)]
    return [(energy(end, weighed, law), end) for end in ends]


def deepest(shell: Shell, law: int = 1) -> list[Vec3]:
    """The places with the least energy; of two as deep but for a rounding, the first."""
    found = valleys(shell, law)
    least = min(u for u, _ in found)
    return next(places for u, places in found if u <= least + SAME)


def bond_angles(places: Sequence[Vec3], bonds: int) -> list[float]:
    """The angles between any two bonds, degrees, the smallest first."""
    return sorted(
        math.degrees(math.acos(max(-1.0, min(1.0, _dot(places[i], places[j]))))) for i in range(bonds) for j in range(i)
    )


def one_sided(places: Sequence[Vec3], bonds: int) -> float:
    """The length of the bonds' sum as arrows, in bonds, to a ten-millionth: naught where they cancel."""
    x, y, z = (sum(p[k] for p in places[:bonds]) for k in range(3))
    return math.floor(math.sqrt(x * x + y * y + z * z) * 1e7 + 0.5) / 1e7


def _flat(places: Sequence[Vec3]) -> bool:
    """Whether three arrows from the middle lie in one plane."""
    a, b, c = places[:3]
    cross = (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    return abs(_dot(cross, c)) < 1e-3


def shape(places: Sequence[Vec3], bonds: int) -> Shape:
    """What the atoms look like, the lone pairs left out: read off the angles between the bonds."""
    angles = bond_angles(places, bonds)
    least, most = angles[0], angles[-1]
    if bonds == 2:
        return "line" if most > 179.9 else "bent"
    if bonds == 3:
        if not _flat(places):
            return "pyramid"
        return "triangle" if most - least < 0.1 else "t"
    if bonds == 4:
        return _shape_of_four(angles)
    if bonds == 5:
        return "bipyramid" if angles[-2] < 121 else "open"
    return "octahedron"


def _shape_of_four(angles: Sequence[float]) -> Shape:
    """Four bonds' shape from their six angles, the smallest first."""
    if angles[-1] - angles[0] < 0.1:
        return "tetrahedron"
    if angles[-2] > 179.9:
        return "square"
    if angles[3] > 100:
        return "tripod"
    return "seesaw" if angles[-1] - angles[-2] > 1 else "canopy"


@dataclass(frozen=True)
class Look:
    """A molecule at rest: its shape, the angles between its bonds, how one-sided it is, its
    energy, and whether a deeper valley than this one exists."""

    shape: Shape
    angles_deg: list[float]
    one_sided: float
    energy: float
    deeper: bool


def look(shell: Shell, places: Sequence[Vec3]) -> Look:
    """What is read off the pairs where they lie."""
    if len(places) != shell.bonds + shell.lone:
        raise ValueError("there is one place for every pair")
    now = energy(places, weights(shell))
    return Look(
        shape(places, shell.bonds),
        bond_angles(places, shell.bonds),
        one_sided(places, shell.bonds),
        now,
        min(u for u, _ in valleys(shell)) < now - DEEPER,
    )


def angle_deg(shell: Shell, law: int = 1) -> float:
    """The smallest angle between two bonds in the deepest valley."""
    return bond_angles(deepest(shell, law), shell.bonds)[0]


def push_for(bonds: int, lone: int, angle: float, law: int = 1) -> float:
    """How hard a lone pair would have to push for this angle between the bonds, by halving;
    for two to three bonds with one or two lone pairs, where the angle falls as the push grows."""
    if not (bonds + lone <= 4 and lone >= 1):
        raise ValueError("this is asked of at most four pairs with a lone one among them")
    low, high = LEAST_PUSH, MOST_PUSH
    if not angle_deg(Shell(bonds, lone, high), law) <= angle <= angle_deg(Shell(bonds, lone, low), law):
        raise ValueError("no push from the slider's range gives this angle")
    for _ in range(40):
        middle = (low + high) / 2
        if angle_deg(Shell(bonds, lone, middle), law) > angle:
            low = middle
        else:
            high = middle
    return (low + high) / 2
