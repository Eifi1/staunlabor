"""The flea that draws a spring (the page ``fleajump``): why its muscles alone could not throw it off the ground so fast.

A jumper gathers its speed only while its feet push. A flea's push is less than a millimetre long, so it lasts about a
millisecond, and whatever pays for the jump must be paid out in that time. Muscle delivers so much power for its mass and no
more. The flea therefore lets its muscles stretch a spring slowly and lets the spring go at once.

**With the spring** the take-off speed ``v`` is set (measured on hedgehog fleas: G. P. Sutton and M. Burrows, "Biomechanics of
jumping in the flea", *J. Exp. Biol.* 214 (2011), 836–847: 1.3 m/s on average, 0.7 mg, 1.8 mm, 1.4 ms of push, 39° up). The
push is taken as even, over the length ``s``: it lasts ``2s/v``. The work ``v²/2`` for each kilogram of flea is asked of the
jumping muscles, a share ``φ`` of the body, in that time, or in the much longer time ``T`` they have to load the spring.

**With muscles alone** the same share gives its greatest power ``P`` through the whole push, the "constant power" model that G.
P. Sutton and others compared with jumping mantises (*J. Exp. Biol.* 219 (2016), 2127–2136): ``v²/2 = φPt`` and ``s = 2vt/3`` give
``v = (3φPs)^(1/3)``. That is generous: from standstill it asks for an endless force. A longer push helps the muscles, and at
``s = v³/(3φP)`` they no longer need the spring.

**The flight** is that of a small ball against the air's drag, which grows with the square of the speed. How much drag a flea
of 0.4 mg has comes from one sentence of H. C. Bennet-Clark and G. M. Alder (*J. Exp. Biol.* 82 (1979), 105–121): thrown so fast
that it would rise 1 m without air, it "only" reaches "about 0·4 m". Heavier fleas are taken as the same shape, so their drag for each
kilogram falls as the cube root of the mass. Classical Runge–Kutta, two hundred steps for each flight.

**Left out:** the weight during the push, what is lost in the spring and the legs, that the true push swells and fades, the
moving legs, turning over in the air, wind and landing. The flea's share of jumping muscle, the loading time and the muscles' power are not
known from a measurement on fleas: the share is the mantises', the power the top of the range that paper gives, the time ours.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: The hedgehog fleas of Sutton and Burrows: mass, mg, and length, mm; other fleas are taken as the same shape.
FLEA_MG = 0.7
FLEA_MM = 1.8
#: The drag's slowing over the speed squared, 1/m, of a flea of 0.4 mg: ``ln(1 + 2k·1 m)/(2k) = 0.4 m``.
DRAG_PER_M = 2.0235
DRAG_MG = 0.4
#: Steps of a flight, spread over the time it would take without air, which is never shorter.
STEPS = 200

SPEED_M_S = (0.5, 2.0)
PUSH_MM = (0.3, 10.0)
LOAD_MS = (10.0, 500.0)
MUSCLE_W_KG = (60.0, 500.0)
SHARE = (0.1, 0.3)
ANGLE_DEG = (20.0, 90.0)
MASS_MG = (0.2, 1.5)


@dataclass(frozen=True)
class Setup:
    """The take-off speed with the spring, the length of the push, the time to load the spring, the most power of a kilogram of
    muscle, the share of the body that is jumping muscle, the angle of the take-off, the flea's mass, and whether there is air."""

    speed_m_s: float = 1.3
    push_mm: float = 0.91
    load_ms: float = 100.0
    muscle_w_kg: float = 500.0
    share: float = 0.15
    angle_deg: float = 39.0
    mass_mg: float = 0.7
    air: bool = True

    def __post_init__(self) -> None:
        _between(self.speed_m_s, SPEED_M_S, "the flea takes off at 0.5 to 2 m/s")
        _between(self.push_mm, PUSH_MM, "the push is 0.3 to 10 mm long")
        _between(self.load_ms, LOAD_MS, "the spring is loaded in 10 to 500 ms")
        _between(self.muscle_w_kg, MUSCLE_W_KG, "muscle gives 60 to 500 W/kg")
        _between(self.share, SHARE, "a tenth to three tenths of the body is jumping muscle")
        _between(self.angle_deg, ANGLE_DEG, "the flea takes off at 20 to 90 degrees")
        _between(self.mass_mg, MASS_MG, "the flea has 0.2 to 1.5 mg")


@dataclass(frozen=True)
class Flight:
    """How far and how high, m, how long, s, and the way there: time, s, distance and height, m, step by step."""

    range_m: float
    height_m: float
    time_s: float
    path: list[tuple[float, float, float]]


