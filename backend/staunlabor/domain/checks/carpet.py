"""The carpet that gets faster and faster, checked: the speed at half the radius against the examination question's ``√(14gR/3)``; the
quarter of the carpet that is then left; the roll's radius against its cross-section; the time to half the radius (derived: the energy
balance's own integral) and the least nudge against a resistance (derived: height gained against the resistance's work, in the length
that lies on the floor).

The task's references were from memory. Wikipedia's "Rolling" has the energy of a rolling body but no carpet; "Conservation of energy"
has neither, and is not quoted. The carpet itself is a well-known examination question, read here as a student set it down in the
Physics Forums, with the book's answer. No measurement of an unrolling carpet was found: nothing here is held against a real one.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import unrolling_carpet as engine

_URL_FORUM = (
    "https://www.physicsforums.com/threads/how-does-the-velocity-of-a-carpets-axis-change-as-it-unrolls.577506/"
)
_CITE_FORUM = "Physics Forums, “How Does the Velocity of a Carpet's Axis Change as It Unrolls?” (2012)"

_QUESTION = Source(
    cite=f"{_CITE_FORUM}, #1",
    url=_URL_FORUM,
    quote="Calculate the horizontal velocity of the axis of the cylindrical part of the carpet when its radius reduces to R/2 … "
    "The answer in the book is √(14gR/3).",
)
_QUARTER = Source(
    cite=f"{_CITE_FORUM}, #4",
    url=_URL_FORUM,
    quote="I made the mistake of assuming that since the radius dropped by half, even the mass dropped by half, while in fact it "
    "drops by a factor of 4.",
)
_ROLL = Source(
    cite="The Math Doctors, “Finding the Length of a Rolled-up Carpet”, Doctor Anthony (1996)",
    url="https://www.themathdoctors.org/?p=12828",
    quote="When stretched out in a straight line it is a rectangle of area L*T where L is the length in inches, and T the thickness "
    "viewed edge on. When rolled on the drum, this same cross-section will be pi*R^2 - pi*r^2 where R = outer radius (=D/2), and "
    "r = inner radius (=C/2)",
)
_ROLLING = Source(
    cite="Wikipedia, “Rolling”, §Energy",
    url="https://en.wikipedia.org/wiki/Rolling",
    quote="K_rolling = K_translation + K_rotation",
)
_RESISTANCE = Source(
    cite="Wikipedia, “Rolling resistance”, §Rolling resistance coefficient",
    url="https://en.wikipedia.org/wiki/Rolling_resistance",
    quote="F = C_rr N where F is the rolling resistance force …, C_rr is the dimensionless rolling resistance coefficient or "
    "coefficient of rolling friction (CRF), and N is the normal force, the force perpendicular to the surface on which the wheel is "
    "rolling.",
)
_GRAVITY = Source(
    cite="Wikipedia, “Standard gravity”",
    url="https://en.wikipedia.org/wiki/Standard_gravity",
    quote="It is a constant defined by ISO standard 80000 as 9.80665 m/s2",
)

_G = 9.80665
#: 5 m of carpet, 1 cm thick, and no more than a touch to set it off.
_TOUCHED = engine.Setup(nudge_m_s=0.0)
_BRAKED = engine.Setup(resist=0.05)
_LENGTH, _THICK = 5.0, 0.01
_RADIUS = math.sqrt(_LENGTH * _THICK / math.pi)


def _least() -> float:
    """The nudge that covers the most the resistance is ever ahead of the height, with the length ``x`` on the floor: its work is
    ``C·g·(x − x²/2L)``, the height given up ``g·R·(1 − (1 − x/L)^(3/2))``, both per kilogram of carpet; the lead is greatest where the
    two grow alike, ``√(1 − x/L) = 3R/(2CL)``."""
    lying = _LENGTH * (1 - (3 * _RADIUS / (2 * 0.05 * _LENGTH)) ** 2)
    work = 0.05 * _G * (lying - lying**2 / (2 * _LENGTH))
    height = _G * _RADIUS * (1 - (1 - lying / _LENGTH) ** 1.5)
    return math.sqrt((work - height) / 0.75)


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="m/s",
        # √(14 · 9.80665 · 0.12616 / 3) = 2.40 m/s.
        expected=lambda: math.sqrt(14 * _G * _RADIUS / 3),
        measured=lambda: engine.figures(_TOUCHED).half_m_s or 0.0,
        tolerance=1e-9,
        sources=(_QUESTION, _GRAVITY),
        setting={**asdict(_TOUCHED), "share": 0.5},
    ),
    Case(
        key="quarter",
        unit="",
        expected=lambda: 0.25,
        measured=lambda: engine.at_share(_TOUCHED, 0.5).rolled,
        tolerance=1e-12,
        sources=(_QUARTER,),
        setting={**asdict(_TOUCHED), "share": 0.5},
    ),
    Case(
        key="radius",
        unit="m",
        # π·R² = 5 m · 1 cm, without a drum: 12.6 cm.
        expected=lambda: _RADIUS,
        measured=lambda: engine.figures(engine.Setup()).radius_m,
        tolerance=1e-12,
        sources=(_ROLL,),
        setting=dict(asdict(engine.Setup())),
    ),
    Case(
        key="time",
        unit="s",
        # L/(gR) · √(4gR/3 · 7/8) = 4.86 s.
        expected=lambda: _LENGTH / (_G * _RADIUS) * math.sqrt(4 * _G * _RADIUS / 3 * 7 / 8),
        measured=lambda: engine.time_at(_TOUCHED, 0.5),
        # The engine adds up 240 cells; they come to the closed form within 1e-7.
        tolerance=1e-7,
        sources=(_QUESTION, _ROLLING),
        setting={**asdict(_TOUCHED), "share": 0.5},
        derived=True,
    ),
    Case(
        key="nudge",
        unit="m/s",
        expected=_least,
        measured=lambda: engine.figures(_BRAKED).least_m_s,
        tolerance=1e-9,
        sources=(_RESISTANCE, _ROLLING),
        setting=dict(asdict(_BRAKED)),
        derived=True,
    ),
)
