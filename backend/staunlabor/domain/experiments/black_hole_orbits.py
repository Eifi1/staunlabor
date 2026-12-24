"""Light past a black hole that does not turn, and how large the dark disc is that one sees (the page ``blackhole``).

Everything is measured in the hole's own size, its Schwarzschild radius ``r_s = 2GM/c²``: inside
it nothing comes out. A ray comes in level from far away and would pass the hole's middle at the distance
``aim`` if it ran straight. With ``u = r_s/r`` its path round the hole is one equation (Wikipedia,
"Schwarzschild geodesics", §Bending of light by gravity):

    ``u'' = (3/2)·u² − u``,  ``u(0) = 0``,  ``u'(0) = 1/aim``

Without the first term it is a straight line. Three things can happen, and one number divides them,
``aim = √27/2 = 2.598``: a ray aimed further out is turned and leaves, one aimed closer falls in, and
one aimed exactly there winds onto the circle at ``1.5 r_s`` and stays on it (Event Horizon Telescope
Collaboration, ApJL 875, L1, 2019, §1). That circle is unstable, so no real ray stays.

:func:`ray` steps the equation by the classical Runge–Kutta step (the page's source writes it out for just
this equation) and says what became of the ray. Only the ray aimed at the edge itself is taken from its closed form,
``u = tanh²((φ + φ₀)/2) − 1/3``: stepped, its own rounding would throw it off the circle after some turns.

**What one sees.** Light runs the same way back, so along every line of sight that passes closer than 2.598 r_s
there is nothing behind the hole to be seen: a dark disc 5.196 r_s across. For the two holes the Event Horizon Telescope
has pictured, :data:`HOLES` has their masses and distances as measured by the stars about them, not by the picture.

**What it leaves out.** The hole does not turn; a turning one drags the light with it and its disc is up to 8 %
smaller (ApJL 930, L12, 2022, §7). What the gas about it shines, how bright and where, is not reckoned, nor
is time: seen from afar light slows down on its way to the hole.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sun's ``GM``, m³/s² (nominal, IAU 2015), the speed of light, m/s, the parsec, m.
GM_SUN = 1.3271244e20
LIGHT_M_S = 299_792_458.0
PARSEC_M = 3.0856775814913673e16
#: Microarcseconds in a radian.
MICROARCSEC = 180 * 3600 * 1e6 / math.pi
#: The aim that divides falling in from getting away, ``√27/2``, and the circle light can run on, both in ``r_s``.
CRITICAL = math.sqrt(27) / 2
CIRCLE = 1.5
MOST_AIM = 8.0
#: A step round the hole, radians; a ray aimed close to the middle is taken in shorter ones.
STEP = 0.01
#: How far out a path is drawn, ``r_s``, and how often round the ray that stays on the circle.
FAR = 14.0
TURNS = 3
#: The two holes with a picture: the mass in suns and the distance in parsecs after the stars about them, and the
#: measured ring's diameter with its error, microarcseconds (ApJL 930, L12, Table 1; ApJL 875, L1, Table 1).
HOLES = {
    "sgra": (4.297e6, 8277.0, 51.8, 2.3),
    "m87": (6.2e9, 16.8e6, 42.0, 3.0),
}


@dataclass(frozen=True)
class Setup:
    #: How far from the hole's middle the ray would pass if it ran straight, ``r_s``.
    aim: float = 3.5
    hole: str = "sgra"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.aim) and 0 <= self.aim <= MOST_AIM):
            raise ValueError(f"the ray is aimed 0 to {MOST_AIM:g} radii from the middle")
        if self.hole not in HOLES:
            raise ValueError(f"the hole is one of {', '.join(HOLES)}")


@dataclass(frozen=True)
class Ray:
    #: ``away``, ``in`` or ``round`` (it stays on the circle).
    fate: str
    #: By how much it leaves turned, radians; none for a ray that does not leave.
    turn: float | None
    #: Its path, ``r_s`` from the hole's middle, right and up; it comes from the left.
    path: list[tuple[float, float]]


def _step(u: float, v: float, h: float) -> tuple[float, float]:
    """One Runge–Kutta step of ``u'' = 1.5u² − u``."""
    k1 = (1.5 * u - 1) * u
    u2, v2 = u + h / 2 * v, v + h / 2 * k1
    k2 = (1.5 * u2 - 1) * u2
    u3, v3 = u + h / 2 * v2, v + h / 2 * k2
    k3 = (1.5 * u3 - 1) * u3
    u4, v4 = u + h * v3, v + h * k3
    k4 = (1.5 * u4 - 1) * u4
    return u + h / 6 * (v + 2 * v2 + 2 * v3 + v4), v + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def _place(phi: float, u: float) -> tuple[float, float]:
    return -math.cos(phi) / u, math.sin(phi) / u


def _circling() -> Ray:
    """The ray aimed at the edge itself, by its closed form."""
    start = 2 * math.atanh(math.sqrt(1 / 3))
    path = []
    for i in range(1, round(TURNS * 2 * math.pi / STEP) + 1):
        u = math.tanh((i * STEP + start) / 2) ** 2 - 1 / 3
        if u * FAR >= 1:
            path.append(_place(i * STEP, u))
    return Ray("round", None, path)


def ray(aim: float) -> Ray:
    """The path of a ray aimed ``aim`` beside the hole's middle, and what becomes of it."""
    if aim == 0:
        return Ray("in", None, [(-FAR, 0.0), (-1.0, 0.0)])
    if abs(aim - CRITICAL) < 1e-9:
        return _circling()
    h = min(STEP, aim / 50)
    phi, u, v = 0.0, 0.0, 1 / aim
    path = []
    while True:
        was = u
        u, v = _step(u, v, h)
        if u >= 1:
            # The last piece ends on the horizon.
            path.append(_place(phi + h * (1 - was) / (u - was), 1.0))
            return Ray("in", None, path)
        if u <= 0:
            return Ray("away", phi + h * was / (was - u) - math.pi, path)
        phi += h
        if u * FAR >= 1:
            path.append(_place(phi, u))


def nearest(aim: float) -> float:
    """How close a ray that gets away comes to the hole's middle, ``r_s``."""
    return 2 * aim / math.sqrt(3) * math.cos(math.acos(-CRITICAL / aim) / 3)


@dataclass(frozen=True)
class BlackholeFigures:
    fate: str
    #: By how much the ray is turned, degrees; none for one that does not leave.
    turn_deg: float | None
    #: How close it came, ``r_s``; none for a ray that fell in.
    nearest: float | None
    #: The horizon's radius, million km; the dark disc as reckoned and the ring as measured, microarcseconds across.
    horizon_gm: float
    shadow_uas: float
    ring_uas: float
    ring_error_uas: float


def figures(setup: Setup) -> BlackholeFigures:
    """The page's numbers for one ray and one hole."""
    found = ray(setup.aim)
    suns, parsecs, ring, error = HOLES[setup.hole]
    horizon_m = 2 * GM_SUN * suns / (LIGHT_M_S * LIGHT_M_S)
    close = {"away": lambda: nearest(setup.aim), "round": lambda: CIRCLE, "in": lambda: None}[found.fate]()
    return BlackholeFigures(
        fate=found.fate,
        turn_deg=None if found.turn is None else math.degrees(found.turn),
        nearest=close,
        horizon_gm=horizon_m / 1e9,
        shadow_uas=2 * CRITICAL * horizon_m / (parsecs * PARSEC_M) * MICROARCSEC,
        ring_uas=ring,
        ring_error_uas=error,
    )