@dataclass(frozen=True)
class FleaFigures:
    """The push with the spring: how long, ms, and the power it would ask of the muscles, W/kg; the power to load the spring in
    time, and whether they have it. The muscles alone: their speed, how long they push, and the push from which they do without
    the spring. Then both flights, the first one in lengths of the flea, and the share of its height that the air leaves."""

    push_ms: float
    direct_w_kg: float
    load_w_kg: float
    loads: bool
    muscle_m_s: float
    muscle_ms: float
    enough_mm: float
    spring: Flight
    muscle: Flight
    lengths: float
    height_left: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    low, high = bounds
    if not (math.isfinite(value) and low <= value <= high):
        raise ValueError(says)


def muscle_speed(setup: Setup, push_mm: float) -> float:
    """``(3φPs)^(1/3)``: the speed after a push of this length at the muscles' greatest power throughout, m/s."""
    return (3 * setup.share * setup.muscle_w_kg * push_mm / 1000) ** (1 / 3)


def _drag_per_m(setup: Setup) -> float:
    return DRAG_PER_M * (DRAG_MG / setup.mass_mg) ** (1 / 3) if setup.air else 0.0


def _step(state: tuple[float, ...], drag: float, dt: float) -> tuple[float, ...]:
    """One step of classical Runge–Kutta for distance, height and the two speeds."""

    def slope(at: tuple[float, ...]) -> tuple[float, ...]:
        slowing = drag * math.hypot(at[2], at[3])
        return at[2], at[3], -slowing * at[2], -G - slowing * at[3]

    def ahead(by: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(p + h * q for p, q in zip(state, by, strict=True))

    a = slope(state)
    b = slope(ahead(a, dt / 2))
    c = slope(ahead(b, dt / 2))
    d = slope(ahead(c, dt))
    return tuple(p + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) for i, p in enumerate(state))


def _top(before: tuple[float, ...], after: tuple[float, ...], dt: float) -> float:
    """The height where the climb ends within a step: the cubic through both heights and climbing speeds."""
    u = before[3] / (before[3] - after[3])
    w = 1 - u
    return (
        w * w * (1 + 2 * u) * before[1] + u * u * (1 + 2 * w) * after[1] + u * w * dt * (w * before[3] - u * after[3])
    )


def fly(setup: Setup, speed_m_s: float) -> Flight:
    """The flight from this take-off speed until it is back on the ground."""
    drag = _drag_per_m(setup)
    angle = math.radians(setup.angle_deg)
    state: tuple[float, ...] = (0.0, 0.0, speed_m_s * math.cos(angle), speed_m_s * math.sin(angle))
    dt = 2 * state[3] / G / STEPS
    path = [(0.0, 0.0, 0.0)]
    height = 0.0
    for k in range(STEPS):
        after = _step(state, drag, dt)
        if state[3] > 0 >= after[3]:
            height = _top(state, after, dt)
        # Without air the last step ends on the ground but for rounding: it counts as the landing.
        if after[1] <= 0 or k == STEPS - 1:
            part = min(1.0, state[1] / (state[1] - after[1]))
            path.append(((k + part) * dt, state[0] + part * (after[0] - state[0]), 0.0))
            break
        path.append(((k + 1) * dt, after[0], after[1]))
        state = after
    return Flight(range_m=path[-1][1], height_m=height, time_s=path[-1][0], path=path)


def figures(setup: Setup) -> FleaFigures:
    """The page's figures."""
    v = setup.speed_m_s
    push_s = 2 * setup.push_mm / 1000 / v
    work = v * v / 2 / setup.share  # J for each kilogram of jumping muscle
    alone = muscle_speed(setup, setup.push_mm)
    spring = fly(setup, v)
    climb = v * math.sin(math.radians(setup.angle_deg))
    length_m = FLEA_MM / 1000 * (setup.mass_mg / FLEA_MG) ** (1 / 3)
    load_w_kg = work / (setup.load_ms / 1000)
    return FleaFigures(
        push_ms=push_s * 1000,
        direct_w_kg=work / push_s,
        load_w_kg=load_w_kg,
        loads=load_w_kg <= setup.muscle_w_kg,
        muscle_m_s=alone,
        muscle_ms=1.5 * setup.push_mm / alone,
        enough_mm=v**3 / (3 * setup.share * setup.muscle_w_kg) * 1000,
        spring=spring,
        muscle=fly(setup, alone),
        lengths=spring.range_m / length_m,
        height_left=spring.height_m / (climb * climb / (2 * G)),
    )
