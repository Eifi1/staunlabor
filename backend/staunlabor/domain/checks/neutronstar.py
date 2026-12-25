"""A teaspoon like a mountain, checked: the sun's mean density and the two mean densities of neutron stars that Wikipedia works out,
each from its mass and radius; the pull at the sun's surface; and, derived, the pressure in the middle against the balance stepped
outwards shell by shell, and the drop of a metre against the energy it sets free in Schwarzschild's metric.

**Not taken**: Wikipedia's "over 5.5×10¹² kg" for a teaspoon. By the same article's densities it is 1.8 to 2.9×10¹² kg; the
greater number would need some 1.1×10¹⁸ kg/m³, more than it gives for the middle of the star: its note takes a radius of 10 km,
smaller than the measured ones.

There is no time loop: the page draws the browser port (``simulate/neutronstar.ts``), held to this engine by ``simulate/cases``.
The expected values are the sources' own, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import neutron_star_matter as engine

_NEUTRON = "https://en.wikipedia.org/wiki/Neutron_star"
_DENSITIES = Source(
    cite="Wikipedia, “Neutron star”, §Density and pressure, with its note",
    url=_NEUTRON,
    quote="Neutron stars have overall densities of 3.7×10¹⁷ to 5.9×10¹⁷ kg/m³ … which is comparable to the approximate density of "
    "an atomic nucleus of 3×10¹⁷ kg/m³. … 3.7×10¹⁷ kg/m³ derives from mass 2.68×10³⁰ kg / volume of star of radius 12 km; "
    "5.9×10¹⁷ kg/m³ derives from mass 4.2×10³⁰ kg per volume of star radius 11.9 km",
)
_SUGAR = Source(
    cite="NASA, “Neutron Stars Are Weird!”",
    url="https://science.nasa.gov/universe/stories/quick-reads/neutron-stars-are-weird/",
    quote="one sugar cube of neutron star material would weigh about 1 trillion kilograms (or 1 billion tons) on Earth – about as "
    "much as a mountain.",
)
_RADII = Source(
    cite="M. C. Miller et al., “The Radius of PSR J0740+6620 from NICER and XMM-Newton Data” (2021), abstract",
    url="https://arxiv.org/abs/2105.06979",
    quote="The full radius range that spans the ±1σ credible intervals of all the radius estimates in the three frameworks is "
    "12.45±0.65 km for a 1.4 M⊙ neutron star and 12.35±0.75 km for a 2.08 M⊙ neutron star.",
)
_SUN_DENSITY = Source(
    cite="Wikipedia, “Sun”, table",
    url="https://en.wikipedia.org/wiki/Sun",
    quote="Average density 1.408 g/cm³",
)
_SUN_GRAVITY = Source(
    cite="Wikipedia, “Sun”, table",
    url="https://en.wikipedia.org/wiki/Sun",
    quote="Equatorial surface gravity 274 m/s²",
)
_BALL = Source(
    cite="Wikipedia, “Interior Schwarzschild metric”, §Pressure and stability",
    url="https://en.wikipedia.org/wiki/Interior_Schwarzschild_metric",
    quote="the pressure is zero at the surface of the sphere and increases towards the centre. It becomes infinite at the centre "
    "if … r_s = 8/9 r_g … Such a body suffers gravitational collapse into a black hole.",
)
_BOUND = Source(
    cite="Wikipedia, “Buchdahl’s theorem”",
    url="https://en.wikipedia.org/wiki/Buchdahl%27s_theorem",
    quote="M < 4Rc²/9G … For his proof of the theorem, Buchdahl uses the Tolman-Oppenheimer-Volkoff (TOV) equation.",
)
_OUTSIDE = Source(
    cite="Wikipedia, “Interior Schwarzschild metric”, on the metric outside the ball",
    url="https://en.wikipedia.org/wiki/Interior_Schwarzschild_metric",
    quote="the interior Schwarzschild metric has to be matched with the exterior one, −c² dτ² = (1 − r_s/r) c² dt² − "
    "(1 − r_s/r)⁻¹ dr² − r²(dθ² + sin²θ dφ²), at the surface.",
)

_LIGHT, _BIG_G, _SUN_GM = 299_792_458.0, 6.67430e-11, 1.3271244e20
_SUN_KG = _SUN_GM / _BIG_G

_SUN = engine.Star()
_LIGHT_ONE = engine.Star(2.68e30 / _SUN_KG, 12.0)
_HEAVY_ONE = engine.Star(4.2e30 / _SUN_KG, 11.9)
_TYPICAL = engine.Star(*engine.STARS["typical"])


def _setting(star: engine.Star) -> dict[str, float | str]:
    return {"mass_suns": star.mass_suns, "radius_km": star.radius_km}


def _of(star: engine.Star, name: str) -> float:
    value = getattr(engine.figures(star), name)
    assert value is not None
    return float(value)


def _stepped_pressure() -> float:
    """The balance after Tolman, Oppenheimer and Volkoff, ``dp/dr = −G(ρ + p/c²)(m + 4πr³p/c²)/(r²(1 − 2Gm/rc²))``, for one
    density, stepped by Runge and Kutta's rule from the surface, where ``p`` is naught, to the middle, Pa."""
    mass, radius, steps = 1.4 * _SUN_KG, 12_450.0, 4000
    rho = mass / (4 / 3 * math.pi * radius**3)

    def slope(r: float, p: float) -> float:
        # m = 4/3·π·r³·ρ, one r taken out above and below, so that the middle is no 0/0.
        pull = 4 / 3 * math.pi * _BIG_G * r * (rho + 3 * p / _LIGHT**2)
        return -(rho + p / _LIGHT**2) * pull / (1 - 8 / 3 * math.pi * _BIG_G * rho * (r / _LIGHT) ** 2)

    h, r, p = -radius / steps, radius, 0.0
    for _ in range(steps):
        k1 = slope(r, p)
        k2 = slope(r + h / 2, p + h / 2 * k1)
        k3 = slope(r + h / 2, p + h / 2 * k2)
        k4 = slope(r + h, p + h * k3)
        p += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        r += h
    return p


