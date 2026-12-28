"""An atom as thick as a hair (the page ``giantatom``): how wide an atom gets when its outermost electron is lifted level by level, how
loosely that electron hangs there, the radio wave it sends on its way down, and the electric field that tears it away.

**The model** is Bohr's (Wikipedia, "Rydberg atom"): one electron round a compact core of one positive charge. On level ``n`` its orbit has
the radius ``a₀·n²``, the energy it takes to free it is ``Ry/n²``, and a fall from level ``n + j`` to ``n`` sends a wave of the frequency
``R_H·(1/n² − 1/(n + j)²)``. One turn takes ``n³/(2R)``. A steady electric field lowers the edge of the electron's well on one side. In
atomic units the lowered edge lies at ``−2√F`` and the electron at ``−1/(2n²)``; the edge has sunk to the electron at ``F = 1/(16n⁴)``. From
there on the atom counts as torn.

``MOST_LEVEL`` is no limit of this model, which has none: Stepkin and others (2007) estimate the highest bound level under the conditions
between the stars of our galaxy to be near 1700.

**Left out:** the electron's real shape, a cloud and no ring; that the field shifts and splits the levels, that an electron may tunnel, and
that it depends on the orbit how long it holds; the inner electrons of other atoms than hydrogen; collisions and warmth, which end most
such atoms; the nucleus' motion in the radius (0.05 %; the frequencies have it, for hydrogen). Carbon's waves lie 0.05 % higher.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: CODATA 2022 (NIST): Bohr's radius, the Rydberg energy and frequency, the electron's mass over the proton's, the atomic unit of the
#: electric field, the speed of light.
BOHR_M = 5.29177210544e-11
RYDBERG_EV = 13.605693122990
RYDBERG_HZ = 3.28984196025e15
ELECTRON_PROTON = 5.446170214889e-4
FIELD_UNIT_V_M = 5.14220675112e11
LIGHT_M_S = 299792458.0

MOST_LEVEL = 1700
MOST_JUMP = 4
STRONGEST_V_M = 1e6

#: What stands beside the atom, m across, smallest first (Wikipedia): a buckyball, the DNA helix, a poliovirus, a coronavirus, a coli
#: bacterium (its length), a red blood cell, a human hair (the usual nominal value; real ones 17 to 181 µm).
THINGS_M: dict[str, float] = {
    "buckyball": 1e-9,
    "dna": 2e-9,
    "polio": 30e-9,
    "corona": 100e-9,
    "coli": 2e-6,
    "blood": 7.5e-6,
    "hair": 75e-6,
}


@dataclass(frozen=True)
class Setup:
    """The electron's level, how many levels it falls to get there, and the electric field outside, V/m."""

    level: int = 90
    jump: int = 1
    field_v_m: float = 100.0

    def __post_init__(self) -> None:
        if not (1 <= self.level <= MOST_LEVEL and self.level == int(self.level)):
            raise ValueError(f"level must be a whole number, 1 to {MOST_LEVEL}")
        if not (1 <= self.jump <= MOST_JUMP and self.jump == int(self.jump)):
            raise ValueError(f"jump must be a whole number, 1 to {MOST_JUMP}")
        if not 0 <= self.field_v_m <= STRONGEST_V_M:
            raise ValueError(f"field_v_m must be 0 to {STRONGEST_V_M:.0f}")


@dataclass(frozen=True)
class Figures:
    diameter_m: float
    #: As wide as this many atoms on the lowest level.
    times: int
    binding_ev: float
    frequency_hz: float
    wavelength_m: float
    #: One turn of the electron.
    orbit_s: float
    #: The field that tears the atom on this level.
    tear_v_m: float
    #: The highest level that holds in the field outside, and the atom's width there.
    largest: int
    largest_m: float
    torn: bool
    #: Which of ``THINGS_M`` is nearest in size, and how many times as wide the atom is.
    thing: str
    times_thing: float


def diameter_m(level: float) -> float:
    """``2·a₀·n²``."""
    return 2 * BOHR_M * level * level


def reach(field_v_m: float) -> float:
    """Up to which level an atom holds in this field: ``(F₀/16F)^(1/4)``, not rounded."""
    if not field_v_m > 0:
        raise ValueError("a field must be more than naught")
    return math.sqrt(math.sqrt(FIELD_UNIT_V_M / (16 * field_v_m)))


def well(setup: Setup, radii: float) -> float:
    """The electron's potential energy ``radii`` orbit radii from the core, against the field if negative; in units of its binding
    energy, so that the electron itself lies at −1."""
    if radii == 0:
        raise ValueError("the core itself has no place in the well")
    tilt = setup.field_v_m * setup.level**4 / FIELD_UNIT_V_M
    return -2 / abs(radii) + 2 * tilt * radii


def figures(setup: Setup) -> Figures:
    """The page's numbers for ``setup``."""
    n = setup.level
    upper = n + setup.jump
    # Written as one fraction: far up, the difference of the two shares would lose digits.
    share = setup.jump * (n + upper) / (n * upper) ** 2
    frequency = RYDBERG_HZ / (1 + ELECTRON_PROTON) * share
    width = diameter_m(n)
    largest = MOST_LEVEL
    if setup.field_v_m > 0:
        largest = min(MOST_LEVEL, math.floor(reach(setup.field_v_m)))
    thing = min(THINGS_M, key=lambda name: abs(math.log(width / THINGS_M[name])))
    return Figures(
        diameter_m=width,
        times=n * n,
        binding_ev=RYDBERG_EV / n**2,
        frequency_hz=frequency,
        wavelength_m=LIGHT_M_S / frequency,
        orbit_s=n**3 / (2 * RYDBERG_HZ),
        tear_v_m=FIELD_UNIT_V_M / (16 * n**4),
        largest=largest,
        largest_m=diameter_m(largest),
        torn=n > largest,
        thing=thing,
        times_thing=width / THINGS_M[thing],
    )
