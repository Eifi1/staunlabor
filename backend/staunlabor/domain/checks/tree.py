"""How the water gets up the tree, checked: what a pore of 10 nm in a leaf's wall
bears, against Venturas, Sperry and Hacke's 14.5 MPa; the pull of ten metres of
hanging water, against their −0.099 MPa; the pull that grows with height while
the leaves are shut, against G. W. Koch's slope over ten redwoods; the width of
a redwood's tubes at its foot, against Williams and others' 59.8 µm; the pull at
45 m at midday, against six of Koch's twigs; and the height at which a redwood's
threads begin to tear, against the tallest tree alive.

**What is fitted and what is not.** The page's noon is fitted to Koch's midday
readings at the top, 108 to 111 m, so no case checks it there; the case ``noon``
asks the same model 65 m lower down, to which it was not fitted. The case
``limit`` stands on the fitted noon, on the soil's 3 bar and on the threshold of
19 bar: that it comes within a metre is partly luck, and its tolerance is what
one bar more or less makes, ten metres.

Koch, Sillett, Jennings and Davis (*Nature* 428, 2004, 851) was read as an
abstract and by the caption of its figure 1 only; the readings used here are
those of the diagram in Koch's own lecture (the place of every mark taken from
the PDF, a few hundredths of a MPa). Their 122 to 130 m come from how leaves
change with height, not from tearing threads, so they are quoted and no case is
held to them.

There is no time loop: the page draws the browser port (``simulate/tree.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are the
sources' numbers and formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sap_ascent as engine

_CITE_VENTURAS = (
    "M. D. Venturas, J. S. Sperry, U. G. Hacke, “Plant xylem hydraulics: What we understand, current research, and "
    "future challenges”, J. Integr. Plant Biol. 59 (2017), 356–389"
)
_URL_VENTURAS = "https://sperry.biology.utah.edu/publications/Venturas_et_al_2017_JIPB.pdf"
_CITE_KOCH = "G. W. Koch, lecture 7 of BIO 426 “Plant Physiology”, Northern Arizona University, 3 February 2006"
_URL_KOCH = "https://jan.ucc.nau.edu/gwk/Bio4262006/Lecture7Feb3,2006.pdf"
_CITE_WILLIAMS = (
    "C. B. Williams, T. Anfodillo, A. Crivellaro, M. Lazzarin, T. E. Dawson, G. W. Koch, “Axial variation of xylem "
    "conduits in the Earth’s tallest trees”, Trees 33 (2019), 1299–1311"
)
_URL_WILLIAMS = "https://ecoss.nau.edu/wp-content/uploads/2019/06/Williams-et-al.-2019-Trees.pdf"

_PORE = Source(
    cite=f"{_CITE_VENTURAS}, 359",
    url=_URL_VENTURAS,
    quote="As at 20 °C water Γ is 0.07275 N m⁻¹ (Vargaftik et al. 1983), if we considered a θ = 60 degrees, typical "
    "cell wall pores can generate a Pmin of −14.5 to −145.5 MPa (for 10 and 1 nm, respectively).",
)
_BOILS = Source(
    cite=f"{_CITE_VENTURAS}, 360",
    url=_URL_VENTURAS,
    quote="Water at 20 °C boils at an absolute pressure of 2.3 kPa (Haynes 2014). Thus, relative to an atmospheric "
    "pressure of 101.3 kPa water should boil at −99 kPa … Even in wet soil and with no transpiration, this negative "
    "pressure is induced by the gravity itself at 10 m in a tall tree",
)
_SLOPE = Source(
    cite=f"{_CITE_KOCH}, “Xylem pressure decreases with height …”",
    url=_URL_KOCH,
    quote="Xylem pressure decreases with height as predicted by the cohesion-tension model. Gravity rules! "
    "slope = -0.0096 ± 0.0007 MPa m-1 R2 ≥ 0.97, p < 0.0001",
)
_MIDDAY = Source(
    cite=f"{_CITE_KOCH}, the same diagram, read off",
    url=_URL_KOCH,
    quote="height above ground (m) … dry season predawn XPP (MPa) … dry season midday XPP (MPa) … Slope expected due "
    "to gravity",
)
_CAPTION = Source(
    cite="G. W. Koch, S. C. Sillett, G. M. Jennings, S. D. Davis, “The limits to tree height”, Nature 428 (2004), "
    "851–854, the caption of figure 1",
    url="https://doi.org/10.5281/zenodo.1401034",
    quote="Xylem pressure of small branches measured at predawn (upper group) and midday (lower group) during "
    "September and October 2000. The upper line is the expected gravitational pressure gradient with the same "
    "y-intercept as the average of the 5 trees.",
)
_WIDTH = Source(
    cite=f"{_CITE_WILLIAMS}, Results",
    url=_URL_WILLIAMS,
    quote="Extrapolating Dh to tree base positions (Dh-base) yielded larger values for Sequoia than Sequoiadendron, "
    "averaging 59.8 and 47.1 µm, respectively, while Eucalyptus averaged 266.9 µm.",
)
_THRESHOLD = Source(
    cite=f"{_CITE_KOCH}, the slide on cavitation",
    url=_URL_KOCH,
    quote="Redwood cavitation threshold ≈ -1.9MPa",
)
_DOMEC = Source(
    cite="J.-C. Domec, B. Lachenbruch, F. C. Meinzer, D. R. Woodruff, J. M. Warren, K. A. McCulloh, “Maximum height "
    "in a conifer is associated with conflicting requirements for xylem design”, PNAS 105 (2008), 12069–12074",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2575339/",
    quote="coast redwood also exhibits highly conservative regulation of xylem tension near its embolism threshold of "
    "−1.9 to −2.0 MPa",
)
_HYPERION = Source(
    cite="Wikipedia, “Hyperion (tree)”",
    url="https://en.wikipedia.org/wiki/Hyperion_(tree)",
    quote="Hyperion is a coast redwood (Sequoia sempervirens) tree in California, which is the world's tallest known "
    "living tree, measured at 116.22 m (381.3 ft) tall in 2026.",
)

#: The sources' numbers, written out again by hand, not taken from the engine; 1 MPa is 10 bar.
_SURFACE = 0.07275
_BOIL_BAR = 0.99
_SLOPE_BAR_M = 0.096
_SLOPE_ERROR = 0.007
#: The four redwoods behind the 59.8 µm: 104.8, 104.6, 101.1 and 99.3 m tall (their table 1).
_FOUR_M = (104.8 + 104.6 + 101.1 + 99.3) / 4
_FOUR_UM = 59.8
#: The midday readings at 45 m, read off Koch's diagram, in bar.
_AT_45 = (13.6, 13.0, 11.2, 9.8, 9.3, 9.1)
_HYPERION_M = 116.22


def _mean(values: tuple[float, ...]) -> float:
    return sum(values) / len(values)


def _scatter(values: tuple[float, ...]) -> float:
    """The readings' standard deviation as a share of their mean."""
    mean = _mean(values)
    return math.sqrt(sum((v - mean) ** 2 for v in values) / (len(values) - 1)) / mean


