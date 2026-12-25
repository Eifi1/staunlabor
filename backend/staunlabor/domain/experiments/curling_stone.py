"""The curling stone and the glass: a ring that slides and turns, and which way its friction pushes it aside.

**The sum over the ring.** Glass and stone both stand on a ring. Seen from above, a point of it at the angle ``θ``
from the front, counted the way the thing turns, moves with ``(v − rω·sin θ, rω·cos θ)``: forwards, and to the side
the turning takes the front to. The friction on it is ``μ·m·g`` times its share of the load, against that motion (dry
friction, Coulomb's law; Murata 2022: "the dynamic friction force must be opposite to the velocity direction"). At the
front it pushes against the turn's side, at the back with it. Where both are equally strong nothing is left over: left
and right may differ as they like (Murata; Maeno 2010, "A simple left-right asymmetry model cannot explain the curl
correctly").

**Front and back.** The share of the friction at ``θ`` is ``(1 − a·cos θ)/2π``: ``a > 0`` grips harder at the back,
``a < 0`` at the front (:func:`shares`), ``|a| ≤ 1``. A sliding thing leans forwards: friction acts at its foot, its
weight ``h`` above. If the load rises evenly from back to front, the moments give ``a = −2·μ·h/r`` (:func:`lean`,
derived). For the glass that is the whole model. For the stone ``a`` is the reader's to choose, whatever its cause:
since Johnston (1981) melting, dragged water, ice chips and cooling have been proposed. The furthest one can go is all
of the friction at the rearmost point (``grip = "point"``).

**The bound** (derived). Turning slowly, ``rω ≪ v``, the sideways push is ``A·μ·m·g·rω/v`` with ``A = a/2``, and
``A = 1`` for the rearmost point; nothing on the ring gives more. It turns the path by ``A·μ·g·rω/v²·dt``, and with
``v²/(2μg)`` still to go the resting place moves aside by ``A·rω·dt/2``. Added up, ``A·r·Θ/2``, ``Θ`` the whole angle
turned: speed, mass, distance and friction have dropped out. The rim of a stone that turns 2½ times runs through 1.02 m,
so no split of friction moves it aside by more than 51 cm, and real stones go 0.7 to 1.3 m (Maeno's reading of Penner
2001 and Jensen and Shegelski 2004, 0 to 12 turns), hardly further with more turns. This is Nyberg, Hogmark and
Jacobson's result (*Tribology Letters* 50, 2013), "no redistribution of the friction, no matter how extreme, can explain
the observed motion of a real curling stone", whose abstract alone was read. If friction grows as the stone slows, the
way still to go is shorter than ``v²/(2μg)`` and the bound falls.

**The run** (:func:`track`). Speed, heading, turning, place and angle by Runge and Kutta's fourth-order steps, each a
fixed share of the time the thing has left, until a thousandth of the speed is left.

**The numbers.** The stone: a ring 13 cm across and nearly 20 kg (Maeno), its inertia from Murata's 18.53 kg and
0.15 kg m²; 28 m to the target (Keating, UNSW) in some 25 s (Uppsala University), which gives 2.24 m/s and a friction
of 0.0091, Maeno's "as small as 0.01"; 7.5 turns a minute, chosen for the usual 2½ turns; its middle at half the least
height of 114 mm (Wikipedia). The glass is assumed throughout: a rim 6 cm across, friction 0.2, 1 m of table.

**What it leaves out.** Everything that has been proposed to explain the curl: scratches that guide the back
(Nyberg and others 2013), ice that holds the slow side while the stone swings round it (Shegelski and Lozowski;
Murata 2022), the water film. None is agreed on. Also friction that changes with the speed, the pebbles, sweeping, and
the glass's wobble.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: The stone's ring, m, its inertia over ``m·r²`` (Murata's 0.15 kg m² and 18.53 kg), and its middle's height, m.
STONE_R_M = 0.065
STONE_INERTIA = 0.15 / (18.53 * STONE_R_M**2)
STONE_HEIGHT_M = 0.057
#: The shot: to the target, m, in s; and the friction that brings the stone to rest just there.
SHOT_M = 28.0
SHOT_S = 25.0
STONE_FRICTION = 2 * SHOT_M / (G0 * SHOT_S**2)
#: The glass on the table (assumed): its rim, m, its inertia over ``m·r²``, the friction and the way, m.
GLASS_R_M = 0.03
GLASS_INERTIA = 0.9
GLASS_FRICTION = 0.2
GLASS_WAY_M = 1.0
#: How far real stones were measured to curl, m, over how many turns at most (Maeno 2010, figure 3).
CURL_M = (0.7, 1.3)
CURL_TURNS = 12.0
#: The sliders' ends: turns a minute of the stone and the glass, and the glass's middle above the table, mm.
STONE_RPM = (0.0, 30.0)
GLASS_RPM = (0.0, 300.0)
HEIGHT_MM = (0.0, 50.0)
#: Points on the ring, a step's share of the time left, and the share of the speed at which the run ends.
POINTS = 24
STEP = 0.04
END = 1e-3

#: A point of the ring: its share of the friction, and the cosine and sine of its angle from the front.
Share = tuple[float, float, float]


@dataclass(frozen=True)
class Setup:
    """What slides and how: ``thing`` is ``stone`` or ``glass``, ``way`` its turning seen from above, ``cw`` or
    ``ccw``, ``rpm`` its turns a minute at the start; the stone's ``grip``, spread over the ``ring`` or at the rearmost
    ``point``, and ``back``, ``a``, from −1, the front, to 1, the back; the glass's middle ``height_mm`` up."""

    thing: str = "stone"
    way: str = "cw"
    rpm: float = 7.5
    grip: str = "ring"
    back: float = 0.5
    height_mm: float = 40.0

    def __post_init__(self) -> None:
        if self.thing not in ("stone", "glass"):
            raise ValueError("a stone or a glass slides")
        if self.way not in ("cw", "ccw"):
            raise ValueError("it turns cw or ccw")
        if self.grip not in ("ring", "point"):
            raise ValueError("the ice grips the ring or a point")
        for value, (low, high), name in (
            (self.rpm, STONE_RPM if self.thing == "stone" else GLASS_RPM, "the turns a minute"),
            (self.back, (-1.0, 1.0), "the grip's shift to the back"),
            (self.height_mm, HEIGHT_MM, "the middle's height in millimetres"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name}: {low:g} to {high:g}")


@dataclass(frozen=True)
class Moment:
    """The run at a moment: the time, s, the way forwards and to the right, m, and the angle turned, rad, clockwise."""

    t_s: float
    forward_m: float
    right_m: float
    angle: float


@dataclass(frozen=True)
class CurlingFigures:
    """The page's figures: the speed at the start, m/s, the friction, the time and the turns to the stop, how far to
    the right it comes to rest, m, how far its rim ran round, m, the drift as a share of that, by how much of the mean
    load leaning adds at the foremost point, and the first moment's push to the right over the whole friction."""

    speed_ms: float
    friction: float
    time_s: float
    turns: float
    right_m: float
    rim_m: float
    rim_share: float
    lean: float
    push: float


def _body(s: Setup) -> tuple[float, float, float, float]:
    """The ring's radius, the inertia over ``m·r²``, the friction and the way of a run without turning."""
    if s.thing == "stone":
        return STONE_R_M, STONE_INERTIA, STONE_FRICTION, SHOT_M
    return GLASS_R_M, GLASS_INERTIA, GLASS_FRICTION, GLASS_WAY_M


def lean(s: Setup) -> float:
    """``2·μ·h/r``: by how much of the mean load the foremost point is pressed harder, the rearmost less."""
    r, _, mu, _ = _body(s)
    height = STONE_HEIGHT_M if s.thing == "stone" else s.height_mm / 1000
    return 2 * mu * height / r


def shares(s: Setup) -> list[Share]:
    """The friction round the ring in ``POINTS`` even pieces, or all of it at the rearmost point."""
    if s.thing == "stone" and s.grip == "point":
        return [(1.0, -1.0, 0.0)]
    a = s.back if s.thing == "stone" else -lean(s)
    angles = [(k + 0.5) * 2 * math.pi / POINTS for k in range(POINTS)]
    return [((1 - a * math.cos(t)) / POINTS, math.cos(t), math.sin(t)) for t in angles]


def friction(ring: list[Share], rim: float, v: float) -> tuple[float, float, float]:
    """The friction on a ring that slides at ``v`` while its rim turns at ``rim``, both m/s, over ``μ·m·g``: against
    the motion, to the turn's side, and its torque against the turning over ``μ·m·g·r``."""
    against = side = torque = 0.0
    for share, cos, sin in ring:
        ahead, across = v - rim * sin, rim * cos
        part = share / math.hypot(ahead, across)
        against += part * ahead
        side -= part * across
        torque += part * (across * cos - ahead * sin)
    return against, side, torque


def _start(s: Setup) -> tuple[float, float]:
    """The speed that stops at the way's end without turning, m/s, and the turning, rad/s."""
    _, _, mu, way = _body(s)
    return math.sqrt(2 * mu * G0 * way), s.rpm * 2 * math.pi / 60


def track(s: Setup) -> list[Moment]:
    """The run from the hand to the stop, step by step."""
    r, inertia, mu, _ = _body(s)
    ring, g = shares(s), mu * G0
    sign = 1.0 if s.way == "cw" else -1.0

    def rates(y: list[float]) -> list[float]:
        v, heading, w = y[0], y[1], y[2]
        against, side, torque = friction(ring, r * w, v)
        across = v * math.sin(heading)
        return [-g * against, g * side / v, -g * torque / (inertia * r), v * math.cos(heading), across, w]

    v0, w0 = _start(s)
    # Speed, heading to the turn's side, turning, forwards, to the turn's side, angle.
    y, t = [v0, 0.0, w0, 0.0, 0.0, 0.0], 0.0
    out = [Moment(0.0, 0.0, 0.0, 0.0)]
    while y[0] > END * v0:
        dt = STEP * y[0] / g
        k1 = rates(y)
        k2 = rates([a + dt / 2 * b for a, b in zip(y, k1, strict=True)])
        k3 = rates([a + dt / 2 * b for a, b in zip(y, k2, strict=True)])
        k4 = rates([a + dt * b for a, b in zip(y, k3, strict=True)])
        y = [a + dt / 6 * (p + 2 * q + 2 * u + z) for a, p, q, u, z in zip(y, k1, k2, k3, k4, strict=True)]
        t += dt
        out.append(Moment(t, y[3], sign * y[4], sign * y[5]))
    return out


def figures(s: Setup, run: list[Moment]) -> CurlingFigures:
    """The page's figures for ``s`` and its :func:`track`."""
    r, _, mu, _ = _body(s)
    v0, w0 = _start(s)
    end = run[-1]
    rim = r * abs(end.angle)
    side = friction(shares(s), r * w0, v0)[1]
    return CurlingFigures(
        speed_ms=v0,
        friction=mu,
        time_s=end.t_s,
        turns=abs(end.angle) / (2 * math.pi),
        right_m=end.right_m,
        rim_m=rim,
        rim_share=abs(end.right_m) / rim if s.rpm > 0 else 0.0,
        lean=lean(s),
        push=side if s.way == "cw" else -side,
    )
