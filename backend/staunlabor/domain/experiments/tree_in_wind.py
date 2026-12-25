"""The tree in the wind: what a crown that folds takes off the trunk and the roots, against one that stays stiff.

**The load.** The wind pushes on the crown with ``½·ρ·C·A·u²`` (:func:`load`). ``A`` is the crown at rest, a rhombus,
"because we assume a rhomboid shape for the crown" (ForestGALES 2.5, the user manual's technical appendix, equation 9).
The drag coefficient falls with the wind, ``C = c·u^(−n)`` (equation 12), with ``c = 3.07`` and ``n = 0.75`` for Scots
pine, "with a maximum value of drag coefficient set at u = 10 m s–1 and a minimum value at u = 25 m s–1". So the load
grows as ``u²`` below 10 m/s, as ``u^(2−n)`` up to 25 m/s, and as ``u²`` again above, where nobody measured: there the
crown folds no further here. The stiff twin keeps its coefficient of 10 m/s at every speed. ``−n`` is what biology calls
the Vogel exponent; Gosselin's review (2019, arXiv 1905.08055, table 1) has −0.72 for a pine 5 m high, after Mayhead.

**The foot.** The push acts at the middle of the crown, and the leaning tree's own weight adds 13.6 per cent
(``WEIGHT``; Hale and others 2015, as the fgr package's vignette on the deflection loading factor has it).

**Two ways to go down.** The trunk snaps at ``π/32·f·MOR·d³`` (manual, equation 2), ``d`` across at breast height, where
the push's lever is 1.3 m shorter than at the ground. A trunk whose skin bears the same stress all the way down is
thicker at the foot by ``(a/(a − 1.3))^(1/3)``, ``a`` the lever: fgr's ``diam_base_fun``. The roots give way at
``C_reg·m`` (equation 1), ``m`` the stem's mass and ``C_reg`` from trees pulled over with a winch.

**The wind it stands** (:func:`figures`) follows without steps: the stiff twin's from ``u²``; the other's from it.

**The numbers** of the two species, crown, wood, stem and roots, are those of ForestGALES, Britain's forest wind-risk
model, read from the data of its R package fgr (github.com/tom-locatelli/fgr, ``ud_species_parameters``; its authors
call the package a beta). The spruce's drag, 2.35 and 0.51, is the Sitka spruce's: the manual gives the pair for that
species, and the data file has the same for the Norway spruce, without a measurement of its own named. Roots on freely draining mineral soil, shallow or deep.

**What it leaves out.** Gusts and swaying, above all: the wind here is steady, the same all over the crown, and the wind
at the crown, not a weather station's. Also neighbours that shelter, decay, wet or frozen ground, snow, and that trees in
windy places come to root more firmly (Wikipedia, "Windthrow").
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Air, kg/m³ (fgr's ``ro_default``), and what the leaning tree's own weight adds (Hale and others 2015).
AIR = 1.2226
WEIGHT = 1.136
#: The wind, m/s, from which the crown folds and up to which it was measured.
FOLDS_MS = (10.0, 25.0)
#: Where a trunk's diameter is taken, m above the ground.
BREAST_M = 1.3
#: The sliders' ends: the tree's height, m, its diameter at breast height, cm, and the wind, m/s.
HEIGHT_M = (10.0, 35.0)
DIAMETER_CM = (15.0, 60.0)
WIND_MS = (0.0, 50.0)


@dataclass(frozen=True)
class Species:
    """ForestGALES' numbers: the crown's width over the diameter in cm and its depth over the height, m (a constant and
    a slope each); the green wood's strength, Pa, and what knots leave of it; the drag's ``c`` and ``n``; the stem's
    volume, m³, a factor and the powers of the diameter in cm and of the height; its density, kg/m³; and what the roots
    hold, N m a kilogram of stem, shallow and deep."""

    width: tuple[float, float]
    depth: tuple[float, float]
    strength_pa: float
    knots: float
    drag: tuple[float, float]
    volume: tuple[float, float, float]
    density: float
    roots: tuple[float, float]


SPECIES = {
    "pine": Species(
        width=(0.7005, 0.1198),
        depth=(1.3424, 0.3156),
        strength_pa=46e6,
        knots=0.85,
        drag=(3.07, 0.75),
        volume=(8.6e-5, 1.634205, 1.079539),
        density=850.0,
        roots=(140.1, 162.9),
    ),
    "spruce": Species(
        width=(0.8524, 0.115),
        depth=(0.4206, 0.4368),
        strength_pa=36e6,
        knots=0.9,
        drag=(2.35, 0.51),
        volume=(6.8e-5, 1.827421, 0.981362),
        density=850.0,
        roots=(126.0, 146.6),
    ),
}


@dataclass(frozen=True)
class Tree:
    """The tree and its wind: ``species`` is ``pine`` (Scots pine) or ``spruce`` (Norway spruce), its ``roots`` are
    ``shallow`` or ``deep``; its height, m, its diameter at breast height, cm, and the wind at the crown, m/s."""

    species: str = "pine"
    roots: str = "shallow"
    height_m: float = 25.0
    diameter_cm: float = 30.0
    wind_ms: float = 15.0

    def __post_init__(self) -> None:
        if self.species not in SPECIES:
            raise ValueError("a pine or a spruce stands in the wind")
        if self.roots not in ("shallow", "deep"):
            raise ValueError("its roots are shallow or deep")
        for value, (low, high), name in (
            (self.height_m, HEIGHT_M, "the height in metres"),
            (self.diameter_cm, DIAMETER_CM, "the diameter in centimetres"),
            (self.wind_ms, WIND_MS, "the wind in metres a second"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name}: {low:g} to {high:g}")


@dataclass(frozen=True)
class TreeFigures:
    """The page's figures: the crown's width, depth, m, and area, m², the lever, m; the drag coefficient now and the
    stiff twin's; the push on the crown, N, and the loads at the foot of both, N m; what the trunk and the roots hold,
    N m, the lesser of the two, and whether that is the trunk; the stem's mass, kg; and the wind each of the two stands, m/s."""

    width_m: float
    depth_m: float
    area_m2: float
    lever_m: float
    drag: float
    stiff_drag: float
    push_n: float
    load_nm: float
    stiff_load_nm: float
    snap_nm: float
    uproot_nm: float
    limit_nm: float
    snaps: bool
    stem_kg: float
    stands_ms: float
    stiff_stands_ms: float


