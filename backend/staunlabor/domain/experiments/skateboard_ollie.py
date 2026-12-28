"""The board sticks to the feet (the page ``ollie``): a skateboard that nobody holds jumps along with its rider, thrown up by kick and ground.

**The strike** (:func:`strike`). The rear foot turns the board about its rear wheels until the tail hits the ground. The blow is an impulse
``P`` upwards at the tail's tip, ``L`` behind the centre of mass: the tip comes back up with ``e`` times the speed it went down with
(Newton's impact law, as Heinen and others use it, "Maximizing Ollie Height by Optimizing Control Strategy and Skateboard Geometry Using
Direct Collocation", engrXiv 3171, 2023, with ``e = 0.8``), so ``P = (1 + e)·v/(1/m + L²/I)``. It throws the centre of mass up by ``P/m`` and
takes ``L·P/I`` off the turning. Fed with that paper's strike of 1082° a second, it leaves 285° and 4.98 m/s; the paper reads 286° and 5 m/s
off its own, far fuller calculation. The formula for ``P`` is derived.

**The front foot** (:func:`moment`). It presses with ``N`` at right angles to the deck, ``s`` ahead of the middle, and slides towards the nose,
so the grip tape drags the board that way with ``μ·N``. The pressing levels the board, ``ω' = −N·s/I``, and costs height, ``−N·cos θ``; the
dragging gives some back, ``+μ·N·sin θ``. On a deck steeper than ``arctan(1/μ)`` the foot lifts the board in all. The turning is a closed
form; the height an integral over it, taken by Simpson's rule in ``PANELS`` strips.

**The rear foot** meets the deck when it is level and stops its turning; pressing down behind the middle it costs the board ``I·|ω|/(m·b)``
of its speed upwards, ``b`` being the distance to the bend of the tail. From then on the board is thrown, as it was before.

**The rider** is a point that leaves the board at the strike, upwards with ``√(2·g·h)``; back at that height, after ``2·√(2·h/g)``, he has
landed and stands. His legs reach from 0.466 m, folded, to 1.13 m (the
paper's two bounds); at the moment the board is level the page asks whether they fit; on the way
down the feet may still lose it.

**The board** is the paper's base skateboard: 2.377 kg, 0.122 kg·m²; its shape and the centre of mass 14.7 mm below the deck are those of the
authors' published program, whose wheelbase and wheels are a little less rounded than the paper's table. **Chosen**: how fast the tail
strikes, the foot's force and place. The 0.8 of the grip tape is the program's too.

**What it leaves out.** Everything fore and aft: the board stays under the rider here. The bending of the deck; a foot that presses now more,
now less, as real ones do; the friction's lever about the centre of mass (15 mm); what the board does to the rider, who weighs 34 times as much.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: The board: its mass, kg, its moment of inertia about the axis across, kg·m², and its centre of mass below the deck, m.
MASS_KG = 2.377
INERTIA_KG_M2 = 0.122
DROP_M = 0.0147
#: Its shape: the flat of the deck, the wheelbase, tail and nose, m, how steeply these rise, degrees, the axles below the deck and the wheels'
#: radius, m.
FLAT_M = 0.57
BASE_M = 0.444
TAIL_M = 0.13
TAIL_DEG = 20.0
TRUCK_M = 0.053
WHEEL_M = 0.0245
#: e: how much of its speed the tail comes back with.
BOUNCE = 0.8
#: The rider's centre of mass above the ground when he leaves the board, m, and the least and most from it to a foot, m.
RIDER_M = 1.164
LEGS_M = (0.466, 1.13)
#: The strips of Simpson's rule, and the steps in which the way down is searched.
PANELS = 40
STEPS = 200


@dataclass(frozen=True)
class Ollie:
    """What the rider does."""

    #: v: how fast the tail's tip strikes the ground, m/s.
    tail_m_s: float = 2.3
    #: N, the front foot's force on the deck, N, and s, how far ahead of the middle it stands, m.
    foot_n: float = 20.0
    foot_m: float = 0.25
    #: μ, the grip between shoe and deck.
    grip: float = 0.8
    #: h: how far the rider's own centre of mass rises, m.
    jump_m: float = 0.2

    def __post_init__(self) -> None:
        bounds = {
            "tail_m_s": (1.0, 4.0),
            "foot_n": (0.0, 100.0),
            "foot_m": (0.1, 0.285),
            "grip": (0.0, 1.5),
            "jump_m": (0.0, 0.5),
        }
        for name, (lowest, highest) in bounds.items():
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Strike:
    """The blow of the tail on the ground."""

    #: The deck's steepness, degrees, and the centre of mass's height, m, as the tail strikes.
    steep_deg: float
    height_m: float
    #: The board's turning before and after, nose upwards, degrees a second; its centre of mass's speed upwards, m/s.
    turn_before_deg_s: float
    turn_after_deg_s: float
    rise_before_m_s: float
    rise_after_m_s: float
    #: P, N·s, and the energy lost, J.
    impulse_ns: float
    lost_j: float


@dataclass(frozen=True)
class Moment:
    """The board and its rider at one moment after the strike."""

    #: The deck over the horizontal, nose upwards, degrees, and the centre of mass above the ground, m.
    tilt_deg: float
    height_m: float
    #: The rider's centre of mass above the ground, m.
    rider_m: float


@dataclass(frozen=True)
class OllieFigures:
    """The page's numbers."""

    impulse_ns: float
    rise_m_s: float
    turn_deg_s: float
    #: When the deck is level, s, and how high its wheels are then, m; ``None`` where the board comes down first.
    level_s: float | None
    level_m: float | None
    #: From the rider's centre of mass down to the deck at that moment, m.
    legs_m: float | None
    #: When the board is down again, s, and when the rider is.
    down_s: float
    air_s: float


