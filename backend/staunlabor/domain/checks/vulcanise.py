"""Sulphur makes the tyre, checked: the great piece just past half a bridge a chain, against the random graph's
``4t − 2n``; its size at one bridge a chain, against the giant component's own equation; Wood's count of springy
sections at 19.2 bridges a molecule and his mass between two bridges at 33.5; the rise of stiffness he measured there;
and the limit of stretch for the average section Wikipedia gives, from its length straight and coiled (derived).

L. A. Wood's rubber was bridged with dicumyl peroxide, not sulphur: one bridge for each molecule of peroxide, so that
its bridges can be counted. The page's rubber has his mass, density and temperature. His measured rise is what came on
top of the 2.70 Mdyn/cm² (0.27 MPa) he found at the start of the net; the model has no such start, so only the rise is
compared, and it is 6.7 % steeper than his count, as he says himself.

There is no route: the page draws the browser port (``simulate/vulcanise.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rubber_crosslinks as engine

_URL_WOOD = "https://pmc.ncbi.nlm.nih.gov/articles/PMC5293352/"
_CITE_WOOD = (
    "L. A. Wood, “Modulus of Natural Rubber Cross-Linked by Dicumyl Peroxide. III”, J. Res. Natl. Bur. Stand. 80A, 451 "
    "(1976), doi:10.6028/jres.080A.051"
)
_URL_GIANT = "https://en.wikipedia.org/wiki/Giant_component"
_CITE_GIANT = "Wikipedia, “Giant component”, §Giant component in Erdős–Rényi model"
_URL_ELASTIC = "https://en.wikipedia.org/wiki/Rubber_elasticity"

_GROWS = Source(
    cite=_CITE_GIANT,
    url=_URL_GIANT,
    quote="it is not until approximately n/2 edges have been added that the graph contains a large component, and soon "
    "after that the component becomes giant. More precisely, when t edges have been added, for values of t close to but "
    "larger than n/2, the size of the giant component is approximately 4t − 2n.",
)
_SIZE = Source(
    cite=_CITE_GIANT,
    url=_URL_GIANT,
    quote="Above p_c there exists a giant component (largest cluster) of size, P_inf. P_inf fulfills, "
    "P_inf = p(1 − exp(−⟨k⟩P_inf)).",
)
_TABLE_1 = Source(
    cite=f"{_CITE_WOOD}, §2.2, table 1",
    url=_URL_WOOD,
    quote="fp phr / X/N added crosslinks per molecule / … / Mc chem mol wt between added cross-links g mol⁻¹ … "
    "3 / 19.2 / … / 5,030 … 5 / 33.5 / … / 2,890",
)
_TABLE_2 = Source(
    cite=f"{_CITE_WOOD}, §2.3, table 2",
    url=_URL_WOOD,
    quote="fp Phr / (2 X/N) – 2 effective sub-chains per molecule … 3 / 36.4",
)
_COUNT = Source(
    cite=f"{_CITE_WOOD}, §2.2",
    url=_URL_WOOD,
    quote="X/N = (M/100 M_d)(f p − f_w) = 7.14 (f p − 0.31).",
)
_RISE = Source(
    cite=f"{_CITE_WOOD}, caption of figure 2",
    url=_URL_WOOD,
    quote="Continuous line represents the entropy component G – G* = 1.766 (fp − 0.45), obtained from eq (2.3.2) at "
    "298.15 K.",
)
_STEEPER = Source(
    cite=f"{_CITE_WOOD}, §2.3",
    url=_URL_WOOD,
    quote="The positive ordinate values are 6.7 percent higher than those given by eq (2.3.1). The discrepancy arises "
    "from the 6.7 percent difference in the observed and predicted values of the constant S already mentioned in Part "
    "II and tentatively ascribed to the effect of entanglements.",
)
_SECTION = Source(
    cite="Wikipedia, “Rubber elasticity”",
    url=_URL_ELASTIC,
    quote="For the common experimental cross-link density of 4×10¹⁹ cm⁻³, an average chain contains about 116 isoprene "
    "units (52 Kuhn lengths) and has a contour length of about 50 nm.",
)
_LINK = Source(
    cite="Wikipedia, “Rubber elasticity”, caption of figure 3",
    url=_URL_ELASTIC,
    quote="Probability density for an average network chain vs. end-to-end distance in units of mean cross-link node "
    "spacing (2.9 nm); n= 52, b= 0.96 nm.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_PAGE = engine.Rubber()
_MASS = 193.0
#: 1000 · 193 / 68.12 units a chain, 116 of them from bridge to bridge.
_AT_116 = 1000 * _MASS / 68.12 / (2 * 116)


def _with(bridges: float) -> engine.RubberFigures:
    return engine.figures(engine.Rubber(bridges=bridges))


def _giant(ends: float) -> float:
    """The source's ``P = 1 − exp(−⟨k⟩P)`` by putting P in again and again."""
    p = 1.0
    for _ in range(400):
        p = 1 - math.exp(-ends * p)
    return p


