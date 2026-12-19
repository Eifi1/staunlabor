"""The wire through the ice, checked: how far the page's wire lowers the
melting point, against the IAPWS melting curve of ice; the page's copper wire's
speed, against Nye's result as Meyer, Bellamy and Rempel write it; how many
times faster copper sinks than stainless steel (derived from it); the pressure
under Telford and Turner's steel wire, against their "about 45 atmospheres";
and the load at which the page's wire reaches Drake and Shreve's 1 bar.

The task's references were written from memory. Nye's "Theory of regelation"
(1967) was not read: its result is taken as Meyer et al. (2024, open access)
state it, their equation 2.13, "eqn. (7) in [16]". Drake and Shreve (1973) were
read as their abstract only (from the publisher's record at Crossref): their
measured speeds part from that result, below 1 bar for every wire and above it
for copper, which the page says and these cases do not check. Wikipedia's
"0.0072 °C for each additional atm" is 4 % below the IAPWS curve's slope and
is not used.

There is no time loop: the page draws the browser port (``simulate/wire.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and :func:`ratio`, the numbers the page shows. The
expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import regelation as engine

_URL_MEYER = "https://doi.org/10.1098/rspa.2024.0032"
_CITE_MEYER = (
    "C. R. Meyer, J. Bellamy, A. W. Rempel, “Subtemperate regelation exhibits power-law premelting”, "
    "Proc. R. Soc. A 480, 20240032 (2024), open access"
)
_URL_TOOLBOX_METALS = "https://www.engineeringtoolbox.com/thermal-conductivity-metals-d_858.html"

_CLAPEYRON = Source(
    cite=f"{_CITE_MEYER}, §2, equation (2.2) (the equation written out here)",
    url=_URL_MEYER,
    quote="We can choose, without loss of generality, that pm = σ0. The Clapeyron slope C0 is defined as "
    "C0 = Tm(ρw − ρi)/(ρiρwℒ), (2.2) which relates an increase in pressure above the reference pressure to an "
    "equilibrium temperature below the reference bulk melting point",
)
_STRESS = Source(
    cite=f"{_CITE_MEYER}, §2 and §2a, equation (2.10)",
    url=_URL_MEYER,
    quote="geometric considerations imply that the compressive normal stress varies with angular distance as "
    "σn = σ0 − f cos θ/(πaℓ) … ΔT = C0 f/(πaℓ), (2.10) which states that the temperature change leading to melting "
    "and refreezing is driven by the wire load.",
)
_NYE = Source(
    cite=f"{_CITE_MEYER}, §1 and §2a, equation (2.13) (the equation written out here)",
    url=_URL_MEYER,
    quote="The data are scaled according to the Nye regelation velocity (eqn. (7) in [16] and equation (2.13) of "
    "this article), where the effective thermal conductivity k is taken as the average between ice ki and wire kc "
    "conductivities, which comes out of the heat-flow analysis in the limiting case of thin meltwater films. … We "
    "can write equation (2.11) non-dimensionally as va/(2kC0) = f/(πaℓρiℒ), (2.13) which is the scaling we used to "
    "plot the data in figure 2, labelled Nye.",
)
_DRAKE = Source(
    cite="L. D. Drake, R. L. Shreve, “Pressure melting and regelation of ice by round wires”, Proc. R. Soc. A 332, "
    "51–83 (1973), abstract (the publisher's record at Crossref)",
    url="https://doi.org/10.1098/rspa.1973.0013",
    quote="Treated quantitatively, this simple picture predicts wire speeds that are directly proportional to "
    "driving stress, defined as driving force per unit length divided by half the circumference of the wire. "
    "Experimental observations, however, show much more complicated behaviour. The observed speeds increase "
    "nonlinearly at all but the lowest driving stresses, and at a stress of about 1 bar (10⁵ Pa) jump sharply, but "
    "continuously and reversibly, by an amount that ranges from six-fold for Nylon wires to 60-fold for copper wires.",
)
_IAPWS = Source(
    cite="IAPWS R14-08(2011), Revised Release on the Pressure along the Melting and Sublimation Curves of Ordinary "
    "Water Substance, §3.1, equation (1), and Table 2",
    url="https://iapws.org/technical-guidance/release/MeltSub",
    quote="3.1 Melting pressure of ice Ih (temperature range from 273.16 K to 251.165 K) π = 1 + Σ ai(1 − θ^bi), "
    "(1) where π = pmelt / p* and θ = T / T* with T* = Tt = 273.16 K and p* = pt = 611.657 Pa … a1 = 0.119 539 337 × "
    "10⁷ b1 = 0.300 000 × 10¹ a2 = 0.808 183 159 × 10⁵ b2 = 0.257 500 × 10² a3 = 0.333 826 860 × 10⁴ b3 = 0.103 750 "
    "× 10³ … (1) ice Ih – liquid 2%",
)
_TELFORD = Source(
    cite="J. W. Telford, J. S. Turner, “The motion of a wire through ice”, Phil. Mag. 8, 527–531 (1963), pp. 527–529 "
    "(the scan's text, its raised decimal point written ·)",
    url="https://doi.org/10.1080/14786436308211151",
    quote="A steel wire 0.045cm in diameter was stretched across a heavy frame … Most of our experiments have been "
    "carried out with a fixed load on the wire of 2.1 kg, and a small range of block thickness with a mean of 1·0cm. "
    "… With our wire diameter and loading the pressure under the projected area of the wire in the block was about "
    "45 atmospheres, and the lowering of melting point of half a degree is in good agreement with published values",
)
_GILPIN = Source(
    cite="R. R. Gilpin, “Wire regelation at low temperatures”, J. Colloid Interface Sci. 77, 435–448 (1980), §3, "
    "equations (1) and (2) (written out here)",
    url="https://doi.org/10.1016/0021-9797(80)90314-8",
    quote="P′ is the ratio of the pressure on the wire cross-section, P, to the pressure required for pressure "
    "melting, Pc; P′ = P/Pc [1] where P = F/2Rl [2]",
)
_METALS = Source(
    cite="The Engineering ToolBox, “Thermal Conductivity of Metals, Metallic Elements and Alloys”, the table",
    url=_URL_TOOLBOX_METALS,
    quote="Metal, Metallic Element or Alloy | Temperature - t - (oC) | Thermal Conductivity - k - (W/m K) … Copper | "
    '-73 | 413 | " | 0 | 401 … Steel - Stainless, Type 304 | 20 | 14.4',
)
_ICE_K = Source(
    cite="The Engineering ToolBox, “Ice - Thermal Properties”, the table, its row at 0 °C",
    url="https://www.engineeringtoolbox.com/ice-thermal-properties-d_576.html",
    quote="Temperature - t - (oC) Density - ρ - (kg/m3) Thermal Conductivity - k - (W/mK) Specific Heat - cp - "
    "(kJ/kgK) … 0 916.2 2.22 2.050",
)
_ICE_RHO = Source(
    cite="Wikipedia, “Ice”, §Physical properties",
    url="https://en.wikipedia.org/wiki/Ice",
    quote="The density of ice is 0.9167–0.9168 g/cm3 at 0 °C and standard atmospheric pressure (101,325 Pa)",
)
_WATER_RHO = Source(
    cite="Wikipedia, “Properties of water”, the infobox (after Tanaka et al., Metrologia 38, 2001)",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="Density Liquid (1 atm, VSMOW): 0.99984283(84) g/mL at 0 °C",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”, introduction",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="For example, when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is "
    "absorbed with no temperature change.",
)
_COPPER = Source(
    cite="Wikipedia, “Regelation”, introduction",
    url="https://en.wikipedia.org/wiki/Regelation",
    quote="The phenomenon works best with high thermal conductivity materials such as copper, since latent heat of "
    "fusion from the top side needs to be transferred to the lower side to supply latent heat of melting.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_T_M = 273.15
_RHO_W = 999.84
_RHO_I = 916.7
_L = 333_550.0
_K_ICE = 2.22
_K_COPPER = 401.0
_K_STAINLESS = 14.4
_G = 9.80665
_ATM = 101_325.0
#: The page's wire: 0.5 mm across, 5 kg on it, a block 10 cm thick along it.
_D = 0.0005
_KG = 5.0
_ELL = 0.10
_PAGE = engine.Wire()
_STAINLESS = engine.Wire(material="stainless")
#: Telford and Turner's: a steel wire 0.045 cm across, 2.1 kg, a block 1.0 cm thick.
_TELFORD_WIRE = engine.Wire(material="steel", diameter_m=0.00045, load_kg=2.1, width_m=0.01)
#: IAPWS R14-08, equation (1): the triple point and the coefficients.
_T_TRIPLE = 273.16
_P_TRIPLE = 611.657
_A = (0.119539337e7, 0.808183159e5, 0.333826860e4)
_B = (0.300000e1, 0.257500e2, 0.103750e3)


def _clapeyron() -> float:
    """Meyer et al.'s ``C0 = Tm·(ρw − ρi)/(ρi·ρw·ℒ)``, K/Pa."""
    return _T_M * (_RHO_W - _RHO_I) / (_RHO_I * _RHO_W * _L)


