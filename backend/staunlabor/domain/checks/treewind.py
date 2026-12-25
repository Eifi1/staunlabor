"""The tree in the wind, checked: how the push on a pine's crown grows with the wind, against the Vogel exponent of a pine
in a wind tunnel (sourced); what a trunk bears and what the roots hold, against ForestGALES' two formulas (derived); the
folded crown's share of the stiff one's load at 25 m/s; and the wind a stiff and a yielding spruce stand (all derived).

The derived cases work the crown, the stem and the drag out again by hand from ForestGALES' numbers, not from the
engine's table. ``stiff`` and ``gives`` stand on the Sitka spruce's drag, which ForestGALES' data file has for the
Norway spruce too. ``uproot``, ``stiff`` and ``gives`` hold for a tree whose roots are the weaker.

There is no route: the page draws the browser port (``simulate/treewind.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's own figure.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tree_in_wind as engine

_CITE_MANUAL = "Forest Research, “ForestGALES 2.5: a wind risk model”, user manual, technical appendix"
_URL_MANUAL = "https://cdn.forestresearch.gov.uk/2022/02/forestgales_2.5_user_manual.pdf"
_CITE_FGR = "T. Locatelli, S. Hale, B. Nicoll and B. Gardiner, “fgr: R version of the ForestGALES wind risk model”"
_URL_FGR = "https://github.com/tom-locatelli/fgr"

_VOGEL = Source(
    cite="F. P. Gosselin, “Mechanics of a plant in fluid flow”, arXiv:1905.08055 (2019; Journal of Experimental Botany), "
    "table 1",
    url="https://arxiv.org/abs/1905.08055",
    quote="Pinus sylvestris, 5 m high 8 − 19 m/s −0.72 Mayhead (1973)",
)
_DRAG = Source(
    cite=f"{_CITE_MANUAL}, equation 12",
    url=_URL_MANUAL,
    quote="C = 2.35 and n = 0.51 for Sitka spruce and C = 3.07 and n = 0.75 for Scots pine with a maximum value of drag "
    "coefficient set at u = 10 m s–1 and a minimum value at u = 25 m s–1.",
)
_SHRINKS = Source(
    cite="M. Rudnicki, S. J. Mitchell and M. D. Novak, “Wind tunnel measurements of crown streamlining and drag "
    "relationships for three conifer species”, Canadian Journal of Forest Research 34 (2004), abstract",
    url="https://doi.org/10.1139/x03-233",
    quote="At 20 m/s, streamlining reduced the frontal area by 54% for redcedar, 39% for hemlock, and 36% for lodgepole "
    "pine.",
)
_MOMENTS = Source(
    cite=f"{_CITE_MANUAL}, equations 1 and 2",
    url=_URL_MANUAL,
    quote="The critical turning moments for overturning and breaking of a tree can be derived using the formula in "
    "Gardiner et al. (2000)",
)
_ANCHOR = Source(
    cite=f"{_CITE_MANUAL}, equations 1 and 2",
    url=_URL_MANUAL,
    quote="Creg (Nm kg-1) is an anchorage coefficient obtained from tree pulling experiments, and is a function of "
    "species, soil type and rooting depth.",
)
_EVEN = Source(
    cite=f"{_CITE_FGR}, vignette “Critical Resistive Moments”",
    url=f"{_URL_FGR}/blob/master/vignettes/Critical_Resistive_Moments.Rmd",
    quote="The resistance of a tree to stem breakage is based on the assumption that the wind-induced stress in the outer "
    "fibres of the tree stem remains constant between the base of the canopy and the stem base",
)
_LEANS = Source(
    cite=f"{_CITE_FGR}, vignette “Deflection Loading Factor”",
    url=f"{_URL_FGR}/blob/master/vignettes/Deflection_Loading_Factor.Rmd",
    quote="Hale et al. (2015) showed that DLF was a fairly constant value of 1.136.",
)


def _figures(**change: float | str) -> engine.TreeFigures:
    return engine.figures(engine.Tree(**change))  # type: ignore[arg-type]


def _setting(**change: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pine of the start and what the case changes."""
    start: dict[str, float | str] = {"species": "pine", "roots": "shallow", "height_m": 25.0, "diameter_cm": 30.0}
    return {**start, "wind_ms": 15.0, **change}


