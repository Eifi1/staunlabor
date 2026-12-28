"""Glass from sand, checked: how tough a melt of silica and soda is at 1400 and at 548.5 °C, and where a bottle glass is
thin enough to melt, each against measurements; where silica alone lets go of its strain, against another laboratory's
figure (all sourced); the bridges that soda and lime open, counted atom by atom, and the lump's height after a minute,
slice by slice (derived).
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glass_network as engine

_KNOCHE_CITE = "R. Knoche, D. B. Dingwell, F. A. Seifert, S. L. Webb, “Non-linear properties of supercooled liquids in the system Na₂O–SiO₂”, Chemical Geology 116 (1994) 1–16"
_KNOCHE_URL = "https://epub.ub.uni-muenchen.de/6042/1/Dingwell_Donald_6042.pdf"
_FLUEGEL_CITE = "A. Fluegel, “Glass viscosity calculation based on a global statistical modelling approach”, Glass Technol.: Eur. J. Glass Sci. Technol. A 48 (2007) 13–30"
_FLUEGEL_URL = "https://glassproperties.com/viscosity/Viscosity_2006_AFluegel.pdf"

_ANALYSED = Source(
    cite=f"{_KNOCHE_CITE}, table 1: SiO₂ and Na₂O in weight, water, then SiO₂ and Na₂O in mole per cent",
    url=_KNOCHE_URL,
    quote="20 mole% Na20 79.3 20.7 0.05 79.8 20.2",
)
_HOT = Source(cite=f"{_KNOCHE_CITE}, table 8, 20 mole% Na₂O", url=_KNOCHE_URL, quote="1,400 1.17")
_COOL = Source(cite=f"{_KNOCHE_CITE}, table 8, 20 mole% Na₂O", url=_KNOCHE_URL, quote="548.5 9.38")
_MODEL = Source(
    cite=f"{_FLUEGEL_CITE}, abstract",
    url=_FLUEGEL_URL,
    quote="The model standard error was 9–17°C, with R2=0·985–0·989.",
)
_BOTTLE = Source(
    cite=f"{_FLUEGEL_CITE}, table 1, soda–lime–silica container glass “CO”, mol%",
    url=_FLUEGEL_URL,
    quote="SiO2 74·41 […] Na2O 12·90 […] CaO 11·27",
)
_BOTTLE_MELTS = Source(
    cite=f"{_FLUEGEL_CITE}, table 2, the melting point at 10 Pa·s, first column: “CO”",
    url=_FLUEGEL_URL,
    quote="Experiment 1467",
)
_ANNEALS = Source(
    cite="L.-Y. Shao et al., “The viscosity of silica optical fibres”, arXiv:1305.2236",
    url="https://arxiv.org/pdf/1305.2236",
    quote="for fused silica Ta ~ 1215 °C",
)
_ANNEALING = Source(
    cite="Wikipedia, “Glass production”, the table of viscosity fixpoints: 12 for log₁₀(η, Pa·s)",
    url="https://en.wikipedia.org/wiki/Glass_production",
    quote="Annealing point (Stress is relieved within several minutes.)",
)
_BREAKS = Source(
    cite="Wikipedia (de), “Glas”, Netzwerkwandler",
    url="https://de.wikipedia.org/wiki/Glas",
    quote="Dabei werden Bindungen des Brückensauerstoffs in den Siliciumoxid-Tetraedern aufgebrochen.",
)
_TROUTON = Source(
    cite="Wikipedia, “Viscosity”",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote=(
        "Trouton's ratio is the ratio of extensional viscosity to shear viscosity. For a Newtonian fluid, the Trouton "
        "ratio is 3."
    ),
)

_HOT_SODA = engine.Setup(recipe="soda", soda=20.2, temperature_c=1400.0)
_COOL_SODA = engine.Setup(recipe="soda", soda=20.2, temperature_c=548.5)
_BOTTLE_GLASS = engine.Setup(recipe="glass", soda=13.0, lime=11.3, temperature_c=1465.0)
_SAND = engine.Setup(recipe="sand", temperature_c=1215.0)
_WINDOW = engine.Setup(recipe="glass", soda=13.0, lime=10.0, temperature_c=900.0)


def _counted() -> float:
    """Of 100 units 77 are SiO₂ with 154 oxygen atoms, 23 more come with soda and lime. Four ends at each silicon; an
    oxygen in a bridge takes two of them, a loose one takes one."""
    ends, oxygens = 4 * 77, 2 * 77 + 23
    loose = 2 * oxygens - ends
    return 100 * loose / ends


def _slice_by_slice() -> float:
    """The lump's height in cm after a minute at 900 °C, 2000 slices, each lower by what it has gained in area."""
    tough = 10 ** engine.log_viscosity(13.0, 10.0, 900.0)
    n = 2000
    depths = (0.1 * (i + 0.5) / n for i in range(n))
    return math.fsum(10 / n / (1 + 2500 * 9.81 * y * 60 / (3 * tough)) for y in depths)


CASES: tuple[Case, ...] = (
    Case(
        key="soda_hot",
        unit="",
        expected=lambda: 1.17,
        measured=lambda: engine.figures(_HOT_SODA).log_viscosity,
        # The model's 17 °C at 0.0031 powers of ten a degree, and the measurement's 0.05: 0.10 of 1.17.
        tolerance=0.09,
        sources=(_ANALYSED, _HOT, _MODEL),
        setting=dict(asdict(_HOT_SODA)),
    ),
    Case(
        key="soda_cool",
        unit="",
        expected=lambda: 9.38,
        measured=lambda: engine.figures(_COOL_SODA).log_viscosity,
        # The model's 9 °C at 0.030 powers of ten a degree, and the measurement's 0.10: 0.37 of 9.38.
        tolerance=0.04,
        sources=(_ANALYSED, _COOL, _MODEL),
        setting=dict(asdict(_COOL_SODA)),
    ),
    Case(
        key="bottle",
        unit="°C",
        expected=lambda: 1467.0,
        measured=lambda: engine.figures(_BOTTLE_GLASS).melts_c,
        # The model's 17 °C.
        tolerance=0.012,
        sources=(_BOTTLE, _BOTTLE_MELTS, _MODEL),
        setting=dict(asdict(_BOTTLE_GLASS)),
    ),
    Case(
        key="quartz",
        unit="",
        expected=lambda: 12.0,
        measured=lambda: engine.figures(_SAND).log_viscosity,
        # 5 kJ/mol of 587 in the barrier: 0.18 powers of ten.
        tolerance=0.015,
        sources=(_ANNEALS, _ANNEALING),
        setting=dict(asdict(_SAND)),
    ),
    Case(
        key="bridges",
        unit="%",
        expected=_counted,
        measured=lambda: 100 * engine.figures(_WINDOW).broken_share,
        tolerance=1e-6,
        sources=(_BREAKS,),
        setting=dict(asdict(_WINDOW)),
        derived=True,
    ),
    Case(
        key="sinks",
        unit="cm",
        expected=_slice_by_slice,
        measured=lambda: 100 * engine.figures(_WINDOW).height_m,
        tolerance=1e-6,
        sources=(_TROUTON,),
        setting=dict(asdict(_WINDOW)),
        derived=True,
    ),
)
