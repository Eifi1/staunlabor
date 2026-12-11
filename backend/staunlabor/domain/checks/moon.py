"""The moon walk, checked: where people change from walking to running on
Earth and at a sixth of its gravity, against the measured speed and against
the fit through the measurements in a harness; the walking limit on the Moon;
a jump there, its height and its time in the air.

What the page shows: the figures of its port (``simulate/moon.ts``), the
engine's ``figures``. Kram, Domingo & Ferris's paper itself could not be read
(the journal refuses automated reading); its abstract is quoted from NASA's
record, and its values at each gravity as Carr & McGee report and fit them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import moon_walk as engine

_KRAM = Source(
    cite="R. Kram, A. Domingo, D. P. Ferris, “Effect of reduced gravity on the preferred walk-run transition "
    "speed”, J. Exp. Biol. 200, 821–826 (1997), abstract, as NASA's Technical Reports Server holds it",
    url="https://ntrs.nasa.gov/citations/20040173033",
    quote="In the inverted pendulum model for walking, gravity provides the centripetal force needed to keep the "
    "pendulum in contact with the ground. The ratio of the centripetal and gravitational forces (mv2/L)/(mg) "
    "reduces to the dimensionless Froude number (v2/gL). … In normal gravity, humans and other bipeds with "
    "different leg lengths all choose to switch from a walk to a run at different absolute speeds but at "
    "approximately the same Froude number (0.5).",
)
_CARR = Source(
    cite="C. E. Carr, J. McGee, “The Apollo Number: Space Suits, Self-Support, and the Walk-Run Transition”, "
    "PLoS ONE 4(8), e6614 (2009), Abstract",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/",
    quote="The walk-run transition (denoted *) correlates with the Froude Number (Fr = v²/gL, velocity v, "
    "gravitational acceleration g, leg length L). Human unsuited Fr* is relatively constant (∼0.5) with gravity "
    "but increases substantially with decreasing gravity below ∼0.4 g, rising to 0.9 in 1/6 g; space suits "
    "appear to lower Fr*.",
)
_CARR_FIT = Source(
    cite="C. E. Carr, J. McGee, “The Apollo Number”, PLoS ONE 4(8), e6614 (2009), Methods and Results "
    "(the formulas set as pictures in the original are left out here as …)",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/",
    quote="Finally, to facilitate comparisons at lunar gravity, we fit unsuited … values from Kram et al. [11] "
    "using the power law … = C(G)ᵏ, and found C = 0.42±0.04, k = −0.42±0.06 (mean±95%CI), with an adjusted "
    "R² = 0.98. … the estimated lunar unsuited … = 0.90 from the Kram et al. [11] power law fit (Figure 5, gray "
    "line; G = g/gearth).",
)
_PTS = Source(
    cite="Wikipedia, “Transition from walking to running”, §Preferred transition speed",
    url="https://en.wikipedia.org/wiki/Transition_from_walking_to_running",
    quote="In humans, the preferred transition speed from walking to running typically occurs around 2.0 m/s "
    "(7.2 km/h; 4.5 mph), although slight differences have been shown based on testing methodology.",
)
_LIMIT = Source(
    cite="Wikipedia, “Transition from walking to running”, §Mechanical factors",
    url="https://en.wikipedia.org/wiki/Transition_from_walking_to_running",
    quote="If the body is viewed as a mass moving through a circular arc centered over the foot, the theoretical "
    "maximum Froude number is 1.0, where centripetal and gravitational forces are equal. At a number greater "
    "than 1.0, the gravitational force would not be strong enough to hold the body in a horizontal plane and "
    "the foot would miss the ground.",
)
_WALKING = Source(
    cite="Wikipedia, “Walking”, §Mechanism and models",
    url="https://en.wikipedia.org/wiki/Walking",
    quote="There is an absolute limit on an individual's speed of walking (without special techniques such as those "
    "employed in speed walking) due to the upwards acceleration of the centre of mass during a stride – if it is "
    "greater than the acceleration due to gravity the person will become airborne as they vault over the leg on "
    "the ground.",
)
_EARTH = Source(
    cite="NASA Goddard Space Flight Center, “Earth Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html",
    quote="The standard acceleration of gravity for Earth is defined (CODATA 2018) as 9.80665 m/s² (exact).",
)
_MOON = Source(
    cite="NASA Goddard Space Flight Center, “Moon Fact Sheet”, Bulk parameters (Moon, Earth, Ratio (Moon/Earth))",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html",
    quote="Surface gravity (m/s²) 1.62 9.80 0.165",
)
_MARS = Source(
    cite="NASA Goddard Space Flight Center, “Mars Fact Sheet”, Bulk parameters (Mars, Earth, Ratio (Mars/Earth))",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html",
    quote="Surface gravity (mean) (m/s²) 3.73 9.82 0.380",
)
_HEIGHT = Source(
    cite="Wikipedia, “Projectile motion”, §Maximum height of projectile",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="The maximum reachable height is obtained for θ=90°: h_max = v0²/(2|g|)",
)
_TIME = Source(
    cite="Wikipedia, “Projectile motion”, §Time of flight or total time of the whole journey",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="Assuming the projectile starts from 0 (y0 = 0) and using v0y = v0 sin(θ), this gives: t = 2v0 sin(θ)/g. "
    "Note that we have neglected air resistance on the projectile.",
)

#: An adult's leg, hip to ground, m; the page's.
_LEG_M = 0.9
#: The Moon's and Mars's surface gravity as NASA's sheets give it, written again here.
_MOON_G = 1.62
_MARS_G = 3.73
#: Carr & McGee's fit, written again here.
_C = 0.42
_K = -0.42
#: The page's jump: a push straight up at 1.5 m/s.
_PUSH_M_S = 1.5


def _setting(gravity: float, **more: float) -> dict[str, float | str]:
    return {"gravity_m_s2": gravity, "leg_m": _LEG_M, **more}


def _change_speed(gravity: float) -> float:
    """``Fr* = C·(g/g₀)^k`` into ``Fr = v²/(g·L)``, solved for ``v``."""
    return math.sqrt(_C * (gravity / G) ** _K * gravity * _LEG_M)


def _walker(gravity: float, **more: float) -> engine.Walker:
    return engine.Walker(gravity_m_s2=gravity, leg_m=_LEG_M, **more)


CASES: tuple[Case, ...] = (
    Case(
        key="earth",
        unit="m/s",
        # The speed people change at, as the source states it for people of no
        # stated leg; the page's adult with a leg of 0.9 m.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_walker(G)).change_speed_m_s,
        # "Around 2.0 m/s": the source's own rounding and the leg assumed.
        tolerance=0.05,
        sources=(_PTS, _CARR_FIT, _EARTH),
        derived=True,
        setting=_setting(G, speed_m_s=1.9),
    ),
    Case(
        key="moon",
        unit="",
        expected=lambda: 0.9,
        measured=lambda: engine.figures(_walker(G / 6)).change_froude,
        # The source gives one digit: half a unit of it.
        tolerance=0.05 / 0.9,
        sources=(_CARR, _CARR_FIT),
        setting=_setting(G / 6),
    ),
    Case(
        key="mars",
        unit="m/s",
        expected=lambda: _change_speed(_MARS_G),
        measured=lambda: engine.figures(_walker(engine.WORLDS["mars"])).change_speed_m_s,
        tolerance=1e-12,
        sources=(_KRAM, _CARR_FIT, _MARS),
        setting=_setting(_MARS_G, speed_m_s=1.4),
    ),
    Case(
        key="limit",
        unit="m/s",
        # Over the top of the arc the hip needs v²/L towards the foot, and
        # gravity gives g at most: v = √(g·L).
        expected=lambda: math.sqrt(_MOON_G * _LEG_M),
        measured=lambda: engine.figures(_walker(engine.WORLDS["moon"])).limit_speed_m_s,
        tolerance=1e-12,
        sources=(_LIMIT, _WALKING, _MOON),
        setting=_setting(_MOON_G, speed_m_s=1.2),
    ),
    Case(
        key="jump_height",
        unit="m",
        expected=lambda: _PUSH_M_S**2 / (2 * _MOON_G),
        measured=lambda: engine.figures(_walker(engine.WORLDS["moon"], jump_m_s=_PUSH_M_S)).jump_height_m,
        tolerance=1e-12,
        sources=(_HEIGHT, _MOON),
        setting=_setting(_MOON_G, jump_m_s=_PUSH_M_S),
    ),
    Case(
        key="jump_time",
        unit="s",
        expected=lambda: 2 * _PUSH_M_S / _MOON_G,
        measured=lambda: engine.figures(_walker(engine.WORLDS["moon"], jump_m_s=_PUSH_M_S)).jump_time_s,
        tolerance=1e-12,
        sources=(_TIME, _MOON),
        setting=_setting(_MOON_G, jump_m_s=_PUSH_M_S),
    ),
)
