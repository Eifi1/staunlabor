"""Springs alone will not do: one wheel of a car, the quarter of the body it carries, and the spring and the damper
between the two, driven over a bump and over a rough road.

The exhibit is the corner of a car seen from the side. The wheel climbs a bump, the spring gives way, and the body
follows late and gently: that is the spring's part. But a spring only stores what the bump put into it and hands it
back, so without a damper the body goes on bouncing. The damper turns that motion into heat.

**The model** (:func:`drive`). The quarter car: two masses in one line, the body ``m_s`` and the wheel ``m_u``, joined
by the spring ``k`` and the damper ``c``, the wheel on its tyre, a stiff spring ``k_t``. Measured from where both hang
at rest, up, with the road's height ``y``::

    m_s·x_s'' = −k·(x_s − x_u) − c·(x_s' − x_u')
    m_u·x_u'' = +k·(x_s − x_u) + c·(x_s' − x_u') + k_t·(y − x_u)

as Haidar Gutiérrez Burgos writes it (Universidad de Concepción 2025, eq. (3.1), (3.2), (3.21)). The tyre can press on
the road but not pull at it: its load ``N = (m_s + m_u)·g + k_t·(y − x_u)`` ends at naught, and then the wheel is off
the road (J. G. Telles Ribeiro and A. Cunha Jr, arXiv:2605.05235, eq. (8)). The heat is ``∫ c·(x_s' − x_u')² dt``.

**The bump** is a metre long and one whole wave of a cosine, ``h/2·(1 − cos 2πvt/L)``: this model's choice.

**The two beats** (:func:`body_hz`, :func:`wheel_hz`) and the damping ratio (:func:`ratio`) by the simple rules of
B. Mason's lecture notes (after T. D. Gillespie): the body on spring and tyre in series, the wheel between both.

**The rough road** (:func:`shake`, :func:`tyre_load`). On a road whose steepness is random, no wavelength favoured, the
root mean square of the body's acceleration and of the tyre's changing load have closed forms (Gutiérrez Burgos, eq.
(3.16) and (3.17), after Limebeer and Massaro, Lot and Sadauckas)::

    J₁² ∝ (k²·M + c²·k_t)/(2·c·m_s²)
    J₂² ∝ (M²·(k²·M + c²·k_t) + k_t·m_s·m_u·(k_t·m_s − 2·k·M))/(2·c·m_s²),   M = m_s + m_u

Each has its least at one damper, and not at the same: ``c₁ = k·√(M/k_t)`` for comfort (eq. (3.30)), and a larger
one for grip (derived from (3.17) by its slope). The page shows each as a multiple of its own least, so the road's
roughness and the speed fall out. These two assume that the wheel never leaves the road.

**The numbers** are those of Mason's "large saloon": 300 and 30 kg, 20,000 and 160,000 N/m, 1500 N·s/m. A "worn" damper
is one with a quarter of that force, assumed.

**What it leaves out.** The other three wheels, so pitch and roll; that a real damper brakes harder as the body rises
than as it sinks, and not in proportion to the speed; friction, the tyre's own damping, stops at the ends of the
spring's travel; the seat; and that the tyre touches the road along a patch, not at a point.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: A quarter of the body and one wheel, kg, and the tyre's stiffness, N/m (Mason's large saloon).
BODY_KG = 300.0
WHEEL_KG = 30.0
TYRE_NM = 160_000.0
#: The bump's length, m: chosen.
BUMP_M = 1.0

#: The bounds of what the reader sets: the damper, N·s/m, the spring, N/m, the bump's height, m, the speed, km/h.
DAMPERS_NSM = (0.0, 5_000.0)
SPRINGS_NM = (15_000.0, 40_000.0)
HEIGHTS_M = (0.02, 0.08)
SPEEDS_KMH = (10.0, 50.0)

#: One step of the drive, s, its length from the foot of the bump, s, and how many steps lie between two kept moments.
STEP_S = 0.001
RUN_S = 10.0
KEEP = 5
#: Calm: the body stays within this share of the bump's height; and only a drive calm for its last second counts.
CALM = 0.1
SURE_S = 1.0

_ALL_KG = BODY_KG + WHEEL_KG


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return bounds[0] <= value <= bounds[1]


@dataclass(frozen=True)
class Ride:
    """The page's setting: the damper, the spring, the bump's height and the car's speed."""

    damper_nsm: float = 0.0
    spring_nm: float = 20_000.0
    height_m: float = 0.05
    speed_kmh: float = 30.0

    def __post_init__(self) -> None:
        if not _within(self.damper_nsm, DAMPERS_NSM):
            raise ValueError("the damper is 0 to 5000 N s/m")
        if not _within(self.spring_nm, SPRINGS_NM):
            raise ValueError("the spring is 15000 to 40000 N/m")
        if not _within(self.height_m, HEIGHTS_M):
            raise ValueError("the bump is 0.02 to 0.08 m high")
        if not _within(self.speed_kmh, SPEEDS_KMH):
            raise ValueError("the speed is 10 to 50 km/h")


@dataclass(frozen=True)
class Moment:
    """One moment of the drive: the time since the foot of the bump, s; the body and the wheel above their rest, m; the
    road under the wheel, m; the tyre's load on the road, N; the body's acceleration, m/s²; the heat so far, J."""

    t: float
    body: float
    wheel: float
    road: float
    load: float
    push: float
    heat: float


