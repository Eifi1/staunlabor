"""Same formula, another shape (the page ``isomers``): how many molecules can be built from
``n`` carbon atoms and the ``2n + 2`` hydrogen atoms that go with them.

A carbon atom has four arms, a hydrogen atom one. Without rings the carbon atoms then form a
tree in which no atom has more than four neighbours, and hydrogen sits on every arm left
over. Two drawings are the same molecule when the same atoms hold each other, however the
drawing is bent or turned.

**The skeleton** (:data:`Skeleton`): for every carbon atom the one it was joined to, the
first to none. **Its name** (:func:`code`): the ends are taken off, round by round, until one
or two atoms are left, the centre Jordan and Cayley counted trees by; from there every branch
is written as a pair of brackets round its own branches, sorted. Two skeletons are the same
exactly when their names are.

**Counted twice.** :func:`grown` hangs one more atom on every free arm of every skeleton and
strikes out what has the same name. :func:`count` builds nothing: Pólya's way of counting
gives the planted trees by a recursion, and Otter's and Harary and Norman's rule makes the
molecules of them, ``a = p − q + s``: skeletons with one atom marked, less those with one
bond marked, plus those whose marked bond has the same on both sides (OEIS A000602, whose
generating function is written so).

**What the shape does.** :data:`KNOWN` has the forty molecules up to eight carbon atoms under
their systematic names, and for the 37 from four on how far each boils under its straight
chain, as Wiener's table of 1947 has it (J. Am. Chem. Soc. 69, 17; the values are the American
Petroleum Institute's). :func:`path_number` and :func:`three_apart` are his ``w`` and ``p``,
:func:`estimate_c` his formula, fitted to these same 37 molecules.

Left out: mirror images (seven carbon atoms make 9 skeletons, but 11 molecules if those count),
rings and double bonds, which need fewer hydrogen atoms, the lengths and angles in space, and
whether a crowded skeleton can exist at all.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

__all__ = [
    "KNOWN",
    "LEAST_CARBONS",
    "MOST_CARBONS",
    "MOST_COUNTED",
    "STRAIGHT_C",
    "Laid",
    "Sheet",
    "Skeleton",
    "boils_c",
    "code",
    "count",
    "estimate_c",
    "grown",
    "laid",
    "path_number",
    "three_apart",
]

Skeleton = tuple[int, ...]

#: A carbon atom's arms.
ARMS = 4
#: The molecules the page lets one build, by their carbon atoms.
LEAST_CARBONS = 4
MOST_CARBONS = 8
#: As far as the page counts.
MOST_COUNTED = 30

#: The straight chains' boiling points, °C (Wiener 1947, Table I, after the American Petroleum Institute).
STRAIGHT_C = {4: -0.5, 5: 36.1, 6: 68.7, 7: 98.4, 8: 125.7}

#: Every molecule of up to eight carbon atoms: by its short name how far below its straight chain it
#: boils, in degrees (Wiener 1947, Table II, "Δt obs."); not in his table below four carbon atoms.
#: ``n6`` is the straight chain of six, ``23m4`` is 2,3-dimethylbutane, ``3e2m5`` 3-ethyl-2-methylpentane.
KNOWN: dict[str, float | None] = {
    "n1": None, "n2": None, "n3": None,
    "n4": 0.0, "2m3": 11.2,
    "n5": 0.0, "2m4": 8.2, "22m3": 26.6,
    "n6": 0.0, "2m5": 8.5, "3m5": 5.4, "22m4": 19.0, "23m4": 10.8,
    "n7": 0.0, "2m6": 8.4, "3m6": 6.5, "3e5": 5.0, "22m5": 19.2, "23m5": 8.7, "24m5": 17.9, "33m5": 12.4,
    "223m4": 17.5,
    "n8": 0.0, "2m7": 8.0, "3m7": 6.7, "4m7": 8.0, "3e6": 7.1, "22m6": 18.8, "23m6": 10.1, "24m6": 16.2,
    "25m6": 16.6, "33m6": 13.7, "34m6": 8.0, "3e2m5": 10.0, "3e3m5": 7.4, "223m5": 15.8, "224m5": 26.4,
    "233m5": 10.9, "234m5": 12.2, "2233m4": 19.4,
}  # fmt: skip


@dataclass(frozen=True)
class Sheet:
    """The page's start: how many carbon atoms the molecule shall have, and what lies on the
    sheet already, by its short name: a chain of five, one atom missing."""

    carbons: int = 6
    isomer: str = "n5"

    def __post_init__(self) -> None:
        if not LEAST_CARBONS <= self.carbons <= MOST_CARBONS:
            raise ValueError(f"the carbon atoms are {LEAST_CARBONS} to {MOST_CARBONS}")
        if self.isomer not in KNOWN:
            raise ValueError(f"no molecule is called {self.isomer!r}")


def _neighbours(skeleton: Skeleton) -> list[list[int]]:
    """Who holds whom."""
    if not skeleton or skeleton[0] != -1:
        raise ValueError("a skeleton begins with an atom joined to none")
    holds: list[list[int]] = [[] for _ in skeleton]
    for atom, parent in enumerate(skeleton[1:], start=1):
        if not 0 <= parent < atom:
            raise ValueError("every further atom is joined to an earlier one")
        holds[atom].append(parent)
        holds[parent].append(atom)
    if any(len(held) > ARMS for held in holds):
        raise ValueError(f"a carbon atom has {ARMS} arms")
    return holds


def _centre(holds: list[list[int]]) -> list[int]:
    """The one or two atoms left when the ends are taken off, round by round."""
    arms = [len(held) for held in holds]
    left, ends = len(holds), [atom for atom, k in enumerate(arms) if k <= 1]
    while left > 2:
        left -= len(ends)
        inner = []
        for end in ends:
            for atom in holds[end]:
                arms[atom] -= 1
                if arms[atom] == 1:
                    inner.append(atom)
        ends = inner
    return ends


def _written(holds: list[list[int]], atom: int, above: int) -> str:
    return "(" + "".join(sorted(_written(holds, k, atom) for k in holds[atom] if k != above)) + ")"


def code(skeleton: Skeleton) -> str:
    """The molecule's name in brackets, the same for every drawing of it."""
    holds = _neighbours(skeleton)
    return max(_written(holds, atom, -1) for atom in _centre(holds))


