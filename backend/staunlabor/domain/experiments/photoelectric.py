"""Light knocks electrons out (the page ``photoeffect``): a metal plate and a
collector in an empty glass tube, light on the plate, a voltage that brakes what
comes out.

**What is measured.** Light frees electrons from a metal only if it is blue
enough: above an edge of the frequency that belongs to the metal's surface. More
light of the same colour frees more of them, but none leaves faster; the fastest
are stopped by a voltage that depends on the colour and the metal alone, and grows
with the frequency along a straight line, steep as ``h/e`` for every metal
(Wikipedia's "Photoelectric effect"; R. A. Millikan, "A Direct Photoelectric
Determination of Planck's h", *Physical Review* 7, 355, 1916, read from Caltech's
scan). Millikan's sodium gave 4.124·10⁻¹⁵ volts per hertz, "about 1 in 200" sure;
``h/e`` is 4.1357·10⁻¹⁵ today.

**Einstein's account** (1905; :func:`quantum_ev`, :func:`stop_v`). Light hands its
energy over in quanta of ``h·f``, one to one electron. Getting out costs the work
function ``W``, so the fastest leave with ``K = h·f − W`` and nothing leaves where
``h·f < W``: the edge is at ``λ₀ = h·c/W``. A braking voltage ``U`` takes ``e·U``;
at ``U₀ = K/e`` nothing arrives. Millikan, whose readings bore the equation out,
called the theory behind it "wholly untenable" in the same paper; the page says so.

**How many** (:func:`yield_share`, :func:`current_a`). Light of the power ``P``
brings ``P/(h·f)`` quanta a second; of these the share ``y·(h·f − W)²`` frees an
electron: near the edge the yield grows with the square of what is left over (Rao
and Dowell, *An Engineering Guide to Photoinjectors*, 2013, eq. 5.21). The factor
``y``, a thousandth per square electronvolt, is assumed: the guide's tables have
copper at 266 nm at 0.014 % and magnesium at 0.62 % in strong fields, and it
differs by a hundredfold with the surface. What a braking voltage lets through is taken
by the same rule, ``y·(h·f − W − e·U)²``, as if the voltage only raised the hurdle:
the end of the curve at ``U₀`` is Einstein's, its shape is this assumption
(Millikan's curves end alike, but are thinner near their foot).

**Why a wave would have to wait** (:func:`wave_wait_s`). Were the light's energy
spread evenly, one atom's face, ``a = 0.1`` nm across, would gather ``I·a²`` watts,
and an electron would need ``W/(I·a²)`` seconds for its work function: an estimate
after a lecture's (NPTEL, "Module 5: Modern Physics", lecture 24, example 8), which
gets 1.6 s for 10 eV under a milliwatt on a tenth of a square centimetre. Measured
is less than a thousand-millionth of a second (Wikipedia).

**The picture's electrons** (:func:`leaves_with_ev`, :func:`flight`,
:func:`place`). Between plate and collector the braking field is even, so each flies
like a stone thrown up: ``s = √K·τ − U·τ²/4`` of the way, ``τ`` counted in the time
an unbraked electron of 1 eV needs to cross. Their energies are spread as the braking
rule asks: the share ``(1 − E/K)²`` has more than ``E``.

**What it leaves out.** The contact voltage between two different metals, which
shifts every reading (Millikan measured it, 2.51 V, and took it off; here the
braking voltage is the one between the surfaces). The surface: its crystal face,
oxide and age change ``W`` by tenths of an electronvolt, and tables differ (sodium
2.28 eV here, 2.75 in Wikipedia's table, 1.82 on Millikan's fresh cut). Electrons
already warm, which blur the edge; two quanta on one electron, which very strong
lasers manage; light thrown back by the metal; the electrons' push on each other.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The SI's exact values: Planck's constant, the speed of light, the elementary
#: charge; and the electron's mass (CODATA 2022).
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
CHARGE_C = 1.602176634e-19
ELECTRON_KG = 9.1093837139e-31

#: The page's metals and their work functions, eV (HyperPhysics' table, "Some data
#: from Handbook of Chemistry and Physics").
METALS: dict[str, float] = {"caesium": 2.1, "sodium": 2.28, "zinc": 4.3, "copper": 4.7}

#: Assumed: electrons freed a quantum, per square electronvolt over the work function.
YIELD_PER_EV2 = 1e-3
#: The lit spot, a square centimetre; an atom's width for the wave's estimate.
SPOT_M2 = 1e-4
ATOM_M = 1e-10

#: The page's two lamps: a red one, a hundred milliwatts on the square centimetre,
#: and an ultraviolet one, a mercury lamp's line, a hundred thousand times weaker.
RED_NM = 650.0
RED_MW = 100.0
UV_NM = 253.7
UV_MW = 0.001

#: The least and the most the engine takes.
LEAST_WORK, MOST_WORK = 1.0, 12.0
LEAST_NM, MOST_NM = 100.0, 1000.0
LEAST_MW, MOST_MW = 1e-6, 1e4
MOST_BRAKE = 20.0

#: Millikan's sodium of 1916, a few hours after the cut: the mercury line's
#: wavelength, Å, as his figures name it, and the voltage at which the current ended,
#: read off his Fig. 5 to about 0.02 V; the contact voltage he measured; the frequency
#: of the edge he found.
MILLIKAN: tuple[tuple[float, float], ...] = (
    (5461.0, -2.04),
    (4339.0, -1.49),
    (4047.0, -1.30),
    (3650.0, -0.92),
    (3125.0, -0.38),
    (2535.0, 0.52),
)
MILLIKAN_CONTACT_V = 2.51
MILLIKAN_EDGE_THZ = 439.0


@dataclass(frozen=True)
class Tube:
    #: W: what an electron needs to leave the plate, eV.
    work_ev: float = METALS["zinc"]
    #: λ and P: the light's wavelength and its power on the lit square centimetre.
    wavelength_nm: float = RED_NM
    power_mw: float = RED_MW
    #: U: the collector so many volts below the plate.
    brake_v: float = 0.0

    def __post_init__(self) -> None:
        if not LEAST_WORK <= self.work_ev <= MOST_WORK:
            raise ValueError(f"the work function is {LEAST_WORK:g} to {MOST_WORK:g} eV")
        if not LEAST_NM <= self.wavelength_nm <= MOST_NM:
            raise ValueError(f"the wavelength is {LEAST_NM:g} to {MOST_NM:g} nm")
        if not LEAST_MW <= self.power_mw <= MOST_MW:
            raise ValueError("the light's power is a nanowatt to ten watts")
        if not 0 <= self.brake_v <= MOST_BRAKE:
            raise ValueError(f"the braking voltage is naught to {MOST_BRAKE:g} V")


def frequency_thz(wavelength_nm: float) -> float:
    """``f = c/λ``, in 10¹² Hz."""
    return LIGHT_M_S / wavelength_nm * 1e-3


def quantum_ev(wavelength_nm: float) -> float:
    """``h·f = h·c/λ``: one quantum of the light, eV."""
    return PLANCK_J_S * LIGHT_M_S / (wavelength_nm * 1e-9) / CHARGE_C


def edge_nm(work_ev: float) -> float:
    """``λ₀ = h·c/W``: light of longer waves frees nothing."""
    return PLANCK_J_S * LIGHT_M_S / (work_ev * CHARGE_C) * 1e9


def stop_v(work_ev: float, wavelength_nm: float) -> float:
    """``U₀ = (h·f − W)/e``: the voltage that stops the fastest; naught where nothing leaves."""
    return max(0.0, quantum_ev(wavelength_nm) - work_ev)


def quanta_per_s(tube: Tube) -> float:
    """``n = P/(h·f)``: the quanta that reach the plate a second."""
    return tube.power_mw * 1e-3 / (quantum_ev(tube.wavelength_nm) * CHARGE_C)


def yield_share(over_ev: float) -> float:
    """``y·(h·f − W)²``: the share of the quanta that frees an electron, at most all."""
    return min(1.0, YIELD_PER_EV2 * max(0.0, over_ev) ** 2)


def current_a(tube: Tube) -> float:
    """``I = e·n·y·(h·f − W − e·U)²``: the current at the collector, ampere."""
    over = stop_v(tube.work_ev, tube.wavelength_nm) - tube.brake_v
    return CHARGE_C * quanta_per_s(tube) * yield_share(over)


def wave_wait_s(work_ev: float, power_mw: float) -> float:
    """``t = W/(I·a²)``: how long one atom's face would gather an evenly spread
    wave's energy until it had the work function."""
    return work_ev * CHARGE_C / (power_mw * 1e-3 / SPOT_M2 * ATOM_M**2)


