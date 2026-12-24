"""Why carrots are orange (the page ``dyecolour``): a chain of carbon atoms with alternating
single and double bonds, made longer double bond by double bond, and the light it swallows.
"Chain" is that stretch alone: a tomato's phytoene and lycopene both have 40 carbons, and the plant
only takes hydrogen away, so that more of the bonds join the alternating row.

**The box** (:func:`level_ev`, :func:`box_ev`). Every double bond of such a chain gives two
electrons that belong to the whole chain. Taken as waves shut in between the chain's ends they
have the energies ``E_k = k²h²/(8mL²)``, two electrons on each. The light swallowed first lifts
one from the highest filled level ``N/2`` to the next, which costs ``(N + 1)·h²/(8mL²)``. ``L``
is the zig-zag chain and one bond more at each end: ``N + 1`` bonds of benzene's 1.39 Å.

**The gap** (:func:`jump_ev`). For carotenes the box alone is far off. H. Kuhn (*J. Chem. Phys.*
17, 1198, 1949) let the electrons feel the alternating bonds as a wavy ground and got
``ΔE = V₀·(1 − 1/N) + (N + 1)·h²/(8mL²)`` (his abstract). ``V₀`` is fitted here, to the main
absorption peaks of the five open carotenes of a tomato's making as P. Gupta and others measured
them in one apparatus (*Plant Methods* 11, 5, 2015): 1.90 eV, which meets all five within 9 nm.

**Rings** (:func:`effective_bonds`). Beta-carotene has eleven double bonds as lycopene has, two of
them in its end rings, which stand turned out of the chain's plane (by some 45°, calculated). Such a double bond
is counted here as 0.43 of one: fitted to beta-carotene's peak, a rule of this page's own.
Lutein's, with one ring, then follows within 2 nm.

**For cyanines the bare box does** (:func:`cyanine_nm`): their bonds are all alike. Between the two
nitrogens of a thiacyanine lie ``3 + 2k`` carbons with ``6 + 2k`` electrons on ``6 + 2k`` bond
lengths; nothing is fitted, and the box falls short by 23 % at the shortest and 7 % at the longest.

**The colour** (:func:`colour_through`). The absorption band is beta-carotene's own as measured in
hexane (PhotochemCAD), moved in energy so that its peak lies where the jump is; as much dye as in
one centimetre of raw carrot is 1. Daylight through it, ``10^(−A)`` (Beer and Lambert), becomes a
colour on the screen by :mod:`colour`; its name follows from its hue, the limits half-way between
the web's own red, orange and yellow.

**What it leaves out.** That longer chains swallow more strongly, and with a band of another
shape; the solvent, the methyl groups at the chain, bent (cis) chains; the pull between the
electrons; carrots' tissue, which scatters light.
"""

from __future__ import annotations

import colorsys
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

#: The SI's exact values, and the electron's mass (CODATA 2022).
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
CHARGE_C = 1.602176634e-19
ELECTRON_KG = 9.1093837139e-31

#: From one carbon to the next in benzene, whose bonds are all alike, nm.
BOND_NM = 0.139
#: Kuhn's V₀, eV, fitted to :data:`OPEN_CHAINS`; what a double bond in a ring counts, fitted to beta-carotene.
GAP_EV = 1.90
RING_SHARE = 0.43

#: The five open carotenes, by their double bonds in a row: the main absorption peak, nm (Gupta and others 2015).
OPEN_CHAINS: tuple[tuple[int, float], ...] = ((3, 286.0), (5, 348.0), (7, 403.0), (9, 440.0), (11, 472.0))
#: Two with rings from the same table: double bonds, those of them in rings, the peak, nm: lutein, beta-carotene.
RINGED: tuple[tuple[int, int, float], ...] = ((10, 1, 445.0), (11, 2, 452.0))
#: Four thiacyanines, by the pairs of carbons put between their ends: the peak, nm (Lakehead's manual, after Sturmer).
CYANINES: tuple[tuple[int, float], ...] = ((0, 423.0), (1, 557.0), (2, 650.0), (3, 758.0))

