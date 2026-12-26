"""Bread dough rises (the page ``dough``): yeast makes the gas, and the walls between the bubbles hold it for as long as they do not tear.

**The gas.** Yeast turns a molecule of glucose into two of carbon dioxide and two of ethanol (English Wikipedia, "Ethanol
fermentation"). How fast is one measurement: 157.7 mL in three hours at 30 °C from a sweet dough of 10 g of flour with 0.7 g of fresh
yeast (Timmermans et al., Foods 11, 1388, 2022), spread evenly over the time. The first gas dissolves in the dough's water, 0.1257 g in
100 mL at 30 °C (Wikipedia, "Carbon dioxide (data page)"); what comes after goes into the bubbles, which kneading put there: a tenth
of the fresh dough's volume, and no new ones come (Sliwinski, "Large-deformation properties of wheat flour and gluten dough",
thesis, Wageningen 2003, chapters I and VI).

**The wall.** As a bubble grows, its wall is stretched both ways, by the strain ``ε = ln(r/r₀)``, and thins as ``e^(−2ε)``. Its stress
is ``σ = K·e^(mε)·(dε/dt)^p``, with ``m`` and ``p`` as Sliwinski measured them. No wall is even. Where it is thinner by the share
``u``, the same pull per width acts, so ``(1 − u)·e^((m−2)a)·ȧ^p = e^((m−2)ε)·ε̇^p`` for the strain ``a`` there. With
``q = (2 − m)/p`` and ``X = (1 − u)^(1/p)`` this integrates to ``X·(1 − e^(−qa)) = 1 − e^(−qε)`` (:func:`_around`, derived here).
Below ``m = 2``, van Vliet's limit in the thesis, the thin spot runs away; above it, it falls behind only so far.

**The tear** comes when the thin spot is down to a large starch granule, 30 µm. **A wall's thickness is a reckoned one**: a
bubble's dough spread over half its surface, from the bubbles' number, which the thesis gives as 10² to 10⁵ in a cubic millimetre. In
fresh dough that is 372 µm, while two neighbours lie only some 90 to 120 µm apart at the narrowest place; it comes close to a real wall
once the bubbles touch. **Assumed**: the lower end, 100, as with more bubbles the walls would be
that thin sooner; spots 1 % thinner at the page's start, chosen because a strong flour's dough then grows fourfold, as the thesis has
it for fermentation (four to five times). Also assumed: 1.25 g/mL for dough without bubbles; ``p`` the same for every dough, Vivant's
0.24, though the thesis has 0.22 for Hereward and 0.33 for its third flour, A6/13 (with their own, 4.1 and 4.2 times); that all gas made after the first tear gets out.

**Left out**: that walls inside the dough tear first and only join two bubbles; that the dough sinks in the end; gas lost through the
skin; the yeast's slow start, the temperature (30 °C throughout), sugar running short; bubbles of many sizes; walls thin in the middle and thick
at the edge; that a dough is stretched
some ten to a hundred times more slowly than in the measurement; the oven.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Phase = Literal["dissolving", "rising", "leaking"]

#: The dough: flour and water, g, and what a millilitre of it weighs without bubbles, g (assumed).
FLOUR_G = 500.0
WATER_G = 300.0
DOUGH_G_ML = 1.25
#: The share of the fresh dough that is bubbles, and how many stand in a cubic millimetre of it.
AIR_SHARE = 0.1
BUBBLES_MM3 = 100.0
#: The gas a gram of fresh yeast makes in an hour at 30 °C, mL: 157.7 mL in 3 h from 0.7 g.
GAS_ML_G_H = 157.7 / 0.7 / 3
#: Carbon dioxide that 100 mL of water take up at 30 °C, g; a mole of it and of glucose, g; a mole of gas at 30 °C, L.
DISSOLVED_G_100ML = 0.1257
CO2_G_MOL = 44.01
GLUCOSE_G_MOL = 180.156
MOLAR_L = 8.31446261815324 * 303.15 / 101.325
#: The stiffening from which on a thin spot is safe, and how much the stress grows with the pace of stretching.
SAFE = 2.0
PACE = 0.24
#: As thin as a large starch granule, µm.
GRANULE_UM = 30.0
#: What the sliders reach: the stiffening, the thin spot's lack of thickness, %, fresh yeast, g, and the hours.
STIFFENING = (0.0, 2.4)
THINNER_PCT = (0.5, 10.0)
YEAST_G = (2.5, 20.0)
HOURS = (0.0, 4.0)

#: The volume of the dough without its bubbles, and of the bubbles kneaded in, L.
_SOLID_L = (FLOUR_G + WATER_G) / DOUGH_G_ML / 1000
_AIR_L = _SOLID_L * AIR_SHARE / (1 - AIR_SHARE)
_FRESH_L = _SOLID_L + _AIR_L
#: The fresh wall, µm, as reckoned: a bubble's share of the dough, spread over half its surface, as each wall belongs to two.
_RADIUS_MM = (3 * AIR_SHARE / BUBBLES_MM3 / (4 * math.pi)) ** (1 / 3)
_WALL_UM = 1000 * 2 * (1 - AIR_SHARE) / BUBBLES_MM3 / (4 * math.pi * _RADIUS_MM**2)


@dataclass(frozen=True)
class Dough:
    """How strongly the dough stiffens as it is stretched, by how much a wall's thinnest spot is thinner, %, and the fresh yeast, g."""

    stiffening: float = 1.6
    thinner_pct: float = 1.0
    yeast_g: float = 15.0

    def __post_init__(self) -> None:
        for name, (low, high) in {"stiffening": STIFFENING, "thinner_pct": THINNER_PCT, "yeast_g": YEAST_G}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Limit:
    """How far the dough gets."""

    #: How many times its fresh volume it has when the first wall tears, and after how many hours that is.
    rise: float
    hours: float
    #: From when on it rises at all, h: until then the gas dissolves.
    from_h: float


