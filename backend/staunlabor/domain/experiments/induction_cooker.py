"""The hob that stays cold (the page ``inductionhob``): a flat coil under a glass
plate, a pan on top, and how much of the coil's power becomes heat in the pan.

The current in the coil goes to and fro some 24,000 times a second, and so does
its magnetic field. The field drives currents round in the pan's bottom, and
these heat the metal they run through. The glass conducts no current, so no heat
arises in it; it gets warm mainly from the hot pan, a little from the coil below. How hot the metal gets depends on how thin
the layer is that the current is squeezed into: thin in magnetic steel, five times
thicker in aluminium, which conducts well besides.

**Sources.** J. Acero, I. Lope, C. Carretero, J. M. Burdío, "Adapting of
Non-Metallic Cookware for Induction Heating Technology via Thin-Layer Non-Magnetic
Conductive Coatings", *IEEE Access* 8 (2020), doi:10.1109/ACCESS.2020.2965209: the
resistance a conducting layer adds to a coil (their equations 2 to 5), the
efficiency (1), the winding's resistance (8), and the simulated coil of 25 turns.
English Wikipedia, "Induction cooking" (its table after Moreland 1973, and the
sheet resistance), "Skin effect", "Aluminium foil", "Specific heat capacity".
M. Sweeney, J. Dols, B. Fortenbery, F. Sharp, "Induction Cooking Technology Design
and Assessment", ACEEE Summer Study 2014: the measured efficiencies.

**The skin** (:func:`skin_m`). ``δ = √(2ρ/(ωμ))``: how deep the current is before
it has fallen to 1/e.

**The sheet's resistance** (:func:`sheet_ohm`). A square of the bottom, whatever
its size: ``ρ/δ`` where it is much thicker than the skin, ``ρ/d`` where it is much
thinner; in between, derived here for a sheet with the field on one side,
``Re[ρ·γ·coth(γd)]`` with ``γ = (1 + j)/δ``. The current at a depth follows from
the same field (:func:`current_share`): ``|cosh(γ(d − x))/cosh(γd)|``.

**The pan as the coil feels it** (:func:`pan_ohm`). Acero's equations (2) to (5),
summed over the coil's turns as rings: the real part of
``jωμ₀π·∫ φ_eq(β)·e^(−2βz)·[Σ aᵢJ₁(aᵢβ)]² dβ``, up to 2000 a metre by the midpoint
rule in ``v = √(β/2000)``: near naught the integrand has odd powers of ``β``, which
cost equal steps in ``β`` a ten-thousandth. ``J₁`` is the bucket radio's.

**The hob** (:func:`figures`). It gives as much current as the asked power needs,
``P = I²·R_pan``, but no more than 30 A (rms, chosen here). The same current heats
the coil, ``I²·R_coil``. The water, one litre from 20 °C, takes ``m·c·ΔT``.

**What the Wikipedia table has wrong.** Copper's resistivity there is 0.00173, but
its own skin depth and sheet resistance follow from 0.0173 µΩ·m, as copper has it.

**What it leaves out.** The ferrite under a real coil, which strengthens the field.
Hysteresis, the heat of turning the iron's magnetism over (under a tenth, says
Wikipedia). The steel's permeability is a constant 200 here, while in truth it
falls as the field grows. The coil's own losses that rise with the frequency (its
strands heat each other), the electronics' losses, the pan's edge. All heat that
the water loses on its way to boiling, so a weak setting looks better than it is.
And a real hob notices a pan it cannot heat, and switches off.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.bucket_radio import bessel_j1

MU_0 = 4e-7 * math.pi

#: The metals: resistivity in Ω·m and relative permeability, from Wikipedia's table
#: (Moreland 1973); copper's ten times its misprinted value.
METALS: dict[str, tuple[float, float]] = {
    "steel": (0.23e-6, 200.0),
    "magnetic": (0.622e-6, 200.0),
    "stainless": (0.74e-6, 1.0),
    "aluminium": (0.0285e-6, 1.0),
    "copper": (0.0173e-6, 1.0),
}

#: Acero's simulated coil: 25 turns from 25 to 75 mm, of 30 strands 0.2 mm across.
TURNS = 25
INNER_M = 0.025
OUTER_M = 0.075
STRANDS = 30
STRAND_M = 0.2e-3
WIRE_S_M = 5.8e7
#: The most current the page's hob gives, rms (chosen).
MOST_A = 30.0

#: The integral's end and its steps.
LAST_PER_M = 2000.0
STEPS = 200

#: The water: one litre from 20 °C to boiling.
WATER_KG = 1.0
WATER_J_KG_K = 4184.0
COLD_C = 20.0
BOIL_C = 100.0


@dataclass(frozen=True)
class Setup:
    #: The bottom's metal, one of :data:`METALS`.
    metal: str = "steel"
    #: How thick the bottom is, mm.
    thickness_mm: float = 3.0
    #: From the coil up to the bottom, mm: the glass, and air if the pan is lifted.
    gap_mm: float = 5.0
    #: How often the current goes to and fro, thousands a second.
    khz: float = 24.0
    #: The power asked for in the pan, W.
    asked_w: float = 1800.0

    def __post_init__(self) -> None:
        if self.metal not in METALS:
            raise ValueError(f"no metal {self.metal!r}")
        if not (math.isfinite(self.thickness_mm) and 0.001 <= self.thickness_mm <= 20):
            raise ValueError("the bottom is 0.001 to 20 mm thick")
        if not (math.isfinite(self.gap_mm) and 4 <= self.gap_mm <= 100):
            raise ValueError("the pan is 4 to 100 mm above the coil")
        if not (math.isfinite(self.khz) and 10 <= self.khz <= 200):
            raise ValueError("the coil runs at 10 to 200 kHz")
        if not (math.isfinite(self.asked_w) and 50 <= self.asked_w <= 5000):
            raise ValueError("the hob is asked for 50 to 5000 W")


def skin_m(s: Setup) -> float:
    """``δ = √(2ρ/(ωμ₀μ_r))``: where the current has fallen to 1/e."""
    rho, mu_r = METALS[s.metal]
    return math.sqrt(2 * rho / (2 * math.pi * s.khz * 1000 * MU_0 * mu_r))


def sheet_ohm(s: Setup) -> float:
    """``Re[ρ·γ·coth(γd)]``, ``γ = (1 + j)/δ``: what a square of the bottom resists,
    the field on its lower side; ``ρ/δ`` for a thick one, ``ρ/d`` for a thin one."""
    gamma = (1 + 1j) / skin_m(s)
    back = cmath.exp(-2 * gamma * s.thickness_mm / 1000)
    return (METALS[s.metal][0] * gamma * (1 + back) / (1 - back)).real


def current_share(s: Setup, share: float) -> float:
    """``|cosh(γ(d − x))/cosh(γd)|``: the current at ``x = share·d`` above the
    bottom's lower face, over that at the face."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a place in the bottom is between its two faces")
    gamma_d = (1 + 1j) / skin_m(s) * s.thickness_mm / 1000
    return abs((cmath.exp(-gamma_d * share) + cmath.exp(-gamma_d * (2 - share))) / (1 + cmath.exp(-2 * gamma_d)))


