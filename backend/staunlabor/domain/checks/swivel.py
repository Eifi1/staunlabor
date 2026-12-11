"""The chair and the wheel, checked: the wheel's angular momentum against the
hoop's ``m·r²``, the chair's turn after a flip against the stool's "twice that
of the wheel" and after a tilt to level against the kept vertical part, the
push at the level against ``τ = Ω × L``, and the bearing's toll against
``dL/dt = Στ``.

What is measured is the page's loop (``engine.run``, a sixtieth of a second a
step, the hands turning the axle half a turn a second), and the figure the
page shows for the wheel. The expected values are worked here from the
sources' formulas and the build's own inputs; the chair's moment of inertia is
summed part by part, the arms by the parallel-axis rule, not by the engine's
``m_a·(s² + d²)/3``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import swivel as engine

_OPENSTAX = "OpenStax, University Physics Volume 1"
_BOOK = "https://openstax.org/books/university-physics-volume-1/pages"

_HOOP = Source(
    cite="Wikipedia, “List of moments of inertia”, thin circular loop",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin circular loop of radius r and mass m. I_z = m r² I_x = I_y = ½ m r²",
)
_SPIN = Source(
    cite=f"{_OPENSTAX}, §11.2 Angular Momentum, Eq. 11.9",
    url=f"{_BOOK}/11-2-angular-momentum",
    quote="which is the moment of inertia for a thin hoop found in Figure 10.20. Thus, the magnitude of the angular "
    "momentum along the axis of rotation of a rigid body rotating with angular velocity ω about the axis is L = Iω. "
    "(11.9) This equation is analogous to the magnitude of the linear momentum p = mv. The direction of the angular "
    "momentum vector is directed along the axis of rotation given by the right-hand rule.",
)
_STOOL = Source(
    cite="R. Nave, HyperPhysics (Georgia State University), “Rotating Stool”",
    url="https://hyperphysics.gsu.edu/hbase/rstoo.html",
    quote="Begin with the wheel rotating so that its angular momentum is upward. The man and the stool are at rest. "
    "The stool is on a bearing mount so that it can freely rotate. If the wheel is turned over, its angular momentum "
    "is now downward. But since there is nothing to exert a significant torque on the system, the angular momentum "
    "must have the original value upward. The man and the stool begin to rotate with angular momentum twice that of "
    "the wheel.",
)
_CONSERVED = Source(
    cite=f"{_OPENSTAX}, §11.3 Conservation of Angular Momentum, Eqs. 11.10–11.11",
    url=f"{_BOOK}/11-3-conservation-of-angular-momentum",
    quote="The angular momentum of a system of particles around a point in a fixed inertial reference frame is "
    "conserved if there is no net external torque around that point: dL/dt = 0 (11.10) or L = l₁ + l₂ + ⋯ + l_N = "
    "constant. (11.11) Note that the total angular momentum L is conserved. Any of the individual angular momenta "
    "can change as long as their sum remains constant.",
)
_PARALLEL = Source(
    cite=f"{_OPENSTAX}, §10.5 Calculating Moments of Inertia, Eq. 10.20",
    url=f"{_BOOK}/10-5-calculating-moments-of-inertia",
    quote="Let m be the mass of an object and let d be the distance from an axis through the object’s center of mass "
    "to a new axis. Then we have I_parallel-axis = I_center of mass + md². … I_end = I_center of mass + md² = "
    "(1/12)mL² + m(L/2)² = (1/12 + 1/4)mL² = (1/3)mL².",
)
_TURNED = Source(
    cite="J. Tatum, LibreTexts, Classical Mechanics, §4.10 The Top, Eq. 4.10.29",
    url="https://phys.libretexts.org/Bookshelves/Classical_Mechanics/Classical_Mechanics_(Tatum)/"
    "04%3A_Rigid_Body_Rotation/4.10%3A_The_Top",
    quote="The tip of the angular momentum vector is moving in a small circle of radius L sin θ. We therefore see "
    "that τ = ΩL sin θ. Further, τ is perpendicular to both Ω and L. Therefore, in vector notation, τ = Ω × L "
    "(4.10.29)",
)
_BICYCLE = Source(
    cite=f"{_OPENSTAX}, §11.4 Precession of a Gyroscope",
    url=f"{_BOOK}/11-4-precession-of-a-gyroscope",
    quote="This changes the direction of the angular momentum vector L according to dL = τ dt, but not its "
    "magnitude. … We can experience this phenomenon first hand by holding a spinning bicycle wheel and trying to "
    "rotate it about an axis perpendicular to the spin axis.",
)
_TORQUE = Source(
    cite=f"{_OPENSTAX}, §11.2 Angular Momentum, Eq. 11.8",
    url=f"{_BOOK}/11-2-angular-momentum",
    quote="dL/dt = Στ. (11.8) Equation 11.8 states that the rate of change of the total angular momentum of a system "
    "is equal to the net external torque",
)
_BEARINGS = Source(
    cite="The University of Texas at Austin, Physics Lecture Demonstrations, 1Q40.30 “Conservation of Angular "
    "Momentum: Rotating Stool and Bicycle Wheel”",
    url="https://lecturedemos.ph.utexas.edu/demo/71",
    quote="Tip the spinning wheel while seated on stool. Stool will rotate. Tip in the opposite direction to stop "
    "rotation. Note: This does not work perfectly because there is friction in the stool bearings.",
)

#: The page's wheel and chair; the same chair without the bearing's friction.
_WHEEL = engine.Wheel()
_CHAIR = engine.Chair()
_FREE = engine.Chair(friction_n_m=0.0)
#: The flip's case: the hands turn the axle over from the first step on.
_OVER = ((0.0, 180.0),)
#: The bearing's case: held turned over this long after the flip began.
_HELD_S = 10.0


def _spin_hand() -> float:
    """``L = I·ω``, the rim a thin loop about its axis, ``I = m·r²``, ``ω = 2π·n``."""
    return _WHEEL.rim_kg * _WHEEL.radius_m**2 * 2 * math.pi * _WHEEL.turns_per_s


def _chair_hand(chair: engine.Chair) -> float:
    """What turns with the chair, upright, part by part: the chair and the
    seated person as the build has them; each arm a rod from the shoulder,
    ``s`` to the side, to the hub, ``d`` in front: ``m·L²/12`` about its middle,
    moved there, ``(s/2)² + (d/2)²`` from the column; the rim carried round at
    ``d``, ``m·d²``."""
    s, d = chair.shoulder_m, chair.reach_m
    rod = chair.arm_kg * (s * s + d * d) / 12 + chair.arm_kg * ((s / 2) ** 2 + (d / 2) ** 2)
    return chair.seated_kg_m2 + 2 * rod + _WHEEL.rim_kg * d * d


def _rate_run(chair: engine.Chair, moves: tuple[tuple[float, float], ...], seconds: float) -> float:
    """The page's loop from rest: the chair's turn at the end, rad/s."""
    return engine.run(chair, _WHEEL, moves, seconds).turns_per_s[-1] * 2 * math.pi


def _push_run() -> float:
    """Turned over without friction: the largest push the loop gives the
    chair over one of its steps, at the level."""
    return max(engine.run(_FREE, _WHEEL, _OVER, 1.5).push_n_m)


def _setting(friction_n_m: float, tilt_deg: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the spin, the reach, the bearing,
    and where the hands turn the axle from rest."""
    return {
        "turns_per_s": _WHEEL.turns_per_s,
        "reach_m": _CHAIR.reach_m,
        "friction_n_m": friction_n_m,
        "tilt_deg": tilt_deg,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="wheel",
        unit="kg·m²/s",
        expected=_spin_hand,
        measured=lambda: engine.figures(_CHAIR, _WHEEL).wheel_momentum,
        tolerance=1e-12,
        sources=(_HOOP, _SPIN),
        setting=_setting(_CHAIR.friction_n_m, 0.0),
    ),
    Case(
        key="flip",
        unit="rad/s",
        expected=lambda: 2 * _spin_hand() / _chair_hand(_FREE),
        # Two seconds: the axle over after one, then held.
        measured=lambda: _rate_run(_FREE, _OVER, 2.0),
        # The loop sums sixty steps' changes without loss; what is left is
        # their rounding.
        tolerance=1e-12,
        sources=(_STOOL, _CONSERVED, _PARALLEL, _HOOP),
        derived=True,
        setting=_setting(0.0, 180.0),
    ),
    Case(
        key="level",
        unit="rad/s",
        expected=lambda: _spin_hand() / (_chair_hand(_FREE) + _WHEEL.rim_kg * _WHEEL.radius_m**2 / 2),
        measured=lambda: _rate_run(_FREE, ((0.0, 90.0),), 1.0),
        tolerance=1e-12,
        sources=(_STOOL, _CONSERVED, _HOOP),
        derived=True,
        setting=_setting(0.0, 90.0),
    ),
    Case(
        key="push",
        unit="N·m",
        expected=lambda: engine.TILT_RATE_RAD_S * _spin_hand(),
        measured=_push_run,
        # The loop's push over a step of 3° next to the level is the wheel's
        # upright part given up in it, L·sin 3°, over its time: short of L·θ̇
        # by sin x/x, 4.6·10⁻⁴ for x = 3° = 0.052 rad.
        tolerance=1e-3,
        sources=(_TURNED, _BICYCLE, _SPIN, _HOOP),
        derived=True,
        setting=_setting(0.0, 180.0),
    ),
    Case(
        key="bearing",
        unit="rad/s",
        expected=lambda: (2 * _spin_hand() - _CHAIR.friction_n_m * _HELD_S) / _chair_hand(_CHAIR),
        measured=lambda: _rate_run(_CHAIR, _OVER, _HELD_S),
        # 600 steps of 1/600 kg·m²/s each taken from 8.2 leave a rounding of 10⁻¹³.
        tolerance=1e-12,
        sources=(_TORQUE, _BEARINGS, _STOOL),
        derived=True,
        setting=_setting(_CHAIR.friction_n_m, 180.0),
    ),
)
