"""Current from the Earth's field: a big coil turned by a crank, a meter's
needle swinging, and no magnet anywhere but the Earth.

The exhibit is a coil of many turns on an axle, a metre across, with a crank;
a meter with its zero in the middle is wired to it. Turned, the needle swings
to one side and the other, once each way a turn. The axle can be set upright,
lying north–south or lying east–west, and the needle swings differently.

**Faraday.** The coil's turns hold the flux ``Φ = N·A·B·n̂``, ``n̂`` the coil's
normal, which turns about the axle. Only the field's part across the axle,
``B⊥``, ever passes through the coil; its part along the axle lies in the
coil's plane whatever the angle. With the coil at ``θ`` from where ``B⊥``
passes straight through, ``Φ = N·A·B⊥·cos θ``, and the voltage is its change,
``U = −dΦ/dt = N·A·B⊥·θ̇·sin θ``: at a steady speed ``ω``,
``N·A·B⊥·ω·sin ωt``, the generator's sine. An upright axle is crossed by the
field's horizontal part, one lying north–south by the vertical part and the
small eastward part, one lying east–west by nearly all of it. An axle along
the field is crossed by nothing, and the needle stays still: so the field's
dip was once measured, by an earth inductor.

**The axle's frame.** The axle points along ``û`` (north, east, down: an
azimuth from north towards east and a dip below the horizontal towards it);
``â`` is the horizontal across it, ``b̂ = û × â``. The coil's normal is
``n̂ = cos θ·â + sin θ·b̂``, so with ``B_a = B·â`` and ``B_b = B·b̂``,
``Φ = N·A·(B_a·cos θ + B_b·sin θ)`` and ``U = N·A·θ̇·(B_a·sin θ − B_b·cos θ)``,
whose peak is ``N·A·ω·B⊥``, ``B⊥ = √(B_a² + B_b²)``. The angle a hand gives
the crank is any function of time; the voltage holds for all of them.

**The field at Winterthur** (47.50 °N, 8.72 °E, 440 m), by the World Magnetic
Model 2025 for 2026-12-03 as the British Geological Survey's calculator gives
it: 21 464 nT north, 1390 nT east, 43 412 nT down; 48 449 nT in all, dipping
63.644° below the horizontal, 3.706° east of north. It changes by some 50 nT a
year; the model is the field's slow main part, not a day's ripples.

**The meter.** The current ``i = U/R`` through the coil's wire and the meter.
A moving-coil meter's needle is a small pendulum on a spring, damped: it
follows a current as ``s̈ + 2ζω_n·ṡ + ω_n²·s = ω_n²·i/I_fs``, ``s`` the
needle's reading as a share of its full scale ``I_fs``. Held steady, it reads
the current; turned at the crank, it swings at the crank's rate, as far as
``(I₀/I_fs)/√((1 − r²)² + (2ζr)²)`` with ``r`` the crank's rate over the
needle's own. That swing is widest at ``r = 1``, the needle's own rate, where
it is ``(I₀/I_fs)/(2ζ)``, and half the rate and twice it swing alike: faster
cranking raises the voltage, but the needle cannot keep up. Stepped by
classical Runge–Kutta, never more than a millisecond a step, with the crank's
angle moving evenly through each step, so a hand frame by frame and a steady
turn are the same arithmetic.

**The build is assumed**, as the exhibit's is not published: 300 turns of
1 mm copper wire on a ring 1.0 m across (copper 1.68·10⁻⁸ Ω·m, as Wikipedia's
table gives it at 20 °C); a meter of ±1 mA and 40 Ω whose needle, undamped,
would swing once a second, damped at 0.7 of critical.

**What it leaves out.** The coil's own inductance, given here
(``N²·μ₀·r·(ln(8r/a) − 7/4)``, the turns as one bundle of radius
``a = d·√(N/π)``) only to say how little it holds the current back; the
meter's coil as a generator of its own; the bearings' friction, which the
hand overcomes; the field's ripples by the day and the iron nearby, which at
a museum bends the field locally.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The Earth's field at Winterthur (47.50 °N, 8.72 °E, 0.44 km) on 2026-12-03,
#: by the World Magnetic Model 2025 (the British Geological Survey's
#: calculator): its parts north, east and down, T.
FIELD_NORTH_T = 21464e-9
FIELD_EAST_T = 1390e-9
FIELD_DOWN_T = 43412e-9

#: The magnetic constant, 4π·10⁻⁷ H/m.
MU0 = 4e-7 * math.pi

#: Copper's resistivity at 20 °C, Ω·m (Wikipedia's table).
COPPER_OHM_M = 1.68e-8

#: The needle's step: at most this long, s.
STEP_S = 1e-3

#: A run's frame, s: the page's 60 frames a second.
FRAME_S = 1 / 60

#: The crank's fastest steady turn, and a run's longest time.
MOST_TURNS_PER_S = 20.0
MAX_DURATION_S = 60.0

#: How fast the page starts the crank, turns a second.
START_TURNS_PER_S = 1.0

AxleName = Literal["vertical", "north_south", "east_west", "field"]
AXLES: tuple[AxleName, ...] = ("vertical", "north_south", "east_west", "field")


@dataclass(frozen=True)
class Coil:
    turns: int = 300
    #: The ring the wire is wound on, across the middle of the winding.
    diameter_m: float = 1.0
    wire_diameter_m: float = 0.001

    def __post_init__(self) -> None:
        if not 1 <= self.turns <= 5000:
            raise ValueError("a coil has one turn at least and at most 5000")
        if not 0.05 <= self.diameter_m <= 5:
            raise ValueError("the coil is 5 cm to 5 m across")
        if not 1e-4 <= self.wire_diameter_m <= 0.01:
            raise ValueError("the wire is 0.1 to 10 mm thick")


@dataclass(frozen=True)
class Meter:
    resistance_ohm: float = 40.0
    #: The current that takes the needle to the end of its scale, either side.
    full_scale_a: float = 1e-3
    #: The needle's own swing, undamped, s.
    period_s: float = 1.0
    #: Its damping, as a share of critical.
    damping: float = 0.7

    def __post_init__(self) -> None:
        if not 0 <= self.resistance_ohm <= 1e5:
            raise ValueError("the meter's resistance lies between nothing and 100 kΩ")
        if not 0 < self.full_scale_a <= 10:
            raise ValueError("the meter's full scale is more than nothing and at most 10 A")
        if not 0.05 <= self.period_s <= 20:
            raise ValueError("the needle swings once in 0.05 s to 20 s")
        if not 0.05 <= self.damping <= 5:
            raise ValueError("the needle is damped at 0.05 to 5 times critical")


@dataclass(frozen=True)
class Axle:
    """Where the axle points: an azimuth from north towards east, and how far
    that end dips below the horizontal. An axle is a line: 270° is 90°."""

    azimuth_deg: float = 0.0
    dip_deg: float = 90.0

    def __post_init__(self) -> None:
        if not -360 <= self.azimuth_deg <= 360:
            raise ValueError("an azimuth lies between −360° and 360°")
        if not -90 <= self.dip_deg <= 90:
            raise ValueError("an axle dips between −90° (straight up) and 90° (straight down)")


# ── the field ────────────────────────────────────────────────────────────────


def total_t() -> float:
    """The field's strength, ``F = √(X² + Y² + Z²)``."""
    return math.sqrt(FIELD_NORTH_T**2 + FIELD_EAST_T**2 + FIELD_DOWN_T**2)


