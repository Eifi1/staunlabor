"""The blue glow in the water (the page ``cherenkov``): an electron flies through
water faster than light does there, though slower than light in empty space, and
drags a cone of light behind it.

**The speeds** (:func:`figures`). Light covers ``c/n`` in a substance of refractive
index ``n``: in water (1.33) 75 % of ``c``. An electron of the kinetic energy ``E``
has the factor ``γ = 1 + E/(m·c²)`` and the speed ``β = √(1 − 1/γ²)`` of ``c``,
always below 1. It is faster than the light around it once ``n·β > 1``, that is
above the energy ``m·c²·(1/√(1 − 1/n²) − 1)`` (Rädel and Wiebusch 2013, eq. 1).

**The cone.** From every point of its way a wave runs out at ``c/n``
(:func:`fronts`). In every direction but one the waves cancel; they agree where
``cos θ = 1/(n·β)`` (Cherenkov's Nobel lecture 1958, eq. 1), so the light leaves
at ``θ`` to the way and the fronts pile up in a cone.

**How much, and why blue.** Frank and Tamm's formula gives the photons on each
centimetre, ``2π·α·sin²θ·(1/λ₁ − 1/λ₂)`` between two wavelengths (Particle Data
Group, eq. 34.44). A photon carries ``h·c/λ``, so the power in each stretch of
wavelength goes with ``1/λ³`` (:func:`power`); :func:`glow_rgb` is the colour of
that light by :mod:`colour`.

**What it leaves out.** The electron keeps its speed; a real one is braked and
deflected by the water and goes dark below the threshold. ``n`` is one number for
all colours; really it is a little larger for violet, whose angle is a little
wider. What the water swallows on the light's way to the eye is not in the colour.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

#: The electron's rest energy (Particle Data Group, 2024), and the fine-structure constant.
ELECTRON_MEV = 0.51099895
ALPHA = 1 / 137.035999
#: Water's refractive index as the sources round it.
WATER = 1.33
#: What the page offers: the electron's kinetic energy, the refractive index.
ENERGIES_MEV = (0.05, 5.0)
INDICES = (1.3, 2.0)
#: The stretch of wavelengths counted as visible (nm).
VISIBLE_NM = (400.0, 700.0)
#: The waves drawn, set off at equal times.
FRONTS = 10
#: The wavelength the power is given relative to (nm).
REFERENCE_NM = 550.0


@dataclass(frozen=True)
class Setup:
    #: The electron's kinetic energy (MeV).
    energy_mev: float = 1.0
    #: The refractive index of what it flies through.
    index: float = WATER
    #: How much of the drawn time has passed, 0 to 1.
    passed: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.energy_mev) and ENERGIES_MEV[0] <= self.energy_mev <= ENERGIES_MEV[1]):
            raise ValueError("the electron has 0.05 to 5 MeV")
        if not (math.isfinite(self.index) and INDICES[0] <= self.index <= INDICES[1]):
            raise ValueError("the refractive index is 1.3 to 2")
        if not (math.isfinite(self.passed) and 0 <= self.passed <= 1):
            raise ValueError("the time passed is a share from 0 to 1")


@dataclass(frozen=True)
class CherenkovFigures:
    #: The electron's speed, and light's in the substance, as shares of light's in empty space.
    beta: float
    light: float
    #: How many times as fast as the light around it the electron is.
    lead: float
    #: The energy from which it is faster (MeV).
    threshold_mev: float
    #: The light's angle to the way; None for an electron slower than the light around it.
    angle_deg: float | None
    #: The visible photons on each centimetre.
    photons_cm: float


def figures(setup: Setup) -> CherenkovFigures:
    """Everything the page shows for one electron."""
    factor = 1 + setup.energy_mev / ELECTRON_MEV
    beta = math.sqrt(1 - 1 / factor**2)
    light = 1 / setup.index
    lead = beta * setup.index
    fast = lead > 1
    sin2 = 1 - 1 / lead**2 if fast else 0.0
    per_nm = 1 / VISIBLE_NM[0] - 1 / VISIBLE_NM[1]
    return CherenkovFigures(
        beta=beta,
        light=light,
        lead=lead,
        threshold_mev=ELECTRON_MEV * (1 / math.sqrt(1 - light**2) - 1),
        angle_deg=math.degrees(math.acos(1 / lead)) if fast else None,
        photons_cm=2 * math.pi * ALPHA * sin2 * per_nm * 1e7,
    )


def fronts(setup: Setup) -> list[tuple[float, float]]:
    """The waves on their way now: where on the electron's way each set off, and
    how far it has run, both in the way light in empty space makes in the whole time."""
    shown = figures(setup)
    starts = [k / FRONTS for k in range(FRONTS)]
    return [(shown.beta * s, shown.light * (setup.passed - s)) for s in starts if s < setup.passed]


def power(nm: float) -> float:
    """The glow's power in each stretch of wavelength, relative to 550 nm: ``1/λ³``."""
    if not (math.isfinite(nm) and nm > 0):
        raise ValueError("a wavelength is above zero")
    return (REFERENCE_NM / nm) ** 3


def glow_rgb() -> tuple[float, float, float]:
    """The colour of the whole visible glow, as a screen shows it."""
    return colour.on_screen(colour.linear_rgb(colour.tristimulus([power(nm) for nm in colour.WAVELENGTHS_NM])))
