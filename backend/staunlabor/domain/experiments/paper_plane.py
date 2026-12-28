"""The paper plane and its nose weight (the page ``paperplane``): a strip of copy paper with a clip on its front edge, thrown and flown
until it lands.

The plane is the one Li, Goodwill, Wang and Ristroph flew and reckoned (J. Fluid Mech. 937, A6, 2022): a flat rectangle, 5.08 cm deep,
15.24 cm wide, 0.59 g, its centre of mass moved forward by a weight on the front edge. The model is theirs, line for line: Newton's
equations for the two ways and the pitch in the plate's own frame (4.4 to 4.9), lift and drag over the angle of the wind, attached below
14° and torn off above (5.1 to 5.4), and the point where they act, the centre of lift, which moves forward as that angle falls (5.6).
What this module adds: the weight is a point on the edge, so its mass gives the centre of mass and the moment of inertia, and the steady
glide is looked up where the centre of lift meets the centre of mass.

Runge and Kutta's fourth order in steps of 2 ms.

Left out: everything sideways (roll, yaw, a curve), the plate's bending, the ends of the wing, the fold and the fuselage of a real paper
plane, the clip's own size and drag, wind, and the paper's buoyancy in air (far below a hundredth of its weight).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

G = 9.81
AIR_KG_M3 = 1.2
#: The paper: from the front edge to the rear one, across, and its mass.
CHORD_M = 0.0508
SPAN_M = 0.1524
PAPER_KG = 0.59e-3
#: The hand lets go this high.
HAND_M = 2.0
#: Above this angle of the wind the flow tears off, over a width of 6°.
STALL_DEG = 14.0
BLEND_DEG = 6.0
#: The paper's coefficients: lift attached and torn off, skin friction, drag attached and torn off, the lift of turning.
LIFT = 5.2
LIFT_TORN = 0.95
FRICTION = 0.1
DRAG = 5.0
DRAG_TORN = 1.9
TURNING = 1.1
#: The centre of lift, in chords ahead of the middle: at 0°, its way back with the angle's square, and torn off.
AHEAD = 0.3
AHEAD_LOSS = 3.5
AHEAD_TORN = 0.2
STEP_S = 0.002
MOST_S = 8.0
#: On the ground within this time without having turned over: a dive.
DIVE_S = 1.3
#: Pitched this far away from the throw: on its back.
OVER_DEG = 150.0

Kind = Literal["tumble", "over", "dive", "stall", "glide"]
#: The place (two), the pitch, the speed along the plate and across it, and the pitch's rate.
_State = tuple[float, float, float, float, float, float]


@dataclass(frozen=True)
class Throw:
    """The clip on the front edge, g; how fast the hand lets go, m/s; and which way, degrees above the level."""

    clip_g: float = 0.5
    speed_m_s: float = 2.0
    launch_deg: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.clip_g) and 0 <= self.clip_g <= 1.5):
            raise ValueError("clip_g must be 0 to 1.5")
        if not (math.isfinite(self.speed_m_s) and 1 <= self.speed_m_s <= 5):
            raise ValueError("speed_m_s must be 1 to 5")
        if not (math.isfinite(self.launch_deg) and -30 <= self.launch_deg <= 30):
            raise ValueError("launch_deg must be -30 to 30")


@dataclass(frozen=True)
class Moment:
    """The plane at one time: its centre of mass, m from the hand and above the ground, its pitch, the angle of the wind on it (positive
    from below), its speed, and the centre of lift, in chords ahead of the middle."""

    t: float
    x: float
    y: float
    pitch_deg: float
    wind_deg: float
    speed_m_s: float
    lift_at: float


@dataclass(frozen=True)
class Glide:
    """The flight in balance: the angle of the wind at which the centre of lift meets the centre of mass, metres forward for each metre
    down, and the speed."""

    wind_deg: float
    ratio: float
    speed_m_s: float


@dataclass(frozen=True)
class Figures:
    """The page's numbers for a throw."""

    #: The centre of mass, chords ahead of the middle.
    mass_at: float
    wind_deg: float
    ratio: float
    steady_m_s: float
    kind: Kind
    reach_m: float
    time_s: float
    #: The largest angle of the wind on the way, and the whole turns.
    most_deg: float
    turns: int