def horizontal_t() -> float:
    """Its horizontal part, ``H = √(X² + Y²)``."""
    return math.hypot(FIELD_NORTH_T, FIELD_EAST_T)


def inclination_deg() -> float:
    """How far the field dips below the horizontal, ``atan(Z/H)``."""
    return math.degrees(math.atan2(FIELD_DOWN_T, horizontal_t()))


def declination_deg() -> float:
    """How far east of north a compass points, ``atan(Y/X)``."""
    return math.degrees(math.atan2(FIELD_EAST_T, FIELD_NORTH_T))


def preset(name: AxleName) -> Axle:
    """The page's four axles: upright, lying north–south, lying east–west, and
    along the field (a compass's north, dipping by the inclination)."""
    if name == "vertical":
        return Axle(azimuth_deg=0.0, dip_deg=90.0)
    if name == "north_south":
        return Axle(azimuth_deg=0.0, dip_deg=0.0)
    if name == "east_west":
        return Axle(azimuth_deg=90.0, dip_deg=0.0)
    if name == "field":
        return Axle(azimuth_deg=declination_deg(), dip_deg=inclination_deg())
    raise ValueError(f"no axle {name!r}")


Vector = tuple[float, float, float]


def frame(axle: Axle) -> tuple[Vector, Vector, Vector]:
    """``(û, â, b̂)`` in north, east and down: the axle, the horizontal across
    it, and ``û × â``, the coil's normal at a quarter turn."""
    a = math.radians(axle.azimuth_deg)
    d = math.radians(axle.dip_deg)
    u = (math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d))
    across = (-math.sin(a), math.cos(a), 0.0)
    return u, across, _cross(u, across)


