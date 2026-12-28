"""The blue without a dye, checked: the wavelength a Morpho wing sends back best, dry, in liquid nitrogen and in methanol, against the
figures T. Kuntzleman gives with the sizes B. Bober and others published; the share a mirror of four layers sends back, against
Wikipedia's formula for a stack of quarter waves; the colour at a slant, from the detour in each layer (derived); and what the brown
pigment lets through, from the index Giraldo and Stavenga put in (derived).

The first three look for the peak of the whole stack, every reflection counted, and not for the formula's own number: the two differ by up
to 0.3 per cent. The paper by Bober and others itself was not open to us; its figures are quoted from Kuntzleman.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import morpho_blue as engine

_URL_CHEMEDX = "https://www.chemedx.org/blog/blue-butterfly-effect"
_CITE_CHEMEDX = "T. Kuntzleman, “The Blue Butterfly Effect”, ChemEdX, with the sizes of B. Bober and others, J. Chem. Educ. 95 (2018) 1004"
_URL_GIRALDO = "https://doi.org/10.1007/s00359-016-1084-1"
_CITE_GIRALDO = (
    "M. A. Giraldo, D. G. Stavenga, “Brilliant iridescence of Morpho butterfly wing scales is due to both a thin film lower lamina "
    "and a multilayered upper lamina”, J. Comp. Physiol. A 202 (2016) 381"
)

_DRY = Source(
    cite=_CITE_CHEMEDX,
    url=_URL_CHEMEDX,
    quote="Plugging in the known values for the dimensions (54 nm for ridges and 142 nm for the air gaps) and refractive indexes (1.56 "
    "for the ridges and 1.00 for air) we calculate that the scattered light is expected to be centered at 452 nm, which is blue light",
)
_METHANOL = Source(
    cite=_CITE_CHEMEDX,
    url=_URL_CHEMEDX,
    quote="Using the value for the refractive index of methanol (1.326) rather than air in Equation 1, we obtain the result that the "
    "center of the wavelength of scattered light should be 545 nm, consistent with a greenish color",
)
_NITROGEN = Source(
    cite=_CITE_CHEMEDX,
    url=_URL_CHEMEDX,
    quote="Taking into consideration the refractive index of liquid nitrogen (1.200) and using Equation 1, a central wavelength of 509 "
    "nm is obtained … This value harmonizes well with the brilliant green color observed when these wings are dipped in liquid nitrogen.",
)
_DROP = Source(
    cite="Sciencenter / NISE Network, “Morphing Butterfly” (activity guide, 2012)",
    url="https://www.nisenet.org/sites/default/files/catalog/uploads/9881/diy_nano_print_butterfly_03_21.pdf",
    quote="When you put the alcohol on the butterfly’s wing, it fills up the spaces between the tiny nanostructures, so they reflect "
    "green light, not blue. When the alcohol evaporates, the wings look blue again.",
)
_MIRROR = Source(
    cite="Wikipedia, “Distributed Bragg reflector”, §Reflectivity",
    url="https://en.wikipedia.org/wiki/Distributed_Bragg_reflector",
    quote="R = [(n_o (n_2)^(2N) − n_s (n_1)^(2N)) / (n_o (n_2)^(2N) + n_s (n_1)^(2N))]², where n_o, n_1, n_2 and n_s are the respective "
    "refractive indices of the originating medium, the two alternating materials, and the terminating medium …; and N is the number "
    "of repeated pairs of low/high refractive index material. This formula assumes the repeated pairs all have a quarter-wave thickness",
)
_SLANT = Source(
    cite="Wikipedia, “Thin-film interference”, §Soap bubble",
    url="https://en.wikipedia.org/wiki/Thin-film_interference",
    quote="2 n_film d cos(θ_2) = m λ for destructive interference of reflected light. Where d is the film thickness, n_film is the refractive index of the film, θ_2 is the angle of incidence of the wave on the "
    "lower boundary, m is an integer, and λ is the wavelength of light.",
)
_PIGMENT = Source(
    cite=f"{_CITE_GIRALDO}, caption of figure S1",
    url=_URL_GIRALDO,
    quote="the absorbance spectrum calculated for a melanin-pigmented scale with thickness 160 nm and imaginary part of the refractive "
    "index given by 2.5exp(-λ/270), with wavelength λ in nm",
)
_BROWN = Source(
    cite=f"{_CITE_GIRALDO}, on Morpho cypris",
    url=_URL_GIRALDO,
    quote="With oblique illumination the blue reflection is absent, but then it appears that part of the scales contain a brown pigment "
    "(Fig. 1i), presumably melanin",
)

#: Chitin's index and thickness, nm, written out again by hand.
_N = 1.56
_D = 54.0
#: The gap that is a quarter of a wave where the layer is one, too.
_QUARTER_GAP = _N * _D


def _peak(wing: engine.Wing) -> float:
    """Where the stack sends most back, nm, within a tenth of the formula's wavelength: the bracket cut in thirds again and again."""
    middle = engine.centre_nm(wing)
    low, high = 0.95 * middle, 1.05 * middle
    for _ in range(100):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        if engine.share(a, wing) < engine.share(b, wing):
            low = a
        else:
            high = b
    return (low + high) / 2


