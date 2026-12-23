"""Blood does not turn sour so easily: acid dripped into a litre of water, into a litre
of blood's bicarbonate buffer with a lid on it, and into the same buffer open to a lung.

A drop of 0.05 mL of an acid of 1 mol/L brings 0.05 mmol of hydrogen ions into a litre.
Water has nothing that takes them up. In blood plasma bicarbonate does,
``H⁺ + HCO₃⁻ → CO₂ + H₂O``, and what the pH then is hangs on the carbon dioxide that
comes of it: under a lid it stays in the water, in the body the lungs breathe it out.

**The pH of bicarbonate and carbon dioxide** (Henderson 1908, Hasselbalch 1916; as
English Wikipedia's "Bicarbonate buffer system" gives it): ``pH = 6.1 +
log₁₀([HCO₃⁻]/(0.03·pCO₂))``, millimoles per litre and millimetres of mercury, at body
temperature. 24 mmol/L and 40 mmHg make 20 to 1 and pH 7.40. The 6.1 counts all
dissolved carbon dioxide as the acid, not carbonic acid alone.

**One equation of charges** (:func:`hydrogen_mol_l`), which holds past the buffer's end
too: the sodium that came with the bicarbonate, less the acid's anion, carries ``S = c₀ −
a``, and ``S + [H⁺] = [HCO₃⁻] + K_w/[H⁺]``. Under the lid bicarbonate and carbon dioxide
together stay what they were, ``T = c₀ + s·p₀``, so ``[HCO₃⁻] = T·K/(K + [H⁺])`` and the
root is halved for; with the lung the dissolved carbon dioxide stays at ``s·p``, so
``[HCO₃⁻] = K·s·p/[H⁺]`` and the equation is a quadratic; water has neither. ``pK_w`` =
13.62 at 37 °C is read off Wikipedia's 13.830 at 30 °C and 13.535 at 40 °C along a
straight line; half of it, 6.81, is where water is neutral at body temperature.

**The buffer's strength** (:func:`capacity`; Van Slyke 1922, as Wikipedia's "Buffer
solution" gives it): the acid a litre takes per step of pH, ``ln 10·([H⁺] + K_w/[H⁺] +
T·K[H⁺]/(K + [H⁺])²)`` under the lid; with the lung the last term is ``[HCO₃⁻]`` alone
(derived: the carbon dioxide no longer grows). At pH 7.40 that is 2.6 against 55
mmol/L, 21 times as much, the bicarbonate and carbon dioxide together over the carbon
dioxide alone.

**What it leaves out, and the page says so:** haemoglobin and the other proteins, which
do most of the work in a blood sample (31 to 38 mmol/L per step of pH in whole blood,
Bellelli 2025, against the bicarbonate's 2.5); the kidneys; the body's own answer, which
is to breathe faster (here the reader does it); carbonate, under a hundredth of the
bicarbonate at these pH; the water the drops bring, 3 % after 600; and the time a mixing
or a breath takes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Vessel = Literal["water", "lid", "lungs"]

#: The dissociation of dissolved carbon dioxide in plasma at 37 °C, and how much of it dissolves.
PK = 6.1
SOLUBILITY = 0.03
#: Bicarbonate at the start, mmol/L, and the carbon dioxide's pressure in quiet breathing, mmHg.
BICARBONATE = 24.0
REST_MMHG = 40.0
#: Water's own ions at 37 °C.
PKW = 13.62
#: What one drop brings to a litre, mmol/L: 0.05 mL of 1 mol/L.
DROP_MMOL_L = 0.05

MOST_DROPS = 600
PCO2_MMHG = (20.0, 80.0)

#: A minute's sprint on a cycle, 13 men (Merrells et al. 2019), ten minutes later: the
#: carbon dioxide's pressure and the pH measured; and the lactate's highest, after five.
SPRINT_MMHG = 31.4
SPRINT_PH = 7.14
SPRINT_LACTATE = 16.4
#: The drops that bring this model to that pH at that pressure.
SPRINT_DROPS = 273

_K = 10**-PK
_KW = 10**-PKW
#: Under the lid, mol/L: bicarbonate and carbon dioxide together.
_TOTAL = (BICARBONATE + SOLUBILITY * REST_MMHG) / 1000

_LEAST_H = 1e-9
_MOST_H = 1.0
_HALVINGS = 56


@dataclass(frozen=True, slots=True)
class Drip:
    """The drops of acid in each litre, and the carbon dioxide's pressure the lung keeps, mmHg."""

    drops: int = 0
    pco2_mmhg: float = REST_MMHG

    def __post_init__(self) -> None:
        if isinstance(self.drops, bool) or not isinstance(self.drops, int) or not 0 <= self.drops <= MOST_DROPS:
            raise ValueError("the drops are whole, 0 to 600")
        low, high = PCO2_MMHG
        if not (math.isfinite(self.pco2_mmhg) and low <= self.pco2_mmhg <= high):
            raise ValueError("the lung keeps 20 to 80 mmHg of carbon dioxide")


