"""The colour comes from the size (the page ``quantumdot``): grains of cadmium
selenide, CdSe, two to seven and a half millionths of a millimetre across.

**What is measured** (:func:`measured_size_nm`, :func:`measured_nm`). The smaller the
grain, the bluer the light it just still swallows, and the bluer the light it sends out.
W. W. Yu, L. Qu, W. Guo and X. Peng (*Chemistry of Materials* 15, 2854, 2003) fitted
grains whose size was seen in an electron microscope: the diameter as a fourth-degree
polynomial of the wavelength of the first absorption peak. The paper itself was not
read; its formula stands in full in two university laboratories' instructions
(University of Wisconsin–Madison, University of Connecticut). It is turned round here by
halving, between 400 and 680 nm, where it rises all the way.

**What theory says** (:func:`box_ev`). An electron shut into a grain is a wave that has
to end at the walls. In a straight box of length ``L`` that leaves the energies
``n²h²/(8mL²)``; the lowest wave in a ball of radius ``R`` has the energy of a box as
long as ``R``. Light lifts an electron and leaves a hole, which moves like a particle of
its own, so both terms are added to the crystal's gap, and the pull between the two is
taken off: ``E = E_gap + h²/(8R²)·(1/m_e + 1/m_h) − 1.8·e²/(4πε₀εR)``, the formula called
Brus's. Inside the crystal electron and hole answer a push as if they had 0.13 and 0.45 of
a free electron's mass.

**The two do not agree for small grains**, and the page says so: at 7 nm the box is
0.04 eV too high, at 3 nm by 0.97 eV, at 2 nm by 2.5. Its walls are infinitely high, the
real ones are not (D. L. Ferreira and others, arXiv 1710.01376, who name this as the main
cause). The colours on the page are the measured curve's, never the box's.

**How many atoms** (:func:`atoms`): the ball's volume at the density of the bulk crystal.

**What it leaves out.** The light sent out is a little redder than the light swallowed:
in three samples of A. S. Masadeh and others (2007) by 10, 16 and 35 nm, read off their
figure (:data:`SAMPLES`); the page draws the curve's colour for both. Grains of one vial
differ a little in size, which widens the colour. The layer of other molecules on the
surface, the grain's shape, warmth, and the fine structure of the levels.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The SI's exact values: Planck's constant, the speed of light, the elementary charge,
#: Avogadro's number; and the electron's mass and the electric constant (CODATA 2022).
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
CHARGE_C = 1.602176634e-19
AVOGADRO = 6.02214076e23
ELECTRON_KG = 9.1093837139e-31
ELECTRIC_F_M = 8.8541878188e-12

#: Cadmium selenide: the gap of the large crystal, eV; what electron and hole weigh in
#: it, in electron masses; how many times weaker charges pull each other in it.
GAP_EV = 1.74
ELECTRON_SHARE = 0.13
HOLE_SHARE = 0.45
SCREENING = 10.6
#: Its density, g/cm³, and what a mole of cadmium and of selenium weighs, g.
DENSITY_G_CM3 = 5.81
CADMIUM_G, SELENIUM_G = 112.414, 78.971

#: Yu and others' fit: the diameter, nm, as a polynomial of the wavelength, nm, the
#: highest power first; and the wavelengths between which it is turned round here.
SIZING = (1.6122e-9, -2.6575e-6, 1.6242e-3, -0.4277, 41.57)
FROM_NM, TO_NM = 400.0, 680.0

#: The smallest and the largest grain the engine takes, nm across.
LEAST_SIZE, MOST_SIZE = 1.6, 10.0

#: Six vials of a maker's catalogue: the wavelength of the light they send out, nm, and
#: the grains' diameter from and to, nm (US patent 10,831,066, table 1).
CATALOGUE: tuple[tuple[float, float, float], ...] = (
    (480.0, 2.1, 2.3),
    (520.0, 2.4, 2.6),
    (560.0, 3.0, 3.5),
    (590.0, 4.0, 4.3),
    (610.0, 4.7, 5.2),
    (640.0, 6.2, 7.7),
)
#: Three samples measured in 2007 (Masadeh and others): the diameter under the electron
#: microscope, nm, each ± 0.2, and, read off their fig. 2 to about 5 nm, the wavelengths of
#: the first absorption peak and of the light sent out, nm.
SAMPLES: tuple[tuple[float, float, float], ...] = (
    (2.0, 468.0, 478.0),
    (2.7, 533.0, 549.0),
    (3.5, 563.0, 598.0),
)
SAMPLE_SPREAD = 0.2

#: What a colour is called, up to which wavelength, nm: between the table's names of the
#: CRC handbook, every 10 nm, as Wikipedia's "Spectral color" has them.
COLOURS: tuple[tuple[str, float], ...] = (
    ("violet", 445.0),
    ("blue", 495.0),
    ("green", 565.0),
    ("yellow", 585.0),
    ("orange", 615.0),
    ("red", 750.0),
)


@dataclass(frozen=True)
class Grain:
    #: The grain's diameter, nm.
    size_nm: float = 2.2

    def __post_init__(self) -> None:
        if not LEAST_SIZE <= self.size_nm <= MOST_SIZE:
            raise ValueError(f"a grain is {LEAST_SIZE:g} to {MOST_SIZE:g} nm across")


def quantum_ev(wavelength_nm: float) -> float:
    """``E = h·c/λ``: the energy of one quantum of light, eV; the same rule turns an
    energy into its wavelength."""
    return PLANCK_J_S * LIGHT_M_S / (wavelength_nm * 1e-9) / CHARGE_C


def measured_size_nm(wavelength_nm: float) -> float:
    """The diameter of the grains whose first absorption peak lies at ``wavelength_nm``:
    Yu and others' fit."""
    if not FROM_NM <= wavelength_nm <= TO_NM:
        raise ValueError(f"the fit is taken from {FROM_NM:g} to {TO_NM:g} nm")
    size = 0.0
    for factor in SIZING:
        size = size * wavelength_nm + factor
    return size


