"""The thrown baton (the page ``baton``): an uneven stick thrown up spinning, the one point of it that flies like a ball, and how far
any other point is carried off that ball's path.

**The stick** (:class:`Throw`). A straight, stiff, thin rod whose mass is spread evenly, with a ball at one end and a smaller one, the tip,
at the other, both taken as points. Places on it are measured from the ball's end.

**The point** (:func:`balance_m`). The centre of mass, ``a = L·(m_rod/2 + m_tip)/M``: Wikipedia, "Center of mass", for two particles
``(m₁r₁ + m₂r₂)/(m₁ + m₂)``, the rod counted as a mass at its own middle ("if the body has uniform density, it will be located at the
centroid"). The same article calls it the balance point.

**The flight** (:func:`point_at`). The forces inside the stick cancel in pairs, gravity alone is left, and the centre of mass goes
``x = u·t``, ``y = w·t − g·t²/2`` (OpenStax, *University Physics* 1, 9.6: such a centre of mass "is now a projectile"; 4.3 for the
parabola). Gravity has no lever about the centre of mass, so the angular momentum ``I·ω`` stays and with it the turning. A point ``s`` from
the ball's end is ``s − a`` from the centre, on a circle round it.

**What another point needs besides gravity** (:func:`extra_m_s2`): the pull towards the centre of its circle, ``ω²·|s − a|``.

**The page's stick** is made up: 70 cm, a rod of 100 g, a ball of 120 g and a tip of 30 g; so is the throw. A twirler's baton is balanced
at its middle (Wikipedia, "Baton twirling", after F. Miller's handbook); this one is uneven on purpose.

**What it leaves out.** The air, the size of the balls, the rod's thickness and bending, a turning that leaves the plane of the drawing
(the page ``racket``), the hand: the throw begins with the speed of the centre of mass and the turning as given, the stick level.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665


@dataclass(frozen=True)
class Throw:
    """The stick, how it is thrown and which of its points is marked."""

    #: From end to end, m.
    length_m: float = 0.7
    #: The rod, the ball at one end and the tip at the other, kg.
    rod_kg: float = 0.1
    ball_kg: float = 0.12
    tip_kg: float = 0.03
    #: The centre of mass at the release, m/s: upwards and along.
    up_m_s: float = 5.0
    along_m_s: float = 1.5
    #: Turns a second.
    turns_s: float = 2.0
    #: The marked point, m from the ball's end.
    mark_m: float = 0.35

    def __post_init__(self) -> None:
        bounds = {
            "length_m": (0.3, 1.0),
            "rod_kg": (0.0, 0.3),
            "ball_kg": (0.0, 0.3),
            "tip_kg": (0.0, 0.3),
            "up_m_s": (1.0, 8.0),
            "along_m_s": (0.0, 4.0),
            "turns_s": (0.0, 4.0),
        }
        for name, (lowest, highest) in bounds.items():
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")
        if not 0 <= self.mark_m <= self.length_m:
            raise ValueError("mark_m must be on the stick")
        if mass_kg(self) < 0.01:
            raise ValueError("the stick must weigh at least 0.01 kg")


@dataclass(frozen=True)
class BatonFigures:
    """The page's numbers for a throw."""

    #: The balance point, m from the ball's end, and the mark's distance from it, m.
    balance_m: float
    off_m: float
    #: The top of the centre's arc over the release, m; the time until it is back at that height, s; the turns by then.
    peak_m: float
    flight_s: float
    turns: float
    #: What the mark needs besides gravity, m/s².
    extra_m_s2: float
    #: About the balance point: the moment of inertia, kg·m², and the angular momentum, kg·m²/s.
    inertia_kg_m2: float
    momentum_kg_m2_s: float


def mass_kg(throw: Throw) -> float:
    """The whole stick."""
    return throw.rod_kg + throw.ball_kg + throw.tip_kg


def balance_m(throw: Throw) -> float:
    """``L·(m_rod/2 + m_tip)/M``: the centre of mass, from the ball's end."""
    return throw.length_m * (throw.rod_kg / 2 + throw.tip_kg) / mass_kg(throw)


def inertia_kg_m2(throw: Throw) -> float:
    """About the centre of mass: the rod's ``m·L²/12`` moved there by the parallel-axis theorem, the two ends as points."""
    a, length = balance_m(throw), throw.length_m
    rod = throw.rod_kg * (length**2 / 12 + (length / 2 - a) ** 2)
    return rod + throw.ball_kg * a**2 + throw.tip_kg * (length - a) ** 2


def omega(throw: Throw) -> float:
    """The turning, rad/s."""
    return 2 * math.pi * throw.turns_s


def flight_s(throw: Throw) -> float:
    """``2·w/g``: until the centre of mass is back at the height of its release."""
    return 2 * throw.up_m_s / G0


def point_at(throw: Throw, s_m: float, t_s: float) -> tuple[float, float]:
    """The point ``s_m`` from the ball's end, ``t_s`` after the release: along and up from where the centre of mass left, m."""
    reach, angle = s_m - balance_m(throw), omega(throw) * t_s
    return (
        throw.along_m_s * t_s + reach * math.cos(angle),
        throw.up_m_s * t_s - G0 * t_s**2 / 2 + reach * math.sin(angle),
    )


def extra_m_s2(throw: Throw, s_m: float) -> float:
    """``ω²·|s − a|``: the acceleration a point needs besides gravity to keep to its circle."""
    return omega(throw) ** 2 * abs(s_m - balance_m(throw))


def figures(throw: Throw) -> BatonFigures:
    """The page's numbers for ``throw``."""
    balance, flight, inertia = balance_m(throw), flight_s(throw), inertia_kg_m2(throw)
    return BatonFigures(
        balance_m=balance,
        off_m=abs(throw.mark_m - balance),
        peak_m=point_at(throw, balance, flight / 2)[1],
        flight_s=flight,
        turns=throw.turns_s * flight,
        extra_m_s2=extra_m_s2(throw, throw.mark_m),
        inertia_kg_m2=inertia,
        momentum_kg_m2_s=inertia * omega(throw),
    )
