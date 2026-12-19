"""The wire through the ice (the page ``wire``): a loaded wire sinks through a
block of ice and leaves it whole, a copper wire far faster than one of steel.

A classic, not a museum's exhibit: a wire is laid over a block of ice and a
weight hung from it. The wire sinks into the ice, through it and out at the
bottom, and the block stays one piece. First reported by Bottomley (*Nature*
5, 185, 1872, as Gilpin 1980 cites it); the word regelation is Tyndall's.

**Melting under the wire** (:func:`clapeyron_k_pa`, :func:`drop_k`). Ice is
less dense than water, so pressure lowers its melting point: by the Clapeyron
slope ``C = T_m·(ρ_w − ρ_i)/(ρ_i·ρ_w·L)`` (Meyer, Bellamy and Rempel, "Subtemperate
regelation exhibits power-law premelting", *Proc. R. Soc. A* 480, 20240032,
2024, their equation 2.2), 0.0743 K a megapascal with water's and ice's
densities at 0 °C and the heat of fusion. The wire's load per length ``F/ℓ``
presses on the ice below it and eases the ice above it: in Nye's picture (the
same paper) the stress round the wire is ``σ = σ₀ − τ·cos θ``, ``θ`` from the
top, ``τ = F/(π·r·ℓ)``, the load per length over half the wire's circumference,
which Drake and Shreve call the driving stress ("Pressure melting and
regelation of ice by round wires", *Proc. R. Soc. A* 332, 51, 1973). So the
ice melts at ``ΔT = C·τ`` below the melting point at the wire's foot and
freezes at ``ΔT`` above it on top (Meyer et al.'s 2.10). The load over the
wire's shadow, ``F/(d·ℓ)`` (:func:`pressure_pa`), is the pressure Telford and
Turner (*Phil. Mag.* 8, 527, 1963) and Gilpin (*J. Colloid Interface Sci.* 77,
435, 1980) quote; ``τ`` is ``2/π`` of it.

**The heat** (:func:`speed_m_s`). The water melted below flows round the wire
in a thin film and freezes again above; the heat of fusion freezing sets free
on top is what melting takes below, and it must get there by conduction,
through the wire and through the ice beside it. Nye's result, as Meyer et al.
write it (their 2.13, "eqn. (7)" of Nye's "Theory of regelation", *Phil. Mag.*
16, 1249, 1967): ``v = 2k·ΔT/(ρ_i·L·r)``, ``k = (k_wire + k_ice)/2`` "in the
limiting case of thin meltwater films". So the speed grows with the wire's
conductivity: copper, 401 W/(m·K), against stainless steel's 14.4 makes 24
times the speed, and a nylon line still sinks on the ice's own conduction.
The heat that crosses each second is ``ρ_i·L·v·d·ℓ`` (:func:`heat_w`), what
melting a strip of the wire's width takes.

**What the measurements say** (:data:`TRANSITION_PA`, not computed). Drake and
Shreve's abstract: the simple picture "predicts wire speeds that are directly
proportional to driving stress"; measured, the speeds "at a stress of about 1
bar (10⁵ Pa) jump sharply", above it "the speeds of highly conductive wires,
such as copper, are as low as one-eighth of those predicted, though those of
poorly conductive wires, such as Nylon and Chromel, are about the same as
predicted", and below it "the speeds of all wires are much less than
predicted", from solutes gathering round the wire. The engine gives Nye's
speed and says on which side of the 1 bar the wire is (:func:`figures`'s
``fast``); the page says what was measured.

**The numbers.** Water 999.84 kg/m³ at 0 °C (Wikipedia, "Properties of
water", after Tanaka et al. 2001), ice 916.7 kg/m³ (Wikipedia, "Ice": 0.9167
to 0.9168 g/cm³), the heat of fusion 333.55 kJ/kg (Wikipedia, "Enthalpy of
fusion"), the melting point 273.15 K; the conductivities from the Engineering
ToolBox: ice 2.22 W/(m·K) at 0 °C ("Ice - Thermal Properties"), copper 401 and
aluminium 236 at 0 °C, carbon steel (0.5 % C) 54 and stainless steel (type
304) 14.4 at 20 °C ("Thermal Conductivity of Metals, Metallic Elements and
Alloys"), nylon 0.25 ("Thermal Conductivity of Selected Materials and Gases").
The slope ``C`` comes out 0.03 % from the IAPWS melting curve's (R14-08, 2011)
at the triple point.

**The exhibit's wires** (:class:`Wire`). 0.5 mm across, a block 10 cm thick
along the wire and 10 cm high (:data:`BLOCK_M`), 5 kg hanging: the driving
stress is 6.2 bar, the ice melts 0.046 K below its melting point, a copper wire
sinks 14.7 mm a minute and is through in 6.8 minutes, a stainless steel one
in 2.8 hours (assumed: no source gives a demonstration's sizes).

**What it leaves out.** Everything Drake and Shreve measured beyond Nye's
picture: the solutes that slow every wire below 1 bar, the supercooling and
the Frank instability that slow copper above it, the trace of water and
vapour bubbles a wire leaves; ice below its melting point, where a wire still
creeps through a premelted film many times slower (Telford and Turner, Gilpin,
Meyer et al.); heat from the room flowing in along the wire; the wire bending
and whether it holds the load; the time to cool a warm wire.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Ice's melting point under the air's pressure, K.
MELTING_K = 273.15
#: Water at 0 °C and ice at 0 °C, kg/m³.
WATER_KG_M3 = 999.84
ICE_KG_M3 = 916.7
#: The heat of fusion, J/kg: 333.55 kJ melt a kilogram of ice.
FUSION_J_KG = 333_550.0
#: Ice's thermal conductivity at 0 °C, W/(m·K).
ICE_W_M_K = 2.22
#: Standard gravity, m/s²: a kilogram's weight.
G = 9.80665
#: Drake and Shreve's driving stress where the measured speeds jump, Pa: "about 1 bar".
TRANSITION_PA = 1e5
#: The page's block, how far the wire sinks to come through, m.
BLOCK_M = 0.10

#: The wires the page offers, by name, and their thermal conductivity, W/(m·K).
MATERIALS: tuple[tuple[str, float], ...] = (
    ("copper", 401.0),
    ("aluminium", 236.0),
    ("steel", 54.0),
    ("stainless", 14.4),
    ("nylon", 0.25),
)
#: The page's start: copper on the left, stainless steel on the right.
START_LEFT = "copper"
START_RIGHT = "stainless"

#: The engine's bounds: a wire 0.05 to 5 mm across, 10 g to 100 kg hanging, a
#: block 5 mm to 1 m thick along the wire.
LEAST_DIAMETER_M = 5e-5
MOST_DIAMETER_M = 5e-3
LEAST_LOAD_KG = 0.01
MOST_LOAD_KG = 100.0
LEAST_WIDTH_M = 0.005
MOST_WIDTH_M = 1.0


def conductivity(material: str) -> float:
    """``k_wire``: the thermal conductivity of a wire of ``material``, W/(m·K)."""
    for name, k in MATERIALS:
        if name == material:
            return k
    raise ValueError(f"no wire of {material!r}")


@dataclass(frozen=True)
class Wire:
    #: What the wire is made of, one of :data:`MATERIALS`.
    material: str = START_LEFT
    #: d: across the wire.
    diameter_m: float = 0.0005
    #: The mass hanging from the wire's loop; its weight is the whole load F.
    load_kg: float = 5.0
    #: ℓ: the block's thickness along the wire, the wire's length in the ice.
    width_m: float = 0.10

    def __post_init__(self) -> None:
        conductivity(self.material)
        if not (math.isfinite(self.diameter_m) and LEAST_DIAMETER_M <= self.diameter_m <= MOST_DIAMETER_M):
            raise ValueError("the wire is 0.05 to 5 mm across")
        if not (math.isfinite(self.load_kg) and LEAST_LOAD_KG <= self.load_kg <= MOST_LOAD_KG):
            raise ValueError("the wire carries 10 g to 100 kg")
        if not (math.isfinite(self.width_m) and LEAST_WIDTH_M <= self.width_m <= MOST_WIDTH_M):
            raise ValueError("the block is 5 mm to 1 m thick along the wire")


def clapeyron_k_pa() -> float:
    """``C = T_m·(ρ_w − ρ_i)/(ρ_i·ρ_w·L)``: how far a pascal more lowers ice's
    melting point, K/Pa."""
    return MELTING_K * (WATER_KG_M3 - ICE_KG_M3) / (ICE_KG_M3 * WATER_KG_M3 * FUSION_J_KG)


def force_n(w: Wire) -> float:
    """``F = m·g``: the weight hanging from the wire's loop."""
    return w.load_kg * G


