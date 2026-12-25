"""When the front wheel rises (the page ``wheelie``): how a motorbike's weight moves
from wheel to wheel as it speeds up or brakes, and the push at which one wheel is
left with nothing to carry.

The bike and its rider are one stiff body on two wheels. The road pushes the bike
forward at the rear tyre's foot, down at the road, while the mass it has to speed up
sits ``h`` higher; that lever turns the bike nose up, and only the weight, ``b`` in
front of the rear tyre's foot, turns it back.

**The load on the wheels** (:func:`figures`). Moments about a tyre's foot give
``N_f = m·(g·b − a·h)/L`` in front and ``N_r = m·(g·(L − b) + a·h)/L`` behind, with
``a`` the acceleration, negative as the bike brakes: the «weight transfer equation»
of Wikipedia's "Wheelie" and "Weight transfer", ``ΔN = m·a·h/L``.

**The limits** (:func:`liftoff_ms2`, :func:`tip_ms2`). ``N_f = 0`` at ``a = g·b/h``
(Wikipedia, "Wheelie", after Gray, Costanzo and Plesha): neither the mass nor the
wheelbase stands in it. Braking, the rear wheel lifts at ``g·(L − b)/h``. The same
said with a picture: weight and inertia together pull along a slanted line from the
centre of mass, which meets the road ``b − h·a/g`` in front of the rear tyre's foot
(``foot_m``); a wheel lifts as that point leaves the stretch between the tyres.

**The tyres** (:func:`grip_drive_ms2`, :func:`grip_brake_ms2`). A tyre pushes with at
most ``μ`` times its load, so driving at the rear wheel gets ``μ·g·(L − b)/(L − μ·h)``
at most and braking with the front brake alone ``μ·g·b/(L − μ·h)``; past the limit
that wheel carries all the weight and ``μ·g`` is the most. So the front wheel lifts
only where ``μ ≥ b/h``; else the rear wheel spins first. A push above it is cut there.

**After the lift** (:func:`run`). With the acceleration held, the bike turns about the
tyre's foot: ``(k² + r²)·θ″ = a·r·sin(φ + θ) − g·r·cos(φ + θ)``, ``r`` and ``φ`` the
centre's distance and angle from the foot. The angle's own need, :func:`hold_ms2`,
``g·cot(φ + θ)``, falls as the wheel rises and is naught at the balance point: a held
throttle that lifted the wheel turns the bike ever faster. The run ends there, or
where a braking bike has stopped.

**The exhibit's bike** (:class:`Machine`). 240 kg with a pitching inertia of 60 kg·m²,
so ``k = 0.5 m``: Table I of Fork and Borrelli's "A General 3D Road Model for Motorcycle
Racing" (arXiv 2406.01726). A wheelbase of 1.4 m, a sports bike's (the Honda CBR1000RR's
are 55.2 to 55.6 inches in Wikipedia's table). The centre halfway and 0.7 m up is
assumed, and so is the grip of 1.2: their Table I has the centre 0.5 m up.

**What it leaves out.** The springs, which let the bike sink behind and rise in front;
the chain's pull on the swingarm; the air, which at speed pushes the bike nose up; the
wheels' and the engine's own spin (speeding the wheels up lifts the front a little
earlier); the rider, who moves; the tyre rolling round under the bike as it rises (the
turn is about a fixed foot); what the rising mass adds to and takes from the tyre's load.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The pitching inertia as a radius: √(60 kg·m² / 240 kg), Fork and Borrelli's Table I.
GYRATION_M = 0.5
#: The speed at which the page gives the power of a wheelie: 50 km/h.
POWER_MS = 50 / 3.6
#: The speed a braking run starts from: 90 km/h.
BRAKE_FROM_MS = 25.0
#: The longest run, its step and the samples it keeps, every 20 ms.
RUN_S = 3.0
STEP_S = 1e-3
SAMPLE_STEPS = 20
#: The most push asked for either way, m/s².
MOST_MS2 = 20.0
#: The page's start: the throttle half open to the limit.
START_MS2 = 5.0


@dataclass(frozen=True)
class Machine:
    #: L: from tyre's foot to tyre's foot.
    wheelbase_m: float = 1.4
    #: b: how far the centre of mass is in front of the rear tyre's foot.
    centre_m: float = 0.7
    #: h: its height over the road.
    height_m: float = 0.7
    #: m: bike and rider.
    mass_kg: float = 240.0
    #: μ: the most a tyre pushes, a share of its load.
    grip: float = 1.2

    def __post_init__(self) -> None:
        if not (math.isfinite(self.wheelbase_m) and 0.8 <= self.wheelbase_m <= 3):
            raise ValueError("the wheels stand 0.8 to 3 m apart")
        if not (math.isfinite(self.centre_m) and 0.05 <= self.centre_m <= self.wheelbase_m - 0.05):
            raise ValueError("the centre of mass lies between the wheels, 5 cm from either at least")
        if not (math.isfinite(self.height_m) and 0.2 <= self.height_m <= 2):
            raise ValueError("the centre of mass is 0.2 to 2 m up")
        if not (math.isfinite(self.mass_kg) and 10 <= self.mass_kg <= 2000):
            raise ValueError("bike and rider weigh 10 to 2000 kg")
        if not (math.isfinite(self.grip) and 0.05 <= self.grip <= 2):
            raise ValueError("the grip is 0.05 to 2")


def _push(asked_ms2: float) -> None:
    if not (math.isfinite(asked_ms2) and abs(asked_ms2) <= MOST_MS2):
        raise ValueError(f"the push is at most {MOST_MS2:g} m/s² either way")


def liftoff_ms2(m: Machine) -> float:
    """``g·b/h``: the acceleration that leaves the front wheel nothing to carry."""
    return G * m.centre_m / m.height_m


def tip_ms2(m: Machine) -> float:
    """``g·(L − b)/h``: the deceleration that leaves the rear wheel nothing to carry."""
    return G * (m.wheelbase_m - m.centre_m) / m.height_m


def _grip_ms2(m: Machine, lever_m: float) -> float:
    """The most one tyre's grip gives, the centre ``lever_m`` from its foot: with the load
    it has at that push, or with all of the weight once the other wheel is off the road."""
    if m.grip * m.height_m >= lever_m:
        return m.grip * G
    return m.grip * G * (m.wheelbase_m - lever_m) / (m.wheelbase_m - m.grip * m.height_m)


def grip_drive_ms2(m: Machine) -> float:
    """The most the rear tyre pushes forward."""
    return _grip_ms2(m, m.centre_m)


def grip_brake_ms2(m: Machine) -> float:
    """The most the front tyre alone brakes."""
    return _grip_ms2(m, m.wheelbase_m - m.centre_m)


def real_ms2(m: Machine, asked_ms2: float) -> float:
    """The push the tyres pass on of the one asked for, forward positive."""
    _push(asked_ms2)
    return max(-grip_brake_ms2(m), min(grip_drive_ms2(m), asked_ms2))


def _turn(m: Machine, a_ms2: float) -> tuple[float, float, float]:
    """The lifting turn's lever arms: how far the centre is from the foot it turns about,
    its angle over the road there and the push, without its sign."""
    lever = m.centre_m if a_ms2 >= 0 else m.wheelbase_m - m.centre_m
    return math.hypot(lever, m.height_m), math.atan2(m.height_m, lever), abs(a_ms2)


def _turning(r: float, angle: float, push: float) -> float:
    """``θ″``: the pitch's acceleration with the centre ``angle`` over the road, rad/s²."""
    return r * (push * math.sin(angle) - G * math.cos(angle)) / (GYRATION_M**2 + r * r)


