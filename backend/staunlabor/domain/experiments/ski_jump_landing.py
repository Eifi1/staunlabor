"""A hundred metres of flight, a soft landing (the page ``skijump``): a ski jump on a large hill, and how hard the jumper meets the ground.

**The flight** (:func:`track`). A point that moves under gravity, the drag along its path and the lift across it, H.-H. Gasser's equations
("Grundlagen der Auslegung des Längsprofils einer Skisprungschanze", FIS, June 2008, chapter 3): ``v̇ = g·sin φ − k_W·v²`` and
``φ̇ = (g·cos φ − k_A·v²)/v``, ``φ`` the path's steepness downwards. ``k_W`` and ``k_A`` are his table 2, measured by ETH Zurich on the
flights of a World Cup in Engelberg in December 2006, for the places 1 to 5, 6 to 15 and 16 to 25, by ``φ``. The jumper leaves the table with
``v₀`` along it and 2.2 m/s across it from his push (the same chapter). The start is at the origin, the landing where the path meets the
hill, both as there. Runge and Kutta's fourth order in steps of 0.02 s.

**The hill** (:func:`ground`) is Granåsen in Trondheim, HS 138, by its certificate (No. 289/NOR 39, 2024): the table's height of 3 m, the
construction point K, the steepness at P, K and L and the radius of 320 m between P and L. The rest follows FIS's Construction Norm 2018: a
cubic parabola from the table's foot, a sixth as steep there as at P, down to P; and a length ``1.005`` times the straight distance from the
table's edge. **This page's own**: from L on a circle down to the certificate's lowest point; the real hill has a parabola there.

**The landing** (:func:`figures`). Only the part of the speed at right angles to the ground, ``v·sin(φ − β)``, has to be stopped; the fall
that ends as fast is the "equivalent landing height" of the norm, ``h = v²·sin²(φ − β)/(2g)``. The same touchdown is also worked out for a
ground of another slope at the same place.

**What it leaves out.** Wind; the jumper's changing posture but for what the table has of it; the snow's friction and give, the legs and the
Telemark; the weight and build of a single jumper; the suits and skis since 2006, with which the same distances
probably take a slower take-off.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Flyer = Literal["first", "second", "third", "none"]
Surface = Literal["hill", "own"]
Zone = Literal["early", "area", "beyond"]
FLYERS: tuple[Flyer, ...] = ("first", "second", "third", "none")
SURFACES: tuple[Surface, ...] = ("hill", "own")

#: The acceleration of free fall, m/s², as Gasser's equations have it.
G = 9.81
#: The jumper's push across the table, m/s (Gasser, chapter 3).
PUSH_M_S = 2.2
#: A step of the flight, s.
STEP_S = 0.02

#: Granåsen HS 138: the table's steepness, degrees, and its height, m; K, m from the table's edge; the steepness at P, K and L, degrees; the
#: radius from P to L and the depth of the lowest point, m.
TABLE_DEG, TABLE_M = 11.5, 3.0
K_M = (107.24, -60.70)
P_DEG, K_DEG, L_DEG = 37.27, 33.78, 31.37
RADIUS_M, LOWEST_M = 320.0, -84.06

#: Gasser's table 2, drag and lift, 10⁻⁵ m⁻¹, for a path of 0°, 2°, … 44° downwards.
AIR_STEP_DEG = 2.0
DRAG: dict[Flyer, tuple[int, ...]] = {
    "first": (
        185,
        204,
        223,
        243,
        261,
        281,
        301,
        319,
        338,
        355,
        372,
        388,
        403,
        418,
        432,
        447,
        462,
        479,
        502,
        537,
        614,
        691,
        767,
    ),
    "second": (
        232,
        245,
        258,
        272,
        285,
        298,
        311,
        325,
        337,
        350,
        362,
        374,
        386,
        398,
        410,
        422,
        436,
        453,
        474,
        504,
        553,
        602,
        651,
    ),
    "third": (
        261,
        271,
        282,
        293,
        304,
        315,
        326,
        337,
        347,
        357,
        367,
        376,
        386,
        396,
        407,
        419,
        432,
        449,
        471,
        503,
        555,
        606,
        658,
    ),
}
LIFT: dict[Flyer, tuple[int, ...]] = {
    "first": (
        93,
        139,
        185,
        231,
        275,
        316,
        354,
        390,
        424,
        455,
        484,
        511,
        534,
        555,
        574,
        591,
        605,
        617,
        628,
        638,
        655,
        672,
        689,
    ),
    "second": (
        116,
        180,
        244,
        308,
        365,
        396,
        424,
        450,
        472,
        492,
        508,
        522,
        534,
        543,
        550,
        555,
        560,
        565,
        571,
        582,
        606,
        629,
        652,
    ),
    "third": (
        130,
        177,
        224,
        270,
        316,
        350,
        382,
        411,
        436,
        459,
        479,
        496,
        510,
        521,
        531,
        538,
        545,
        551,
        558,
        569,
        590,
        611,
        632,
    ),
}

SPEED_M_S = (20.0, 28.4)
#: Less steep than every path of these jumps at its landing, or the jumper would not come down on it.
GROUND_DEG = (0.0, 30.0)


@dataclass(frozen=True)
class Jump:
    """The take-off, the air that carries, and the ground at the landing."""

    #: v₀, along the table, m/s.
    speed_m_s: float = 27.0
    #: Whose drag and lift: places 1 to 5, 6 to 15, 16 to 25 of 2006, or no air at all.
    flyer: Flyer = "second"
    #: The hill as it is, or a ground of ``ground_deg`` where the jumper comes down.
    surface: Surface = "hill"
    ground_deg: float = 0.0

    def __post_init__(self) -> None:
        for name, (lowest, highest) in (("speed_m_s", SPEED_M_S), ("ground_deg", GROUND_DEG)):
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")
        if self.flyer not in FLYERS:
            raise ValueError(f"flyer must be one of {', '.join(FLYERS)}")
        if self.surface not in SURFACES:
            raise ValueError(f"surface must be one of {', '.join(SURFACES)}")


@dataclass(frozen=True)
class Moment:
    """The jumper at one moment of the flight."""

    t_s: float
    #: From the table's edge, m, downwards negative.
    x_m: float
    z_m: float
    #: The speed, m/s, and how steeply the path falls, degrees.
    speed_m_s: float
    path_deg: float
    #: How high over the hill, m.
    over_m: float


@dataclass(frozen=True)
class JumpFigures:
    """The page's numbers for a jump."""

    flight_s: float
    length_m: float
    #: The most the jumper was over the hill, m.
    highest_m: float
    #: At the landing: the speed, m/s, the path's and the ground's steepness, degrees.
    speed_m_s: float
    path_deg: float
    slope_deg: float
    #: The speed's parts into the ground and along it, m/s, and the height of the fall that ends as fast as the first, m.
    into_m_s: float
    along_m_s: float
    height_m: float
    #: Before the landing area, in it, or past its end.
    zone: Zone