#: Beta-carotene's band in hexane, as a share of its peak, over the distance from the peak in energy: every
#: 0.025 eV from 0.5 eV below, means over the step. Taken off is the instrument's rest of 0.5 % between 600 and
#: 700 nm, where nothing is swallowed. Further down it is naught, further up the last.
BAND_FROM_EV = -0.5
BAND_STEP_EV = 0.025
BAND: tuple[float, ...] = (
    *(0.0012, 0.0009, 0.0025, 0.0045, 0.0092, 0.0162, 0.0306, 0.0592, 0.1134, 0.2064),
    *(0.3431, 0.4999, 0.6508, 0.7575, 0.7971, 0.7832, 0.7714, 0.8011, 0.8761, 0.9505),
    *(0.9852, 0.9641, 0.9083, 0.8434, 0.7952, 0.7714, 0.7598, 0.74, 0.6927, 0.6289),
    *(0.5684, 0.5182, 0.4778, 0.4481, 0.4221, 0.3845, 0.3446, 0.3027, 0.271, 0.2452),
    *(0.2223, 0.2037, 0.1842, 0.1684, 0.1517, 0.1374, 0.1233, 0.1186, 0.1098, 0.1111),
    *(0.1041, 0.1033, 0.1024),
)
#: Beta-carotene: how strongly it swallows at its peak, L/(mol·cm); a mole of it, C₄₀H₅₆, g; and how much of it
#: is in raw carrots, g per 100 g, taken as 0.1 L.
PEAK_L_MOL_CM = 139_500.0
MOLE_G = 40 * 12.011 + 56 * 1.008
CARROT_G = 8.285e-3
#: Daylight's temperature for the light behind the glass, K.
DAYLIGHT_K = 6500.0

#: A colour with less saturation than this is called clear; the others by their hue, degrees, half-way between
#: the web's named colours red (0), orange (38.8) and yellow (60).
CLEAR_BELOW = 0.2
RED_BELOW_DEG = 19.4
ORANGE_BELOW_DEG = 49.4

#: The ends of what can be set: double bonds, rings, the amount of dye.
BONDS = (3, 15)
MOST_RINGS = 2
AMOUNTS = (0.05, 3.0)


@dataclass(frozen=True)
class Setup:
    #: Double bonds in a row, those in rings included.
    bonds: int = 3
    #: How many of them lie in a ring at the chain's end.
    rings: int = 0
    #: How much dye the light meets: 1 is one centimetre of raw carrot.
    amount: float = 1.0

    def __post_init__(self) -> None:
        if isinstance(self.bonds, bool) or not isinstance(self.bonds, int) or not BONDS[0] <= self.bonds <= BONDS[1]:
            raise ValueError(f"a chain has {BONDS[0]} to {BONDS[1]} double bonds")
        if isinstance(self.rings, bool) or not isinstance(self.rings, int) or not 0 <= self.rings <= MOST_RINGS:
            raise ValueError(f"a chain has none to {MOST_RINGS} rings")
        if not AMOUNTS[0] <= self.amount <= AMOUNTS[1]:
            raise ValueError(f"the amount of dye is {AMOUNTS[0]:g} to {AMOUNTS[1]:g}")


def wavelength_nm(ev: float) -> float:
    """``λ = h·c/E``: the light whose quantum has the energy ``ev``; the same rule turns it back."""
    return PLANCK_J_S * LIGHT_M_S / (ev * CHARGE_C) * 1e9


def level_ev(k: float, length_nm: float) -> float:
    """``E_k = k²h²/(8mL²)``: the k-th energy in a box, eV."""
    return k**2 * PLANCK_J_S**2 / (8 * ELECTRON_KG * (length_nm * 1e-9) ** 2) / CHARGE_C


def length_nm(bonds: float) -> float:
    """``L = (N + 1)·ℓ``: the zig-zag chain of ``2·bonds`` carbons and one bond more at each end."""
    return (2 * bonds + 1) * BOND_NM


def box_ev(bonds: float) -> float:
    """``E_{N/2+1} − E_{N/2}``: the jump in the bare box."""
    long = length_nm(bonds)
    return level_ev(bonds + 1, long) - level_ev(bonds, long)