def _cross(p: Vector, q: Vector) -> Vector:
    return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])


def _dot(p: Vector, q: Vector) -> float:
    return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]


_FIELD: Vector = (FIELD_NORTH_T, FIELD_EAST_T, FIELD_DOWN_T)


def parts_t(axle: Axle) -> tuple[float, float, float]:
    """``(B·û, B_a, B_b)``: the field along the axle and its two parts across."""
    u, a, b = frame(axle)
    return _dot(_FIELD, u), _dot(_FIELD, a), _dot(_FIELD, b)


def across_t(axle: Axle) -> float:
    """``B⊥ = √(B_a² + B_b²)``: the part of the field the turning coil cuts."""
    _, ba, bb = parts_t(axle)
    return math.hypot(ba, bb)


# ── the coil and the meter ───────────────────────────────────────────────────


def area_m2(coil: Coil) -> float:
    return math.pi * coil.diameter_m**2 / 4


def coil_resistance_ohm(coil: Coil) -> float:
    """The wire's: ``ρ·N·π·D/(π·d²/4)``."""
    wire = coil.turns * math.pi * coil.diameter_m
    return COPPER_OHM_M * wire / (math.pi * coil.wire_diameter_m**2 / 4)


def resistance_ohm(coil: Coil, meter: Meter) -> float:
    """The loop's: the coil's wire and the meter."""
    return coil_resistance_ohm(coil) + meter.resistance_ohm


def inductance_h(coil: Coil) -> float:
    """The coil's own inductance, left out of the current: the loop formula,
    ``μ₀·r·(ln(8r/a) − 7/4)``, times ``N²``, the turns as one round bundle
    of ``a = d·√(N/π)``, the current spread evenly over it."""
    r = coil.diameter_m / 2
    a = coil.wire_diameter_m * math.sqrt(coil.turns / math.pi)
    return coil.turns**2 * MU0 * r * (math.log(8 * r / a) - 1.75)


def flux_wb(coil: Coil, axle: Axle, theta_rad: float) -> float:
    """``N·A·(B_a·cos θ + B_b·sin θ)``: the flux through all the turns."""
    _, ba, bb = parts_t(axle)
    return coil.turns * area_m2(coil) * (ba * math.cos(theta_rad) + bb * math.sin(theta_rad))


