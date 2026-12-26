"""Current without a voltage (the page ``squid``): a superconducting ring with two thin gaps, and how it turns a tiny change
of a magnetic field into a voltage.

**One gap.** Pairs of electrons cross a thin insulating barrier between two superconductors without a voltage. The current goes with
the sine of the phase that the two sides' waves are apart, ``I = I₀·sin φ``, so it is ``I₀`` at most; under a voltage the phase runs,
``dφ/dt = 2eV/ħ`` (Josephson 1962; Wikipedia, "Josephson effect").

**Two gaps in a ring** (:func:`critical_ua`). The flux ``Φ = B·A`` through the ring sets the two phases ``2πΦ/Φ₀`` apart, with
``Φ₀ = h/2e``. The two currents add up like two waves, and what the ring carries without a voltage is ``2I₀·|cos(πΦ/Φ₀)|``
(Granata and Vettoliere, arXiv:1505.06887, eq. 4; Anlage's lecture notes, Maryland, Phys 798C, say the same).

**More than that** (:func:`voltage_uv`). Each gap has a resistor ``R`` beside it. A larger current ``I`` than the ring carries makes the phase
run, and the mean voltage is ``(R/2)·√(I² − I_c²)`` (their eq. 9). It swings at ``f = V/Φ₀``.

``I₀`` = 10 µA and ``R`` = 3 Ω are the review's "typical parameters of a dc SQUID". 50 µT for the Earth's field is a round number between the
30 and 60 µT that Wikipedia ("Earth's magnetic field") has over Brazil and Siberia.

**What it leaves out.** The field the ring's own current makes: it is small only if ``2·L·I₀`` is far below ``Φ₀``, which a bare ring a millimetre
across does not keep; real devices are small and collect the flux with a superconducting coil, so the area here stands for what they collect
together. Then the noise of the resistors, the gaps' capacitance, unequal gaps, and the field inside the gaps themselves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: h and e, exact since 2019, and Φ₀ = h/2e in webers.
PLANCK_J_S = 6.62607015e-34
CHARGE_C = 1.602176634e-19
FLUX_QUANTUM_WB = PLANCK_J_S / (2 * CHARGE_C)
#: I₀, what one gap carries without a voltage, and R, the resistor beside it.
GAP_UA = 10.0
SHUNT_OHM = 3.0
#: A millionth of 50 µT.
MILLIONTH_NT = 0.05
#: The sliders' ends: the field through the ring, the area, the current sent through.
FIELD_NT = (0.0, 5.0)
AREA_MM2 = (0.1, 4.0)
BIAS_UA = (1.0, 40.0)


@dataclass(frozen=True)
class Ring:
    #: B: the magnetic field through the ring.
    field_nt: float = 0.3
    #: A: the area that collects the flux.
    area_mm2: float = 1.0
    #: I: the current sent through the ring.
    bias_ua: float = 15.0

    def __post_init__(self) -> None:
        if not FIELD_NT[0] <= self.field_nt <= FIELD_NT[1]:
            raise ValueError("the field is naught to 5 nT")
        if not AREA_MM2[0] <= self.area_mm2 <= AREA_MM2[1]:
            raise ValueError("the ring has 0.1 to 4 mm²")
        if not BIAS_UA[0] <= self.bias_ua <= BIAS_UA[1]:
            raise ValueError("the current is 1 to 40 µA")


def quantum_nt(r: Ring) -> float:
    """The field that puts one flux quantum through the ring."""
    return FLUX_QUANTUM_WB / (r.area_mm2 * 1e-6) * 1e9


def _apart(r: Ring, field_nt: float) -> float:
    """``Φ/Φ₀`` less the nearest whole number, −½ to ½: whole quanta change nothing."""
    quanta = field_nt / quantum_nt(r)
    return quanta - math.floor(quanta + 0.5)


def critical_ua(r: Ring, field_nt: float) -> float:
    """``2·I₀·|cos(πΦ/Φ₀)|``: the most the ring carries without a voltage."""
    return 2 * GAP_UA * math.cos(math.pi * _apart(r, field_nt))


def voltage_uv(r: Ring, field_nt: float) -> float:
    """``(R/2)·√(I² − I_c²)``: the mean voltage across the ring, naught as long as it carries the current."""
    most = critical_ua(r, field_nt)
    return 0.0 if r.bias_ua <= most else SHUNT_OHM / 2 * math.sqrt(r.bias_ua**2 - most**2)


def _circling_ua(r: Ring) -> float:
    """``J = I₀·cos φ·sin(πΦ/Φ₀)``: what circles in the ring besides. Under a voltage it swings to and fro and is naught on average."""
    most = critical_ua(r, r.field_nt)
    if r.bias_ua > most:
        return 0.0
    phase = math.asin(r.bias_ua / most)
    return GAP_UA * math.cos(phase) * math.sin(math.pi * _apart(r, r.field_nt))


@dataclass(frozen=True)
class RingFigures:
    #: Φ/Φ₀, and the field for one of them.
    quanta: float
    quantum_nt: float
    #: The most the ring carries without a voltage, and what flows through each gap (on average).
    critical_ua: float
    left_ua: float
    right_ua: float
    #: The mean voltage, and how often a second the current swings under it.
    voltage_uv: float
    frequency_ghz: float
    #: By how much the voltage changes when the field grows by a millionth of the Earth's.
    step_uv: float


def figures(r: Ring) -> RingFigures:
    """The page's numbers for ``r``."""
    volts, circling = voltage_uv(r, r.field_nt), _circling_ua(r)
    return RingFigures(
        quanta=r.field_nt / quantum_nt(r),
        quantum_nt=quantum_nt(r),
        critical_ua=critical_ua(r, r.field_nt),
        left_ua=r.bias_ua / 2 + circling,
        right_ua=r.bias_ua / 2 - circling,
        voltage_uv=volts,
        frequency_ghz=volts * 1e-6 / FLUX_QUANTUM_WB / 1e9,
        step_uv=voltage_uv(r, r.field_nt + MILLIONTH_NT) - volts,
    )
