"""The grain in the brine, checked: how salty a brine in a glass capillary gets before the first crystal
(Desarnaud et al. 2014, more than a hundred experiments); the critical radius with the activity as measured
(Cedeno et al. 2023), not the page's power law; the hill's height by the textbook's other formula; the pairs of
ions in a critical grain by rock salt's lattice; and the salt that comes out, by the solubility table.

The first is measured, but the model is set at S = 1.6 by a rate from the same work, so it checks only that
the steep curve stays within the source's ± 0.2 for a tube and an hour. The other four are derived from the sources' formulas and numbers: no source read states
the page's values themselves. The constants are written out again, not taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import supersaturation as engine

_CAPILLARIES = Source(
    cite="J. Desarnaud, H. Derluyn, J. Carmeliet, D. Bonn, N. Shahidzadeh, “Metastability limit for the nucleation of "
    "NaCl crystals in confinement”, J. Phys. Chem. Lett. 5 (2014) 890–895, as arXiv:1401.7761",
    url="https://arxiv.org/abs/1401.7761",
    quote="From more than 100 experiments, a limit of supersolubility, of S~1.6 ± 0.2 is found.",
)
_RATE = Source(
    cite="J. Desarnaud et al., as above, on classical nucleation theory",
    url="https://arxiv.org/abs/1401.7761",
    quote="At S~1.6 the rate of the nucleation of sodium chloride is found to be 0.004 m-3s-1",
)
_TENSION = Source(
    cite="J. Desarnaud et al., as above, on the surface",
    url="https://arxiv.org/abs/1401.7761",
    quote="𝜸 is the interfacial tension of the NaCl crystal with the solution (lc 0.08 N.m-1",
)
_ACTIVITY = Source(
    cite="R. Cedeno, R. Grossier, N. Candoni, N. Levernier, A. Flood, S. Veesler, “CNT effective interfacial energy and "
    "pre-exponential kinetic factor from measured NaCl crystal nucleation time distributions in contracting "
    "microdroplets”, arXiv:2301.11088 (2023), supplement S3",
    url="https://arxiv.org/abs/2301.11088",
    quote="The data is fitted with a general logistic function y = a/(1+exp(-b(x-c)) resulting in a = 2.1889, b=2.147, "
    "c=1.241 with R2 = 0.995.",
)
_PAIRS = Source(
    cite="R. Cedeno et al., as above, supplement S1",
    url="https://arxiv.org/abs/2301.11088",
    quote="number density of formula units in the solid ρs (2.27 × 1028 m-3 for NaCl)",
)
_THEORY = Source(
    cite="Wikipedia, “Classical nucleation theory”, §Homogeneous nucleation",
    url="https://en.wikipedia.org/wiki/Classical_nucleation_theory",
    quote="Addition of new molecules to nuclei larger than this critical radius, rc, decreases the free energy, so these "
    "nuclei are more probable. … ΔG∗=16πσ³/(3|Δgv|²)",
)
_LATTICE = Source(
    cite="Wikipedia, “Sodium chloride”, infobox, lattice constant",
    url="https://en.wikipedia.org/wiki/Sodium_chloride",
    quote="a = 564.02 pm",
)
_SOLUBILITY = Source(
    cite="Wikipedia, “Solubility table”, sodium chloride, 0, 10 and 20 °C, in g per 100 ml of water",
    url="https://en.wikipedia.org/wiki/Solubility_table",
    quote="35.65 … 35.72 … 35.89",
)

#: The sources' numbers and the constants, written out again.
_KT = 1.380649e-23 * 298.15
_GAMMA = 0.08
_RHO = 2.27e28


def _figures(times: float, seed_nm: float = 2.0, water_ml: float = 1000.0) -> engine.CrystalFigures:
    return engine.figures(engine.Setup(times, seed_nm, water_ml))


def _setting(times: float, seed_nm: float = 2.0, water_ml: float = 1000.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"times": times, "seed_nm": seed_nm, "water_ml": water_ml}


def _radius_by_hand(times: float) -> float:
    """``2γ/(ρ·2kT·ln(yS))`` in nm, ``y`` the measured activity's fit."""
    y = 2.1889 / (1 + math.exp(-2.147 * (times - 1.241)))
    return 2 * _GAMMA / (_RHO * 2 * _KT * math.log(y * times)) * 1e9


def _barrier_by_hand(times: float) -> float:
    """``16πγ³/(3Δg²)`` over kT, ``Δg = ρ·2kT·1.86·ln S``."""
    gain = _RHO * 2 * _KT * 1.86 * math.log(times)
    return 16 * math.pi * _GAMMA**3 / (3 * gain**2) / _KT


CASES: tuple[Case, ...] = (
    Case(
        key="capillary",
        unit="",
        expected=lambda: 1.6,
        measured=lambda: _figures(1.6, 1.0, 0.005).clear_hour,
        # The source's ± 0.2. The page has 1.70 for 5 µl within an hour; the source watched some 5000 s.
        tolerance=0.125,
        sources=(_CAPILLARIES, _RATE),
        setting=_setting(1.6, 1.0, 0.005),
    ),
    Case(
        key="radius",
        unit="nm",
        expected=lambda: _radius_by_hand(1.6),
        measured=lambda: _figures(1.6).critical_nm,
        # The page's S^1.86 stands for the measured activity's fit, 0.1 % beside it here.
        tolerance=2e-3,
        sources=(_TENSION, _PAIRS, _ACTIVITY, _THEORY),
        derived=True,
        setting=_setting(1.6),
    ),
    Case(
        key="barrier",
        unit="",
        expected=lambda: _barrier_by_hand(1.4),
        measured=lambda: _figures(1.4).barrier_kt,
        tolerance=1e-9,
        sources=(_THEORY, _TENSION, _PAIRS),
        derived=True,
        setting=_setting(1.4),
    ),
    Case(
        key="pairs",
        unit="",
        # Four pairs of ions in a cube of 564.02 pm.
        expected=lambda: 4 / 3 * math.pi * _radius_by_hand(1.6) ** 3 * 4 / 0.56402**3,
        measured=lambda: _figures(1.6).critical_pairs,
        # The lattice has 2.23·10²⁸ pairs a cubic metre, the nucleation paper 2.27·10²⁸.
        tolerance=0.025,
        sources=(_LATTICE, _ACTIVITY, _TENSION, _PAIRS),
        derived=True,
        setting=_setting(1.6),
    ),
    Case(
        key="salt",
        unit="g",
        # At 1.4 times, 0.4 · 358.9 g in a litre of water.
        expected=lambda: 0.4 * 358.9,
        measured=lambda: _figures(1.4).crystals_g,
        # 6.15 mol in a kilogram of water, the page's, is 359.4 g.
        tolerance=2e-3,
        sources=(_SOLUBILITY,),
        derived=True,
        setting=_setting(1.4),
    ),
)