def leaves_with_ev(most_ev: float, chance: float) -> float:
    """The energy towards the collector of the electron a draw ``chance`` from 0 to 1
    picks: ``K·(1 − √chance)``, so that the share ``(1 − E/K)²`` has more than ``E``."""
    if not 0 <= chance <= 1:
        raise ValueError("a chance is from 0 to 1")
    return most_ev * (1 - math.sqrt(chance))


def flight(energy_ev: float, brake_v: float) -> float:
    """How long an electron is under way, to the collector or back to the plate, in
    the time an unbraked one of 1 eV needs to cross."""
    if not energy_ev > 0:
        raise ValueError("an electron under way has some energy")
    if energy_ev >= brake_v:
        return 2 / (math.sqrt(energy_ev) + math.sqrt(energy_ev - brake_v))
    return 4 * math.sqrt(energy_ev) / brake_v


def place(energy_ev: float, brake_v: float, clock: float) -> float:
    """``s = √K·τ − U·τ²/4``: how far across it is after ``clock``, from the plate's 0
    to the collector's 1."""
    return math.sqrt(energy_ev) * clock - brake_v * clock**2 / 4


def millikan_v(reading_v: float) -> float:
    """A reading of Millikan's with the contact voltage taken off: the voltage
    between the surfaces."""
    return reading_v + MILLIKAN_CONTACT_V


