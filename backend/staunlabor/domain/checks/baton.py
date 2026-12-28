"""The thrown baton, checked against the textbooks' laws: the top of the arc, the balance point of two masses, a bare rod's moment of
inertia, that of two masses, the pull a turning point needs (all sourced); and the whole stick's mean height in flight against a thrown
ball's (derived).

The laws are the sources', the numbers put into them are the page's: no source throws just this stick.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thrown_baton as engine

_PEAK = Source(
    cite="OpenStax, University Physics Volume 1, section 4.3, example 4.7",
    url="https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion",
    quote="Call the maximum height y = h. Then, h = v₀ᵧ² / 2g. This equation defines the maximum height of a projectile above its launch "
    "position and it depends only on the vertical component of the initial velocity.",
)
_CENTRE = Source(
    cite="Wikipedia, “Center of mass”, A system of particles",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="In the case of a system of only two particles, this reduces to R = (m₁r₁ + m₂r₂)/(m₁ + m₂).",
)
_ROD = Source(
    cite="OpenStax, University Physics Volume 1, section 10.5",
    url="https://openstax.org/books/university-physics-volume-1/pages/10-5-calculating-moments-of-inertia",
    quote="the moment of inertia through the center of mass along its length is 1/12 mL²",
)
_PAIR = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Two point masses, m₁ and m₂, with reduced mass μ and separated by a distance x, about an axis passing through the center of "
    "mass of the system and perpendicular to the line joining the two particles. I = m₁m₂/(m₁ + m₂) · x² = μx²",
)
_CIRCLE = Source(
    cite="Wikipedia, “Centripetal force”, Formulas",
    url="https://en.wikipedia.org/wiki/Centripetal_force",
    quote="F_c = m r ω²",
)
_BAT = Source(
    cite="D. Kagan, “The Physics of the Bat Flip”, The Hardball Times",
    url="https://tht.fangraphs.com/the-physics-of-the-bat-flip/",
    quote="You’ll see that the motion of the CM of the bat is exactly the same as the motion of a ball thrown with the same initial speed "
    "and direction of the CM of the bat.",
)
_SHELL = Source(
    cite="OpenStax, University Physics Volume 1, section 9.6, example 9.19",
    url="https://openstax.org/books/university-physics-volume-1/pages/9-6-center-of-mass",
    quote="the center of mass of the shell is now a projectile (the only force on it is gravity), so its trajectory does become parabolic",
)
_GRAVITY = Source(
    cite="Wikipedia, “Standard gravity”",
    url="https://en.wikipedia.org/wiki/Standard_gravity",
    quote="It is a constant defined by ISO standard 80000 as 9.80665 m/s²",
)

_START = engine.Throw()
_G = 9.80665
#: Two weights on a rod as good as weightless, three to one.
_TWO = engine.Throw(length_m=0.8, rod_kg=0.0, ball_kg=0.15, tip_kg=0.05, mark_m=0.2)
#: A bare rod.
_BARE = engine.Throw(length_m=0.6, rod_kg=0.3, ball_kg=0.0, tip_kg=0.0, mark_m=0.3)
#: The mark on the tip.
_TIP = engine.Throw(mark_m=0.7)
#: When the mean height is taken, s.
_WHEN = 0.4


def _mean_height() -> float:
    """The stick's height as the mean of its three parts by their masses, each part where the page draws it."""
    parts = ((0.0, _START.ball_kg), (_START.length_m / 2, _START.rod_kg), (_START.length_m, _START.tip_kg))
    return sum(m * engine.point_at(_START, s, _WHEN)[1] for s, m in parts) / sum(m for _, m in parts)


CASES: tuple[Case, ...] = (
    Case(
        key="peak",
        unit="m",
        expected=lambda: 5.0**2 / (2 * _G),
        measured=lambda: engine.figures(_START).peak_m,
        tolerance=1e-9,
        sources=(_PEAK, _GRAVITY),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="balance",
        unit="m",
        expected=lambda: (0.15 * 0.0 + 0.05 * 0.8) / (0.15 + 0.05),
        measured=lambda: engine.figures(_TWO).balance_m,
        tolerance=1e-9,
        sources=(_CENTRE,),
        setting=dict(asdict(_TWO)),
    ),
    Case(
        key="bare",
        unit="kg·m²",
        expected=lambda: 0.3 * 0.6**2 / 12,
        measured=lambda: engine.figures(_BARE).inertia_kg_m2,
        tolerance=1e-9,
        sources=(_ROD,),
        setting=dict(asdict(_BARE)),
    ),
    Case(
        key="pair",
        unit="kg·m²",
        expected=lambda: 0.15 * 0.05 / 0.2 * 0.8**2,
        measured=lambda: engine.figures(_TWO).inertia_kg_m2,
        tolerance=1e-9,
        sources=(_PAIR,),
        setting=dict(asdict(_TWO)),
    ),
    Case(
        key="circle",
        unit="m/s²",
        # The tip is 47.6 cm from the balance point, 22.4 cm from the ball's end.
        expected=lambda: (2 * math.pi * 2) ** 2 * 0.476,
        measured=lambda: engine.figures(_TIP).extra_m_s2,
        tolerance=1e-9,
        sources=(_CIRCLE,),
        setting=dict(asdict(_TIP)),
    ),
    Case(
        key="mean",
        unit="m",
        expected=lambda: 5.0 * _WHEN - _G * _WHEN**2 / 2,
        measured=_mean_height,
        tolerance=1e-9,
        sources=(_SHELL, _BAT, _GRAVITY),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)
