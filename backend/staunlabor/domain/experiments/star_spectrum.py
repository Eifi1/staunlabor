"""A star writes what it is made of: the dark lines in its rainbow name the gases, and how dark they are tells the temperature first
and the amount only after that.

The exhibit is a star's light spread out by a spectroscope, violet to red, with dark lines in it. The visitor sets the star's
temperature, while the mixture of gases stays the same, and sees some elements' lines come and others go.

**Where a line stands** (:data:`LINES`). The stronger lines of six elements between 390 and 700 nm: the wavelength in air, the energy
and the weight of the level that swallows the light, and the oscillator strength (how readily it does), all from the NIST Atomic
Spectra Database, read on 2026-12-26. Lines closer than a spectroscope of this page's sharpness parts are one entry here: ionized
helium's 468.6 nm is thirteen in the database, their strengths added up over the 18 states of its third step.

**How many atoms are ready** (:func:`ready`). Only an atom that has lost the right number of electrons and stands on the right step
can swallow a line's light. **Boltzmann** shares the atoms over the steps, ``g·e^(−E/kT)/Z``, and **Saha** over the stages of
losing electrons, ``N₊/N = (2kT/P_e)(Z₊/Z)(2πm_e kT/h²)^(3/2)·e^(−χ/kT)`` with the pressure ``P_e`` of the loose electrons
(:func:`stages`). Both as the ASTR4410 lecture notes (saturnaxis.github.io, after Carroll and Ostlie) and Wikipedia's "Saha
ionization equation" have them. The energies ``χ`` are NIST's; the sums over the steps, ``Z``, are the database's at 0.5 eV (5802 K)
and are **kept constant**: the true ones grow with the temperature, neutral iron's to twice as
much at 0.9 eV.

**The mixture** (:data:`ELEMENTS`): atoms for each atom of hydrogen, table 3 of R. J. Rutten's *Stellar Spectra A*, mostly after Allen
(1976). It is the Sun's; that every star has it is the exhibit's assumption, near the truth for most stars one sees.

**How dark a line is drawn** (:func:`depth`). ``τ = K·A·f·n``: the amount, the oscillator strength and the ready share, times one
number ``K = 10⁸`` for all lines, **chosen by eye** so that the Sun shows what it does show. The light left in the line's middle is
``e^(−τ)``, and the line is drawn wider with ``ln(1 + τ)``. No sentence of the page rests on ``K`` but those that say "in this
drawing"; the order in which the stars show hydrogen's lines does not depend on it.

**Where hydrogen's lines are strongest** (:func:`hydrogen_best_k`). Hotter puts more atoms on the second step, and takes the electron
off more of them. The ready share is largest where the shares gained and lost are equal, ``E₂ = y·(χ + 5kT/2)`` with ``y`` the share
without an electron; found by halving. At 20 Pa it is 9870 K; the notes' curve has its peak at 9900 K.

**What it leaves out.** Molecules, whose bands rule the spectra of stars cooler than some 4000 K; the thousands of weaker lines; that the
light comes from layers of different temperature and that their gas dims the rainbow itself, differently in hot and cool stars; what
makes lines wide (pressure, rotation, for hydrogen the electric fields of neighbours); lines in emission; and that the electrons'
pressure is not one's to choose, it follows from temperature, weight and mixture.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.thermal_image import BOLTZMANN_K, PLANCK_H, peak_m

#: The electron's mass, kg (CODATA 2022), the electronvolt, J, and Boltzmann's constant in eV/K.
ELECTRON_KG = 9.1093837139e-31
EV_J = 1.602176634e-19
K_EV = BOLTZMANN_K / EV_J

#: The sliders' ends: the star's surface, K, and the pressure of the loose electrons in its outer layer, Pa.
TEMPERATURE_K = (3000.0, 40000.0)
ELECTRON_PA = (0.1, 100.0)


@dataclass(frozen=True)
class Element:
    """An element of the mixture: its atoms for each atom of hydrogen, the energies it takes to pull off the first and the second
    electron, eV, and for each stage the sum over its steps."""

    amount: float
    lose_ev: tuple[float, ...]
    steps: tuple[float, ...]


ELEMENTS: dict[str, Element] = {
    "hydrogen": Element(1.0, (13.598435,), (2.0, 1.0)),
    "helium": Element(7.9e-2, (24.587389, 54.417766), (1.0, 2.0, 1.0)),
    "sodium": Element(2.0e-6, (5.139077,), (2.15, 1.0)),
    "magnesium": Element(2.5e-5, (7.646236, 15.035271), (1.04, 2.0, 1.0)),
    "calcium": Element(2.0e-6, (6.113155, 11.871719), (1.36, 2.35, 1.0)),
    "iron": Element(3.2e-5, (7.902468, 16.19921), (30.89, 46.73, 23.06)),
}


@dataclass(frozen=True)
class Line:
    """A dark line: whose it is, how many electrons that atom has lost, the wavelength in air, nm, the energy, eV, and the weight of
    the step that swallows the light, and the oscillator strength."""

    element: str
    lost: int
    nm: float
    step_ev: float
    weight: float
    strength: float


LINES: tuple[Line, ...] = (
    Line("calcium", 1, 393.366, 0.0, 2.0, 0.682),
    Line("calcium", 1, 396.847, 0.0, 2.0, 0.33),
    Line("hydrogen", 0, 397.0075, 10.1988358, 8.0, 0.012711),
    Line("iron", 0, 404.58122, 1.48486439, 9.0, 0.212),
    Line("hydrogen", 0, 410.1734, 10.1988358, 8.0, 0.022105),
    Line("calcium", 0, 422.673, 0.0, 1.0, 1.75),
    Line("hydrogen", 0, 434.0472, 10.1988358, 8.0, 0.044694),
    Line("iron", 0, 438.35447, 1.48486439, 9.0, 0.176),
    Line("helium", 0, 447.14802, 20.964087, 9.0, 0.12285),
    Line("helium", 1, 468.57, 48.3713, 18.0, 0.8421),
    Line("hydrogen", 0, 486.135, 10.1988358, 8.0, 0.11938),
    Line("helium", 0, 501.56783, 20.615775, 1.0, 0.15138),
    Line("magnesium", 0, 516.73216, 2.7091049, 1.0, 0.135),
    Line("magnesium", 0, 517.26843, 2.7115919, 3.0, 0.135),
    Line("magnesium", 0, 518.36042, 2.7166398, 5.0, 0.136),
    Line("iron", 0, 526.9537, 0.85899575, 11.0, 0.00434),
    Line("helium", 0, 587.5621, 20.964087, 9.0, 0.61017),
    Line("sodium", 0, 588.995095, 0.0, 2.0, 0.641),
    Line("sodium", 0, 589.592424, 0.0, 2.0, 0.32),
    Line("hydrogen", 0, 656.279, 10.1988358, 8.0, 0.64108),
    Line("helium", 0, 667.8151, 21.218023, 3.0, 0.71028),
)
#: The lines the figures speak of: calcium's K line, hydrogen's red one and helium's yellow one.
CALCIUM_K = 0
HYDROGEN_RED = 19
HELIUM_YELLOW = 16

#: ``K``: the one number that makes the ready atoms a darkness, chosen by eye.
DARKENING = 1e8
#: An element shows itself where one of its lines takes at least this share of the light.
VISIBLE = 0.05

#: The Harvard classes from hot to cool, and the temperature each begins at, K (Wikipedia, "Stellar classification").
CLASS_FROM_K: tuple[tuple[str, float], ...] = (
    ("O", 33000.0),
    ("B", 10000.0),
    ("A", 7300.0),
    ("F", 6000.0),
    ("G", 5300.0),
    ("K", 3900.0),
    ("M", 2300.0),
)

HALVINGS = 60


@dataclass(frozen=True)
class Star:
    """What is looked at: the star's surface temperature, K, and the pressure of the loose electrons in its outer layer, Pa."""

    temperature_k: float = 5772.0
    electron_pa: float = 20.0

    def __post_init__(self) -> None:
        for value, (lowest, highest), what in (
            (self.temperature_k, TEMPERATURE_K, "temperature is from 3000 to 40000 K"),
            (self.electron_pa, ELECTRON_PA, "electrons' pressure is from 0.1 to 100 Pa"),
        ):
            if not (math.isfinite(value) and lowest <= value <= highest):
                raise ValueError(f"the {what}")