def _in(filling: str) -> engine.Wing:
    return engine.Wing(index=dict(engine.FILLINGS)[filling])


def _mirror_pct() -> float:
    """Wikipedia's formula for four pairs of chitin and air with air on both sides, %."""
    high = _N ** (2 * 4)
    return 100 * ((high - 1) / (high + 1)) ** 2


def _slant_nm() -> float:
    """The detour at 45 degrees by the slanting way itself: there and back in the stuff, less what the first wave gains outside."""
    detour = 0.0
    for index, thick in ((_N, _D), (1.0, 142.0)):
        inside = math.asin(math.sin(math.pi / 4) / index)
        detour += 2 * index * thick / math.cos(inside) - 2 * thick * math.tan(inside) * math.sin(math.pi / 4)
    return detour


def _setting(
    index: float = 1.0, gap_nm: float = 142.0, tilt_deg: float = 0.0, layers: int = 8
) -> dict[str, float | str]:
    return {"index": index, "gap_nm": gap_nm, "tilt_deg": tilt_deg, "layers": layers}


CASES: tuple[Case, ...] = (
    Case(
        key="dry",
        unit="nm",
        expected=lambda: 452.0,
        measured=lambda: _peak(_in("air")),
        # The stack's peak lies a little beside the formula's wavelength.
        tolerance=0.005,
        sources=(_DRY,),
        setting=_setting(),
    ),
    Case(
        key="methanol",
        unit="nm",
        expected=lambda: 545.0,
        measured=lambda: _peak(_in("methanol")),
        # As above.
        tolerance=0.005,
        sources=(_METHANOL, _DROP),
        setting=_setting(1.326),
    ),
    Case(
        key="nitrogen",
        unit="nm",
        expected=lambda: 509.0,
        measured=lambda: _peak(_in("nitrogen")),
        # As above.
        tolerance=0.005,
        sources=(_NITROGEN,),
        setting=_setting(1.2),
    ),
    Case(
        key="mirror",
        unit="%",
        # 1.56^8 = 35.07: (34.07/36.07)² = 89.2 %.
        expected=_mirror_pct,
        measured=lambda: engine.figures(engine.Wing(gap_nm=_QUARTER_GAP, layers=4)).centre_pct,
        # The same light by another way: rounding only.
        tolerance=1e-9,
        sources=(_MIRROR,),
        setting=_setting(gap_nm=84.24, layers=4),
    ),
    Case(
        key="slant",
        unit="nm",
        expected=_slant_nm,
        measured=lambda: engine.figures(engine.Wing(tilt_deg=45.0)).centre_nm,
        # The same detour by another way: rounding only.
        tolerance=1e-9,
        sources=(_SLANT, _DRY),
        derived=True,
        setting=_setting(tilt_deg=45.0),
    ),
    Case(
        key="pigment",
        unit="%",
        # k = 2.5·e^(−450/270) = 0.472; e^(−4π·0.472·160/450) = 12.1 %.
        expected=lambda: 100 * math.exp(-4 * math.pi * 2.5 * math.exp(-450 / 270) * 160 / 450),
        measured=lambda: 100 * engine.pigment(450.0),
        # Rounding only.
        tolerance=1e-9,
        sources=(_PIGMENT, _BROWN),
        derived=True,
        setting=_setting(1.515),
    ),
)
