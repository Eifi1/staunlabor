"""The heavier, the smaller (the page ``whitedwarf``): a burnt-out star that only
its electrons hold up, how it shrinks as matter is poured onto it, and the mass
at which it can no longer stand.

A white dwarf burns nothing. What carries its weight is that no two electrons
may be in the same state: packed closer, each must take a faster one, and that
pushes back even in the cold. The model is Chandrasekhar's: a round star at rest,
at zero temperature, its electrons a free gas, its mass the nuclei's.

**The matter.** ``x = p/(m_e·c)`` is the momentum of the fastest electrons over
their rest mass times the speed of light. Counting the states up to it gives the
density ``ρ = B·x³``, ``B = (8π/3)·μ_e·m_u·(m_e·c/h)³`` (English Wikipedia,
"Chandrasekhar's white dwarf equation"; Even and Tohline 2009, equation 4), with
``μ_e`` nucleons for each electron: 2 for carbon and oxygen, 56/26 for iron. The
pressure grows as ``ρ^(5/3)`` while the electrons are slow and only as
``ρ^(4/3)`` once they come near the speed of light.

**The balance** (:func:`star`). At every depth the pressure carries what lies
above it: ``dP/dr = −G·m·ρ/r²``, ``dm/dr = 4π·r²·ρ``. With ``y = √(1 + x²)``, the
fastest electron's energy in units of its rest energy, ``dP/ρ`` is
``m_e·c²·dy/(μ_e·m_u)``, and in the lengths ``ℓ`` (:func:`length_m`) and masses
``4π·B·ℓ³`` (:func:`mass_kg`) both become ``dy/dζ = −m/ζ²``,
``dm/dζ = ζ²·(y² − 1)^(3/2)``: no constant of nature is left, so one family of
stars serves every material. It is Chandrasekhar's equation and the pair that the
University of Connecticut's project notes (PHYS 2200) integrate, in ``y`` instead
of ``ρ``. From the middle out in steps of Runge and Kutta to ``y = 1``, where the
density is naught. Outside, ``m`` stays and ``y`` runs on as ``m/ζ`` does, so the
surface follows exactly from the first step past it.

**The mass** (:func:`depth_for`). The star's mass grows with ``x`` in its middle,
always, and never past the limit; the middle that belongs to a mass is found by
halving.

**The limit** (:func:`limit_suns`). As ``x`` grows without end the star becomes
the Lane-Emden sphere of index 3, whose mass no longer depends on its size:
``4π·B·ℓ³·2.018236``, 1.456 suns for two nucleons an electron, falling as
``1/μ_e²``.

**Slow electrons** (:func:`slow_radius_km`). Were electrons never fast, the star
would be the sphere of index 3/2, and ``R ∝ M^(−1/3)`` for every mass: it would
shrink for ever and never fall in.

The mass of a nucleon is the atomic mass unit, a twelfth of a carbon atom with
its electrons. Even and Tohline take the proton's, 0.7 % more, and get a limit
of 1.435 suns; the test holds the engine to their table in their unit.

**The measured stars** (:data:`MEASURED`). Four white dwarfs whose masses come
from an orbit or from the light they bend, never from a model like this one, as
Bond, Bergeron and Bédard list them (2017, table 1).

**What it leaves out.** Warmth and the skin of hydrogen or helium, which swell a
real white dwarf, and the pull between nuclei and electrons, which draws it
together. Einstein's gravity, with which the greatest mass stands at a radius that
is not naught and is a little lower (Staicova 2026: 1.425 suns, against 1.432
without). Electrons swallowed by nuclei, and carbon that
catches fire, which end a real star before the limit (Caiazzo and others 2021:
1.354 suns for the ashes of burnt carbon). Turning, which lets a star be heavier.
What becomes of a star past the limit is not computed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: CODATA 2022, SI: the speed of light, Planck's constant, the gravitational constant,
#: the electron's mass and the atomic mass unit.
C = 299_792_458.0
PLANCK = 6.62607015e-34
G = 6.67430e-11
ELECTRON_KG = 9.1093837139e-31
UNIT_KG = 1.66053906892e-27

#: The IAU's nominal values (2015): the Sun's G·M in m³/s² and radius in km.
SUN_GM = 1.3271244e20
SUN_KM = 695_700.0
#: The Earth: its mean radius in km, standard gravity in m/s².
EARTH_KM = 6371.0
EARTH_G = 9.80665

#: Nucleons for each electron: carbon and oxygen have as many of both kinds, iron has 56 to 26.
NUCLEONS = {"carbon": 2.0, "iron": 56 / 26}

#: ``−ξ²·dθ/dξ`` at the surface of the Lane-Emden sphere of index 3 (Wikipedia, "Chandrasekhar limit").
FAST_MASS = 2.018236
#: The sphere of index 3/2: its surface ``ξ₁`` and its ``−ξ²·dθ/dξ`` there.
SLOW_EDGE = 3.653754
SLOW_MASS = 2.714055

#: Steps to the length over which the middle falls off, and the most a star takes.
FINENESS = 40
MOST_STEPS = 2000
#: The middles looked through for a mass, as ``x``, and how often the span is halved.
LEAST_X = 1e-3
MOST_X = 1e4
HALVINGS = 48

#: Measured white dwarfs: mass and its error in suns, radius and its error in the Sun's.
MEASURED = {
    "eridani": (0.573, 0.018, 0.01308, 0.00020),
    "procyon": (0.592, 0.006, 0.01232, 0.00032),
    "stein": (0.675, 0.051, 0.0114, 0.0004),
    "sirius": (1.018, 0.011, 0.008098, 0.000046),
}

#: The charts' stars: the steps between them, and the first and the last middle's ``x``.
FAMILY = 60
FAMILY_X = (0.2, 100.0)

#: The masses the page takes, in suns.
LEAST_SUNS = 0.2
MOST_SUNS = 1.6
#: The page's start: a common white dwarf, of carbon and oxygen.
START_SUNS = 0.6
START_MATTER = "carbon"


@dataclass(frozen=True)
class Dwarf:
    #: M: the star's mass, in suns.
    mass_suns: float = START_SUNS
    #: What it is made of: "carbon" (carbon and oxygen) or "iron".
    matter: str = START_MATTER

    def __post_init__(self) -> None:
        if not (math.isfinite(self.mass_suns) and LEAST_SUNS <= self.mass_suns <= MOST_SUNS):
            raise ValueError(f"the star has {LEAST_SUNS} to {MOST_SUNS} suns' mass")
        if self.matter not in NUCLEONS:
            raise ValueError("the star is of carbon or of iron")


def density_kg_m3(matter: str) -> float:
    """``B = (8π/3)·μ_e·m_u·(m_e·c/h)³``: the density at which ``x`` is one."""
    return 8 * math.pi / 3 * NUCLEONS[matter] * UNIT_KG * (ELECTRON_KG * C / PLANCK) ** 3


def length_m(matter: str) -> float:
    """``ℓ = √(m_e·c²/(4π·G·B·μ_e·m_u))``: the length the equations are written in."""
    return math.sqrt(ELECTRON_KG * C**2 / (4 * math.pi * G * density_kg_m3(matter) * NUCLEONS[matter] * UNIT_KG))


def mass_kg(matter: str) -> float:
    """``4π·B·ℓ³``: the mass the equations are written in."""
    return 4 * math.pi * density_kg_m3(matter) * length_m(matter) ** 3


def unit_suns(matter: str) -> float:
    """The same mass in suns."""
    return mass_kg(matter) * G / SUN_GM


def limit_suns(matter: str) -> float:
    """``4π·B·ℓ³·2.018236``: the mass no star of this matter reaches."""
    return unit_suns(matter) * FAST_MASS


def _filling(y: float) -> float:
    """``x³ = (y² − 1)^(3/2)``: the density, naught outside the star."""
    return (y * y - 1) ** 1.5 if y > 1 else 0.0


def star(x: float) -> tuple[float, float]:
    """The radius in ``ℓ`` and the mass in ``4π·B·ℓ³`` of the star whose middle has
    ``x``: ``dy/dζ = −m/ζ²``, ``dm/dζ = ζ²·(y² − 1)^(3/2)`` from the middle to ``y = 1``."""
    if not (math.isfinite(x) and LEAST_X <= x <= MOST_X):
        raise ValueError(f"the middle's x is {LEAST_X:g} to {MOST_X:g}")
    # y − 1 written so that a small x keeps its digits.
    middle = 1 + x * x / (1 + math.sqrt(1 + x * x))
    step = math.sqrt(6 * (middle - 1) / x**3) / FINENESS
    # The first step from the series, since m/ζ² is 0/0 in the middle.
    r = step
    m = x**3 * r**3 / 3
    y = middle - x**3 * r**2 / 6
    for _ in range(MOST_STEPS):
        if y <= 1:
            break
        a1, b1 = -m / r**2, r**2 * _filling(y)
        half = r + step / 2
        a2, b2 = -(m + step / 2 * b1) / half**2, half**2 * _filling(y + step / 2 * a1)
        a3, b3 = -(m + step / 2 * b2) / half**2, half**2 * _filling(y + step / 2 * a2)
        end = r + step
        a4, b4 = -(m + step * b3) / end**2, end**2 * _filling(y + step * a3)
        y += step / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        m += step / 6 * (b1 + 2 * b2 + 2 * b3 + b4)
        r = end
    # Past the surface m stays and y − 1 = m·(1/ζ − 1/R): solved for R.
    return 1 / (1 / r - (y - 1) / m), m


def depth_for(mass: float) -> float:
    """The ``x`` in the middle of the star of ``mass`` (in ``4π·B·ℓ³``), by halving in ``ln x``."""
    low, high = math.log(LEAST_X), math.log(MOST_X)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if star(math.exp(middle))[1] < mass:
            low = middle
        else:
            high = middle
    return math.exp((low + high) / 2)


def slow_radius_km(mass_suns: float, matter: str) -> float:
    """``R ∝ M^(−1/3)``: the star's radius if its electrons were never fast, the
    Lane-Emden sphere of index 3/2."""
    x = (mass_suns / unit_suns(matter) * 2 * math.sqrt(2) / SLOW_MASS) ** (2 / 3)
    return SLOW_EDGE / math.sqrt(2 * x) * length_m(matter) / 1000


def slow_mass_suns(x: float, matter: str) -> float:
    """``M ∝ √ρ``: the mass a middle with ``x`` would carry if electrons were never fast."""
    return unit_suns(matter) * SLOW_MASS * x**1.5 / (2 * math.sqrt(2))


@dataclass(frozen=True)
class Point:
    #: One star of the family: its mass, its radius, its middle's density in tonnes
    #: a cubic centimetre, and the mass slow electrons would carry at that density.
    mass_suns: float
    radius_km: float
    middle_t_cm3: float
    slow_suns: float


def family(matter: str) -> list[Point]:
    """The stars of ``matter`` from the thinnest middle to the densest, evenly in ``ln x``: the charts' curves."""
    first, last = FAMILY_X
    points = []
    for k in range(FAMILY + 1):
        x = first * (last / first) ** (k / FAMILY)
        radius, mass = star(x)
        points.append(
            Point(
                mass_suns=mass * unit_suns(matter),
                radius_km=radius * length_m(matter) / 1000,
                middle_t_cm3=density_kg_m3(matter) * x**3 / 1e9,
                slow_suns=slow_mass_suns(x, matter),
            )
        )
    return points


