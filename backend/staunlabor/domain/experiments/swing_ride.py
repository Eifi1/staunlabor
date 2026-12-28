"""The swing ride (the page ``chairoplane``): how far its swings fly out, and why a child and a grown-up hang at the same angle.

A crown turns at a steady rate; at a distance ``R`` from its axis hang seats on chains of length ``L``. On two of them sit a child and a
grown-up.

**The model.** Each seat with its rider is one point on a chain without mass, and only two forces act on it: its weight and the pull of
the chain. The pull's upright part carries the weight, ``S·cos θ = m·g``, its level part keeps the seat on its circle,
``S·sin θ = m·v²/r`` (Wikipedia, "Conical pendulum"). Both grow with the mass, so it cancels: ``tan θ = v²/(r·g)``. The seat's circle is
``r = R + L·sin θ``, which gives the time of one turn at every angle, ``T = 2π·√((R + L·sin θ)/(g·tan θ))`` (Pendrill, "Rotating
swings - a theme with variations", equation 2).

**The angle from the rate** (:func:`figures`) has no such short formula: ``ω²·(R + L·sin θ)·cos θ - g·sin θ`` is above naught while the
swing still flies outwards and below it past its place, and halving the interval finds the change. With ``R`` = 0 this is the plain
conical pendulum, which hangs straight down until ``ω² = g/L``.

**The meeting point.** The line of the chain, drawn on beyond its hook, meets the ride's axis at the height ``r/tan θ = g/ω²`` above the
seat: the rate alone sets it. Derived here from the two forces.

**The page's start** (:class:`Setup`): the arm of 5 m and the chain of 5.5 m are the wave swinger's in Pendrill's table 1, the 11 turns a
minute her exercise's; 30 kg and 90 kg, seat included, are ours.

**What it leaves out.** The air, which pushes light and empty swings about more than heavy ones (Schilder and Pendrill 2024); the chains'
own mass; the roof that many such rides tilt, and the waves that makes; how the swings swing before they have settled; that a tall rider's
middle is somewhat higher above the seat than a child's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: The bounds: turns a minute; the hook's distance from the axis; the chain; a rider with the seat.
TURNS_MIN = (0.0, 30.0)
ARM_M = (0.0, 20.0)
CHAIN_M = (0.5, 20.0)
RIDER_KG = (1.0, 500.0)
#: How often the interval of the angle is halved: past what a float can tell apart.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    #: How often the ride turns in a minute.
    turns_min: float = 11.0
    #: R: how far from the axis the chains are hooked on; L: from the hook to the seat.
    arm_m: float = 5.0
    chain_m: float = 5.5
    #: The two riders, each with the seat.
    child_kg: float = 30.0
    adult_kg: float = 90.0

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("turns_min", TURNS_MIN),
            ("arm_m", ARM_M),
            ("chain_m", CHAIN_M),
            ("child_kg", RIDER_KG),
            ("adult_kg", RIDER_KG),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class SwingFigures:
    #: θ, both chains' lean from the upright.
    angle_deg: float
    #: r and v: the circle the seats run on and how fast.
    circle_m: float
    speed_kmh: float
    #: The time of one turn; naught for a ride that stands.
    turn_s: float
    #: How many times their own weight the riders feel.
    felt_g: float
    #: How far above the seats the chains' lines meet on the axis; naught while the chains hang straight down.
    meet_m: float
    #: Each rider's weight, the chain's pull inwards and its whole pull, newtons.
    child_weight_n: float
    child_inward_n: float
    child_pull_n: float
    adult_weight_n: float
    adult_inward_n: float
    adult_pull_n: float


def _angle(omega: float, arm_m: float, chain_m: float) -> float:
    """The lean at which a swing stays, radians. No mass is asked for."""
    low, high = 0.0, math.pi / 2
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        outwards = omega**2 * (arm_m + chain_m * math.sin(middle)) * math.cos(middle)
        if outwards > G * math.sin(middle):
            low = middle
        else:
            high = middle
    return low


def figures(s: Setup) -> SwingFigures:
    """The ride at one setting, its swings settled."""
    omega = 2 * math.pi * s.turns_min / 60
    angle = _angle(omega, s.arm_m, s.chain_m)
    circle = s.arm_m + s.chain_m * math.sin(angle)
    child, adult = s.child_kg * G, s.adult_kg * G
    return SwingFigures(
        angle_deg=math.degrees(angle),
        circle_m=circle,
        speed_kmh=3.6 * omega * circle,
        turn_s=60 / s.turns_min if s.turns_min > 0 else 0.0,
        felt_g=1 / math.cos(angle),
        meet_m=G / omega**2 if angle > 0 else 0.0,
        child_weight_n=child,
        child_inward_n=child * math.tan(angle),
        child_pull_n=child / math.cos(angle),
        adult_weight_n=adult,
        adult_inward_n=adult * math.tan(angle),
        adult_pull_n=adult / math.cos(angle),
    )
