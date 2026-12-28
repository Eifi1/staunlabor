"""One gram of antimatter: what comes out when it meets as much matter, how long that would run a lamp or a city, and what making it takes (the
page ``antimatter``).

**The energy** (:func:`figures`). A particle and its antiparticle vanish together, so ``m`` of antimatter takes ``m`` of matter with it and
``E = 2mc²`` comes out: 1.8·10¹⁷ J for a kilogram with a kilogram (English Wikipedia, "Antimatter").

**What it comes out as.** An electron and a positron at rest leave two photons of 511 keV that fly apart (Wikipedia, "Annihilation"). A proton and an
antiproton leave pions, 3.05 charged and 1.93 neutral ones on average (Klempt, Batty and Richard 2005, eq. 5.3, which counts all neutral particles but
kaons as pions). The page shares the energy evenly among them. The neutral ones become gamma rays at once; of the charged ones' energy 0.22 + ⅔·0.78
= 0.74 ends in neutrinos (Wikipedia, "Antimatter", after Borowski 1987), which nothing holds back, and the rest in electrons and positrons.

**What it runs.** An imagined power station turns a share of all that is not a neutrino into electricity: 33 % at the start, as nuclear power stations
do. The lamp takes 100 W; the city is Zürich, 2700 GWh in 2024 (the city's own monitoring).

**What it costs.** CERN reckons a billion times the energy that antimatter holds in its own mass, and says that its Antimatter Factory, when it runs,
delivers 400 million antiprotons an hour.

**What it leaves out.** Kaons and the few direct photons; the electron and positron of the two hydrogen atoms, a two-thousandth of the energy, are shared
out with the rest; the energy of motion before the meeting; positrons left over, which meet electrons in turn (a thousandth more); how one would keep
the antimatter, which no one can beyond some billion particles; and any way to build such a power station.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

LIGHT_M_S = 299_792_458.0
#: Joules in a MeV (CODATA 2018, exact).
MEV_J = 1.602176634e-13
#: The masses of an electron, a proton and a hydrogen atom, kg (CODATA 2018).
ELECTRON_KG = 9.1093837015e-31
PROTON_KG = 1.67262192369e-27
HYDROGEN_KG = 1.6735328e-27

#: Pions of an antiproton's end on a proton: charged and neutral (Klempt and others 2005, eq. 5.3).
CHARGED = 3.05
NEUTRAL = 1.93
#: The part of the charged pions' energy that ends in neutrinos: their own decay's, then two thirds of the muons'.
INTO_NEUTRINOS = 0.22 + 2 / 3 * 0.78

#: What the electricity runs, W: a lamp, and the city of Zürich in 2024, 2700 GWh in 366 days.
LAMP_W = 100.0
CITY_W = 2700e9 / (366 * 24)

#: How much more energy the making takes than the antimatter holds in its mass, and the antiprotons an hour (both CERN).
MAKING = 1e9
FACTORY_PER_H = 4e8
HOURS_A_YEAR = 365.25 * 24

#: The page's ends: the mass as a power of ten of a gram, and the share that becomes electricity, %.
POWER = (-12.0, 0.0)
TURNED_PCT = (10.0, 100.0)
#: What meets: the lighter of the two atoms' parts alone, or whole atoms of antihydrogen and hydrogen.
PARTICLE_KG = {"positrons": ELECTRON_KG, "antihydrogen": HYDROGEN_KG}


@dataclass(frozen=True)
class Setup:
    #: The antimatter's mass is ``10**power`` grams.
    power: float = 0.0
    kind: str = "positrons"
    turned_pct: float = 33.0

    def __post_init__(self) -> None:
        if self.kind not in PARTICLE_KG:
            raise ValueError("the antimatter is positrons or antihydrogen")
        for name, value, (least, most) in (
            ("the mass, as a power of ten of a gram,", self.power, POWER),
            ("the share turned into electricity, %,", self.turned_pct, TURNED_PCT),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class AntimatterFigures:
    mass_g: float
    #: What one meeting gives, MeV.
    meeting_mev: float
    #: What comes out, J, and what it comes out as.
    energy_j: float
    gamma_j: float
    electrons_j: float
    neutrinos_j: float
    #: The electricity, J, and how long it runs the lamp and the city, s.
    electric_j: float
    lamp_s: float
    city_s: float
    #: The energy the making takes, J, and the years CERN's factory needs for as much mass in antiprotons, running without a break.
    making_j: float
    factory_years: float


def figures(s: Setup) -> AntimatterFigures:
    """The page's numbers for ``s``."""
    mass_g = 10**s.power
    own = mass_g / 1000 * LIGHT_M_S**2
    energy = 2 * own
    charged = CHARGED / (CHARGED + NEUTRAL) if s.kind == "antihydrogen" else 0.0
    neutrinos = energy * charged * INTO_NEUTRINOS
    electric = (energy - neutrinos) * s.turned_pct / 100
    return AntimatterFigures(
        mass_g=mass_g,
        meeting_mev=2 * PARTICLE_KG[s.kind] * LIGHT_M_S**2 / MEV_J,
        energy_j=energy,
        gamma_j=energy * (1 - charged),
        electrons_j=energy * charged * (1 - INTO_NEUTRINOS),
        neutrinos_j=neutrinos,
        electric_j=electric,
        lamp_s=electric / LAMP_W,
        city_s=electric / CITY_W,
        making_j=MAKING * own,
        factory_years=mass_g / (1000 * PROTON_KG * FACTORY_PER_H * HOURS_A_YEAR),
    )
