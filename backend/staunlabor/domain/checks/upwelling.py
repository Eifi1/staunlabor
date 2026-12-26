"""The wind pushes the water sideways, checked: how much water leaves the coast, how far from it the layers bend, when the
cold water is up and how wide its strip is after 30 days, how fast it rises, and that Ekman's spiral, summed over the
depth, goes off at right angles to the wind.

Read on 2026-12-26: R. H. Stewart's *Introduction to Physical Oceanography* (2008), chapters 4 and 9; B. Cushman-Roisin,
L. Asplin and H. Svendsen (1994), whose equations 49 and 50 are the classical ones of G. T. Csanady (1977) for one coast
and a deep sea (Csanady's own paper stands behind a paywall and was not read); R. Preller and J. J. O'Brien (1980), the
model of the sea off Peru whose layers the page takes; English Wikipedia's "Upwelling" for the speed seen in nature and
"Coriolis frequency" for the earth's turning.

There is no time loop: the page draws the browser port (``simulate/upwelling.ts``), held to this engine; what is measured
here is the engine's :func:`figures`. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ekman_transport as engine

_S_CITE = "R. H. Stewart, “Introduction to Physical Oceanography” (Texas A&M University, 2008)"
_S_URL = "https://www.colorado.edu/oclab/sites/default/files/attached-files/stewart_textbook.pdf"
_C_CITE = (
    "B. Cushman-Roisin, L. Asplin, H. Svendsen, “Upwelling in broad fjords”, Continental Shelf Research 14, "
    "1701–1721 (1994)"
)
_C_URL = "https://www.cushman.host.dartmouth.edu/papers/1994-Continental%20Shelf%20Research-Broad%20Fjords.pdf"
_P_CITE = (
    "R. Preller, J. J. O’Brien, “The Influence of Bottom Topography on Upwelling off Peru”, Journal of Physical "
    "Oceanography 10, 1377–1398 (1980)"
)
_P_URL = "https://www.coaps.fsu.edu/bios/80-5.pdf"

_TRANSPORT = Source(
    cite=f"{_S_CITE}, eq. (9.26), p. 144",
    url=_S_URL,
    quote="f MEx = Tyz (0) […] Notice that the transport is perpendicular to the wind stress, and to the right of the "
    "wind in the northern hemisphere.",
)
_VOLUME = Source(
    cite=f"{_S_CITE}, p. 144",
    url=_S_URL,
    quote="Volume transport Q is the mass transport divided by the density of water and multiplied by the width "
    "perpendicular to the transport.",
)
_STRESS = Source(
    cite=f"{_S_CITE}, eq. (4.2) and (4.3), pp. 48–49",
    url=_S_URL,
    quote="T = ρa CD U10² where ρa = 1.3 kg/m³ is the density of air […] 1000 CD = 0.60 + 0.071 U10 (6 ≤ U10 ≤ 26 m/s)",
)
_CORIOLIS = Source(
    cite="Wikipedia, “Coriolis frequency”",
    url="https://en.wikipedia.org/wiki/Coriolis_frequency",
    quote="is equal to twice the rotation rate Ω of the Earth multiplied by the sine of the latitude φ. […] "
    "(Ω = 7.2921 × 10⁻⁵ rad/s)",
)
_IMPULSE = Source(
    cite=f"{_C_CITE}, eq. (6)",
    url=_C_URL,
    quote="If, moreover, the wind stress is spatially uniform […], the integral in (4) can be easily evaluated from a "
    "time series of the wind stress: I = (1/ρ1H1) ∫ τ(t) dt",
)
_SURFACES = Source(
    cite=f"{_C_CITE}, eq. (49) and (50)",
    url=_C_URL,
    quote="Finally, in the case of a fjord that is both very wide (L >> R) and very deep (H2 >> H1), the common "
    "asymptotic limits of (43), (44), (47) and (48) are: I ≤ √(g′H1), a = I/f − R.",
)
_RADIUS = Source(
    cite=f"{_C_CITE}, after eq. (43)",
    url=_C_URL,
    quote="where R1 = (g′H1)^(1/2)/f is the appropriate radius of deformation. Should this condition not be satisfied, "
    "outcropping occurs and the upwelling front is found at the distance a from the coast",
)
_PERU = Source(
    cite=f"{_P_CITE}, p. 1391",
    url=_P_URL,
    quote="The baroclinic radius of deformation is ~25.7 km.",
)
_LAYERS = Source(
    cite=f"{_P_CITE}, table 1",
    url=_P_URL,
    quote="Initial upper layer thickness H1 50 m […] Coriolis parameter at 15°S latitude f0 −0.3764 × 10⁻⁴ s⁻¹ […] "
    "Reduced gravity g′ 2 × 10⁻² m s⁻²",
)
_SPEED = Source(
    cite="Wikipedia, “Upwelling”, §Coastal",
    url="https://en.wikipedia.org/wiki/Upwelling",
    quote="Normally, this upwelling process occurs at a rate of about 5–10 meters per day, but the rate and proximity of "
    "upwelling to the coast can be changed due to the strength and distance of the wind.",
)
_SPIRAL = Source(
    cite=f"{_S_CITE}, eq. (9.9), (9.10) and (9.15), pp. 137–139",
    url=_S_URL,
    quote="u = V0 exp(az) cos(π/4 + az), v = V0 exp(az) sin(π/4 + az) when the wind is blowing to the north (T = Tyz). "
    "The constants are V0 = T/√(ρw² f Az) and a = √(f/2Az) […] DE = √(2π² Az/f)",
)

#: The sources' numbers and the page's coast, written out again by hand, not taken from the engine.
_DAY = 86_400.0
_RHO = 1027.0
_U = 6.5
_H = 50.0
_G = 0.02
_F = 2 * 7.2921e-5 * math.sin(math.radians(15))
_TAU = 1.3 * (0.60 + 0.071 * _U) / 1000 * _U**2
_DAYS = 30.0
_PAGE = engine.Coast()
_STEPS = 20_000


def _summed() -> float:
    """What Ekman's layers carry at right angles to the wind, m²/s, summed one by one to five times the depth the wind
    reaches, where a ten-millionth is left."""
    depth = 0.2 * math.sqrt(_TAU / _RHO) / _F
    viscosity = _F * depth**2 / (2 * math.pi**2)
    top = _TAU / math.sqrt(_RHO**2 * _F * viscosity)
    a = math.sqrt(_F / (2 * viscosity))
    thick = 5 * depth / _STEPS
    layers = (-(k + 0.5) * thick for k in range(_STEPS))
    return sum(top * math.exp(a * z) * math.cos(math.pi / 4 + a * z) * thick for z in layers)


def _setting(days: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's coast on the case's day."""
    return {**asdict(_PAGE), "days": days}