def coil_ohm() -> float:
    """``n·MLT/(n_s·σ·π·r_s²)``: the winding's own resistance, its strands so thin
    that the current fills them."""
    length = TURNS * math.pi * (INNER_M + OUTER_M)
    return length / (STRANDS * WIRE_S_M * math.pi * (STRAND_M / 2) ** 2)


def beta_at(k: int) -> float:
    """``β`` in the middle of the integral's step ``k``."""
    return LAST_PER_M * ((k + 0.5) / STEPS) ** 2


@lru_cache(maxsize=1)
def coil_shape() -> tuple[float, ...]:
    """``[Σ aᵢ·J₁(aᵢβ)]²`` at every step of the integral, the turns as rings."""
    radii = [INNER_M + (OUTER_M - INNER_M) * i / (TURNS - 1) for i in range(TURNS)]
    return tuple(sum(a * bessel_j1(a * beta_at(k)) for a in radii) ** 2 for k in range(STEPS))


def pan_ohm(s: Setup) -> float:
    """``Re[jωμ₀π·∫ φ_eq·e^(−2βz)·[Σ aᵢJ₁(aᵢβ)]² dβ]``: the resistance the pan adds to
    the coil, so that ``I²`` times it is the heat in the pan."""
    rho, mu_r = METALS[s.metal]
    omega = 2 * math.pi * s.khz * 1000
    shape = coil_shape()
    total = 0.0
    for k in range(STEPS):
        beta = beta_at(k)
        eta = cmath.sqrt(beta * beta + 1j * omega * MU_0 * mu_r / rho)
        phi = (beta * mu_r - eta) / (beta * mu_r + eta)
        back = cmath.exp(-2 * eta * s.thickness_mm / 1000)
        seen = phi * (1 - back) / (1 - phi * phi * back)
        # Re[j·z] is −Im z; dβ = 2·√(β·LAST)·dv.
        total -= seen.imag * math.exp(-2 * beta * s.gap_mm / 1000) * shape[k] * 2 * math.sqrt(beta * LAST_PER_M)
    return omega * MU_0 * math.pi * total / STEPS


@dataclass(frozen=True)
class InductionhobFigures:
    #: δ, mm, and the resistance of a square of the bottom, mΩ.
    skin_mm: float
    sheet_mohm: float
    #: What the pan adds to the coil's circuit, Ω.
    pan_ohm: float
    #: The coil's current, rms, and whether it is the most the hob gives.
    coil_a: float
    limited: bool
    #: The heat in the pan and in the coil, W, and the pan's share of the two.
    pan_w: float
    coil_w: float
    share: float
    #: A litre from 20 °C to boiling, s, if the water kept all heat.
    boil_s: float
    #: The current at the bottom's upper face, over that at the lower.
    far_share: float


def figures(s: Setup) -> InductionhobFigures:
    """The page's numbers for ``s``."""
    pan, coil = pan_ohm(s), coil_ohm()
    wanted = math.sqrt(s.asked_w / pan)
    amps = min(MOST_A, wanted)
    heat = amps * amps * pan
    return InductionhobFigures(
        skin_mm=skin_m(s) * 1000,
        sheet_mohm=sheet_ohm(s) * 1000,
        pan_ohm=pan,
        coil_a=amps,
        limited=wanted > MOST_A,
        pan_w=heat,
        coil_w=amps * amps * coil,
        share=pan / (pan + coil),
        boil_s=WATER_KG * WATER_J_KG_K * (BOIL_C - COLD_C) / heat,
        far_share=current_share(s, 1.0),
    )
