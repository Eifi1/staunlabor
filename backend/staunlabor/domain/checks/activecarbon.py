"""A football pitch in a spoon, checked: the surface of one real carbon from its pores' volume and mean width (derived: the source
worked that width out itself, from volume and surface, for round pores, so this holds only the step to flat slits and the units); the dye that three measured carbons hold, against one layer of molecules lying side by side; the
half-covered wall of Langmuir's formula (derived); and the water that runs out clean, against the older solution of Bohart and
Adams for a front that has settled (derived).

The three layers are a real test: the molecule's area comes from other carbons, measured sixty years earlier, and nothing is fitted.
Read on 2026-12-25.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import activated_carbon as engine

_CITE_L = (
    "S. Lawtae, C. Tangsathitkulchai, “The Use of High Surface Area Mesoporous-Activated Carbon from Longan Seed Biomass "
    "for Increasing Capacity and Kinetics of Methylene Blue Adsorption from Aqueous Solution”, Molecules 26, 6521 (2021)"
)
_URL_L = "https://doi.org/10.3390/molecules26216521"
_PORES = Source(
    cite=f"{_CITE_L}, table 2: mean pore, volume of the pores, surface",
    url=_URL_L,
    quote="Sample … Dav (nm) … VT (cm3/g) SBET (m2/g) A1 … 1.88 … 0.437 932 … A3 … 2.06 … 0.587 1140 … A5 … 2.32 … 0.736 1271",
)
_MEAN = Source(
    cite=f"{_CITE_L}, §2",
    url=_URL_L,
    quote="The average pore size (Dav) was computed based on the equation 4VT/S, where VT is the total pore volume and S is the "
    "BET surface area, assuming the pores are cylinder.",
)
_FITS = Source(
    cite=f"{_CITE_L}, table 7: Langmuir’s qm and KL",
    url=_URL_L,
    quote="Parameters of adsorption isotherm equations for MB adsorption at 35 °C by the prepared activated carbons. … Langmuir … "
    "qm (mg/g) KL (L/mg) … A1 459.35 0.056 … A3 648.12 0.125 … A5 714.29 0.154",
)
_SLIT = Source(
    cite="C.-H. Tsai, W.-T. Tsai, “Optimization of Physical Activation Process by CO2 for Activated Carbon Preparation from "
    "Honduras Mahogany Pod Husk”, Materials 16, 6558 (2023), table 1, note e",
    url="https://doi.org/10.3390/ma16196558",
    quote="Average pore width (Wp) for slit pore geometry was roughly calculated from the ratio of the total pore volume (Vt) and "
    "the BET surface area (SBET) (i.e., Wp = 2 × Vt/SBET).",
)
_DYE = Source(
    cite="J. J. Kipling, R. B. Wilson, “Adsorption of methylene blue in the determination of surface areas”, J. Appl. Chem. 10, "
    "109 (1960), abstract",
    url="https://doi.org/10.1002/jctb.5010100303",
    quote="From the specific surface areas of the non‐porous carbons (determined by low‐temperature adsorption of nitrogen) it is "
    "calculated that the adsorbed methylene blue occupies an area of between 102 and 108 sq. Å/molecule.",
)
_LANGMUIR = Source(
    cite="Wikipedia, “Langmuir adsorption model”",
    url="https://en.wikipedia.org/wiki/Langmuir_adsorption_model",
    quote="The Langmuir adsorption equation is θA = V/Vm = KpA/(1 + KpA), where θA is the fractional occupancy of the adsorption "
    "sites, i.e., the ratio of the volume V of gas adsorbed onto the solid to the volume Vm of a gas molecules monolayer covering "
    "the whole surface of the solid and completely occupied by the adsorbate.",
)
_BED = Source(
    cite="T. G. Myers, F. Font, “Mass transfer from a fluid flowing through a porous media” (2020), §5.1, eq. 69",
    url="https://arxiv.org/abs/2009.08902",
    quote="They provide the solution c = c0/(1 − exp(−kBA c0 t) + exp(kBA(q̄∗x/v − c0t))) (69) … The breakthrough curve is obtained "
    "by setting x = L.",
)

#: The dye held by the measured carbons, mg/g, may be a sixth off: two laboratories, a molecule's area known to 3 %, fits of the
#: capacity whose points lie 13 to 24 % off on average.
_LAYER = 0.15


(_A1_M2, _A1_MG), _, (_A3_M2, _A3_MG), _, (_A5_M2, _A5_MG), _ = engine.CARBONS


def _slit_nm(surface_m2_g: float) -> float:
    """The page's slit that gives a gram ``surface_m2_g``."""
    return 2 * engine.PORES_CM3_G * 1000 / surface_m2_g


