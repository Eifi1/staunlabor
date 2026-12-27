"""A football pitch in a spoon (the page ``activecarbon``): how much surface finely hollowed charcoal has, how much dye sticks to
it in a layer one molecule thick, and how a filter of it gives out.

**The surface** (:func:`surface_m2_g`). All pores are taken as flat slits of one width, with a wall above and a wall below, so
``S = 2V/w``, as C.-H. Tsai and W.-T. Tsai work out a mean slit from a measured surface and pore volume (Materials 16, 6558, 2023,
note e of table 1). The hollow volume is that of one real carbon made from longan seeds, 0.587 cm³ a gram with 1140 m² (sample A3
of S. Lawtae and C. Tangsathitkulchai, Molecules 26, 6521, 2021): its mean slit is 1.03 nm wide.

**The layer** (:func:`layer_mg_g`). A molecule of methylene blue covers 102 to 108 Å² of carbon (J. J. Kipling and R. B. Wilson,
J. Appl. Chem. 10, 109, 1960); the middle is taken. How much of the wall is covered depends on the water: Langmuir's
``θ = Kc/(1 + Kc)``, with the K that Lawtae and Tangsathitkulchai fitted to A3 at 35 °C.

**The filter** (:func:`moment`). Water runs down through the grains; dye sticks the faster, the more of it the water still has
and the more places are free, and lets go again as Langmuir's balance asks. H. C. Thomas solved that in closed form in 1944; it is
written here with the chance ``J`` that of two Poisson counts the first is no larger, checked in the unit test against a run in
small steps. Where the dye never lets go it is G. S. Bohart and E. Q. Adams' solution of 1920, as T. G. Myers and F. Font write it
(arXiv:2009.08902, equation 69), and a front that has settled moves as that one does, with the places the water can fill.

**Assumed**: water at half a litre an hour; a rate of 5·10⁻⁵ L/(mg·min), between the 1.35 and 11.8 that Thomas's formula gave
for two other substances on such carbons (acyclovir, doi:10.1007/s11696-023-02810-7, table 4; indigo carmine, Sci. Rep. 12, 15522,
2022, table 5); that the water counts as clean while less than a twentieth of the dye comes through.

**Left out**: that pores have many widths and the narrowest let no dye in; how the dye gets into the grains, which is what the
rate stands for; and everything else in real water, which takes up places too.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

AVOGADRO = 6.02214076e23

#: The hollow volume of a gram of the carbon A3, cm³, and the density of the carbon itself between the pores, g/cm³ (Wikipedia,
#: "Activated carbon": "between 2000 and 2100 kg/m³").
PORES_CM3_G = 0.587
SOLID_G_CM3 = 2.05
#: What a molecule of methylene blue covers, nm², and what a mole of it weighs, g (C₁₆H₁₈ClN₃S).
DYE_NM2 = 1.05
DYE_G_MOL = 319.85
#: Langmuir's K for that dye on A3 at 35 °C (table 7), L/mg.
AFFINITY_L_MG = 0.125
#: How readily the dye sticks, L/(mg·min), and how fast the water runs, L/min.
RATE_L_MG_MIN = 5e-5
FLOW_L_MIN = 0.5 / 60
#: The water counts as clean below this share of the dye.
CLEAN_SHARE = 0.05
#: A football pitch, 105 by 68 m.
PITCH_M2 = 105.0 * 68.0
#: The filter is followed until this many times the water that would fill it has run through.
SPAN = 1.6
#: The bisection for the first blue water: its steps.
HALVINGS = 50

#: The six longan carbons A1 to A6: the surface, m²/g, and the dye their wall holds by Langmuir's fit, mg/g (tables 2 and 7).
CARBONS = (
    (932.0, 459.35),
    (926.0, 497.12),
    (1140.0, 648.12),
    (980.0, 488.29),
    (1271.0, 714.29),
    (1773.0, 1000.0),
)

#: What the page lets the reader set: the pores' width, nm, the charcoal, g, the dye in the water, mg/L.
BOUNDS = {"pore_nm": (0.9, 300.0), "carbon_g": (1.0, 20.0), "dye_mg_l": (1.0, 100.0)}


@dataclass(frozen=True)
class Filter:
    """What the page sets: the pores' width, nm, the charcoal, g, and the dye in the water that comes in, mg/L."""

    pore_nm: float = 1.0
    carbon_g: float = 6.0
    dye_mg_l: float = 10.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} is {low:g} to {high:g}")


