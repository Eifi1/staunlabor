"""The small box that feels heavier than the large one of the same weight (the page ``sizeweight``).

**What is modelled** is a judgement, not a mechanism: Pisu, Graf and Adams ("The size-weight illusion and beyond: A new
model of perceived weight", *PLOS Comput. Biol.* 21, e1013496, 2025) let thirty people lift two black plastic cubes at
once, looking at them, and say how heavy each was. One formula, their equation (1), describes the answers of all
pairs with ``R² = 0.98``; subtracted for the two boxes of a pair it becomes their equation (2), and that is this module::

    ŵ₁ − ŵ₂ = (β₁ − β₃)·(w₁ − w₂) + [β₂ + (β₄ − β₅)·N(w₁ − w₂)]·(d₁ − d₂)

``w`` are the weights in grams, ``d = w/V`` the densities in g/cm³ and ``N`` the normal distribution's density about naught
with the spread ``σ``. The bracket is :func:`density_pull`: a denser box feels heavier, and nearly three times as much so when
both weigh the same.

**The balance** (:func:`balance_g`) is derived here: how heavy the large box must be for both to feel alike. The felt
difference grows with the large box's weight throughout between "weighs the same" (the small, denser one feels heavier) and "is
as dense" (the large one feels heavier), as both factors of its density term shrink there; so it crosses naught once,
and halving that stretch finds it.

**Left out**: how heavy a single box feels (the authors warn that the scale people answer on is not known, so only the
difference is used), anybody's own answer beside the mean of thirty, boxes lifted one after the other, by a string or unseen,
other materials, and the reason: the formula fits, it explains nothing. Outside the densities of their cubes
(:data:`TESTED`) it is carried on beyond what was measured, and :class:`Figures` says so.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Their fitted numbers: grams felt per gram of the judged box, and of the other one.
BETA_1 = 1.23
BETA_3 = 0.13
#: Grams felt per g/cm³ of the judged box, at any difference in weight.
BETA_2 = 126.43
#: The same, times the bell curve over the difference in weight: the judged box's density, and the other one's.
BETA_4 = 27814.0
BETA_5 = -17919.0
#: The bell curve's spread, g.
SIGMA_G = 76.44

#: The page's boxes: volumes, cm³, and weights, g, within those of the experiment's fifteen cubes.
SMALL_CM3 = (500.0, 700.0)
LARGE_CM3 = (750.0, 1000.0)
SMALL_G = (175.0, 475.0)
LARGE_G = (175.0, 575.0)
#: The densities of their cubes ran from 0.32 to 0.68 g/cm³, rounded.
TESTED = (0.315, 0.685)
#: Halvings until the balance is exact to a double's last digits.
HALVINGS = 60


@dataclass(frozen=True)
class Boxes:
    """The two boxes: volumes in cm³, weights in grams. The page's start is the experiment's widest pair of equal weight."""

    small_cm3: float = 550.0
    large_cm3: float = 950.0
    small_g: float = 375.0
    large_g: float = 375.0

    def __post_init__(self) -> None:
        bounds = {"small_cm3": SMALL_CM3, "large_cm3": LARGE_CM3, "small_g": SMALL_G, "large_g": LARGE_G}
        for name, (low, high) in bounds.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    """What the page shows of a pair; every difference is the large box's less the small one's."""

    true_g: float
    felt_g: float
    small_density: float
    large_density: float
    #: How many grams a g/cm³ more feels like at this difference in weight.
    pull: float
    #: The large box's weight at which both feel alike.
    balance_g: float
    #: Whether both densities lie within those of the experiment's cubes.
    tested: bool


def density_pull(difference_g: float) -> float:
    """How many grams heavier a box feels for each g/cm³ it is denser than the other, by their difference in weight."""
    bell = math.exp(-((difference_g / SIGMA_G) ** 2) / 2) / (SIGMA_G * math.sqrt(2 * math.pi))
    return BETA_2 + (BETA_4 - BETA_5) * bell


def felt_g(boxes: Boxes, large_g: float) -> float:
    """How much heavier the large box feels than the small one if it weighs ``large_g``: equation (2)."""
    difference = large_g - boxes.small_g
    denser = large_g / boxes.large_cm3 - boxes.small_g / boxes.small_cm3
    return (BETA_1 - BETA_3) * difference + density_pull(difference) * denser


def balance_g(boxes: Boxes) -> float:
    """The large box's weight at which both feel alike."""
    low, high = boxes.small_g, boxes.small_g * boxes.large_cm3 / boxes.small_cm3
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if felt_g(boxes, middle) < 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(boxes: Boxes) -> Figures:
    """Everything the page shows of these two boxes."""
    small, large = boxes.small_g / boxes.small_cm3, boxes.large_g / boxes.large_cm3
    difference = boxes.large_g - boxes.small_g
    return Figures(
        true_g=difference,
        felt_g=felt_g(boxes, boxes.large_g),
        small_density=small,
        large_density=large,
        pull=density_pull(difference),
        balance_g=balance_g(boxes),
        tested=all(TESTED[0] <= density <= TESTED[1] for density in (small, large)),
    )