def hold_ms2(m: Machine, pitch_rad: float) -> float:
    """``g·cot(φ + θ)``: the acceleration that holds the front wheel ``pitch_rad`` up,
    naught at the balance point and negative past it."""
    if not (math.isfinite(pitch_rad) and 0 <= pitch_rad <= math.pi / 2):
        raise ValueError("the bike stands between level and upright")
    angle = math.atan2(m.height_m, m.centre_m) + pitch_rad
    return G * math.cos(angle) / math.sin(angle)


@dataclass(frozen=True)
class WheelieFigures:
    #: The push passed on, and whether the tyre slips under the one asked for.
    real_ms2: float
    slips: bool
    #: The limits: the front wheel's lift, the rear wheel's as the bike brakes.
    liftoff_ms2: float
    tip_ms2: float
    #: The most the tyres give, driving and braking with the front brake alone.
    grip_drive_ms2: float
    grip_brake_ms2: float
    #: The wheel that leaves the road: "front", "rear" or "none".
    lifts: str
    #: The loads as the push sets in.
    front_n: float
    rear_n: float
    #: Where the slanted pull meets the road, in front of the rear tyre's foot.
    foot_m: float
    #: The balance points: the pitch with the centre over the rear and the front tyre's foot.
    balance_rad: float
    nose_balance_rad: float
    #: The acceleration that holds the front wheel up halfway to its balance point.
    hold_half_ms2: float
    #: ``m·g·b/h·v``: the power the lift takes at 50 km/h, without the air's drag.
    power_w: float