def voltage_v(coil: Coil, axle: Axle, theta_rad: float, rate_rad_s: float) -> float:
    """``U = −dΦ/dt = N·A·θ̇·(B_a·sin θ − B_b·cos θ)``."""
    _, ba, bb = parts_t(axle)
    return coil.turns * area_m2(coil) * rate_rad_s * (ba * math.sin(theta_rad) - bb * math.cos(theta_rad))


def current_a(coil: Coil, meter: Meter, axle: Axle, theta_rad: float, rate_rad_s: float) -> float:
    return voltage_v(coil, axle, theta_rad, rate_rad_s) / resistance_ohm(coil, meter)


def brake_n_m(coil: Coil, meter: Meter, axle: Axle, theta_rad: float, rate_rad_s: float) -> float:
    """The field's torque on the coil about its axle, ``(μ × B)·û`` with
    ``μ = N·i·A·n̂``: against the turn, so the hand pays for the current."""
    u, a, b = frame(axle)
    i = current_a(coil, meter, axle, theta_rad, rate_rad_s)
    c, s = math.cos(theta_rad), math.sin(theta_rad)
    moment = coil.turns * i * area_m2(coil)
    m = (moment * (c * a[0] + s * b[0]), moment * (c * a[1] + s * b[1]), moment * (c * a[2] + s * b[2]))
    return _dot(_cross(m, _FIELD), u)


# ── the needle ───────────────────────────────────────────────────────────────

#: The needle: its reading as a share of the full scale, and how fast it moves, 1/s.
Needle = tuple[float, float]

AT_REST: Needle = (0.0, 0.0)


def step(
    coil: Coil, meter: Meter, axle: Axle, needle: Needle, theta_from: float, theta_to: float, dt_s: float
) -> Needle:
    """The needle after ``dt_s`` in which the crank went evenly from
    ``theta_from`` to ``theta_to``: classical Runge–Kutta in steps of at most
    :data:`STEP_S`. A page calls it once a frame, with the hand's angles."""
    if dt_s < 0:
        raise ValueError("time runs forwards")
    if dt_s == 0:
        return needle
    _, ba, bb = parts_t(axle)
    rate = (theta_to - theta_from) / dt_s
    gain = coil.turns * area_m2(coil) * rate / (resistance_ohm(coil, meter) * meter.full_scale_a)
    wn = 2 * math.pi / meter.period_s
    wn2 = wn * wn
    friction = 2 * meter.damping * wn
    n = math.ceil(dt_s / STEP_S)
    h = dt_s / n

    def drive(theta: float) -> float:
        return gain * (ba * math.sin(theta) - bb * math.cos(theta))

    s, v = needle
    for k in range(n):
        theta = theta_from + rate * (k * h)
        x0 = drive(theta)
        xm = drive(theta + rate * (h / 2))
        x1 = drive(theta + rate * h)
        a1 = wn2 * (x0 - s) - friction * v
        s2 = s + h / 2 * v
        v2 = v + h / 2 * a1
        a2 = wn2 * (xm - s2) - friction * v2
        s3 = s + h / 2 * v2
        v3 = v + h / 2 * a2
        a3 = wn2 * (xm - s3) - friction * v3
        s4 = s + h * v3
        v4 = v + h * a3
        a4 = wn2 * (x1 - s4) - friction * v4
        s = s + h / 6 * (v + 2 * v2 + 2 * v3 + v4)
        v = v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
    return s, v


@dataclass(frozen=True)
class InductorRun:
    """A steady turn from the coil at ``θ = 0`` and the needle at rest, one
    sample a frame: the time, the crank's angle, the voltage and the needle."""

    t_s: list[float]
    theta_rad: list[float]
    voltage_v: list[float]
    needle: list[float]
    #: The needle as the run leaves it: reading and rate.
    last: Needle