def pressure_pa(w: Wire) -> float:
    """``p = F/(d·ℓ)``: the load over the wire's shadow."""
    return force_n(w) / (w.diameter_m * w.width_m)


def stress_pa(w: Wire) -> float:
    """``τ = F/(π·r·ℓ)``: the load per length over half the wire's
    circumference, the stress at its foot over that at its flanks."""
    return force_n(w) / (math.pi * w.diameter_m / 2 * w.width_m)


def drop_k(w: Wire) -> float:
    """``ΔT = C·τ``: how far below its melting point the ice melts at the
    wire's foot, and above it the water freezes on top."""
    return clapeyron_k_pa() * stress_pa(w)


def effective_w_m_k(material: str) -> float:
    """``k = (k_wire + k_ice)/2``: the conductivity the heat crosses by."""
    return (conductivity(material) + ICE_W_M_K) / 2


def speed_m_s(w: Wire) -> float:
    """``v = 2k·ΔT/(ρ_i·L·r)``: Nye's speed of the wire through the ice."""
    return 2 * effective_w_m_k(w.material) * drop_k(w) / (ICE_KG_M3 * FUSION_J_KG * w.diameter_m / 2)


def heat_w(w: Wire) -> float:
    """``ρ_i·L·v·d·ℓ``: the heat of fusion that must cross from the wire's
    top to its foot each second."""
    return ICE_KG_M3 * FUSION_J_KG * speed_m_s(w) * w.diameter_m * w.width_m


