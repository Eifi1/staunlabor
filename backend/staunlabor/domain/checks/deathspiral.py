"""The pair on one circle, checked: the pull of two equal skaters on each other, by the solution of Giancoli's exercise; what
the ice supplies, against the 750 N of a page on the physics of figure skating; where the common centre lies, by Wikipedia's
"Barycenter"; and, derived, the speed of OpenStax's twin skaters on their circle, the load's tilt and the pull on the arms
once the two have pulled in.

Nothing published was found that measured the forces of a death spiral: these cases check the model's steps.

There is no time loop: the page draws the browser port (``simulate/deathspiral.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pair_spin as engine

_GIANCOLI = Source(
    cite="Pearson, solution to D. Giancoli, Physics for Scientists and Engineers, 5th edition, chapter 5, problem 41",
    url="https://www.pearson.com/channels/physics/asset/1337f661/"
    "ii-on-an-ice-rink-two-skaters-of-equal-mass-grab-hands-and-spin-in-a-mutual-circ",
    quote="On an ice rink two skaters of equal mass grab hands and spin in a mutual circle once every 2.5 s. If we assume "
    "their arms are each 0.80 m long and their individual masses are 55.0 kg, how hard are they pulling on one another?",
)
_TWINS = Source(
    cite="OpenStax, College Physics 2e, chapter 10, problem 45",
    url="https://openstax.org/books/college-physics-2e/pages/10-problems-exercises",
    quote="Calculate their final angular velocity, given each had an initial speed of 2.50 m/s relative to the ice. Each "
    "has a mass of 70.0 kg, and each has a center of mass located 0.800 m from their locked hands.",
)
_SKATING = Source(
    cite="Real World Physics Problems, “Physics of Figure Skating”, The Death Spiral",
    url="https://www.real-world-physics-problems.com/physics-of-figure-skating.html",
    quote="Substituting, we get F P = 750 N. This is equal to about 75 kg of force that the male skater must exert on the "
    "ice. This is a bit less than his body weight, so it's a reasonable exertion.",
)
_CENTRE = Source(
    cite="Wikipedia, “Barycenter (astronomy)”",
    url="https://en.wikipedia.org/wiki/Barycenter_(astronomy)",
    quote="r1 is the distance from body 1's center to the barycenter; a is the distance between the centers of the two "
    "bodies; and m1 and m2 are the masses of the two bodies.",
)
_LEAN = Source(
    cite="Wikipedia, “Bicycle and motorcycle dynamics”, §Leaning",
    url="https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics",
    quote="The angle of lean, θ, can easily be calculated using the laws of circular motion: θ = arctan(v²/(g r)) where v "
    "is the forward speed, r is the radius of the turn and g is the acceleration of gravity.",
)
_KEPT = Source(
    cite="OpenStax, College Physics 2e, §10.5",
    url="https://openstax.org/books/college-physics-2e/pages/10-5-angular-momentum-and-its-conservation",
    quote="The work she does to pull in her arms results in an increase in rotational kinetic energy.",
)

_PAGE = engine.Setup()
_EQUAL = engine.Setup(he_kg=55.0, she_kg=55.0, apart_m=1.6, offset_m=0.0, turn_rad_s=2 * math.pi / 2.5)
_BOTH_70 = engine.Setup(he_kg=70.0, she_kg=70.0, apart_m=1.6, offset_m=0.0, turn_rad_s=3.125)
_FREE = engine.Setup(offset_m=0.0)
_CLOSE = engine.Setup(closer=0.8)
#: Her distance from the axis at the page's start: 1.2 m · 80/130 + 0.4 m.
_HER_M = 1.2 * 80 / 130 + 0.4


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "he_kg": setup.he_kg,
        "she_kg": setup.she_kg,
        "apart_m": setup.apart_m,
        "offset_m": setup.offset_m,
        "turn_rad_s": setup.turn_rad_s,
        "closer": setup.closer,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="equal",
        unit="N",
        # F = m·r·ω² with ω = 2π/T: 55 kg · 0.80 m · (2π/2.5 s)².
        expected=lambda: 55 * 0.80 * (2 * math.pi / 2.5) ** 2,
        measured=lambda: engine.figures(_EQUAL).arm_n,
        tolerance=1e-9,
        sources=(_GIANCOLI,),
        setting=_setting(_EQUAL),
    ),
    Case(
        key="twins",
        unit="m/s",
        # The source's speed gives ω = v/r = 2.50/0.800 = 3.125 rad/s, which is set; its 2.50 m/s is read back, so derived.
        expected=lambda: 2.50,
        measured=lambda: engine.figures(_BOTH_70).speed_m_s,
        tolerance=1e-9,
        sources=(_TWINS,),
        derived=True,
        setting=_setting(_BOTH_70),
    ),
    Case(
        key="ice",
        unit="N",
        expected=lambda: 750.0,
        measured=lambda: engine.figures(_PAGE).ice_n,
        # The source rounds: 130 kg · (3.8 rad/s)² · 0.40 m is 750.88 N.
        tolerance=0.002,
        sources=(_SKATING,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="centre",
        unit="m",
        # r₁ = a·m₂/(m₁ + m₂): 1.2 m · 50/130.
        expected=lambda: 1.2 * 50 / (80 + 50),
        measured=lambda: engine.figures(_FREE).he_m,
        tolerance=1e-9,
        sources=(_CENTRE,),
        setting=_setting(_FREE),
    ),
    Case(
        key="tilt",
        unit="°",
        expected=lambda: math.degrees(math.atan((3.8 * _HER_M) ** 2 / (9.80665 * _HER_M))),
        measured=lambda: engine.figures(_PAGE).lean_deg,
        tolerance=1e-9,
        sources=(_LEAN,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="closer",
        unit="N",
        # L = m·r²·ω stays: ω = 3.8/0.8², at 0.8 of the distance; F = m·ω²·r.
        expected=lambda: 50 * (3.8 / 0.8**2) ** 2 * 0.8 * _HER_M,
        measured=lambda: engine.figures(_CLOSE).arm_n,
        tolerance=1e-9,
        sources=(_KEPT, _GIANCOLI),
        derived=True,
        setting=_setting(_CLOSE),
    ),
)
