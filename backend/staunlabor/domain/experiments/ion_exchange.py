"""Lime swapped for salt (the page ``softener``): a column of resin beads takes the lime out of hard water and gives sodium
for it, until the beads are full; strong brine drives the lime off again. The part of a dishwasher that needs the salt.

**The exchange.** A bead of sulfonated polystyrene carries fixed negative charges, 2 mol of them in a litre of beads
(:data:`CAPACITY_EQ_L`; the data sheet of Amberlite IR120 Na: "≥ 2.00 eq/L"). Each holds one sodium ion, or two of them one
calcium ion: ``Ca²⁺ + 2 NaR ⇌ CaR₂ + 2 Na⁺``. Everything is counted in equivalents, moles of charge. Hardness is calcium
and magnesium; the model takes both for one ion, 0.1 mmol/L for each French degree (the Swiss water trade's leaflet W10 027).

**The balance** (:func:`beads_share`, :func:`water_share`). With ``y`` the share of the beads' places held by lime and ``x``
its share of the charges in the water, ``y/(1 − y)² = K·(Q/C)·x/(1 − x)²``: the law of mass action in equivalent fractions
(US patent 8,663,476, equation 3, which gives ``K`` as 3 "for typical mixed water", 5 for calcium alone and 2 for magnesium).
``Q`` is what the beads hold, ``C`` what the water carries, both in eq/L. One lime ion trades against two sodium ions, so the
balance hangs on ``C``: in tap water ``Q/C`` is in the hundreds and the beads take nearly every lime ion; in brine it is
about one, and little of the liking is left. It would turn round at 6 eq/L, 351 g of salt a litre, more than water holds.

**The column** (:func:`pour`). :data:`CELLS` slices of beads, each in balance with the water that passes it:
``(Q·V/N)·dy_i/dL = C·(x_{i−1} − x_i)``, stepped explicitly, each step no longer than the stiffest slice allows. The mixing
within a slice stands for all that blurs a real front; the number of slices is chosen, not measured. Tap water is taken to
carry hardness alone (``x = 1``), brine no hardness at all (``x = 0``).

**What it leaves out.** The time the ions need to wander into the beads, probably one reason why this model reaches 1.9 eq/L with
240 g of salt for a litre of beads and the softeners of oil fields' steam plants, for very salty water, about 1.1 on average
(the same patent, which gives no reason). The water standing between the beads and its own ions; sodium
already in the tap water; the salt's own lime; the activity of the ions, which makes ``K`` drift in strong brine; the swelling
of the beads, back-washing and rinsing, flow against the direction of the water, iron, germs.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Q: what a litre of beads holds, equivalents.
CAPACITY_EQ_L = 2.0
#: K: how much the beads prefer hardness to sodium, for calcium and magnesium together.
PREFERENCE = 3.0
#: A French degree is 0.1 mmol/L of calcium and magnesium, two charges each.
EQ_PER_DEGREE = 2e-4
#: The molar masses of sodium and of salt, g/mol.
SODIUM_G = 22.99
SALT_G = 58.44
#: The column's slices, and how many moments of a run are kept.
CELLS = 40
PARTS = 120
#: A run of water goes on for this many times the water that would fill every place.
RUN_FULL = 1.5
#: The beads count as spent once a tenth of the hardness gets through.
THROUGH = 0.1


@dataclass(frozen=True)
class Softener:
    #: The tap water's hardness, French degrees.
    hardness_fh: float = 30.0
    #: V: the beads, litres.
    resin_l: float = 0.5
    #: The salt of one regeneration, g, and how much of it a litre of brine holds.
    salt_g: float = 100.0
    brine_g_l: float = 100.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.hardness_fh) and 5 <= self.hardness_fh <= 60):
            raise ValueError("the water has 5 to 60 French degrees")
        if not (math.isfinite(self.resin_l) and 0.2 <= self.resin_l <= 2):
            raise ValueError("the column holds 0.2 to 2 litres of beads")
        if not (math.isfinite(self.salt_g) and 10 <= self.salt_g <= 300):
            raise ValueError("a regeneration takes 10 to 300 g of salt")
        if not (math.isfinite(self.brine_g_l) and 2 <= self.brine_g_l <= 300):
            raise ValueError("a litre of brine holds 2 to 300 g of salt")


@dataclass(frozen=True)
class Course:
    #: How much flows through in all, litres.
    litres: float
    #: At each of the ``PARTS + 1`` moments: lime's share of the charges in the water that leaves.
    out: tuple[float, ...]
    #: ... and lime's share of the places in every slice, from the top.
    beads: tuple[tuple[float, ...], ...]


def _share(a: float) -> float:
    """The ``s`` with ``s/(1 − s)² = a``."""
    return 2 * a / (2 * a + 1 + math.sqrt(4 * a + 1))


def _leaning(conc_eq_l: float) -> float:
    """``K·Q/C``: how far the balance leans to the beads."""
    return PREFERENCE * CAPACITY_EQ_L / conc_eq_l


def beads_share(x: float, conc_eq_l: float) -> float:
    """``y``: lime's share of the places, beside water with lime's share ``x`` of ``conc_eq_l``."""
    return 1.0 if x >= 1 else _share(_leaning(conc_eq_l) * x / (1 - x) ** 2)


def water_share(y: float, conc_eq_l: float) -> float:
    """``x``: lime's share of the charges in water of ``conc_eq_l``, beside beads with the share ``y``."""
    return 1.0 if y >= 1 else _share(y / (1 - y) ** 2 / _leaning(conc_eq_l))


