"""Jumping onto a roundabout, checked: a boy who runs along the rim of a still roundabout and the child who walks to the middle,
against the answers OpenStax prints; the child who only takes hold of the rim, the one who comes straight in, the energy of that
landing and the push on the axle, each derived from what OpenStax states.

The printed answers are in *University Physics Volume 1*'s answer key, chapter 11, problems 61 and 63; problem 62 has none there, so
its rate is worked by hand here and marked derived. What is measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import jump_on_roundabout as engine

_UP = "OpenStax, University Physics Volume 1"
_CP = "OpenStax, College Physics 2e"
_UP_URL = "https://openstax.org/books/university-physics-volume-1/pages/"
_CP_URL = "https://openstax.org/books/college-physics-2e/pages/"

_BOY = Source(
    cite=f"{_UP}, chapter 11, problem 61",
    url=_UP_URL + "11-problems",
    quote="A merry-go-round has a radius of 2.0 m and a moment of inertia 300kg·m2. A boy of mass 50 kg runs tangent to the rim at a "
    "speed of 4.0 m/s and jumps on. If the merry-go-round is initially at rest, what is the angular velocity after the boy jumps on?",
)
_GRAB = Source(
    cite=f"{_UP}, chapter 11, problem 62",
    url=_UP_URL + "11-problems",
    quote="A playground merry-go-round has a mass of 120 kg and a radius of 1.80 m and it is rotating with an angular velocity of 0.500 "
    "rev/s. What is its angular velocity after a 22.0-kg child gets onto it by grabbing its outer edge? The child is initially at rest.",
)
_THREE = Source(
    cite=f"{_UP}, chapter 11, problem 63",
    url=_UP_URL + "11-problems",
    quote="Three children are riding on the edge of a merry-go-round that is 100 kg, has a 1.60-m radius, and is spinning at 20.0 rpm. "
    "The children have masses of 22.0, 28.0, and 33.0 kg. If the child who has a mass of 28.0 kg moves to the center of the "
    "merry-go-round, what is the new angular velocity in rpm?",
)
_KEY_61 = Source(
    cite=f"{_UP}, answer key, chapter 11, 61",
    url=_UP_URL + "chapter-11",
    quote="Li=400.0kg·m2/s, Lf=500.0kg·m2ω, ω=0.80rad/s",
)
_KEY_63 = Source(
    cite=f"{_UP}, answer key, chapter 11, 63",
    url=_UP_URL + "chapter-11",
    quote="I0=340.48kg·m2, If=268.8kg·m2, ωf=25.33rpm",
)
_BULLET = Source(
    cite=f"{_UP}, 11.3, example 11.9",
    url=_UP_URL + "11-3-conservation-of-angular-momentum",
    quote="The moment of inertia of the system with the bullet embedded in the disk is I = mR² + ½MR² = (m + M/2)R². The final angular "
    "momentum of the system is L_f = Iω_f. Thus, by conservation of angular momentum, L_i = L_f and mvR = (m + M/2)R²ω_f.",
)
_ARM = Source(
    cite=f"{_UP}, 11.2",
    url=_UP_URL + "11-2-angular-momentum",
    quote="We see that if the direction of p→ is such that it passes through the origin, then θ=0, and the angular momentum is zero "
    "because the lever arm is zero.",
)
_NAIL = Source(
    cite=f"{_CP}, 10.6",
    url=_CP_URL + "10-6-collisions-of-extended-bodies-in-two-dimensions",
    quote="There is an unbalanced external force on the system at the nail. This force exerts no torque because its lever arm r is zero. "
    "Angular momentum is therefore conserved in the collision. Kinetic energy is not conserved, because the collision is inelastic. It is "
    "possible that momentum is not conserved either because the force at the nail may have a component in the direction of the disk’s "
    "initial velocity.",
)

#: The sources' numbers, written out again by hand: problem 62's roundabout and child.
_DISC = 0.5 * 120.0 * 1.8**2
_CHILD = 22.0 * 1.8**2
_AT_HALF = engine.Ride(turns_s=0.5, run_m_s=0.0)
_STRAIGHT = engine.Ride(turns_s=0.5, run_m_s=3.0, way="in")
#: Problem 61's 300 kg·m² at 2 m are a disc's of 150 kg.
_RUNNER = engine.Ride(disc_kg=150.0, radius_m=2.0, turns_s=0.0, child_kg=50.0, run_m_s=4.0)
#: Problem 63: the two children who stay at the rim count as a disc of twice their mass; the third gets on at the rim's own speed.
_WALKER = engine.Ride(
    disc_kg=210.0, radius_m=1.6, turns_s=20 / 60, child_kg=28.0, run_m_s=2 * math.pi * 1.6 * 20 / 60, way="with"
)


def _setting(ride: engine.Ride, place: float = 1.0) -> dict[str, float | str]:
    """What "Set it up" sets: the ride, the child already on it at ``place``."""
    return {
        "disc_kg": ride.disc_kg,
        "radius_m": ride.radius_m,
        "turns_s": ride.turns_s,
        "child_kg": ride.child_kg,
        "run_m_s": ride.run_m_s,
        "way": ride.way,
        "place": place,
    }


def _lost_by_hand() -> float:
    """The energy before, the disc's and the run's, less the energy after, in joules."""
    before = 2 * math.pi * 0.5
    after = before * _DISC / (_DISC + _CHILD)
    return 0.5 * _DISC * before**2 + 0.5 * 22.0 * 3.0**2 - 0.5 * (_DISC + _CHILD) * after**2


CASES: tuple[Case, ...] = (
    Case(
        key="runner",
        unit="rad/s",
        # The printed answer: 400 / 500 = 0.80 rad/s.
        expected=lambda: 0.80,
        measured=lambda: 2 * math.pi * engine.figures(_RUNNER).landed_turns_s,
        # The printed answer is exact here; rounding only.
        tolerance=1e-9,
        sources=(_BOY, _KEY_61),
        setting=_setting(_RUNNER),
    ),
    Case(
        key="middle",
        unit="1/min",
        # The printed answer, two decimals of 20 · 340.48 / 268.8 = 25.3333.
        expected=lambda: 25.33,
        measured=lambda: 60 * engine.figures(_WALKER, 0.0).now_turns_s,
        # Two decimals: half of the last one is 2·10⁻⁴ of it.
        tolerance=2e-4,
        sources=(_THREE, _KEY_63),
        setting=_setting(_WALKER, 0.0),
    ),
    Case(
        key="grab",
        unit="1/s",
        # 0.5 · 60 / (60 + 22) = 0.36585: the radius cancels.
        expected=lambda: 0.5 * 60 / 82,
        measured=lambda: engine.figures(_AT_HALF).landed_turns_s,
        tolerance=1e-9,
        sources=(_GRAB, _BULLET),
        derived=True,
        setting=_setting(_AT_HALF),
    ),
    Case(
        key="straight",
        unit="1/s",
        # Straight at the axle the run brings no angular momentum: the same 0.36585.
        expected=lambda: 0.5 * 60 / 82,
        measured=lambda: engine.figures(_STRAIGHT).landed_turns_s,
        tolerance=1e-9,
        sources=(_ARM, _GRAB, _BULLET),
        derived=True,
        setting=_setting(_STRAIGHT),
    ),
    Case(
        key="lost",
        unit="J",
        # 959.3 J of turning and 99 J of running before, 701.9 J after: 356.4 J.
        expected=_lost_by_hand,
        measured=lambda: engine.figures(_STRAIGHT).lost_j,
        tolerance=1e-9,
        sources=(_NAIL, _GRAB),
        derived=True,
        setting=_setting(_STRAIGHT),
    ),
    Case(
        key="axle",
        unit="N·s",
        # The boy's 50 · 4 = 200 before; at 0.8 rad/s the rim runs 1.6 m/s, 50 · 1.6 = 80 after: 120.
        expected=lambda: 50 * 4.0 - 50 * 0.8 * 2.0,
        measured=lambda: engine.figures(_RUNNER).axle_n_s,
        tolerance=1e-9,
        sources=(_NAIL, _BOY, _KEY_61),
        derived=True,
        setting=_setting(_RUNNER),
    ),
)