def through_s(w: Wire, height_m: float = BLOCK_M) -> float:
    """``t = H/v``: how long the wire takes through ``height_m`` of ice."""
    if not (math.isfinite(height_m) and height_m > 0):
        raise ValueError("a block is more than naught high")
    return height_m / speed_m_s(w)


def depth_m(w: Wire, t_s: float, height_m: float = BLOCK_M) -> float:
    """``y = v·t`` up to the block's foot: how deep the wire is after ``t_s``."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a time is naught or more")
    return min(height_m, speed_m_s(w) * t_s)


def transition_kg(w: Wire) -> float:
    """The mass whose weight makes the driving stress Drake and Shreve's 1 bar."""
    return TRANSITION_PA * math.pi * w.diameter_m / 2 * w.width_m / G


def ratio(left: Wire, right: Wire) -> float:
    """How many times as fast ``left`` sinks as ``right``."""
    return speed_m_s(left) / speed_m_s(right)


@dataclass(frozen=True)
class WireFigures:
    #: F, the load over the wire's shadow and the driving stress τ.
    force_n: float
    pressure_pa: float
    stress_pa: float
    #: ΔT: the melting point at the wire's foot lies this far below 0 °C.
    drop_k: float
    #: The wire's conductivity and the one the heat crosses by.
    conductivity_w_m_k: float
    effective_w_m_k: float
    #: Nye's speed, the time through the page's block and the heat crossing.
    speed_m_s: float
    through_s: float
    heat_w: float
    #: The load at Drake and Shreve's 1 bar, and whether the wire is above it.
    transition_kg: float
    fast: bool


def figures(w: Wire) -> WireFigures:
    """The page's numbers for one wire."""
    return WireFigures(
        force_n=force_n(w),
        pressure_pa=pressure_pa(w),
        stress_pa=stress_pa(w),
        drop_k=drop_k(w),
        conductivity_w_m_k=conductivity(w.material),
        effective_w_m_k=effective_w_m_k(w.material),
        speed_m_s=speed_m_s(w),
        through_s=through_s(w),
        heat_w=heat_w(w),
        transition_kg=transition_kg(w),
        fast=stress_pa(w) > TRANSITION_PA,
    )