@dataclass(frozen=True)
class StarFigures:
    """The page's numbers for a star."""

    #: The Harvard class, and where the glow without lines is strongest, nm.
    letter: str
    peak_nm: float
    #: τ of every line, as :data:`LINES` orders them.
    depths: tuple[float, ...]
    #: The darkest line, and the elements that show themselves, the darkest first.
    darkest: int
    shown: tuple[str, ...]
    #: Of all atoms of an element, the share ready for hydrogen's red, calcium's K and helium's yellow line.
    hydrogen_ready: float
    calcium_ready: float
    helium_ready: float
    #: The share of hydrogen that has lost its electron.
    hydrogen_bare: float
    #: Atoms ready for calcium's K line for each ready for hydrogen's red one.
    calcium_per_hydrogen: float
    #: At this pressure hydrogen's lines are strongest at, K.
    hydrogen_best_k: float


def stages(element: str, star: Star) -> tuple[float, ...]:
    """Saha: the shares of an element's atoms that have lost no electron, one, two."""
    e, t = ELEMENTS[element], star.temperature_k
    free = 2 * BOLTZMANN_K * t / star.electron_pa * (2 * math.pi * ELECTRON_KG * BOLTZMANN_K * t / PLANCK_H**2) ** 1.5
    parts = [1.0]
    for k, lose in enumerate(e.lose_ev):
        parts.append(parts[-1] * free * e.steps[k + 1] / e.steps[k] * math.exp(-lose / (K_EV * t)))
    whole = sum(parts)
    return tuple(part / whole for part in parts)


