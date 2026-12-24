"""Pictures made of dust, checked: the voltage white paper leaves on a thin and on a thick layer, against the light that
halved 700 V in a patent's table; the charges a photon takes away, worked out by hand from the same table (derived);
the voltage a full layer of toner makes up, against another patent's formula; the black a random layer of grains gives
(derived from a Poisson process's void probability); and the pull that holds a grain, against a paper's image force.

The task's references, Wikipedia's "Xerography", "Photoconductivity" and "Laser printing", were read and hold no law and
only one figure (600 volts). The numbers come from US patents 5,173,384 and 7,471,909 (read at Google Patents), a Xerox
lecture by F.-G. Fan (2004) and O. D. Christy's paper (IS&T 1997). The patent's table 1 for toner was reworked by hand:
its formula gives 95 % of its 200 V for all the entries tried with a photoconductor of 40 µm.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import xerography as engine

_DRUM = "https://patents.google.com/patent/US5173384A/en"
_CITE_DRUM = "Mitsubishi Kasei, “Electrophotographic photoreceptor”, US patent 5,173,384 (1992)"
_TONER = "https://patents.google.com/patent/US7471909B2/en"

_HALF = Source(
    cite=f"{_CITE_DRUM}, example 1",
    url=_DRUM,
    quote="the sensitivities of the samples 1-A, 1-B, 1-C, 1-D and 1-E to white light and to the light at a wavelength "
    "of 550 nm were determined as a half-decay exposure amount (an exposure amount required for decaying an initial "
    "surface potential 700 V to its half value ) E 1/2.",
)
_THIN = Source(
    cite=f"{_CITE_DRUM}, table 1: layer (μm), charge voltage (V), E 1/2 in white light (lux·sec), E 1/2 at 550 nm "
    "(erg/cm²), residual potential (V)",
    url=_DRUM,
    quote="1- A 10 843 1.33 4.5 2",
)
_MIDDLE = Source(cite=_THIN.cite, url=_DRUM, quote="1-C 25 1360 0.85 2.6 9")
_THICK = Source(cite=_THIN.cite, url=_DRUM, quote="1- E 40 1800 0.68 2.0 20")
_POWER = Source(
    cite=f"{_CITE_DRUM}, example 1",
    url=_DRUM,
    quote="the quantum yield of the photoreceptor does not depend on the film thickness and that the dependency of the "
    "quantum yield of the photoreceptor on the electric field is so low that it may be approximated by an exponent of "
    "0.4 for the electric field.",
)
_YIELD = Source(
    cite=_CITE_DRUM,
    url=_DRUM,
    quote="The “quantum yield as the whole photoreceptor” used herein is represented as a ratio of the number of "
    "electric charges at the surface of the photoreceptor neutralized by the carriers generated under excitation by an "
    "incident light for exposing the photoreceptor and transported against the number of photon of said light.",
)
_LAYERS = Source(
    cite="Canon, “Image forming apparatus”, US patent 7,471,909 (2008), on expression 2, "
    "ΔV = Lt/(2ε0εt) · Q/M · M/S + Ld/(ε0εd) · Q/M · M/S",
    url=_TONER,
    quote="The first term of the right-hand side indicates a potential caused by a toner charge and the second term "
    "thereof indicates a potential caused between the toner charge and a base layer of the image bearing member.",
)
_GRAIN = Source(
    cite="F.-G. Fan (Xerox), “Particle Transport, Deposition, and Removal in Xerography”, Clarkson University (2004), "
    "slide “Toned Carrier Bead”",
    url="https://webspace.clarkson.edu/projects/crcd/public_html/me437/downloads/P_Fan-Lecture03.pdf",
    quote="q ≅ 2 x 10⁴ e m ≅ 2 x 10⁻¹⁰ gm q/m ≅ 16 µC/gm",
)
_VOID = Source(
    cite="Wikipedia, “Poisson point process”, §Avoidance function",
    url="https://en.wikipedia.org/wiki/Poisson_point_process",
    quote="The avoidance function or void probability v of a point process N is defined in relation to some set B, "
    "which is a subset of the underlying space ℝd, as the probability of no points of N existing in B. … For a general "
    "Poisson point process N with intensity measure Λ, its avoidance function is given by: v(B) = e^(−Λ(B))",
)
_IMAGE = Source(
    cite="O. D. Christy, “Surface Adhesion Properties of Field Charged Toners in a High Speed Toner Applicator”, "
    "IS&T (1997), equation 1, Fad = Q²/(4πε0{2r}²)",
    url="https://www.imaging.org/common/uploaded%20files/pdfs/Papers/1997/RP-0-68/2294.pdf",
    quote="this equation assumes only that the charge Q is concentrated at the center of a spherical particle with "
    "radius r and that the force of attraction is between this point charge and its electrical image under the plane "
    "conductive surface upon which it rests.",
)

_E0 = 8.8541878128e-12
_E = 1.602176634e-19


def _setting(light_mj: float = 8.0, layer_um: float = 25.0) -> dict[str, float | str]:
    return {"charge_v": 700.0, "light_mj": light_mj, "bias_v": 150.0, "layer_um": layer_um}


def _white(light_mj: float, layer_um: float) -> float:
    return engine.figures(engine.Machine(light_mj=light_mj, layer_um=layer_um)).white.potential_v


CASES: tuple[Case, ...] = (
    Case(
        key="thin",
        unit="V",
        # Half of 700 V, after the light the table gives for the 10 µm layer.
        expected=lambda: 350.0,
        measured=lambda: _white(4.5, 10.0),
        # The table's lights have two digits: 1.1 % here and 1.9 % at the layer the model is set by, times 0.86.
        tolerance=0.03,
        sources=(_HALF, _THIN, _POWER),
        setting=_setting(4.5, 10.0),
    ),
    Case(
        key="thick",
        unit="V",
        expected=lambda: 350.0,
        measured=lambda: _white(2.0, 40.0),
        # As above, with 2.5 % for "2.0".
        tolerance=0.04,
        sources=(_HALF, _THICK, _POWER),
        setting=_setting(2.0, 40.0),
    ),
    Case(
        key="yield",
        unit="",
        # The charge a square metre loses per joule at the start, over the photons in it: C = 1.169 µF/m², the slope
        # 700 · (1 − 2^−0.6)/(0.6 · 0.0026) = 152,700 V per J/m², a photon 1239.84/550 = 2.254 eV: 0.402.
        expected=lambda: (_E0 * 3.3 / 25e-6) * 700 * (1 - 2**-0.6) / (0.6 * 0.0026) * (1239.841984 / 550),
        measured=lambda: engine.figures(engine.Machine()).yield_share,
        tolerance=1e-6,
        sources=(_YIELD, _MIDDLE, _POWER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="full",
        unit="V",
        # 16.02 µC/g · 8 g/m² = 128.2 µC/m², times 12.86 µm/(2 ε0 · 2.5) + 25 µm/(ε0 · 3.3): 37.2 V + 109.7 V.
        expected=lambda: (20_000 * _E / 2e-10) * 8 * (12.864e-6 / (2 * _E0 * 2.5) + 25e-6 / (_E0 * 3.3)),
        measured=lambda: engine.figures(engine.Machine()).full_v,
        tolerance=1e-6,
        sources=(_LAYERS, _GRAIN),
        setting=_setting(),
    ),
    Case(
        key="covered",
        unit="",
        # 8 g/m² of 2·10⁻¹⁰ g: 4·10¹⁰ grains a square metre, each over 38.5 µm²: 1 − e^(−1.539) = 0.785.
        expected=lambda: 1 - math.exp(-(8 / 2e-10) * math.pi * 3.5e-6**2),
        measured=lambda: engine.figures(engine.Machine()).black.covered,
        tolerance=1e-6,
        sources=(_VOID, _GRAIN),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="pull",
        unit="nN",
        # (3.204 fC)²/(4π ε0 · (7 µm)²) = 1.88 nN.
        expected=lambda: 1e9 * (20_000 * _E) ** 2 / (4 * math.pi * _E0 * (2 * 3.5e-6) ** 2),
        measured=lambda: 1e9 * engine.grain().pull_n,
        tolerance=1e-6,
        sources=(_IMAGE, _GRAIN),
        setting=_setting(),
    ),
)
