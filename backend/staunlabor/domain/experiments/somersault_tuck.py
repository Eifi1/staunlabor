"""The diver who tucks in to turn faster (the page ``somersault``): off the tower with some angular momentum, folded up,
opened out again before the water.

In the air nothing outside turns a diver, so the angular momentum ``L`` brought along from the platform stays. The body
turns at ``L/I``, and folding up brings its mass closer to the axis: ``I`` falls to less than a quarter, the turning is
more than four times as fast. Opened out, the body does not stop turning, it turns as slowly as before.

**The body** (:data:`BODY`). Five straight pieces in the plane of the somersault, both arms and both legs moving alike:
trunk with head, thighs, lower legs with feet, upper arms, forearms with hands. Masses, centres of gravity and radii of
gyration are those of the "average athlete" of Miller and Morrison (30 male athletes) as A. Heck, S. van Baarsen,
J. W. Heinzel, A. Mooldijk and N. van Veen list them ("Splashing physics of springboard diving", Physics Education 60,
025004, 2025, tables 1, 2 and 4 of its long write-up, CC BY 4.0). The paper prints no lengths; they follow from its
tables: a limb's from its moment of inertia, its mass and its radius of gyration as a share of the length, the trunk's
from the trunk's own part of the moment of inertia of the whole body (its table 6). The postures (:data:`POSTURES`) are those of its figure 12: folded, 30° are left
between thigh and trunk and between forearm and upper arm. Put together so, the body has 18.5, 5.7 and 4.2 kg·m² with the arms
overhead, piked and tucked; the paper's own table has 18.9, 5.8 and 4.1.

**The dive** (:func:`moment`). The flight's time is that of a throw, up at :data:`UP_M_S` and down by the tower's height:
at take-off the centre of gravity is about as high over the platform as over the water when the hands touch it. The
diver leaves stretched, the arms overhead, begins to fold after :data:`TUCK_AT_S` and takes :data:`FOLD_S` for it, "at
least a quarter second" on film (W. Tong and H. R. Dullin, arXiv:1801.07828), all joints together and softly at both ends; opening is the same
backwards. The angle turned is ``∫ L/I dt`` (Simpson's rule through a fold, evenly in between).

**The trunk** (:func:`trunk_swing`). While the legs come up the trunk swings towards them, also without any angular momentum: the pieces'
own turning must add up to naught. Opened along the same way it swings back by as much, so a stretched diver has turned
by exactly ``∫ L/I dt`` ("there is no area enclosed by the loop", the same paper).

**The energy** is ``L²/(2I)``: folded, the body turns with more of it. The muscles bring it, pulling the legs in against
what drives them out, and take it back on opening.

What it leaves out: how the angular momentum is made on the platform (it is a slider), the swing of the arms there, a
different way in and out of the tuck (which would turn the body a little further or less), the give of joints and flesh, the air, and what the diver does
under the water. The speed upwards and the moment the fold begins are assumed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The pieces, both sides together: mass in kg, length in m, the centre of gravity's distance from the end nearer the
#: hip (for the arms: the shoulder) and the radius of gyration, both as a share of the length.
BODY: dict[str, tuple[float, float, float, float]] = {
    "trunk": (44.57, 0.487, 0.582, 0.506),
    "thigh": (16.42, 0.465, 0.543, 0.240),
    "shank": (10.60, 0.449, 0.564, 0.383),
    "upper": (5.30, 0.304, 0.382, 0.348),
    "fore": (4.24, 0.275, 0.627, 0.415),
}
#: How far hip, knee, shoulder and elbow are bent, degrees; the shoulder counts from the arm hanging down.
POSTURES: dict[str, tuple[float, float, float, float]] = {
    "straight": (0.0, 0.0, 180.0, 0.0),
    "pike": (150.0, 0.0, 0.0, 150.0),
    "tuck": (150.0, 150.0, 0.0, 150.0),
}
G_M_S2 = 9.81
#: The speed upwards at take-off, m/s, when the diver begins to fold, s, and how long folding or opening takes, s.
UP_M_S = 1.0
TUCK_AT_S = 0.1
FOLD_S = 0.25
#: Simpson's intervals through a fold.
STEPS = 20
#: The bounds: the angular momentum in kg·m²/s, the tower in m, when the diver opens in s.
MOMENTA = (40.0, 125.0)
HEIGHTS_M = (3.0, 10.0)
OPENS_S = (0.35, 1.55)

TURN = 2 * math.pi
Pair = tuple[float, float]


@dataclass(frozen=True)
class Diver:
    """What the visitor sets: the posture in the air, the angular momentum from the platform, the tower's height, and
    when after the take-off the diver opens out."""

    posture: str = "tuck"
    momentum: float = 75.0
    height_m: float = 10.0
    open_s: float = 0.865

    def __post_init__(self) -> None:
        if self.posture not in POSTURES:
            raise ValueError("a posture is straight, pike or tuck")
        if not MOMENTA[0] <= self.momentum <= MOMENTA[1]:
            raise ValueError("an angular momentum of 40 to 125 kg·m²/s")
        if not HEIGHTS_M[0] <= self.height_m <= HEIGHTS_M[1]:
            raise ValueError("a tower of 3 to 10 metres")
        if not OPENS_S[0] <= self.open_s <= OPENS_S[1]:
            raise ValueError("the diver opens out 0.35 to 1.55 seconds after the take-off")


@dataclass(frozen=True)
class Piece:
    """One piece in the trunk's frame (forward, towards the head; the hip at the origin): where it begins and ends, and
    how both ends and its angle change as the fold goes from 0 to 1."""

    start: Pair
    end: Pair
    start_rate: Pair
    end_rate: Pair
    angle_rate: float


@dataclass(frozen=True)
class Moment:
    """One moment of the dive: the time in s, how far the body has turned in rad, how far it is folded (0 to 1) and how
    far the trunk has turned in rad."""

    t_s: float
    turned: float
    folded: float
    trunk: float


@dataclass(frozen=True)
class SomersaultFigures:
    """The page's numbers. ``off_deg`` is how far past the nearest dive head first the body is at the water, minus where
    it falls short; ``best_open_s`` the moment to open for ``best_turns``, the most somersaults that end head first."""

    flight_s: float
    straight_kg_m2: float
    folded_kg_m2: float
    straight_per_s: float
    folded_per_s: float
    turns: float
    straight_turns: float
    off_deg: float
    opened: bool
    straight_j: float
    work_j: float
    late_deg: float
    best_open_s: float | None
    best_turns: float | None


def pieces(posture: str, folded: float) -> dict[str, Piece]:
    """The body folded by a share of the way from stretched to ``posture``, all joints alike."""
    pairs = list(zip(POSTURES["straight"], POSTURES[posture], strict=True))
    hip, knee, shoulder, elbow = (math.radians(a + (b - a) * folded) for a, b in pairs)
    d_hip, d_knee, d_shoulder, d_elbow = (math.radians(b - a) for a, b in pairs)

    def piece(name: str, start: Pair, start_rate: Pair, angle: float, rate: float) -> Piece:
        # Angles from the head's direction towards the front, the way a forward somersault turns.
        length, along = BODY[name][1], (math.sin(angle), math.cos(angle))
        end = (start[0] + length * along[0], start[1] + length * along[1])
        end_rate = (start_rate[0] + length * rate * along[1], start_rate[1] - length * rate * along[0])
        return Piece(start, end, start_rate, end_rate, rate)

    still = (0.0, 0.0)
    trunk = piece("trunk", still, still, 0.0, 0.0)
    thigh = piece("thigh", still, still, math.pi - hip, -d_hip)
    shank = piece("shank", thigh.end, thigh.end_rate, math.pi - hip + knee, d_knee - d_hip)
    upper = piece("upper", trunk.end, still, math.pi - shoulder, -d_shoulder)
    fore = piece("fore", upper.end, upper.end_rate, math.pi - shoulder - elbow, -d_shoulder - d_elbow)
    return {"trunk": trunk, "thigh": thigh, "shank": shank, "upper": upper, "fore": fore}


def centre(body: dict[str, Piece]) -> Pair:
    """The whole body's centre of gravity in the trunk's frame."""
    whole = sum(BODY[name][0] for name in body)
    x, z = (
        sum(BODY[name][0] * (p.start[i] + BODY[name][2] * (p.end[i] - p.start[i])) for name, p in body.items())
        for i in (0, 1)
    )
    return x / whole, z / whole


def inertia(posture: str, folded: float) -> tuple[float, float]:
    """``(I, A)`` about the centre of gravity, kg·m²: the moment of inertia, and the angular momentum of the pieces' own
    turning for each unit of folding, the trunk held still."""
    body = pieces(posture, folded)
    cx, cz = centre(body)
    whole = own = 0.0
    for name, p in body.items():
        mass, length, share, gyration = BODY[name]
        x, z = (p.start[i] + share * (p.end[i] - p.start[i]) - c for i, c in enumerate((cx, cz)))
        vx, vz = (p.start_rate[i] + share * (p.end_rate[i] - p.start_rate[i]) for i in (0, 1))
        local = mass * (gyration * length) ** 2
        whole += local + mass * (x * x + z * z)
        own += local * p.angle_rate + mass * (z * vx - x * vz)
    return whole, own


def _simpson(values: list[float], width: float) -> float:
    return width / (3 * (len(values) - 1)) * (values[0] + values[-1] + 4 * sum(values[1::2]) + 2 * sum(values[2:-1:2]))


def soft(u: float) -> float:
    """How far a fold is at the share ``u`` of its time, slow at both ends."""
    return u * u * (3 - 2 * u)


def through(posture: str, u: float) -> float:
    """``∫ dt/I`` over the first share ``u`` of a fold's time, 1/(kg·m²) times that time."""
    return _simpson([1 / inertia(posture, soft(u * k / STEPS))[0] for k in range(STEPS + 1)], u)