@dataclass(frozen=True)
class Hill:
    """What follows from the certificate: P and L, m, the cubic to P and the circle after L."""

    p_m: tuple[float, float]
    l_m: tuple[float, float]
    #: The knoll, ``z = −s − a·x − b·x² − c·x³``: a, b in 1/m, c in 1/m².
    knoll: tuple[float, float, float]
    #: The last circle's radius and where it ends level, m.
    run_out_m: float
    end_m: float


def hill() -> Hill:
    """P and L lie on the circle through K; the cubic takes the table's foot, P and the steepness at both."""
    p, k, last = (math.radians(deg) for deg in (P_DEG, K_DEG, L_DEG))
    p_x = K_M[0] - RADIUS_M * (math.sin(p) - math.sin(k))
    p_z = K_M[1] + RADIUS_M * (math.cos(k) - math.cos(p))
    l_x = K_M[0] + RADIUS_M * (math.sin(k) - math.sin(last))
    l_z = K_M[1] - RADIUS_M * (math.cos(last) - math.cos(k))
    first, end = math.tan(p / 6), math.tan(p)
    drop = -TABLE_M - p_z - first * p_x
    turn = end - first
    knoll = (first, (3 * drop - turn * p_x) / p_x**2, (turn * p_x - 2 * drop) / p_x**3)
    run_out = (l_z - LOWEST_M) / (1 - math.cos(last))
    return Hill((p_x, p_z), (l_x, l_z), knoll, run_out, l_x + run_out * math.sin(last))


_HILL = hill()


