"""The pop of the cork (the page ``corkpop``): the gas under a champagne cork in the first millisecond after the cork has cleared the mouth.

**The pressure** (:func:`figures`). A bottle holds 0.2 mol of carbon dioxide after its second fermentation, most of it dissolved in 0.75 L of
wine. Henry's law shares it between the wine and the gas in the neck; some is lost when the yeast is taken out and the cork put in. Liger-Belair,
Cordier and Georges (Science Advances 5, eaav5528, 2019) have the pressure left as their equation 11, ``P = n·k·(RT)²·V_L/(V_G + k·RT·V_L)²``,
with ``k`` falling as the wine warms (their equation 10).

**The cold.** The gas expands to 1 bar too fast to take up heat: ``T_f = T·(P₀/P)^((γ−1)/γ)`` with γ = 1.3 (equation 1). Whether carbon dioxide
can freeze then is the ratio of its pressure, 1 bar, to its vapour pressure over dry ice at ``T_f`` (Antoine's equation, their equation 14).

**The jet.** From a pressure of more than 1.83 bar the gas leaves the mouth as fast as sound and grows faster outside (equations 5 and 6).
The neck empties as a vessel through a nozzle does (equation 8), here only until the pressure is down at those 1.83 bar.

**The cork.** Measured, 5 % of the work the gas can do goes into the cork's flight, "whatever the champagne temperature" (Liger-Belair and others,
Journal of Food Engineering 116, 78, 2013; three temperatures, 4 to 18 °C; a cork of 10 g). The page takes that share for every setting.

**The tone.** The gas left in the neck is a column closed below by the wine and open above: ``f = c/(4·(L + 0.3·d))`` (Wikipedia, "Acoustic
resonance"), with the speed of sound in the *cold* gas. That a neck of gas rings, and lower for the cold, was measured on swing-top beer
bottles (Koch and others, Physics of Fluids 37, 2025); no measurement on champagne was found. The neck is the cone Wagner, Braun and Scheichl
measured on sparkling-wine bottles (Flow 3, E40, 2023).

**What it leaves out.** The cork in the jet's way, which holds the shock back (the 2019 paper) and the way out before it clears the mouth; the
gas that comes out of the wine meanwhile; the heat that freezing gives back; the air mixing in; everything after the jet has fallen to the
speed of sound; the shock waves themselves, and with them how loud the bang is.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gas constant, J/(mol·K); carbon dioxide's molar mass, kg/mol, and its ratio of specific heats, as the papers take it.
GAS = 8.314462618
MOLAR_KG = 0.044
GAMMA = 1.3
#: The air outside, Pa: 1 bar, as in the papers.
AIR_PA = 1e5
#: The bottle: carbon dioxide, mol; wine, m³; the mouth's area, m², and its diameter, m.
CO2_MOL = 0.2
WINE_M3 = 7.5e-4
MOUTH_M2 = 2.5e-4
MOUTH_M = 0.018
#: The neck widens downwards by this much, radius per length.
WIDENS = 0.0391
#: Henry's constant at 298 K, 1.21 g/(L·bar) in mol/(m³·Pa), and the heat of dissolution, J/mol.
HENRY_298 = 1.21 / 44 * 1e-2
DISSOLUTION_J = 24_800.0
#: Antoine's coefficients for carbon dioxide over dry ice, bar and K.
ANTOINE = (6.81228, 1301.679, -3.494)
#: The cork, kg, and its share of the work the gas can do.
CORK_KG = 0.010
CORK_SHARE = 0.05
#: Naught of the Celsius scale, K.
ZERO_K = 273.15

TEMPERATURE_C = (4.0, 30.0)
HEADSPACE_ML = (15.0, 35.0)
TIME_MS = (0.0, 2.0)

#: The pressure ratio above which gas leaves a mouth at the speed of sound: 1.83.
CRITICAL = ((GAMMA + 1) / 2) ** (GAMMA / (GAMMA - 1))


@dataclass(frozen=True)
class Setup:
    """The bottle's temperature, °C; the gas under the cork, mL; the time since the cork cleared the mouth, ms."""

    temperature_c: float = 20.0
    headspace_ml: float = 25.0
    time_ms: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the temperature, °C,", self.temperature_c, TEMPERATURE_C),
            ("the gas, mL,", self.headspace_ml, HEADSPACE_ML),
            ("the time, ms,", self.time_ms, TIME_MS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class CorkFigures:
    """What becomes of a bottle's gas and cork."""

    #: The pressure under the cork, bar.
    pressure_bar: float
    #: The gas once it has expanded to 1 bar, °C; how many times the pressure at which carbon dioxide freezes there its own is.
    gas_c: float
    frost: float
    #: Below this it can freeze at 1 bar, °C.
    frost_c: float
    #: The jet once expanded to 1 bar: against the speed of sound in it, and in m/s.
    mach: float
    jet_m_s: float
    #: How long the gas leaves at the speed of sound, ms.
    end_ms: float
    #: The work the gas can do and the cork's share of it, J, and the cork's speed.
    work_j: float
    cork_j: float
    cork_m_s: float
    #: The neck down to the wine, m; its tone filled with the cold gas, and with gas as warm as the bottle, Hz.
    neck_m: float
    tone_hz: float
    warm_hz: float


@dataclass(frozen=True)
class Moment:
    """The gas left in the neck and the cork, some time after the cork cleared the mouth."""

    pressure_bar: float
    neck_c: float
    #: The share of the gas that has left.
    gone: float
    cork_cm: float


def _pressure_pa(kelvin: float, headspace_m3: float) -> float:
    henry = HENRY_298 * math.exp(DISSOLUTION_J / GAS * (1 / kelvin - 1 / 298))
    dissolved = henry * GAS * kelvin * WINE_M3
    return CO2_MOL * henry * (GAS * kelvin) ** 2 * WINE_M3 / (headspace_m3 + dissolved) ** 2


def _sound_m_s(kelvin: float) -> float:
    return math.sqrt(GAMMA * GAS * kelvin / MOLAR_KG)


def _emptying_per_s(kelvin: float, headspace_m3: float) -> float:
    """How fast the neck empties through its mouth at the speed of sound: the bracket's factor in the paper's equation 8, 1/s."""
    narrowing = (2 / (GAMMA + 1)) ** ((GAMMA + 1) / (2 * (GAMMA - 1)))
    return (GAMMA - 1) / 2 * narrowing * _sound_m_s(kelvin) * MOUTH_M2 / headspace_m3


def figures(setup: Setup) -> CorkFigures:
    """The pressure, the cold, the jet, the cork and the neck's tone of the bottle in ``setup``."""
    kelvin = setup.temperature_c + ZERO_K
    headspace = setup.headspace_ml * 1e-6
    ratio = _pressure_pa(kelvin, headspace) / AIR_PA
    cold = kelvin * ratio ** ((1 - GAMMA) / GAMMA)
    a, b, c = ANTOINE
    mach = math.sqrt(2 / (GAMMA - 1) * (kelvin / cold - 1))
    end = ((CRITICAL / ratio) ** ((1 - GAMMA) / (2 * GAMMA)) - 1) / _emptying_per_s(kelvin, headspace)
    work = ratio * AIR_PA * headspace / (GAMMA - 1) * (1 - cold / kelvin)
    mouth = MOUTH_M / 2
    neck = ((mouth**3 + 3 * WIDENS * headspace / math.pi) ** (1 / 3) - mouth) / WIDENS
    wave = 4 * (neck + 0.3 * MOUTH_M)
    return CorkFigures(
        pressure_bar=ratio,
        gas_c=cold - ZERO_K,
        frost=10 ** (b / (cold + c) - a),
        frost_c=b / a - c - ZERO_K,
        mach=mach,
        jet_m_s=mach * _sound_m_s(cold),
        end_ms=1000 * end,
        work_j=work,
        cork_j=CORK_SHARE * work,
        cork_m_s=math.sqrt(2 * CORK_SHARE * work / CORK_KG),
        neck_m=neck,
        tone_hz=_sound_m_s(cold) / wave,
        warm_hz=_sound_m_s(kelvin) / wave,
    )


def moment(setup: Setup) -> Moment:
    """The neck and the cork at ``setup``'s time, or when the jet falls to the speed of sound, if that is earlier."""
    whole = figures(setup)
    kelvin = setup.temperature_c + ZERO_K
    ms = min(setup.time_ms, whole.end_ms)
    # What is left of the speed of sound in the neck; the other shares are powers of it.
    left = 1 / (1 + _emptying_per_s(kelvin, setup.headspace_ml * 1e-6) * ms / 1000)
    return Moment(
        pressure_bar=whole.pressure_bar * left ** (2 * GAMMA / (GAMMA - 1)),
        neck_c=kelvin * left**2 - ZERO_K,
        gone=1 - left ** (2 / (GAMMA - 1)),
        cork_cm=whole.cork_m_s * ms / 10,
    )
