"""Who can give blood to whom: how the groups A, B, AB and 0 are inherited, how common they are, and whose blood suits whom (the page
``bloodtype``).

**Inheritance.** One gene in three forms, ``A``, ``B`` and ``O``. A person has two of them and hands on either with the same chance, so a couple has
four equally likely children (:func:`figures`). ``A`` and ``B`` both show, ``O`` only if nothing stands beside it (English Wikipedia, "ABO blood group
system"; Bernstein 1924).

**The groups in a population.** Hardy and Weinberg's rule for three forms with the shares ``p``, ``q`` and ``r = 1 − p − q``: ``r²`` have 0,
``p² + 2pr`` A, ``q² + 2qr`` B and ``2pq`` AB. The page starts with ``p`` = 28.8 % and ``q`` = 7.3 %, worked out from the A, B and 0 among 122,925
recruits of the Swiss army (:data:`COUNTED_PCT`; Blood Group Distribution in Switzerland, 2017).

**Who suits whom** (:func:`suits`). Red cells carry A and B, plasma the antibodies against whichever of the two its owner lacks. Red cells suit whoever
has no antibody against them; plasma suits whoever has nothing its antibodies are against. The one is the other turned round.

**What it leaves out.** The Rhesus factor and every other blood group system; the subgroups of A and B; rare forms (Bombay, cis-AB) that break the
rules of inheritance; new mutations; and that couples and migrants do not mix as evenly as the rule wants. It is no guide to a transfusion.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What a parent can carry: the two forms of the gene.
GENOTYPES = ("AA", "AO", "BB", "BO", "AB", "OO")
GROUPS = ("O", "A", "B", "AB")
PRODUCTS = ("cells", "plasma")
#: The page's ends for the shares of the forms A and B, %; together they leave at least 1 % for O.
A_PCT = (1.0, 60.0)
B_PCT = (1.0, 39.0)
#: The groups of 122,925 recruits of the Swiss army, 2004–2015, %.
COUNTED_PCT = {"O": 40.9, "A": 45.2, "B": 9.8, "AB": 4.1}


@dataclass(frozen=True)
class Setup:
    mother: str = "AO"
    father: str = "BO"
    #: The group of whoever is given blood, and what is given: red cells or plasma.
    receiver: str = "O"
    product: str = "cells"
    #: How common the forms A and B of the gene are, %; the rest is O.
    a_pct: float = 28.8
    b_pct: float = 7.3

    def __post_init__(self) -> None:
        if self.mother not in GENOTYPES or self.father not in GENOTYPES:
            raise ValueError("a parent carries AA, AO, BB, BO, AB or OO")
        if self.receiver not in GROUPS:
            raise ValueError("the groups are O, A, B and AB")
        if self.product not in PRODUCTS:
            raise ValueError("cells or plasma are given")
        for name, value, (least, most) in (("A", self.a_pct, A_PCT), ("B", self.b_pct, B_PCT)):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"the share of {name}, %, is from {least:g} to {most:g}")


@dataclass(frozen=True)
class BloodtypeFigures:
    mother_group: str
    father_group: str
    #: The four equally likely children: the mother's form, then the father's; and the groups they have.
    children: tuple[str, ...]
    child_groups: tuple[str, ...]
    #: The chance of each group for a child of the two, %.
    chances_pct: dict[str, float]
    #: Each group's share of the population, %.
    shares_pct: dict[str, float]
    #: The groups whose blood suits the receiver, and the share of the population that has one of them, %.
    donors: tuple[str, ...]
    donors_pct: float
    #: How many of the people with A, and of those with B, hide an O, %.
    hidden_a_pct: float
    hidden_b_pct: float
    #: The chance of a child with 0 when only the parents' groups, A and B, are known, %.
    unknown_pct: float
    #: The share of AB if A and B sat on two genes of their own, with as many people carrying A and carrying B, %.
    two_genes_pct: float


def group(pair: str) -> str:
    """The blood group of someone with these two forms of the gene."""
    return ("A" if "A" in pair else "") + ("B" if "B" in pair else "") or "O"


def suits(donor: str, receiver: str, product: str) -> bool:
    """Whether the receiver has no antibody against the donor's red cells, or the donor's plasma none against the receiver's."""
    carrier, other = (donor, receiver) if product == "cells" else (receiver, donor)
    return all(mark not in carrier or mark in other for mark in "AB")


def figures(s: Setup) -> BloodtypeFigures:
    """The page's numbers for ``s``."""
    children = tuple(m + f for m in s.mother for f in s.father)
    groups = tuple(group(child) for child in children)
    p, q = s.a_pct / 100, s.b_pct / 100
    r = 1 - p - q
    shares = {"O": 100 * r * r, "A": 100 * (p * p + 2 * p * r), "B": 100 * (q * q + 2 * q * r), "AB": 100 * 2 * p * q}
    donors = tuple(donor for donor in GROUPS if suits(donor, s.receiver, s.product))
    hidden_a, hidden_b = 2 * r / (p + 2 * r), 2 * r / (q + 2 * r)
    return BloodtypeFigures(
        mother_group=group(s.mother),
        father_group=group(s.father),
        children=children,
        child_groups=groups,
        chances_pct={name: 25.0 * groups.count(name) for name in GROUPS},
        shares_pct=shares,
        donors=donors,
        donors_pct=sum(shares[donor] for donor in donors),
        hidden_a_pct=100 * hidden_a,
        hidden_b_pct=100 * hidden_b,
        # Someone who hides an O hands it on every other time.
        unknown_pct=100 * (hidden_a / 2) * (hidden_b / 2),
        two_genes_pct=(shares["A"] + shares["AB"]) * (shares["B"] + shares["AB"]) / 100,
    )