def _growth() -> float:
    """The power of the wind the push grows with between 12 and 18 m/s, less the 2 of a stiff thing."""
    pushes = [_figures(wind_ms=wind).push_n for wind in (12.0, 18.0)]
    return math.log(pushes[1] / pushes[0]) / math.log(18.0 / 12.0) - 2


#: The spruce of 25 m and 30 cm by hand: its crown, m, what its roots hold, N m, and the stiff crown's load over u².
_DEPTH = 0.4206 + 0.4368 * 25
_AREA = (0.8524 + 0.115 * 30) * _DEPTH / 2
_HOLDS = 126.0 * 850 * 6.8e-5 * 30**1.827421 * 25**0.981362
_STIFF = 1.136 * 0.5 * 1.2226 * 2.35 * 10**-0.51 * _AREA * (25 - _DEPTH / 2)
#: The middle of the pine's crown, m above the ground.
_LEVER = 25 - (1.3424 + 0.3156 * 25) / 2

CASES: tuple[Case, ...] = (
    Case(
        key="vogel",
        unit="",
        expected=lambda: -0.72,
        measured=_growth,
        # Two fits to the same tunnel's pines: the review rounds its own, ForestGALES' −0.75 is 4 % off it.
        tolerance=0.05,
        sources=(_VOGEL, _DRAG, _SHRINKS),
        setting=_setting(wind_ms=18.0),
    ),
    Case(
        key="half",
        unit="",
        # The wind is 2.5 times the 10 m/s at which the crown begins to fold: 2.5^(−0.75) = 0.503.
        expected=lambda: 2.5**-0.75,
        measured=lambda: _figures(wind_ms=25.0).load_nm / _figures(wind_ms=25.0).stiff_load_nm,
        # The same power by another hand.
        tolerance=1e-9,
        sources=(_DRAG,),
        derived=True,
        setting=_setting(wind_ms=25.0),
    ),
    Case(
        key="snap",
        unit="N m",
        # π/32 · 0.85 · 46 MPa · (0.3 m)³ = 103.6 kN m at breast height, times 20.38/19.08 at the foot: 110.7 kN m.
        expected=lambda: math.pi / 32 * 0.85 * 46e6 * 0.3**3 * _LEVER / (_LEVER - 1.3),
        measured=lambda: _figures().snap_nm,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_MOMENTS, _EVEN),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="uproot",
        unit="N m",
        # 140.1 N m/kg · 850 kg/m³ · 0.720 m³ = 85.8 kN m.
        expected=lambda: 140.1 * 850 * 8.6e-5 * 30**1.634205 * 25**1.079539,
        measured=lambda: _figures().uproot_nm,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_MOMENTS, _ANCHOR),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="stiff",
        unit="m/s",
        # What the roots hold over the load at 1 m/s, and its square root: 19.0 m/s.
        expected=lambda: math.sqrt(_HOLDS / _STIFF),
        measured=lambda: _figures(species="spruce").stiff_stands_ms,
        # The same root by another hand.
        tolerance=1e-9,
        sources=(_MOMENTS, _DRAG, _LEANS),
        derived=True,
        setting=_setting(species="spruce", wind_ms=19.0),
    ),
    Case(
        key="gives",
        unit="m/s",
        # The load grows as u^1.49 from 10 m/s on: 10 · 1.8995^(2/1.49) = 23.7 m/s.
        expected=lambda: 10 * (math.sqrt(_HOLDS / _STIFF) / 10) ** (2 / 1.49),
        measured=lambda: _figures(species="spruce").stands_ms,
        # The same power by another hand.
        tolerance=1e-9,
        sources=(_MOMENTS, _DRAG, _LEANS),
        derived=True,
        setting=_setting(species="spruce", wind_ms=23.0),
    ),
)
