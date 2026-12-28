"""Layers of graphene in the light, checked: what one layer lets through, against Nair's measurement; what it swallows, against
Wikipedia's figure; what a square metre weighs, against Wikipedia's; five layers, against the paper's formula with five times the
conductance; the layers at which half the light is missing, from the same formula; and what a thick stack throws back, against what
graphite's measured optical constants give.

The first two hold the formula, which the paper confirms within 0.1 of a per cent. The last is the only one that tests the page's own step
from a layer to a pencil lead, and two measurements of graphite differ by nearly a fifth there. Science's print was not read, but its
preprint.
"""

from __future__ import annotations

import math
from statistics import fmean

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import graphene_sheet as engine

_NAIR = "R. R. Nair et al., “Universal Dynamic Conductivity and Quantized Visible Opacity of Suspended Graphene”, arXiv:0803.3718"
_NAIR_URL = "https://arxiv.org/abs/0803.3718"
_DATA = "https://github.com/polyanskiy/refractiveindex.info-database/blob/main/database/data/main/C/nk"

_MEASURED = Source(
    cite=f"{_NAIR} (in print: Science 320, 1308, 2008)",
    url=_NAIR_URL,
    quote="As a result, we have found T ≈97.7% with an accuracy of ±0.1%.",
)
_FORMULA = Source(
    cite=f"{_NAIR}, §Universal dynamic conductivity of graphene (the exponents −2 stand raised)",
    url=_NAIR_URL,
    quote="T = (1+2πG0/c)-2 = (1+0.5πα)-2 ≈1–πα for the normal light incidence.",
)
_STACK = Source(
    cite=f"{_NAIR}, §Universal dynamic conductivity of graphene",
    url=_NAIR_URL,
    quote="multilayer graphene can be considered as a stack of independent graphene planes",
)
_ALPHA = Source(
    cite="Wikipedia, “Fine-structure constant” (the last −1 stands raised)",
    url="https://en.wikipedia.org/wiki/Fine-structure_constant",
    quote="Its numerical value is approximately 0.0072973525643 ≈ 137.035999177−1",
)
_SWALLOWED = Source(
    cite="Wikipedia, “Fine-structure constant”, §Physical interpretations (a fraction, πα over (1 + πα/2) squared)",
    url="https://en.wikipedia.org/wiki/Fine-structure_constant",
    quote="The absorption value for normal-incident light on graphene in vacuum would then be given by πα/(1 + πα/2)2 or 2.24%",
)
_MASS = Source(
    cite="Wikipedia, “Graphene”, §Structure",
    url="https://en.wikipedia.org/wiki/Graphene",
    quote="The (two-dimensional) density of graphene is therefore 0.0399/0.0524=0.762 mg per square meter.",
)
_FRESNEL = Source(
    cite="Wikipedia, “Fresnel equations”, §Normal incidence",
    url="https://en.wikipedia.org/wiki/Fresnel_equations",
    quote="Thus, the reflectance simplifies to R0 = |(n1 − n2)/(n1 + n2)|²",
)
_DJURISIC = Source(
    cite="A. B. Djurišić, E. H. Li, Optical properties of graphite, J. Appl. Phys. 85, 7404 (1999), as refractiveindex.info gives it (light "
    "along the layers’ normal; wavelength in µm, n, k)",
    url=f"{_DATA}/Djurisic-o.yml",
    quote="5.4482e-01 2.7090e+00 1.4767e+00 5.5455e-01 2.7229e+00 1.4919e+00",
)
_SONG = Source(
    cite="B. Song et al., Appl. Surf. Sci. 439, 1079 (2018), graphite, as refractiveindex.info gives it (wavelength in µm, n, k)",
    url=f"{_DATA}/Song-cHOPG-o.yml",
    quote="0.5500 2.548393 1.133824",
)

#: π times Wikipedia's α.
_STEP = math.pi / 137.035999177


def _thrown_back(n: float, k: float) -> float:
    """The share a thick body with the index ``n + ik`` throws back in air."""
    return abs((1 - complex(n, k)) / (1 + complex(n, k))) ** 2


def _at(layers: int) -> engine.Figures:
    return engine.figures(engine.Setup(layers=layers))


def _half() -> float:
    """The first number of layers with less than half the light behind it."""
    return float(next(n for n in range(*engine.LAYERS) if _at(n).through < 0.5))


CASES: tuple[Case, ...] = (
    Case(
        key="through",
        unit="",
        expected=lambda: 0.977,
        measured=lambda: _at(1).through,
        # The source's ±0.1 of a per cent.
        tolerance=0.001 / 0.977,
        sources=(_MEASURED,),
        setting={"layers": 1.0},
    ),
    Case(
        key="swallowed",
        unit="",
        expected=lambda: 0.0224,
        measured=lambda: _at(1).swallowed,
        # Half a step of the source's last digit.
        tolerance=0.00005 / 0.0224,
        sources=(_SWALLOWED,),
        setting={"layers": 1.0},
    ),
    Case(
        key="mass",
        unit="mg/m²",
        expected=lambda: 0.762,
        measured=lambda: _at(1).mass_mg_m2,
        # The source divides two numbers rounded to three digits.
        tolerance=1.5e-3,
        sources=(_MASS,),
        setting={"layers": 1.0},
    ),
    Case(
        key="five",
        unit="",
        # (1 + 2.5 · 0.022925)⁻² = 0.8945.
        expected=lambda: (1 + 2.5 * _STEP) ** -2,
        measured=lambda: _at(5).through,
        # The formula has the layers in one place, the page 0.335 nm apart.
        tolerance=1e-5,
        sources=(_FORMULA, _STACK, _ALPHA),
        derived=True,
        setting={"layers": 5.0},
    ),
    Case(
        key="half",
        unit="",
        # (1 + Nπα/2)² = 2 at N = 36.1, so the 37th layer passes it.
        expected=lambda: float(math.ceil(2 * (math.sqrt(2) - 1) / _STEP)),
        measured=_half,
        # A count.
        tolerance=1e-6,
        sources=(_FORMULA, _STACK, _ALPHA),
        derived=True,
        setting={"layers": 37.0},
    ),
    Case(
        key="graphite",
        unit="",
        # 0.322 with Djurišić and Li's constants, read between their two rows, and 0.265 with Song's: 0.293 in the middle.
        expected=lambda: fmean((_thrown_back(2.7164, 1.4848), _thrown_back(2.548393, 1.133824))),
        measured=lambda: _at(1000).reflected,
        # The two measurements lie so far on either side of their middle.
        tolerance=0.1,
        sources=(_FRESNEL, _DJURISIC, _SONG),
        derived=True,
        setting={"layers": 1000.0},
    ),
)