def trunk_swing(posture: str, folded: float) -> float:
    """How far folding turns the trunk, rad, forwards positive: ``−∫ A/I``, without any angular momentum."""
    parts = [inertia(posture, folded * k / STEPS) for k in range(STEPS + 1)]
    return -_simpson([own / whole for whole, own in parts], folded)


def flight_s(height_m: float) -> float:
    """``(v + √(v² + 2gH))/g``: up at the take-off's speed and down by the tower's height."""
    return (UP_M_S + math.sqrt(UP_M_S**2 + 2 * G_M_S2 * height_m)) / G_M_S2


def moment(d: Diver, t_s: float) -> Moment:
    """Where the diver is ``t_s`` after the take-off."""
    if not 0 <= t_s <= flight_s(d.height_m) + 1e-9:
        raise ValueError("a moment of the flight")
    whole_fold = FOLD_S * through(d.posture, 1.0)
    folding = min(1.0, max(0.0, (t_s - TUCK_AT_S) / FOLD_S))
    opening = min(1.0, max(0.0, (t_s - d.open_s) / FOLD_S))
    stretched = min(t_s, TUCK_AT_S) + max(0.0, t_s - d.open_s - FOLD_S)
    held = max(0.0, min(t_s, d.open_s) - TUCK_AT_S - FOLD_S)
    seconds = stretched / inertia(d.posture, 0.0)[0] + held / inertia(d.posture, 1.0)[0]
    seconds += FOLD_S * through(d.posture, folding)
    if opening > 0:
        # The way back: what is left of a whole fold once the rest of it is taken off.
        seconds += whole_fold - FOLD_S * through(d.posture, 1 - opening)
    folded = soft(1 - opening) if opening > 0 else soft(folding)
    turned = d.momentum * seconds
    return Moment(t_s, turned, folded, turned + trunk_swing(d.posture, folded))