def figures(m: Machine, asked_ms2: float) -> WheelieFigures:
    """The page's numbers for ``m`` with ``asked_ms2`` of throttle, or brake if negative."""
    a = real_ms2(m, asked_ms2)
    up, over = liftoff_ms2(m), tip_ms2(m)
    lifts = "front" if a > up else "rear" if -a > over else "none"
    front = m.mass_kg * (G * m.centre_m - a * m.height_m) / m.wheelbase_m
    rear = m.mass_kg * (G * (m.wheelbase_m - m.centre_m) + a * m.height_m) / m.wheelbase_m
    if lifts != "none":
        # The other wheel carries the weight and lifts the mass as well.
        r, angle, push = _turn(m, a)
        carries = m.mass_kg * (G + _turning(r, angle, push) * r * math.cos(angle))
        front, rear = (0.0, carries) if lifts == "front" else (carries, 0.0)
    balance = math.atan2(m.centre_m, m.height_m)
    return WheelieFigures(
        real_ms2=a,
        slips=a != asked_ms2,
        liftoff_ms2=up,
        tip_ms2=over,
        grip_drive_ms2=grip_drive_ms2(m),
        grip_brake_ms2=grip_brake_ms2(m),
        lifts=lifts,
        front_n=front,
        rear_n=rear,
        foot_m=m.centre_m - m.height_m * a / G,
        balance_rad=balance,
        nose_balance_rad=math.atan2(m.wheelbase_m - m.centre_m, m.height_m),
        hold_half_ms2=hold_ms2(m, balance / 2),
        power_w=m.mass_kg * up * POWER_MS,
    )


@dataclass(frozen=True)
class Run:
    """A push held: the pitch and its rate every 20 ms and at the end."""

    #: ``(t, θ, θ′)``, s, rad and rad/s; θ is the lifted wheel's, whichever it is.
    samples: tuple[tuple[float, float, float], ...]
    #: Why it ended: "balance", "stopped" or "time".
    ending: str


def run(m: Machine, asked_ms2: float) -> Run:
    """The push held from level: until the balance point, until a braking bike has
    stopped, or for :data:`RUN_S`."""
    f = figures(m, asked_ms2)
    r, angle0, push = _turn(m, f.real_ms2)
    top = math.pi / 2 - angle0
    stops = BRAKE_FROM_MS / push if f.real_ms2 < 0 else math.inf
    end = min(RUN_S, stops)

    def rates(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return y[1], _turning(r, angle0 + y[0], push)

    y: tuple[float, ...] = (0.0, 0.0)
    samples = [(0.0, 0.0, 0.0)]
    n, t = 0, 0.0
    while t < end:
        h = min(STEP_S, end - t)
        after = rk4(rates, t, y, h) if f.lifts != "none" else y
        if after[0] >= top:
            # The share of the step that ends at the balance point, halved out.
            low, high = 0.0, h
            for _ in range(40):
                mid = (low + high) / 2
                low, high = (mid, high) if rk4(rates, t, y, mid)[0] < top else (low, mid)
            y = rk4(rates, t, y, high)
            samples.append((t + high, y[0], y[1]))
            return Run(tuple(samples), "balance")
        y, n = after, n + 1
        t = min(end, n * STEP_S)
        if n % SAMPLE_STEPS == 0 or t >= end:
            samples.append((t, y[0], y[1]))
    return Run(tuple(samples), "stopped" if stops <= RUN_S else "time")
