"""A teaspoon like a mountain (the page ``neutronstar``): a star squeezed ever smaller, and what a teaspoon of it weighs.

The model is the plainest there is: a ball at rest, equally dense throughout, whose mass stays while its radius shrinks.

**The spoonful** (:func:`figures`). ``ρ = 3M/(4πR³)``, and a metric teaspoon, 5 ml, holds ``ρ·V``. For comparison the same mass
as a cube of granite. In general relativity the density of an equally dense ball is still its mass over ``4πR³/3``, ``R`` being
its circumference over 2π (English Wikipedia, "Interior Schwarzschild metric").

**Against a nucleus** (:data:`NUCLEAR_KG_M3`, :func:`nucleus_km`). Heavy atomic nuclei are all about equally dense, 0.15 nucleons in
a cubic femtometre (Wikipedia, "Nuclear density"). A nucleus as heavy as the star would have the radius ``(3M/(4πρ₀))^(1/3)``.
It is an image only: a nucleus is held together by the strong force, a neutron star by gravity ("Neutron star").

**At the surface**. The pull that something held still there feels is ``GM/(R²·√(1 − r_s/R))``, ``r_s = 2GM/c²``: Newton's, and
Einstein's factor, which follows from Schwarzschild's metric (derived). A drop of a metre with that pull ends at ``√(2gh)``.

**What holds it** (the pressure in the middle, Schwarzschild 1916, by way of "Interior Schwarzschild metric"):
``p = ρc²·(1 − w)/(3w − 1)`` with ``w = √(1 − r_s/R)``. It grows without end as ``R`` falls to ``9/8·r_s``; below that no pressure holds
an equally dense ball, nor any other whose density does not grow outwards ("Buchdahl's theorem").

**Measured** (:data:`STARS`): the sun; Sirius B (Bond and others 2017); and the radii that Miller and others (2021) find for neutron stars of
1.4 and 2.08 suns from the pulsar's X-rays and other measurements, 12.45 ± 0.65 and 12.35 ± 0.75 km.

**Left out**: that real stars are denser inside than outside, a neutron star's crust far below the mean and its middle above it;
how matter pushes back when squeezed, so the radius is the reader's and not worked out; spin, heat and magnetic field; and what a
spoonful would do once taken out: with nothing to press on it, it would fly apart.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: CODATA 2022, SI: the speed of light, the gravitational constant, the atomic mass unit.
LIGHT_M_S = 299_792_458.0
G = 6.67430e-11
UNIT_KG = 1.66053906892e-27
#: The IAU's nominal values (2015): the sun's G·M, m³/s², and radius, km. Standard gravity, m/s².
SUN_GM = 1.3271244e20
SUN_KM = 695_700.0
EARTH_G = 9.80665

#: The density inside heavy atomic nuclei: 0.15 nucleons in a cubic femtometre.
NUCLEAR_KG_M3 = 0.15e45 * UNIT_KG
#: From this share of it on the page calls the star as dense as a nucleus.
DENSE_SHARE = 0.5

#: A metric teaspoon, m³; granite, kg/m³, the middle of 2650 to 2750; the drop, m.
SPOON_M3 = 5e-6
GRANITE_KG_M3 = 2700.0
DROP_M = 1.0

#: What the page takes: the mass in suns, the radius in km.
MASS_SUNS = (1.0, 2.2)
RADIUS_KM = (3.0, 700_000.0)

#: The stars to choose from: mass in suns, radius in km.
STARS = {
    "sun": (1.0, SUN_KM),
    "sirius": (1.018, 5634.0),
    "typical": (1.4, 12.45),
    "heavy": (2.08, 12.35),
}


@dataclass(frozen=True)
class Star:
    """The page's start is the sun."""

    mass_suns: float = 1.0
    radius_km: float = SUN_KM

    def __post_init__(self) -> None:
        if not MASS_SUNS[0] <= self.mass_suns <= MASS_SUNS[1]:
            raise ValueError("the star has 1 to 2.2 suns' mass")
        if not RADIUS_KM[0] <= self.radius_km <= RADIUS_KM[1]:
            raise ValueError("the star's radius is 3 to 700 000 km")


@dataclass(frozen=True)
class StarFigures:
    """``outcome`` is "thin", "dense" (about a nucleus's density or more) or "falls": then nothing holds the ball, and all that
    needs a standing one is None."""

    outcome: str
    #: The mean density, kg/m³, and the same in that of a nucleus.
    density_kg_m3: float | None
    nuclei: float | None
    #: A teaspoon of it, kg, and the edge of a granite cube as heavy, m.
    spoon_kg: float | None
    cube_m: float | None
    #: The pull at the surface, in the earth's; the speed after a drop of a metre, m/s.
    gravity_earths: float | None
    drop_m_s: float | None
    #: The pressure in the middle, were the star equally dense throughout, Pa.
    pressure_pa: float | None
    #: The radius of a nucleus as heavy as the star, and the one below which nothing holds, km.
    nucleus_km: float
    limit_km: float


def nucleus_km(mass_suns: float) -> float:
    """``(3M/(4πρ₀))^(1/3)``: the radius if the star were one atomic nucleus."""
    return (3 * mass_suns * SUN_GM / G / (4 * math.pi * NUCLEAR_KG_M3)) ** (1 / 3) / 1000


def figures(star: Star) -> StarFigures:
    """The page's numbers for ``star``."""
    gm = star.mass_suns * SUN_GM
    radius = star.radius_km * 1000
    horizon = 2 * gm / LIGHT_M_S**2
    limit = 9 / 8 * horizon
    nucleus = nucleus_km(star.mass_suns)
    if radius <= limit:
        return StarFigures("falls", None, None, None, None, None, None, None, nucleus, limit / 1000)
    density = 3 * gm / G / (4 * math.pi * radius**3)
    spoon = density * SPOON_M3
    # 1 − w written so that the sun, whose w is nearly one, keeps its digits.
    w = math.sqrt(1 - horizon / radius)
    short = horizon / radius / (1 + w)
    gravity = gm / (radius**2 * w)
    return StarFigures(
        outcome="dense" if density >= DENSE_SHARE * NUCLEAR_KG_M3 else "thin",
        density_kg_m3=density,
        nuclei=density / NUCLEAR_KG_M3,
        spoon_kg=spoon,
        cube_m=(spoon / GRANITE_KG_M3) ** (1 / 3),
        gravity_earths=gravity / EARTH_G,
        drop_m_s=math.sqrt(2 * gravity * DROP_M),
        pressure_pa=density * LIGHT_M_S**2 * short / (2 - 3 * short),
        nucleus_km=nucleus,
        limit_km=limit / 1000,
    )