def surface_m2_g(pore_nm: float) -> float:
    """``S = 2V/w``: cm³/nm are 1000 m²."""
    return 2 * PORES_CM3_G / pore_nm * 1000


def layer_mg_g(surface: float) -> float:
    """The dye on ``surface`` m² when it lies there one molecule thick without a gap, mg."""
    return surface * 1e18 / DYE_NM2 / AVOGADRO * DYE_G_MOL * 1000


@dataclass(frozen=True)
class FilterFigures:
    #: The surface of a gram and of all the charcoal, m²; the latter in football pitches.
    gram_m2: float
    area_m2: float
    pitches: float
    #: How thick the carbon between two pores is, nm.
    wall_nm: float
    #: The share of the wall that the dye covers when the filter has taken all it can from this water, and that dye, mg.
    cover: float
    full_mg: float
    #: The water that would bring just that much dye, and the water that comes out clean, L; the time it takes, days.
    full_l: float
    clean_l: float
    clean_days: float
    #: The share of the dye that comes through at the very start.
    leak: float


def _meet(x: float, y: float, equal: bool) -> float:
    """``J``: the chance that a Poisson count of mean ``x`` is below one of mean ``y``, or, if ``equal``, no larger."""
    of_x, of_y = math.exp(-x), math.exp(-y)
    below, total = 0.0, 0.0
    for k in range(int(max(x, y) + 10 * math.sqrt(max(x, y)) + 30)):
        if equal:
            below += of_x
        total += of_y * below
        if not equal:
            below += of_x
        of_x *= x / (k + 1)
        of_y *= y / (k + 1)
    return total


def _dye(filter_: Filter) -> tuple[float, float]:
    """``(N, r)``: the filter's strength, such that fresh charcoal lets ``e^-N`` of the dye through, and ``r = 1/(1 + Kc)``, the share of the wall that stays bare."""
    held = layer_mg_g(surface_m2_g(filter_.pore_nm)) * filter_.carbon_g
    return RATE_L_MG_MIN * held / FLOW_L_MIN, 1 / (1 + AFFINITY_L_MG * filter_.dye_mg_l)


def _state(strength: float, bare: float, filled: float, depth: float) -> tuple[float, float]:
    """Thomas's solution: the dye left in the water and the places taken at ``depth``, each as a share of its most, once
    ``filled`` times the water that would fill the filter has run through."""
    n, m = strength * depth, strength * filled
    ahead = _meet(bare * n, m, True)
    below = ahead + _meet(bare * m, n, False) * math.exp((1 - bare) * (n - m))
    return ahead / below, _meet(bare * n, m, False) / below


def _clean(strength: float, bare: float) -> float:
    """How far the filter is filled when the dye first comes through; naught if it does so from the start."""
    if math.exp(-strength) >= CLEAN_SHARE:
        return 0.0
    low, high = 0.0, 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _state(strength, bare, middle, 1.0)[0] < CLEAN_SHARE:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(filter_: Filter) -> FilterFigures:
    """The page's numbers."""
    gram = surface_m2_g(filter_.pore_nm)
    strength, bare = _dye(filter_)
    full = (1 - bare) * layer_mg_g(gram) * filter_.carbon_g
    full_l = full / filter_.dye_mg_l
    clean_l = full_l * _clean(strength, bare)
    return FilterFigures(
        gram_m2=gram,
        area_m2=gram * filter_.carbon_g,
        pitches=gram * filter_.carbon_g / PITCH_M2,
        wall_nm=filter_.pore_nm / (SOLID_G_CM3 * PORES_CM3_G),
        cover=1 - bare,
        full_mg=full,
        full_l=full_l,
        clean_l=clean_l,
        clean_days=clean_l / FLOW_L_MIN / 1440,
        leak=math.exp(-strength),
    )


def moment(filter_: Filter, filled: float, depth: float) -> tuple[float, float]:
    """The dye left in the water, as a share of what comes in, and the places taken, as a share of those the water can fill, at
    ``depth``, naught at the top of the charcoal and one at its foot, once ``filled`` times the filling water has run."""
    if not 0 <= filled <= SPAN:
        raise ValueError(f"filled is 0 to {SPAN:g}")
    if not 0 <= depth <= 1:
        raise ValueError("depth is 0 to 1")
    return _state(*_dye(filter_), filled, depth)
