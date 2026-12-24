"""Drops that carry whole helpings only (the page ``millikan``): a charged droplet
of oil is held still between two plates, then let fall; the voltage and the time
give its charge, and the charges of many drops are whole multiples of one.

**The balance** (:func:`balance_v`). Between plates ``d`` apart at the voltage ``U``
the field is ``U/d`` and pulls a charge ``q`` with ``q·U/d``. The drop hangs still
where that is its weight less the air's lift, ``w = 4/3·π·a³·(ρ − ρ_air)·g``
(Wikipedia, "Oil drop experiment", §Method).

**The fall** (:func:`fall_m_s`). ``w`` is far too small for any scale. With the field
off the drop soon falls evenly, weight against the air's drag, and Stokes's law gives
``v = 2·a²·(ρ − ρ_air)·g/(9η)``. The smallest drops slip between the air's molecules
and fall faster; Millikan's correction multiplies ``v`` by ``1 + b/(p·a)`` with the ``b``
he measured (R. A. Millikan, *Physical Review* 2, 109, 1913). Solved for ``a``
(:func:`reckon`), the time over a known way gives the radius, so the weight, so ``q``.

**The common helping** (:func:`helping_c`; derived). The largest amount of which every
charge noted is a whole multiple within ``MISS``. One drop says nothing; two may share a
multiple of the true one; each further drop can only make it smaller.

**The air** (:data:`AIRS`). The drops fall through air of the viscosity W. N. Bond
measured (*Nature* 137, 1031, 1936, for 23 °C); a reader may reckon with it or with
Millikan's value of 1913, 0.6 % lower, which makes every charge come out 0.9 % low.

**The drops** (:func:`drop`) are drawn from a seed, as if they were given whole
helpings of today's elementary charge; the reckoning is not told. Brownian motion
scatters a fall's time by ``√(2Dt)`` over the way, ``D`` after Einstein; it is drawn evenly
with that spread (derived). The voltage is set in steps of 10 V.

**What it leaves out.** Millikan did not hold his drops still in 1913: he timed them
falling and rising, again and again, and let their charge change on the way. Evaporation,
draughts, the start and the end of a fall, other temperatures and pressures.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Literal

Air = Literal["1936", "1913"]

#: The elementary charge, exact by the SI's definition since 2019.
E_C = 1.602176634e-19
#: Millikan's clock oil at 23 °C, his plates' distance and the way he timed (1913).
OIL_KG_M3 = 919.9
GAP_M = 0.016
WAY_M = 0.01021
#: Dry air at 23 °C and 101,325 Pa as an ideal gas; the standard gravity.
AIR_KG_M3 = 1.192
GRAVITY = 9.80665
#: His correction's constant, 0.0006254 cm · cm of mercury, over 76 cm of mercury, in metres.
SLIP_M = 0.0006254 / 76 / 100
#: The viscosity of air at 23 °C, Pa·s: Bond's of 1936, Millikan's of 1913.
AIRS: dict[Air, float] = {"1936": 1.8347e-5, "1913": 1.824e-5}
#: Boltzmann's constant times 296.15 K.
KT_J = 1.380649e-23 * 296.15
#: What the page offers: the voltage and its step, the radius, µm, the helpings on a drop.
VOLTS = (0.0, 5300.0)
VOLT_STEP = 10.0
RADII_UM = (1.0, 2.5)
UNITS = (1, 20)
#: What is drawn: radii to a hundredth, up to nine helpings, held between these voltages.
DRAWN_UM = (1.0, 1.8)
DRAWN_UNITS = 9
DRAWN_VOLTS = (1000.0, 5000.0)
#: A drop counts as still when it drifts at most this share of its free fall.
STILL = 0.01
#: How far a charge may lie from a whole multiple, as a share of itself, and the most helpings tried.
MISS = 0.025
MOST = 12
#: The drops of one series.
DROPS = 10
#: The page's first series: its first drops share a fourfold helping, then a double one, then the single.
SEED = 17

_MASK = 0xFFFFFFFF
_PULL = (OIL_KG_M3 - AIR_KG_M3) * GRAVITY


@dataclass(frozen=True)
class Drop:
    #: The radius, µm, and how many helpings it carries.
    radius_um: float
    units: int
    #: Where in its Brownian spread the fall's time lies, −√3 to √3.
    jitter: float


@dataclass(frozen=True)
class Setup:
    #: The drop (the page's first), the voltage, the viscosity reckoned with.
    radius_um: float = 1.54
    units: int = 4
    volts: float = 2000.0
    air: Air = "1936"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.radius_um) and RADII_UM[0] <= self.radius_um <= RADII_UM[1]):
            raise ValueError("a drop's radius is 1 to 2.5 µm")
        if self.units != int(self.units) or not UNITS[0] <= self.units <= UNITS[1]:
            raise ValueError("a drop carries 1 to 20 elementary charges")
        if not (math.isfinite(self.volts) and VOLTS[0] <= self.volts <= VOLTS[1]):
            raise ValueError("the voltage is 0 to 5300 V")
        if self.air not in AIRS:
            raise ValueError("the viscosity is that of 1936 or of 1913")


@dataclass(frozen=True)
class DropFigures:
    #: The weight less the air's lift, and the field's pull (N).
    weight_n: float
    pull_n: float
    #: The voltage that holds it, and whether this one does.
    balance_v: float
    still: bool
    #: How fast it falls without the field, and rises (falls, below naught) with it.
    fall_m_s: float
    rise_m_s: float
    #: How long the fall over the timed way takes, Brownian motion apart.
    fall_s: float


@dataclass(frozen=True)
class Note:
    """What a reader writes down for one drop: the voltage that held it and the fall's time."""

    volts: float
    fall_s: float


