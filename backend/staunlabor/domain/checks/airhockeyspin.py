"""The hit that turns, checked: a rod struck at its end flies as fast as one struck in the middle and has three times the flight's energy in
its turning (Singal); how far a disc turns on its way (University of Maryland); how heavy a rod is at its end (Föll); the end that stays
where it is (Wikipedia); and, derived, a ball that strikes a rod, by the equations of Penn State's Mechanics Map."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import offcentre_hit as engine

_SINGAL_URL = "https://arxiv.org/abs/1708.05062"
_SINGAL_CITE = "A. K. Singal, “Motion of a rod pushed at one point in a weightless environment in space”, arXiv:1708.05062, section 3.1"
_SPEED = Source(
    cite=_SINGAL_CITE,
    url=_SINGAL_URL,
    quote="The centre of mass C of the rod will be moving along the direction of the given impulse with a constant velocity v = p/m with "
    "the rod simultaneously spinning about C with an angular frequency ω = 6v/l",
)
_THREE = Source(
    cite=f"{_SINGAL_CITE}, on a force applied at one end",
    url=_SINGAL_URL,
    quote="The kinetic energy of rotation will then be three times that of translation, with total kinetic energy k = 2p²/m.",
)
_DISC = Source(
    cite="University of Maryland, Physics Lecture-Demonstration Facility, “D2-32: Air table – linear and angular accel of a disc”",
    url="https://lecdem.physics.umd.edu/d/d2/1604-d2-32.html",
    quote="Eliminating t, we obtain the relation between the linear and angular acceleration of the disc, which can easily be experimentally "
    "verified: Q=2d/R.",
)
_LUMP = Source(
    cite="H. Föll, “Iron, Steel and Swords”, University of Kiel, “Effective Mass”",
    url="https://www.tf.uni-kiel.de/matwis/amat/iss/kap_c/illustr/sc_4_1.html",
    quote="m eff = 1 / ((1 / m) + (p² / I)) = m · I / (I + m · p²)",
)
_STILL = Source(
    cite="Wikipedia, “Center of percussion”",
    url="https://en.wikipedia.org/wiki/Center_of_percussion",
    quote="For the special case of a beam of uniform density of length L, the moment of inertia around the CM is: I = (1/12)ML² […] and for "
    "rotation about a pivot at the end, p = L/2. This leads to: b = L²/(12p) = (1/6)L.",
)
_BALL = Source(
    cite="Mechanics Map (Penn State), “Free Rigid Body Collisions”, question 3 and the equations above it",
    url="https://mechanicsmap.psu.edu/websites/15_impulse_momentum_rigid_body/15-4_rigid_body_free_collisions/"
    "free_rigid_body_collisions.html",
    quote="A rod (m R = 5 kg, L = 3 m) rests on a frictionless surface. A ball (m B = 1 kg) with an initial velocity v B1 = 12 m/s in the "
    "direction shown impacts the rod at P. Find the rod’s angular velocity, ω R2, and linear velocity of the center of gravity, v G2, "
    "immediately after impact if b = 1 m. Assume e = 0.6.",
)

_END = engine.Setup(shape="bar", offset_mm=45.0)
_RIM = engine.Setup(offset_mm=45.0)
_SIXTH = engine.Setup(shape="bar", offset_mm=15.0)
#: The task's rod and ball a hundred times lighter and ten times slower; the ball strikes a sixth of the length beside the centre.
_TASK = engine.Setup(shape="bar", way="swing", offset_mm=15.0, hammer_g=10.0, speed_cm_s=120.0, bounce=0.6)


def _struck(s: engine.Setup) -> engine.Blow:
    return engine.blow(s, s.offset_mm)


def _far_end_cm_s() -> float:
    after = _struck(_SIXTH)
    omega = 2 * math.pi * after.turns / after.track_s
    return after.flight_cm_s - omega * engine.WIDE_MM / 10 / 2


def _task_speed() -> float:
    """The rod's speed in the task, m/s, for its own sizes: the three equations solved by elimination. A tenth of it, in cm/s, is ten times it."""
    rod, ball, u, length, b, e = 5.0, 1.0, 12.0, 3.0, 0.5, 0.6
    # Turning of the rod: ω = v·(m b/I). Momentum: the ball keeps u − rod·v/ball. Restitution: v + ω b − (u − rod·v/ball) = e·u.
    turning = rod * b / (rod * length**2 / 12)
    return (1 + e) * u / (1 + turning * b + rod / ball)


CASES: tuple[Case, ...] = (
    Case(
        key="same",
        unit="cm/s",
        # The hammer in the middle hands over 1.6 · 0.75/(1/100 + 1/50) = 40 mN·s; p/m = 40/50 m/s.
        expected=lambda: 100 * 40 / 50,
        measured=lambda: _struck(_END).flight_cm_s,
        tolerance=1e-9,
        sources=(_SPEED,),
        setting=dict(asdict(_END)),
    ),
    Case(
        key="three",
        unit="×",
        expected=lambda: 3,
        measured=lambda: _struck(_END).spin_mj / _struck(_END).flight_mj,
        tolerance=1e-9,
        sources=(_THREE,),
        setting=dict(asdict(_END)),
    ),
    Case(
        key="disc",
        unit="°",
        expected=lambda: math.degrees(2 * 600 / 45),
        measured=lambda: 360 * _struck(_RIM).turns,
        tolerance=1e-9,
        sources=(_DISC,),
        setting=dict(asdict(_RIM)),
    ),
    Case(
        key="lump",
        unit="g",
        # I = m L²/12 and p = L/2: m/(1 + 3).
        expected=lambda: 50 / 4,
        measured=lambda: _struck(_END).answers_g,
        tolerance=1e-9,
        sources=(_LUMP,),
        setting=dict(asdict(_END)),
    ),
    Case(
        key="still",
        unit="cm/s",
        expected=lambda: 0,
        measured=_far_end_cm_s,
        tolerance=1e-9,
        sources=(_STILL,),
        setting=dict(asdict(_SIXTH)),
    ),
    Case(
        key="ball",
        unit="cm/s",
        expected=lambda: 10 * _task_speed(),
        measured=lambda: _struck(_TASK).flight_cm_s,
        tolerance=1e-9,
        sources=(_BALL,),
        setting=dict(asdict(_TASK)),
        derived=True,
    ),
)
