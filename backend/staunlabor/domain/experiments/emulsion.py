"""Oil and water, for good (the page ``mayonnaise``): a bowl of oil, egg yolk and a little water, whisked.

Two questions, two parts. **Do the drops stay drops?** Whisking makes them; bare ones run together again until the yolk covers
what surface is left. **Does it stand?** The oil's share of the volume says whether the drops have room, touch, or press each
other flat.

**The coat** (:func:`covered_m2`). Yolk covers the oil with 1 to 3 mg a square metre (E. Widerström and R. Öhman, "Mayonnaise:
Quality and Catastrophic Phase Inversion", Lund University 2017, after Le Denmat and others 2000); the middle, 2 mg, is taken
here, and as protein, of which yolk has 15.86 % (Wikipedia, "Yolk"). All of it is taken to go to the drops.

**The drops' size** (:func:`smallest_um`). Drops ``d`` across that hold the volume ``V`` have the surface ``6·V/d``. What whisking
makes beyond the coat's reach merges until the coat closes: limited coalescence, ``D = 6·V·Γ/m`` (V. Schmitt, M. Destribats and
R. Backov, C. R. Physique 15 (2014) 761, eq. (2), there for solid particles).

**On the way there** (:func:`size_um`), a model made here: a drop merges the more often the more of it is bare, ``dN/dt =
−(1 − θ)·N`` with ``θ = d/D``, time counted in the mean life of a wholly bare drop. With ``N ~ 1/d³`` that is the logistic
equation ``dd/dt = d·(1 − d/D)/3``. How long such a life is in seconds is not said.

**The stiffness** (:func:`stiffness_pa`). From ``φ_J = 0.64`` on the drops are pressed together and the emulsion springs back:
``G = 1.6·φ·(φ − φ_J)·γ/R`` (Mason, Bibette and Weitz 1995, as F. Scheffold, F. Cardinaux and T. G. Mason give it,
arXiv:1305.5182, fig. 2), for drops of one size. The oil's tension against water, 11.63 mN/m, is the one measured with one
of the yolk's proteins, phosvitin, on soybean oil (doi:10.1039/d6ra06516c).

**The ceiling**: 84 % oil, the most that can be used in production (the Lund thesis, after Duncan 2004). Yolk is counted as
water phase, a gram as a millilitre.

**What it leaves out.** The stress the emulsion bears before it flows: ``stands`` says that it springs back, not that it would
stay put in a tilted glass, which just above 64 % it hardly would. Drops of many sizes, which pack closer, so that both borders lie higher; the threads of protein between
drops; thin emulsions slowly creaming; the whisk itself, whose drop size is set by hand; temperature, salt and acid.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Γ: what a square metre of oil surface takes of the yolk's protein, g; the source has 1 to 3 mg.
COAT_G_M2 = 0.002
#: The protein in a gram of yolk.
PROTEIN = 0.1586
#: γ: the oil's tension against water with a yolk protein in it, N/m.
TENSION_N_M = 0.01163
#: φ_J: from here on drops of one size touch.
JAMMED = 0.64
#: The most oil that can be used in production, as a share.
CEILING = 0.84
#: The factor of the stiffness formula.
SPRING = 1.6

OIL_ML = (10.0, 1000.0)
YOLK_G = (0.0, 34.0)
WATER_ML = (5.0, 200.0)
WHISK_UM = (2.0, 100.0)


@dataclass(frozen=True)
class Bowl:
    #: V: the oil, mL.
    oil_ml: float = 150.0
    #: The yolk, g; one of a large egg has 17.
    yolk_g: float = 17.0
    #: Vinegar, lemon juice or water beside it, mL.
    water_ml: float = 20.0
    #: How large the drops are that the whisk makes, µm across.
    whisk_um: float = 5.0

    def __post_init__(self) -> None:
        for name, (low, high) in (
            ("oil_ml", OIL_ML),
            ("yolk_g", YOLK_G),
            ("water_ml", WATER_ML),
            ("whisk_um", WHISK_UM),
        ):
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")


def covered_m2(yolk_g: float) -> float:
    """``m/Γ``: the surface this much yolk can cover, m²."""
    return yolk_g * PROTEIN / COAT_G_M2


def surface_m2(oil_ml: float, drop_um: float) -> float:
    """``6·V/d``: the surface of the oil in drops this large, m²; mL over µm make m² as they stand."""
    return 6 * oil_ml / drop_um


def smallest_um(oil_ml: float, yolk_g: float) -> float | None:
    """``D = 6·V·Γ/m``: the smallest drops the yolk can cover all round, µm; none without yolk."""
    return 6 * oil_ml / covered_m2(yolk_g) if yolk_g > 0 else None


def size_um(bowl: Bowl, lives: float) -> float:
    """How large the drops are ``lives`` mean lives of a bare drop after the whisk stops, µm."""
    if not (math.isfinite(lives) and lives >= 0):
        raise ValueError("the time must be naught or more")
    start = bowl.whisk_um
    end = smallest_um(bowl.oil_ml, bowl.yolk_g)
    if end is None:
        return start * math.exp(lives / 3)
    if end <= start:
        return start
    return end / (1 + (end / start - 1) * math.exp(-lives / 3))


def stiffness_pa(share: float, drop_um: float) -> float:
    """``G = 1.6·φ·(φ − φ_J)·γ/R``: how stiffly the emulsion springs back, Pa; naught while the drops have room."""
    return SPRING * share * max(0.0, share - JAMMED) * TENSION_N_M / (drop_um * 1e-6 / 2)


def most_by_water_ml(yolk_g: float, water_ml: float) -> float:
    """The oil that makes 84 % with this yolk and water, mL."""
    return CEILING / (1 - CEILING) * (yolk_g + water_ml)


def most_by_coat_ml(yolk_g: float, drop_um: float) -> float:
    """The oil whose drops this yolk can cover, mL."""
    return covered_m2(yolk_g) * drop_um / 6


@dataclass(frozen=True)
class Figures:
    #: φ: the oil's share of the volume.
    share: float
    #: The surface of the drops as whisked, and what the yolk can cover, m².
    surface_m2: float
    covered_m2: float
    #: How much of the whisked drops' surface is covered, naught to one.
    coat: float
    #: The drops once nothing merges any more, µm; none without yolk.
    final_um: float | None
    #: G: the stiffness, Pa; none where no emulsion is left: without yolk, or above the ceiling.
    stiffness_pa: float | None
    #: The most oil by the water and by the coat, mL.
    most_by_water_ml: float
    most_by_coat_ml: float
    #: ``splits`` without yolk, ``breaks`` above the ceiling, ``stands`` where the drops press, else ``runs``.
    state: str


def _state(bowl: Bowl, share: float) -> str:
    if bowl.yolk_g == 0:
        return "splits"
    if share > CEILING:
        return "breaks"
    return "stands" if share > JAMMED else "runs"


def figures(bowl: Bowl) -> Figures:
    """Everything the page shows of this bowl."""
    share = bowl.oil_ml / (bowl.oil_ml + bowl.yolk_g + bowl.water_ml)
    surface = surface_m2(bowl.oil_ml, bowl.whisk_um)
    covered = covered_m2(bowl.yolk_g)
    smallest = smallest_um(bowl.oil_ml, bowl.yolk_g)
    final = None if smallest is None else max(bowl.whisk_um, smallest)
    state = _state(bowl, share)
    holds = final is not None and state != "breaks"
    return Figures(
        share=share,
        surface_m2=surface,
        covered_m2=covered,
        coat=min(1.0, covered / surface),
        final_um=final,
        stiffness_pa=stiffness_pa(share, final) if holds and final is not None else None,
        most_by_water_ml=most_by_water_ml(bowl.yolk_g, bowl.water_ml),
        most_by_coat_ml=most_by_coat_ml(bowl.yolk_g, bowl.whisk_um),
        state=state,
    )