def _crown(tree: Tree) -> tuple[float, float, float, float]:
    """The crown's width and depth, m, its area as a rhombus, m², and its middle's height, m."""
    s = SPECIES[tree.species]
    width = s.width[0] + s.width[1] * tree.diameter_cm
    depth = s.depth[0] + s.depth[1] * tree.height_m
    return width, depth, width * depth / 2, tree.height_m - depth / 2


def drag(species: str, wind: float) -> float:
    """``c·u^(−n)``, held at its values of 10 and of 25 m/s beyond them."""
    c, n = SPECIES[species].drag
    low, high = FOLDS_MS
    return c * min(max(wind, low), high) ** -n


def load(tree: Tree, wind: float, stiff: bool) -> float:
    """The load at the tree's foot, N m, in a ``wind`` in m/s; ``stiff``: the crown keeps its coefficient of 10 m/s."""
    _, _, area, lever = _crown(tree)
    coefficient = drag(tree.species, 0.0 if stiff else wind)
    return WEIGHT * 0.5 * AIR * coefficient * area * wind**2 * lever


def figures(tree: Tree) -> TreeFigures:
    """The page's figures for ``tree``."""
    s = SPECIES[tree.species]
    width, depth, area, lever = _crown(tree)
    skin = math.pi / 32 * s.knots * s.strength_pa * (tree.diameter_cm / 100) ** 3
    snap = skin * lever / (lever - BREAST_M)
    stem = s.density * s.volume[0] * tree.diameter_cm ** s.volume[1] * tree.height_m ** s.volume[2]
    uproot = s.roots[tree.roots == "deep"] * stem
    limit = min(snap, uproot)

    # The stiff twin's load grows as the wind squared, so one load gives its limit.
    low, high = FOLDS_MS
    stiff = low * math.sqrt(limit / load(tree, low, True))
    n = s.drag[1]
    if stiff <= low:
        stands = stiff
    else:
        stands = low * (stiff / low) ** (2 / (2 - n))
        if stands > high:
            stands = stiff * (high / low) ** (n / 2)

    now = drag(tree.species, tree.wind_ms)
    return TreeFigures(
        width_m=width,
        depth_m=depth,
        area_m2=area,
        lever_m=lever,
        drag=now,
        stiff_drag=drag(tree.species, 0.0),
        push_n=0.5 * AIR * now * area * tree.wind_ms**2,
        load_nm=load(tree, tree.wind_ms, False),
        stiff_load_nm=load(tree, tree.wind_ms, True),
        snap_nm=snap,
        uproot_nm=uproot,
        limit_nm=limit,
        snaps=snap <= uproot,
        stem_kg=stem,
        stands_ms=stands,
        stiff_stands_ms=stiff,
    )
