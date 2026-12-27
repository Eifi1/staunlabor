"""The asteroid that flies apart (the page ``rubblepile``): how fast a heap of rubble in space may turn.

**The barrier.** A ball of density ``ρ`` holds a loose stone at its equator while its gravity, ``4/3·π·G·ρ·R``, is at least
the ``ω²·R`` the stone needs to go round with the ground. The radius cancels: ``ω_c² = 4/3·π·G·ρ``, the shortest period
``P_c = √(3π/(G·ρ))`` (P. Pravec and A. W. Harris, *Icarus* 148, 12, 2000, as A. Carbognani, arXiv:1903.11876, eq. (1), and
C.-K. Chang et al., arXiv:1407.8264, quote it: some 3.3 hours over the root of the density in g/cm³). At that period the
ground at the equator is as fast as a satellite just above it.

**A stone let go** faster than that flies on with the ground's speed ``ω·R``, straight along, and from then on feels only the
ball's gravity: a Kepler orbit with its lowest point at the ground (:func:`stone`; derived). With ``u = ω/ω_c`` it rises to
``u²/(2 − u²)`` radii from the middle and comes back; from ``u = √2`` on, the escape velocity, it does not.

**What glue would do.** Cut the ball in two halves along its axis. Turning pulls them apart with ``¼·π·ρ·ω²·R⁴``, gravity
holds them with ``¼·π·ρ·ω_c²·R⁴``; the rest, over the cut ``π·R²``, is the mean pull the material has to bear,
``¼·ρ·R²·(ω² − ω_c²)`` (:func:`needed_pa`; derived). It grows as the square of the size: that is why a little glue holds a small
body at a speed a large one cannot stand. It is a mean and so the least: M. Hirabayashi and D. J. Scheeres
(arXiv:1411.5926) find 75 to 85 Pa of cohesion in the core of (29075) 1950 DA by finite elements where this mean is 36 Pa.

**What it leaves out**: shape (real asteroids are lumpy, and a long one is weaker at its tips), friction and the slow slide of
rubble towards the equator, which begins before the barrier, the loosened stones' own gravity and collisions, the asteroid
slowing down as it sheds them, and the sun's push that spins small asteroids up over ages (the YORP effect), which the page
only names.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gravitational constant, N·m²/kg² (CODATA).
G = 6.6743e-11
#: What an asteroid may be here: its density, kg/m³; its diameter, m; one turn, h.
DENSITY = (800.0, 4000.0)
DIAMETER_M = (10.0, 10_000.0)
PERIOD_H = (1.0, 12.0)
#: The glue of the chart's second line, Pa: weak lunar soil, as Rozitis et al. (*Nature* 512, 174, 2014) have it.
LUNAR_PA = 100.0
#: Asteroids of the chart: diameter, m, and one turn, h. Vesta, Itokawa and Bennu from Wikipedia's articles; 1950 DA from
#: Rozitis et al. and Busch et al. as quoted there; 2001 OE84 from Chang et al.; 2025 MN45 from the Rubin Observatory's
#: news of 7 January 2026; 2010 JL88 from arXiv:1503.07454.
ASTEROIDS: dict[str, tuple[float, float]] = {
    "Vesta": (522_770.0, 5.342),
    "Itokawa": (330.0, 12.132),
    "Bennu": (490.0, 4.296),
    "1950 DA": (1300.0, 2.1216),
    "2001 OE84": (650.0, 29.19 / 60),
    "2025 MN45": (710.0, 1.88 / 60),
    "2010 JL88": (13.0, 25 / 3600),
}

#: Below this, the Stumpff functions are summed as series: their closed forms lose digits near naught.
_SMALL = 1e-2


@dataclass(frozen=True)
class Asteroid:
    #: ρ, kg/m³, the hollows between the stones included: such a ball's barrier is at 2.2 hours.
    density: float = 2250.0
    diameter_m: float = 1000.0
    #: P: one turn, h.
    period_h: float = 4.0

    def __post_init__(self) -> None:
        _between(self.density, DENSITY, "the density is 800 to 4000 kg/m³")
        _between(self.diameter_m, DIAMETER_M, "the diameter is 10 to 10000 m")
        _between(self.period_h, PERIOD_H, "one turn takes 1 to 12 hours")


@dataclass(frozen=True)
class SpinFigures:
    #: P_c: the shortest turn at which loose stones stay down, and P_c/√2, from which on they do not come back, h.
    barrier_h: float
    escape_h: float
    #: The shortest turn this size could stand with a little glue, :data:`LUNAR_PA`, h.
    glued_h: float
    #: At the equator, m/s²: what gravity gives, and what a stone needs to go round with the ground.
    gravity: float
    needed: float
    #: The ground's speed at the equator, m/s.
    ground_m_s: float
    #: The mean pull on a cut through the middle, Pa; naught as long as gravity holds the halves.
    glue_pa: float
    #: How far from the middle a loosened stone rises, in radii, and when it is back, h; None if it stays or is gone.
    highest: float | None
    back_h: float | None


@dataclass(frozen=True)
class Stone:
    """A stone that lay at the equator on the right, seen from above the pole, in radii from the middle."""

    x: float
    y: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def _positive(*values: float) -> None:
    if not all(math.isfinite(v) and v > 0 for v in values):
        raise ValueError("density, diameter and period are more than naught")


def barrier_rad_s(density: float) -> float:
    """``ω_c = √(4/3·π·G·ρ)``, 1/s: as fast as a ball of this density turns with its loose stones on."""
    _positive(density)
    return math.sqrt(4 / 3 * math.pi * G * density)


def _turn_h(rad_s: float) -> float:
    return 2 * math.pi / rad_s / 3600


def needed_pa(density: float, diameter_m: float, period_h: float) -> float:
    """``¼·ρ·R²·(ω² − ω_c²)``, naught below the barrier: the mean pull on a cut through the axis."""
    _positive(density, diameter_m, period_h)
    omega = 2 * math.pi / (period_h * 3600)
    return max(0.0, density * (diameter_m / 2) ** 2 * (omega**2 - barrier_rad_s(density) ** 2) / 4)


def fastest_h(density: float, diameter_m: float, strength_pa: float) -> float:
    """The shortest turn, h, at which a cut bears no more than ``strength_pa``: :func:`needed_pa` the other way round."""
    _positive(density, diameter_m)
    if not (math.isfinite(strength_pa) and strength_pa >= 0):
        raise ValueError("the strength is naught or more")
    return _turn_h(math.sqrt(barrier_rad_s(density) ** 2 + 4 * strength_pa / (density * (diameter_m / 2) ** 2)))


def figures(asteroid: Asteroid) -> SpinFigures:
    """The page's numbers."""
    radius = asteroid.diameter_m / 2
    omega = 2 * math.pi / (asteroid.period_h * 3600)
    limit = barrier_rad_s(asteroid.density)
    u2 = (omega / limit) ** 2
    comes_back = 1 < u2 < 2
    return SpinFigures(
        barrier_h=_turn_h(limit),
        escape_h=_turn_h(limit * math.sqrt(2)),
        glued_h=fastest_h(asteroid.density, asteroid.diameter_m, LUNAR_PA),
        gravity=limit**2 * radius,
        needed=omega**2 * radius,
        ground_m_s=omega * radius,
        glue_pa=needed_pa(asteroid.density, asteroid.diameter_m, asteroid.period_h),
        highest=u2 / (2 - u2) if comes_back else None,
        # Kepler's third law for the half axis 1/(2 − u²), in radii.
        back_h=_turn_h(limit) * (2 - u2) ** -1.5 if comes_back else None,
    )