def run(
    coil: Coil, meter: Meter, axle: Axle, turns_per_s: float, duration_s: float, backwards: bool = False
) -> InductorRun:
    """The crank turned steadily, frame by frame, as the page turns it."""
    if not 0 <= turns_per_s <= MOST_TURNS_PER_S:
        raise ValueError("the crank turns at most 20 times a second")
    if not 0 < duration_s <= MAX_DURATION_S:
        raise ValueError("a run lasts more than nothing and at most a minute")
    rate = (-1 if backwards else 1) * 2 * math.pi * turns_per_s
    frames = round(duration_s / FRAME_S)
    t, thetas, volts, shares = [], [], [], []
    needle = AT_REST
    for k in range(frames + 1):
        theta = rate * (k * FRAME_S)
        t.append(k * FRAME_S)
        thetas.append(theta)
        volts.append(voltage_v(coil, axle, theta, rate))
        shares.append(needle[0])
        if k < frames:
            needle = step(coil, meter, axle, needle, theta, rate * ((k + 1) * FRAME_S), FRAME_S)
    return InductorRun(t_s=t, theta_rad=thetas, voltage_v=volts, needle=shares, last=needle)


# ── the figures ──────────────────────────────────────────────────────────────


def response(meter: Meter, turns_per_s: float) -> tuple[float, float]:
    """The needle's steady swing for a current of the full scale's size at the
    crank's rate, and how far it lags the current, degrees:
    ``1/√((1 − r²)² + (2ζr)²)`` and ``atan2(2ζr, 1 − r²)``, ``r = f·T_n``."""
    r = turns_per_s * meter.period_s
    return 1 / math.hypot(1 - r * r, 2 * meter.damping * r), math.degrees(math.atan2(2 * meter.damping * r, 1 - r * r))


@dataclass(frozen=True)
class InductorFigures:
    #: The field along the axle and across it, T.
    along_t: float
    across_t: float
    area_m2: float
    coil_resistance_ohm: float
    resistance_ohm: float
    #: ``N·A·B⊥·ω`` and the current it drives.
    peak_voltage_v: float
    peak_current_a: float
    #: The needle's steady swing, as a share of its full scale, and its lag behind the current.
    swing: float
    needle_lag_deg: float
    #: The crank's rate with the widest swing, the needle's own, and that swing.
    best_turns_per_s: float
    best_swing: float
    #: The field's strongest brake on the crank, ``N·A·B⊥·I₀``, and the mean power the hand gives, ``U₀·I₀/2``.
    brake_n_m: float
    power_w: float
    #: The coil's own inductance, left out, and how far it would hold the current back.
    inductance_h: float
    lag_deg: float


def figures(coil: Coil, meter: Meter, axle: Axle, turns_per_s: float) -> InductorFigures:
    if not 0 <= turns_per_s <= MOST_TURNS_PER_S:
        raise ValueError("the crank turns at most 20 times a second")
    along, _, _ = parts_t(axle)
    across = across_t(axle)
    resistance = resistance_ohm(coil, meter)
    omega = 2 * math.pi * turns_per_s
    peak_v = coil.turns * area_m2(coil) * across * omega
    peak_a = peak_v / resistance
    gain, lag = response(meter, turns_per_s)
    best = 1 / meter.period_s
    best_a = coil.turns * area_m2(coil) * across * 2 * math.pi * best / resistance
    inductance = inductance_h(coil)
    return InductorFigures(
        along_t=along,
        across_t=across,
        area_m2=area_m2(coil),
        coil_resistance_ohm=coil_resistance_ohm(coil),
        resistance_ohm=resistance,
        peak_voltage_v=peak_v,
        peak_current_a=peak_a,
        swing=peak_a / meter.full_scale_a * gain,
        needle_lag_deg=lag,
        best_turns_per_s=best,
        best_swing=best_a / meter.full_scale_a / (2 * meter.damping),
        brake_n_m=coil.turns * area_m2(coil) * across * peak_a,
        power_w=peak_v * peak_a / 2,
        inductance_h=inductance,
        lag_deg=math.degrees(math.atan(omega * inductance / resistance)),
    )