def _held(surface_m2_g: float) -> float:
    """What a gram of the page's charcoal holds when its whole wall is covered, mg."""
    shown = engine.figures(engine.Filter(_slit_nm(surface_m2_g), 1.0))
    return shown.full_mg / shown.cover


def _settled_l() -> float:
    """Bohart and Adams' formula, set to a twentieth and solved for the water: ``c₀t = q̄L/v + ln((1 − e^(−A))/19)/k`` in litres."""
    held_mg, dye_mg_l, rate, flow = 1979.4886, 10.0, 5e-5, 0.5 / 60
    strength = rate * held_mg / flow
    return (held_mg + math.log(-math.expm1(-strength) / 19) * flow / rate) / dye_mg_l


def _setting(pore_nm: float, dye_mg_l: float = 10.0) -> dict[str, float | str]:
    return {"pore_nm": round(pore_nm, 4), "carbon_g": 6.0, "dye_mg_l": dye_mg_l}


CASES: tuple[Case, ...] = (
    Case(
        key="surface",
        unit="m²/g",
        expected=lambda: _A3_M2,
        # 2·0.587/1.03 = 1139.8; the flat slit is half as wide as the round pore, 2.06/2.
        measured=lambda: engine.figures(engine.Filter(2.06 / 2)).gram_m2,
        # The source's mean pore has three digits.
        tolerance=0.005,
        sources=(_PORES, _MEAN, _SLIT),
        derived=True,
        setting=_setting(1.03),
    ),
    Case(
        key="layer_a1",
        unit="mg/g",
        expected=lambda: _A1_MG,
        measured=lambda: _held(_A1_M2),
        tolerance=_LAYER,
        sources=(_FITS, _PORES, _DYE),
        setting=_setting(_slit_nm(_A1_M2)),
    ),
    Case(
        key="layer_a3",
        unit="mg/g",
        expected=lambda: _A3_MG,
        measured=lambda: _held(_A3_M2),
        tolerance=_LAYER,
        sources=(_FITS, _PORES, _DYE),
        setting=_setting(_slit_nm(_A3_M2)),
    ),
    Case(
        key="layer_a5",
        unit="mg/g",
        expected=lambda: _A5_MG,
        measured=lambda: _held(_A5_M2),
        tolerance=_LAYER,
        sources=(_FITS, _PORES, _DYE),
        setting=_setting(_slit_nm(_A5_M2)),
    ),
    Case(
        key="half",
        unit="%",
        # 0.125·8/(1 + 0.125·8) = 1/2.
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.figures(engine.Filter(dye_mg_l=8.0)).cover,
        tolerance=1e-9,
        sources=(_LANGMUIR, _FITS),
        derived=True,
        setting=_setting(1.0, 8.0),
    ),
    Case(
        key="front",
        unit="L",
        expected=_settled_l,
        # 150.1 against 148.9.
        measured=lambda: engine.figures(engine.Filter()).clean_l,
        # The page's front still gathers itself on its way down; the older formula has it settled from the start.
        tolerance=0.02,
        sources=(_BED,),
        derived=True,
        setting=_setting(1.0),
    ),
)
