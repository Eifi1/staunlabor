"""Quicksand (the page ``quicksand``): water that lifts the sand's grains turns
firm ground into a heavy liquid, and a person floats in it, sunk to the waist.

**The mixture** (:func:`density`). Grains and water, no air: with the share ``c``
of the volume in grains, ``ρ = c·ρ_s + (1 − c)·ρ_w`` (Wikipedia, "Soil
mechanics": ``ρ = (G_s + S·e)·ρ_w/(1 + e)``, full of water ``S = 1``,
``c = 1/(1 + e)``). Quartz at 2650 kg/m³ and three fifths of grains make
1990 kg/m³, the "about 2 grams" of Wikipedia's and National Geographic's.

**When the ground gives way** (:func:`critical_gradient`). Water pressed upwards
carries part of the grains' weight. Where the pressure falls by ``i`` metres of
water on every metre up, the grains press on each other with only
``1 − i/i_c`` of what they do in still water, ``i_c = (ρ − ρ_w)/ρ_w``
(Catalano, Chareyre and Barthélemy, arXiv:1304.4895, §4.1:
``i_c = (γ_sat − γ_f)/γ_f``). At ``i_c`` nothing is left: the quick condition.

**How deep one sinks** (:func:`figures`). As deep as Archimedes says: until the
mixture displaced weighs as much as the person, so the share of the body under is
``f = (m + m_l)/(ρ·V)``. For a body like water in a mixture twice as dense that is
half. Where that half ends is read off a body built up of its parts, from the
soles: P. de Leva's table (*J. Biomech.* 29, 1996, 1223–1230) of the masses and
lengths of men's and women's parts. The page's man stops at 1.03 m of 1.74 m, just
below the navel.

**Too few grains** (:data:`LOOSEST`). Grains that lie on each other fill some two fifths of the space or more
(assumed, for loose sand). Thinner mixtures would settle, and carry nobody; the model takes their grains to touch
all the same, and the figures say so (``thin``).

**What it leaves out.** The way down: how fast one sinks is not said, for the
sand's stiffness changes with every movement. The firm sand's strength: below
``i_c`` one stands on it here, while real sand softens little by little and gives
under a foot sooner. What holds a leg fast: the sand that settles round it, which
is packed and not liquid; the force to pull a foot out is not in the model.
Bubbles, clay and salt. The body is as dense everywhere, though the lungs make the
chest lighter than the legs; the arms lie on the sand and go under with the
chest; what is carried weighs down and displaces nothing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: Fresh water, kg/m³.
WATER = 1000.0
#: The parts of a body from the soles up.
PARTS = ("feet", "shanks", "thighs", "lower_trunk", "middle_trunk", "chest", "head")
#: The settings' ends: grains' share, grains' density, the push, the body's density, the load.
SOLIDS = (0.0, 0.65)
GRAIN = (2000.0, 3500.0)
GRADIENT = (0.0, 1.5)
BODY = (950.0, 1100.0)
LOAD_KG = (0.0, 120.0)
#: Grains that fill less of the volume than this do not lie on each other (assumed).
LOOSEST = 0.4


@dataclass(frozen=True)
class Person:
    """De Leva's table 4: the mean body of the people measured."""

    mass_kg: float
    height_m: float
    #: Per cent of the mass in each of :data:`PARTS`, both sides; the arms with the chest.
    shares: tuple[float, ...]
    #: The parts' lengths, metres: ankle to knee, knee to hip, hip to navel, navel to the
    #: breastbone's lower end, from there to the neck, the head; the feet's height is what is left.
    lengths_m: tuple[float, ...]


PEOPLE: dict[str, Person] = {
    "man": Person(
        73.0,
        1.741,
        (2 * 1.37, 2 * 4.33, 2 * 14.16, 11.17, 16.33, 15.96 + 2 * (2.71 + 1.62 + 0.61), 6.94),
        (0.4340, 0.4222, 0.1457, 0.2155, 0.2421, 0.2429),
    ),
    "woman": Person(
        61.9,
        1.735,
        (2 * 1.29, 2 * 4.81, 2 * 14.78, 12.47, 14.65, 15.45 + 2 * (2.55 + 1.38 + 0.56), 6.68),
        (0.4323, 0.3685, 0.1815, 0.2053, 0.2280, 0.2437),
    ),
}


@dataclass(frozen=True)
class Setup:
    #: c: the share of the volume that is grains; 0 is plain water.
    solids: float = 0.6
    #: ρ_s: the grains' density, kg/m³; quartz.
    grain_kg_m3: float = 2650.0
    #: i: how many metres of water the pressure falls by on a metre up, beyond still water.
    gradient: float = 1.2
    who: str = "man"
    #: ρ_K: the person's density, kg/m³.
    body_kg_m3: float = 1000.0
    #: m_l: what the person carries, clear of the sand.
    load_kg: float = 0.0