def _drop_by_energy() -> float:
    """Let go a metre above the ground, a body keeps ``γ·√(1 − r_s/r)``: so its ``γ`` at the ground is the ratio of the two roots,
    and its speed there follows, m/s."""
    horizon, radius = 2 * 1.4 * _SUN_GM / _LIGHT**2, 12_450.0
    # A metre by the ruler there is √(1 − r_s/R) of the coordinate's.
    top = radius + math.sqrt(1 - horizon / radius)
    # γ² − 1, written so that it keeps its digits.
    gain = horizon * (top - radius) / (radius * top) / (1 - horizon / radius)
    return _LIGHT * math.sqrt(gain / (1 + gain))


CASES: tuple[Case, ...] = (
    Case(
        key="sun",
        unit="kg/m³",
        expected=lambda: 1408.0,
        measured=lambda: _of(_SUN, "density_kg_m3"),
        # The source's four digits, and the sun's radius, which it takes 0.03 % smaller.
        tolerance=0.002,
        sources=(_SUN_DENSITY,),
        setting=_setting(_SUN),
    ),
    Case(
        key="light",
        unit="10¹⁷ kg/m³",
        expected=lambda: 3.7,
        measured=lambda: _of(_LIGHT_ONE, "density_kg_m3") / 1e17,
        # Two digits in the source.
        tolerance=0.0135,
        sources=(_DENSITIES, _SUGAR),
        setting=_setting(_LIGHT_ONE),
    ),
    Case(
        key="heavy",
        unit="10¹⁷ kg/m³",
        expected=lambda: 5.9,
        measured=lambda: _of(_HEAVY_ONE, "density_kg_m3") / 1e17,
        tolerance=0.0085,
        sources=(_DENSITIES, _RADII),
        setting=_setting(_HEAVY_ONE),
    ),
    Case(
        key="gravity",
        unit="m/s²",
        expected=lambda: 274.0,
        measured=lambda: _of(_SUN, "gravity_earths") * 9.80665,
        tolerance=0.002,
        sources=(_SUN_GRAVITY,),
        setting=_setting(_SUN),
    ),
    Case(
        key="pressure",
        unit="10³³ Pa",
        expected=lambda: _stepped_pressure() / 1e33,
        measured=lambda: _of(_TYPICAL, "pressure_pa") / 1e33,
        tolerance=1e-6,
        sources=(_BALL, _BOUND),
        derived=True,
        setting=_setting(_TYPICAL),
    ),
    Case(
        key="drop",
        unit="km/s",
        expected=lambda: _drop_by_energy() / 1000,
        measured=lambda: _of(_TYPICAL, "drop_m_s") / 1000,
        # The page takes the pull as the same all the way down and reckons as Newton did: 5 in 100 000.
        tolerance=1e-4,
        sources=(_OUTSIDE,),
        derived=True,
        setting=_setting(_TYPICAL),
    ),
)
