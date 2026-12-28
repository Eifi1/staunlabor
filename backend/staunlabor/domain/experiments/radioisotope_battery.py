"""Nearly fifty years of power without the Sun (the page ``nuclearbattery``): the plutonium generators of Voyager 1, a little weaker every
year, beside a solar panel that travels with them.

**The heat.** A gram of plutonium-238 gives ``p = (ln 2/T)·(N_A/M)·E`` (:func:`gram_w`), 0.57 W, with the half-life ``T`` = 87.7 years and the
decay's energy ``E`` = 5.593 MeV (Wikipedia, "Plutonium-238"). It falls by half every 87.7 years whatever one does.

**The electricity.** Thermocouples make 470 W of the 7200 W at the launch, 6.5 per cent. They age as well: ``P(t) = P₀·2^(−t/T)·e^(−k·t)``.
The rate ``k`` is **fitted** so that 45 years after the launch NASA's "about 230 watts" are left; it comes to 0.8 per cent a year, as much as the
decay takes. The readings of 2001 (315 W) and 2008 (about 285 W) are not used for it: the curve passes them 3 and 2 per cent too high.
(Wikipedia's "around 220 W" for 2022 cites the same NASA page, which says 230.)

**The panel.** Sunlight thins out as ``1/r²``. The panel is as good as Juno's, 486 W from 50 m² at Jupiter, 5.2 astronomical units (AU) from the
Sun. The distance is Voyager 1's: straight lines between dated distances (Wikipedia, "Voyager 1"), and from the last on 17 km/s.

**Left out.** That the couples' share also falls because the plutonium cools and that ageing need not be a steady rate; that solar cells
work less well in cold and faint light and age; the generators' heat used for warmth; that plutonium's daughter uranium-234 decays, too.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Plutonium-238: half-life, years; a decay's energy, MeV; an atom's mass, u.
HALF_LIFE_A = 87.7
DECAY_MEV = 5.593
MASS_U = 238.0496
#: Joules in a MeV (the exact charge), atoms in a mole, seconds in a year of 365.25 days.
MEV_J = 1.602176634e-13
AVOGADRO = 6.02214076e23
YEAR_S = 31_557_600.0
#: The three generators' heat at the launch, W.
HEAT_W = 7200.0
#: What Voyager 1's generators really gave: years after the launch, W. At the launch, at the beginning of 2001 and of 2008, in September 2022.
READINGS = ((0.0, 470.0), (23.3, 315.0), (30.3, 285.0), (45.0, 230.0))
LAUNCH_W = READINGS[0][1]
#: The ageing, a year, fitted to the last of them.
FITTED = READINGS[-1]
AGEING_A = math.log(LAUNCH_W * 2 ** (-FITTED[0] / HALF_LIFE_A) / FITTED[1]) / FITTED[0]
#: Sunlight at the Earth's distance, W/m²; Juno's panel: W, m², at so many AU.
SUN_W_M2 = 1361.0
JUNO = (486.0, 50.0, 5.2)
#: Voyager 1: years after 5 September 1977 and AU from the Sun. The launch, Jupiter (5 March 1979), Saturn (12 November 1980), past
#: Pioneer 10 (17 February 1998), into the solar wind's edge (15 December 2004), out of it (25 August 2012), November 2026.
WAY = ((0.0, 1.0), (1.496, 5.2), (3.187, 9.5), (20.45, 69.4), (27.28, 94.0), (34.97, 121.0), (49.2, 173.0))
#: From the last on: 17 km/s, in AU a year.
SPEED_AU_A = 17.0 * YEAR_S / 149_597_870.7

YEARS = (0.0, 60.0)
PANEL_M2 = (10.0, 200.0)
COUPLES = ("ageing", "fresh")


@dataclass(frozen=True)
class Setup:
    """Years since the launch, whether the thermocouples age, and the panel's area, m²."""

    years: float = 0.0
    couples: str = "ageing"
    panel_m2: float = 50.0

    def __post_init__(self) -> None:
        if not YEARS[0] <= self.years <= YEARS[1]:
            raise ValueError("the years since the launch are 0 to 60")
        if self.couples not in COUPLES:
            raise ValueError("the thermocouples are ageing or fresh")
        if not PANEL_M2[0] <= self.panel_m2 <= PANEL_M2[1]:
            raise ValueError("the panel is 10 to 200 m²")


@dataclass(frozen=True)
class Figures:
    """The page's numbers. ``efficiency`` is electricity over heat, ``lost_w`` what the next year takes, ``needed_m2`` the panel that would
    give what the generators give."""

    heat_w: float
    fuel_kg: float
    electric_w: float
    efficiency: float
    lost_w: float
    distance_au: float
    sunlight_w_m2: float
    panel_w: float
    needed_m2: float


def gram_w() -> float:
    """The heat of a gram of plutonium-238, W."""
    return math.log(2) / (HALF_LIFE_A * YEAR_S) * AVOGADRO / MASS_U * DECAY_MEV * MEV_J


def distance_au(years: float) -> float:
    """How far Voyager 1 is from the Sun."""
    for (t0, r0), (t1, r1) in pairwise(WAY):
        if years <= t1:
            return r0 + (r1 - r0) * (years - t0) / (t1 - t0)
    last, far = WAY[-1]
    return far + SPEED_AU_A * (years - last)


def electric_w(years: float, couples: str) -> float:
    """What the generators give after so many years, W."""
    ageing = math.exp(-AGEING_A * years) if couples == "ageing" else 1.0
    return LAUNCH_W * 2 ** (-years / HALF_LIFE_A) * ageing


def figures(s: Setup) -> Figures:
    """The page's numbers at ``s``."""
    heat = HEAT_W * 2 ** (-s.years / HALF_LIFE_A)
    electric = electric_w(s.years, s.couples)
    r = distance_au(s.years)
    juno_w, juno_m2, juno_au = JUNO
    per_m2 = juno_w / juno_m2 * (juno_au / r) ** 2
    return Figures(
        heat_w=heat,
        fuel_kg=heat / gram_w() / 1000,
        electric_w=electric,
        efficiency=electric / heat,
        lost_w=electric - electric_w(s.years + 1, s.couples),
        distance_au=r,
        sunlight_w_m2=SUN_W_M2 / r**2,
        panel_w=per_m2 * s.panel_m2,
        needed_m2=electric / per_m2,
    )
