"""Yellow without yellow (the page ``metamer``): a screen with three lamps, red, green and blue, beside a lemon in
daylight; when all three kinds of the eye's cones answer alike, the two lights are one colour, whatever they are made of.

**The lamps** (:data:`LAMPS_NM`). Three single wavelengths, 630, 532 and 467 nm, as a laser projector might have them.
They were chosen here so that their places in the CIE's chart are, within 0.002, those of Recommendation ITU-R BT.2020
for red, green and blue. At full strength together they give the screen's white, the CIE's daylight D65. A
level, 0 to 1, is a lamp's share of that strength, in light, not in the number a computer writes for a pixel.

**The light to match** (:func:`wanted_light`). Either a thing in daylight, D65 times how much of each wavelength it
throws back (:mod:`sodium_lamp`'s tables: fields of a colour chart, measured by Ohta; no lemon was measured), the
daylight at :data:`LIT` of the screen's white; or light of one wavelength, as strong as makes the hardest-worked lamp
stand at :data:`LIT`.

**The eye** (:func:`cones`). Three sums, the light times a cone's sensitivity. The sensitivities are the CIE's standard
observer of 1931 (:mod:`colour`) through the Hunt-Pointer-Estevez matrix, normalised to D65; so the screen's white is
100 points for each kind. Two lights with the same three sums are the same to this eye: metamers. The page counts them as
equal within :data:`NEAR` points; that bound is the page's own, no measured threshold.

**The mixture that does it** (:func:`needed`). Three equations, three unknowns, solved by Cramer's rule. A level below
naught means the colour lies outside the three lamps' triangle: no such mixture exists. :func:`settle` then leaves that
lamp dark, one way of several to give the colour up.

**An eye with two kinds of cones** (``eye``). The third sum is struck out, so two lamps are enough, and :func:`settle`
looks for two. That is dichromacy; anomalous trichromacy, whose third kind is there but shifted, is left out, and so is
what such a person sees: the model says only which lights are alike.

**What it leaves out.** The rods and dim light, the eye's getting used to a light, what stands round the colour, and that
people's cones and lenses differ: a match for this standard eye is a little off for a real one, the more so with single
wavelengths.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments.sodium_lamp import DAYLIGHT, REFLECTANCE

Triple = tuple[float, float, float]

#: The screen's red, green and blue lamp, nm.
LAMPS_NM: Triple = (630.0, 532.0, 467.0)
#: An ordinary screen's red, green and blue in the CIE's chart (sRGB), for the page's chart.
ORDINARY_XY: tuple[tuple[float, float], ...] = ((0.64, 0.33), (0.3, 0.6), (0.15, 0.06))
#: From ``X, Y, Z`` to the answers of the L, M and S cones (Hunt-Pointer-Estevez, normalised to D65).
TO_CONES: tuple[Triple, ...] = ((0.4002, 0.7076, -0.0808), (-0.2263, 1.1653, 0.0457), (0.0, 0.0, 0.9182))
#: Daylight on the things as a share of the screen's white, and the strongest lamp's level for a single wavelength.
LIT = 0.8
#: How far a cone's two answers may lie apart and still count as equal, points of the white's 100.
NEAR = 1.0
#: The levels the page's sliders have: steps of half a per cent.
LEVEL_STEPS = 200
#: A single wavelength's bounds, nm.
FROM_NM, TO_NM = 440.0, 660.0

THINGS: tuple[str, ...] = ("yellow", "orange", "blue", "white")
#: The cones each eye has: 0 is L, 1 is M, 2 is S.
EYES: dict[str, tuple[int, ...]] = {"all": (0, 1, 2), "no_l": (1, 2), "no_m": (0, 2), "no_s": (0, 1)}
#: The pairs of lamps tried for an eye with two kinds of cones, in this order.
PAIRS: tuple[tuple[int, int], ...] = ((1, 2), (0, 2), (0, 1))


@dataclass(frozen=True)
class Setup:
    #: What is to be matched, a thing in daylight or one wavelength (``pure``), and that wavelength, nm.
    target: Literal["yellow", "orange", "blue", "white", "pure"] = "yellow"
    nm: float = 580.0
    eye: Literal["all", "no_l", "no_m", "no_s"] = "all"
    #: The lamps' levels.
    red: float = 0.7
    green: float = 0.2
    blue: float = 0.3

    def __post_init__(self) -> None:
        if self.target != "pure" and self.target not in THINGS:
            raise ValueError("no such thing to match")
        if self.eye not in EYES:
            raise ValueError("no such eye")
        if not FROM_NM <= self.nm <= TO_NM:
            raise ValueError(f"the single wavelength is {FROM_NM:g} to {TO_NM:g} nm")
        if not all(0 <= level <= 1 for level in (self.red, self.green, self.blue)):
            raise ValueError("a lamp's level is 0 to 1")


def chromaticity(xyz: Sequence[float]) -> tuple[float, float]:
    """The colour's place in the CIE's chart, ``x`` and ``y``."""
    total = sum(xyz)
    return xyz[0] / total, xyz[1] / total


def cones(xyz: Sequence[float]) -> Triple:
    """The answers of the L, M and S cones, the screen's white 100 each."""
    long, middle, short = (100 * (row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2]) for row in TO_CONES)
    return long, middle, short


def _sum_of(light: Sequence[tuple[float, float]]) -> Triple:
    x = y = z = 0.0
    for nm, strength in light:
        mx, my, mz = colour.matching(nm)
        x += strength * mx
        y += strength * my
        z += strength * mz
    return x, y, z


