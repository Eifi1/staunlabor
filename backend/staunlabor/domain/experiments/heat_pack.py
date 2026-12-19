"""The heat pad with the click: a pouch of sodium acetate trihydrate, liquid at
room temperature; a click on the metal disc inside, and white crystals spread
through it and it turns warm, never past 58 °C, and stays warm for a while.

**The salt.** Sodium acetate trihydrate, 60.3 % sodium acetate and 39.7 % water,
melts at 58 °C (English Wikipedia, "Sodium acetate": 58–58.4 °C) and can stay
liquid far below that, supercooled, down to room temperature and colder (German
Wikipedia, "Latentwärmespeicher": "unter Umständen bis −20 °C"). Its numbers
are the ones Kong, Dannemand, Johansen, Fan, Dragsted, Englmair and Furbo
(*Solar Energy* 139, 249, 2016) work the supercooled salt's heat with: the
latent heat 264 kJ/kg at 58 °C (after Zalba et al. 2003), the liquid's and the
solid's heat capacity 2.8 and 1.9 kJ/(kg·K) (averages after Araki et al. 1995),
the supercooled liquid taken as the liquid. English Wikipedia gives the latent
heat as "about 264–289 kJ/kg"; Beaupère, Soupremanien and Zalewski (*Applied
Sciences* 11, 484, 2021) measured 253 kJ/kg, 2.02 and 3.26 kJ/(kg·K) on one
sample.

**The click** (:func:`share_at_click`). Flexing the disc lets out seed crystals
kept in its cracks (Rogerson and Cardoso, *AIChE J.* 49, 522, 2003, part III;
not the cavitation their part II ruled out), and the liquid crystallises
"almost instantly" (Dannemand, Johansen and Furbo 2016). The crystals' latent
heat stays in the pad and warms it, crystals and liquid alike; at the melting
point it stops: hotter, the crystals would melt again ("nur bis maximal auf die
Schmelztemperatur", German Wikipedia). So the share that crystallises at once
is the one whose heat warms the whole pad from its start ``T₀`` to ``T_m``,
``f·L = c_l·(T_m − T₀)`` (derived from the energy balance; the source's words
are that part of the heat warms the still supercooled liquid). From 20 °C that
is 40 %; at the coldest start the engine takes, −15 °C, 77 %, never all. A pad
at or above the melting point does not crystallise: the seeds melt.

**The plateau** (:func:`plateau_s`). The pad loses heat to the air as Kong et
al.'s eq. (1) has their jars lose it, ``m·c·dT/dt = −UA·(T − T_a)``; while
liquid is left, each joule lost is made good by more crystals, ``m·L·ds/dt =
UA·(T_m − T_a)``, and the pad stays at 58 °C until all of it is solid:
``t_p = (1 − f)·m·L/(UA·(T_m − T_a))``.

**Then Newton's cooling** (:func:`moment`): the solid pad cools towards the air,
``T = T_a + (T_m − T_a)·e^{−(t − t_p)/τ}``, ``τ = m·c_s/UA``.

**The heat it gives** (:func:`heat_out_j`): from the click until it is back at
the air's temperature, the pad gives the air ``m·(c_l·(T₀ − T_m) + L + c_s·(T_m
− T_a))``; for a start at the air's temperature Kong et al.'s eq. (7), ``E = L −
(T_m − T_end)·(c_l − c_s)``, 230 kJ/kg at 20 °C: less than the latent heat, since
the liquid lost more on cooling than the solid gains back. **Recharging**
(:func:`recharge_j`): in boiling water "for a few minutes, until the crystals
are completely dissolved" (English Wikipedia); the page takes the pad out
liquid at the water's 100 °C, and it cools as a liquid past 58 °C without
crystallising.

**The pad** (:class:`Pad`), the page's own: 150 g in a pouch of 10 × 15 cm,
both faces giving heat to still air with ``h`` = 10 W/(m²·K), convection and
radiation together (assumed, the low end of English Wikipedia's "Air - h = 10 to
100 W/(m2K)", "Heat transfer coefficient"); a wrapping of wool felt, 0.0623
W/(m·K) at 40 °C (English Wikipedia, "List of thermal conductivities", after the
TPRC), in series, ``UA = A/(1/h + d/k)``.

**What it leaves out.** The pad as one temperature: inside it is warmer than its
surface, which a hand or a camera sees (Mydske et al., *J. Therm. Biol.* 129,
104126, 2025, measured a sodium acetate pack's surface at 56.2 °C at most). The
front's few seconds through the pouch. Extra water, which commercial pads may
hold against the salt settling: it spreads the latent heat over a range of
temperatures below 58 °C (Dannemand and Furbo's report R-308, 2014). The salt
settling out after many cycles. The pouch's own heat capacity, the hand holding
it, a heat loss that grows faster than the temperature difference (``h`` is
taken as constant). The disc setting the pad off by itself below 256 K, −17 °C
(Rogerson and Cardoso III): the engine's coldest start is −15 °C.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Sodium acetate trihydrate: its melting point, °C; its latent heat at it, J/kg;
#: the liquid's (and the supercooled liquid's) heat capacity and the solid's,
#: J/(kg·K), as Kong et al. (2016) take them.
MELT_C = 58.0
LATENT_J_KG = 264_000.0
LIQUID_J_KG_K = 2800.0
SOLID_J_KG_K = 1900.0

#: The pad's two faces, 10 × 15 cm each, m².
AREA_M2 = 2 * 0.10 * 0.15
#: Still air's heat transfer coefficient, convection and radiation, W/(m²·K).
AIR_W_M2_K = 10.0
#: Wool felt's thermal conductivity at 313.2 K, W/(m·K).
WOOL_W_M_K = 0.0623

#: Boiling water, where the pad is recharged, °C.
BOIL_C = 100.0
#: Below this the disc sets the pad off by itself (Rogerson and Cardoso III), °C.
SELF_START_C = 256.0 - 273.15
#: The pad counts as warm above this, °C, and as back at the air's temperature
#: within this many kelvin of it.
WARM_C = 40.0
SETTLED_K = 1.0

#: The engine's bounds: the pad's filling, kg; its start and the air, °C; the wrapping, mm.
MASS_KG = (0.02, 1.0)
START_C = (-15.0, 100.0)
AIR_C = (-15.0, 35.0)
WRAP_MM = (0.0, 20.0)


@dataclass(frozen=True)
class Pad:
    """The pad as the page starts it: 150 g, liquid at the room's 20 °C, bare."""

    #: m: the filling.
    mass_kg: float = 0.15
    #: T₀: the liquid's temperature at the click.
    start_c: float = 20.0
    #: T_a: the air around it.
    air_c: float = 20.0
    #: d: the wool felt wrapped round it.
    wrap_mm: float = 0.0

    def __post_init__(self) -> None:
        _within(self.mass_kg, MASS_KG, "the filling is 20 g to 1 kg")
        _within(self.start_c, START_C, "the pad is −15 to 100 °C at the click")
        _within(self.air_c, AIR_C, "the air is −15 to 35 °C")
        _within(self.wrap_mm, WRAP_MM, "the wrapping is naught to 20 mm of wool felt")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Moment:
    """The pad ``t`` seconds after the click: its temperature and its solid share."""

    temp_c: float
    solid: float


