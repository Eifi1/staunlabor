"""Water below zero, checked: the page's curve of waits between the two points it is taken from, and against the experiment
that was run at one temperature (Heneghan, Wilson and Haymet 2002, both read off their Figure 4); reckoned back to the steady
cooling from which the authors computed those curves, where the page freezes a degree too late; the least seed against a simulation of ice in water (Sanz and others 2013);
and, derived, the hill by the textbook's other formula and the ice after the tap by its heat balance.

The page's two anchors (4100 s at 4.8 K, 770 s at 5.6 K below zero) are read off the same figure, so ``middle`` checks the
curve's shape only. The constants are written out again, not taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import supercooled_water as engine

_CITE = (
    "A. F. Heneghan, P. W. Wilson, A. D. J. Haymet, “Heterogeneous nucleation of supercooled water, and the effect of an "
    "added catalyst”, Proc. Natl. Acad. Sci. USA 99 (2002) 9631–9634"
)
_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC124955/"
_CURVES = Source(
    cite=_CITE + ", caption of Figure 4",
    url=_URL,
    quote="The solid lines are the predicted survival curves extracted from the nucleation curve of Fig. 3 for fixed "
    "supercooled temperatures 4.8 K, 5.1 K, and 5.6 K, respectively.",
)
_HELD = Source(
    cite=_CITE,
    url=_URL,
    quote="cooling rapidly to 4.9 ± 0.1 K below the freezing point of pure water and waiting until the sample nucleates. "
    "The results of 248 repetitions of this experiment are plotted as the symbols in Fig. 4.",
)
_COOLED = Source(
    cite=_CITE,
    url=_URL,
    quote="Hence we recommend here that supercooling points be reported from the survival curve, and for our data these "
    "are 13.78 ± 1.4 K and 6.13 ± 1.3 K.",
)
_RATE = Source(
    cite=_CITE,
    url=_URL,
    quote="The temperature is decreased linearly by a feedback mechanism, in these experiments at the rate α = 1.08 K min−1.",
)
_SEED = Source(
    cite="E. Sanz, C. Vega, J. R. Espinosa, R. Caballero-Bernal, J. L. F. Abascal, C. Valeriani, “Homogeneous ice "
    "nucleation at moderate supercooling from molecular simulation”, J. Am. Chem. Soc. 135 (2013) 15008, as arXiv:1312.0822",
    url="https://arxiv.org/abs/1312.0822",
    quote="The size of the critical cluster varies from ∼8000 molecules (radius= 4 nm) at 15 K below melting to ∼600 "
    "molecules (radius= 1.7 nm) at 35 K below melting.",
)
_THEORY = Source(
    cite="Wikipedia, “Classical nucleation theory”, §Homogeneous nucleation",
    url="https://en.wikipedia.org/wiki/Classical_nucleation_theory",
    quote="ΔG∗ = 16πσ³/(3|Δg_v|²)",
)
_SURFACE = Source(
    cite=_CITE,
    url=_URL,
    quote="Using a standard value for the (assumed curvature-independent) ice/water surface free energy of 30 mJ m−2",
)
_FUSION = Source(
    cite="Wikipedia, “Properties of water”, §Heat capacity and heats of vaporization and fusion",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="The specific enthalpy of fusion (more commonly known as latent heat) of water is 333.55 kJ/kg at 0 °C",
)
_HEAT = Source(
    cite="Wikipedia, “Water (data page)”, liquid properties, heat capacity",
    url="https://en.wikipedia.org/wiki/Water_(data_page)",
    quote="75.97 J/(mol K) and 4.2176 J/(g·K) at 0 °C",
)

#: Read off Figure 4: the curve for 5.1 K at 4000 s, and the measured runs at 3600 s.
_LIQUID_51 = 0.139
_LIQUID_49 = 0.383
_COOLING_K_S = 1.08 / 60


def _figures(water: engine.Water, below_k: float) -> engine.Figures:
    return engine.figures(engine.Setup(water, below_k))


def _setting(water: str, below_k: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"water": water, "below_k": below_k}


def _half_frozen_k(water: engine.Water) -> float:
    """How far below zero half the runs are frozen when the water cools by 1.08 K a minute: the page's rate added up."""
    step, below, sum_ = 0.005, engine.BELOW_K[0], 0.0
    while sum_ < math.log(2):
        sum_ += _figures(water, below + step / 2).rate_s * step / _COOLING_K_S
        below += step
    return below


def _hill_by_hand(below_k: float) -> float:
    """``16πγ³/(3Δg²)`` over ``kT``, ``Δg = L·ρ·ΔT/T_m``."""
    gain = 333_550 * 916.7 * below_k / 273.15
    return 16 * math.pi * 0.03**3 / (3 * gain**2) / (1.380649e-23 * (273.15 - below_k))


CASES: tuple[Case, ...] = (
    Case(
        key="middle",
        unit="",
        expected=lambda: _LIQUID_51,
        measured=lambda: math.exp(-_figures("iodide", 5.1).rate_s * 4000),
        # A pixel of the figure is 0.003 of the runs, 2 %; the page is 3 % below.
        tolerance=0.05,
        sources=(_CURVES,),
        setting=_setting("iodide", 5.1),
    ),
    Case(
        key="held",
        unit="",
        expected=lambda: _LIQUID_49,
        measured=lambda: math.exp(-_figures("iodide", 4.9).rate_s * 3600),
        # The bath was known to ± 0.1 K: the page has 0.42 at 4.8 K and 0.24 at 5.0.
        tolerance=0.4,
        sources=(_HELD,),
        setting=_setting("iodide", 4.9),
    ),
    Case(
        key="cooled",
        unit="K",
        expected=lambda: 13.78,
        measured=lambda: _half_frozen_k("glass"),
        # The source gives ± 1.4 K, 10 %. The page is 1.1 K off, with silver iodide 1.6 K (the case's words say so).
        tolerance=0.1,
        sources=(_COOLED, _RATE),
        setting=_setting("glass", 13.8),
    ),
    Case(
        key="radius",
        unit="nm",
        expected=lambda: 4.0,
        measured=lambda: _figures("glass", 15.0).seed_nm,
        # The simulation's surface costs 29 ± 3 mJ/m² at 0 °C, 10 %; the radius is printed to one figure.
        tolerance=0.15,
        sources=(_SEED,),
        setting=_setting("glass", 15.0),
    ),
    Case(
        key="hill",
        unit="",
        expected=lambda: _hill_by_hand(8.0),
        measured=lambda: _figures("glass", 8.0).bare_kt,
        tolerance=1e-9,
        sources=(_THEORY, _SURFACE, _FUSION),
        derived=True,
        setting=_setting("glass", 8.0),
    ),
    Case(
        key="ice",
        unit="%",
        # x·L = c·ΔT.
        expected=lambda: 100 * 4.2176 * 8 / 333.55,
        measured=lambda: 100 * _figures("glass", 8.0).ice_share,
        tolerance=1e-9,
        sources=(_FUSION, _HEAT),
        derived=True,
        setting=_setting("glass", 8.0),
    ),
)
