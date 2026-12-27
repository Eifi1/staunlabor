"""How many children until a girl? The page ``firstgirl``.

Every family of a village has children until a rule of its own tells it to stop, or until a ceiling is reached: D. Basu and R. de
Jong's model ("Son Targeting Fertility Behavior: Some Consequences and Determinants", Demography 47, 2010), here with girls as the
ones waited for. Each child is a girl with the same chance, whatever came before.

* :func:`children` and :func:`village` — families drawn from a seed (Mulberry32, any draw at once: written again here as in
  ``st_petersburg.py``, so that a change there unchecks nothing here), and what they come to, counted child by child and family by
  family. A family keeps its draws when the rule changes.
* :func:`expected` — the same exactly: the chance of every pair of girls and boys a family may end with, worked out child by child.
  The share of girls among all children is the chance of a girl under every rule (Wald's equation, Wikipedia), while the average of
  the families' own shares, the families with more girls than boys and the number of siblings are not.

Left out: twins, a chance that differs from couple to couple or with the parents' age, deaths, and every choice of a child's sex.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: When a family stops: at its first girl, once it has more girls than boys, once it has a girl and a boy, after two children.
RULES = ("girl", "ahead", "both", "two")
#: The bounds of the ceiling, children a family.
MOST_LOW = 2
MOST_HIGH = 20
#: The bounds of a girl's chance, per cent.
GIRL_LOW = 30
GIRL_HIGH = 70
#: The most families of a village.
MOST_FAMILIES = 100_000
#: The numbers of families at which the shares are kept: eight to every doubling.
STEPS = tuple(sorted({min(MOST_FAMILIES, round(2 ** (j / 8))) for j in range(134)}))
#: How many of the first births, second births and so on are counted apart.
ORDERS = 8


@dataclass(frozen=True)
class Setup:
    """The page's start: the seed of the draws, the families, their rule, the most children of a family and a girl's chance, %."""

    seed: int = 29
    families: int = 14
    rule: str = "girl"
    most: int = 12
    girl_pct: float = 50.0


@dataclass(frozen=True)
class Shares:
    """What families come to: the children of a family; the girls among all children, the average of the families' own shares of
    girls and the families with more girls than boys, each from 0 to 1; and the siblings a girl and a boy have on average (naught
    where a village has none)."""

    size: float
    by_child: float
    by_family: float
    ahead: float
    girl_siblings: float | None
    boy_siblings: float | None


@dataclass(frozen=True)
class Village:
    """Drawn families: their children and the girls among them, the shares, the girls and boys among the first births, the second
    ones and so on, and the share by child and by family after some of the families, the last one among them."""

    children: int
    girls: int
    shares: Shares
    births: list[tuple[int, int]]
    trail: list[tuple[int, float, float]]


def _check(setup: Setup) -> None:
    if setup.rule not in RULES:
        raise ValueError(f"a rule of {', '.join(RULES)}")
    if not 1 <= setup.families <= MOST_FAMILIES or setup.families != math.floor(setup.families):
        raise ValueError(f"1 to {MOST_FAMILIES} families")
    if not MOST_LOW <= setup.most <= MOST_HIGH or setup.most != math.floor(setup.most):
        raise ValueError(f"at most {MOST_LOW} to {MOST_HIGH} children")
    if not GIRL_LOW <= setup.girl_pct <= GIRL_HIGH:
        raise ValueError(f"a girl's chance of {GIRL_LOW} to {GIRL_HIGH} per cent")


def _draw(seed: int, index: int) -> int:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, 32 bits."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return t ^ (t >> 14)


def _done(rule: str, girls: int, boys: int) -> bool:
    """Whether a family with so many girls and boys stops by its rule."""
    if rule == "girl":
        return girls > 0
    if rule == "ahead":
        return girls > boys
    if rule == "both":
        return girls > 0 and boys > 0
    return girls + boys == 2


def children(setup: Setup, family: int) -> list[bool]:
    """The children of family ``family`` (from 1) in their order, true for a girl."""
    below = setup.girl_pct / 100 * 2**32
    born: list[bool] = []
    girls = 0
    while len(born) < setup.most and not _done(setup.rule, girls, len(born) - girls):
        girl = _draw(setup.seed, (family - 1) * MOST_HIGH + len(born)) < below
        born.append(girl)
        girls += girl
    return born


def village(setup: Setup) -> Village:
    """The first ``setup.families`` families of the seed."""
    _check(setup)
    births = [[0, 0] for _ in range(ORDERS)]
    trail: list[tuple[int, float, float]] = []
    born = girls = ahead = at = girl_siblings = boy_siblings = 0
    own = 0.0
    for family in range(1, setup.families + 1):
        row = children(setup, family)
        size, g = len(row), sum(row)
        for i, girl in enumerate(row[:ORDERS]):
            births[i][0 if girl else 1] += 1
        born += size
        girls += g
        own += g / size
        ahead += 2 * g > size
        girl_siblings += g * (size - 1)
        boy_siblings += (size - g) * (size - 1)
        if family == STEPS[at] or family == setup.families:
            trail.append((family, girls / born, own / family))
            at += 1
    boys = born - girls
    shares = Shares(
        size=born / setup.families,
        by_child=girls / born,
        by_family=own / setup.families,
        ahead=ahead / setup.families,
        girl_siblings=girl_siblings / girls if girls else None,
        boy_siblings=boy_siblings / boys if boys else None,
    )
    return Village(born, girls, shares, [(row[0], row[1]) for row in births], trail)


def expected(rule: str, most: int, girl_pct: float) -> Shares:
    """What endlessly many families come to: the chances of all the families there can be, grown child by child."""
    _check(Setup(rule=rule, most=most, girl_pct=girl_pct))
    p = girl_pct / 100
    size = girls = own = ahead = with_girl = with_boy = 0.0
    # The chance that a family has so many girls after `n` children and goes on.
    going = [1.0]
    for n in range(1, most + 1):
        after = [0.0] * (n + 1)
        for g, chance in enumerate(going):
            after[g] += chance * (1 - p)
            after[g + 1] += chance * p
        for g, chance in enumerate(after):
            if n == most or _done(rule, g, n - g):
                size += chance * n
                girls += chance * g
                own += chance * g / n
                ahead += chance if 2 * g > n else 0.0
                with_girl += chance * g * (n - 1)
                with_boy += chance * (n - g) * (n - 1)
                after[g] = 0.0
        going = after
    return Shares(size, girls / size, own, ahead, with_girl / girls, with_boy / (size - girls))