def grown(carbons: int) -> tuple[str, ...]:
    """Every molecule of so many carbon atoms, by its name: one more atom on every free arm
    of every smaller one, and what comes twice struck out."""
    if not 1 <= carbons <= 12:
        raise ValueError("grown are the molecules of 1 to 12 carbon atoms")
    seen = {code((-1,)): (-1,)}
    for _ in range(carbons - 1):
        larger: dict[str, Skeleton] = {}
        for skeleton in seen.values():
            for atom, held in enumerate(_neighbours(skeleton)):
                if len(held) < ARMS:
                    more = (*skeleton, atom)
                    larger.setdefault(code(more), more)
        seen = larger
    return tuple(sorted(seen))


def _spread(series: list[int], every: int) -> list[int]:
    """``f(x^every)`` for ``f(x)``, as long as ``f``."""
    return [series[k // every] if k % every == 0 else 0 for k in range(len(series))]


def _times(f: list[int], g: list[int]) -> list[int]:
    return [sum(f[j] * g[k - j] for j in range(k + 1)) for k in range(len(f))]


def _planted(most: int) -> list[int]:
    """How many branches of ``k`` carbon atoms there are, hanging by one arm; no atom at all
    counts as one: ``R = 1 + x·(R³ + 3·R·R(x²) + 2·R(x³))/6``."""
    branches = [1]
    while len(branches) <= most:
        square = _times(branches, branches)
        cube = _times(square, branches)
        pair = _times(branches, _spread(branches, 2))
        branches.append((cube[-1] + 3 * pair[-1] + 2 * _spread(branches, 3)[-1]) // 6)
    return branches


def _marked(carbons: int) -> tuple[int, int, int]:
    """Skeletons with one atom marked, with one bond marked, and with a marked bond that has
    the same on both sides."""
    r = _planted(carbons)
    r2, r3, r4 = (_spread(r, k) for k in (2, 3, 4))
    square = _times(r, r)
    fours = (
        _times(square, square)[carbons - 1],
        6 * _times(square, r2)[carbons - 1],
        8 * _times(r, r3)[carbons - 1],
        3 * _times(r2, r2)[carbons - 1],
        6 * r4[carbons - 1],
    )
    same = r[carbons // 2] if carbons % 2 == 0 else 0
    pairs = sum(r[k] * r[carbons - k] for k in range(1, carbons))
    return sum(fours) // 24, (pairs + same) // 2, same


def count(carbons: int) -> int:
    """How many molecules of so many carbon atoms there are, none of them built."""
    if not 1 <= carbons <= 60:
        raise ValueError("counted are the molecules of 1 to 60 carbon atoms")
    atoms, bonds, same = _marked(carbons)
    return atoms - bonds + same


def _distances(skeleton: Skeleton) -> list[int]:
    """How many bonds lie between each two carbon atoms."""
    _neighbours(skeleton)
    far: list[list[int]] = []
    for atom, parent in enumerate(skeleton):
        far.append([0] * len(skeleton))
        for other in range(atom):
            far[atom][other] = far[other][atom] = far[parent][other] + 1
    return [far[a][b] for a in range(len(skeleton)) for b in range(a)]


def path_number(skeleton: Skeleton) -> int:
    """Wiener's ``w``: the bonds between each two carbon atoms, added up."""
    return sum(_distances(skeleton))


def three_apart(skeleton: Skeleton) -> int:
    """Wiener's ``p``: the pairs of carbon atoms with three bonds between them."""
    return _distances(skeleton).count(3)


def estimate_c(skeleton: Skeleton) -> float | None:
    """The boiling point by Wiener's formula, ``t0 − (98/n²)·(w0 − w) − 5.5·(p0 − p)``, in °C,
    from the straight chain's own; None below four carbon atoms and above eight."""
    n = len(skeleton)
    if n not in STRAIGHT_C:
        return None
    straight = tuple(range(-1, n - 1))
    shorter = path_number(straight) - path_number(skeleton)
    fewer = three_apart(straight) - three_apart(skeleton)
    return STRAIGHT_C[n] - 98 / n**2 * shorter - 5.5 * fewer


@dataclass(frozen=True)
class Laid:
    """A molecule on squared paper: its skeleton, and the square each atom stands on."""

    skeleton: Skeleton
    places: tuple[tuple[int, int], ...]


def laid(isomer: str) -> Laid:
    """The molecule of a short name, its chain from left to right and its branches up, the
    second on the same atom down."""
    if isomer not in KNOWN:
        raise ValueError(f"no molecule is called {isomer!r}")
    chain = int(isomer[-1])
    skeleton = list(range(-1, chain - 1))
    places = [(k, 0) for k in range(chain)]
    taken: set[int] = set()
    for where, kind in re.findall(r"(\d+)([em])", isomer):
        for atom in (int(digit) - 1 for digit in where):
            way = 1 if atom in taken else -1
            taken.add(atom)
            for k in range(2 if kind == "e" else 1):
                skeleton.append(atom if k == 0 else len(skeleton) - 1)
                places.append((atom, way * (k + 1)))
    return Laid(tuple(skeleton), tuple(places))


def boils_c(isomer: str) -> float | None:
    """The measured boiling point, °C; None below four carbon atoms."""
    drop = KNOWN[isomer]
    return None if drop is None else STRAIGHT_C[len(laid(isomer).skeleton)] - drop
