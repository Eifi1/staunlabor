"""A blood vessel that forks (the page ``vessels``): how wide each branch must be to cost least.

A trunk carries ``Q`` and splits it between two branches. Every vessel costs twice: the heart must push the
blood through it, and the blood that fills it must be kept. Wide vessels are cheap to push through and dear to
fill, narrow ones the other way round; between lies the cheapest width.

**The two costs of a stretch of vessel** (:func:`vessel`), after C. D. Murray's "The Physiological Principle of
Minimum Work" (PNAS 12, 1926) as Wikipedia's "Murray's law" and Alarcón, Byrne and Maini (Microvascular Research
69, 2005, eqs 1 to 5) write them, for a length ``l`` and a radius ``r``: pushing, by Hagen and Poiseuille's law,
``8·μ·l·Q²/(π·r⁴)``, and keeping, ``λ·π·r²·l``. The sum is least at ``r³ = (4·Q/π)·√(μ/λ)`` (:func:`best_mm`): the
flow goes as the cube of the width. There the keeping costs twice the pushing, and the drag of the blood on the
wall, ``τ = 4·μ·Q/(π·r³)``, is ``√(λ·μ)``, the same in every vessel whatever its flow.

**The fork.** What flows in flows out, so at the cheapest widths ``d₀³ = d₁³ + d₂³``, Murray's law. For any three
widths the exponent ``x`` with ``d₀ˣ = d₁ˣ + d₂ˣ`` is found by halving (:func:`exponent`); there is one only where
the trunk is wider than both branches. :func:`by_rule` sets the branches as ``dᵢ = d₀·(Qᵢ/Q₀)^(1/x)`` under a trunk
at its cheapest: by ``x = 3``, by 2.39, which a meta-analysis of the heart's own arteries found (Taylor et al.,
Am. J. Physiol. Heart Circ. Physiol. 327, 2024), and by 2, which keeps the cross-section and the speed.

**What is assumed.** Blood of 3.5 mPa·s (Wikipedia's "Hemorheology" has 3 to 4). The price of keeping blood, ``λ``,
is not known so well: it is set here so that the cheapest drag is 1.5 Pa, the value Reneman and Hoeks (Med. Biol.
Eng. Comput. 46, 2008) name as the theory's; that makes 643 W a cubic metre. No ratio of widths depends on it.

**What it leaves out.** The pulse, the vessels' elastic walls, blood that thins as it flows faster and in narrow
vessels, the loss at the fork itself, turbulence, the angle of the branches. The flow stays as set, however narrow
a vessel is made; in a body it would fall or find another way. Reneman and Hoeks report that the drag measured in
living arteries is far from the same everywhere, and that the exponent is possibly 2 in large arteries and about 3
in arterioles.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: μ, blood's viscosity, Pa·s; τ, the drag on the wall at the cheapest width, Pa; λ = τ²/μ, the power it takes to
#: keep a cubic metre of blood, W/m³.
VISCOSITY = 0.0035
BEST_DRAG_PA = 1.5
UPKEEP_W_M3 = BEST_DRAG_PA**2 / VISCOSITY
#: The rules' exponents: Murray's, the one measured in the heart's arteries, and the one that keeps the cross-section.
CUBES = 3.0
CORONARY = 2.39
SQUARES = 2.0
#: The sliders' ends: the trunk's flow, mL/min; the upper branch's share of it; the widths, mm.
FLOW_ML_MIN = (1.0, 5.0)
SHARE = (0.2, 0.8)
WIDTH_MM = (0.2, 2.5)
#: A width this near the cheapest, as a share of it, counts as the cheapest: it costs under 0.1 % more.
NEAR = 0.015
#: One mL/min in m³/s, and one W/m in µW a centimetre.
ML_MIN = 1e-6 / 60
UW_CM = 1e4
#: The halvings that find the exponent.
HALVINGS = 200
#: An extra cost under this share is rounding: the fork is at its cheapest.
ROUNDING = 1e-12


@dataclass(frozen=True)
class Setup:
    #: The trunk's flow, mL/min, and the share of it the upper branch takes.
    flow_ml_min: float = 2.5
    share: float = 0.5
    #: The three inner widths (diameters), mm.
    trunk_mm: float = 1.4
    upper_mm: float = 0.6
    lower_mm: float = 0.6

    def __post_init__(self) -> None:
        if not FLOW_ML_MIN[0] <= self.flow_ml_min <= FLOW_ML_MIN[1]:
            raise ValueError("the trunk carries 1 to 5 mL a minute")
        if not SHARE[0] <= self.share <= SHARE[1]:
            raise ValueError("the upper branch takes 20 to 80 % of the flow")
        for width in (self.trunk_mm, self.upper_mm, self.lower_mm):
            if not WIDTH_MM[0] <= width <= WIDTH_MM[1]:
                raise ValueError("a vessel is 0.2 to 2.5 mm wide")


@dataclass(frozen=True)
class Vessel:
    width_mm: float
    best_mm: float
    #: "narrow", "wide" or "best": which side of the cheapest width it is on.
    way: str
    #: What a centimetre costs, µW: pushing, keeping, both, and both at the cheapest width.
    push_uw: float
    keep_uw: float
    cost_uw: float
    least_uw: float
    #: The drag of the blood on the wall, Pa; its mean speed, mm/s; the pressure lost a centimetre, Pa.
    drag_pa: float
    speed_mm_s: float
    drop_pa: float
    #: That pressure as many times the cheapest width's.
    drop_times: float


def best_mm(flow_ml_min: float) -> float:
    """``d = 2·((4·Q/π)·√(μ/λ))^(1/3)``: the width that costs least for a flow."""
    flow = flow_ml_min * ML_MIN
    return 2000 * (4 * flow / math.pi * math.sqrt(VISCOSITY / UPKEEP_W_M3)) ** (1 / 3)


def _costs(flow_ml_min: float, width_mm: float) -> tuple[float, float]:
    """Pushing and keeping, µW a centimetre."""
    flow, r = flow_ml_min * ML_MIN, width_mm / 2000
    push = 8 * VISCOSITY * flow**2 / (math.pi * r**4)
    return push * UW_CM, UPKEEP_W_M3 * math.pi * r**2 * UW_CM


def vessel(flow_ml_min: float, width_mm: float) -> Vessel:
    """A centimetre of a vessel this wide that carries this flow."""
    flow, r = flow_ml_min * ML_MIN, width_mm / 2000
    best = best_mm(flow_ml_min)
    push, keep = _costs(flow_ml_min, width_mm)
    off = width_mm / best - 1
    return Vessel(
        width_mm=width_mm,
        best_mm=best,
        way="best" if abs(off) <= NEAR else "wide" if off > 0 else "narrow",
        push_uw=push,
        keep_uw=keep,
        cost_uw=push + keep,
        least_uw=sum(_costs(flow_ml_min, best)),
        drag_pa=4 * VISCOSITY * flow / (math.pi * r**3),
        speed_mm_s=1000 * flow / (math.pi * r**2),
        drop_pa=8 * VISCOSITY * flow / (math.pi * r**4) / 100,
        drop_times=(best / width_mm) ** 4,
    )


def exponent(trunk_mm: float, upper_mm: float, lower_mm: float) -> float | None:
    """The ``x`` with ``d₀ˣ = d₁ˣ + d₂ˣ``; None where a branch is as wide as the trunk or wider."""
    if max(upper_mm, lower_mm) >= trunk_mm:
        return None
    a, b = upper_mm / trunk_mm, lower_mm / trunk_mm
    low, high = 0.0, 1.0
    while a**high + b**high > 1:
        high *= 2
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if a**mid + b**mid > 1:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def by_rule(s: Setup, x: float) -> Setup:
    """The trunk at its cheapest, the branches ``d₀·(Qᵢ/Q₀)^(1/x)``: at ``x = 3`` they are at theirs too."""
    trunk = best_mm(s.flow_ml_min)
    return replace(s, trunk_mm=trunk, upper_mm=trunk * s.share ** (1 / x), lower_mm=trunk * (1 - s.share) ** (1 / x))


@dataclass(frozen=True)
class VesselsFigures:
    trunk: Vessel
    upper: Vessel
    lower: Vessel
    #: What the fork costs beyond the least, as a share of it, a centimetre of each vessel.
    extra: float
    #: The fork's exponent, None where the trunk is not the widest.
    exponent: float | None


def figures(s: Setup) -> VesselsFigures:
    """The page's numbers for a fork."""
    trunk = vessel(s.flow_ml_min, s.trunk_mm)
    upper = vessel(s.flow_ml_min * s.share, s.upper_mm)
    lower = vessel(s.flow_ml_min * (1 - s.share), s.lower_mm)
    cost = trunk.cost_uw + upper.cost_uw + lower.cost_uw
    least = trunk.least_uw + upper.least_uw + lower.least_uw
    extra = cost / least - 1
    return VesselsFigures(
        trunk=trunk,
        upper=upper,
        lower=lower,
        extra=extra if extra > ROUNDING else 0.0,
        exponent=exponent(s.trunk_mm, s.upper_mm, s.lower_mm),
    )
