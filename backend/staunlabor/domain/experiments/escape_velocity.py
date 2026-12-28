"""One jump and gone (the page ``jumpoff``): from how large a world a person could jump off for ever, and how high and how long the
jump goes where it does come back.

**The model.** The world is an even ball that does not turn, without air and alone in space; the jumper leaves its ground straight up
and does nothing more. Then only the energy counts, and everything is closed form.

* The jumper's speed as the feet leave the ground, ``v = √(2·g·h)``, from the height ``h`` the same jump reaches on Earth (0.45 m, the
  figure of a textbook problem: R. Knight, *Physics for Scientists and Engineers*, 13.45). Linthorne's jumper on a force plate
  reached 0.375 m (*American Journal of Physics* 69, 1198, 2001).
* The escape speed at the ground, ``v_e = K·R·√ρ`` with ``K = √(8πG/3)`` (Wikipedia, "Escape velocity"): it grows with the world's
  size, and only with the root of its density.
* With ``v < v_e`` and ``sin ψ = v/v_e``: the jump rises ``H = R·tan²ψ`` and is back after ``T = (2R/v_e)·(ψ + sin ψ·cos ψ)/cos³ψ``.
  The first is energy conserved, the second the radial Kepler equation (Wikipedia, "Radial trajectory") counted from the top, so that a
  hop of half a metre on the Earth loses no digits.
* From ``v_e`` on nothing brings the jumper back, and ``√(v² − v_e²)`` is left far away.

:func:`height_m` gives the place at any moment: the same equation, solved by halving; above the escape speed its hyperbolic twin, and
within a millionth of it the parabola between the two.

**What it leaves out.** That legs in weak gravity need not lift the body's weight as they push, which would make the jump faster; that a
spacesuit makes it slower. The world's turning (Bennu's equator moves with half of its escape speed), its true shape, and the planet it
may circle: who leaves Deimos goes on round Mars.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G as G0

#: The gravitational constant (CODATA 2022), m³/(kg·s²).
NEWTON = 6.6743e-11
#: Mean diameter, m, and mean density, kg/m³ (Wikipedia: "101955 Bennu", "Deimos (moon)", "Moon", "Earth").
WORLDS: dict[str, tuple[float, float]] = {
    "bennu": (490.06, 1190.0),
    "deimos": (12_540.0, 1395.0),
    "moon": (3_474_302.6, 3344.0),
    "earth": (12_742_000.0, 5513.0),
}
#: So many radii above the ground a jumper who is not coming back counts as gone.
FAR_RADII = 20.0
#: This near the escape speed, in the share of the energy, the flight is reckoned as the parabola.
NEAR = 1e-6
#: The bounds.
DIAMETER_M = (10.0, 2e7)
DENSITY = (100.0, 10_000.0)
JUMP_M = (0.01, 2.0)


@dataclass(frozen=True)
class Leap:
    diameter_m: float = WORLDS["deimos"][0]
    #: ρ: the world's mean density, kg/m³.
    density: float = WORLDS["deimos"][1]
    #: h: how high the same jump lifts the body on Earth.
    jump_m: float = 0.45

    def __post_init__(self) -> None:
        for name, (least, most) in (("diameter_m", DIAMETER_M), ("density", DENSITY), ("jump_m", JUMP_M)):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class LeapFigures:
    #: g at the ground of this world, m/s².
    gravity: float
    #: v: the speed as the feet leave the ground; v_e: the escape speed there.
    speed_m_s: float
    escape_m_s: float
    #: The largest world of this density one could jump off.
    widest_m: float
    #: How high the jump goes and after how long it is over; None where it never ends.
    top_m: float | None
    air_s: float | None
    #: What is left of the speed far away, and when the jumper is ``FAR_RADII`` up; None where the jump comes back.
    left_m_s: float | None
    far_s: float | None


def _per_metre(density: float) -> float:
    """``v_e/R = √(8πGρ/3)``, 1/s."""
    return math.sqrt(8 * math.pi * NEWTON * density / 3)


def _energy(leap: Leap) -> float:
    """``(v/v_e)² = 2·g·h/v_e²``: from 1 on the jumper is gone."""
    return 2 * G0 * leap.jump_m / (_per_metre(leap.density) * leap.diameter_m / 2) ** 2


def _swept(psi: float) -> float:
    return psi + math.sin(psi) * math.cos(psi)


def _spread(chi: float) -> float:
    return math.sinh(chi) * math.cosh(chi) - chi


def _far_s(leap: Leap) -> float:
    """When a jumper who is not coming back is ``FAR_RADII`` up."""
    over = _energy(leap) - 1
    rate = _per_metre(leap.density)
    if over < NEAR:
        return 2 / 3 * ((1 + FAR_RADII) ** 1.5 - 1) / rate
    ends = (math.asinh(math.sqrt(over * (1 + radii))) for radii in (FAR_RADII, 0.0))
    high, low = (_spread(chi) for chi in ends)
    return (high - low) / over**1.5 / rate


def figures(leap: Leap) -> LeapFigures:
    """The page's numbers for ``leap``."""
    radius = leap.diameter_m / 2
    rate = _per_metre(leap.density)
    escape = rate * radius
    speed = math.sqrt(2 * G0 * leap.jump_m)
    energy = _energy(leap)
    stays = energy < 1
    psi = math.asin(math.sqrt(energy)) if stays else 0.0
    return LeapFigures(
        gravity=4 / 3 * math.pi * NEWTON * leap.density * radius,
        speed_m_s=speed,
        escape_m_s=escape,
        widest_m=2 * speed / rate,
        top_m=radius * energy / (1 - energy) if stays else None,
        air_s=2 * _swept(psi) / (1 - energy) ** 1.5 / rate if stays else None,
        left_m_s=None if stays else escape * math.sqrt(energy - 1),
        far_s=None if stays else _far_s(leap),
    )


def _solve(rising: Callable[[float], float], target: float, high: float) -> float:
    """Where ``rising`` reaches ``target`` between 0 and ``high``, by halving."""
    low = 0.0
    for _ in range(60):
        middle = (low + high) / 2
        if rising(middle) < target:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def height_m(leap: Leap, t_s: float) -> float:
    """How high the jumper is ``t_s`` after the feet left the ground; naught once the jump is over."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the time is naught or more")
    radius = leap.diameter_m / 2
    energy = _energy(leap)
    # Time in units of R/v_e.
    t = t_s * _per_metre(leap.density)
    if abs(energy - 1) < NEAR:
        return radius * ((1 + 1.5 * t) ** (2 / 3) - 1)
    if energy < 1:
        psi = math.asin(math.sqrt(energy))
        left = abs(_swept(psi) - t * (1 - energy) ** 1.5)
        if left >= _swept(psi):
            return 0.0
        now = _solve(_swept, left, psi)
        return radius * (energy - math.sin(now) ** 2) / (1 - energy)
    over = energy - 1
    start = math.asinh(math.sqrt(over))
    target = _spread(start) + t * over**1.5
    high = start + 1
    while _spread(high) < target:
        high *= 2
    return radius * (math.sinh(_solve(_spread, target, high)) ** 2 / over - 1)