def pour(beads: tuple[float, ...], inflow: float, conc_eq_l: float, resin_l: float, litres: float) -> Course:
    """``litres`` of water with lime's share ``inflow`` through beads that start as ``beads``."""
    if len(beads) != CELLS or not all(0 <= y <= 1 for y in beads):
        raise ValueError(f"a column is {CELLS} slices, each with a share from 0 to 1")
    leaning = _leaning(conc_eq_l)
    # How far a part of the water could turn a slice's places, and the stiffest slope dx/dy at either end.
    part = conc_eq_l * litres / PARTS / (CAPACITY_EQ_L * resin_l / CELLS)
    steps = max(1, math.ceil(part * max(math.sqrt(leaning), 1 / leaning)))
    turn = part / steps
    now = list(beads)
    out = [water_share(now[-1], conc_eq_l)]
    kept = [beads]
    for _ in range(PARTS):
        up = inflow
        for _ in range(steps):
            up = inflow
            for i in range(CELLS):
                x = water_share(now[i], conc_eq_l)
                now[i] = min(1.0, max(0.0, now[i] + turn * (up - x)))
                up = x
        out.append(up)
        kept.append(tuple(now))
    return Course(litres, tuple(out), tuple(kept))


def tap_eq_l(s: Softener) -> float:
    """``C``: the tap water's charges, eq/L."""
    return EQ_PER_DEGREE * s.hardness_fh


def full_l(s: Softener) -> float:
    """``Q·V/C``: the water whose hardness would fill every place."""
    return CAPACITY_EQ_L * s.resin_l / tap_eq_l(s)


def water_run(s: Softener, beads: tuple[float, ...]) -> Course:
    """Tap water through ``beads``."""
    return pour(beads, 1.0, tap_eq_l(s), s.resin_l, RUN_FULL * full_l(s))


def brine_run(s: Softener, beads: tuple[float, ...]) -> Course:
    """One regeneration's brine through ``beads``."""
    return pour(beads, 0.0, s.brine_g_l / SALT_G, s.resin_l, s.salt_g / s.brine_g_l)


def soft_l(course: Course) -> float:
    """The litres until a tenth of the hardness gets through, between two kept moments along a straight line."""
    k = next((i for i, x in enumerate(course.out) if x >= THROUGH), None)
    if k is None:
        return course.litres
    if k == 0:
        return 0.0
    before, after = course.out[k - 1], course.out[k]
    return course.litres / PARTS * (k - 1 + (THROUGH - before) / (after - before))


@dataclass(frozen=True)
class SoftenerFigures:
    #: What the beads hold, eq; the water that would fill them, and until the first hardness gets through, L.
    capacity_eq: float
    full_l: float
    soft_l: float
    #: The sodium the water takes along instead, mg/L.
    sodium_mg_l: float
    #: The least salt that could free every place, g, and the brine of one regeneration, L.
    least_salt_g: float
    brine_l: float
    #: The share of full beads that the salt frees, and the soft water they give next, L.
    freed: float
    next_l: float
    #: Lime's share of the places beside water in which half the charges are lime's: tap water's strength, the brine's.
    tap_liking: float
    brine_liking: float


def figures(s: Softener) -> SoftenerFigures:
    """The page's numbers for ``s``."""
    after = brine_run(s, (1.0,) * CELLS).beads[-1]
    capacity = CAPACITY_EQ_L * s.resin_l
    return SoftenerFigures(
        capacity_eq=capacity,
        full_l=full_l(s),
        soft_l=soft_l(water_run(s, (0.0,) * CELLS)),
        sodium_mg_l=1000 * SODIUM_G * tap_eq_l(s),
        least_salt_g=SALT_G * capacity,
        brine_l=s.salt_g / s.brine_g_l,
        freed=1 - sum(after) / CELLS,
        next_l=soft_l(water_run(s, after)),
        tap_liking=beads_share(0.5, tap_eq_l(s)),
        brine_liking=beads_share(0.5, s.brine_g_l / SALT_G),
    )