@dataclass(frozen=True, slots=True)
class Contents:
    """One glass: its pH, the hydrogen ions, what is left of the bicarbonate, the dissolved
    carbon dioxide, all mmol/L, and the acid it takes per step of pH."""

    ph: float
    hydrogen_mmol_l: float
    bicarbonate_mmol_l: float
    dioxide_mmol_l: float
    capacity_mmol_l: float


@dataclass(frozen=True, slots=True)
class BufferFigures:
    """The three glasses after the drops; the acid in each, mmol/L; the pH at which water is
    neutral; and the first drop that brings each buffer down to it."""

    acid_mmol_l: float
    water: Contents
    lid: Contents
    lungs: Contents
    neutral_ph: float
    lid_neutral_drop: int
    lungs_neutral_drop: int


def _open_root(charge: float, product: float) -> float:
    """The positive root of ``h² + charge·h − product = 0``, without a difference of near numbers."""
    root = math.sqrt(charge * charge + 4 * product)
    return 2 * product / (charge + root) if charge > 0 else (root - charge) / 2


def hydrogen_mol_l(vessel: Vessel, acid_mmol_l: float, pco2_mmhg: float = REST_MMHG) -> float:
    """``[H⁺]`` in a glass with so much acid in it, from the balance of its charges."""
    acid = acid_mmol_l / 1000
    if vessel == "water":
        return _open_root(-acid, _KW)
    charge = BICARBONATE / 1000 - acid
    if vessel == "lungs":
        return _open_root(charge, _KW + _K * SOLUBILITY * pco2_mmhg / 1000)
    low, high = _LEAST_H, _MOST_H
    for _ in range(_HALVINGS):
        h = math.sqrt(low * high)
        if charge + h - _KW / h - _TOTAL * _K / (_K + h) > 0:
            high = h
        else:
            low = h
    return math.sqrt(low * high)


def capacity(vessel: Literal["lid", "lungs"], ph: float, pco2_mmhg: float = REST_MMHG) -> float:
    """The acid a litre takes per step of pH, mmol/L, at that pH."""
    if not math.isfinite(ph):
        raise ValueError("a pH is a number")
    h = 10**-ph
    buffered = _TOTAL * _K * h / (_K + h) ** 2 if vessel == "lid" else _K * SOLUBILITY * pco2_mmhg / 1000 / h
    return 1000 * math.log(10) * (h + _KW / h + buffered)


def _contents(vessel: Vessel, acid_mmol_l: float, pco2_mmhg: float) -> Contents:
    h = hydrogen_mol_l(vessel, acid_mmol_l, pco2_mmhg)
    ph = -math.log10(h)
    if vessel == "water":
        return Contents(ph, 1000 * h, 0.0, 0.0, 1000 * math.log(10) * (h + _KW / h))
    if vessel == "lid":
        bicarbonate = 1000 * _TOTAL * _K / (_K + h)
        dioxide = 1000 * _TOTAL * h / (_K + h)
    else:
        dioxide = SOLUBILITY * pco2_mmhg
        bicarbonate = dioxide * _K / h
    return Contents(ph, 1000 * h, bicarbonate, dioxide, capacity(vessel, ph, pco2_mmhg))


def _neutral_drop(vessel: Vessel, pco2_mmhg: float) -> int:
    """The first drop with which the glass is no longer above water's neutral pH: there
    ``[H⁺]`` and ``[OH⁻]`` cancel, so the acid is what the bicarbonate has lost by then."""
    h = math.sqrt(_KW)
    left = 1000 * _TOTAL * _K / (_K + h) if vessel == "lid" else SOLUBILITY * pco2_mmhg * _K / h
    return max(0, math.ceil((BICARBONATE - left) / DROP_MMOL_L))


def figures(drip: Drip) -> BufferFigures:
    """The three glasses after the same drops."""
    acid = drip.drops * DROP_MMOL_L
    return BufferFigures(
        acid_mmol_l=acid,
        water=_contents("water", acid, drip.pco2_mmhg),
        lid=_contents("lid", acid, drip.pco2_mmhg),
        lungs=_contents("lungs", acid, drip.pco2_mmhg),
        neutral_ph=PKW / 2,
        lid_neutral_drop=_neutral_drop("lid", drip.pco2_mmhg),
        lungs_neutral_drop=_neutral_drop("lungs", drip.pco2_mmhg),
    )
