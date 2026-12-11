"""The millstone in a circle: wheels rolled round a track press on it harder
than they weigh.

The exhibit is an edge mill: heavy wheels stand upright on a circular track,
each on a level axle that is joined to an upright shaft by a hinge, so that it
can rise and fall. Turn the shaft and the wheels roll round on the track; the
faster they go, the harder they press on it, whichever way round.

**The rolling** (:func:`spin_rad_s`). The wheel of radius ``a`` has its middle
``R`` from the shaft. Rolling without slipping, it turns about its axle at
``ω = Ω·R/a`` while the shaft turns at ``Ω`` (Dourmashkin, MIT 8.01, the
worked example of a grain mill).

**The push** (:func:`extra_press_n`). The wheel's spin, ``L = I_s·ω``, lies
along the axle, pointing in. The shaft carries the axle round and the arrow
with it, which changes it at ``L·Ω``, square to the axle and level: only a
torque about the level line through the hinge does that (:func:`torque_n_m`).
The hinge gives none about that line, gravity gives ``m·g·R`` one way, so the
track must push up by more than the weight, ``ΔN`` at the lever ``R``:

    ΔN·R = L·Ω   →   ΔN = I_s·ω·Ω/R = I_s·Ω²/a

``I_s = m·a²/2`` for a solid disc or cylinder, ``m·a²`` for a thin ring
(:func:`spin_inertia_kg_m2`). This is exact for a level axle hinged at the
height of the wheel's middle: the wheel's own turn about the vertical,
``I_t·Ω``, keeps its direction and asks for nothing, and the pull to the middle
acts at the hinge's height. Turned the other way, ``ω`` and the turn of the
arrow both change sign: the push is the same. For a disc
``ΔN/(m·g) = a·Ω²/(2g)``: the track's radius and the mass drop out (Magnus,
*Kreisel*, 1971, as German Wikipedia's "Kurvenkreisel" gives it).

**The hinge and the scale** (:func:`pull_n`). The wheel's middle goes round a
circle, so the axle pulls it in with ``m·R·Ω²``. Up and down nothing moves, so
the forces on wheel and axle balance: the hinge holds the axle down with
``ΔN``. The scale under the track reads ``m·g + ΔN`` and the shaft is lifted by
``ΔN``: the mill as a whole weighs no more. The wheel presses with twice its
weight at ``Ω₂ = √(m·g·a/I_s)`` (:func:`twice_rad_s`), ``√(2g/a)`` for a disc.

**What it leaves out.** The wheel's width: a wide cylinder cannot roll on a
circle without slipping across its width, which grinds; the model's wheel is
thin. The axle's mass (Grammel, *Der Kreisel*, 1920: about half its weight adds
to the push), rolling resistance, the drive's torque and the air; the track's
give and the tilt of the axle it brings; a steady turn only. Each wheel has its
own hinge: two wheels on one stiff axle through the shaft ask equal and
opposite torques of it, which only bend it, and press no harder (Grammel, §14).
No time loop: every number is a closed form, and the page turns its drawing by
``Ω·Δt`` a frame.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: What the wheel is: a solid disc (a millstone, a cylinder) or a thin ring.
SHAPES = ("disc", "ring")
#: ``I_s/(m·a²)`` about the axle: the solid disc's ½, the thin ring's 1.
SPIN_SHARE = {"disc": 0.5, "ring": 1.0}
#: The bounds: a wheel from a toy's to a cement mill's rollers (up to 80 t,
#: German Wikipedia's "Kollergang"), the shaft at most ten turns a second
#: either way.
SMALLEST_RADIUS_M = 0.05
LARGEST_RADIUS_M = 2.0
NEAREST_TRACK_M = 0.1
FARTHEST_TRACK_M = 5.0
LIGHTEST_KG = 0.1
HEAVIEST_KG = 100_000.0
FASTEST_RPM = 600.0


@dataclass(frozen=True)
class Mill:
    #: ``a``: the wheel's radius.
    radius_m: float = 0.5
    #: ``R``: from the shaft to the wheel's middle, where it stands on the track.
    track_m: float = 0.8
    #: ``m``: one wheel.
    mass_kg: float = 1000.0
    shape: str = "disc"
    #: The shaft's turns a minute; below naught, the other way round.
    rpm: float = 30.0

    def __post_init__(self) -> None:
        if not SMALLEST_RADIUS_M <= self.radius_m <= LARGEST_RADIUS_M:
            raise ValueError(f"the wheel's radius is between {SMALLEST_RADIUS_M:g} and {LARGEST_RADIUS_M:g} m")
        if not NEAREST_TRACK_M <= self.track_m <= FARTHEST_TRACK_M:
            raise ValueError(f"the wheel stands between {NEAREST_TRACK_M:g} and {FARTHEST_TRACK_M:g} m from the shaft")
        if not LIGHTEST_KG <= self.mass_kg <= HEAVIEST_KG:
            raise ValueError(f"a wheel weighs between {LIGHTEST_KG:g} and {HEAVIEST_KG:g} kg")
        if self.shape not in SHAPES:
            raise ValueError("a wheel is a disc or a ring")
        if not -FASTEST_RPM <= self.rpm <= FASTEST_RPM:
            raise ValueError(f"the shaft turns at most {FASTEST_RPM:g} times a minute either way")


def turn_rad_s(m: Mill) -> float:
    """``Ω``, the shaft's turn; below naught, the other way round."""
    return m.rpm * 2 * math.pi / 60


