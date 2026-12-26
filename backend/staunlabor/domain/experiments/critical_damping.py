"""The door that shuts gently (the page ``doorcloser``): a spring pulls a door shut, oil slows it, and how much oil is right.

The door turns about its hinges. The spring pulls it back towards shut, the harder the wider it stands open, and the oil holds
against it, the harder the faster it turns: ``I·θ″ + c·θ′ + k·θ = 0``, the damped oscillator of the English Wikipedia's "Damping"
and "Harmonic oscillator" with a turn in place of a way. The door is a flat plate on one edge, ``I = m·b²/3`` ("List of moments of
inertia"). It is let go at rest at a right angle, and everything has a closed form (:func:`angle`).

**What decides** is the oil against the critical amount, ``c_c = 2·√(k·I)``: ``ζ = c/c_c``. Below it the door reaches the frame
after ``(π − arccos ζ)/(ω₀·√(1 − ζ²))`` with the edge still moving at ``b·ω₀·θ₀·e^(−ζω₀t)``: it slams. From it on the door, in this
model, only ever creeps up to the frame, so "shut" is taken as within :data:`NEAR_DEG`; more oil then only costs time. Both physics
texts read (Chong, "Complex Methods for the Sciences", §5.3; Tatum, "Classical Mechanics", §11.5iii) take the door closer for their
example of it.

**A swing door** has no frame to stop it: with too little oil it goes past the middle, by ``θ₀·e^(−πζ/√(1−ζ²))`` the first time. It
rests soonest not at the critical amount but where that first swing just stays within :data:`NEAR_DEG`, ``ζ = L/√(π² + L²)`` with
``L = ln(θ₀/NEAR_DEG)``: 0.82.

**Assumed**: the door's width, the start at rest at 90°, a degree for "shut", the page's start (60 kg, 12 N·m a radian); that a door
which hits the frame stays there. **Left out**: that a real closer's spring still pulls when the door is shut, its two valves (one
for the sweep, one for the last degrees), the lever's changing gear, the latch, the draught, friction in the hinges, oil that thins
as it warms.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

Kind = Literal["frame", "swing"]

KINDS: tuple[Kind, ...] = ("frame", "swing")
#: The door's width, m, and the angle it is let go at, degrees.
WIDTH_M = 0.9
OPEN_DEG = 90.0
#: From here on the page calls the door shut, or at rest, degrees.
NEAR_DEG = 1.0
#: The angle up to which the American rule for accessible doors takes the time, degrees from the latch (ADA Standards, 404.2.8.1).
RULE_DEG = 12.0
#: What the sliders reach: the door's mass, kg, the spring, N·m a radian, the oil, N·m·s a radian.
MASS_KG = (20.0, 120.0)
SPRING_NM = (5.0, 40.0)
OIL_NMS = (0.0, 100.0)
#: Halvings of an interval that holds a crossing: more than a float can tell apart.
HALVINGS = 80


@dataclass(frozen=True)
class Door:
    """A door in a frame or one that swings through, its mass, kg, the spring, N·m a radian, and the oil, N·m·s a radian."""

    kind: Kind = "frame"
    mass_kg: float = 60.0
    spring_nm: float = 12.0
    oil_nms: float = 6.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the door is one of " + ", ".join(KINDS))
        for name, (low, high) in {"mass_kg": MASS_KG, "spring_nm": SPRING_NM, "oil_nms": OIL_NMS}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    #: The door's moment of inertia about its hinges, kg·m².
    inertia_kgm2: float
    #: The critical amount of oil, N·m·s a radian, and the door's own as a share of it.
    critical_nms: float
    zeta: float
    #: When the door hits the frame, s, and how fast its edge is then, m/s; none from the critical amount on, and for a swing door.
    slam_s: float | None
    slam_m_s: float
    #: How far a swing door first goes past the middle, degrees.
    over_deg: float
    #: From when on the door stays within ``NEAR_DEG``, s: none without oil if it swings through; and that with the critical amount.
    shut_s: float | None
    critical_s: float
    #: When it first comes within ``RULE_DEG``, s.
    rule_s: float
    #: The amount of oil at which a swing door rests soonest, N·m·s a radian.
    quickest_nms: float


def _inertia(door: Door) -> float:
    return door.mass_kg * WIDTH_M**2 / 3


def _omega(door: Door) -> float:
    """How fast the door would swing without oil, radians a second."""
    return math.sqrt(door.spring_nm / _inertia(door))


def oil_for(door: Door, zeta: float) -> float:
    """The oil that is ``zeta`` times the critical amount for this door and spring, N·m·s a radian."""
    return 2 * zeta * math.sqrt(door.spring_nm * _inertia(door))


def _share(zeta: float, tau: float) -> float:
    """The angle as a share of the first one, ``tau = ω₀t`` after letting go, as if there were no frame."""
    x = (zeta * zeta - 1) * tau * tau
    if abs(x) < 1e-6:
        # At the critical amount the two solutions fall together: the series holds on both sides of it.
        return math.exp(-zeta * tau) * (1 + x / 2 + zeta * tau * (1 + x / 6))
    root = math.sqrt(abs(zeta * zeta - 1))
    if x < 0:
        return math.exp(-zeta * tau) * (math.cos(root * tau) + zeta / root * math.sin(root * tau))
    # The slow and the fast way back; 1/(ζ + root) is ζ − root without the loss of digits.
    slow, fast = 1 / (zeta + root), zeta + root
    return (fast * math.exp(-slow * tau) - slow * math.exp(-fast * tau)) / (fast - slow)


def _touch(zeta: float) -> float:
    """``ω₀t`` when the door first reaches the middle, below the critical amount."""
    return (math.pi - math.acos(zeta)) / math.sqrt(1 - zeta * zeta)


def angle(door: Door, t_s: float) -> float:
    """How far the door stands open ``t_s`` after it was let go, degrees; past the middle it is negative. In a frame it stays there."""
    if not t_s >= 0:
        raise ValueError("the time must not be negative")
    zeta = door.oil_nms / oil_for(door, 1.0)
    tau = _omega(door) * t_s
    if door.kind == "frame" and zeta < 1 and tau >= _touch(zeta):
        return 0.0
    return OPEN_DEG * _share(zeta, tau)


def _crossing(inside: Callable[[float], bool], low: float, high: float) -> float:
    """Where ``inside`` turns true between ``low`` and ``high``."""
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        low, high = (low, middle) if inside(middle) else (middle, high)
    return high


def _first_within(zeta: float, deg: float) -> float:
    """``ω₀t`` when the door first comes within ``deg`` of the middle."""

    def inside(tau: float) -> bool:
        return OPEN_DEG * _share(zeta, tau) <= deg

    if zeta < 1:
        return _crossing(inside, 0.0, _touch(zeta))
    high = 1.0
    while not inside(high):
        high *= 2
    return _crossing(inside, 0.0, high)


def _rests(zeta: float) -> float:
    """``ω₀t`` from when on a swing door stays within ``NEAR_DEG``, below the critical amount and with some oil."""
    half = math.pi / math.sqrt(1 - zeta * zeta)
    # The furthest points come every half swing, each a fixed share of the one before: the last one outside.
    last = math.ceil(math.log(OPEN_DEG / NEAR_DEG) / (zeta * half)) - 1
    start = last * half
    return _crossing(lambda tau: OPEN_DEG * abs(_share(zeta, tau)) <= NEAR_DEG, start, start + _touch(zeta))


def _shut(kind: Kind, zeta: float) -> float | None:
    if kind == "frame" or zeta >= 1:
        return _first_within(zeta, NEAR_DEG)
    return _rests(zeta) if zeta > 0 else None


def figures(door: Door) -> Figures:
    """The page's numbers."""
    omega = _omega(door)
    critical = oil_for(door, 1.0)
    zeta = door.oil_nms / critical
    free = zeta < 1
    slams = free and door.kind == "frame"
    touch = _touch(zeta) if slams else None
    shut = _shut(door.kind, zeta)
    near = math.log(OPEN_DEG / NEAR_DEG)
    return Figures(
        inertia_kgm2=_inertia(door),
        critical_nms=critical,
        zeta=zeta,
        slam_s=None if touch is None else touch / omega,
        slam_m_s=0.0 if touch is None else WIDTH_M * omega * math.radians(OPEN_DEG) * math.exp(-zeta * touch),
        over_deg=OPEN_DEG * math.exp(-math.pi * zeta / math.sqrt(1 - zeta * zeta)) if free and not slams else 0.0,
        shut_s=None if shut is None else shut / omega,
        critical_s=_first_within(1.0, NEAR_DEG) / omega,
        rule_s=_first_within(zeta, RULE_DEG) / omega,
        quickest_nms=oil_for(door, near / math.hypot(math.pi, near)),
    )