@dataclass(frozen=True)
class DwarfFigures:
    #: Whether a star of this mass can stand; past the limit the next five are None.
    stands: bool
    radius_km: float | None
    #: The same in the Earth's radii.
    earths: float | None
    #: The density in the middle, tonnes a cubic centimetre.
    middle_t_cm3: float | None
    #: The speed of the fastest electrons in the middle, over that of light.
    speed_share: float | None
    #: The weight at the surface, in the Earth's.
    gravity_earths: float | None
    #: The radius if electrons were never fast, and the mass no star of this matter reaches.
    slow_km: float
    limit_suns: float


def figures(dwarf: Dwarf) -> DwarfFigures:
    """The page's numbers for ``dwarf``."""
    limit = limit_suns(dwarf.matter)
    slow = slow_radius_km(dwarf.mass_suns, dwarf.matter)
    if dwarf.mass_suns >= limit:
        return DwarfFigures(False, None, None, None, None, None, slow, limit)
    x = depth_for(dwarf.mass_suns / unit_suns(dwarf.matter))
    radius_m = star(x)[0] * length_m(dwarf.matter)
    return DwarfFigures(
        stands=True,
        radius_km=radius_m / 1000,
        earths=radius_m / 1000 / EARTH_KM,
        middle_t_cm3=density_kg_m3(dwarf.matter) * x**3 / 1e9,
        speed_share=x / math.sqrt(1 + x * x),
        gravity_earths=SUN_GM * dwarf.mass_suns / radius_m**2 / EARTH_G,
        slow_km=slow,
        limit_suns=limit,
    )