def spin_inertia_kg_m2(m: Mill) -> float:
    """``I_s``, about the axle: ``m·a²/2`` for a disc, ``m·a²`` for a ring."""
    return SPIN_SHARE[m.shape] * m.mass_kg * m.radius_m**2


def spin_rad_s(m: Mill) -> float:
    """``ω = Ω·R/a``: rolling without slipping, the wheel's middle goes round
    at ``Ω·R`` and its rim at the track stands still."""
    return turn_rad_s(m) * m.track_m / m.radius_m


def spin_momentum(m: Mill) -> float:
    """``L = I_s·|ω|``, along the axle, pointing in (or out, turned the other
    way)."""
    return spin_inertia_kg_m2(m) * abs(spin_rad_s(m))


def torque_n_m(m: Mill) -> float:
    """``L·|Ω|``: how fast the shaft turns the spin's arrow, and so the torque
    about the hinge's level line that it takes."""
    return spin_momentum(m) * abs(turn_rad_s(m))


def weight_n(m: Mill) -> float:
    return m.mass_kg * G


def extra_press_n(m: Mill) -> float:
    """``ΔN = I_s·Ω²/a``: what the track pushes beyond the weight, and what the
    hinge holds the axle down with."""
    return spin_inertia_kg_m2(m) * turn_rad_s(m) ** 2 / m.radius_m


def pull_n(m: Mill) -> float:
    """``m·R·Ω²``: the axle's pull to the middle."""
    return m.mass_kg * m.track_m * turn_rad_s(m) ** 2


def twice_rad_s(m: Mill) -> float:
    """``Ω₂ = √(m·g·a/I_s)``: where the extra push is the weight again."""
    return math.sqrt(weight_n(m) * m.radius_m / spin_inertia_kg_m2(m))


@dataclass(frozen=True)
class MillFigures:
    #: ``Ω``, signed as the shaft turns.
    turn_rad_s: float
    #: ``ω``, signed as ``Ω``.
    spin_rad_s: float
    spin_inertia_kg_m2: float
    #: ``L``.
    spin_momentum: float
    #: ``L·Ω``.
    torque_n_m: float
    weight_n: float
    #: ``ΔN``, the track's push beyond the weight and the hinge's hold down.
    extra_n: float
    #: ``m·g + ΔN``: what the scale under the track takes.
    press_n: float
    #: ``(m·g + ΔN)/(m·g)``.
    press_ratio: float
    #: What the scale shows: the push over ``g``.
    scale_kg: float
    #: ``m·R·Ω²``.
    pull_n: float
    #: ``Ω₂`` in turns a minute.
    twice_rpm: float


def figures(m: Mill) -> MillFigures:
    weight = weight_n(m)
    extra = extra_press_n(m)
    return MillFigures(
        turn_rad_s=turn_rad_s(m),
        spin_rad_s=spin_rad_s(m),
        spin_inertia_kg_m2=spin_inertia_kg_m2(m),
        spin_momentum=spin_momentum(m),
        torque_n_m=torque_n_m(m),
        weight_n=weight,
        extra_n=extra,
        press_n=weight + extra,
        press_ratio=(weight + extra) / weight,
        scale_kg=(weight + extra) / G,
        pull_n=pull_n(m),
        twice_rpm=twice_rad_s(m) * 60 / (2 * math.pi),
    )