@dataclass(frozen=True)
class State:
    """The dough after some hours."""

    phase: Phase
    #: Its volume, L, how many times the fresh one that is, and the share of it that is gas.
    volume_l: float
    rise: float
    gas_share: float
    #: The gas the yeast has made, what of it is dissolved, and what has got away, L.
    made_l: float
    dissolved_l: float
    lost_l: float
    #: The glucose the yeast has used for it, g.
    sugar_g: float
    #: A wall between two bubbles, as reckoned, and its thinnest spot, µm; naught once that has torn.
    wall_um: float
    thin_um: float


def _soaked_l() -> float:
    """The gas the dough's water takes up, L at 30 °C."""
    return WATER_G / 100 * DISSOLVED_G_100ML / CO2_G_MOL * MOLAR_L


def _made_l(dough: Dough, hours: float) -> float:
    return GAS_ML_G_H * dough.yeast_g * hours / 1000


def _spot(dough: Dough) -> tuple[float, float]:
    """``q`` and ``X`` of the module's docstring."""
    return (SAFE - dough.stiffening) / PACE, (1 - dough.thinner_pct / 100) ** (1 / PACE)


def _thin_strain(dough: Dough, strain: float) -> float:
    """The thin spot's own strain while the wall around it has ``strain``, short of tearing."""
    q, left = _spot(dough)
    # At the limit itself the two stay in proportion; the logarithm holds on both sides of it.
    return strain / left if abs(q) < 1e-9 else -math.log1p(math.expm1(-q * strain) / left) / q


def _around(dough: Dough, thin: float) -> float:
    """The other way round: the wall's strain while its thin spot has ``thin``."""
    q, left = _spot(dough)
    return left * thin if abs(q) < 1e-9 else -math.log1p(left * math.expm1(-q * thin)) / q


def limit(dough: Dough) -> Limit:
    """Where the rise ends: the thin spot is down to a granule."""
    torn = math.log((1 - dough.thinner_pct / 100) * _WALL_UM / GRANULE_UM) / 2
    gas = _AIR_L * math.exp(3 * _around(dough, torn))
    an_hour = _made_l(dough, 1.0)
    return Limit(
        rise=(_SOLID_L + gas) / _FRESH_L,
        hours=(gas - _AIR_L + _soaked_l()) / an_hour,
        from_h=_soaked_l() / an_hour,
    )


def state(dough: Dough, hours: float) -> State:
    """The dough ``hours`` after kneading."""
    if not HOURS[0] <= hours <= HOURS[1]:
        raise ValueError(f"hours must be {HOURS[0]:g} to {HOURS[1]:g}")
    ends = limit(dough)
    made = _made_l(dough, hours)
    dissolved = min(made, _soaked_l())
    leaking = hours >= ends.hours
    gas = ends.rise * _FRESH_L - _SOLID_L if leaking else _AIR_L + made - dissolved
    strain = math.log(gas / _AIR_L) / 3
    volume = _SOLID_L + gas
    return State(
        phase="leaking" if leaking else "rising" if hours > ends.from_h else "dissolving",
        volume_l=volume,
        rise=volume / _FRESH_L,
        gas_share=gas / volume,
        made_l=made,
        dissolved_l=dissolved,
        # Never less than naught, which rounding would make of it as the wall tears.
        lost_l=max(0.0, made - dissolved - (gas - _AIR_L)) if leaking else 0.0,
        sugar_g=made / MOLAR_L / 2 * GLUCOSE_G_MOL,
        wall_um=_WALL_UM * math.exp(-2 * strain),
        thin_um=0.0
        if leaking
        else (1 - dough.thinner_pct / 100) * _WALL_UM * math.exp(-2 * _thin_strain(dough, strain)),
    )