def measured_nm(size_nm: float) -> float:
    """The wavelength that belongs to a diameter: the fit turned round by halving."""
    low, high = FROM_NM, TO_NM
    for _ in range(60):
        middle = (low + high) / 2
        if measured_size_nm(middle) < size_nm:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def level_ev(mass_share: float, length_nm: float, n: int = 1) -> float:
    """``E_n = n²h²/(8mL²)``: the n-th energy in a box of the length ``length_nm``, eV, for
    a particle of ``mass_share`` electron masses."""
    if n < 1:
        raise ValueError("the levels are counted from one")
    return n**2 * PLANCK_J_S**2 / (8 * mass_share * ELECTRON_KG * (length_nm * 1e-9) ** 2) / CHARGE_C


def pull_ev(size_nm: float) -> float:
    """``1.8·e²/(4πε₀εR)``: what electron and hole save by pulling each other, eV."""
    return 1.8 * CHARGE_C / (4 * math.pi * ELECTRIC_F_M * SCREENING * size_nm / 2 * 1e-9)


def box_ev(size_nm: float) -> float:
    """What the box says one quantum of the grain's light has, eV."""
    radius = size_nm / 2
    return GAP_EV + level_ev(ELECTRON_SHARE, radius) + level_ev(HOLE_SHARE, radius) - pull_ev(size_nm)


def wave(part: float, n: int = 1) -> float:
    """``sin(nπs)/(nπs)``: the n-th round wave in a ball at the share ``part`` of the way
    from the middle (1 there) to the wall (0 there)."""
    turn = n * math.pi * abs(part)
    return 1.0 if turn == 0 else math.sin(turn) / turn


def atoms(size_nm: float) -> float:
    """How many atoms the grain has, cadmium and selenium together."""
    volume_cm3 = math.pi / 6 * (size_nm * 1e-7) ** 3
    return 2 * volume_cm3 * DENSITY_G_CM3 / (CADMIUM_G + SELENIUM_G) * AVOGADRO


def colour_of(wavelength_nm: float) -> str:
    """The name of a colour, one of :data:`COLOURS`."""
    return next((name for name, end in COLOURS if wavelength_nm < end), COLOURS[-1][0])


@dataclass(frozen=True)
class QuantumdotFigures:
    #: The measured curve: the wavelength, its colour's name, one quantum's energy.
    wavelength_nm: float
    colour: str
    quantum_ev: float
    #: The box: the electron's and the hole's lowest level, their pull, the sum, its light.
    electron_ev: float
    hole_ev: float
    pull_ev: float
    box_ev: float
    box_nm: float
    #: How much too high the box is.
    over_ev: float
    #: How many atoms the grain has.
    atoms: float


def figures(grain: Grain) -> QuantumdotFigures:
    """The page's numbers for ``grain``."""
    size = grain.size_nm
    wavelength = measured_nm(size)
    quantum = quantum_ev(wavelength)
    box = box_ev(size)
    return QuantumdotFigures(
        wavelength_nm=wavelength,
        colour=colour_of(wavelength),
        quantum_ev=quantum,
        electron_ev=level_ev(ELECTRON_SHARE, size / 2),
        hole_ev=level_ev(HOLE_SHARE, size / 2),
        pull_ev=pull_ev(size),
        box_ev=box,
        box_nm=quantum_ev(box),
        over_ev=box - quantum,
        atoms=atoms(size),
    )
