"""The telescope looks into the past, checked: the sun's light time against the astronomers' own; the age of the universe,
the distance of the oldest light's source today and when it left, and the youth of the farthest galaxy against the
measurements and their authors' own reckoning; and the light's farthest point against the rule that it stands where space
grows as fast as light flies (derived).

Read on 2026-12-26: Planck Collaboration 2018 VI (arXiv:1807.06209), the abstract, §3.1 and tables 1 and 2; Naidu and
others 2025 (arXiv:2505.11263), the abstract; Hogg, "Distance measures in cosmology" (arXiv:astro-ph/9905116), §§2, 4 and
10; Wikipedia's "Light-year", "Observable universe", "Astronomical unit", "Lunar distance", and, in part, its articles on
the things looked at and on the dates of the Earth's past (they are named in ``docs/experiments.md``).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lookback_time as engine

_PLANCK = (
    "Planck Collaboration, “Planck 2018 results. VI. Cosmological parameters”, Astronomy & Astrophysics 641, A6 (2020)"
)
_PLANCK_URL = "https://arxiv.org/abs/1807.06209"
_HOGG = "D. W. Hogg, “Distance measures in cosmology” (1999)"
_HOGG_URL = "https://arxiv.org/abs/astro-ph/9905116"
_SUN = Source(
    cite="Wikipedia, “Astronomical unit”",
    url="https://en.wikipedia.org/wiki/Astronomical_unit",
    quote="the time for light to traverse an astronomical unit is found to be τA = 499.0047838061±0.00000001 s, which is "
    "slightly more than 8 minutes 19 seconds",
)
_AGE = Source(
    cite=f"{_PLANCK}, table 1",
    url=_PLANCK_URL,
    quote="Age [Gyr] … 13.797 ± 0.023",
)
_MODEL = Source(
    cite=f"{_PLANCK}, abstract",
    url=_PLANCK_URL,
    quote="Assuming the base-ΛCDM cosmology, the inferred late-Universe parameters are: Hubble constant H₀ = (67.4±0.5) "
    "km/s/Mpc; matter density parameter Ω_m = 0.315±0.007",
)
_SCALE = Source(
    cite=f"{_PLANCK}, §3.1 and table 2",
    url=_PLANCK_URL,
    quote="θ∗ ≡ r∗/D_M where r∗ is the comoving sound horizon at recombination …, and D_M is the comoving angular diameter "
    "distance that maps this distance into an angle on the sky. … r∗ [Mpc] … 144.43 ± 0.26 … 100θ∗ … 1.04110 ± 0.00031",
)
_THEN = Source(
    cite="Wikipedia, “Observable universe”",
    url="https://en.wikipedia.org/wiki/Observable_universe",
    quote="if the matter that originally emitted the oldest CMBR photons has a present distance of 46 billion light-years, "
    "then the distance would have been only about 42 million light-years at the time of decoupling",
)
_YOUNG = Source(
    cite="R. P. Naidu and others, “A Cosmic Miracle: A remarkably luminous galaxy at z_spec = 14.44 confirmed with JWST” "
    "(2025), abstract",
    url="https://arxiv.org/abs/2505.11263",
    quote="MoM-z14, a luminous (M_UV = −20.2) source in the COSMOS field at z_spec = 14.44 … that expands the observational "
    "frontier to a mere 280 million years after the Big Bang",
)
_WAY = Source(
    cite=f"{_HOGG}, §4",
    url=_HOGG_URL,
    quote="A small comoving distance δD_C between two nearby objects in the Universe is … the proper distance multiplied by "
    "(1 + z). The total line-of-sight comoving distance D_C from us to a distant object is computed by integrating the "
    "infinitesimal δD_C contributions between nearby events along the radial ray from z = 0 to the object.",
)
_LAW = Source(
    cite=f"{_HOGG}, §2",
    url=_HOGG_URL,
    quote="The Hubble constant H₀ is the constant of proportionality between recession speed v and distance d in the "
    "expanding Universe; v = H₀ d. The subscripted “0” refers to the present epoch because in general H changes with time. "
    "… and the speed of light c times the Hubble time is the Hubble distance D_H",
)
#: Light-years in a megaparsec, from the engine's Hubble time: c·(1 Mpc)/(1 km/s) over c.
_LY_PER_MPC = 1e9 * engine.HUBBLE_GYR / 299_792.458


def _look(target: int, way_pct: float = 100.0) -> engine.Figures:
    return engine.figures(engine.Look(target, way_pct))


def _setting(target: int, way_pct: float = 100.0) -> dict[str, float | str]:
    return {"target": float(target), "way_pct": way_pct}


def _edge_gly() -> float:
    """Where light on its way to us is farthest off: ``c/H = a·D`` solved by halving, the way summed over ``ln a`` by
    the trapezoid rule, apart from the engine's own integral."""

    def rate(x: float) -> float:
        return math.sqrt(engine.OMEGA_R * math.exp(-4 * x) + engine.OMEGA_M * math.exp(-3 * x) + engine.OMEGA_L)

    def ahead(x: float, steps: int = 4000) -> float:
        h = -x / steps
        inner = sum(math.exp(-(x + k * h)) / rate(x + k * h) for k in range(1, steps))
        return math.exp(x) * h * (inner + (math.exp(-x) / rate(x) + 1 / rate(0.0)) / 2)

    low, high = -2.0, -0.2
    for _ in range(40):
        middle = (low + high) / 2
        low, high = (middle, high) if ahead(middle) > 1 / rate(middle) else (low, middle)
    return engine.HUBBLE_YR / rate(low) / 1e9


CASES: tuple[Case, ...] = (
    Case(
        key="sun",
        unit="s",
        expected=lambda: 499.0047838061,
        measured=lambda: _look(1).travel_yr * engine.YEAR_S,
        tolerance=1e-8,
        sources=(_SUN,),
        setting=_setting(1),
    ),
    Case(
        key="age",
        unit="Gyr",
        expected=lambda: 13.797,
        measured=lambda: (_look(14).travel_yr + _look(14).age_then_yr) / 1e9,
        # The authors' own error.
        tolerance=0.023 / 13.797,
        sources=(_AGE, _MODEL),
        setting=_setting(14),
    ),
    Case(
        key="far",
        unit="Gly",
        expected=lambda: 144.43 / 0.0104110 * _LY_PER_MPC / 1e9,
        measured=lambda: _look(14).distance_ly / 1e9,
        # The measured scale's own error, 0.26 of 144.43.
        tolerance=0.26 / 144.43,
        sources=(_SCALE, _MODEL),
        derived=True,
        setting=_setting(14),
    ),
    Case(
        key="near",
        unit="Mly",
        expected=lambda: 42.0,
        measured=lambda: _look(14).then_ly / 1e6,
        # A rounded value from slightly older measurements.
        tolerance=0.015,
        sources=(_THEN,),
        setting=_setting(14, 0.0),
    ),
    Case(
        key="young",
        unit="Myr",
        expected=lambda: 280.0,
        measured=lambda: _look(13).age_then_yr / 1e6,
        # A rounded value.
        tolerance=0.015,
        sources=(_YOUNG,),
        setting=_setting(13),
    ),
    Case(
        key="edge",
        unit="Gly",
        expected=_edge_gly,
        measured=lambda: _look(14).farthest_ly / 1e9,
        tolerance=1e-6,
        sources=(_WAY, _LAW),
        derived=True,
        setting=_setting(14, 29.4),
    ),
)
