"""The magnet on the sun, checked: how far 2900 gauss put a line's outer parts apart, against the formula in Å and gauss; the
field in Hale's own pair of 0.252 Å, against the 2900 gauss he found by comparing with his laboratory; the width heat alone
gives a line, against Wikipedia's formula; the field along the line of sight from the two senses of circular light, against the
centre-of-gravity method (derived, the two pictures added up here); half the field at the spot's edge, against Beckers and
Schröter's profile; and the field from which two lines begin to part (derived).

Read on 2026-12-25: Hale's paper in the scan at NASA's Astrophysics Data System, whose text layer has slips in the tables, so
the numbers were taken from the running text and from table I's row; the arXiv papers as PDF, the parts used; Wikipedia as
wikitext. Beckers and Schröter's own paper (Solar Physics 10, 384, 1969) was not read: Neukirch and Martens give its formula.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import zeeman_splitting as engine

_URL_HALE = "https://articles.adsabs.harvard.edu/pdf/1908ApJ....28..315H"

_SPLIT = Source(
    cite="C. Komori, J. M. Brewer and L. L. Zhao, “The Effects of Sunspots on Spectral Line Shapes in the Visible”, "
    "arXiv:2508.09030, equation 1",
    url="https://arxiv.org/abs/2508.09030",
    quote="Δλij = 4.67 · 10⁻¹³ λ0² (gL mJi − gL mJj) B … where gL is the dimensionless Landé factor, λ0 is the rest-frame "
    "wavelength in units of Å, B is the magnetic field strength in Gauss",
)
_LINES = Source(
    cite="C. Quintero Noda et al., “Diagnostic capabilities of spectropolarimetric observations for understanding solar "
    "phenomena I”, arXiv:2106.05084, table 1",
    url="https://arxiv.org/abs/2106.05084",
    quote="Fe I 6302.4932 … g1 2.50, g2 0.00, ḡ 2.50",
)
_HALE = Source(
    cite="G. E. Hale, “On the Probable Existence of a Magnetic Field in Sun-Spots”, Astrophysical Journal 28, 315 (1908), p. 327",
    url=_URL_HALE,
    quote="The mean value of this ratio, 5.1, gives an approximate measure of the strength of the field in spots, which "
    "comes out about 2900 gausses.",
)
_HALE_PAIR = Source(
    cite="G. E. Hale, as above, table I, iron doublets: wave-length, separation in the spark, in the spot, ratio",
    url=_URL_HALE,
    quote="6302.71 … 1.230 … 0.252 … 4.9",
)
_HALE_ERROR = Source(
    cite="G. E. Hale, as above, p. 327, on the laboratory's field of about 15,000 gausses",
    url=_URL_HALE,
    quote="This value of the field strength may be in error by 1000 gausses, because of the disturbing effect of the iron "
    "electrodes.",
)
_DOPPLER = Source(
    cite="Wikipedia, “Doppler broadening”, §Thermal Doppler broadening",
    url="https://en.wikipedia.org/wiki/Doppler_broadening",
    quote="full width at half maximum (FWHM) Δf_FWHM = √(8kT ln 2/(mc²)) f0",
)
_GRAVITY = Source(
    cite="J. C. del Toro Iniesta and B. Ruiz Cobo, “Inversion of the radiative transfer equation for polarized light”, "
    "arXiv:1610.10039, equation 58",
    url="https://arxiv.org/abs/1610.10039",
    quote="B_LOS = β_B (λ+ − λ−)/2 … where β_B = 1/C … and C = 4.67 · 10⁻¹³ λ0² g_eff",
)
_PROFILE = Source(
    cite="T. Neukirch and P. C. H. Martens, “An approximate self-consistent theory of the magnetic field of fluted "
    "penumbrae”, arXiv:astro-ph/9711351, equation 36",
    url="https://arxiv.org/abs/astro-ph/9711351",
    quote="B(r) = B0/(1 + (r/L)²). This is the radial dependence of the field strength deduced by Beckers & Schröter (1969) "
    "from their observations.",
)

#: The sources' numbers, not taken from the engine.
_ANGSTROM = 6302.4932
_PM_PER_GAUSS = 4.67e-13 * _ANGSTROM**2 * 2.5 * 100
_THERMAL = math.sqrt(8 * 1.380649e-23 * 4000 * math.log(2) / (55.845 * 1.66053906892e-27)) / 299_792_458.0

_START = engine.Spot()
_ALONG = engine.Spot(angle_deg=0.0)
_STILL = engine.Spot(motion_km_s=0.0)
_EDGE = engine.Spot(across=1.0)


def _setting(spot: engine.Spot, ruler_pm: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    out: dict[str, float | str] = {
        "line": spot.line,
        "field_t": spot.field_t,
        "angle_deg": spot.angle_deg,
        "kelvin": spot.kelvin,
        "motion_km_s": spot.motion_km_s,
        "across": spot.across,
        "filter": spot.filter,
    }
    return out if ruler_pm is None else {**out, "ruler_pm": ruler_pm}


def _centre_pm(sense: engine.Filter) -> float:
    """The centre of gravity of the dark line as the page draws it behind the filter, added up in steps of 0.05 pm."""
    spot = engine.Spot(filter=sense)
    steps = [k * 0.05 for k in range(-1200, 1201)]
    dark = [1 - engine.light(spot, x) for x in steps]
    return sum(x * d for x, d in zip(steps, dark, strict=True)) / sum(dark)


CASES: tuple[Case, ...] = (
    Case(
        key="apart",
        unit="pm",
        # 2 · 4.67e-13 · 6302.4932² · 2.5 · 2900 Å = 0.26897 Å = 26.897 pm.
        expected=lambda: 2 * _PM_PER_GAUSS * 2900,
        measured=lambda: engine.figures(_START).apart_pm,
        # The source rounds e/(4π·m·c) to three digits, 4.67 for 4.6686.
        tolerance=5e-4,
        sources=(_SPLIT, _LINES),
        setting=_setting(_START),
    ),
    Case(
        key="hale",
        unit="T",
        expected=lambda: 0.29,
        # 0.252 Å = 25.2 pm: 0.2718 T.
        measured=lambda: engine.ruler_t("fe6302", 25.2) or 0.0,
        # Hale's own doubt about his laboratory's field, 1000 of 15,000 gauss, goes into his result in proportion.
        tolerance=1 / 15,
        sources=(_HALE, _HALE_PAIR, _HALE_ERROR),
        setting=_setting(_ALONG, 25.2),
    ),
    Case(
        key="heat",
        unit="pm",
        # √(8 · k · 4000 K · ln 2/(55.845 u))/c · 630 249 pm = 3.820 pm.
        expected=lambda: _THERMAL * _ANGSTROM * 100,
        measured=lambda: engine.figures(_STILL).wide_pm,
        tolerance=1e-9,
        sources=(_DOPPLER,),
        setting=_setting(_STILL),
    ),
    Case(
        key="edge",
        unit="T",
        expected=lambda: 0.29 / (1 + 1.0**2),
        measured=lambda: engine.figures(_EDGE).here_t,
        tolerance=1e-12,
        sources=(_PROFILE,),
        setting=_setting(_EDGE),
    ),
    Case(
        key="gravity",
        unit="T",
        # The field's part along the line of sight: 0.29 T · cos 60° = 0.145 T.
        expected=lambda: 0.29 * math.cos(math.radians(60)),
        measured=lambda: (_centre_pm("one") - _centre_pm("other")) / 2 / _PM_PER_GAUSS / 1e4,
        # The source's 4.67 again.
        tolerance=5e-4,
        sources=(_GRAVITY, _LINES),
        derived=True,
        setting=_setting(engine.Spot(filter="one")),
    ),
    Case(
        key="parting",
        unit="T",
        # Heat and 2 km/s: 1/e at 4.7899 pm; √2 times that apart: 0.0731 T.
        expected=lambda: (
            math.sqrt(_THERMAL**2 / (4 * math.log(2)) + (2000 / 299_792_458.0) ** 2)
            * _ANGSTROM
            * 100
            / math.sqrt(2)
            / _PM_PER_GAUSS
            / 1e4
        ),
        measured=lambda: engine.figures(_ALONG).parts_from_t or 0.0,
        tolerance=5e-4,
        sources=(_DOPPLER, _SPLIT),
        derived=True,
        # A little above: from 0.085 T on the page counts two lines, for each must stand out by engine.STANDS_OUT.
        setting=_setting(engine.Spot(field_t=0.09, angle_deg=0.0)),
    ),
)