def crystallises(pad: Pad) -> bool:
    """Whether a click sets the pad off: only below the melting point."""
    return pad.start_c < MELT_C


def loss_w_k(pad: Pad) -> float:
    """``UA = A/(1/h + d/k)``: the heat the pad loses a second per kelvin over the air."""
    return AREA_M2 / (1 / AIR_W_M2_K + pad.wrap_mm / 1000 / WOOL_W_M_K)


def share_at_click(pad: Pad) -> float:
    """``f = c_l·(T_m − T₀)/L``: the share that crystallises at once, its heat
    warming the whole pad to the melting point; naught at or above it."""
    return LIQUID_J_KG_K * (MELT_C - pad.start_c) / LATENT_J_KG if crystallises(pad) else 0.0


def peak_c(pad: Pad) -> float:
    """The pad's temperature just after the click: the melting point, or the
    start where nothing crystallises."""
    return MELT_C if crystallises(pad) else pad.start_c


def plateau_s(pad: Pad) -> float:
    """``t_p = (1 − f)·m·L/(UA·(T_m − T_a))``: how long the pad stays at the
    melting point while the rest crystallises; naught without crystals."""
    if not crystallises(pad):
        return 0.0
    left_j = (1 - share_at_click(pad)) * pad.mass_kg * LATENT_J_KG
    return left_j / (loss_w_k(pad) * (MELT_C - pad.air_c))


def tau_s(pad: Pad) -> float:
    """``τ = m·c/UA``: the time constant of the cooling after the plateau, the
    solid's; the liquid's where nothing crystallises."""
    heat = SOLID_J_KG_K if crystallises(pad) else LIQUID_J_KG_K
    return pad.mass_kg * heat / loss_w_k(pad)


