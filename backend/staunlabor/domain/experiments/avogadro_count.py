"""How one counts atoms (the page ``countatoms``): a ball of silicon, one kilogram, and the small box its crystal repeats.

**The model.** In a crystal the same box, a cube of edge :data:`SPACING_PM` with :data:`ATOMS_A_BOX` atoms, fills the whole ball.
So nobody counts: the ball's volume ``π d³/6`` over the box's ``a³`` is the number of boxes, times eight the number of atoms.
The constants are those measured on the sphere AVO28-S5c of nearly pure silicon-28 (Y. Azuma and others, Metrologia 52, 360, 2015,
arXiv:1512.05642, table 12), a ball of another size being cut from the same crystal: its mass is its volume times that density.

**How well one knows the number.** A length read wrong by a small part makes a volume wrong by three such parts. The ball's diameter
and the box's edge are read independently of each other, so their parts add up as squares do. :func:`figures` takes both for standard
uncertainties and small; it says nothing of the other entries of the paper's budget (the skin of oxide, water and carbon, weighing,
the isotopes, foreign atoms), which together with these two made 2.1 parts in 10⁸ for this sphere.

**Other ways.** :data:`WAYS` are the values of Avogadro's number Jean Perrin named in his Nobel lecture (1926), :func:`modern` the two
spheres of 2015 and two watt balances, turned into the same number with the molar Planck constant, all as that paper has them.

**What it leaves out**: everything about the ball that is not its mean diameter (it is round to 69 nm), missing and foreign atoms, the
skin, temperature (all values hold at 20 °C, in vacuum), and how the X-rays measure the spacing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The crystal of the sphere AVO28-S5c: the box's edge, pm, its density, kg/m³, and its molar mass, g/mol.
SPACING_PM = 543.0996219
DENSITY_KG_M3 = 2320.070943
MOLAR_G_MOL = 27.97697009
#: Atoms in a box of a silicon crystal.
ATOMS_A_BOX = 8
#: Avogadro's number as it has been fixed since 20 May 2019, in 10²³.
TODAY_E23 = 6.02214076

#: The picture's width without zooming in, nm: 30 cm.
WIDEST_NM = 3e8
#: What the engine takes: the ball's diameter, mm; how far its reading may be off, nm; the spacing's, fm; the zoom in powers of ten.
DIAMETER_MM = (20.0, 120.0)
DIAMETER_OFF_NM = (0.1, 100_000.0)
SPACING_OFF_FM = (0.001, 10_000.0)
ZOOM = (0.0, 8.2)

#: What Perrin named in 1926, in 10²², from least to most: by his own emulsions first, then by others' ways.
WAYS = (
    ("height", 68.0, 68.0),
    ("dense", 62.0, 62.0),
    ("crowding", 60.0, 60.0),
    ("wander", 64.0, 64.0),
    ("turn", 65.0, 65.0),
    ("opalescence", 75.0, 75.0),
    ("sky", 65.0, 65.0),
    ("scatter", 65.0, 65.0),
    ("glow", 64.0, 64.0),
    ("charge", 61.0, 61.0),
    ("radium", 62.0, 70.0),
    ("viscosity", 40.0, 120.0),
)
#: The two spheres' values and their standard uncertainties, 10²³ (table 12).
SPHERES = (("s5", 6.02214072, 0.00000013), ("s8", 6.02214080, 0.00000014))
#: Planck's constant by two watt balances and its standard uncertainty, 10⁻³⁴ J s, and the molar Planck constant, 10⁻¹⁰ J s/mol.
BALANCES = (("nrc", 6.62607011, 0.00000012), ("nist", 6.62606936, 0.00000037))
MOLAR_PLANCK_E10 = 3.9903127176


@dataclass(frozen=True)
class Setup:
    #: The ball's mean diameter, mm: at the start the sphere AVO28-S5c's.
    diameter_mm: float = 93.71081121
    #: By how much the diameter, nm, and the box's edge, fm, may be off: standard uncertainties.
    diameter_off_nm: float = 10_000.0
    spacing_off_fm: float = 0.001
    #: How far the picture is zoomed in, in powers of ten.
    zoom: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the ball's diameter, mm,", self.diameter_mm, DIAMETER_MM),
            ("the diameter's uncertainty, nm,", self.diameter_off_nm, DIAMETER_OFF_NM),
            ("the spacing's uncertainty, fm,", self.spacing_off_fm, SPACING_OFF_FM),
            ("the zoom", self.zoom, ZOOM),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class CountatomsFigures:
    volume_cm3: float
    mass_g: float
    #: Boxes in the ball, and the atoms in them.
    boxes: float
    atoms: float
    #: Atoms in a kilogram of this crystal.
    atoms_per_kg: float
    #: The parts by which the count may be off: from the diameter, from the spacing, from both.
    diameter_part: float
    spacing_part: float
    part: float
    #: How many of the count's leading digits stand above the uncertainty's first.
    known_digits: int
    #: Atoms in as many grams as the molar mass says, 10²³: Avogadro's number.
    avogadro_e23: float
    #: The picture's width, nm, and how many boxes fit across it.
    window_nm: float
    boxes_across: float


def figures(s: Setup) -> CountatomsFigures:
    """The page's numbers for one ball and its two readings."""
    volume_cm3 = math.pi * s.diameter_mm**3 / 6 / 1000
    box_cm3 = (SPACING_PM * 1e-10) ** 3
    boxes = volume_cm3 / box_cm3
    atoms = ATOMS_A_BOX * boxes
    mass_g = volume_cm3 * DENSITY_KG_M3 / 1000
    diameter_part = 3 * s.diameter_off_nm / (s.diameter_mm * 1e6)
    spacing_part = 3 * s.spacing_off_fm / (SPACING_PM * 1000)
    part = math.hypot(diameter_part, spacing_part)
    window_nm = WIDEST_NM / 10**s.zoom
    return CountatomsFigures(
        volume_cm3=volume_cm3,
        mass_g=mass_g,
        boxes=boxes,
        atoms=atoms,
        atoms_per_kg=1000 * atoms / mass_g,
        diameter_part=diameter_part,
        spacing_part=spacing_part,
        part=part,
        known_digits=math.floor(math.log10(atoms)) - math.floor(math.log10(atoms * part)),
        avogadro_e23=MOLAR_G_MOL * atoms / mass_g / 1e23,
        window_nm=window_nm,
        boxes_across=window_nm * 1000 / SPACING_PM,
    )


@dataclass(frozen=True)
class Modern:
    key: str
    #: How far its value of Avogadro's number lies from today's, and its standard uncertainty, in parts in 10⁸.
    away: float
    off: float


def modern() -> list[Modern]:
    """The two spheres and the two watt balances against today's number."""
    rows = [(key, value, off / value) for key, value, off in SPHERES]
    rows += [(key, 10 * MOLAR_PLANCK_E10 / planck, off / planck) for key, planck, off in BALANCES]
    return [Modern(key, 1e8 * (value / TODAY_E23 - 1), 1e8 * part) for key, value, part in rows]
