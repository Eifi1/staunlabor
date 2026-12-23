"""One electron after another: electrons sent singly at two slits, each making one
dot on a film, and the stripes the dots add up to.

Every electron arrives whole, at one place, and no one can say beforehand where.
After ten of them the dots look scattered by chance; after some thousands stripes
stand there, although the next electron had not started when the last one arrived.
Tonomura and others filmed it in 1989, with a charged wire in place of the slits,
in pictures of 10, 100, 3000, 20 000 and 70 000 electrons; Bach and others did it in
2013 with two real slits, 62 nm wide and 272 nm apart, and electrons of 600 eV: the
page's start. Neither had a "watcher" at the slits: that slider is theory.

**The wave** (:func:`wavelength_pm`). ``λ = h/p`` with the momentum an electron
has after a voltage ``U``, relativity included: ``p = √(2meU·(1 + eU/2mc²))``, as
Tonomura's equation 7 has it. 600 V give 50 pm, 50 kV give 5.4 pm.

**The chance** (:func:`density`). Far behind the slits (a film at one metre,
where a slit's own near field ends after 3 mm) the chance of a dot at ``x`` is
``sinc²(π·a·x/λL)·(1 + V·cos(2π·d·x/λL))``: a broad hill from each slit's
width ``a``, and stripes ``λL/d`` apart from their distance ``d``. One slit alone
leaves the hill, the same for either to a ten-thousandth of a millimetre.

**The watcher** (:func:`contrast`). ``D``, from 0 to 1, is how well the electron's
way can be known: whoever guesses it from the watcher's trace is right in
``(1 + D)/2`` of the cases. Then ``D² + V² ≤ 1`` holds for the stripes' contrast
``V`` (Englert 1996); the page takes the most the relation allows, ``V = √(1 − D²)``, a
watcher that disturbs no more than it must. With one slit shut the way is known.

**The dots** (:func:`land`). A place drawn from the chances, cell by cell, by a
chance number of Mulberry32 from a seed, and a second one for the height on the film.
Every electron is drawn on its own: nothing in the model passes from one to the next.
:func:`is_bright` splits the film into the halves nearer to a bright line than to a
dark one, as they would lie with both slits open and no watcher.

**What it leaves out.** The thickness of the plate the slits are cut in (100 nm at
Bach's) and what the slits' walls do to an electron; the spread of the
electrons' speeds and directions, which blurs real stripes; the lens that enlarges the
real pattern, in place of which the film stands a metre away and is drawn enlarged;
the detector's own errors; the electrons that land beside the 2 mm of film shown, which
are not counted. And what the wave *is*: the page says what is measured and what
the theory predicts, and names the readings of it that are argued over.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

__all__ = [
    "CELLS",
    "CHARGE_C",
    "ELECTRON_KG",
    "EXHIBIT_SEED",
    "EXPOSURES",
    "FILM_M",
    "HALF_MM",
    "H_J_S",
    "LEAST_NM",
    "LEAST_V",
    "LIGHT_M_S",
    "MOST_NM",
    "MOST_V",
    "SLIT_NM",
    "ElectronFigures",
    "Setup",
    "bright_share",
    "cell_mm",
    "chances",
    "contrast",
    "density",
    "figures",
    "hill",
    "is_bright",
    "land",
    "speed_km_s",
    "stripe_mm",
    "wavelength_pm",
]

#: CODATA 2022: Planck's constant, the elementary charge, the electron's mass, the speed of light.
H_J_S = 6.62607015e-34
CHARGE_C = 1.602176634e-19
ELECTRON_KG = 9.1093837139e-31
LIGHT_M_S = 299_792_458.0

#: Each slit's width (Bach and others 2013), and the film's distance.
SLIT_NM = 62.0
FILM_M = 1.0
#: The film shown: this far to each side of the middle, in so many cells.
HALF_MM = 1.0
CELLS = 2000
#: How many electrons Tonomura's five pictures hold.
EXPOSURES = (10, 100, 3000, 20_000, 70_000)
#: The bounds: the voltage, and the slits' distance from middle to middle in nm.
LEAST_V = 100.0
MOST_V = 50_000.0
LEAST_NM = 150.0
MOST_NM = 400.0
#: The seed of the page's chance: the year of Tonomura's pictures.
EXHIBIT_SEED = 1989

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """The voltage the electrons ran through, the slits' distance from middle to
    middle, how well the way can be known (``D``), and which slits are open."""

    volts: float = 600.0
    spacing_nm: float = 272.0
    known: float = 0.0
    slits: Literal["both", "one"] = "both"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.volts) and LEAST_V <= self.volts <= MOST_V):
            raise ValueError(f"the voltage is {LEAST_V:g} to {MOST_V:g} V")
        if not (math.isfinite(self.spacing_nm) and LEAST_NM <= self.spacing_nm <= MOST_NM):
            raise ValueError(f"the slits are {LEAST_NM:g} to {MOST_NM:g} nm apart")
        if not (math.isfinite(self.known) and 0 <= self.known <= 1):
            raise ValueError("the way is known from 0 to 1")
        if self.slits not in ("both", "one"):
            raise ValueError("both slits are open, or one")


@dataclass(frozen=True)
class ElectronFigures:
    #: The electron's wavelength in pm and its speed in km/s.
    wavelength_pm: float
    speed_km_s: float
    #: From one bright line to the next on the film, in mm.
    stripe_mm: float
    #: The stripes' contrast, from 0 to 1.
    contrast: float
    #: In which share of the cases a guess of the way is right.
    guess: float
    #: The share of the dots expected in the halves nearer to a bright line.
    bright: float


def wavelength_pm(volts: float) -> float:
    """``λ = h/√(2meU(1 + eU/2mc²))``, in pm."""
    if not (math.isfinite(volts) and volts > 0):
        raise ValueError("a voltage above naught")
    energy = CHARGE_C * volts
    rest = ELECTRON_KG * LIGHT_M_S * LIGHT_M_S
    return H_J_S / math.sqrt(2 * ELECTRON_KG * energy * (1 + energy / (2 * rest))) * 1e12


def speed_km_s(volts: float) -> float:
    """How fast an electron is after ``volts``: ``c·√(1 − 1/γ²)``, ``γ = 1 + eU/mc²``."""
    if not (math.isfinite(volts) and volts > 0):
        raise ValueError("a voltage above naught")
    gamma = 1 + CHARGE_C * volts / (ELECTRON_KG * LIGHT_M_S * LIGHT_M_S)
    return LIGHT_M_S / 1000 * math.sqrt(1 - 1 / (gamma * gamma))


def stripe_mm(setup: Setup) -> float:
    """``λL/d``: from one bright line to the next (pm a nm is a thousandth, m are 1000 mm)."""
    return wavelength_pm(setup.volts) * FILM_M / setup.spacing_nm


def contrast(setup: Setup) -> float:
    """``V = √(1 − D²)``, the most ``D² + V² ≤ 1`` allows; none with one slit shut."""
    return math.sqrt(1 - setup.known * setup.known) if setup.slits == "both" else 0.0


def hill(setup: Setup, x_mm: float) -> float:
    """What the slits' width makes of it: ``sinc²(π·a·x/λL)``, 1 in the middle."""
    turn = math.pi * SLIT_NM * x_mm / (wavelength_pm(setup.volts) * FILM_M)
    return 1.0 if turn == 0 else (math.sin(turn) / turn) ** 2


