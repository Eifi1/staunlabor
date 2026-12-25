"""The cord that winds up, checked: the work of pulling a ball in from 1 m to half a metre, against a worked problem of
the University of Maryland; the angular velocity at half the radius, against a clicker question at Simon Fraser
University; the speed kept round a pole, against Wikipedia's "Work (physics)" and a physicist's answer on Physics Forums;
the ball's place on the circle's involute and the time it takes along it, against Wikipedia's "Involute" (the time
derived: the source has the length only); and the angular momentum the pole takes, against Newton's second law stepped
in small times with a cord that pulls past the middle (derived).

No textbook that has the pole's case was open to read: Kleppner and Kolenkow's problem is quoted from a forum thread.

There is no time loop: the page draws the browser port (``simulate/tetherball.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tether_winding as engine

_URL_INVOLUTE = "https://en.wikipedia.org/wiki/Involute"

_MARYLAND = Source(
    cite="University of Maryland, Physics 161 (Spring 2002, Hammer), lecture problem",
    url="https://physics.umd.edu/courses/Phys161/Spring02/Hammer/lectureprob.pdf",
    quote="Angular momentum is conserved, because when I pull it in toward the center, all the force is radial and if all "
    "the force is radial, there’s no torque. … So the angular velocity after I pull it in has to be ωa = L/Ia = 20 "
    "radians/second, or 4 x ωb. … That means I did 9 Joules of work pulling in the mass!",
)
_FRASER = Source(
    cite="Simon Fraser University, Physics 120, Lecture 20, slides 8 and 9",
    url="https://www.sfu.ca/phys/120/1131/Lectures/Lect20.pdf",
    quote="A puck slides in a circular path on a horizontal frictionless table. It is held at a constant radius by a "
    "string threaded through a frictionless hole at the center of the table. If you pull on the string such that the "
    "radius decreases by a factor of 2, by what factor does the angular velocity of the puck increase? … Since the "
    "string is pulled through a hole at the center of rotation, there is no torque: Angular momentum is conserved.",
)
_NO_WORK = Source(
    cite="Wikipedia, “Work (physics)”",
    url="https://en.wikipedia.org/wiki/Work_(physics)",
    quote="This force does zero work because it is perpendicular to the velocity of the ball.",
)
_FORUM = Source(
    cite="Physics Forums, “Angular momentum conservation and energy considerations”, an answer",
    url="https://www.physicsforums.com/threads/angular-momentum-conservation-and-energy-considerations.185178/",
    quote="In this case, no work is done on the puck--the string just wraps around, it's not being pulled in. KE is "
    "conserved, but angular momentum is not; the string is not perfectly radial--it exerts a torque on the puck.",
)
_POST = Source(
    cite="D. Kleppner, R. Kolenkow, An Introduction to Mechanics, a problem as quoted on Physics Forums, “Angular "
    "Momentum: Mass Rotating About a Post”",
    url="https://www.physicsforums.com/threads/angular-momentum-mass-rotating-about-a-post.325439/",
    quote="In case (b) the string wraps around the outside of the post. What quantities are conserved in each case?",
)
_INVOLUTE = Source(
    cite="Wikipedia, “Involute”, §Involutes of a circle",
    url=_URL_INVOLUTE,
    quote="X(t) = r(cos(t + a) + t sin(t + a)), Y(t) = r(sin(t + a) − t cos(t + a)) for the parametric equation of the "
    "involute of the circle.",
)
_STRING = Source(
    cite="Wikipedia, “Involute”",
    url=_URL_INVOLUTE,
    quote="the locus of a point on a piece of taut string as the string is either unwrapped from or wrapped around the "
    "curve",
)
_LENGTH = Source(
    cite="Wikipedia, “Involute”, §Involutes of a circle",
    url=_URL_INVOLUTE,
    quote="The arc length for a = 0 and 0 ≤ t ≤ t₂ of the involute is L = (r/2) t₂².",
)

#: The sources' puck: 0.25 kg, 1 m out at 5 m/s, pulled in to half a metre.
_PUCK = engine.Setup(mass_kg=0.25, cord_m=1.0, speed_m_s=5.0, left=0.5)
_PAGE = engine.Setup()


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "mass_kg": setup.mass_kg,
        "cord_m": setup.cord_m,
        "pole_m": setup.pole_m,
        "speed_m_s": setup.speed_m_s,
        "left": setup.left,
    }


def _end(setup: engine.Setup) -> engine.TetherballFigures:
    return engine.figures(setup, setup.cord_m * setup.left)


def _out(setup: engine.Setup) -> float:
    at = engine.place(setup, "pole", engine.cord_at(setup, engine.end_s(setup)))
    return math.hypot(at.x, at.y)


def _stepped_momentum(mass: float, cord: float, radius: float, speed: float, seconds: float) -> float:
    """``m·a = T`` in steps of classical Runge–Kutta, the pull ``m·v²/ℓ`` along the tangent from the ball to the pole's
    rim, about whose middle ``m·(x·vy − y·vx)`` is read at the end. Nothing of the winding is put in."""

    def slope(s: tuple[float, ...]) -> tuple[float, ...]:
        x, y, vx, vy = s
        far2 = x * x + y * y
        free = math.sqrt(far2 - radius * radius)
        # The point where the tangent behind the ball touches the rim.
        fx = radius * (radius * x + free * y) / far2
        fy = radius * (radius * y - free * x) / far2
        pull = (vx * vx + vy * vy) / free / free
        return vx, vy, pull * (fx - x), pull * (fy - y)

    s: tuple[float, ...] = (cord, -radius, 0.0, speed)
    steps = 20_000
    dt = seconds / steps
    for _ in range(steps):
        k1 = slope(s)
        k2 = slope(tuple(a + dt / 2 * b for a, b in zip(s, k1, strict=True)))
        k3 = slope(tuple(a + dt / 2 * b for a, b in zip(s, k2, strict=True)))
        k4 = slope(tuple(a + dt * b for a, b in zip(s, k3, strict=True)))
        s = tuple(a + dt / 6 * (p + 2 * q + 2 * r + w) for a, p, q, r, w in zip(s, k1, k2, k3, k4, strict=True))
    return mass * (s[0] * s[3] - s[1] * s[2])


CASES: tuple[Case, ...] = (
    Case(
        key="pulled",
        unit="J",
        # ½ · (1/16 kg·m²) · (20/s)² − ½ · (1/4 kg·m²) · (5/s)² = 12.5 − 3.125 J; the source rounds to 12 − 3 = 9.
        expected=lambda: 0.5 * (0.25 * 0.5**2) * 20**2 - 0.5 * (0.25 * 1**2) * 5**2,
        measured=lambda: _end(_PUCK).work_j,
        tolerance=1e-9,
        sources=(_MARYLAND,),
        setting=_setting(_PUCK),
    ),
    Case(
        key="faster",
        unit="",
        # I·ω kept, I = m·r²: a quarter of the inertia at half the radius, four times the angular velocity.
        expected=lambda: 1 / 0.5**2,
        measured=lambda: _end(_PAGE).tube.turns_s / engine.figures(_PAGE, _PAGE.cord_m).tube.turns_s,
        tolerance=1e-9,
        sources=(_FRASER, _MARYLAND),
        setting=_setting(_PAGE),
    ),
    Case(
        key="wound",
        unit="J",
        # No work, so the energy it began with: ½ · 0.25 kg · (5 m/s)².
        expected=lambda: 0.5 * 0.25 * 5**2,
        measured=lambda: _end(_PUCK).pole.energy_j,
        tolerance=1e-9,
        sources=(_NO_WORK, _FORUM, _POST),
        setting=_setting(_PUCK),
    ),
    Case(
        key="involute",
        unit="m",
        # The free cord is r·t: t = 1.25/0.05 = 25, and √(X² + Y²) of the source's point, 1.25100 m.
        expected=lambda: math.hypot(
            0.05 * (math.cos(25) + 25 * math.sin(25)), 0.05 * (math.sin(25) - 25 * math.cos(25))
        ),
        measured=lambda: _out(_PAGE),
        tolerance=1e-9,
        sources=(_INVOLUTE, _STRING),
        setting=_setting(_PAGE),
    ),
    Case(
        key="winding_time",
        unit="s",
        # The involute's length between t = 50 and t = 25, 46.875 m, at 5 m/s.
        expected=lambda: 0.05 / 2 * (50**2 - 25**2) / 5,
        measured=lambda: _end(_PAGE).end_s,
        tolerance=1e-9,
        sources=(_LENGTH, _NO_WORK),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="taken",
        unit="kg·m²/s",
        # Newton's law stepped over the 9.375 s: 1.6875, half of the 3.375 at the start.
        expected=lambda: _stepped_momentum(0.27, 2.5, 0.05, 5.0, 9.375),
        measured=lambda: _end(_PAGE).pole.momentum,
        # The steps' own error, some 1e-10.
        tolerance=1e-7,
        sources=(_FORUM, _POST),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
