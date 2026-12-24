"""How thin is thin (the page ``oilfilm``): oil spreads on water until it is one
molecule thick, so the volume of a drop over the area of its patch is the height of
a molecule.

**The film** (:data:`PLACES`). I. Langmuir, "The Constitution and Fundamental
Properties of Solids and Liquids. II. Liquids", *J. Am. Chem. Soc.* 39 (1917) 1848,
Table I, weighed oils onto clean water and measured the greatest area they cover:
oleic acid 46 Å² a molecule in a film 11.2 Å high, triolein, the main part of olive
oil, 126 Å² and 13.0 Å. A patch here has that height at every point and stops there,
or at the edge of the water (:func:`patch_m`).

**The places** are a dish with one drop of thinned oleic acid, as schools do it; the
tub 84 cm wide in which Lord Rayleigh stopped camphor with 0.81 mg of olive oil
(*Proc. R. Soc.* 47 (1890) 364); and a pond with a teaspoon of oil, after B.
Franklin (*Phil. Trans.* 64 (1774) 445): "perhaps half an acre". Franklin did not
work out a thickness. The width of the dish and of the pond is this page's.

**What the reader works out** (:func:`figures`) uses none of Langmuir's figures: the
height ``h = V/A`` from the diameter as read, and the molecules in a mole,
``N = k²·V_m/h³``, if a molecule is a block ``k`` times as high as it is wide. A
diameter wrong by a part ``e`` makes ``h`` wrong by its second power and ``N`` by its
sixth.

**What it leaves out.** Oil that is pushed together: where the water is full, a real
film gets thicker, up to about twice for oleic acid (Langmuir, p. 1868), and the rest
floats as lenses. Wind, waves, currents, and how fast oil spreads. Dirt on the water,
which stops a real patch early. That a patch is no circle: the page frays its edge by
the reader's ``e``, in the drawing only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Place:
    """A stretch of water and the oil on it: the water's width, m; the height of the
    oil's film, nm (Langmuir 1917); the oil's molar volume, m³/mol, from its molar mass
    and density (Wikipedia, "Oleic acid", "Triolein"); the oil's bounds, nL."""

    water_m: float
    film_nm: float
    molar_m3: float
    least_nl: float
    most_nl: float


_OLEIC_M3 = 282.468 / 0.895 * 1e-6
_TRIOLEIN_M3 = 885.432 / 0.9078 * 1e-6

PLACES: dict[str, Place] = {
    "dish": Place(0.30, 1.12, _OLEIC_M3, 5.0, 60.0),
    "tub": Place(0.84, 1.30, _TRIOLEIN_M3, 100.0, 1000.0),
    "pond": Place(90.0, 1.30, _TRIOLEIN_M3, 5e5, 5e6),
}

#: Oil and the diameter of its patch as others give them, nL and m: the school experiment in
#: Ulm, two from the Lernhelfer, one from Bayreuth; Rayleigh's 0.81 mg at 0.9 g/cm³ on his whole
#: tub; and half an acre as a circle, under a teaspoon of 2 mL and one of 5 mL.
HALF_ACRE_M2 = 4046.8564224 / 2
_POND_M = math.sqrt(4 * HALF_ACRE_M2 / math.pi)
MEASURED: tuple[tuple[str, float, float], ...] = (
    ("school", 18.0, 0.15),
    ("school", 13.0, 0.104),
    ("school", 26.0, 0.132),
    ("school", 10.0, 0.13),
    ("rayleigh", 900.0, 0.84),
    ("franklin", 2e6, _POND_M),
    ("franklin", 5e6, _POND_M),
)

#: Where a film of oil on water shows its first colour, nm (Wikipedia, "Oil spill", after Metcalf
#: & Eddy).
FIRST_COLOUR_NM = 150.0

#: The engine's bounds: the reading's error, and how many times higher than wide a molecule is.
ERROR = (0.0, 0.2)
SLENDER = (1.0, 6.0)


@dataclass(frozen=True)
class Reading:
    """What the reader sets: the place, the oil in nL, the diameter as read in m, the
    part it may be wrong by, and a molecule's height over its width."""

    place: str = "dish"
    oil_nl: float = 10.0
    read_m: float = 0.08
    error: float = 0.05
    slender: float = 1.0

    def __post_init__(self) -> None:
        if self.place not in PLACES:
            raise ValueError("the place is the dish, the tub or the pond")
        place = PLACES[self.place]
        if not place.least_nl <= self.oil_nl <= place.most_nl:
            raise ValueError("so much oil does not belong in this place")
        if not 0.01 * place.water_m <= self.read_m <= place.water_m:
            raise ValueError("the diameter read is a hundredth of the water to all of it")
        if not ERROR[0] <= self.error <= ERROR[1]:
            raise ValueError("the reading is wrong by at most a fifth")
        if not SLENDER[0] <= self.slender <= SLENDER[1]:
            raise ValueError("a molecule is 1 to 6 times as high as wide")


@dataclass(frozen=True)
class OilFigures:
    """What the page shows: the patch as it lies and as it would without an edge; by the
    reading its area, the film's height with its bounds, and a mole's molecules with theirs."""

    patch_m: float
    free_m: float
    full: bool
    area_m2: float
    film_nm: float
    low_nm: float
    high_nm: float
    mole: float
    mole_low: float
    mole_high: float


def width_m(oil_nl: float, film_nm: float) -> float:
    """The width of a round film of so much oil, so high: ``√(4V/(πh))``."""
    return math.sqrt(4 * oil_nl * 1e-12 / (math.pi * film_nm * 1e-9))


def height_nm(oil_nl: float, read_m: float) -> float:
    """The height of the film from the oil and the patch's diameter: ``V/A``, ``A = πD²/4``."""
    return oil_nl * 1e-12 / (math.pi * read_m * read_m / 4) * 1e9


def patch_m(place: str, oil_nl: float) -> float:
    """The patch's true width: one molecule high, or the whole water."""
    return min(width_m(oil_nl, PLACES[place].film_nm), PLACES[place].water_m)


def molecules_in_a_mole(place: str, film_nm: float, slender: float) -> float:
    """``k²·V_m/h³``: how many blocks ``h`` high and ``h/k`` wide fill a mole's volume."""
    return slender * slender * PLACES[place].molar_m3 / (film_nm * 1e-9) ** 3


def figures(reading: Reading) -> OilFigures:
    """Everything the page shows of a reading."""
    place = PLACES[reading.place]
    free = width_m(reading.oil_nl, place.film_nm)
    film = height_nm(reading.oil_nl, reading.read_m)
    low, high = film / (1 + reading.error) ** 2, film / (1 - reading.error) ** 2
    return OilFigures(
        patch_m=patch_m(reading.place, reading.oil_nl),
        free_m=free,
        full=free >= place.water_m,
        area_m2=math.pi * reading.read_m * reading.read_m / 4,
        film_nm=film,
        low_nm=low,
        high_nm=high,
        mole=molecules_in_a_mole(reading.place, film, reading.slender),
        mole_low=molecules_in_a_mole(reading.place, high, reading.slender),
        mole_high=molecules_in_a_mole(reading.place, low, reading.slender),
    )
