"""Why the Sun does not go out: protons in the Sun's core run at each other and turn back,
and almost never one of the pairs fuses (the page ``fusion``).

**The hill** (:func:`hill_kev`, :func:`turn_fm`). Two protons repel each other with the energy
``αħc/r``: 1440 keV where they touch, taken as a femtometre (Wikipedia, "Nuclear fusion"). At
15.7 million kelvins a pair has 2 keV on average, so it turns back hundreds of femtometres out,
and the share of pairs with enough energy for the top (:func:`classic_log10`) has 460 noughts
behind its point.

**The way through** (:func:`through`). Quantum mechanics lets a pair through the hill with the
Gamow factor ``exp(−√(E_G/E))``, ``E_G = 2μc²(πα)² = 493`` keV. Fast pairs are rare, slow ones do
not get through; most of what fuses has the energy in between, the Gamow peak (:func:`peak_kev`).

**The rate** (:func:`sigma_v`). The cross section is ``S(E)/E`` times the Gamow factor, with
``S(E) = S(0) + S′(0)·E`` from "Solar fusion cross sections II" (Adelberger et al. 2011), averaged
over the Maxwell distribution by Simpson's rule. This ``S`` is 5·10¹⁷ times smaller than that of
the next step, a proton on a deuteron: here one proton must turn into a neutron while the two are
together, the second slowness. ``n²⟨σv⟩/2`` pairs fuse a second and cubic metre, and a proton waits ``1/(n⟨σv⟩)``.

**The power** (:func:`figures`). Two such starts make one helium nucleus on the commonest way
(pp I), 26.732 MeV less the 0.59 MeV of the neutrinos; every start counts for half of it.

**What it leaves out.** The other branches, where one start is enough for a helium nucleus, and
the carbon cycle: at the Sun's centre the page's 181 W/m³ stand against 276.5 of the solar models.
The electrons between the protons, which screen them a little and speed it up by some 5 per cent.
And the star: temperature, density and hydrogen are set by hand here, while a real core that ran
hotter would expand and cool again. The person beside it (:data:`PERSON_W_M3`) is Kleiber's rule
for 70 kg at the density of water.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The fine-structure constant; the proton's rest energy, keV, and mass, kg; Boltzmann's constant, keV/K;
#: the speed of light, m/s; a keV in joules; a year, s; α·ħc, keV·fm.
ALPHA = 7.2973525693e-3
PROTON_KEV = 938_272.08816
PROTON_KG = 1.67262192369e-27
BOLTZMANN_KEV = 8.617333262e-8
LIGHT_M_S = 299_792_458.0
KEV_J = 1.602176634e-16
YEAR_S = 365.25 * 86_400
HILL_KEV_FM = 1439.96448
#: Where two protons touch, fm: Wikipedia's round figure for a nucleus's size.
TOUCH_FM = 1.0
#: ``2μc²(πα)²`` with the pair's reduced mass, half a proton's.
GAMOW_KEV = PROTON_KEV * (math.pi * ALPHA) ** 2

#: The p + p reaction's S-factor, keV·b, and its slope, b (Adelberger et al. 2011, table I); a barn, m².
S0_KEV_B = 4.01e-22
S1_B = 4.49e-24
BARN_M2 = 1e-28
#: The next step's, a proton on a deuteron, keV·b (the same table).
S0_NEXT_KEV_B = 2.14e-4
#: What one start gives, keV: half of a helium nucleus's 26.732 MeV less the neutrinos' 0.59 (pp I).
START_KEV = (26_732.0 - 590.0) / 2

#: What solar models give for the centre, W/m³ (Wikipedia, "Solar core").
MODEL_W_M3 = 276.5
#: A resting person of 70 kg, W, by Kleiber's 70 kcal a day per kg^(3/4), and as much of people, W/m³,
#: taken at the density of water.
PERSON_KG = 70.0
PERSON_W = 70.0 * PERSON_KG**0.75 * 4184.0 / 86_400
PERSON_W_M3 = PERSON_W / PERSON_KG * 1000

#: The bounds: millions of kelvins, g/cm³, hydrogen's share of the mass.
TEMP_MK = (5.0, 20.0)
DENSITY_G_CM3 = (10.0, 200.0)
HYDROGEN = (0.3, 0.75)

#: The average over the energies: this far past the peak, in kT, in so many steps.
REACH_KT = 30.0
STEPS = 400


@dataclass(frozen=True)
class Core:
    """A piece of a star's core; the start is the Sun's centre (NASA's fact sheet; Wikipedia for the hydrogen)."""

    temp_mk: float = 15.7
    density_g_cm3: float = 162.0
    hydrogen: float = 0.34

    def __post_init__(self) -> None:
        if not (math.isfinite(self.temp_mk) and TEMP_MK[0] <= self.temp_mk <= TEMP_MK[1]):
            raise ValueError("the core has 5 to 20 million kelvins")
        if not (math.isfinite(self.density_g_cm3) and DENSITY_G_CM3[0] <= self.density_g_cm3 <= DENSITY_G_CM3[1]):
            raise ValueError("the core has 10 to 200 g/cm³")
        if not (math.isfinite(self.hydrogen) and HYDROGEN[0] <= self.hydrogen <= HYDROGEN[1]):
            raise ValueError("the core is 30 to 75 % hydrogen")


def thermal_kev(temp_mk: float) -> float:
    """``kT``, keV."""
    if not (math.isfinite(temp_mk) and temp_mk > 0):
        raise ValueError("the gas is warmer than absolute zero")
    return BOLTZMANN_KEV * 1e6 * temp_mk


def hill_kev(distance_fm: float) -> float:
    """The energy it takes to bring two protons this near to each other."""
    if not (math.isfinite(distance_fm) and distance_fm > 0):
        raise ValueError("the protons are some way apart")
    return HILL_KEV_FM / distance_fm


def turn_fm(energy_kev: float) -> float:
    """How near a pair with this energy gets before it turns back."""
    if not (math.isfinite(energy_kev) and energy_kev > 0):
        raise ValueError("the pair has some energy")
    return HILL_KEV_FM / energy_kev


def through(energy_kev: float) -> float:
    """The Gamow factor ``exp(−√(E_G/E))``; naught for a pair at rest."""
    return math.exp(-math.sqrt(GAMOW_KEV / energy_kev)) if energy_kev > 0 else 0.0


def fast(energy_kev: float, kt_kev: float) -> float:
    """The share of the pairs with this energy, per keV (Maxwell and Boltzmann)."""
    x = energy_kev / kt_kev
    return 2 / math.sqrt(math.pi) * math.sqrt(x) * math.exp(-x) / kt_kev


def peak_kev(kt_kev: float) -> float:
    """The Gamow peak, ``(E_G·(kT/2)²)^(1/3)``: the energy most of the fusing pairs have."""
    return math.cbrt(GAMOW_KEV * (kt_kev / 2) ** 2)


def window(energy_kev: float, kt_kev: float) -> float:
    """How often pairs of this energy fuse against those at the peak: ``e^(−E/kT)`` times the Gamow factor."""
    top = peak_kev(kt_kev)
    return through(energy_kev) / through(top) * math.exp((top - energy_kev) / kt_kev)


def classic_log10(kt_kev: float) -> float:
    """The power of ten of the share of pairs above the hill's top, by the Maxwell distribution's tail."""
    x = hill_kev(TOUCH_FM) / kt_kev
    return (math.log(2 / math.sqrt(math.pi) * math.sqrt(x)) - x) / math.log(10)


def sigma_v(kt_kev: float) -> float:
    """``⟨σv⟩`` of p + p, m³/s: ``√(8/(πμ(kT)³))·∫ S(E)·exp(−E/kT − √(E_G/E)) dE``."""
    h = (peak_kev(kt_kev) + REACH_KT * kt_kev) / STEPS
    total = 0.0
    for i in range(1, STEPS + 1):
        energy = i * h
        weight = 1 if i == STEPS else 4 if i % 2 else 2
        total += weight * (S0_KEV_B + S1_B * energy) * through(energy) * math.exp(-energy / kt_kev)
    speed = LIGHT_M_S * math.sqrt(16 / (math.pi * PROTON_KEV))
    return speed * kt_kev**-1.5 * total * h / 3 * BARN_M2


def _part(x: float) -> float:
    return x - math.floor(x)


def pair_kev(kt_kev: float, k: int) -> float:
    """The energy of the page's ``k``-th pair: spread as in the gas, the same list every time.

    ``−ln u₁ − ln u₂·cos²(2πu₃)`` has the Maxwell energies' distribution for even ``u``; here they are the
    broken parts of the multiples of √2, √3 and √5.
    """
    u, v, w = (_part((k + 1) * math.sqrt(p)) for p in (2, 3, 5))
    return kt_kev * (-math.log(u) - math.log(v) * math.cos(2 * math.pi * w) ** 2)


@dataclass(frozen=True)
class CoreFigures:
    #: The heat, W/m³, and how many times as much people of the same volume give.
    power_w_m3: float
    person_times: float
    #: How long a proton waits on average, thousands of millions of years.
    wait_gy: float
    #: A pair's energy on average, and the energy most fusing pairs have, keV.
    mean_kev: float
    peak_kev: float
    #: One pair in how many gets through the hill at that energy, by the Gamow factor.
    one_in: float
    #: The noughts behind the point of the share that would get over the top.
    noughts: int


def figures(core: Core) -> CoreFigures:
    kt = thermal_kev(core.temp_mk)
    protons = core.density_g_cm3 * 1000 * core.hydrogen / PROTON_KG
    each = protons * sigma_v(kt)
    power = protons * each / 2 * START_KEV * KEV_J
    return CoreFigures(
        power_w_m3=power,
        person_times=PERSON_W_M3 / power,
        wait_gy=1 / each / YEAR_S / 1e9,
        mean_kev=1.5 * kt,
        peak_kev=peak_kev(kt),
        one_in=1 / through(peak_kev(kt)),
        noughts=math.floor(-classic_log10(kt)),
    )
