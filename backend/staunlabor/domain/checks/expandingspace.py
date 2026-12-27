"""The stars that were too faint, checked: the matter of the best universe without a bend against what the measurement's
own authors found from all 740 supernovae; the slowing against its formula; the light expected in two universes without
dark energy against Mattig's closed formula (derived: the page gives light against the empty universe's); and two times
against closed integrals (derived).

Read on 2026-12-26: Betoule and others 2014 (arXiv:1401.4064), its abstract, §6 and appendices E and F with both tables;
Riess and others 1998 (arXiv:astro-ph/9805201), §§4 and 5; Perlmutter and others 1999 (arXiv:astro-ph/9812133), the
abstract; Riess and others 2004 (arXiv:astro-ph/0402512), the abstract; Nielsen, Guffanti and Sarkar 2016
(arXiv:1506.01354), the abstract; Rubin and Hayden 2016 (arXiv:1610.08972), in part; Hogg, "Distance measures in
cosmology" (arXiv:astro-ph/9905116), in part; Wikipedia's "Mattig formula", "Accelerating expansion of the universe" and
"Type Ia supernova", in part. Not read: Mattig's paper of 1958.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import supernova_expansion as engine

_JLA = (
    "M. Betoule and others, “Improved cosmological constraints from a joint analysis of the SDSS-II and SNLS supernova "
    "samples”, Astronomy & Astrophysics 568, A22 (2014)"
)
_FLAT = Source(
    cite=f"{_JLA}, abstract",
    url="https://arxiv.org/abs/1401.4064",
    quote="For a flat ΛCDM cosmology, we find Ω_m = 0.295 ± 0.034 (stat+sys)",
)
_BINNED = Source(
    cite=f"{_JLA}, appendix E",
    url="https://arxiv.org/abs/1401.4064",
    quote="Cosmological models predicting isotropic luminosity distances evolving smoothly with redshifts can be fitted "
    "directly to the binned distance estimates. … We warn that the normalization parameter M must be left free in the fit",
)
_SLOWING = Source(
    cite="A. G. Riess and others, “Observational evidence from supernovae for an accelerating universe and a cosmological "
    "constant”, Astronomical Journal 116, 1009 (1998), §4.2",
    url="https://arxiv.org/abs/astro-ph/9805201",
    quote="We have derived estimates of q₀ within a two-component model where q₀ = Ω_M/2 − Ω_Λ. … negative values for the "
    "current deceleration (i.e., accelerations) are generated only by a positive cosmological constant",
)
_FIRST = Source(
    cite="A. G. Riess and others (1998), abstract",
    url="https://arxiv.org/abs/astro-ph/9805201",
    quote="The distances of the high-redshift SNe Ia are, on average, 10% to 15% farther than expected in a low mass "
    "density (Ω_M=0.2) Universe without a cosmological constant.",
)
_SURE = Source(
    cite="D. Rubin, B. Hayden, “Is the expansion of the universe accelerating? All signs point to yes”, Astrophysical "
    "Journal Letters 833, L30 (2016), abstract",
    url="https://arxiv.org/abs/1610.08972",
    quote="Analyzing the Joint Light-curve Analysis supernova sample, we find 4.2σ evidence for acceleration with SNe Ia "
    "alone, and 11.2σ in a flat universe.",
)
_TURN = Source(
    cite="A. G. Riess and others, “Type Ia supernova discoveries at z > 1 from the Hubble Space Telescope”, Astrophysical "
    "Journal 607, 665 (2004), abstract",
    url="https://arxiv.org/abs/astro-ph/0402512",
    quote="Using a simple model of the expansion history, the transition between the two epochs is constrained to be at "
    "z = 0.46 ± 0.13.",
)
_MATTIG = Source(
    cite="Wikipedia, “Mattig formula”",
    url="https://en.wikipedia.org/wiki/Mattig_formula",
    quote="D_L = R₀r₁(1+z) = c/(H₀q₀²) [q₀z+(q₀−1)(−1+√(1+2q₀z))] … When q₀=0 we get another expression for luminosity "
    "distance using Taylor expansion, D_L = c/H₀ (z+z²/2)",
)
_LOOKBACK = Source(
    cite="D. W. Hogg, “Distance measures in cosmology” (1999), §10",
    url="https://arxiv.org/abs/astro-ph/9905116",
    quote="The lookback time t_L to an object is the difference between the age t₀ of the Universe now (at observation) and "
    "the age t_e of the Universe at the time the photons were emitted (according to the object). … "
    "t_L = t_H ∫₀ᶻ dz′/((1+z′) E(z′))",
)
#: The redshift of the point the page opens with.
_Z = engine.POINTS[24][0]


def _setting(matter: float, dark: float) -> dict[str, float | str]:
    return {"matter": matter, "dark": dark, "point": 24.0}


def _shown(matter: float, dark: float) -> engine.Figures:
    return engine.figures(engine.Setup(matter, dark, 24))


def _mattig_pct(matter: float) -> float:
    """The light in a universe of matter alone against the empty one's, percent: the distances' ratio squared."""
    q = matter / 2
    distance = (q * _Z + (q - 1) * (math.sqrt(1 + 2 * q * _Z) - 1)) / q**2
    return 100 * ((_Z + _Z**2 / 2) / distance) ** 2


def _turned_gyr(matter: float) -> float:
    """How long a flat universe has been speeding up: its age less the age at which ``q`` was naught."""
    dark = 1 - matter
    whole = math.asinh(math.sqrt(dark / matter)) - math.asinh(math.sqrt(0.5))
    return 2 / (3 * math.sqrt(dark)) * whole * engine.HUBBLE_GYR / engine.HUBBLE


CASES: tuple[Case, ...] = (
    Case(
        key="flat",
        unit="",
        expected=lambda: 0.295,
        measured=engine.best_flat,
        # The authors' own error; the 31 points give 0.2945.
        tolerance=0.034 / 0.295,
        sources=(_FLAT, _BINNED),
        setting=_setting(0.29, 0.71),
    ),
    Case(
        key="slowing",
        unit="",
        expected=lambda: 0.3 / 2 - 0.7,
        measured=lambda: _shown(0.3, 0.7).slowing,
        tolerance=1e-9,
        sources=(_SLOWING, _FIRST, _SURE),
        setting=_setting(0.3, 0.7),
    ),
    Case(
        key="matter",
        unit="%",
        expected=lambda: _mattig_pct(1.0),
        measured=lambda: _shown(1.0, 0.0).expected_pct,
        tolerance=1e-6,
        sources=(_MATTIG,),
        derived=True,
        setting=_setting(1.0, 0.0),
    ),
    Case(
        key="open",
        unit="%",
        expected=lambda: _mattig_pct(0.3),
        measured=lambda: _shown(0.3, 0.0).expected_pct,
        tolerance=1e-6,
        sources=(_MATTIG,),
        derived=True,
        setting=_setting(0.3, 0.0),
    ),
    Case(
        key="travel",
        unit="Gyr",
        # 2/3 of 13.97 thousand million years, less the part before the light left.
        expected=lambda: 2 / 3 * engine.HUBBLE_GYR / engine.HUBBLE * (1 - (1 + _Z) ** -1.5),
        measured=lambda: _shown(1.0, 0.0).travel_gyr,
        tolerance=1e-6,
        sources=(_LOOKBACK,),
        derived=True,
        setting=_setting(1.0, 0.0),
    ),
    Case(
        key="turned",
        unit="Gyr",
        expected=lambda: _turned_gyr(0.3),
        measured=lambda: _shown(0.3, 0.7).turn_gyr or 0.0,
        tolerance=1e-6,
        sources=(_SLOWING, _LOOKBACK, _TURN),
        derived=True,
        setting=_setting(0.3, 0.7),
    ),
)
