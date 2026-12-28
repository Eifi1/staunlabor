"""The plate on a stick, checked: the least turning of the page's disc and of a hoop against the upright top's condition; how long the
page's plate keeps enough of it, run step by step; how far a plate a little too slow nods, run step by step against Fowler's exercise;
a round of the axis against OpenStax's worked gyroscope; and a plate that hangs without turning, as a pendulum.

Wikipedia's "Plate spinning" names the gyroscope and has no number, and nobody was found who measured a plate on a stick, so nothing here
is a measurement of one. The upright top's condition is stated for any top; that the plate's moments of inertia are put into it makes
those cases derived. OpenStax's period is a fast top's: the nearly upright one's own differs from it by 6.6 %, and the case allows 7 %.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import plate_spinning as engine

_UP = "OpenStax, University Physics Volume 1"
_UP_URL = "https://openstax.org/books/university-physics-volume-1/pages/"
_FOWLER = "https://galileoandeinstein.phys.virginia.edu/7010/CM_26_Euler_Angles.pdf"

_UPRIGHT = Source(
    cite="M. Fowler, Graduate Classical Mechanics, 26. Euler's Angles, “Stability of Top Spinning about Vertical Axis” "
    "(from Landau), University of Virginia",
    url=_FOWLER,
    quote="The vertical position is stable against small oscillations provided L₃² > 4I₁′Mgℓ, or Ω₃² > 4I₁′Mgℓ / I₃².",
)
_BACK = Source(
    cite="M. Fowler, Graduate Classical Mechanics, 26. Euler's Angles, exercise to “Stability of Top Spinning about "
    "Vertical Axis”, University of Virginia",
    url=_FOWLER,
    quote="suppose you set the top vertical, but spinning at less than Ω₃crit, the value at which it is just stable. It "
    "will fall away, but bounce back, and so on. Show the maximum angle it reaches is given by cos(θ/2) = Ω₃/Ω₃crit.",
)
_DISC = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin, solid disk of radius r and mass m. I_z = ½·m·r², I_x = I_y = ¼·m·r²",
)
_HOOP = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin circular loop of radius r and mass m. I_z = m·r², I_x = I_y = ½·m·r²",
)
_AXES = Source(
    cite=f"{_UP}, 10.5, “The Parallel-Axis Theorem”",
    url=_UP_URL + "10-5-calculating-moments-of-inertia",
    quote="Iparallel-axis=Icenter of mass+md2.",
)
_RUB = Source(
    cite="J. Moore et al., Mechanics Map, “Disc Friction”, Solid Circular Contact Area, Penn State University",
    url="https://mechanicsmap.psu.edu/websites/7_friction/7-6_disc_friction/discfriction.html",
    quote="In cases where we have a solid circular contact area such as with a solid circular shaft in an end bearing or "
    "with the orbital sander shown at the top of the page we simply set the inner radius to zero and we can simplify the "
    "formula. … M = (2/3) μk Fload R₀",
)
_WOOD = Source(
    cite=f"{_UP}, 6.2, table 6.1 (static, then kinetic friction)",
    url=_UP_URL + "6-2-friction",
    quote="Wood on wood 0.5 0.3",
)
_ROUND = Source(
    cite=f"{_UP}, 11.4, example 11.10",
    url=_UP_URL + "11-4-precession-of-a-gyroscope",
    quote="A gyroscope spins with its tip on the ground and is spinning with negligible frictional resistance. The disk of the gyroscope "
    "has mass 0.3 kg and is spinning at 20 rev/s. Its center of mass is 5.0 cm from the pivot and the radius of the disk is 5.0 cm. What "
    "is the precessional period of the gyroscope? … TP=2π3.12rad/s=2.0s.",
)
_SLOW = Source(
    cite=f"{_UP}, 11.4, to equation 11.12",
    url=_UP_URL + "11-4-precession-of-a-gyroscope",
    quote="In this derivation, we assumed that ωP≪ω, that is, that the precession angular velocity is much less than the angular velocity "
    "of the gyroscope disk.",
)
_SWING = Source(
    cite=f"{_UP}, 15.4, example 15.4",
    url=_UP_URL + "15-4-pendulums",
    quote="The period of a physical pendulum with its center of mass a distance l from the pivot point has a period of T=2πImgl.",
)

#: By hand, not from the engine: gravity, the page's plate, and what it loses.
_G = 9.80665
_R = 0.12
_H = 0.01
_PAGE = engine.Plate()
_RIM = replace(_PAGE, shape="hoop")
_GYROSCOPE = engine.Plate(turns_s=20.0, height_m=0.05, radius_m=0.05, point_m=0.0)
_HANGING = replace(_PAGE, turns_s=0.0, height_m=-0.02)


def _least(along: float) -> float:
    """``√(4·I₁′·g·h)/I₃`` per kilogram, in turns a second: across the axis half of ``along``, moved by h to the stick's point."""
    return math.sqrt(4 * (along / 2 + _H**2) * _G * _H) / along / (2 * math.pi)


