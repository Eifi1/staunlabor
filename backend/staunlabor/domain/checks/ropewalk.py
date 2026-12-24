"""The rope walker's pole, checked: the time in which a tilt grows e-fold, without and with the pole,
against the two numbers Morasso gives for his 78 kg body and his 12 m, 13 kg pole; the latest answer
that can still hold him, against Kovacs, Milton and Insperger's critical delay; the share by which he may
misjudge the tilt, against their stick for 10 %; the falling time against a fine time loop (derived);
and the drooping pole's moment of inertia against a sum over small pieces (derived).

Kovacs and others print their lengths for 10 % (1.665 m) and for no error at all (0.707 m) under
"τ = 0.3 s". By their own formula ``L = (3/4)·g·τ²`` 0.707 m belongs to 0.31 s (0.3 s gives 0.662 m), so
0.31 s is used here.

The expected values are the sources' formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import balance_walk as engine

_URL_MORASSO = "https://doi.org/10.1098/rsos.200111"
_CITE_MORASSO = (
    "P. Morasso, “Centre of pressure versus centre of mass stabilization strategies: the tightrope balancing case”, "
    "R. Soc. Open Sci. 7 (2020) 200111"
)
_URL_KOVACS = "https://doi.org/10.1098/rsos.191006"
_CITE_KOVACS = (
    "B. A. Kovacs, J. Milton, T. Insperger, “Virtual stick balancing: sensorimotor uncertainties related to angular "
    "displacement and velocity”, R. Soc. Open Sci. 6 (2019) 191006"
)
_URL_INERTIA = "https://en.wikipedia.org/wiki/Moment_of_inertia"

_TIMES = Source(
    cite=f"{_CITE_MORASSO}, eq. (2.12)",
    url=_URL_MORASSO,
    quote="This means that the overall moment of inertia around the y-axis is almost three times larger than the "
    "moment of inertia of the naked body, with a significant increase of the falling time constant "
    "τ_body = √(J_body/(m_b g h_com)) = 0.3477 s, τ_total = √((J_body + J_pole)/((m_b + m_p) g h_com)) = 0.5417 s.",
)
_TABLE = Source(
    cite=f"{_CITE_MORASSO}, table 1",
    url=_URL_MORASSO,
    quote="mb (kg) body mass 78; hcom (m) height of the body CoM 0.997; mp (kg) mass of the balance pole 13; "
    "lp (m) length of the balance pole 12; … Iyy (kg m2) body inertia tensor 14.690",
)
_DELAY = Source(
    cite=f"{_CITE_KOVACS}, §2.1",
    url=_URL_KOVACS,
    quote="It is known that upper equilibrium of the pendulum can be stabilized by a PD controller if the feedback "
    "delay is less than a critical delay τcrit = T/(π√2), where T is the oscillation period of the structure hung at "
    "its downward position",
)
_RADIUS = Source(
    cite=f"{_CITE_KOVACS}, §2.2",
    url=_URL_KOVACS,
    quote="The corresponding critical lengths are, respectively, Lcrit|δ=0 = 0.707 m, Lcrit|δ=0.1 = 1.665 m, "
    "Lcrit|δ=0.5 = 6.432 m. This means that in the case of 10% static uncertainty in the gain p, stable control for a "
    "stick of length shorter than 1.665 m cannot be guaranteed by delayed PD feedback.",
)
_LENGTH = Source(
    cite=f"{_CITE_KOVACS}, §2.2",
    url=_URL_KOVACS,
    quote="For a given feedback delay τ, the critical length is Lcrit = (3/4)gτ² … If the pendulum is shorter than "
    "Lcrit then it cannot be stabilized about its upside equilibrium position using a PD control with feedback "
    "delay τ. This relation explains why it is more difficult to balance a short pendulum than a long one.",
)
_NEWTON = Source(
    cite="Wikipedia, “Moment of inertia”, §Introduction",
    url=_URL_INERTIA,
    quote="The amount of torque needed to cause any given angular acceleration (the rate of change in angular "
    "velocity) is proportional to the moment of inertia of the body.",
)
_PIECES = Source(
    cite="Wikipedia, “Moment of inertia”, §Definition",
    url=_URL_INERTIA,
    quote="This simple formula generalizes to define moment of inertia for an arbitrarily shaped body as the sum of all "
    "the elemental point masses dm each multiplied by the square of its perpendicular distance r to an axis k.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.81
_BODY_KG, _HEIGHT_M, _BODY_KG_M2 = 78.0, 0.997, 14.690
_POLE_KG, _POLE_M = 13.0, 12.0
_DROOP_M = 2.0
_REACTION_S = 0.27

#: Body and straight pole about the rope, 261.14 kg m², and the weight's moment a radian, 890.0 N m.
_INERTIA = _BODY_KG_M2 + (_BODY_KG + _POLE_KG) * _HEIGHT_M**2 + _POLE_KG * _POLE_M**2 / 12
_WEIGHT = (_BODY_KG + _POLE_KG) * _G * _HEIGHT_M

#: The stick of 1.665 m at 0.31 s, turned into the body alone: the same delay in units of its own slowness.
_STICK_S = math.sqrt(2 * 1.665 / (3 * _G))
_ALONE_S = math.sqrt((_BODY_KG_M2 + _BODY_KG * _HEIGHT_M**2) / (_BODY_KG * _G * _HEIGHT_M))
_SAME_DELAY_S = 0.31 / _STICK_S * _ALONE_S


def _fall_by_steps() -> float:
    """``θ'' = (G/I)·sin θ`` from rest at 1° to 30°, the midpoint rule in steps of 20 µs, the last one cut."""
    a, step = _WEIGHT / _INERTIA, 2e-5
    tilt, speed, t, end = math.radians(1), 0.0, 0.0, math.radians(30)
    while True:
        half_tilt, half_speed = tilt + step / 2 * speed, speed + step / 2 * a * math.sin(tilt)
        after = tilt + step * half_speed
        if after >= end:
            return t + (end - tilt) / half_speed
        tilt, speed, t = after, speed + step * a * math.sin(half_tilt), t + step


def _drooping_by_pieces() -> float:
    """The body, and the pole cut into 20 000 pieces, each its mass times its distance from the rope squared."""
    n, total = 20_000, _BODY_KG_M2 + _BODY_KG * _HEIGHT_M**2
    for i in range(n):
        x = _POLE_M * ((i + 0.5) / n - 0.5)
        y = _HEIGHT_M - _DROOP_M * (x / (_POLE_M / 2)) ** 2
        total += _POLE_KG / n * (x * x + y * y)
    return total


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "pole_kg": _POLE_KG,
        "pole_m": _POLE_M,
        "droop_m": 0.0,
        "delay_s": _REACTION_S,
        "holder": "none",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="alone",
        unit="s",
        expected=lambda: 0.3477,
        measured=lambda: engine.figures(engine.Setup(pole_kg=0.0)).slowness_s,
        # The source's four digits.
        tolerance=2e-4,
        sources=(_TIMES, _TABLE),
        setting=_setting(pole_kg=0.0),
    ),
    Case(
        key="pole",
        unit="s",
        expected=lambda: 0.5417,
        measured=lambda: engine.figures(engine.Setup()).slowness_s,
        # The source's four digits.
        tolerance=2e-4,
        sources=(_TIMES, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="latest",
        unit="s",
        # Hung upside down he would swing in 2π·√(261.14/890.0) = 3.404 s; over π√2: 0.766 s.
        expected=lambda: 2 * math.pi * math.sqrt(_INERTIA / _WEIGHT) / (math.pi * math.sqrt(2)),
        measured=lambda: engine.figures(engine.Setup()).critical_s,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_DELAY, _TABLE),
        setting=_setting(holder="reflex"),
    ),
    Case(
        key="misjudge",
        unit="",
        expected=lambda: 0.1,
        measured=lambda: engine.figures(engine.Setup(pole_kg=0.0, delay_s=_SAME_DELAY_S)).tolerance or 0.0,
        # The source's length has four digits, its 0.31 s follows from three.
        tolerance=5e-3,
        sources=(_RADIUS, _LENGTH),
        setting=_setting(pole_kg=0.0, delay_s=_SAME_DELAY_S, holder="reflex"),
    ),
    Case(
        key="fall",
        unit="s",
        expected=_fall_by_steps,
        measured=lambda: engine.figures(engine.Setup()).fall_s,
        # The midpoint rule's error at 20 µs is far below this.
        tolerance=1e-6,
        sources=(_NEWTON, _TABLE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="droop",
        unit="kg·m²",
        expected=_drooping_by_pieces,
        measured=lambda: engine.figures(engine.Setup(droop_m=_DROOP_M)).inertia_kg_m2,
        # 20 000 pieces leave under a hundred-millionth.
        tolerance=1e-6,
        sources=(_PIECES, _TABLE),
        derived=True,
        setting=_setting(droop_m=_DROOP_M),
    ),
)
