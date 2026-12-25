"""The shrimp with the bang, checked: the bubble's largest radius under the paper's own pressure drop, against the paper's;
the pressure drop of a 25 m/s jet, against its ``½ρv²``; Rayleigh's time for its bubble, against his formula; the measured
bang's level at the hydrophone and at a metre, against Wikipedia's 218 and 190 dB; and the depth at which such a jet makes
no bubble any more (derived).

The paper (*Science* 289, 2114, 2000) was read in full from the Internet Archive's copy of the authors' own file, which
their university no longer serves. The 80 kPa are not in its text; Wikipedia gives them and cites it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cavitation_shrimp as engine

_PAPER = "M. Versluis, B. Schmitz, A. von der Heydt, D. Lohse, “How Snapping Shrimp Snap: Through Cavitating Bubbles”"
_URL_PAPER = "https://doi.org/10.1126/science.289.5487.2114"
_URL_WIKI = "https://en.wikipedia.org/wiki/Alpheidae"
_URL_FALL = "https://arxiv.org/abs/1205.4202"

_GROWS = Source(
    cite=f"{_PAPER}, Science 289 (2000), p. 2116",
    url=_URL_PAPER,
    quote="As the pressure decreases, the bubble begins to grow up to a maximum radius of ∼3.6 mm. There is a time delay "
    "through inertia: At maximum bubble radius, the pressure has already risen again to the ambient pressure P0.",
)
_FITTED = Source(
    cite=f"{_PAPER}, figure 3",
    url=_URL_PAPER,
    quote="The model parameters (Pa = 2.2 × 10⁵ Pa and σ = 360 μs) were fitted to match the theoretical radius with the "
    "experimentally determined equivalent bubble radius of the ellipsoidal cavitation bubble",
)
_DROP = Source(
    cite=f"{_PAPER}, p. 2116",
    url=_URL_PAPER,
    quote="Therefore, we estimate the magnitude of the pressure drop as Pa ∼ (1/2)ρv²max. With the above water jet "
    "velocity, Pa ∼ 3 × 10⁵ Pa.",
)
_BELOW = Source(
    cite=f"{_PAPER}, p. 2116",
    url=_URL_PAPER,
    quote="As the pressure P(t) drops below the vapor pressure of water (Pvap = 2 × 10³ Pa), cavitation occurs.",
)
_FALL = Source(
    cite="D. Obreschkow, M. Bruderer, M. Farhat, “Analytical Approximations for the Collapse of an Empty Spherical "
    "Bubble”, equation 4",
    url=_URL_FALL,
    quote="Tc = ξ R0 k^(−1/2), where ξ ≡ √(3/2) ∫₀¹ (r⁻³ − 1)^(−1/2) dr ≈ 0.914681 is a universal constant called the "
    "Rayleigh factor.",
)
_PUSHED = Source(
    cite="D. Obreschkow, M. Bruderer, M. Farhat, “Analytical Approximations for the Collapse of an Empty Spherical "
    "Bubble”, section I",
    url=_URL_FALL,
    quote="If, alternatively, k is defined as (p − pv)ρ⁻¹, the RE extends to the case of a gas-filled bubble with "
    "constant inner pressure pv.",
)
_NEAR = Source(
    cite="Wikipedia, “Alpheidae”, §Snapping mechanics",
    url=_URL_WIKI,
    quote="The resultant snap may create a cavitation bubble that generates acoustic pressures up to 80 kilopascals "
    "(12 psi) at a distance of 4 cm from the claw.",
)
_LEVELS = Source(
    cite="Wikipedia, “Alpheidae”, §Snapping mechanics",
    url=_URL_WIKI,
    quote="It corresponds to a peak pressure level of 218 decibels relative to one micropascal (dB re 1 μPa), equivalent "
    "to a zero to peak source level of 190 dB re 1 μPa m.",
)

#: The sources' numbers written out again: the pressures of the water and of its vapour, Pa, the density, kg/m³, gravity.
_AROUND, _VAPOUR, _RHO, _G = 1.0e5, 2.0e3, 1000.0, 9.80665
#: The jet whose ½ρv² is the paper's fitted 2.2·10⁵ Pa.
_FITTED_M_S = math.sqrt(2 * 2.2e5 / _RHO)
_LARGEST_M = 3.6e-3


def _snap(speed_m_s: float) -> engine.Figures:
    snap = engine.Snap(speed_m_s=speed_m_s)
    return engine.figures(snap, engine.run(snap))


def _setting(speed_m_s: float = 21.0) -> dict[str, float | str]:
    """What "Set it up" sets: the page's snap with this jet."""
    return {"speed_m_s": speed_m_s, "width_us": 360.0, "depth_m": 0.0}


CASES: tuple[Case, ...] = (
    Case(
        key="radius",
        unit="mm",
        expected=lambda: _LARGEST_M * 1000,
        measured=lambda: (_snap(_FITTED_M_S).largest_m or 0.0) * 1000,
        # A fiftieth: the paper rounds, and its equation has the water's compressibility and the vapour's balance too.
        tolerance=0.02,
        sources=(_GROWS, _FITTED),
        setting=_setting(_FITTED_M_S),
    ),
    Case(
        key="drop",
        unit="kPa",
        # ½ · 1000 kg/m³ · (25 m/s)² = 312.5 kPa.
        expected=lambda: _RHO * 25.0**2 / 2 / 1000,
        measured=lambda: _snap(25.0).drop_pa / 1000,
        tolerance=1e-9,
        sources=(_DROP,),
        setting=_setting(25.0),
    ),
    Case(
        key="fall",
        unit="µs",
        # 0.914681 · 3.6 mm · √(1000 kg/m³ / 98 kPa) = 333 µs.
        expected=lambda: 0.914681 * _LARGEST_M * math.sqrt(_RHO / (_AROUND - _VAPOUR)) * 1e6,
        measured=lambda: (_snap(_FITTED_M_S).fall_s or 0.0) * 1e6,
        # A fiftieth: the radius is the paper's rounded one, and the page's bubble begins to fall before the pressure is back.
        tolerance=0.02,
        sources=(_FALL, _PUSHED, _GROWS),
        setting=_setting(_FITTED_M_S),
    ),
    Case(
        key="near",
        unit="dB",
        expected=lambda: 218.0,
        measured=lambda: engine.loudness().near_db,
        # Half a decibel in 218: the source rounds.
        tolerance=0.0025,
        sources=(_NEAR, _LEVELS),
        setting=_setting(),
    ),
    Case(
        key="metre",
        unit="dB",
        expected=lambda: 190.0,
        measured=lambda: engine.loudness().metre_db,
        # As the level at 4 cm.
        tolerance=0.0025,
        sources=(_NEAR, _LEVELS),
        setting=_setting(),
    ),
    Case(
        key="deepest",
        unit="m",
        # (312.5 kPa − 98 kPa) / (1000 kg/m³ · 9.80665 m/s²) = 21.9 m.
        expected=lambda: (_RHO * 25.0**2 / 2 - (_AROUND - _VAPOUR)) / (_RHO * _G),
        measured=lambda: _snap(25.0).deepest_m or 0.0,
        tolerance=1e-9,
        sources=(_DROP, _BELOW),
        derived=True,
        setting=_setting(25.0),
    ),
)