@dataclass(frozen=True)
class QuicksandFigures:
    #: ρ: the mixture's density, kg/m³.
    density: float
    #: i_c, and whether the push reaches it.
    critical_gradient: float
    quick: bool
    #: Firm in the model alone: too few grains to lie on each other.
    thin: bool
    #: How much of their still weight the grains still press on each other with.
    contact: float
    #: What the person and the load weigh together, N.
    weight_n: float
    #: V: the body's volume, m³.
    volume_m3: float
    #: f: the share of the body under, from 0 to 1, and how deep the soles are, m.
    share: float
    depth_m: float
    #: The part of the body at the surface; None on firm ground.
    part: str | None
    #: The whole person is under: it takes at least the body's volume of the mixture to carry the weight.
    under: bool
    #: What the person could carry before going under, kg; naught where the bare body goes under.
    most_load_kg: float


def _within(value: float, ends: tuple[float, float], what: str) -> None:
    if not (math.isfinite(value) and ends[0] <= value <= ends[1]):
        raise ValueError(f"{what} is from {ends[0]:g} to {ends[1]:g}")


def check(s: Setup) -> None:
    """Refuses what the page cannot set."""
    _within(s.solids, SOLIDS, "the grains' share")
    _within(s.grain_kg_m3, GRAIN, "the grains' density")
    _within(s.gradient, GRADIENT, "the push of the water")
    _within(s.body_kg_m3, BODY, "the body's density")
    _within(s.load_kg, LOAD_KG, "the load")
    if s.who not in PEOPLE:
        raise ValueError("the person is one of the table's")


def density(solids: float, grain_kg_m3: float) -> float:
    """``ρ = c·ρ_s + (1 − c)·ρ_w``: grains and water, kg/m³."""
    return WATER + solids * (grain_kg_m3 - WATER)


def critical_gradient(mixture: float) -> float:
    """``i_c = (ρ − ρ_w)/ρ_w``: the push that carries all the grains."""
    return (mixture - WATER) / WATER


def parts(who: str) -> list[tuple[float, float]]:
    """Each part of the body from the soles up: its length in metres and its share of the body."""
    person = PEOPLE[who]
    foot = person.height_m - sum(person.lengths_m)
    whole = sum(person.shares)
    return [(length, share / whole) for length, share in zip((foot, *person.lengths_m), person.shares, strict=True)]


def depth_at(who: str, share: float) -> tuple[float, str]:
    """How deep the soles are, metres, when ``share`` of the body is under, and the part at the surface."""
    depth, left = 0.0, share
    for name, (length, part) in zip(PARTS, parts(who), strict=True):
        if left <= part:
            return depth + length * left / part, name
        depth += length
        left -= part
    return PEOPLE[who].height_m, PARTS[-1]


def share_at(who: str, depth_m: float) -> float:
    """The share of the body under when the soles are ``depth_m`` deep: :func:`depth_at` turned round."""
    under, left = 0.0, depth_m
    for length, part in parts(who):
        if left <= length:
            return under + part * left / length
        under += part
        left -= length
    return 1.0


def buoyancy_n(who: str, body_kg_m3: float, liquid: float, depth_m: float) -> float:
    """``ρ·g·V·f``: the weight of the liquid displaced with the soles ``depth_m`` deep."""
    return liquid * G0 * PEOPLE[who].mass_kg / body_kg_m3 * share_at(who, depth_m)


def figures(s: Setup) -> QuicksandFigures:
    """The page's numbers."""
    check(s)
    mixture = density(s.solids, s.grain_kg_m3)
    needed = critical_gradient(mixture)
    quick = s.gradient >= needed
    mass = PEOPLE[s.who].mass_kg
    volume = mass / s.body_kg_m3
    wanted = (mass + s.load_kg) / (mixture * volume)
    share = min(1.0, wanted) if quick else 0.0
    depth, part = depth_at(s.who, share)
    return QuicksandFigures(
        density=mixture,
        critical_gradient=needed,
        quick=quick,
        thin=not quick and s.solids < LOOSEST,
        contact=0.0 if quick else 1 - s.gradient / needed,
        weight_n=(mass + s.load_kg) * G0,
        volume_m3=volume,
        share=share,
        depth_m=depth,
        part=part if quick else None,
        under=quick and wanted >= 1,
        most_load_kg=max(0.0, mixture * volume - mass),
    )
