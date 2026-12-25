"""Black-and-white film: a few atoms of silver in a grain, and the developer turns the whole grain to silver.

The page ``darkroom``: a tiny piece of film with a picture on it, first unseen, then as a negative, then as a print, and
a magnifier that counts the silver atoms grain by grain.

**The hits** (:func:`developable`). Light comes in photons, and they fall on the grains at random. Silberstein took a
grain's chance to be hit as proportional to the area it shows ("this makes … the 'sensitivity', directly proportional to
S, the projective area"; Wightman, Trivelli and Sheppard, *J. Franklin Inst.* 194, 1922, who give his ``q = N(1 −
e^(−nS))`` for grains that need one hit). So a square grain of edge ``a`` under ``H`` photons a square micrometre takes up
``λ = H·a²`` on average, and how many a single grain got is a Poisson number. ``H`` counts only photons that a grain
takes up, and here each of them leaves one atom of silver.

**The threshold.** "At least four silver atoms are necessary" for a latent image that a developer finds (Wikipedia,
"Latent image"); "grains of the highest sensitivity from modern emulsions need to absorb at least four photons to be
rendered developable" (US patent 4,812,390, after Farnell and Chanter, 1961). The share of grains with ``n`` or more is
``P = 1 − Σ_{k<n} e^(−λ)·λ^k/k!``. A developed grain is silver through and through: :func:`ions` counts a cube of silver
bromide by its density, molar mass and Avogadro's number, 2.1·10¹⁰ in a cube of 1 µm.

**The blackness** (:func:`density`). Black grains lie scattered at random over one another, together ``c`` times the
film's area. The light finds a gap past all of them with the Poisson's naught, ``T = e^(−c·P)``, so the optical density,
the logarithm of the opacity, is ``D = −log₁₀T = c·P/ln 10``. ``c`` = 3 is assumed.

**The print** (:func:`print_atoms`). Light through the negative on a second film of the same kind, as bright as gives
half of its grains their atoms behind the negative's middle density.

**What it leaves out.** A real threshold is not sharp: "around 3 to 6 silver atoms are needed to give a grain a 50%
probability of being developable, and about 30 … to be certain" (Adler, arXiv:quant-ph/0605072). Real grains lose
electrons again, so they need more photons; real films mix grains of many sizes and shapes, which makes the curve flatter;
very weak and very short light works less well than its sum says; some grains develop without light (fog); very much light
can turn the curve down again. The developer's own chemistry and its time are not reckoned.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: Silver bromide: its density, g/cm³, and molar mass, g/mol (Wikipedia, "Silver bromide"); Avogadro's number, 1/mol.
BROMIDE_G_CM3 = 6.473
BROMIDE_G_MOL = 187.77
AVOGADRO = 6.02214076e23
#: c: the area of all grains together over the film's. Assumed.
LAYERS = 3.0
#: The house's wall on the page's picture gets half of the moon's light.
WALL = 0.5
#: A tenth of an atom a grain on average: the stray light the trick's numbers are for.
STRAY = 0.1
#: The magnifier counts no further than this.
MOST_ATOMS = 12
#: The bounds: a grain's edge, µm, the atoms it needs, the light, photons taken up per µm² of grain.
GRAIN_UM = (0.4, 2.0)
THRESHOLD = (1, 10)
LIGHT_UM2 = (0.1, 200.0)
MOST_SEED = 1_000_000
#: Halvings of the bracket in which the light for half the grains is sought.
HALVINGS = 60

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Film:
    #: a: the edge of a grain, a cube, µm.
    grain_um: float = 1.0
    #: n: the silver atoms a grain needs to be developed.
    threshold: int = 4
    #: H: photons taken up per µm² of grain where the picture is brightest.
    light_um2: float = 8.0
    #: Which grains the photons happen to hit.
    seed: int = 1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.grain_um) and GRAIN_UM[0] <= self.grain_um <= GRAIN_UM[1]):
            raise ValueError("a grain is 0.4 to 2 µm across")
        whole = isinstance(self.threshold, int) and not isinstance(self.threshold, bool)
        if not (whole and THRESHOLD[0] <= self.threshold <= THRESHOLD[1]):
            raise ValueError("a grain needs 1 to 10 whole atoms")
        if not (math.isfinite(self.light_um2) and LIGHT_UM2[0] <= self.light_um2 <= LIGHT_UM2[1]):
            raise ValueError("the light is 0.1 to 200 photons a square micrometre")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 1 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 1 to a million")


def developable(mean: float, threshold: int) -> float:
    """``P = 1 − Σ_{k<n} e^(−λ)·λ^k/k!``: the share of grains with at least ``threshold`` atoms where they have ``mean``
    on average. Below the threshold summed from ``n`` upwards, so that a tiny share is not lost in the rounding of 1."""
    if not (math.isfinite(mean) and mean >= 0):
        raise ValueError("a mean number of atoms is naught or more")
    if mean >= threshold:
        term = below = math.exp(-mean)
        for k in range(1, threshold):
            term *= mean / k
            below += term
        return 1 - below
    term = math.exp(-mean)
    for k in range(1, threshold + 1):
        term *= mean / k
    share, k = 0.0, threshold
    while term > share * 1e-17:
        share += term
        k += 1
        term *= mean / k
    return share


def density(share: float) -> float:
    """``D = c·P/ln 10``: the optical density of film with ``share`` of its grains turned to silver."""
    return LAYERS * share / math.log(10)


def half_atoms(threshold: int) -> float:
    """The mean number of atoms at which half of the grains have ``threshold``, by halving a bracket."""
    low, high = 0.0, threshold + 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if developable(middle, threshold) < 0.5:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def contrast(threshold: int) -> float:
    """``γ = c·nⁿ·e^(−n)/(n − 1)!``: the steepest rise of the density for ten times the light. The slope ``dD/dlog₁₀H =
    c·λ·dP/dλ = c·λⁿ·e^(−λ)/(n − 1)!`` is greatest at ``λ = n``."""
    return LAYERS * threshold**threshold * math.exp(-threshold) / math.factorial(threshold - 1)


def ions(grain_um: float) -> float:
    """``ρ·a³·N_A/M``: the silver ions in a cube of silver bromide with the edge ``grain_um``."""
    return BROMIDE_G_CM3 * (grain_um * 1e-4) ** 3 * AVOGADRO / BROMIDE_G_MOL


def print_atoms(film: Film, tone: float) -> float:
    """The mean number of atoms a grain of the print gets behind the negative of a spot ``tone`` times as bright as the
    brightest: ``λ_½·10^(D_½ − D)``."""
    share = developable(film.light_um2 * tone * film.grain_um**2, film.threshold)
    return half_atoms(film.threshold) * 10 ** (density(0.5) - density(share))


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def _atoms(mean: float, draw: float) -> int:
    """The Poisson number that ``draw`` stands for, counted to :data:`MOST_ATOMS`: more light never takes an atom away."""
    k, term = 0, math.exp(-mean)
    reached = term
    while draw >= reached and k < MOST_ATOMS:
        k += 1
        term *= mean / k
        reached += term
    return k


def grains(film: Film, tones: list[float], printed: bool = False) -> list[int]:
    """The silver atoms in each grain, one grain for each of ``tones`` (its light over the brightest), on the film or on
    the print made of it; the print's grains are other grains, with draws of their own."""
    if any(not (math.isfinite(tone) and 0 <= tone <= 1) for tone in tones):
        raise ValueError("a tone is naught to one")
    draw = _mulberry(film.seed + MOST_SEED if printed else film.seed)
    means: dict[float, float] = {}
    for tone in tones:
        if tone not in means:
            means[tone] = print_atoms(film, tone) if printed else film.light_um2 * tone * film.grain_um**2
    return [_atoms(means[tone], draw()) for tone in tones]


