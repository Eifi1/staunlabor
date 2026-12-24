"""Why the night is black, checked: Lord Kelvin's thousand million suns, whose discs cover 3.87 per cent of the sky once
light has been under way for three and a quarter times 10¹⁴ years; the free line of sight among the stars of today's
universe (derived); the share of a forest's directions that end on a trunk (derived); how many suns a sky covered with
stars is as bright as; and drawn forests counted against the share the law has (derived).

Read on 2026-12-24: Kelvin's *Baltimore Lectures* (1904) at the Internet Archive, in its machine-read text, whose
misread digits are mended here after lecture XVI, which has the same reckoning; the abstract of GAMA's fourth data
release (arXiv:2203.08539); and Wikipedia's articles. The expected values are the sources' own or their formulas with
the numbers written out by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import olbers_paradox as engine

_KELVIN = Source(
    cite="Lord Kelvin, Baltimore Lectures (London 1904), appendix D, p. 535",
    url="https://archive.org/details/baltimorelecture00kelvuoft",
    quote="to make the sum of the apparent areas of discs 3·87 per cent. of the whole sky, the radius must be "
    "3·09.10²⁷ kilometres. With this radius light would take 3¼.10¹⁴ years to travel from the outlying stars to the "
    "centre.",
)
_PATH = Source(
    cite="Wikipedia, “Mean free path”, §Scattering theory",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="ℓ=(σn)−1, where ℓ is the mean free path, n is the number of target particles per unit volume, and σ is the "
    "effective cross-sectional area for collision per target particle.",
)
_THROUGH = Source(
    cite="Wikipedia, “Mean free path”, §Scattering theory",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="The fraction of particles that are not stopped (attenuated) by the slab is called the transmission "
    "T=I/I0=e−x/ℓ, where x is equal to the thickness of the slab.",
)
_GAMA = Source(
    cite="S. P. Driver et al., “Galaxy And Mass Assembly (GAMA): Data Release 4”, MNRAS (2022), abstract "
    "(arXiv:2203.08539)",
    url="https://arxiv.org/abs/2203.08539",
    quote="we find a total stellar mass density of rho_*=(2.97+/-0.04)x10^8 M_sol h_70 Mpc^-3",
)
_RADIUS = Source(
    cite="Wikipedia, “Solar radius”",
    url="https://en.wikipedia.org/wiki/Solar_radius",
    quote="1R⊙=6.957×108 m",
)
_DISC = Source(
    cite="Wikipedia, “Solid angle”, §Sun and Moon",
    url="https://en.wikipedia.org/wiki/Solid_angle",
    quote="In terms of the total celestial sphere, the Sun and the Moon subtend average fractional areas of 0.0005406% "
    "(5.406 ppm) and 0.0005107% (5.107 ppm), respectively.",
)
_BRIGHT = Source(
    cite="[Physics FAQ], “Olbers' Paradox”",
    url="https://math.ucr.edu/home/baez/physics/Relativity/GR/olbers.html",
    quote="With infinitely many stars, every element of the sky background should have a star, and the entire heavens "
    "should be at least as bright as an average star like the Sun.",
)

_KELVINS = engine.Setup(place="sky", stars="kelvin", years=3.27e14)
_TODAY = engine.Setup(place="sky")
_DEEP = engine.Setup(depth_m=100.0)
_FULL = engine.Setup(place="sky", years=1e26)
_FORESTS = 300


def _setting(s: engine.Setup) -> dict[str, float | str]:
    if s.place == "sky":
        return {"place": "sky", "stars": s.stars, "years": s.years}
    return {"place": "forest", "trees_ha": s.trees_ha, "trunk_cm": s.trunk_cm, "depth_m": s.depth_m}


def _free_by_hand() -> float:
    """The suns in a cubic metre, the sun's disc, and back to light years."""
    per_m3 = 2.97e8 / (1e6 * 3.0856775814913673e16) ** 3
    return 1 / (per_m3 * math.pi * 6.957e8**2) / 9.4607304725808e15 / 1e24


def _drawn() -> float:
    shares = (engine.figures(engine.Setup(depth_m=100.0, seed=seed)).drawn for seed in range(1, _FORESTS + 1))
    return 100 * sum(shares) / _FORESTS


CASES: tuple[Case, ...] = (
    Case(
        key="kelvin",
        unit="%",
        expected=lambda: 3.87,
        measured=lambda: 100 * engine.figures(_KELVINS).lengths,
        # Kelvin took 700 000 km for the sun's radius (1.2 % more in its disc) and rounded on the way.
        tolerance=0.02,
        sources=(_KELVIN,),
        setting=_setting(_KELVINS),
    ),
    Case(
        key="free",
        unit="10²⁴ ly",
        # 1/(1.011·10⁻⁵⁹ · 1.5205·10¹⁸) = 6.506·10⁴⁰ m = 6.877·10²⁴ light years.
        expected=_free_by_hand,
        measured=lambda: engine.figures(_TODAY).free / 1e24,
        tolerance=1e-6,
        sources=(_PATH, _GAMA, _RADIUS),
        setting=_setting(_TODAY),
        derived=True,
    ),
    Case(
        key="wood",
        unit="%",
        # 0.05 trees/m² · 0.3 m · 100 m = 1.5; 1 − e^(−1.5) = 77.7 %.
        expected=lambda: 100 * (1 - math.exp(-0.05 * 0.3 * 100)),
        measured=lambda: 100 * engine.figures(_DEEP).covered,
        tolerance=1e-6,
        sources=(_PATH, _THROUGH),
        setting=_setting(_DEEP),
        derived=True,
    ),
    Case(
        key="bright",
        unit="×",
        # 1/(5.406·10⁻⁶) = 184 980.
        expected=lambda: 1 / 5.406e-6,
        measured=lambda: engine.figures(_FULL).suns,
        # The share is given to four digits, for the sun's average distance.
        tolerance=1e-3,
        sources=(_BRIGHT, _DISC),
        setting=_setting(_FULL),
    ),
    Case(
        key="drawn",
        unit="%",
        expected=lambda: 100 * (1 - math.exp(-1.5)),
        measured=_drawn,
        # Forests planted at random: 300 of them scatter by about 0.3 % round the mean.
        tolerance=0.02,
        sources=(_THROUGH,),
        setting=_setting(_DEEP),
        derived=True,
    ),
)
