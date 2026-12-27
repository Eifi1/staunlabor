"""The chimney catches the smoke (the page ``smokefilter``): an electrostatic precipitator, one lane between two earthed plates with
wires at high voltage in its middle, and how much of the smoke gets through.

**The charge** (:func:`_charge_c`). The wires make ions, and the ions settle on every grain in two ways: they are driven onto it along
the field until its own charge turns them away, ``3π·ε₀·d²·E·t/(t + τ)`` with ``τ = 4ε₀/(N·e·b)``, and they stray onto it by their heat,
``(2π·ε₀·d·k·T/e)·ln(1 + t/t₀)`` with ``t₀ = 8ε₀·k·T/(d·v·N·e²)``. The sum of the two "is a very good approximation to the measured
charge" (EPA Air Pollution Control Cost Manual, section 6, chapter 3, 2002, equations 3.7 to 3.12; the second in SI units, as in Patterson
and others, *Controls for Fine Particle Emissions from Industrial Sources in California*, 1982, equation 5.6.1-1). The grains are
taken as conductors, as the EPA does.

**The ions.** Their current is ``4.12·10⁻³²·E⁵``, a fit to power plants' flue gas, their mobility ``1.1·10⁻⁶·T``, their speed
``25.72·√T``, their number ``j/(e·b·E)`` (all Patterson). There are none below the voltage at which the wire begins to glow, the EPA's
equations 3.1 and 3.2 for the tufts of a wire of 2.7 mm.

**The drift** (:func:`_mobility`). The field at the plate, ``E/1.75`` (Patterson; EPA 3.31), pulls the charge through the gas:
``w = q·E_p·C/(3π·η·d)``, Stokes' drag with Cunningham's correction ``C`` for grains so small that they slip between the molecules.

**The catch** (:func:`left_after`). The gas is turbulent and stirs the smoke evenly, so in every moment the plates take the same share
of what is there: Deutsch's law, ``exp(−w·t/s)`` between plates ``s`` from the wires, which is ``exp(−w·A/Q)``. As the charge grows
on the way, ``w·t`` is the integral of the drift over the time in the lane; it has a closed form.

**What it leaves out.** Smoke that slips past the fields and dust knocked loose again as the plates are rapped (the EPA's averages for
fly ash: 7 and 12 % in every section). The factor by which Patterson raises the drift to fit measurements. How the dust conducts: a
badly conducting layer sparks back, a well conducting grain, soot among them, gives its charge up and jumps off. The charge the smoke
itself brings into the field. Grains below 0.1 µm, some of which get no charge at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

EPS0 = 8.854e-12
E_C = 1.602176634e-19
K_J_K = 1.380649e-23
#: The gas: 300 °F, at which the EPA's tables take the flue gas of coal, at the air's pressure; air's gas constant.
GAS_K = 422.0
AIR_PA = 101_325.0
R_AIR = 287.05

#: The wire's distance from either plate and its radius, m.
GAP_M = 0.114
WIRE_M = 0.00135

#: What the page's sliders reach: kilovolts, a grain's size, µm, the plates' length, m, the gas's speed, m/s.
KILOVOLTS = (5.0, 45.0)
GRAIN_UM = (0.1, 10.0)
PLATES_M = (1.0, 20.0)
SPEED_M_S = (0.5, 3.0)


@dataclass(frozen=True)
class Setup:
    on: bool = False
    kilovolts: float = 30.0
    grain_um: float = 3.0
    plates_m: float = 8.0
    speed_m_s: float = 1.0

    def __post_init__(self) -> None:
        if not KILOVOLTS[0] <= self.kilovolts <= KILOVOLTS[1]:
            raise ValueError("the wires are at 5 to 45 kilovolts")
        if not GRAIN_UM[0] <= self.grain_um <= GRAIN_UM[1]:
            raise ValueError("a grain is 0.1 to 10 µm across")
        if not PLATES_M[0] <= self.plates_m <= PLATES_M[1]:
            raise ValueError("the plates are 1 to 20 m long")
        if not SPEED_M_S[0] <= self.speed_m_s <= SPEED_M_S[1]:
            raise ValueError("the gas moves at 0.5 to 3 m/s")


def spark_kv() -> float:
    """``6.3·10⁵·(273/T)^1.65·s``: the voltage at which sparks jump to the plate (EPA 3.4, 3.5)."""
    return 6.3e5 * (273 / GAS_K) ** 1.65 * GAP_M / 1000


def onset_kv() -> float:
    """``E_c·r·ln(d/r)``: the voltage at which the wire begins to give off ions (EPA 3.1, 3.2, and 0.6 for a wire in use)."""
    density = 293 / GAS_K
    surface = 0.6 * 3.126e6 * density * (1 + 0.0301 * math.sqrt(density / WIRE_M))
    return surface * WIRE_M * math.log(4 / math.pi * GAP_M / WIRE_M) / 1000


def state(s: Setup) -> str:
    """Whether the wires are off, too weak to give off ions, at work, or sparking."""
    if not s.on:
        return "off"
    if s.kilovolts < onset_kv():
        return "weak"
    return "works" if s.kilovolts <= spark_kv() else "sparks"


@dataclass(frozen=True)
class _Charging:
    #: The most the field drives onto a grain, C, and the time to half of it, s; the other way's charge, C, and time, s.
    field_c: float
    field_s: float
    heat_c: float
    heat_s: float


def _charging(s: Setup) -> _Charging:
    field = 1000 * s.kilovolts / GAP_M
    mobility = 1.1e-6 * GAS_K
    ions = 4.12e-32 * field**5 / (E_C * mobility * field)
    d = 1e-6 * s.grain_um
    heat = K_J_K * GAS_K
    return _Charging(
        field_c=3 * math.pi * EPS0 * d * d * field,
        field_s=4 * EPS0 / (ions * E_C * mobility),
        heat_c=2 * math.pi * EPS0 * d * heat / E_C,
        heat_s=8 * EPS0 * heat / (d * 25.72 * math.sqrt(GAS_K) * ions * E_C**2),
    )


def _charge_c(c: _Charging, t: float) -> float:
    """A grain's charge after ``t`` seconds among the ions."""
    return c.field_c * t / (t + c.field_s) + c.heat_c * math.log1p(t / c.heat_s)