#: A plate that turns at 98 % of what it needs and rubs on nothing, let go a tenth of a degree off upright.
_TOO_SLOW = replace(_PAGE, turns_s=0.98 * _least(_R**2 / 2), point_m=0.0, lean_deg=0.1)


def _lasts() -> float:
    """3 turns a second less the least, over the torque ``2/3·μ·m·g·a`` by ``½·m·R²``."""
    loss = (2 / 3 * 0.3 * _G * 0.003) / (_R**2 / 2) / (2 * math.pi)
    return (3 - _least(_R**2 / 2)) / loss


def _lasts_run() -> float:
    """When the run's turning passes the least one, between two milliseconds."""
    least = engine.figures(_PAGE, _PAGE.turns_s).needed_turns_s
    motion, ms = engine.start(_PAGE), 0
    now = engine.turning(_PAGE, motion)
    while True:
        motion = engine.advance(_PAGE, motion, 1)
        before, now = now, engine.turning(_PAGE, motion)
        if now <= least:
            return (ms + (before - least) / (before - now)) * engine.STEP_S
        ms += 1


def _nod_run() -> float:
    """The furthest lean in the first twelve seconds, looked at every hundredth of a second."""
    motion, most = engine.start(_TOO_SLOW), 0.0
    for _ in range(1200):
        motion = engine.advance(_TOO_SLOW, motion, 10)
        most = max(most, engine.tilt_deg(motion))
    return most


def _setting(plate: engine.Plate) -> dict[str, float | str]:
    return {
        "turns_s": plate.turns_s,
        "height_m": plate.height_m,
        "radius_m": plate.radius_m,
        "shape": plate.shape,
        "point_m": plate.point_m,
        "lean_deg": plate.lean_deg,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="needed",
        unit="1/s",
        # √(4 · 0.0037 · 9.80665 · 0.01) / 0.0072 = 5.291 rad/s = 0.842 turns a second.
        expected=lambda: _least(_R**2 / 2),
        measured=lambda: engine.figures(_PAGE, 3.0).needed_turns_s,
        tolerance=1e-9,
        sources=(_UPRIGHT, _DISC, _AXES),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="hoop",
        unit="1/s",
        # √(4 · 0.0073 · 9.80665 · 0.01) / 0.0144 = 3.716 rad/s = 0.591 turns a second.
        expected=lambda: _least(_R**2),
        measured=lambda: engine.figures(_RIM, 3.0).needed_turns_s,
        tolerance=1e-9,
        sources=(_UPRIGHT, _HOOP, _AXES),
        derived=True,
        setting=_setting(_RIM),
    ),
    Case(
        key="lasts",
        unit="s",
        # (3 − 0.842) / 0.130 = 16.59 s.
        expected=_lasts,
        measured=_lasts_run,
        # The torque is the same at every step, so the run is exact but for rounding and what lies between two steps.
        tolerance=1e-6,
        sources=(_RUB, _WOOD, _UPRIGHT),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="nod",
        unit="°",
        # 2 · arccos(0.98) = 22.957°.
        expected=lambda: math.degrees(2 * math.acos(0.98)),
        measured=_nod_run,
        # Fowler's top starts upright, this one a tenth of a degree off it.
        tolerance=1e-3,
        sources=(_BACK,),
        setting=_setting(_TOO_SLOW),
    ),
    Case(
        key="round",
        unit="s",
        # The printed answer.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_GYROSCOPE, 20.0).round_s or 0.0,
        # Its formula is a fast top's; the nearly upright one's own round is 1.88 s.
        tolerance=0.07,
        sources=(_ROUND, _SLOW),
        setting=_setting(_GYROSCOPE),
    ),
    Case(
        key="hangs",
        unit="s",
        # 2π·√((0.0036 + 0.0004) / (9.80665 · 0.02)) = 0.897 s.
        expected=lambda: 2 * math.pi * math.sqrt((_R**2 / 4 + 0.02**2) / (_G * 0.02)),
        measured=lambda: engine.figures(_HANGING, 0.0).round_s or 0.0,
        tolerance=1e-9,
        sources=(_SWING, _DISC, _AXES),
        derived=True,
        setting=_setting(_HANGING),
    ),
)