def moment(pad: Pad, t_s: float) -> Moment:
    """The pad ``t_s`` seconds after the click: at the melting point, its solid
    share growing, until the plateau ends; then Newton's cooling."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a moment is naught or more seconds after the click")
    plateau = plateau_s(pad)
    if crystallises(pad) and t_s < plateau:
        grown = loss_w_k(pad) * (MELT_C - pad.air_c) * t_s / (pad.mass_kg * LATENT_J_KG)
        return Moment(temp_c=MELT_C, solid=share_at_click(pad) + grown)
    excess = (peak_c(pad) - pad.air_c) * math.exp(-(t_s - plateau) / tau_s(pad))
    return Moment(temp_c=pad.air_c + excess, solid=1.0 if crystallises(pad) else 0.0)


def _time_to(pad: Pad, excess_k: float) -> float:
    """When the pad's excess over the air has fallen to ``excess_k``. The pad
    starts at 58 °C or more and the air is 35 °C at most, so it is always above
    40 °C and more than a kelvin over the air at first."""
    return plateau_s(pad) + tau_s(pad) * math.log((peak_c(pad) - pad.air_c) / excess_k)


def warm_s(pad: Pad) -> float:
    """How long after the click the pad is warmer than 40 °C."""
    return _time_to(pad, WARM_C - pad.air_c)


def settled_s(pad: Pad) -> float:
    """When the pad is within a kelvin of the air again, the page's clock's end."""
    return _time_to(pad, SETTLED_K)


def below_melt_s(pad: Pad) -> float:
    """``τ_l·ln((T₀ − T_a)/(T_m − T_a))``: how long a liquid that starts above
    the melting point takes to cool to it, and is supercooled from then on;
    naught where it starts below."""
    if crystallises(pad):
        return 0.0
    return tau_s(pad) * math.log((pad.start_c - pad.air_c) / (MELT_C - pad.air_c))


def enthalpy_j_kg(temp_c: float, solid: float) -> float:
    """The heat in a kilogram at ``temp_c`` with ``solid`` of it crystals,
    counted from the solid at the melting point: the trick's chart, and every
    heat the page states as a difference of two of these."""
    if not (math.isfinite(temp_c) and math.isfinite(solid) and 0 <= solid <= 1):
        raise ValueError("a share of crystals is naught to one")
    above = temp_c - MELT_C
    return solid * SOLID_J_KG_K * above + (1 - solid) * (LATENT_J_KG + LIQUID_J_KG_K * above)


def at_click_j(pad: Pad) -> float:
    """``m·c_l·(T_m − T₀)``: the heat the click sets free at once, all of it
    warming the pad itself."""
    if not crystallises(pad):
        return 0.0
    return pad.mass_kg * (enthalpy_j_kg(MELT_C, 0.0) - enthalpy_j_kg(pad.start_c, 0.0))


def heat_out_j(pad: Pad) -> float:
    """``m·(c_l·(T₀ − T_m) + L + c_s·(T_m − T_a))``: the heat the pad gives the
    air from the click until it is back at the air's temperature, solid; a
    liquid that does not crystallise gives only its warmth, ``m·c_l·(T₀ − T_a)``."""
    end = 1.0 if crystallises(pad) else 0.0
    return pad.mass_kg * (enthalpy_j_kg(pad.start_c, 0.0) - enthalpy_j_kg(pad.air_c, end))


def recharge_j(pad: Pad) -> float:
    """``m·(c_s·(T_m − T_a) + L + c_l·(T_b − T_m))``: the heat boiling water gives
    the solid pad to make it liquid and as hot as itself."""
    return pad.mass_kg * (enthalpy_j_kg(BOIL_C, 0.0) - enthalpy_j_kg(pad.air_c, 1.0))


@dataclass(frozen=True)
class HeatPackFigures:
    #: Whether the click sets it off; the share at once; the temperature after.
    crystallises: bool
    share: float
    peak_c: float
    #: UA, and the heat it loses a second just after the click.
    loss_w_k: float
    loss_w: float
    #: At the melting point; the cooling's time constant; warm; back at the air's temperature.
    plateau_s: float
    tau_s: float
    warm_s: float
    settled_s: float
    #: A liquid above the melting point: when it is supercooled.
    below_melt_s: float
    #: The heat set free at once, given to the air in all, and needed to recharge.
    at_click_j: float
    heat_out_j: float
    recharge_j: float


def figures(pad: Pad) -> HeatPackFigures:
    """The page's numbers for a click on ``pad``."""
    return HeatPackFigures(
        crystallises=crystallises(pad),
        share=share_at_click(pad),
        peak_c=peak_c(pad),
        loss_w_k=loss_w_k(pad),
        loss_w=loss_w_k(pad) * (peak_c(pad) - pad.air_c),
        plateau_s=plateau_s(pad),
        tau_s=tau_s(pad),
        warm_s=warm_s(pad),
        settled_s=settled_s(pad),
        below_melt_s=below_melt_s(pad),
        at_click_j=at_click_j(pad),
        heat_out_j=heat_out_j(pad),
        recharge_j=recharge_j(pad),
    )
