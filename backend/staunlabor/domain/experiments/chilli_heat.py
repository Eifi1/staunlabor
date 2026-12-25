"""Chilli opens the heat sensor of the mouth (the page ``chilli``).

**What is modelled** is one kind of channel, TRPV1, in the membrane of the nerve endings that report painful heat. Warmth opens
it, and so does capsaicin, the hot stuff of chilli; the nerve cannot tell which of the two it was. Voets, Droogmans,
Wissenbach, Janssens, Flockerzi and Nilius ("The principle of temperature-dependent gating in cold- and heat-sensitive TRP
channels", *Nature* 430, 748–754, 2004) measured the human channel in cultured cells and described it as a gate with two
states. It opens at the rate ``α = A·e^(−E_open/RT)·e^(δzFV/RT)`` and closes at ``β = B·e^(−E_close/RT)·e^(−(1−δ)zFV/RT)``, so
that at rest the share open is::

    P = 1/(1 + e^(−x)),    x = ln(A/B) − [E_open − E_close − z·F·(V + ΔV)]/(R·T)

``V`` is the voltage across the membrane and ``ΔV`` what capsaicin adds: the paper found that it shifts the whole curve of ``P``
over ``V`` to lower voltages, half of the largest shift, some 200 mV, at 28.5 nmol/L.

**Derived here**: the form of that shift between naught and its largest, ``ΔV = 200·c/(c + 28.5)`` (the paper gives the two numbers and
a drawn curve, not its formula; its measured points agree but the one at 1 nmol/L), and what follows by solving ``x`` for the temperature:
capsaicin does to the gate what a warmer mouth would, ``T* = T·E/(E − z·F·ΔV)`` with ``E = E_open − E_close − z·F·V``.

**Assumed**: 60 mV less inside than outside (:class:`Mouth`), and that the shift is the same at every temperature: the paper measured
it at 24 to 26 °C (menthol's, on the cold channel, was the same at two temperatures).

**Left out**: that the channel tires with much capsaicin (above 100 nmol/L, so the page stops there), acid, its more than two states,
how much capsaicin of a bite reaches the nerve, how many open channels it takes to feel anything, and the feeling itself.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The paper's fit for TRPV1 (its figure 4): both rates' factors, 1/s, both energies, J/mol, and the gate's charge.
A_OPEN = 1.61e37
B_CLOSE = 9.67e5
E_OPEN = 208_000.0
E_CLOSE = 23_200.0
Z = 0.71
#: The gas constant, J/(mol K), and Faraday's, C/mol, as the paper rounds them.
GAS = 8.31
FARADAY = 9.65e4
#: Capsaicin's largest shift, mV, and how much of it, nmol/L, brings half.
SHIFT_MV = 200.0
HALF_NM = 28.5

KELVIN = 273.15
#: The mouth without chilli that the page compares with, °C.
MOUTH_C = 37.0
#: The settings' ends: °C (the paper's curves run from 17 °C, its last point stands at 45), nmol/L and mV.
TEMPERATURE_C = (17.0, 45.0)
CAPSAICIN_NM = (0.0, 100.0)
VOLTAGE_MV = (-100.0, 0.0)


@dataclass(frozen=True)
class Mouth:
    """The channel's surroundings: temperature, °C, capsaicin at the channel, nmol/L, and the voltage inside against outside, mV."""

    temperature_c: float = 37.0
    capsaicin_nm: float = 10.0
    voltage_mv: float = -60.0

    def __post_init__(self) -> None:
        bounds = {"temperature_c": TEMPERATURE_C, "capsaicin_nm": CAPSAICIN_NM, "voltage_mv": VOLTAGE_MV}
        for name, (low, high) in bounds.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    """What the page shows of a mouth; shares from 0 to 1, temperatures in °C, voltages in mV."""

    #: The share of the channels that stand open, and what it would be without capsaicin.
    open: float
    open_without: float
    #: The same share in a mouth of 37 °C without capsaicin.
    open_mouth: float
    shift_mv: float
    #: The voltage at which half stand open.
    middle_mv: float
    #: The temperature that opens as many without capsaicin.
    like_c: float
    #: The temperature at which half stand open, with this much capsaicin.
    half_c: float
    #: How cool the mouth must be for no more to stand open than at 37 °C without capsaicin.
    cool_c: float


def shift_mv(capsaicin_nm: float) -> float:
    """By how many mV capsaicin shifts the channel's curve to lower voltages."""
    return SHIFT_MV * capsaicin_nm / (capsaicin_nm + HALF_NM)


def _energy(voltage_mv: float) -> float:
    """What the warmth must bring to open the gate at this voltage, J/mol."""
    return E_OPEN - E_CLOSE - Z * FARADAY * voltage_mv / 1000


def open_share(temperature_c: float, voltage_mv: float, capsaicin_nm: float) -> float:
    """The share of the channels that stand open."""
    energy = _energy(voltage_mv + shift_mv(capsaicin_nm))
    x = math.log(A_OPEN / B_CLOSE) - energy / (GAS * (temperature_c + KELVIN))
    return 1 / (1 + math.exp(-x))


def like_c(temperature_c: float, voltage_mv: float, capsaicin_nm: float) -> float:
    """The temperature at which as many channels stand open without capsaicin."""
    ease = _energy(voltage_mv + shift_mv(capsaicin_nm)) / _energy(voltage_mv)
    return (temperature_c + KELVIN) / ease - KELVIN


def figures(mouth: Mouth) -> Figures:
    """Everything the page shows of this mouth."""
    t, volt, capsaicin = mouth.temperature_c, mouth.voltage_mv, mouth.capsaicin_nm
    shift = shift_mv(capsaicin)
    eased = _energy(volt + shift)
    factors = math.log(A_OPEN / B_CLOSE)
    charge = Z * FARADAY / 1000
    return Figures(
        open=open_share(t, volt, capsaicin),
        open_without=open_share(t, volt, 0.0),
        open_mouth=open_share(MOUTH_C, volt, 0.0),
        shift_mv=shift,
        middle_mv=(E_OPEN - E_CLOSE - GAS * (t + KELVIN) * factors) / charge - shift,
        like_c=like_c(t, volt, capsaicin),
        half_c=eased / (GAS * factors) - KELVIN,
        cool_c=(MOUTH_C + KELVIN) * eased / _energy(volt) - KELVIN,
    )
