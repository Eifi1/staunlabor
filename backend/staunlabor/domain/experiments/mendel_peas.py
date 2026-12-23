"""Mendel's peas (the page ``peas``): round and wrinkled peas crossed; the children
are all round, and among the grandchildren the wrinkled ones are back, one in four.

**The model** is Mendel's of 1866, in today's words. Every pea carries two copies of
the gene for its form, one from the mother plant's egg cell, one from the pollen;
each parent hands on one of its two, either with the same chance. ``R`` makes a
round pea, ``r`` a wrinkled one, and a pea is wrinkled only if both its copies are
``r``. A pea is told here by how many ``r`` it carries: 0 (``RR``, breeds true), 1
(``Rr``, round, with the wrinkled copy hidden) or 2 (``rr``, wrinkled).

* :func:`children` draws the eight peas of the grandparents' pod, :func:`crop` the
  peas that one of the children bears, sown and left to itself or dusted with the
  pollen of a wrinkled one. The dice are Mulberry32's from a seed, two throws a pea.
* :func:`chances` says without a throw how often ``RR``, ``Rr`` and ``rr`` come of two
  parents; :func:`if_hidden` how many wrinkled ones a child with a hidden ``r`` bears;
  :func:`scatter` how far chance throws such a share off with ``n`` peas;
  :func:`unseen` how often ``n`` peas in a row are all round although it is there.

**What Mendel counted** (*Versuche über Pflanzen-Hybriden*, 1866, read in MendelWeb's
text): 253 hybrid plants bore 7324 peas, 5474 round and 1850 wrinkled
(:data:`MENDEL_ROUND`, :data:`MENDEL_WRINKLED`); his first ten plants one by one
(:data:`MENDEL_PLANTS`) and the two furthest off (:data:`MENDEL_EXTREMES`). Of 565
plants from the round ones, 193 bore round peas only, 372 both kinds. Hybrids
dusted with the wrinkled parent's pollen, or the other way round, bore 106 round and
102 wrinkled ones. The form of a pea is that of the plant inside it, not of the plant
that bears it: a cross shows in the same year.

Left out: linked genes, traits that several genes make, copies of which neither hides
the other, seeds that fail to form or to sprout, and anything that would tell one pollen
grain from another.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The peas of a pod here; Mendel's well-formed pods held six to nine on average.
POD = 8
#: Mendel's harvest of the first experiment: 253 hybrid plants.
MENDEL_ROUND = 5474
MENDEL_WRINKLED = 1850
#: Its first ten plants, round and wrinkled …
MENDEL_PLANTS = ((45, 12), (27, 8), (24, 7), (19, 10), (32, 11), (26, 6), (88, 24), (22, 10), (28, 6), (25, 7))
#: … and the two he gives as the extremes.
MENDEL_EXTREMES = ((43, 2), (14, 15))
#: As many as Mendel counted, and no more, are harvested here.
MOST_SEEDS = MENDEL_ROUND + MENDEL_WRINKLED
#: Who the child's flowers are dusted by: itself, or a wrinkled plant.
PARTNERS = ("self", "wrinkled")
#: The page's dice at the start: the year of Mendel's paper.
EXHIBIT_SEED = 1866

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Bed:
    #: The grandparents, each told by its copies of ``r``: 0, 1 or 2.
    mother: int = 0
    father: int = 2
    #: Which of the pod's children is sown, from 1.
    child: int = 1
    partner: str = "self"
    #: The grandchildren harvested.
    seeds: int = POD
    seed: int = EXHIBIT_SEED

    def __post_init__(self) -> None:
        for value, low, high, words in (
            (self.mother, 0, 2, "a pea carries 0, 1 or 2 wrinkled copies"),
            (self.father, 0, 2, "a pea carries 0, 1 or 2 wrinkled copies"),
            (self.child, 1, POD, f"one of the {POD} children is sown"),
            (self.seeds, 1, MOST_SEEDS, f"1 to {MOST_SEEDS} peas are harvested"),
            (self.seed, 0, _MASK, "a seed is a whole number of 32 bits"),
        ):
            if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
                raise ValueError(words)
        if self.partner not in PARTNERS:
            raise ValueError("the pollen is its own or a wrinkled plant's")


@dataclass(frozen=True)
class PeasFigures:
    round: int
    wrinkled: int
    #: Of the round ones, those with a hidden ``r``.
    hidden: int
    #: The share of wrinkled ones, counted …
    share: float
    #: … and as this child bears them in the mean.
    expected: float
    #: The share of wrinkled ones a child with a hidden ``r`` bears in the mean,
    if_hidden: float
    #: … how far chance throws it off with so many peas (one standard deviation),
    scatter: float
    #: … and how often so many peas of its are all round.
    unseen: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _pea(mother: int, father: int, seed: int, index: int) -> int:
    """One pea: a copy drawn from each parent's two, throws ``index`` and the next."""
    return int(2 * _draw(seed, index) < mother) + int(2 * _draw(seed, index + 1) < father)


def children(bed: Bed) -> tuple[int, ...]:
    """The grandparents' pod: each child's copies of ``r``."""
    return tuple(_pea(bed.mother, bed.father, bed.seed, 2 * i) for i in range(POD))


def crop(bed: Bed) -> tuple[int, ...]:
    """The sown child's peas in the order they are harvested: each one's copies of ``r``."""
    plant = children(bed)[bed.child - 1]
    pollen = plant if bed.partner == "self" else 2
    first = 2 * POD + 2 * MOST_SEEDS * (bed.child - 1)
    return tuple(_pea(plant, pollen, bed.seed, first + 2 * i) for i in range(bed.seeds))


def chances(mother: int, father: int) -> tuple[float, float, float]:
    """How often ``RR``, ``Rr`` and ``rr`` come of two parents."""
    for copies in (mother, father):
        if copies not in (0, 1, 2):
            raise ValueError("a pea carries 0, 1 or 2 wrinkled copies")
    m, f = mother / 2, father / 2
    return (1 - m) * (1 - f), m * (1 - f) + (1 - m) * f, m * f


def if_hidden(partner: str) -> float:
    """The share of wrinkled peas borne by a child with a hidden ``r``."""
    if partner not in PARTNERS:
        raise ValueError("the pollen is its own or a wrinkled plant's")
    return chances(1, 1 if partner == "self" else 2)[2]


def scatter(chance: float, peas: int) -> float:
    """The standard deviation of the share among ``peas`` that each have ``chance``."""
    return math.sqrt(chance * (1 - chance) / peas)


def unseen(chance: float, peas: int) -> float:
    """How often none of ``peas`` is wrinkled, though each is with ``chance``."""
    return (1 - chance) ** peas


def figures(bed: Bed) -> PeasFigures:
    """The harvest counted, beside what a child with a hidden ``r`` would bear."""
    peas = crop(bed)
    wrinkled = peas.count(2)
    plant = children(bed)[bed.child - 1]
    chance = if_hidden(bed.partner)
    return PeasFigures(
        round=len(peas) - wrinkled,
        wrinkled=wrinkled,
        hidden=peas.count(1),
        share=wrinkled / len(peas),
        expected=chances(plant, plant if bed.partner == "self" else 2)[2],
        if_hidden=chance,
        scatter=scatter(chance, len(peas)),
        unseen=unseen(chance, len(peas)),
    )