def strike(tail_m_s: float) -> Strike:
    """The tail strikes the ground with ``tail_m_s`` while the rear wheels still stand on it."""
    # The tip from the rear axle, backwards and upwards, with the deck level.
    back = (FLAT_M - BASE_M) / 2 + TAIL_M * math.cos(math.radians(TAIL_DEG))
    up = TRUCK_M + TAIL_M * math.sin(math.radians(TAIL_DEG))
    steep = math.atan2(up, back) + math.asin(WHEEL_M / math.hypot(back, up))
    behind = math.sqrt(back**2 + up**2 - WHEEL_M**2)
    ahead = BASE_M / 2 * math.cos(steep) - (TRUCK_M - DROP_M) * math.sin(steep)
    lever = behind + ahead
    turn, rise = tail_m_s / behind, tail_m_s * ahead / behind
    gives = 1 / MASS_KG + lever**2 / INERTIA_KG_M2
    impulse = (1 + BOUNCE) * tail_m_s / gives
    return Strike(
        steep_deg=math.degrees(steep),
        height_m=WHEEL_M + BASE_M / 2 * math.sin(steep) + (TRUCK_M - DROP_M) * math.cos(steep),
        turn_before_deg_s=math.degrees(turn),
        turn_after_deg_s=math.degrees(turn - lever * impulse / INERTIA_KG_M2),
        rise_before_m_s=rise,
        rise_after_m_s=rise + impulse / MASS_KG,
        impulse_ns=impulse,
        lost_j=(1 - BOUNCE**2) * tail_m_s**2 / gives / 2,
    )


def _clear_m(tilt: float, height: float) -> float:
    """The lowest of tail, nose and the two wheels above the ground."""
    sin, cos = math.sin(tilt), math.cos(tilt)
    tip = FLAT_M / 2 + TAIL_M * math.cos(math.radians(TAIL_DEG))
    over = DROP_M + TAIL_M * math.sin(math.radians(TAIL_DEG))
    ends = height - tip * abs(sin) + over * cos
    wheels = height - BASE_M / 2 * abs(sin) - (TRUCK_M - DROP_M) * cos - WHEEL_M
    return min(ends, wheels)


def _level_s(ollie: Ollie, hit: Strike) -> float:
    """When the foot has levelled the deck, s; for ever where it does not press."""
    push = ollie.foot_n * ollie.foot_m / INERTIA_KG_M2
    if push == 0:
        return math.inf
    turn = math.radians(hit.turn_after_deg_s)
    return (turn + math.sqrt(turn**2 + 2 * push * math.radians(hit.steep_deg))) / push