def road_m(ride: Ride, t: float) -> float:
    """The road's height under the wheel ``t`` seconds after the foot of the bump."""
    along = ride.speed_kmh / 3.6 * t
    return ride.height_m / 2 * (1 - math.cos(2 * math.pi * along / BUMP_M)) if 0 < along < BUMP_M else 0.0


def drive(ride: Ride) -> tuple[Moment, ...]:
    """The whole drive over the bump, a moment every five steps."""
    k, c, rest = ride.spring_nm, ride.damper_nsm, _ALL_KG * G

    def load(t: float, wheel: float) -> float:
        return max(0.0, rest + TYRE_NM * (road_m(ride, t) - wheel))

    def f(t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        body, up, wheel, wheel_up, _ = y
        apart = up - wheel_up
        strut = k * (body - wheel) + c * apart
        return (up, -strut / BODY_KG, wheel_up, (strut + load(t, wheel) - rest) / WHEEL_KG, c * apart * apart)

    def seen(t: float, y: tuple[float, ...]) -> Moment:
        return Moment(t, y[0], y[2], road_m(ride, t), load(t, y[2]), f(t, y)[1], y[4])

    y = (0.0, 0.0, 0.0, 0.0, 0.0)
    out = [seen(0.0, y)]
    for i in range(round(RUN_S / STEP_S)):
        y = rk4(f, i * STEP_S, y, STEP_S)
        if (i + 1) % KEEP == 0:
            out.append(seen((i + 1) * STEP_S, y))
    return tuple(out)


def _ride_rate(ride: Ride) -> float:
    """``k·k_t/(k + k_t)``: the spring and the tyre one on the other."""
    return ride.spring_nm * TYRE_NM / (ride.spring_nm + TYRE_NM)


def body_hz(ride: Ride) -> float:
    """The body's beat, the wheel's mass left out."""
    return math.sqrt(_ride_rate(ride) / BODY_KG) / (2 * math.pi)


def wheel_hz(ride: Ride) -> float:
    """The wheel's beat between spring and tyre, the body held still."""
    return math.sqrt((ride.spring_nm + TYRE_NM) / WHEEL_KG) / (2 * math.pi)


def ratio(ride: Ride) -> float:
    """``ζ``: the damper as a share of the one with which the body would just no longer swing."""
    return ride.damper_nsm / (2 * math.sqrt(_ride_rate(ride) * BODY_KG))


def comfort_nsm(ride: Ride) -> float:
    """The damper with the least shaking on a rough road."""
    return ride.spring_nm * math.sqrt(_ALL_KG / TYRE_NM)


def grip_nsm(ride: Ride) -> float:
    """The damper with the least change of the tyre's load on a rough road."""
    k, m, total = ride.spring_nm, BODY_KG * WHEEL_KG, _ALL_KG
    return math.sqrt((k * k * total**3 + TYRE_NM * m * (TYRE_NM * BODY_KG - 2 * k * total)) / TYRE_NM) / total


def shake(ride: Ride, c: float) -> float:
    """``J₁`` with the damper ``c`` over its least; the common factor of road and speed falls out."""

    def j(d: float) -> float:
        return math.sqrt((ride.spring_nm**2 * _ALL_KG + d * d * TYRE_NM) / d)

    return j(c) / j(comfort_nsm(ride))


def tyre_load(ride: Ride, c: float) -> float:
    """``J₂`` with the damper ``c`` over its least."""
    k, total = ride.spring_nm, _ALL_KG
    own = TYRE_NM * BODY_KG * WHEEL_KG * (TYRE_NM * BODY_KG - 2 * k * total)

    def j(d: float) -> float:
        return math.sqrt((total**2 * (k * k * total + d * d * TYRE_NM) + own) / d)

    return j(c) / j(grip_nsm(ride))


@dataclass(frozen=True)
class RideFigures:
    #: The damping ratio and the two beats, Hz.
    ratio: float
    body_hz: float
    wheel_hz: float
    #: When the body stays within a tenth of the bump's height, s after the bump's foot; None if not in this drive.
    calm_s: float | None
    #: The body's highest place, m, and its strongest push up or down, m/s².
    highest_m: float
    push_ms2: float
    #: The tyre's least load as a share of the load at rest, and how long it is off the road, s.
    least_load: float
    air_s: float
    #: The heat in the damper by the end, J.
    heat_j: float
    #: On a rough road: shaking and change of load, each as a multiple of its least; None without a damper.
    shake: float | None
    tyre_load: float | None


def figures(ride: Ride, moments: tuple[Moment, ...]) -> RideFigures:
    """The page's numbers, of the setting and of its drive."""
    off = [m.t for m in moments if abs(m.body) > CALM * ride.height_m]
    last = off[-1] if off else 0.0
    c = ride.damper_nsm
    return RideFigures(
        ratio=ratio(ride),
        body_hz=body_hz(ride),
        wheel_hz=wheel_hz(ride),
        calm_s=last if last <= RUN_S - SURE_S else None,
        highest_m=max(m.body for m in moments),
        push_ms2=max(abs(m.push) for m in moments),
        least_load=min(m.load for m in moments) / (_ALL_KG * G),
        air_s=sum(m.load == 0 for m in moments) * KEEP * STEP_S,
        heat_j=moments[-1].heat,
        shake=shake(ride, c) if c > 0 else None,
        tyre_load=tyre_load(ride, c) if c > 0 else None,
    )
