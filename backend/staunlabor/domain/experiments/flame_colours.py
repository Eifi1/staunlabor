"""A pinch of salt turns the flame yellow (the page ``flamecolour``): the light a metal's
vapour sends out of a flame, the sodium that drowns it, and the blue glass that takes the
sodium away again.

**The alkali atoms** (:data:`ATOMS`). Lithium, sodium and potassium shine as single atoms: in
the flame a knock lifts the outer electron, it falls back and light of one wavelength leaves.
The share of atoms lifted is Boltzmann's, ``N*/N = (g/g₀)·exp(−E/(k·T))``
(:func:`excited`); how bright an atom looks is that share times how often a lifted atom falls
(``A``), times the energy of the light, times the eye's sensitivity there (the CIE's ``ȳ``,
:mod:`colour`). Wavelengths in air, ``A``, energies and weights are the NIST Atomic Spectra
Database's. Listed are the lines Kirchhoff and Bunsen named in 1860: sodium's pair, lithium's
red one and its weak orange one, potassium's in the farthest red and in the violet.

**The molecules** (:data:`BANDS`). Calcium, strontium, barium and copper colour a flame mostly
with short-lived molecules, whose light comes in bands. Their ranges are those of English
Wikipedia's "Pyrotechnic colorant" (after M. S. Russell, *The Chemistry of Fireworks*, 2009):
the metal with one chlorine atom, and for copper also with oxygen and hydrogen. How strong one
place of a band is against another is not in the table: the light is **assumed** evenly spread
over them. So these colours are close, and how many molecules it takes is not calculated.

**The mixture** (:func:`bare`). The visitor sets how much of the brightness is sodium's. For
lithium and potassium :func:`figures` turns that into atoms: how many of the metal's there are
for one of sodium's.

**The glass** (:func:`transmittance`). One pane of cobalt-blue glass 1.49 mm thick, measured
every 10 nm from 400 to 750 nm by the National Bureau of Standards (Report 3078, 1954),
straight between the steps and held at its last value beyond them. Several panes multiply; the
light thrown to and fro between them is left out.

**What it leaves out.** The flame's own blue light and any glow without lines: a real potassium
flame is lilac, this one deep red. Vapour so thick that it swallows its own light (that weakens
the strongest line first, sodium's). Atoms that lose an electron or are bound in a molecule.
Barium's and calcium's other bands. Weaker lines of the three atoms: at 1800 K they would make
potassium brighter by less than a hundredth.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

#: The Boltzmann constant, eV/K (CODATA 2022).
BOLTZMANN_EV_K = 8.617333262e-5

#: The atoms' lines: the wavelength in air, nm; A, how often a second a lifted atom falls; the
#: weight g of the upper level (2J + 1); its energy, eV. NIST Atomic Spectra Database.
ATOMS: dict[str, tuple[tuple[float, float, float, float], ...]] = {
    "sodium": ((588.995, 6.16e7, 4.0, 2.104429), (589.592, 6.14e7, 2.0, 2.102297)),
    "lithium": (
        (610.354, 5.7138e7, 4.0, 3.878608),
        (610.364, 6.8562e7, 6.0, 3.878613),
        (610.365, 1.1427e7, 4.0, 3.878608),
        (670.776, 3.6891e7, 4.0, 1.847860),
        (670.791, 3.6890e7, 2.0, 1.847818),
    ),
    "potassium": (
        (404.414, 1.15e6, 4.0, 3.064907),
        (404.721, 1.07e6, 2.0, 3.062581),
        (766.490, 3.779e7, 4.0, 1.617113),
        (769.896, 3.734e7, 2.0, 1.609958),
    ),
}
#: The weight of the three atoms' lowest level, one electron in an s state.
GROUND_WEIGHT = 2.0

#: The molecules' bands, nm from and to: CaCl, SrCl, BaCl, CuOH and CuCl.
BANDS: dict[str, tuple[tuple[int, int], ...]] = {
    "calcium": ((591, 599), (603, 608)),
    "strontium": ((617, 623), (627, 635), (640, 646)),
    "barium": ((511, 515), (524, 528), (530, 533)),
    "copper": ((535, 555),),
    "copper_chloride": ((403, 456),),
}
METALS: tuple[str, ...] = (
    "lithium",
    "sodium",
    "potassium",
    "calcium",
    "strontium",
    "barium",
    "copper",
    "copper_chloride",
)

#: The cobalt-blue glass: the share of the light one pane lets through, every 10 nm from 400.
GLASS_FROM_NM, GLASS_STEP_NM = 400.0, 10.0
GLASS: tuple[float, ...] = (
    *(0.917, 0.914, 0.909, 0.902, 0.893, 0.882, 0.865, 0.835, 0.793, 0.745, 0.703, 0.652),
    *(0.606, 0.571, 0.574, 0.615, 0.636, 0.594, 0.513, 0.451, 0.454, 0.470, 0.479, 0.474),
    *(0.466, 0.473, 0.506, 0.569, 0.665, 0.764, 0.840, 0.883, 0.903, 0.912, 0.917, 0.919),
)

#: The page's bounds: the most of the brightness sodium may have beside a metal, the panes, the flame, K.
MOST_SODIUM = 0.999
MOST_PANES = 16
COOLEST_K, HOTTEST_K = 1500.0, 2700.0

#: A light: each wavelength, nm, with its part of the brightness.
Light = tuple[tuple[float, float], ...]


@dataclass(frozen=True)
class Look:
    metal: str = "copper"
    #: The part of the flame's brightness that is sodium's; a sodium flame is all sodium's.
    sodium: float = 0.0
    #: The panes of blue glass before the eye.
    panes: int = 0
    kelvin: float = 1800.0

    def __post_init__(self) -> None:
        if self.metal not in METALS:
            raise ValueError("the metal is one of the eight on the page")
        if not 0 <= self.sodium <= MOST_SODIUM:
            raise ValueError(f"sodium has 0 to {MOST_SODIUM:g} of the brightness")
        if isinstance(self.panes, bool) or not isinstance(self.panes, int) or not 0 <= self.panes <= MOST_PANES:
            raise ValueError(f"there are 0 to {MOST_PANES} whole panes")
        if not COOLEST_K <= self.kelvin <= HOTTEST_K:
            raise ValueError(f"the flame has {COOLEST_K:g} to {HOTTEST_K:g} K")


def _lifted(weight: float, energy_ev: float, kelvin: float) -> float:
    """``(g/g₀)·exp(−E/(k·T))``: atoms on a level for each on the lowest."""
    return weight / GROUND_WEIGHT * math.exp(-energy_ev / (BOLTZMANN_EV_K * kelvin))


def excited(kelvin: float) -> float:
    """The sodium atoms on the two levels that give the yellow light, for each on the lowest."""
    return sum(_lifted(g, energy, kelvin) for _, _, g, energy in ATOMS["sodium"])


def _glow(atom: str, kelvin: float) -> list[tuple[float, float]]:
    """How bright each line of one atom looks, in a unit all three share: ``N*/N·A·ȳ/λ``, the
    light's energy going as ``1/λ``."""
    return [(nm, _lifted(g, energy, kelvin) * a * colour.matching(nm)[1] / nm) for nm, a, g, energy in ATOMS[atom]]


