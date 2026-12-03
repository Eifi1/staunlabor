"""The window to the sky, checked: where the page's view turns from sky to
mirror against the critical angle, the window's width against Snell's window,
the squeezed sky near the rim against Snell's law, the window on the surface,
the light reflected straight up against Fresnel, and the rim's colours against
measured water.

What is measured is what the page draws: the engine's ``looking``, which says
for every line of sight whether the eye sees the sky or the mirror, the
horizon's ray as the cross-section draws it, the light let through at the
window's middle, and the rim's figures. The switch from sky to mirror is found
here by halving, the indices of measured water by Daimon and Masumura's own
formula, not the engine's Cauchy terms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import window as engine

_CRITICAL = Source(
    cite="Wikipedia, “Total internal reflection”, §“Critical angle”",
    url="https://en.wikipedia.org/wiki/Total_internal_reflection",
    quote='For light waves incident from an "internal" medium with a single refractive index n1, to an "external" '
    "medium with a single refractive index n2, the critical angle is given by θc=arcsin(n2/n1) and is defined if "
    "n2 ≤ n1. … According to Eq. (4), for incidence from water (n1 ≈ 1.333) to air (n2 ≈ 1), we have θc ≈ 48.6°",
)
_CONE = Source(
    cite="Wikipedia, “Total internal reflection”, §“Everyday examples”",
    url="https://en.wikipedia.org/wiki/Total_internal_reflection",
    quote="If the water is calm, the surface outside the critical angle (measured from the vertical) appears "
    "mirror-like, reflecting objects below. The region above the water cannot be seen except overhead, where the "
    "hemispherical field of view is compressed into a conical field known as Snell's window, whose angular "
    "diameter is twice the critical angle (cf. Fig. 6).",
)
_SNELLS_WINDOW = Source(
    cite="Wikipedia, “Snell's window”, §“Image formation”",
    url="https://en.wikipedia.org/wiki/Snell%27s_window",
    quote="Due to refraction at the air/water boundary, Snell's window compresses a 180° angle of view above water "
    "to a 97° angle of view below water, similar to the effect of a fisheye lens.",
)
_SQUEEZE = Source(
    cite="Wikipedia, “Total internal reflection”, §“Everyday examples”",
    url="https://en.wikipedia.org/wiki/Total_internal_reflection",
    quote="The field of view above the water is theoretically 180° across, but seems less because as we look closer "
    "to the horizon, the vertical dimension is more strongly compressed by the refraction; e.g., by Eq. (3), for "
    "air-to-water incident angles of 90°, 80°, and 70°, the corresponding angles of refraction are 48.6° (θcr in "
    "Fig. 6), 47.6°, and 44.8°, indicating that the image of a point 20° above the horizon is 3.8° from the edge "
    "of Snell's window while the image of a point 10° above the horizon is only 1° from the edge.",
)
_NORMAL = Source(
    cite="Wikipedia, “Fresnel equations”, §“Normal incidence”",
    url="https://en.wikipedia.org/wiki/Fresnel_equations",
    quote="For the case of normal incidence, θi = θt = 0, and there is no distinction between s and p "
    "polarization. Thus, the reflectance simplifies to R₀ = |(n₁ − n₂)/(n₁ + n₂)|².",
)
_DARK_RIM = Source(
    cite="Wikipedia, “Snell's window”, §“Image formation”",
    url="https://en.wikipedia.org/wiki/Snell%27s_window",
    quote="The brightness of this image falls off to nothing at the circumference/horizon because more of the "
    "incident light at low grazing angles is reflected rather than refracted (see Fresnel equations).",
)
_WATER = Source(
    cite="M. Daimon and A. Masumura, “Measurement of the refractive index of distilled water from the near-infrared "
    "region to the ultraviolet region”, Appl. Opt. 46, 3811 (2007), through the RefractiveIndex.INFO database: "
    "its data file for water at 20.0 °C (formula 2, its Sellmeier form)",
    url="https://raw.githubusercontent.com/polyanskiy/refractiveindex.info-database/master/database/data/main/H2O/nk/"
    "Daimon-20.0C.yml",
    quote="High performance liquid chromatography (HPLC) distilled water at 20.0 °C. … type: formula 2 … "
    "wavelength_range: 0.182 1.129 … coefficients: 0 5.684027565E-1 5.101829712E-3 1.726177391E-1 1.821153936E-2 "
    "2.086189578E-2 2.620722293E-2 1.130748688E-1 1.069792721E1",
)
_SELLMEIER_FORM = Source(
    cite="Wikipedia, “Sellmeier equation”, §“Description”",
    url="https://en.wikipedia.org/wiki/Sellmeier_equation",
    quote="In its original and the most general form, the Sellmeier equation is given as n²(λ) = 1 + Σᵢ Bᵢλ²/(λ² − Cᵢ), "
    "where n is the refractive index, λ is the wavelength, and Bi and Ci are experimentally determined Sellmeier "
    "coefficients. These coefficients are usually quoted for λ in micrometres.",
)
_LINES = Source(
    cite="Wikipedia, “Abbe number”",
    url="https://en.wikipedia.org/wiki/Abbe_number",
    quote="where nC, nd, and nF are the refractive indices of the material at the wavelengths of the Fraunhofer's "
    "C, d, and F spectral lines (656.3 nm, 587.56 nm, and 486.1 nm, respectively).",
)
_FRINGE = Source(
    cite="Wikipedia, “Total internal reflection”, §“Everyday examples”",
    url="https://en.wikipedia.org/wiki/Total_internal_reflection",
    quote="One can even discern the color-fringing of the edge of Snell's window, due to variation of the refractive "
    "index, hence of the critical angle, with wavelength (see Dispersion).",
)

_POOL = engine.Pool()
#: Air above the water.
_AIR = 1.0
#: Daimon and Masumura's water at 20.0 °C: the data file's coefficients after its
#: leading 0 (nothing added to ``n² − 1``), in pairs ``Bᵢ, Cᵢ`` of the Sellmeier
#: form ``n² − 1 = Σ Bᵢλ²/(λ² − Cᵢ)``, λ in µm, ``Cᵢ`` not squared ("formula 2";
#: the database's page for it writes the same sum out with these numbers).
_SELLMEIER = (
    (5.684027565e-1, 5.101829712e-3),
    (1.726177391e-1, 1.821153936e-2),
    (2.086189578e-2, 2.620722293e-2),
    (1.130748688e-1, 1.069792721e1),
)
#: Fraunhofer's C and F lines, nm, as the source gives them.
_C_NM = 656.3
_F_NM = 486.1


def _is_sky(seen: float) -> bool:
    return engine.looking(_POOL, seen).kind == "sky"


def _switch_deg() -> float:
    """The angle from the vertical where the page's view turns from sky to
    mirror, halved 80 times between 30° and 70°."""
    return bisect(_is_sky, 30.0, 70.0, 80)


def _critical_by_hand() -> float:
    """θc = arcsin(n₂/n₁), from water into air."""
    return math.degrees(math.asin(_AIR / _POOL.index))


def _squeezed_by_hand(elevation: float) -> float:
    """How far from the edge a point ``elevation`` above the horizon is seen:
    θc less its angle of refraction, sin θ₂ = sin θ₁/n, θ₁ = 90° − elevation."""
    return _critical_by_hand() - math.degrees(math.asin(math.sin(math.radians(90.0 - elevation)) / _POOL.index))


def _squeezed_drawn(elevation: float) -> float:
    """The same on the page: where its view turns to mirror, less where it sees that elevation."""
    return _switch_deg() - engine.seen_deg(_POOL.index, elevation)


def _horizon_on_surface() -> float:
    """Where the cross-section's horizon ray meets the surface, out from above the eye."""
    return engine.surface_x_m(_POOL, engine.seen_deg(_POOL.index, 0.0))