def _of(**values: float) -> engine.TreeFigures:
    return engine.figures(engine.Tree(**values))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's tree and what the case changes."""
    out: dict[str, float | str] = {
        "height_m": 110.0,
        "evaporation": 1.0,
        "soil_bar": 3.0,
        "tip_um": 5.62,
        "pore_nm": 10.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="pore",
        unit="bar",
        # 4 · 0.07275 N/m · cos 60° / 10 nm = 14.55 MPa: the source's 14.5.
        expected=lambda: 4 * _SURFACE * 0.5 / 10e-9 / 1e5,
        measured=lambda: _of().hold_bar,
        # The same product by another hand: rounding only.
        tolerance=1e-9,
        sources=(_PORE,),
        setting=_setting(),
    ),
    Case(
        key="ten_metres",
        unit="bar",
        expected=lambda: _BOIL_BAR,
        measured=lambda: _of(height_m=10.0, evaporation=0.0, soil_bar=0.0).top_bar,
        # The source rounds the height to 10 m; it is 10.1 m, and 1 % of the pull.
        tolerance=0.01,
        sources=(_BOILS,),
        setting=_setting(height_m=10.0, evaporation=0.0, soil_bar=0.0),
    ),
    Case(
        key="predawn",
        unit="bar/m",
        expected=lambda: _SLOPE_BAR_M,
        measured=lambda: (_of(evaporation=0.0).top_bar - 3.0) / 110.0,
        # The slope's own error, ± 0.0007 MPa a metre.
        tolerance=_SLOPE_ERROR / _SLOPE_BAR_M,
        sources=(_SLOPE, _CAPTION),
        setting=_setting(evaporation=0.0),
    ),
    Case(
        key="foot",
        unit="µm",
        expected=lambda: _FOUR_UM,
        measured=lambda: _of(height_m=_FOUR_M).base_um,
        # One line through all four trees' 78 places against each tree's own, carried on to
        # its foot; the line's α is known to −12 and +14 % (4.92 to 6.43 µm).
        tolerance=0.12,
        sources=(_WIDTH,),
        setting=_setting(height_m=_FOUR_M),
    ),
    Case(
        key="noon",
        unit="bar",
        expected=lambda: _mean(_AT_45),
        measured=lambda: _of(height_m=45.0).top_bar,
        # The six twigs scatter by 1.9 bar about their mean.
        tolerance=_scatter(_AT_45),
        sources=(_MIDDAY, _CAPTION),
        setting=_setting(height_m=45.0),
    ),
    Case(
        key="limit",
        unit="m",
        expected=lambda: _HYPERION_M,
        measured=lambda: _of().limit_m or 0.0,
        # One bar, the threshold's own spread (19 to 20 bar), is ten metres of water.
        tolerance=1 / 0.0981 / _HYPERION_M,
        sources=(_THRESHOLD, _DOMEC, _HYPERION),
        setting=_setting(height_m=116.0),
    ),
)