def _slip(grain_um: float) -> float:
    """``1 + (2λ/d)·(1.26 + 0.40·exp(−1.10·d/2λ))``: how much more easily so small a grain moves than Stokes' law has it."""
    free = _viscosity() / AIR_PA * math.sqrt(math.pi * R_AIR * GAS_K / 2)
    d = 1e-6 * grain_um
    return 1 + 2 * free / d * (1.26 + 0.40 * math.exp(-1.10 * d / (2 * free)))


def _viscosity() -> float:
    """``1.72·10⁻⁵·(T/273)^0.71``: how thick the gas is, Pa·s (EPA 3.28)."""
    return 1.72e-5 * (GAS_K / 273) ** 0.71


def _mobility(s: Setup) -> float:
    """``E_p·C/(3π·η·d)``: how fast the field at the plate pulls a grain, for each coulomb on it."""
    at_plate = 1000 * s.kilovolts / GAP_M / 1.75
    return at_plate * _slip(s.grain_um) / (3 * math.pi * _viscosity() * 1e-6 * s.grain_um)


def left_after(s: Setup, metres: float) -> float:
    """``exp(−∫w dt/s)``: the share of the smoke still in the gas so many metres down the lane."""
    if not 0 <= metres <= s.plates_m:
        raise ValueError("the lane runs from 0 to the plates' end")
    if state(s) != "works":
        return 1.0
    c, t = _charging(s), metres / s.speed_m_s
    driven = c.field_c * (t - c.field_s * math.log1p(t / c.field_s))
    strayed = c.heat_c * ((t + c.heat_s) * math.log1p(t / c.heat_s) - t)
    return math.exp(-_mobility(s) * (driven + strayed) / GAP_M)


def worst_um(s: Setup) -> float:
    """The size of which most gets through, µm, tried at 41 sizes from 0.1 to 10 µm, then three times more closely around the best."""
    low, high = (math.log(end) for end in GRAIN_UM)

    def left(size: float) -> float:
        grain = min(GRAIN_UM[1], max(GRAIN_UM[0], math.exp(size)))
        return left_after(replace(s, grain_um=grain), s.plates_m)

    for _ in range(4):
        step = (high - low) / 40
        best = max((low + k * step for k in range(41)), key=left)
        low, high = max(low, best - step), min(high, best + step)
    return math.exp((low + high) / 2)


@dataclass(frozen=True)
class SmokefilterFigures:
    state: str
    #: The share of the smoke that leaves the chimney.
    escaped: float
    #: What a grain carries at the lane's end, elementary charges, and how fast it then drifts, cm/s; naught without ions.
    charges: float
    drift_cm_s: float
    #: The time in the lane, s, and the plates' area for each cubic metre a second, s/m.
    seconds: float
    area_s_m: float
    #: The size of which most gets through, µm, and its share; ``None`` where nothing is caught.
    worst_um: float | None
    worst_escaped: float | None
    onset_kv: float
    spark_kv: float


def figures(s: Setup) -> SmokefilterFigures:
    """The page's numbers for one lane and one size of grain."""
    works = state(s) == "works"
    seconds = s.plates_m / s.speed_m_s
    charge = _charge_c(_charging(s), seconds) if works else 0.0
    worst = worst_um(s) if works else None
    return SmokefilterFigures(
        state=state(s),
        escaped=left_after(s, s.plates_m),
        charges=charge / E_C,
        drift_cm_s=100 * _mobility(s) * charge if works else 0.0,
        seconds=seconds,
        area_s_m=seconds / GAP_M,
        worst_um=worst,
        worst_escaped=None if worst is None else left_after(replace(s, grain_um=worst), s.plates_m),
        onset_kv=onset_kv(),
        spark_kv=spark_kv(),
    )
