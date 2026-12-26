"""Glasses without a glare, checked: bare glass of index 1.5, against Wikipedia's 4 %; magnesium fluoride a quarter of a wave thick on
glass of 1.52, against the closed formula of RP Photonics' encyclopedia; the same layer's mean over the visible light, against that
encyclopedia's own reckoning; the ideal index, which leaves nothing; a layer half a wave thick, which leaves the bare glass's reflection
(derived); and titanium dioxide, denser than the glass, which makes a mirror (the notes' formula, the use on it ours, so derived).

Every source was read on 2026-12-26. Measured is the engine's :func:`figures`, the numbers the page shows; expected are the sources'
numbers or their formulas worked by hand. HyperPhysics' little calculator was read too and is not used for 400 and 700 nm: its code turns
the phase by ``λ/550`` where it goes with ``550/λ``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import antireflection as engine

_WIKI = "https://en.wikipedia.org/wiki/Anti-reflective_coating"
_RP = "https://www.rp-photonics.com/anti_reflection_coatings.html"
_RP_CITE = "R. Paschotta, “Anti-reflection Coatings”, RP Photonics Encyclopedia, doi 10.61835/chu, §Single-layer Anti-reflection Coatings"
_RP_GLASS = "R. Paschotta, “Anti-reflection Coatings”, RP Photonics Encyclopedia, doi 10.61835/chu, §The Problem with Standard Glasses"

_FRESNEL = Source(
    cite="Wikipedia, “Anti-reflective coating”, §Reflection",
    url=_WIKI,
    quote="For the simplified scenario of visible light travelling from air (n0 ≈ 1.0) into common glass (nS ≈ 1.5), the value of R is "
    "0.04, or 4%, on a single reflection.",
)
_QUARTER = Source(
    cite="Wikipedia, “Anti-reflective coating”, §Interference coatings",
    url=_WIKI,
    quote="Assume the layer's thickness is controlled precisely, such that it is exactly one quarter of the wavelength of light in the "
    "layer (λ/4 = λ0/(4n1), where λ0 is the vacuum wavelength). The layer is then called a quarter-wave coating. For this type of coating "
    "a normally incident beam I, when reflected from the second interface, will travel exactly half its own wavelength further than the "
    "beam reflected from the first surface, leading to destructive interference.",
)
_LEFT = Source(
    cite=f"{_RP_CITE}, the formula written out from its TeX",
    url=_RP,
    quote="For a quarter-wave layer with refractive index (n_f) between air and a substrate with index (n_s), the remaining reflectance at "
    "the design wavelength is R = ((n_s − n_f²)/(n_s + n_f²))² which vanishes for (n_f = √n_s).",
)
_BK7 = Source(
    cite=_RP_GLASS,
    url=_RP,
    quote="The reflectance of a BK7 surface is therefore only reduced from 4.2 % to 1.25 % at the design wavelength, and to about 1.5 % on "
    "average over the visible range from 400 nm to 700 nm.",
)
_IDEAL = Source(
    cite=_RP_GLASS,
    url=_RP,
    quote="For the widely used BK7 glass with a refractive index of 1.52 (at 550 nm), the ideal layer would have an index of only 1.23. "
    "Dense, durable coating materials with such a low index are not available.",
)
_WYANT = Source(
    cite="J. C. Wyant, “Multilayer Films”, notes to Optics 505, University of Arizona, §8.2, p. 5",
    url="https://wp.optics.arizona.edu/jcwyant/wp-content/uploads/sites/13/2016/08/multilayerfilms.pdf",
    quote="Common materials for the high refractive index are zirconium dioxide, n = 2.1; titanium dioxide, n= 2.4; zinc sulfide, n = 2.32.",
)

#: The sources' numbers, written out again by hand: the green they reckon with, nm, and the indices.
_GREEN = 550.0
_GLASS = 1.52
_FLUORIDE = 1.38
_TITANIA = 2.4


def _left(layer: float, glass: float) -> float:
    """What a quarter-wave layer leaves, per cent: ``((n_s − n_f²)/(n_s + n_f²))²``."""
    return 100 * ((glass - layer**2) / (glass + layer**2)) ** 2


def _setup(layer: float, waves: float, glass: float = _GLASS) -> engine.Setup:
    """The page with a layer ``waves`` green waves thick."""
    return engine.Setup(layer, waves * _GREEN / layer, glass, _GREEN)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"layer_n": s.layer_n, "thickness_nm": s.thickness_nm, "glass_n": s.glass_n, "wave_nm": s.wave_nm}


_BARE = _setup(_FLUORIDE, 0, 1.5)
_COATED = _setup(_FLUORIDE, 0.25)
_PERFECT = _setup(_GLASS**0.5, 0.25)
_HALF = _setup(_FLUORIDE, 0.5)
_MIRROR = _setup(_TITANIA, 0.25)

CASES: tuple[Case, ...] = (
    Case(
        key="bare",
        unit="%",
        # ((1 − 1.5)/(1 + 1.5))² = 0.2² = 4 %.
        expected=lambda: 4.0,
        measured=lambda: 100 * engine.figures(_BARE).share,
        tolerance=1e-9,
        sources=(_FRESNEL,),
        setting=_setting(_BARE),
    ),
    Case(
        key="coated",
        unit="%",
        # ((1.52 − 1.9044)/(1.52 + 1.9044))² = 0.11225² = 1.260 %; the source gives 1.25 %, with an index of “about 1.38”.
        expected=lambda: _left(_FLUORIDE, _GLASS),
        measured=lambda: 100 * engine.figures(_COATED).share,
        tolerance=1e-9,
        sources=(_LEFT, _BK7, _QUARTER),
        setting=_setting(_COATED),
    ),
    Case(
        key="average",
        unit="%",
        expected=lambda: 1.5,
        measured=lambda: 100 * engine.figures(_COATED).mean,
        # The source gives two figures, "about 1.5 %": half a step of the last is 0.05 in 1.5.
        tolerance=0.05 / 1.5,
        sources=(_BK7,),
        setting=_setting(_COATED),
    ),
    Case(
        key="ideal",
        unit="%",
        expected=lambda: 0.0,
        measured=lambda: 100 * engine.figures(_PERFECT).share,
        tolerance=1e-9,
        sources=(_LEFT, _IDEAL),
        setting=_setting(_PERFECT),
    ),
    Case(
        key="half",
        unit="%",
        # Half a wave thick, a whole wave further: the bare glass's ((1 − 1.52)/(1 + 1.52))² = 4.258 %.
        expected=lambda: 100 * (0.52 / 2.52) ** 2,
        measured=lambda: 100 * engine.figures(_HALF).share,
        tolerance=1e-9,
        sources=(_FRESNEL, _QUARTER),
        derived=True,
        setting=_setting(_HALF),
    ),
    Case(
        key="mirror",
        unit="%",
        # ((1.52 − 5.76)/(1.52 + 5.76))² = 0.58242² = 33.92 %.
        expected=lambda: _left(_TITANIA, _GLASS),
        measured=lambda: 100 * engine.figures(_MIRROR).share,
        tolerance=1e-9,
        sources=(_LEFT, _WYANT),
        derived=True,
        setting=_setting(_MIRROR),
    ),
)