def _radius_by_hand() -> float:
    """A cone of half-angle θc from the eye ``d`` deep meets the surface ``d·tan θc`` out."""
    return _POOL.eye_m * math.tan(math.asin(_AIR / _POOL.index))


def _normal_by_hand() -> float:
    """R₀ = ((n₁ − n₂)/(n₁ + n₂))², air into water."""
    return ((_AIR - _POOL.index) / (_AIR + _POOL.index)) ** 2


def _measured_water(nm: float) -> float:
    """Daimon and Masumura's water at ``nm``."""
    lam2 = (nm / 1000.0) ** 2
    return math.sqrt(1 + sum(b * lam2 / (lam2 - c) for b, c in _SELLMEIER))


def _fringe_by_hand() -> float:
    """The rim for red (C) less the rim for blue (F), each arcsin(1/n) in measured water."""
    red = math.degrees(math.asin(_AIR / _measured_water(_C_NM)))
    blue = math.degrees(math.asin(_AIR / _measured_water(_F_NM)))
    return red - blue


def _setting(**changes: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the exhibit's pool, as changed."""
    pool = {
        "eye_m": _POOL.eye_m,
        "bottom_m": _POOL.bottom_m,
        "index": _POOL.index,
        "dispersion_nm2": _POOL.dispersion_nm2,
    }
    pool.update(changes)
    return pool


CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="°",
        expected=_critical_by_hand,
        measured=_switch_deg,
        # Halved 80 times between 30° and 70°: to the last bits of a sine.
        tolerance=1e-12,
        sources=(_CRITICAL,),
        setting=_setting(),
    ),
    Case(
        key="span",
        unit="°",
        expected=lambda: 2 * _critical_by_hand(),
        measured=lambda: engine.figures(_POOL).across_deg,
        # The same arcsine on both sides: rounding.
        tolerance=1e-14,
        sources=(_CONE, _SNELLS_WINDOW),
        setting=_setting(),
    ),
    Case(
        key="squeeze",
        unit="°",
        expected=lambda: _squeezed_by_hand(20.0),
        measured=lambda: _squeezed_drawn(20.0),
        # The switch halved to the last bits, less two arcsines: the difference
        # of two numbers near 45° loses a digit or so of its own size.
        tolerance=1e-12,
        sources=(_SQUEEZE,),
        setting=_setting(),
    ),
    Case(
        key="radius",
        unit="m",
        expected=_radius_by_hand,
        measured=_horizon_on_surface,
        # A tangent of an arcsine, taken once in degrees and once in radians.
        tolerance=1e-13,
        sources=(_CONE,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="straight_up",
        unit="",
        expected=_normal_by_hand,
        measured=lambda: 1 - engine.transmitted(_POOL.index, 90.0),
        # Fresnel's two formulas at a cosine of 1 and a sine of 6·10⁻¹⁷: rounding.
        tolerance=1e-12,
        sources=(_NORMAL, _DARK_RIM),
        setting=_setting(),
    ),
    Case(
        key="fringe",
        unit="°",
        expected=_fringe_by_hand,
        measured=lambda: engine.figures(_POOL).fringe_deg,
        # The page's water is Cauchy's two terms through 1.333; measured water
        # at 20 °C stands 0.0003 higher, and its spread between C and F
        # differs by a third of a per cent.
        tolerance=0.005,
        sources=(_WATER, _SELLMEIER_FORM, _LINES, _FRINGE),
        derived=True,
        setting=_setting(),
    ),
)