def _stress() -> float:
    """Drake and Shreve's driving stress of the page's wire: the weight per
    length over half the circumference, ``(m·g/ℓ)/(π·d/2)``."""
    return _KG * _G / _ELL / (math.pi * _D / 2)


def _melting_pa(t_k: float) -> float:
    """IAPWS's equation (1): the pressure at which ice Ih melts at ``t_k``."""
    theta = t_k / _T_TRIPLE
    return _P_TRIPLE * (1 + sum(a * (1 - theta**b) for a, b in zip(_A, _B, strict=True)))


def _melting_k(pressure_pa: float) -> float:
    """Equation (1) turned round by halving: the temperature at which ice melts
    under ``pressure_pa``; the pressure falls as the temperature rises."""
    low, high = 260.0, _T_TRIPLE
    for _ in range(100):
        mid = (low + high) / 2
        if _melting_pa(mid) > pressure_pa:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def _lowered_by_iapws() -> float:
    """How much lower the ice melts at the page's wire's foot than beside it:
    the melting temperature under the air's pressure less that under the
    driving stress more."""
    return _melting_k(_ATM) - _melting_k(_ATM + _stress())


def _nye_speed(k_wire: float) -> float:
    """Meyer et al.'s 2.13 for the page's wire: ``v = 2k·C0·f/(π·a²·ℓ·ρi·ℒ)``,
    ``k = (k_wire + k_ice)/2``, ``a = d/2``."""
    k = (k_wire + _K_ICE) / 2
    a = _D / 2
    return 2 * k * _clapeyron() * _KG * _G / (math.pi * a * a * _ELL * _RHO_I * _L)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's two wires, copper and
    stainless steel, 0.5 mm, 5 kg, a block 10 cm thick, and what the case
    changes."""
    out: dict[str, float | str] = {
        "left": "copper",
        "right": "stainless",
        "diameter_m": _D,
        "load_kg": _KG,
        "width_m": _ELL,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="iapws",
        unit="K",
        # Under 101325 Pa + 6.243 bar ice melts 0.04644 K lower than under the air alone.
        expected=_lowered_by_iapws,
        measured=lambda: engine.figures(_PAGE).drop_k,
        # The engine's straight line from the densities and the heat at 0 °C lies 0.15 % off the
        # curve here; the release gives its own pressures to 2 %.
        tolerance=0.01,
        sources=(_IAPWS, _STRESS, _DRAKE),
        setting=_setting(),
    ),
    Case(
        key="nye",
        unit="m/s",
        # 2 · 201.61 · 7.4284e-8 · 49.03 N / (π · (0.25 mm)² · 0.1 m · 916.7 · 333550) = 0.2446 mm/s.
        expected=lambda: _nye_speed(_K_COPPER),
        measured=lambda: engine.figures(_PAGE).speed_m_s,
        # The same formula by another hand.
        tolerance=1e-12,
        sources=(_NYE, _CLAPEYRON, _STRESS, _METALS, _ICE_K, _ICE_RHO, _WATER_RHO, _FUSION),
        setting=_setting(),
    ),
    Case(
        key="copper_steel",
        unit="",
        # (401 + 2.22)/(14.4 + 2.22) = 24.26: everything else in v is the same for both wires.
        expected=lambda: (_K_COPPER + _K_ICE) / (_K_STAINLESS + _K_ICE),
        measured=lambda: engine.ratio(_PAGE, _STAINLESS),
        tolerance=1e-12,
        sources=(_NYE, _METALS, _ICE_K, _COPPER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="telford",
        unit="Pa",
        # Their "about 45 atmospheres"; by hand 2.1 kg · g / (0.045 cm · 1.0 cm) = 45.2 atm.
        expected=lambda: 45 * _ATM,
        measured=lambda: engine.figures(_TELFORD_WIRE).pressure_pa,
        # "About 45", to the atmosphere: half of one is 1.1 % of 45.
        tolerance=0.5 / 45,
        sources=(_TELFORD, _GILPIN),
        setting=_setting(left="steel", right="steel", diameter_m=0.00045, load_kg=2.1, width_m=0.01),
    ),
    Case(
        key="transition",
        unit="kg",
        # 1 bar · π · 0.25 mm · 0.1 m / g = 0.801 kg: the driving stress of 1 bar on the page's wire.
        expected=lambda: 1e5 * math.pi * _D / 2 * _ELL / _G,
        measured=lambda: engine.figures(_PAGE).transition_kg,
        tolerance=1e-12,
        sources=(_DRAKE,),
        setting=_setting(load_kg=1e5 * math.pi * _D / 2 * _ELL / _G),
    ),
)