def _stumpff(z: float) -> tuple[float, float]:
    """``c₂`` and ``c₃`` of the universal variable."""
    if abs(z) < _SMALL:
        return 1 / 2 - z / 24 + z * z / 720 - z**3 / 40320, 1 / 6 - z / 120 + z * z / 5040 - z**3 / 362880
    root = math.sqrt(abs(z))
    if z > 0:
        return (1 - math.cos(root)) / z, (root - math.sin(root)) / (z * root)
    return (math.cosh(root) - 1) / -z, (math.sinh(root) - root) / (-z * root)


def _flight(u: float, tau: float) -> tuple[float, float]:
    """Kepler's problem from the lowest point at radius 1 with speed ``u`` across, gravity 1 there, by the universal
    variable ``χ``: ``τ = χ + e·χ³·c₃``. On the way out the right side bends upwards, so Newton's steps from above close in
    from one side; on an ellipse's way back the way out is mirrored."""
    alpha, e = 2 - u * u, u * u - 1
    back = 1.0
    chi = tau
    if alpha > 0:
        lap = 2 * math.pi * alpha**-1.5
        tau %= lap
        if tau > lap / 2:
            tau, back = lap - tau, -1.0
        chi = min(tau, math.pi / math.sqrt(alpha))
    elif alpha < 0:
        root = math.sqrt(-alpha)
        chi = min(tau, math.asinh(root * tau + root**3 * tau / e) / root)
    for _ in range(60):
        c2, c3 = _stumpff(alpha * chi * chi)
        step = (chi + e * chi**3 * c3 - tau) / (1 + e * chi * chi * c2)
        chi -= step
        if abs(step) <= 1e-14 * (1 + chi):
            break
    c2, c3 = _stumpff(alpha * chi * chi)
    return 1 - chi * chi * c2, back * u * (tau - chi**3 * c3)


def stone(asteroid: Asteroid, hours: float) -> Stone:
    """Where the stone is ``hours`` after it was let go: on the ground, turning with it, or on its orbit."""
    if not (math.isfinite(hours) and hours >= 0):
        raise ValueError("the time is naught or more")
    omega = 2 * math.pi / asteroid.period_h
    limit = barrier_rad_s(asteroid.density) * 3600
    if omega <= limit:
        return Stone(math.cos(omega * hours), math.sin(omega * hours))
    return Stone(*_flight(omega / limit, limit * hours))