def mass_ahead(clip_g: float) -> float:
    """``r = ½·m_c/(m_p + m_c)``: the centre of mass of sheet and clip, in chords ahead of the sheet's middle."""
    clip = clip_g / 1000
    return 0.5 * clip / (PAPER_KG + clip)


def air(wind: float) -> tuple[float, float, float]:
    """Lift, drag and the centre of lift at the wind's angle ``wind``, −π to π: the paper's (5.1) to (5.7). A flat plate is the same from
    the front and the rear, from above and below."""
    a = abs(wind)
    rear = a > math.pi / 2
    if rear:
        a = math.pi - a
    held = (1 - math.tanh((a - math.radians(STALL_DEG)) / math.radians(BLEND_DEG))) / 2
    torn = 1 - held
    s = math.sin(a)
    lift = held * LIFT * s + torn * LIFT_TORN * math.sin(2 * a)
    drag = held * (FRICTION + DRAG * s * s) + torn * DRAG_TORN * s * s
    ahead = held * (AHEAD - AHEAD_LOSS * a * a) + torn * AHEAD_TORN * (1 - a / (math.pi / 2))
    return (lift if (wind >= 0) != rear else -lift), drag, (-ahead if rear else ahead)


def _wind(state: _State, back_m: float) -> tuple[float, float, float]:
    """The middle's speed across the plate, its whole speed, and the angle of its way to the plate."""
    along, across, turning = state[3], state[4], state[5]
    middle = across - turning * back_m
    return middle, math.hypot(along, middle), math.atan2(middle, along)


def _change(state: _State, clip_g: float) -> _State:
    """The paper's (4.4) to (4.9), a metre of span at a time."""
    _, _, pitch, along, across, turning = state
    clip = clip_g / 1000
    back = mass_ahead(clip_g) * CHORD_M
    mass = (PAPER_KG + clip) / SPAN_M
    # The sheet about the common centre, and the clip as a point on the edge.
    inertia = (PAPER_KG * (CHORD_M**2 / 12 + back**2) + clip * (CHORD_M / 2 - back) ** 2) / SPAN_M
    carried = math.pi * AIR_KG_M3 * CHORD_M**2 / 4
    share = 2 * back / CHORD_M
    carried_turn = math.pi * AIR_KG_M3 * CHORD_M**4 * (1 + 8 * share**2) / 128
    middle, speed, angle = _wind(state, back)
    lift, drag, ahead = air(angle)
    push = 0.5 * AIR_KG_M3 * CHORD_M
    lifting = push * (lift * speed - CHORD_M * TURNING * turning)
    dragging = push * drag * speed
    pressing = -push * speed * (lift * along + drag * middle)
    holding = AIR_KG_M3 * CHORD_M**4 * DRAG_TORN * turning * abs(turning) * ((share + 1) ** 4 + (share - 1) ** 4) / 128
    spin = (pressing * (ahead * CHORD_M - back) - holding) / (inertia + carried_turn)
    force_along = lifting * middle - dragging * along - mass * G * math.sin(pitch)
    force_across = -lifting * along - dragging * middle - mass * G * math.cos(pitch)
    return (
        along * math.cos(pitch) - across * math.sin(pitch),
        along * math.sin(pitch) + across * math.cos(pitch),
        turning,
        ((mass + carried) * turning * across - carried * turning**2 * back + force_along) / mass,
        (-mass * turning * along + carried * spin * back + force_across) / (mass + carried),
        spin,
    )


def _on(state: _State, rate: _State, dt: float) -> _State:
    a, b, c, d, e, f = state
    p, q, r, s, t, u = rate
    return (a + dt * p, b + dt * q, c + dt * r, d + dt * s, e + dt * t, f + dt * u)