@dataclass(frozen=True)
class DarkroomFigures:
    #: λ: the atoms in a grain on average, in the moon.
    atoms: float
    #: The share of grains that develop, in the moon and on the wall, and their densities.
    moon: float
    wall: float
    moon_density: float
    wall_density: float
    #: The same shares on the print.
    moon_print: float
    wall_print: float
    #: The light at which half of the grains develop, photons per µm².
    half_um2: float
    #: γ: the density's steepest rise for ten times the light.
    contrast: float
    #: The silver ions in a grain, and how many atoms the developer makes of each one that was needed.
    ions: float
    gain: float
    #: The share that develops at a tenth of an atom a grain.
    stray: float


def figures(film: Film) -> DarkroomFigures:
    """The page's numbers for ``film``."""
    atoms = film.light_um2 * film.grain_um**2
    moon, wall = developable(atoms, film.threshold), developable(atoms * WALL, film.threshold)
    whole = ions(film.grain_um)
    return DarkroomFigures(
        atoms=atoms,
        moon=moon,
        wall=wall,
        moon_density=density(moon),
        wall_density=density(wall),
        moon_print=developable(print_atoms(film, 1.0), film.threshold),
        wall_print=developable(print_atoms(film, WALL), film.threshold),
        half_um2=half_atoms(film.threshold) / film.grain_um**2,
        contrast=contrast(film.threshold),
        ions=whole,
        gain=whole / film.threshold,
        stray=developable(STRAY, film.threshold),
    )