def best_opening(d: Diver) -> tuple[float, float] | None:
    """When to open for the most somersaults that end head first and stretched, and how many; none where the posture
    changes nothing or no such number is within reach."""
    flight = flight_s(d.height_m)
    straight, folded = inertia(d.posture, 0.0)[0], inertia(d.posture, 1.0)[0]
    gain = d.momentum / TURN * (1 / folded - 1 / straight)
    if d.posture == "straight":
        return None
    first = TUCK_AT_S + FOLD_S
    room = flight - FOLD_S - first
    least = d.momentum / TURN * ((TUCK_AT_S + room) / straight + 2 * FOLD_S * through(d.posture, 1.0))
    turns = math.floor(least + gain * room - 0.5) + 0.5
    return None if turns < least else (first + (turns - least) / gain, turns)


def figures(d: Diver) -> SomersaultFigures:
    """The page's numbers for one dive."""
    flight = flight_s(d.height_m)
    straight, folded = inertia(d.posture, 0.0)[0], inertia(d.posture, 1.0)[0]
    turns = moment(d, flight).turned / TURN
    best = best_opening(d)
    rate = d.momentum / TURN
    return SomersaultFigures(
        flight_s=flight,
        straight_kg_m2=straight,
        folded_kg_m2=folded,
        straight_per_s=rate / straight,
        folded_per_s=rate / folded,
        turns=turns,
        straight_turns=rate / straight * flight,
        off_deg=360 * (turns % 1 - 0.5),
        opened=d.posture == "straight" or d.open_s + FOLD_S <= flight,
        straight_j=d.momentum**2 / (2 * straight),
        work_j=d.momentum**2 / 2 * (1 / folded - 1 / straight),
        late_deg=3.6 * rate * (1 / folded - 1 / straight),
        best_open_s=best[0] if best else None,
        best_turns=best[1] if best else None,
    )