def density(setup: Setup, x_mm: float) -> float:
    """The chance of a dot at ``x``, per width: the hill with its stripes; 1 is the hill's middle."""
    return hill(setup, x_mm) * (1 + contrast(setup) * math.cos(2 * math.pi * x_mm / stripe_mm(setup)))


def cell_mm(j: int) -> float:
    """The middle of the film's cell ``j``."""
    return HALF_MM * ((2 * j + 1) / CELLS - 1)


def chances(setup: Setup) -> list[float]:
    """The chance of a dot in each cell, for an electron that lands on the film shown."""
    found = [density(setup, cell_mm(j)) for j in range(CELLS)]
    total = sum(found)
    return [p / total for p in found]


def is_bright(setup: Setup, x_mm: float) -> bool:
    """Whether a place is nearer to a bright line than to a dark one, as they lie with both slits open."""
    return math.cos(2 * math.pi * x_mm / stripe_mm(setup)) > 0


def bright_share(setup: Setup) -> float:
    """The share of the dots expected in the bright halves."""
    return sum(p for j, p in enumerate(chances(setup)) if is_bright(setup, cell_mm(j)))


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def land(found: list[float], seed: int, first: int, count: int) -> list[tuple[float, float]]:
    """Where ``count`` electrons land, from the ``first``-th on: across the film
    in mm from the middle, and up it from 0 to 1. Two chance numbers each."""
    if not (0 <= seed <= _MASK and first >= 0 and count >= 0):
        raise ValueError("a seed of 32 bits, and naught or more electrons")
    sums = list(itertools.accumulate(found))
    dots = []
    for i in range(first, first + count):
        aim = _draw(seed, 2 * i) * sums[-1]
        low, high = 0, CELLS - 1
        while low < high:
            middle = (low + high) // 2
            if sums[middle] > aim:
                high = middle
            else:
                low = middle + 1
        dots.append((cell_mm(low), _draw(seed, 2 * i + 1)))
    return dots


def figures(setup: Setup) -> ElectronFigures:
    """What the page shows for a setup."""
    return ElectronFigures(
        wavelength_pm=wavelength_pm(setup.volts),
        speed_km_s=speed_km_s(setup.volts),
        stripe_mm=stripe_mm(setup),
        contrast=contrast(setup),
        guess=(1 + setup.known) / 2 if setup.slits == "both" else 1.0,
        bright=bright_share(setup),
    )