@dataclass(frozen=True)
class Reckoning:
    #: The drop's radius (m), its weight less the air's lift (N) and its charge (C).
    radius_m: float
    weight_n: float
    charge_c: float


def weight_n(radius_m: float) -> float:
    """``4/3·π·a³·(ρ − ρ_air)·g``."""
    return 4 / 3 * math.pi * radius_m**3 * _PULL


def fall_m_s(radius_m: float) -> float:
    """Stokes's speed with Millikan's correction, in the air as it is."""
    return 2 * radius_m**2 * _PULL / (9 * AIRS["1936"]) * (1 + SLIP_M / radius_m)


def balance_v(radius_m: float, units: int) -> float:
    """``U = w·d/q``."""
    return weight_n(radius_m) * GAP_M / (units * E_C)


def figures(setup: Setup) -> DropFigures:
    """The forces on the drop and how it moves."""
    radius = setup.radius_um * 1e-6
    weight = weight_n(radius)
    held = balance_v(radius, setup.units)
    fall = fall_m_s(radius)
    share = setup.volts / held
    return DropFigures(
        weight_n=weight,
        pull_n=share * weight,
        balance_v=held,
        still=abs(share - 1) <= STILL,
        fall_m_s=fall,
        rise_m_s=(share - 1) * fall,
        fall_s=WAY_M / fall,
    )


def reckon(note: Note, air: Air, slip: bool = True) -> Reckoning:
    """What a voltage and a time alone tell: ``v = s/t``, from it the radius (the root of
    ``a² + c·a = 9ηv/(2(ρ − ρ_air)g)``), from it the weight, and ``q = w·d/U``. Without ``slip``, by
    Stokes's law uncorrected."""
    if not (note.volts > 0 and note.fall_s > 0):
        raise ValueError("a charge needs a voltage and a time above naught")
    square = 9 * AIRS[air] * (WAY_M / note.fall_s) / (2 * _PULL)
    half = SLIP_M / 2 if slip else 0.0
    radius = math.sqrt(half * half + square) - half
    weight = weight_n(radius)
    return Reckoning(radius, weight, weight * GAP_M / note.volts)


def helping_c(charges: Sequence[float]) -> float | None:
    """The largest amount of which all ``charges`` are whole multiples, or None if none is found."""
    if not charges:
        return None
    least = min(charges)
    for parts in range(1, MOST + 1):
        counts = [max(1, math.floor(q * parts / least + 0.5)) for q in charges]
        helping = sum(charges) / sum(counts)
        if all(abs(q - n * helping) <= MISS * q for q, n in zip(charges, counts, strict=True)):
            return helping
    return None


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def drops(seed: int) -> list[Drop]:
    """One series of ten drops: a radius, helpings that a voltage of the page can hold, a jitter."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    draw = _mulberry(seed)
    series = []
    for _ in range(DROPS):
        across = DRAWN_UM[0] + (DRAWN_UM[1] - DRAWN_UM[0]) * draw()
        radius_um = math.floor(100 * across + 0.5) / 100
        single = balance_v(radius_um * 1e-6, 1)
        fewest = math.ceil(single / DRAWN_VOLTS[1])
        most = min(DRAWN_UNITS, math.floor(single / DRAWN_VOLTS[0]))
        units = fewest + math.floor(draw() * (most - fewest + 1))
        series.append(Drop(radius_um, units, math.sqrt(3) * (2 * draw() - 1)))
    return series


def reading_s(drop: Drop) -> float:
    """The time a fall takes with its Brownian jitter: spread ``√(2Dt)`` over the timed way."""
    radius = drop.radius_um * 1e-6
    fall = fall_m_s(radius)
    time = WAY_M / fall
    # Einstein: D = kT·v/F, the speed per force, which the fall itself gives.
    spread = math.sqrt(2 * KT_J * fall / weight_n(radius) * time)
    return time * (1 + drop.jitter * spread / WAY_M)


def held(drop: Drop) -> Note:
    """The drop held by the nearest step of the voltage, and timed."""
    volts = VOLT_STEP * math.floor(balance_v(drop.radius_um * 1e-6, drop.units) / VOLT_STEP + 0.5)
    return Note(volts, reading_s(drop))
