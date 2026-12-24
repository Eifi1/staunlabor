"""Stars twinkle, planets do not, checked: the patches' size against Osborn and
others' 0.07 m; a point's fluctuation against the closed formula 19.21·λ^(−7/6)·z^(5/6);
a 2 m mirror's against 17.34·D^(−7/3); the horizon's against (cos γ)^(−11/6);
and Jupiter's against the mirror's formula with the disc's width in the layer for
the mirror's (derived).

The task named three articles of Wikipedia and an open review. The articles say what
happens and give the Fried parameter, none the formulas; those are Osborn and others'
(2015) and Kornilov's (2012, 2021), all open. Tokovinin's paper on the scintillation
of planets (2007) could not be read: its journal's server refused the connection and
the author's own has a broken certificate, which was not got round. Kornilov's 19.21 is
Osborn's 19.2 with a digit more.

There is no route: what is measured is the engine's :func:`figures`, which the
browser port (``simulate/twinkle.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import star_twinkling as engine

_OSBORN = "https://arxiv.org/abs/1506.06921"
_OSBORN_CITE = (
    "J. Osborn, D. Föhring, V. S. Dhillon and R. W. Wilson, “Atmospheric scintillation in astronomical "
    "photometry”, MNRAS 452, 1707–1716 (2015), "
)

_PATCH = Source(
    cite=_OSBORN_CITE + "§2",
    url=_OSBORN,
    quote="The characteristic size of the scintillation speckles is given by the radius of the first Fresnel zone, "
    "r_F = √(zλ), where z is the propagation distance from the turbulent layer and λ is the wavelength of the light. "
    "… a turbulent layer at 10 km observed at 500 nm results in speckles of size ∼0.07 m, irrespective of the "
    "strength of the turbulence.",
)
_SMALL = Source(
    cite=_OSBORN_CITE + "§3.2, eq. 6",
    url=_OSBORN,
    quote="For small apertures, where the aperture size is smaller than the spatial scale of the intensity "
    "fluctuations (D < r_F …) the scintillation index can be approximated using the equation given by Dravins et al. "
    "(1998), σ_I² = 19.2 λ^(−7/6) (cos γ)^(−11/6) ∫ h^(5/6) C_n²(h) dh.",
)
_LARGE = Source(
    cite=_OSBORN_CITE + "§3.2, eq. 3",
    url=_OSBORN,
    quote="The scintillation index for short exposures is given by Kenyon et al. (2006) … "
    "σ²_I,se = 17.34 D^(−7/3) (cos γ)^(−3) ∫ h² C_n²(h) dh",
)
_POINT = Source(
    cite="V. Kornilov, “Useful relations for the analysis of stellar scintillation at the entrance pupil of a "
    "telescope”, J. Opt. Soc. Am. A (2021), §2, eqs. 1 and 10",
    url="https://arxiv.org/abs/2108.07319",
    quote="Note that the case of unsaturated scintillation s² ≲ 0.1 is assumed in equation (1). … "
    "Q₀(z) = 19.21 λ₀^(−7/6) z^(5/6)",
)
_INTEGRAL = Source(
    cite="V. Kornilov, “Stellar scintillation on large and extremely large telescopes”, MNRAS (2012), §2.2, eq. 3",
    url="https://arxiv.org/abs/1207.1569",
    quote="Q(z) = 9.61 ∫₀^∞ Φ(f) S(z, f) A(f) f df … In the case of monochromatic radiation with wavelength λ, the "
    "filter S(z, f) = sin²(πλz f²)/λ² … For a circular entrance aperture D it is the Airy function "
    "(2J₁(πDf)/(πDf))²",
)
_DISC = Source(
    cite="A. Tokovinin, E. Bustos and A. Berdja, “Near-ground turbulence profiles from lunar scintillometer”, "
    "MNRAS 404, 1186–1196 (2010), appendix A",
    url="https://doi.org/10.1111/j.1365-2966.2010.16367.x",
    quote="For example, a uniform disc of angular diameter θ projects to a circle of diameter θz and creates the "
    "spatial filter",
)
_FRIED = Source(
    cite="Wikipedia, “Fried parameter”, §Mathematical definition",
    url="https://en.wikipedia.org/wiki/Fried_parameter",
    quote="the Fried parameter at wavelength λ can be expressed in terms of the atmospheric turbulence strength "
    "C_n²(z′) … r₀ = [0.423 k² ∫_Path C_n²(z′) dz′]^(−3/5) where k = 2π/λ is the wavenumber.",
)
_JUPITER = Source(
    cite="Wikipedia, “Angular diameter”, §Use in astronomy, table",
    url="https://en.wikipedia.org/wiki/Angular_diameter",
    quote="Jupiter: 50.1″ – 29.8″ … Sirius: 0.005936″",
)

#: The sources' numbers, written out again, not taken from the engine.
_LAMBDA = 500e-9
_LAYER_M = 10_000.0
_FRIED_M = 0.4
#: The layer's strength, the Fried parameter's formula solved for the integral (m^(1/3)).
_STRENGTH = _FRIED_M ** (-5 / 3) / (0.423 * (2 * math.pi / _LAMBDA) ** 2)
_JUPITER_ARCSEC = 40.0
_MIRROR_M = 2.0
_PINHOLE_M = 0.002


def _large(diameter_m: float) -> float:
    return math.sqrt(17.34 * diameter_m ** (-7 / 3) * _LAYER_M**2 * _STRENGTH)


def _setup(size: float = _JUPITER_ARCSEC, altitude: float = 90.0, aperture: float = 0.006) -> engine.Setup:
    return engine.Setup(size, altitude, aperture, _FRIED_M)


def _setting(size: float = _JUPITER_ARCSEC, altitude: float = 90.0, aperture: float = 0.006) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {"size_arcsec": size, "altitude_deg": altitude, "aperture_m": aperture, "fried_m": _FRIED_M}


CASES: tuple[Case, ...] = (
    Case(
        key="patch",
        unit="m",
        expected=lambda: 0.07,
        measured=lambda: engine.figures(_setup()).patch_m,
        # The source's 0.07 has one digit; √(500 nm · 10 km) is 0.0707.
        tolerance=0.02,
        sources=(_PATCH,),
        setting=_setting(),
    ),
    Case(
        key="point",
        unit="",
        # √(19.21·λ^(−7/6)·z^(5/6)·J) = 0.2531.
        expected=lambda: math.sqrt(19.21 * _LAMBDA ** (-7 / 6) * _LAYER_M ** (5 / 6) * _STRENGTH),
        measured=lambda: engine.figures(_setup(aperture=_PINHOLE_M)).star,
        # The formula's opening is infinitely small, the page's smallest 2 mm.
        tolerance=0.005,
        sources=(_POINT, _SMALL, _FRIED),
        setting=_setting(aperture=_PINHOLE_M),
    ),
    Case(
        key="telescope",
        unit="",
        expected=lambda: _large(_MIRROR_M),
        measured=lambda: engine.figures(_setup(aperture=_MIRROR_M)).star,
        # The formula is the limit of mirrors much larger than a patch; the page keeps the whole filter.
        tolerance=0.04,
        sources=(_LARGE, _INTEGRAL, _FRIED),
        setting=_setting(aperture=_MIRROR_M),
    ),
    Case(
        key="horizon",
        unit="",
        # Half as high as the zenith, 30°: cos γ = ½; the fluctuation goes with the root of the index.
        expected=lambda: 2 ** (11 / 12),
        measured=lambda: (
            engine.figures(_setup(altitude=30.0, aperture=_PINHOLE_M)).star
            / engine.figures(_setup(aperture=_PINHOLE_M)).star
        ),
        # As for the point: 2 mm are not infinitely small.
        tolerance=0.005,
        sources=(_SMALL,),
        setting=_setting(altitude=30.0, aperture=_PINHOLE_M),
    ),
    Case(
        key="planet",
        unit="",
        # θz = 40″ · 10 km = 1.94 m in the place of the mirror's diameter.
        expected=lambda: _large(_JUPITER_ARCSEC * math.pi / 648_000 * _LAYER_M),
        measured=lambda: engine.figures(_setup()).disc,
        # As for the mirror: the formula is the limit of widths much larger than a patch.
        tolerance=0.04,
        derived=True,
        sources=(_LARGE, _DISC, _JUPITER),
        setting=_setting(),
    ),
)