def _det(a: Sequence[float], b: Sequence[float], c: Sequence[float]) -> float:
    return a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1])


def _solve(columns: Sequence[Triple], wanted: Triple) -> Triple:
    """How much of each column adds up to ``wanted`` (Cramer's rule)."""
    a, b, c = columns
    whole = _det(a, b, c)
    return _det(wanted, b, c) / whole, _det(a, wanted, c) / whole, _det(a, b, wanted) / whole


@lru_cache(maxsize=1)
def _day_scale() -> float:
    """What makes D65's ``Y`` over the table's steps 1."""
    return 1 / _sum_of(tuple(zip(colour.WAVELENGTHS_NM, DAYLIGHT, strict=True)))[1]


@lru_cache(maxsize=1)
def lamps() -> tuple[Triple, Triple, Triple]:
    """``X, Y, Z`` of each lamp at full strength: together D65, ``Y`` = 1."""
    scale = _day_scale()
    x, y, z = _sum_of(tuple(zip(colour.WAVELENGTHS_NM, DAYLIGHT, strict=True)))
    lines = [colour.matching(nm) for nm in LAMPS_NM]
    strengths = _solve(lines, (scale * x, scale * y, scale * z))
    red, green, blue = ((s * line[0], s * line[1], s * line[2]) for s, line in zip(strengths, lines, strict=True))
    return red, green, blue


def mixture(levels: Sequence[float]) -> Triple:
    """``X, Y, Z`` of the lamps at ``levels``: lights add."""
    r, g, b = lamps()
    x, y, z = (levels[0] * r[k] + levels[1] * g[k] + levels[2] * b[k] for k in range(3))
    return x, y, z


def needed(xyz: Triple) -> Triple:
    """The three lamps' levels that match ``xyz``; one below naught: no mixture does."""
    return _solve(lamps(), xyz)


def wanted_light(setup: Setup) -> tuple[tuple[float, float], ...]:
    """The light to match: each wavelength, nm, with its strength."""
    if setup.target == "pure":
        return ((setup.nm, LIT / max(needed(colour.matching(setup.nm)))),)
    scale = LIT * _day_scale()
    back = REFLECTANCE[setup.target]
    return tuple(
        (float(nm), scale * day * share) for nm, day, share in zip(colour.WAVELENGTHS_NM, DAYLIGHT, back, strict=True)
    )


def _pair(answers: Triple, eye: str) -> Triple | None:
    """Two lamps that give this eye's two cones ``answers``, or None where no pair can."""
    first, second = EYES[eye]
    lit = [cones(lamp) for lamp in lamps()]
    for a, b in PAIRS:
        whole = lit[a][first] * lit[b][second] - lit[b][first] * lit[a][second]
        level_a = (answers[first] * lit[b][second] - lit[b][first] * answers[second]) / whole
        level_b = (lit[a][first] * answers[second] - answers[first] * lit[a][second]) / whole
        if 0 <= level_a <= 1 and 0 <= level_b <= 1:
            levels = [0.0, 0.0, 0.0]
            levels[a], levels[b] = level_a, level_b
            return levels[0], levels[1], levels[2]
    return None


def settle(setup: Setup) -> Triple:
    """The levels that match, on the sliders' steps: two lamps for an eye with two kinds of cones where two can, else all
    three, a lamp that would have to be below naught left dark."""
    wanted = _sum_of(wanted_light(setup))
    levels = (_pair(cones(wanted), setup.eye) if setup.eye != "all" else None) or needed(wanted)
    red, green, blue = (math.floor(min(1.0, max(0.0, v)) * LEVEL_STEPS + 0.5) / LEVEL_STEPS for v in levels)
    return red, green, blue


@dataclass(frozen=True)
class MetamerFigures:
    #: ``X, Y, Z`` of the light to match and of the screen's mixture, the screen's white ``Y`` = 1.
    wanted_xyz: Triple
    mixed_xyz: Triple
    #: The L, M and S cones' answers to either, points.
    wanted: Triple
    mixed: Triple
    #: The cone this eye has whose answers lie furthest apart, by how many points, and whether that counts as equal.
    worst: int
    apart: float
    alike: bool
    #: The same distance for an eye with all three kinds.
    apart_all: float
    #: The three levels an eye with all its cones needs; the lamp that would have to be below naught, or -1.
    needed: Triple
    beyond: int


def figures(setup: Setup) -> MetamerFigures:
    """The page's numbers for ``setup``."""
    wanted_xyz = _sum_of(wanted_light(setup))
    mixed_xyz = mixture((setup.red, setup.green, setup.blue))
    wanted, mixed = cones(wanted_xyz), cones(mixed_xyz)
    gaps = [abs(there - here) for there, here in zip(wanted, mixed, strict=True)]
    worst = EYES[setup.eye][0]
    for k in EYES[setup.eye][1:]:
        # By more than rounding: in a perfect match all three are naught but for the last digits.
        if gaps[k] > gaps[worst] + 1e-9:
            worst = k
    levels = needed(wanted_xyz)
    least = min(levels)
    return MetamerFigures(
        wanted_xyz=wanted_xyz,
        mixed_xyz=mixed_xyz,
        wanted=wanted,
        mixed=mixed,
        worst=worst,
        apart=gaps[worst],
        alike=gaps[worst] <= NEAR,
        apart_all=max(gaps),
        needed=levels,
        beyond=levels.index(least) if least < -1e-9 else -1,
    )