def _total(light: Sequence[tuple[float, float]]) -> float:
    return sum(part for _, part in light)


def own_light(metal: str, kelvin: float) -> Light:
    """The metal's light without any sodium, its brightness 1: an atom's lines, or a molecule's
    bands with the same power at every nanometre."""
    if metal in ATOMS:
        raw = _glow(metal, kelvin)
    else:
        places = [low + k + 0.5 for low, high in BANDS[metal] for k in range(high - low)]
        raw = [(nm, colour.matching(nm)[1]) for nm in places]
    total = _total(raw)
    return tuple((nm, part / total) for nm, part in raw)


def bare(look: Look) -> Light:
    """The flame without a glass, its brightness 1: the metal's light and sodium's."""
    if look.metal == "sodium":
        return own_light("sodium", look.kelvin)
    mine = [(nm, part * (1 - look.sodium)) for nm, part in own_light(look.metal, look.kelvin)]
    salt = [(nm, part * look.sodium) for nm, part in own_light("sodium", look.kelvin)]
    return tuple(mine + salt)


def transmittance(nm: float) -> float:
    """The share of the light at ``nm`` that one pane lets through."""
    pos = min(max((nm - GLASS_FROM_NM) / GLASS_STEP_NM, 0.0), len(GLASS) - 1.0)
    k = min(int(pos), len(GLASS) - 2)
    return GLASS[k] + (pos - k) * (GLASS[k + 1] - GLASS[k])


def behind(light: Sequence[tuple[float, float]], panes: int) -> Light:
    """``light`` after ``panes`` panes: every wavelength times the pane's share, once a pane."""
    return tuple((nm, part * transmittance(nm) ** panes) for nm, part in light)


def screen(light: Sequence[tuple[float, float]]) -> tuple[float, float, float]:
    """The light's colour on the screen, as bright as the screen has it. A part of the brightness
    ``b`` at one wavelength brings ``X = b·x̄/ȳ``, ``Y = b`` and ``Z = b·z̄/ȳ``."""
    x = y = z = 0.0
    for nm, part in light:
        mx, my, mz = colour.matching(nm)
        x += part * mx / my
        y += part
        z += part * mz / my
    rgb = colour.linear_rgb((x, y, z))
    top = max(rgb)
    return colour.on_screen([c / top for c in rgb])


@dataclass(frozen=True)
class FlameFigures:
    #: The part of the brightness that is sodium's, without the glass and behind it.
    sodium: float
    sodium_behind: float
    #: The share of the flame's brightness that the panes let through.
    through: float
    #: Sodium atoms ready to shine, for each that is not.
    excited: float
    #: The metal's atoms for one of sodium's; None without sodium and for the molecules.
    atoms: float | None
    #: The flame on the screen, without the glass and behind it: red, green, blue, 0 to 1.
    colour: tuple[float, float, float]
    colour_behind: tuple[float, float, float]


def figures(look: Look) -> FlameFigures:
    """The page's numbers for ``look``."""
    flame = bare(look)
    seen = behind(flame, look.panes)
    through = _total(seen)
    alone = look.metal == "sodium"
    share = 1.0 if alone else look.sodium
    yellow = _total(behind(own_light("sodium", look.kelvin), look.panes))
    atoms = None
    if look.metal in ATOMS and not alone and share > 0:
        each = _total(_glow("sodium", look.kelvin)) / _total(_glow(look.metal, look.kelvin))
        atoms = each * (1 - share) / share
    return FlameFigures(
        sodium=share,
        sodium_behind=share * yellow / through,
        through=through,
        excited=excited(look.kelvin),
        atoms=atoms,
        colour=screen(flame),
        colour_behind=screen(seen),
    )