def jump_ev(bonds: float) -> float:
    """Kuhn's ``ΔE = V₀·(1 − 1/N) + (N + 1)·h²/(8mL²)``."""
    return GAP_EV * (1 - 1 / (2 * bonds)) + box_ev(bonds)


def effective_bonds(bonds: int, rings: int) -> float:
    """As many double bonds of an open chain swallow the same light."""
    return bonds - rings * (1 - RING_SHARE)


def cyanine_nm(pairs: int) -> float:
    """What the bare box says a thiacyanine with ``pairs`` pairs of carbons put in swallows, nm."""
    electrons = 6 + 2 * pairs
    long = electrons * BOND_NM
    return wavelength_nm(level_ev(electrons / 2 + 1, long) - level_ev(electrons / 2, long))


def band(off_ev: float) -> float:
    """Beta-carotene's band ``off_ev`` above its peak's energy, straight between the table's steps."""
    pos = (off_ev - BAND_FROM_EV) / BAND_STEP_EV
    if pos < 0:
        return 0.0
    if pos >= len(BAND) - 1:
        return BAND[-1]
    k = int(pos)
    return BAND[k] + (pos - k) * (BAND[k + 1] - BAND[k])


def absorbance(amount: float) -> float:
    """``A = ε·c·d`` at the peak: ``amount`` centimetres of carrot, every chain as strong as beta-carotene."""
    return amount * PEAK_L_MOL_CM * CARROT_G / MOLE_G / 0.1


def through(ev: float, peak: float, nm: float) -> float:
    """``10^(−A·s)``: the share of the light of ``nm`` that comes through, ``s`` the band's at that energy."""
    return 10 ** (-peak * band(wavelength_nm(nm) - ev))


def colour_through(ev: float, peak: float) -> tuple[float, float, float]:
    """Daylight's colour on the screen behind the dye."""
    passed = [through(ev, peak, nm) for nm in colour.WAVELENGTHS_NM]
    return colour.on_screen(colour.seen(colour.lamp(DAYLIGHT_K), passed))


def colour_name(rgb: tuple[float, float, float]) -> str:
    """``clear``, ``yellow``, ``orange`` or ``red``, by saturation and hue."""
    hue, saturation, _ = colorsys.rgb_to_hsv(*rgb)
    degrees = hue * 360
    if saturation < CLEAR_BELOW:
        return "clear"
    # Past 180 degrees lies the pink side of red: faint dye of the longest chains.
    if degrees < RED_BELOW_DEG or degrees > 180:
        return "red"
    return "orange" if degrees < ORANGE_BELOW_DEG else "yellow"


@dataclass(frozen=True)
class DyecolourFigures:
    #: The electrons that belong to the whole chain, and as many double bonds as an open chain needs for the same.
    electrons: int
    effective: float
    #: The box's length, nm.
    length_nm: float
    #: The jump's two parts and the jump, eV.
    box_ev: float
    gap_ev: float
    jump_ev: float
    #: The light swallowed most, and what the bare box would say, nm.
    wavelength_nm: float
    box_nm: float
    #: How strongly at the peak: ``A``, tenfold weaker for each 1.
    absorbance: float
    #: The rest of daylight on the screen, red, green, blue from 0 to 1, and its name.
    colour: tuple[float, float, float]
    name: str


def figures(setup: Setup) -> DyecolourFigures:
    """The page's numbers for ``setup``."""
    bonds = effective_bonds(setup.bonds, setup.rings)
    box, jump = box_ev(bonds), jump_ev(bonds)
    peak = absorbance(setup.amount)
    rgb = colour_through(jump, peak)
    return DyecolourFigures(
        electrons=2 * setup.bonds,
        effective=bonds,
        length_nm=length_nm(bonds),
        box_ev=box,
        gap_ev=jump - box,
        jump_ev=jump,
        wavelength_nm=wavelength_nm(jump),
        box_nm=wavelength_nm(box),
        absorbance=peak,
        colour=rgb,
        name=colour_name(rgb),
    )