def ground(x_m: float) -> tuple[float, float]:
    """The hill ``x_m`` out from the table's edge: its height, m, and how steeply it falls, degrees."""
    shape = _HILL
    if x_m <= shape.p_m[0]:
        a, b, c = shape.knoll
        return -TABLE_M - x_m * (a + x_m * (b + x_m * c)), math.degrees(math.atan(a + x_m * (2 * b + 3 * c * x_m)))
    if x_m <= shape.l_m[0]:
        angle = math.asin(math.sin(math.radians(P_DEG)) - (x_m - shape.p_m[0]) / RADIUS_M)
        return shape.p_m[1] - RADIUS_M * (math.cos(angle) - math.cos(math.radians(P_DEG))), math.degrees(angle)
    angle = math.asin(max(0.0, shape.end_m - x_m) / shape.run_out_m)
    return LOWEST_M + shape.run_out_m * (1 - math.cos(angle)), math.degrees(angle)


def length_m(x_m: float, z_m: float) -> float:
    """A jump's length as the norm reckons it: 1.005 times the straight distance from the table's edge."""
    return 1.005 * math.hypot(x_m, z_m)


def _air(flyer: Flyer, path_deg: float) -> tuple[float, float]:
    """``k_W`` and ``k_A``, 1/m, straight between the table's lines and held at its ends."""
    if flyer == "none":
        return 0.0, 0.0
    drag, lift = DRAG[flyer], LIFT[flyer]
    place = min(max(path_deg / AIR_STEP_DEG, 0.0), len(drag) - 1.0)
    line = min(int(place), len(drag) - 2)
    share = place - line
    kw, ka = (row[line] + share * (row[line + 1] - row[line]) for row in (drag, lift))
    return kw * 1e-5, ka * 1e-5


#: x and z, m, the speed, m/s, and the path's steepness, rad.
_State = tuple[float, float, float, float]


def _change(state: _State, flyer: Flyer) -> _State:
    """Gasser's equations (1) to (4)."""
    _, _, v, path = state
    drag, lift = _air(flyer, math.degrees(path))
    sine, cosine = math.sin(path), math.cos(path)
    return v * cosine, -v * sine, G * sine - drag * v * v, (G * cosine - lift * v * v) / v


def _moved(state: _State, change: _State, by: float) -> _State:
    x, z, v, path = state
    return x + by * change[0], z + by * change[1], v + by * change[2], path + by * change[3]


def _step(state: _State, flyer: Flyer, dt: float) -> _State:
    """A step after Runge and Kutta."""
    a = _change(state, flyer)
    b = _change(_moved(state, a, dt / 2), flyer)
    c = _change(_moved(state, b, dt / 2), flyer)
    d = _change(_moved(state, c, dt), flyer)
    mean = tuple((a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6 for i in range(4))
    return _moved(state, (mean[0], mean[1], mean[2], mean[3]), dt)


def _over(state: _State) -> float:
    return state[1] - ground(state[0])[0]


def track(jump: Jump) -> tuple[Moment, ...]:
    """The flight from the table's edge, step by step; the last moment is the touchdown on the hill."""
    state: _State = (
        0.0,
        0.0,
        math.hypot(jump.speed_m_s, PUSH_M_S),
        math.radians(TABLE_DEG) - math.atan(PUSH_M_S / jump.speed_m_s),
    )
    states = [(0.0, state)]
    steps = 0
    while True:
        after = _step(state, jump.flyer, STEP_S)
        if _over(after) <= 0:
            break
        state, steps = after, steps + 1
        states.append((steps * STEP_S, state))
    low, high = 0.0, STEP_S
    for _ in range(40):
        middle = (low + high) / 2
        if _over(_step(state, jump.flyer, middle)) > 0:
            low = middle
        else:
            high = middle
    states.append((steps * STEP_S + high, _step(state, jump.flyer, high)))
    return tuple(Moment(t, s[0], s[1], s[2], math.degrees(s[3]), _over(s)) for t, s in states)


def _zone(x_m: float) -> Zone:
    if x_m < _HILL.p_m[0]:
        return "early"
    return "area" if x_m <= _HILL.l_m[0] else "beyond"


def figures(jump: Jump) -> JumpFigures:
    """The page's numbers for ``jump``."""
    way = track(jump)
    end = way[-1]
    slope = ground(end.x_m)[1] if jump.surface == "hill" else jump.ground_deg
    meet = math.radians(end.path_deg - slope)
    into = end.speed_m_s * math.sin(meet)
    return JumpFigures(
        flight_s=end.t_s,
        length_m=length_m(end.x_m, end.z_m),
        highest_m=max(moment.over_m for moment in way),
        speed_m_s=end.speed_m_s,
        path_deg=end.path_deg,
        slope_deg=slope,
        into_m_s=into,
        along_m_s=end.speed_m_s * math.cos(meet),
        height_m=into**2 / (2 * G),
        zone=_zone(end.x_m),
    )