def ready(line: Line, star: Star) -> float:
    """Boltzmann times Saha: the share of an element's atoms that can swallow the line's light."""
    on_step = (
        line.weight * math.exp(-line.step_ev / (K_EV * star.temperature_k)) / ELEMENTS[line.element].steps[line.lost]
    )
    return stages(line.element, star)[line.lost] * on_step


def depth(line: Line, star: Star) -> float:
    """``τ = K·A·f·n``: the light left in the line's middle is ``e^(−τ)``."""
    return DARKENING * ELEMENTS[line.element].amount * line.strength * ready(line, star)


def hydrogen_best_k(electron_pa: float) -> float:
    """Where the share ready for hydrogen's visible lines is largest, K: ``E₂ = y·(χ + 5kT/2)``, by halving."""
    step_ev, lose_ev = LINES[HYDROGEN_RED].step_ev, ELEMENTS["hydrogen"].lose_ev[0]
    low, high = TEMPERATURE_K
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        bare = stages("hydrogen", Star(middle, electron_pa))[1]
        if bare * (lose_ev + 2.5 * K_EV * middle) < step_ev:
            low = middle
        else:
            high = middle
    return low


def figures(star: Star) -> StarFigures:
    """The page's figures for a star."""
    depths = tuple(depth(line, star) for line in LINES)
    most = {name: max(d for line, d in zip(LINES, depths, strict=True) if line.element == name) for name in ELEMENTS}
    shown = [name for name in ELEMENTS if 1 - math.exp(-most[name]) >= VISIBLE]
    hydrogen, calcium = ready(LINES[HYDROGEN_RED], star), ready(LINES[CALCIUM_K], star)
    return StarFigures(
        letter=next(letter for letter, from_k in CLASS_FROM_K if star.temperature_k >= from_k),
        peak_nm=peak_m(star.temperature_k) * 1e9,
        depths=depths,
        darkest=depths.index(max(depths)),
        shown=tuple(sorted(shown, key=lambda name: -most[name])),
        hydrogen_ready=hydrogen,
        calcium_ready=calcium,
        helium_ready=ready(LINES[HELIUM_YELLOW], star),
        hydrogen_bare=stages("hydrogen", star)[1],
        calcium_per_hydrogen=ELEMENTS["calcium"].amount * calcium / hydrogen,
        hydrogen_best_k=hydrogen_best_k(star.electron_pa),
    )