CASES: tuple[Case, ...] = (
    Case(
        key="transport",
        unit="m²/s",
        # 0.0583 N/m² / (1027 kg/m³ · 3.775·10⁻⁵ 1/s) = 1.504 m³/s for every metre of coast.
        expected=lambda: _TAU / (_RHO * _F),
        measured=lambda: engine.figures(_PAGE, 0).transport_m2_s,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_TRANSPORT, _VOLUME, _STRESS, _CORIOLIS),
        setting=_setting(0.0),
    ),
    Case(
        key="radius",
        unit="km",
        expected=lambda: 25.7,
        measured=lambda: engine.figures(_PAGE, 0).radius_km,
        # 26.5 km: the page's sea is infinitely deep, that of the source 800 m, which makes 3 % less.
        tolerance=0.04,
        sources=(_PERU, _LAYERS, _RADIUS),
        setting=_setting(0.0),
    ),
    Case(
        key="surfaces",
        unit="d",
        # √(0.02 · 50) = 1 m/s; the wind gives 0.0583/(1027 · 50) = 1.135·10⁻⁶ m/s², so 10.2 days.
        expected=lambda: math.sqrt(_G * _H) * _RHO * _H / _TAU / _DAY,
        measured=lambda: engine.figures(_PAGE, 0).surface_days,
        # The source's condition solved for the time.
        tolerance=1e-9,
        sources=(_SURFACES, _IMPULSE, _LAYERS),
        setting=_setting(10.0),
    ),
    Case(
        key="front",
        unit="km",
        # I = 2.943 m/s after 30 days: 2.943/3.775·10⁻⁵ = 78.0 km, less R = 26.5 km.
        expected=lambda: (_TAU * _DAYS * _DAY / (_RHO * _H) - math.sqrt(_G * _H)) / _F / 1000,
        measured=lambda: engine.figures(_PAGE, _DAYS).front_km,
        # The source's equation 50 by another hand.
        tolerance=1e-9,
        sources=(_SURFACES, _RADIUS, _IMPULSE),
        setting=_setting(_DAYS),
    ),
    Case(
        key="rise",
        unit="m/d",
        # 1.504 m²/s brought up over 26.5 km: 4.90 m a day at the coast, at the lower end of what Wikipedia gives.
        expected=lambda: _TAU / (_RHO * _F) / (math.sqrt(_G * _H) / _F) * _DAY,
        measured=lambda: (_H - engine.figures(_PAGE, 5.0).coast_m) / 5.0,
        # The layer at the coast thins evenly, so the mean over five days is the speed.
        tolerance=1e-9,
        sources=(_SPEED, _TRANSPORT, _RADIUS),
        derived=True,
        setting=_setting(5.0),
    ),
    Case(
        key="spiral",
        unit="m²/s",
        expected=_summed,
        measured=lambda: engine.figures(_PAGE, 0).transport_m2_s,
        # 20 000 layers down to five depths: what is left out and the steps together stay under a millionth.
        tolerance=1e-6,
        sources=(_SPIRAL, _TRANSPORT),
        derived=True,
        setting=_setting(0.0),
    ),
)