def _step(state: _State, clip_g: float) -> _State:
    """One step of Runge and Kutta."""
    k1 = _change(state, clip_g)
    k2 = _change(_on(state, k1, STEP_S / 2), clip_g)
    k3 = _change(_on(state, k2, STEP_S / 2), clip_g)
    k4 = _change(_on(state, k3, STEP_S), clip_g)
    for rate, share in ((k1, 1 / 6), (k2, 1 / 3), (k3, 1 / 3), (k4, 1 / 6)):
        state = _on(state, rate, STEP_S * share)
    return state


def _moment(t: float, state: _State, back_m: float) -> Moment:
    _, speed, angle = _wind(state, back_m)
    return Moment(t, state[0], state[1], math.degrees(state[2]), -math.degrees(angle), speed, air(angle)[2])


def flight(throw: Throw) -> list[Moment]:
    """The whole flight, a moment every 2 ms from the hand to the ground; the last one lies on the ground, between two steps. The plane
    leaves the hand along its own plane."""
    back = mass_ahead(throw.clip_g) * CHORD_M
    state: _State = (0.0, HAND_M, math.radians(throw.launch_deg), throw.speed_m_s, 0.0, 0.0)
    way = [_moment(0.0, state, back)]
    for n in range(1, round(MOST_S / STEP_S) + 1):
        before = state
        state = _step(state, throw.clip_g)
        if state[1] <= 0:
            part = before[1] / (before[1] - state[1])
            way.append(_moment((n - 1 + part) * STEP_S, _on(before, _on(state, before, -1.0), part), back))
            break
        way.append(_moment(n * STEP_S, state, back))
    return way


def balance(clip_g: float) -> Glide:
    """Where the plane would be in balance: the smallest angle of the wind at which the centre of lift lies on the centre of mass, 0° if
    it never comes so far forward. Lift over drag is the glide ratio, and both together carry the weight."""
    goal = mass_ahead(clip_g)
    low, high = 0.0, 0.0
    if air(0.0)[2] > goal:
        while air(high)[2] > goal:
            low, high = high, high + math.pi / 1800
        for _ in range(60):
            half = (low + high) / 2
            low, high = (half, high) if air(half)[2] > goal else (low, half)
    lift, drag, _ = air(high)
    weight = (PAPER_KG + clip_g / 1000) * G
    speed = math.sqrt(2 * weight / (AIR_KG_M3 * CHORD_M * SPAN_M * math.hypot(lift, drag)))
    return Glide(math.degrees(high), lift / drag, speed)


def _kind(turned_deg: float, most_deg: float, time_s: float) -> Kind:
    if turned_deg >= 360:
        return "tumble"
    if turned_deg > OVER_DEG:
        return "over"
    if time_s < DIVE_S:
        return "dive"
    return "stall" if most_deg > STALL_DEG else "glide"


def figures(throw: Throw) -> Figures:
    """The page's numbers for ``throw``: its balance, and what the flight came to."""
    way = flight(throw)
    steady = balance(throw.clip_g)
    turned = max(abs(m.pitch_deg - throw.launch_deg) for m in way)
    most = max(abs(m.wind_deg) for m in way)
    end = way[-1]
    return Figures(
        mass_at=mass_ahead(throw.clip_g),
        wind_deg=steady.wind_deg,
        ratio=steady.ratio,
        steady_m_s=steady.speed_m_s,
        kind=_kind(turned, most, end.t),
        reach_m=end.x,
        time_s=end.t,
        most_deg=most,
        turns=math.floor(turned / 360),
    )


def slope_deg(ratio: float) -> float:
    """``tan γ = 1/G``: how steeply a glide goes down that gets ``ratio`` metres forward for each metre of height."""
    if not (math.isfinite(ratio) and ratio > 0):
        raise ValueError("ratio must be above 0")
    return math.degrees(math.atan(1 / ratio))


def wave_s(speed_m_s: float) -> float:
    """``T = √2·π·v/g``: the time of one wave when a plane trades height for speed at a fixed angle of the wind, small waves, no drag."""
    if not (math.isfinite(speed_m_s) and speed_m_s > 0):
        raise ValueError("speed_m_s must be above 0")
    return math.sqrt(2) * math.pi * speed_m_s / G