def _pressed(ollie: Ollie, hit: Strike, t_s: float) -> tuple[float, float, float]:
    """Under the front foot: the tilt, rad, the height, m, and the speed upwards, m/s, ``t_s`` after the strike."""
    push = ollie.foot_n * ollie.foot_m / INERTIA_KG_M2
    steep, turn = math.radians(hit.steep_deg), math.radians(hit.turn_after_deg_s)

    def tilt(t: float) -> float:
        return steep + turn * t - push * t**2 / 2

    gained = risen = 0.0
    width = t_s / PANELS
    for k in range(PANELS + 1):
        weight = 1 if k in (0, PANELS) else 4 if k % 2 else 2
        angle = tilt(k * width)
        lift = weight * (ollie.grip * math.sin(angle) - math.cos(angle))
        gained += lift
        risen += lift * (t_s - k * width)
    share = ollie.foot_n / MASS_KG * width / 3
    speed = hit.rise_after_m_s - G0 * t_s + share * gained
    height = hit.height_m + hit.rise_after_m_s * t_s - G0 * t_s**2 / 2 + share * risen
    return tilt(t_s), height, speed


def _board(ollie: Ollie, t_s: float) -> tuple[float, float]:
    """The tilt, rad, and the height of the centre of mass, m."""
    hit = strike(ollie.tail_m_s)
    level = _level_s(ollie, hit)
    if t_s < level:
        tilt, height, _ = _pressed(ollie, hit, t_s)
        return tilt, height
    height, speed = _caught(ollie, hit, level)
    since = t_s - level
    return 0.0, height + speed * since - G0 * since**2 / 2


def _caught(ollie: Ollie, hit: Strike, level: float) -> tuple[float, float]:
    """The height, m, and the speed upwards, m/s, once the rear foot has stopped the turning."""
    _, height, speed = _pressed(ollie, hit, level)
    turning = ollie.foot_n * ollie.foot_m / INERTIA_KG_M2 * level - math.radians(hit.turn_after_deg_s)
    return height, speed - INERTIA_KG_M2 * turning / (MASS_KG * FLAT_M / 2)


def _air_s(ollie: Ollie) -> float:
    """``2·√(2·h/g)``: until the rider is back at the height at which he left the board."""
    return 2 * math.sqrt(2 * ollie.jump_m / G0)


def moment(ollie: Ollie, t_s: float) -> Moment:
    """The board and its rider ``t_s`` after the strike."""
    if not 0 <= t_s <= 3:
        raise ValueError("t_s must be 0 to 3")
    tilt, height = _board(ollie, t_s)
    flown = min(t_s, _air_s(ollie))
    rider = RIDER_M + math.sqrt(2 * G0 * ollie.jump_m) * flown - G0 * flown**2 / 2
    return Moment(tilt_deg=math.degrees(tilt), height_m=height, rider_m=rider)


def _down_s(ollie: Ollie, hit: Strike) -> float:
    """When the board touches the ground again: searched in steps, then by halving."""
    # The grip can keep it up longer than a throw: up to twice as long is looked at.
    span = 2 * (hit.rise_after_m_s + math.sqrt(hit.rise_after_m_s**2 + 2 * G0 * hit.height_m)) / G0

    def clear(t: float) -> float:
        return _clear_m(*_board(ollie, t))

    k = 1
    while k < STEPS and clear(span * k / STEPS) > 0:
        k += 1
    low, high = span * (k - 1) / STEPS, span * k / STEPS
    for _ in range(40):
        middle = (low + high) / 2
        if clear(middle) > 0:
            low = middle
        else:
            high = middle
    return low


def figures(ollie: Ollie) -> OllieFigures:
    """The page's numbers for ``ollie``."""
    hit = strike(ollie.tail_m_s)
    level, down = _level_s(ollie, hit), _down_s(ollie, hit)
    levelled = level < down
    at = moment(ollie, level) if levelled else None
    return OllieFigures(
        impulse_ns=hit.impulse_ns,
        rise_m_s=hit.rise_after_m_s,
        turn_deg_s=hit.turn_after_deg_s,
        level_s=level if levelled else None,
        # With the wheels on the ground the centre of mass is WHEEL_M + TRUCK_M − DROP_M up.
        level_m=at.height_m - (WHEEL_M + TRUCK_M - DROP_M) if at else None,
        legs_m=at.rider_m - at.height_m - DROP_M if at else None,
        down_s=down,
        air_s=_air_s(ollie),
    )