def _limit(rubber: engine.RubberFigures) -> float:
    assert rubber.limit is not None
    return rubber.limit


def _units(rubber: engine.RubberFigures) -> float:
    assert rubber.units is not None
    return rubber.units


def _setting(bridges: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's rubber with so many bridges."""
    return {"bridges": bridges, "mass_kg_mol": _MASS, "atoms": _PAGE.atoms}


CASES: tuple[Case, ...] = (
    Case(
        key="start",
        unit="",
        # t = 0.51 n: 4t − 2n = 0.04 n; the full equation gives 0.0390.
        expected=lambda: 4 * 0.51 - 2,
        measured=lambda: _with(0.51).share,
        # The source's own word is "approximately", for t close to n/2: 2.6 % off here.
        tolerance=0.03,
        sources=(_GROWS,),
        setting=_setting(0.51),
    ),
    Case(
        key="one_each",
        unit="",
        # One bridge a chain has two ends: ⟨k⟩ = 2, p = 1, P = 0.7968.
        expected=lambda: _giant(2.0),
        measured=lambda: _with(1.0).share,
        # The same root found by another way.
        tolerance=1e-9,
        sources=(_SIZE,),
        setting=_setting(1.0),
    ),
    Case(
        key="sections",
        unit="",
        # Wood's table: 2 · 19.2 − 2 = 36.4 springy sections a molecule; the page has two for each loop.
        expected=lambda: 36.4,
        measured=lambda: 2 * _with(19.2).loops,
        # At 19.2 bridges all chains hang together, and both counts are the same.
        tolerance=1e-6,
        sources=(_TABLE_2, _TABLE_1),
        setting=_setting(19.2),
    ),
    Case(
        key="between",
        unit="g/mol",
        expected=lambda: 2890.0,
        measured=lambda: _units(_with(33.5)) * 68.12,
        # Wood's 33.5 and 2,890 are rounded: 0.3 % off.
        tolerance=0.005,
        sources=(_TABLE_1, _COUNT),
        setting=_setting(33.5),
    ),
    Case(
        key="stiffness",
        unit="Pa",
        # 1.766 · (5 − 0.45) = 8.035 Mdyn/cm² = 0.8035 MPa, at 5 phr, which are 33.5 bridges a molecule.
        expected=lambda: 1.766 * (5 - 0.45) * 1e5,
        measured=lambda: _with(33.5).stiffness_pa,
        # The measured line is 6.7 % steeper than the count: 6.2 % of the measured value.
        tolerance=0.07,
        sources=(_RISE, _TABLE_1, _STEEPER),
        setting=_setting(33.5),
    ),
    Case(
        key="limit",
        unit="",
        # 50 nm straight, 0.96 nm · √52 = 6.92 nm across as a coil: 7.22 times.
        expected=lambda: 50 / (0.96 * math.sqrt(52)),
        measured=lambda: _limit(_with(_AT_116)),
        # The source rounds 116/2.2 = 52.7 links to 52, and the length to 50 nm.
        tolerance=0.01,
        sources=(_SECTION, _LINK),
        derived=True,
        setting=_setting(_AT_116),
    ),
)
