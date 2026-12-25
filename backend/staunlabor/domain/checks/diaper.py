"""The gel in the glass, checked: three strengths of salt at which its nets were not fitted, against the course L. Arens and
his colleagues measured; how much salt a gel keeps out, against their measurement; and two sums by hand, the push of the ions
in pure water and the least powder for a glass.

All sources were read on 2026-12-25. Each net's two numbers come from two weighings, in deionised water and in 10 g of salt a
litre; only ``least`` goes back to one of them, and says so. The course is the paper's own fitted line through its points (figure 6), not the
points. The quarter of the charges that count was fitted by the paper to all its gels' salt, so ``kept_out`` is no blind test.

There is no time loop: the page draws the browser port (``simulate/diaper.ts``), held to this engine by ``simulate/cases``;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import swelling_gel as engine

_ARENS = (
    "L. Arens, D. Barther, J. Landsgesell, C. Holm and M. Wilhelm, “Poly(sodium acrylate) hydrogels: synthesis of various "
    "network architectures, local molecular dynamics, salt partitioning, desalination and simulation”, Soft Matter 15 "
    "(2019) 9949, doi:10.1039/c9sm01468c"
)
_URL_ARENS = "https://publikationen.bibliothek.kit.edu/1000105329/56344310"

_LOOSE = Source(
    cite=f"{_ARENS}, figure 6",
    url=_URL_ARENS,
    quote="The salt dependency on Qeq is shown for the different SN hydrogels in Fig. 6 and can be well described using power "
    "law fits of the form Qeq = A × c0(NaCl)^b. … y=22*x^-0.43",
)
_MEDIUM = Source(cite=f"{_ARENS}, figure 6", url=_URL_ARENS, quote="y=12*x^-0.39")
_TIGHT = Source(cite=f"{_ARENS}, figure 6", url=_URL_ARENS, quote="y=7.7*x^-0.24")
_SALTED = Source(
    cite=f"{_ARENS}, §3.1",
    url=_URL_ARENS,
    quote="The higher salinity reduces the driving force for swelling, as the osmotic pressure difference between the "
    "hydrogel and the surrounding solution decreases.",
)
_LINKED = Source(
    cite=f"{_ARENS}, §3.1",
    url=_URL_ARENS,
    quote="The water absorbency decreases monotonically with an increasing DC, since a higher crosslinking density leads to "
    "more constraints in the network and smaller pores of the hydrogel.",
)
_REJECTED = Source(
    cite=f"{_ARENS}, table 3 and §2.3.2",
    url=_URL_ARENS,
    quote="The salt rejection (SR) at a defined volume ratio of Vsupernatant = Vgel … SN-DC5 22.4 ± 1.7 11.8 ± 0.1 23.2 ± 0.9",
)
_CHARGE = Source(
    cite=f"{_ARENS}, abstract",
    url=_URL_ARENS,
    quote="The data are compared with an idealized mean-field Donnan model, which fit the experimental findings only under "
    "the assumption of a drastically reduced effective charge density of feff ≈ 25 mol% independent of the hydrogel used.",
)
_WEIGHED = Source(
    cite=f"{_ARENS}, table 3 (the degree of swelling in deionised water and in 1 wt% NaCl, g/g)",
    url=_URL_ARENS,
    quote="SN-DC03 372.6 ± 10.7 50.8 ± 0.7",
)
_PURDUE = Source(
    cite="Purdue University, Chemical Education, “Demonstration Sheet 25.5: Superabsorbent Materials”",
    url="https://chemed.chem.purdue.edu/genchem/demosheets/25.5.html",
    quote="If NaCl is added to the first beaker's resulting gel, water leaves the polymer network. … This polymer can absorb "
    "800 times its own weight of distilled water, 300 times its own weight in tap water, but only 60 times its own weight in "
    "urine (~0.9% NaCl).",
)
_TEMPLE = Source(
    cite="Temple University, chemistry demonstrations, “Osmosis & Colligative Properties”",
    url="https://sites.temple.edu/chemdemo/2024/10/24/osmosis-colligative-properties/",
    quote="Take a few scoops of sodium polyacrylate into the bottom of a beaker and add water. Control the ratio to create a "
    "gel within seconds, allowing the beaker to be turned upside down.",
)
_IONIC = Source(
    cite="E. Fennell, J. Kamphus and J. M. Huyghe, “The Importance of the Mixing Energy in Ionized Superabsorbent Polymer "
    "Swelling Models”, Polymers 12 (2020) 609, doi:10.3390/polym12030609, figure 1",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC7182907/",
    quote="Ionic Energy: osmotic pressure gradient resulting from the molar concentration difference between the sodium "
    "counterions inside the gel and the ionic composition of the external solution.",
)
_FIBRE = Source(
    cite="Wikipedia, “Superabsorbent polymer”, §History",
    url="https://en.wikipedia.org/wiki/Superabsorbent_polymer",
    quote="The water-absorbing capacity of these types of materials is only up to eleven times their weight and most of it is "
    "lost under moderate pressure.",
)


def _setting(gel: str, powder_g: float, water_ml: float, salt_g_l: float) -> dict[str, float | str]:
    return {"gel": gel, "powder_g": powder_g, "water_ml": water_ml, "salt_g_l": salt_g_l}


def _figures(gel: str, powder_g: float, water_ml: float, salt_g_l: float) -> engine.GlassFigures:
    return engine.figures(engine.Glass(gel, powder_g, water_ml, salt_g_l))


#: The paper's recipe for as much gel as free water, 400/(2·Q + 1) g for 400 g of salt water, halved for the glass.
_EQUAL_G = 200 / (2 * 11.8 + 1)

CASES: tuple[Case, ...] = (
    Case(
        key="sea",
        unit="g/g",
        # 22·0.6^(−0.43) = 27.4 at 35 g/L.
        expected=lambda: 22 * 0.6**-0.43,
        measured=lambda: _figures("loose", 0.2, 300.0, 35.0).per_gram,
        # The model is a tenth above the measured course: a net known from two weighings, all ions ideal.
        tolerance=0.12,
        sources=(_LOOSE, _SALTED),
        setting=_setting("loose", 0.2, 300.0, 35.0),
    ),
    Case(
        key="thin",
        unit="g/g",
        # 12·0.017^(−0.39) = 58.8 at 1 g/L.
        expected=lambda: 12 * 0.017**-0.39,
        measured=lambda: _figures("medium", 0.2, 300.0, 1.0).per_gram,
        # As above; the gel keeps salt out, so the water outside is a little saltier than in the paper's plenty.
        tolerance=0.1,
        sources=(_MEDIUM, _SALTED),
        setting=_setting("medium", 0.2, 300.0, 1.0),
    ),
    Case(
        key="tight",
        unit="g/g",
        # 7.7·0.05^(−0.24) = 15.8 at 3 g/L.
        expected=lambda: 7.7 * 0.05**-0.24,
        measured=lambda: _figures("tight", 0.2, 300.0, 3.0).per_gram,
        # As above.
        tolerance=0.08,
        sources=(_TIGHT, _LINKED),
        setting=_setting("tight", 0.2, 300.0, 3.0),
    ),
    Case(
        key="kept_out",
        unit="%",
        expected=lambda: 23.2,
        measured=lambda: 10 * (_figures("tight", _EQUAL_G, 200.0, 10.0).outside_g_l - 10),
        # The paper's own uncertainty, 0.9 of 23.2.
        tolerance=0.039,
        sources=(_REJECTED, _CHARGE),
        setting=_setting("tight", _EQUAL_G, 200.0, 10.0),
    ),
    Case(
        key="ions",
        unit="kPa",
        # 2 g/94 g/mol in 0.2 L, a quarter of it: 0.0266 mol/L; times 8.314 J/(mol·K) · 298.15 K = 65.9 kPa.
        expected=lambda: 0.25 * (2 / 94) / 0.2 * 8.314462618 * 298.15,
        measured=lambda: _figures("loose", 2.0, 200.0, 0.0).ion_kpa,
        tolerance=1e-9,
        sources=(_IONIC, _CHARGE),
        derived=True,
        setting=_setting("loose", 2.0, 200.0, 0.0),
    ),
    Case(
        key="least",
        unit="g",
        # 200 g of water at 372.6 g a gram: 0.537 g.
        expected=lambda: 200 / 372.6,
        measured=lambda: _figures("loose", 0.54, 200.0, 0.0).least_g,
        tolerance=1e-9,
        sources=(_WEIGHED, _TEMPLE, _PURDUE, _FIBRE),
        derived=True,
        setting=_setting("loose", 0.54, 200.0, 0.0),
    ),
)