@dataclass(frozen=True)
class PhotoeffectFigures:
    #: f and h·f: the light's frequency and one of its quanta.
    frequency_thz: float
    quantum_ev: float
    #: λ₀: the metal's edge.
    edge_nm: float
    #: h·f − W: what is left over; below naught nothing leaves.
    over_ev: float
    frees: bool
    #: U₀ and the fastest electrons' speed.
    stop_v: float
    speed_km_s: float
    #: How many quanta come a second, the share that frees one, and the freed.
    quanta_per_s: float
    yield_share: float
    freed_per_s: float
    #: The current now, and unbraked.
    current_a: float
    full_current_a: float
    #: The wait the light would mean for an even wave.
    wave_wait_s: float


def figures(tube: Tube) -> PhotoeffectFigures:
    """The page's numbers for ``tube``."""
    quantum = quantum_ev(tube.wavelength_nm)
    over = quantum - tube.work_ev
    most = max(0.0, over)
    quanta = quanta_per_s(tube)
    freed = quanta * yield_share(over)
    return PhotoeffectFigures(
        frequency_thz=frequency_thz(tube.wavelength_nm),
        quantum_ev=quantum,
        edge_nm=edge_nm(tube.work_ev),
        over_ev=over,
        frees=over > 0,
        stop_v=most,
        speed_km_s=math.sqrt(2 * most * CHARGE_C / ELECTRON_KG) / 1000,
        quanta_per_s=quanta,
        yield_share=yield_share(over),
        freed_per_s=freed,
        current_a=current_a(tube),
        full_current_a=CHARGE_C * freed,
        wave_wait_s=wave_wait_s(tube.work_ev, tube.power_mw),
    )
