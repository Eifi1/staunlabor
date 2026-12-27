"""The asteroid that flies apart, checked: the shortest turn of a ball of 2500 kg/m³, against Pravec and Harris's rule as
two papers quote it; the ground's speed there, against a satellite's; the turn from which on a stone is gone, against the
escape velocity; what holds a boulder on (29075) 1950 DA, against a published balance of forces; how high its stones rise,
against Newton's law stepped in small times (derived); and the pull on a cut through its middle, against the forces on
thin slices added up (derived).

The original paper (Pravec and Harris, *Icarus* 148, 12, 2000) was not open to read. The published strengths of 1950 DA
(64 and 75 to 85 Pa) are no check: they come from other failure rules on its measured shape, where the page has a ball's mean.

There is no time loop: the page draws the browser port (``simulate/rubblepile.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import asteroid_spin_limit as engine

_G = 6.6743e-11

_CHANG = Source(
    cite="C.-K. Chang et al., “A New Large Super-Fast Rotator: (335433) 2005 UW163”, §4, after Pravec and Harris (2000)",
    url="https://arxiv.org/abs/1407.8264",
    quote="assuming a critical rotation period as P ∼ 3.3 √((1 + ∆m)/ρ) hours for an object with a lightcurve variation "
    "of r′ ∼ 0.8 mag",
)
_CARBOGNANI = Source(
    cite="A. Carbognani, “The spin-barrier ratio for S and C-type main asteroids belt”, eq. (1)",
    url="https://arxiv.org/abs/1903.11876",
    quote="In Eq. (1) G is the gravitational constant and ρ is the bulk density expressed in g/cm3. For example, with "
    "ρ = 2.5 g/cm3, we found Pcrit ≈ 2.1 h.",
)
_CIRCULAR = Source(
    cite="Wikipedia, “Circular orbit”",
    url="https://en.wikipedia.org/wiki/Circular_orbit",
    quote="Here the centripetal force is the gravitational force",
)
_ESCAPE = Source(
    cite="Wikipedia, “Escape velocity”",
    url="https://en.wikipedia.org/wiki/Escape_velocity",
    quote="The escape velocity at a given height is √2 times the speed in a circular orbit at the same height",
)
_BOULDER = Source(
    cite="M. Hirabayashi, D. J. Scheeres, “Stress and Failure Analysis of Rapidly Rotating Asteroid (29075) 1950 DA”, "
    "eqs. (10) and (11)",
    url="https://arxiv.org/abs/1411.5926",
    quote="In order for the boulder to separate, the centrifugal force acting on the boulder should exceed the "
    "gravitational force … cmin ∼ (2/3) ρG rRω² − (8π/9) ρG ρB GrR = 0.015 [Pa/m] r.",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of universal gravitation”",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_universal_gravitation",
    quote="Separated, spherically symmetrical objects attract and are attracted as if all their mass were concentrated "
    "at their centers.",
)
_SHELL = Source(
    cite="Wikipedia, “Shell theorem”",
    url="https://en.wikipedia.org/wiki/Shell_theorem",
    quote="inside a solid sphere of constant density, the gravitational force within the object varies linearly with "
    "distance from the center, becoming zero by symmetry at the center of mass",
)

_BALL = engine.Asteroid(density=2500.0)
_AT_BARRIER = engine.Asteroid(period_h=2.2006)
_FAST = engine.Asteroid(period_h=1.5)
#: 1950 DA: 1.7 g/cm³, 1.3 km, 2.1216 h; and as the paper sets it for its boulder, 2.4 g/cm³ and 649 m of radius.
_DA = engine.Asteroid(1700.0, *engine.ASTEROIDS["1950 DA"])
_DA_DENSE = engine.Asteroid(density=2400.0, diameter_m=1298.0, period_h=2.1216)


def _highest_stepped(density: float, diameter: float, period: float) -> float:
    """Newton's law for a stone let go at the equator, by classical Runge–Kutta until it no longer rises; its distance
    then, over the radius."""
    radius = diameter / 2
    pull = _G * density * 4 / 3 * math.pi * radius**3

    def slope(s: tuple[float, ...]) -> tuple[float, ...]:
        cube = math.hypot(s[0], s[1]) ** 3
        return s[2], s[3], -pull * s[0] / cube, -pull * s[1] / cube

    s: tuple[float, ...] = (radius, 0.0, 0.0, 2 * math.pi / (period * 3600) * radius)
    dt, far = 5.0, radius
    while True:
        k1 = slope(s)
        k2 = slope(tuple(a + dt / 2 * b for a, b in zip(s, k1, strict=True)))
        k3 = slope(tuple(a + dt / 2 * b for a, b in zip(s, k2, strict=True)))
        k4 = slope(tuple(a + dt * b for a, b in zip(s, k3, strict=True)))
        s = tuple(a + dt / 6 * (p + 2 * q + 2 * r + w) for a, p, q, r, w in zip(s, k1, k2, k3, k4, strict=True))
        now = math.hypot(s[0], s[1])
        if now < far:
            return far / radius
        far = now


def _highest_measured() -> float:
    """Where the page draws the stone half-way through its flight."""
    top = engine.stone(_DA, (engine.figures(_DA).back_h or 0) / 2)
    return math.hypot(top.x, top.y)


def _halves(density: float, diameter: float, period: float) -> float:
    """Half a ball in a thousand slices along the way from the cut: each is flung out with ``ω²·x`` and drawn back with
    ``4/3·π·G·ρ·x`` for every kilogram; their sum over the area of the cut."""
    radius, slices = diameter / 2, 1000
    omega = 2 * math.pi / (period * 3600)
    force, width = 0.0, radius / slices
    for k in range(slices):
        x = (k + 0.5) * width
        mass = density * math.pi * (radius**2 - x**2) * width
        force += mass * (omega**2 - 4 / 3 * math.pi * _G * density) * x
    return force / (math.pi * radius**2)


def _boulder_measured() -> float:
    f = engine.figures(_DA_DENSE)
    # The boulder's own numbers, 6 g/cm³ and twice its cross-section to stick to, times what the engine's stone lacks.
    return 2 / 3 * 6000 * (f.needed - f.gravity)


def _boulder_expected() -> float:
    omega = 2 * math.pi / (2.1216 * 3600)
    return 2 / 3 * 6000 * 649 * omega**2 - 8 * math.pi / 9 * 6000 * 2400 * _G * 649


CASES: tuple[Case, ...] = (
    Case(
        key="barrier",
        unit="h",
        # 3.3/√2.5 = 2.0871 h; the source's 3.3 is √(3π/G) rounded from 3.3009.
        expected=lambda: 3.3 / math.sqrt(2.5),
        measured=lambda: engine.figures(_BALL).barrier_h,
        tolerance=1e-3,
        sources=(_CHANG, _CARBOGNANI),
        setting=asdict(_BALL),
    ),
    Case(
        key="satellite",
        unit="m/s",
        # √(G·M/R) for a ball of 500 m radius and 2250 kg/m³: 0.39656 m/s.
        expected=lambda: math.sqrt(_G * 2250 * 4 / 3 * math.pi * 500**3 / 500),
        measured=lambda: engine.figures(_AT_BARRIER).ground_m_s,
        # The turn set, 2.2006 h, is the barrier's 2.20059 rounded.
        tolerance=1e-5,
        sources=(_CIRCULAR,),
        setting=asdict(_AT_BARRIER),
    ),
    Case(
        key="escape",
        unit="h",
        # Once round 2π·500 m at √2 · 0.39656 m/s: 5602 s.
        expected=lambda: 2 * math.pi * 500 / math.sqrt(2 * _G * 2250 * 4 / 3 * math.pi * 500**2) / 3600,
        measured=lambda: engine.figures(_FAST).escape_h,
        tolerance=1e-9,
        sources=(_ESCAPE,),
        derived=True,
        setting=asdict(_FAST),
    ),
    Case(
        key="boulder",
        unit="Pa/m",
        # 1.7568 − 1.7418 = 0.0150, the source's own figure.
        expected=_boulder_expected,
        measured=_boulder_measured,
        # A small difference of two large numbers: rounding, far below a millionth.
        tolerance=1e-9,
        sources=(_BOULDER,),
        setting=asdict(_DA_DENSE),
    ),
    Case(
        key="orbit",
        unit="",
        expected=lambda: _highest_stepped(1700.0, 1300.0, 2.1216),
        measured=_highest_measured,
        # The highest step lies at most 5 s beside the turning point.
        tolerance=1e-6,
        sources=(_NEWTON, _BOULDER),
        derived=True,
        setting=asdict(_DA),
    ),
    Case(
        key="halves",
        unit="Pa",
        expected=lambda: _halves(1700.0, 1300.0, 2.1216),
        measured=lambda: engine.figures(_DA).glue_pa,
        # A thousand slices: half a millionth.
        tolerance=1e-6,
        sources=(_SHELL, _BOULDER),
        derived=True,
        setting=asdict(_DA),
    ),
)
