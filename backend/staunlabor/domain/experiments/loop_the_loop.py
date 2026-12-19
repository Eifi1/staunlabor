"""The ball in the loop: a ball rolls down a ramp into a vertical loop, and from
too low it falls off near the top.

The exhibit is a marble run with a loop: a steep ramp, a bend at its foot, a
short flat, a circle stood on edge, and a flat on the far side. Let go high
enough, the ball runs round the circle and out; let go lower, it leaves the
track before the top and drops across the loop; lower than the loop's middle,
it rolls back to where it started.

**At the top** (:func:`least_start_m`). There the track can only push, so
gravity alone must at least bend the path: ``v² ≥ g·ρ``, ``ρ`` the radius of
the circle the ball's centre runs on (UCSB lecture demonstration 16.33,
"Loop-the-loop": "v²/R must equal or exceed g, where … R is the radius of the
loop in which the ball travels"). Every height is the centre's, measured from
its lowest point in the loop ("All of this is measured with respect to the
center of mass of the ball").

**The spin** (:func:`spin_factor`). A ball that rolls without slipping turns
about its line of contact, ``ω = v/r_c`` (Wikipedia, "Rolling": "Let r be the
distance between the center of mass and the point of contact"), and carries
``½·I·ω²`` besides ``½·m·v²``; with ``I = k·m·r²`` (``k`` 2/5 for a solid ball,
2/3 for a thin shell; Wikipedia, "List of moments of inertia") the energy is
``½·m·v²·(1 + κ)``, ``κ = k·(r/r_c)²``. On a band ``r_c = r``; on two rails that
touch the ball ``w`` apart it rolls on the shorter ``r_c = √(r² − (w/2)²)`` and
spins faster for the same speed (UCSB 16.33 on its vee: "ω = v/r_c, where r_c is
this shorter radius"). A block slides without friction: ``κ = 0``.

**The least start.** Energy from the start to the top, ``g·(h − 2ρ) = ½·(1 + κ)·v²``,
with ``v² = g·ρ``: ``h = ρ·(5 + κ)/2``, 2.5·ρ for the block, 2.7·ρ for a solid
ball on a band (UCSB 16.33: "h = 2.5 R without accounting for rotation, and
h = 2.7 R when we include rotation"), 17/6·ρ for a hollow one, 2.9·ρ for a
solid ball in a right-angled vee, whose contacts are ``r·√2`` apart (Mamola and
Dittrich, *Am. J. Phys.* 89, 583, 2021, as Physics Today reported it: "2.9
times the radius of the loop").

**The push of the track** (:func:`normal_g`). On the circle, ``φ`` round from
its foot, the centre at ``ρ·(1 − cos φ)``: ``N/(m·g) = 2·(h − ρ·(1 − cos φ))/((1 + κ)·ρ)
+ cos φ``. From the least start a block is pushed with 6 times its weight at
the foot and 3 times at the side (Pendrill, "Rollercoaster loop shapes", *Phys.
Educ.* 40, 517, 2005: "The corresponding 'g-forces' are 3g and 6g"), a rolling
ball less, ``2 + 4/(1 + κ)``.

**Falling off** (:func:`leave_deg`, :func:`flight`). Between the loop's middle
and the least start, ``N`` reaches naught at ``cos φ = −2·(h − ρ)/((3 + κ)·ρ)``,
the centre ``(ρ·(1 + κ) + 2h)/(3 + κ)`` up (for the block Galileo's pendulum's
``(r + 2h)/3``). From there the ball flies as a stone thrown, its spin kept,
and meets the circle again after ``τ = 4·v·sin φ/g`` (derived: the flight's
distance from the circle's centre, squared, less ``ρ²`` is ``τ³·(g²τ/4 − g·v·sin φ)``
where the track's push is naught). Below the loop's middle it stops on the
circle at ``cos φ = 1 − h/ρ`` and rolls back.

**The run** (:func:`run`). Along the track, ``s`` the centre's path from the
start, ``(1 + κ)·s'' = −g·sin θ(s)``, ``θ`` the track's slope, stepped by the
classical Runge–Kutta step every millisecond, split where it crosses a joint
of the track; the push ``N/m = v²·c(s) + g·cos θ(s)``, ``c`` the curvature. The
ball leaves where it passes the closed form's angle, where that push is naught,
found within its step by halving: the push itself is below naught over less
than a step near the top (a start just under the least) and turns back with the
ball near the side, so a step's end could miss it, and from the least start it
is naught at the top to the last bit. Its flight and landing are the closed
form's; the run ends there, at the far flat's end, or back at the start.

**The track** (:func:`pieces`). The ball's centre runs on: a straight ramp at
60° from the start, a bend of a quarter of the loop's radius (the track's) at
its foot, a flat one loop radius long, the circle ``ρ = R − r_c`` (``R`` the
track's), a flat 1.2 loop radii long. The bend keeps the ramp from ending in a
kink; the flat-to-circle change of curvature stays, as on a real marble run.

**The exhibit's loop** (:class:`Loop`, assumed): a loop of 15 cm, a solid ball
of 2 cm on a band, let go 36 cm up: the block's 35 cm would carry a block
round, the ball's 37.8 cm are not reached, and the ball falls off at 160°.

**What it leaves out.** Every loss: rolling resistance, slipping, and the jolt
where the flat turns into the circle, where Mamola and Dittrich found the
largest loss of their ball's energy (it needed 91 cm instead of 58). The grip:
near where it falls off the push is too weak to keep the ball rolling, and a
real ball slips there first. What happens after the landing (a bounce). The
air. The loop's entry and exit side by side, as a real track sets them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import HOLLOW_BALL_INERTIA, SOLID_BALL_INERTIA, G

#: The bodies: a solid ball, a thin hollow one, a block that slides without friction.
BODIES = ("solid", "hollow", "block")
#: I/(m·r²) of each.
INERTIA = {"solid": SOLID_BALL_INERTIA, "hollow": HOLLOW_BALL_INERTIA, "block": 0.0}
#: The ramp's slope, °.
RAMP_DEG = 60.0
#: The bend at the ramp's foot and the two flats, in the loop's radii (the track's).
BEND = 0.25
ENTRY = 1.0
EXIT = 1.2
#: The run's step, the halvings that find an event within it, the longest run.
STEP_S = 1e-3
HALVINGS = 40
MOST_S = 30.0
#: The largest ball against the loop's radius, the widest rails against the ball.
MOST_BALL = 0.4
MOST_GAP = 0.9
#: The highest start, m.
MOST_START_M = 2.0
#: A start within a millionth of the least start counts as through, within a
#: millionth of the loop's middle as rolling back: the ball would leave within a
#: tenth of a degree of the top, or at the side with no speed left, and the
#: step's rounding must not decide which (at 14 cm on the page's loop, 1 ulp over
#: its middle, the run rolled back while the figures had it fall).
NEAR = 1e-6


@dataclass(frozen=True)
class Loop:
    #: R: the loop's radius where the ball runs on it.
    loop_m: float = 0.15
    #: d: the ball across (the block's height).
    ball_m: float = 0.02
    #: w: how far apart two rails touch the ball; naught on a band.
    gap_m: float = 0.0
    #: The body: "solid", "hollow" or "block".
    body: str = "solid"
    #: h: the centre's start above its lowest point in the loop.
    start_m: float = 0.36

    def __post_init__(self) -> None:
        if not (math.isfinite(self.loop_m) and 0.05 <= self.loop_m <= 1.0):
            raise ValueError("the loop's radius is 5 cm to 1 m")
        if not (math.isfinite(self.ball_m) and 0.005 <= self.ball_m <= MOST_BALL * self.loop_m):
            raise ValueError("the ball is 5 mm across to four tenths of the loop's radius")
        if not (math.isfinite(self.gap_m) and 0 <= self.gap_m <= MOST_GAP * self.ball_m):
            raise ValueError("the rails touch the ball naught to nine tenths of its width apart")
        if self.body not in BODIES:
            raise ValueError(f"the body is one of {', '.join(BODIES)}")
        if not (math.isfinite(self.start_m) and bend_top_m(self) < self.start_m <= MOST_START_M):
            raise ValueError(f"the ball starts on the ramp, above its bend, at most {MOST_START_M:g} m up")


def lift_m(loop: Loop) -> float:
    """``r_c``: the centre's distance from the line it rolls on, ``√(r² − (w/2)²)``;
    the block's half height."""
    r = loop.ball_m / 2
    if loop.body == "block":
        return r
    return math.sqrt(r * r - (loop.gap_m / 2) ** 2)


def path_m(loop: Loop) -> float:
    """``ρ = R − r_c``: the radius of the circle the centre runs on."""
    return loop.loop_m - lift_m(loop)


def kappa_of(body: str, gap_share: float) -> float:
    """``κ = k·(r/r_c)² = k/(1 − (w/d)²)``: the spin's energy over ``½·m·v²`` for a
    body on rails ``gap_share`` of its width apart; naught for the block."""
    if body not in BODIES:
        raise ValueError(f"the body is one of {', '.join(BODIES)}")
    if not (math.isfinite(gap_share) and 0 <= gap_share <= MOST_GAP):
        raise ValueError("the rails touch the ball naught to nine tenths of its width apart")
    return 0.0 if body == "block" else INERTIA[body] / (1 - gap_share * gap_share)


def spin_factor(loop: Loop) -> float:
    """``κ`` of the loop's body on its rails."""
    return kappa_of(loop.body, loop.gap_m / loop.ball_m)


def least_ratio(body: str, gap_share: float) -> float:
    """``(5 + κ)/2``: the least start in the centre circle's radii."""
    return (5 + kappa_of(body, gap_share)) / 2


def least_start_m(loop: Loop) -> float:
    """``h = ρ·(5 + κ)/2``: the lowest start from which the track still pushes at the top."""
    return path_m(loop) * least_ratio(loop.body, loop.gap_m / loop.ball_m)


def bend_top_m(loop: Loop) -> float:
    """Where the centre's ramp meets the bend: ``b·(1 − cos α)``, ``b = R/4 − r_c``."""
    return (BEND * loop.loop_m - lift_m(loop)) * (1 - math.cos(math.radians(RAMP_DEG)))


def outcome(loop: Loop) -> str:
    """Through from the least start up, back from the loop's middle down, else it falls."""
    if loop.start_m >= least_start_m(loop) * (1 - NEAR):
        return "through"
    return "back" if loop.start_m <= path_m(loop) * (1 + NEAR) else "falls"


def speed_m_s(loop: Loop, height_m: float) -> float:
    """``v = √(2g·(h − y)/(1 + κ))``: the centre's speed ``height_m`` up; naught above the start."""
    return math.sqrt(max(0.0, 2 * G * (loop.start_m - height_m) / (1 + spin_factor(loop))))


def normal_g(loop: Loop, phi_deg: float) -> float:
    """``N/(m·g) = 2·(h − ρ·(1 − cos φ))/((1 + κ)·ρ) + cos φ``: the circle's push,
    in weights, ``φ`` round from its foot, as if the ball were held to it."""
    rho, c = path_m(loop), math.cos(math.radians(phi_deg))
    return 2 * (loop.start_m - rho * (1 - c)) / ((1 + spin_factor(loop)) * rho) + c


def leave_deg(loop: Loop) -> float | None:
    """Where the push falls to naught, ``cos φ = −2·(h − ρ)/((3 + κ)·ρ)``; ``None``
    unless the ball falls off."""
    if outcome(loop) != "falls":
        return None
    rho = path_m(loop)
    return math.degrees(math.acos(-2 * (loop.start_m - rho) / ((3 + spin_factor(loop)) * rho)))


def turn_deg(loop: Loop) -> float | None:
    """Where a ball let go below the loop's middle stops on the circle,
    ``cos φ = 1 − h/ρ``; ``None`` above it."""
    if outcome(loop) != "back":
        return None
    return math.degrees(math.acos(1 - loop.start_m / path_m(loop)))


@dataclass(frozen=True)
class Flight:
    #: How long the ball flies, s, and where it meets the circle again, ° from its foot.
    time_s: float
    land_deg: float


def _land(rho: float, phi: float, v: float, c2: float) -> Flight:
    """A flight from the circle at ``phi`` (rad) with speed ``v`` along it: its
    time and the landing's angle. ``c2`` is ``ρ·N/m`` there, naught where the
    push has just gone."""
    vx, vy = v * math.cos(phi), v * math.sin(phi)
    # The flight's distance from the centre, squared, less ρ², over τ²: c2 − g·vy·τ + g²τ²/4.
    tau = 2 * (vy + math.sqrt(max(0.0, vy * vy - c2))) / G
    x = rho * math.sin(phi) + vx * tau
    y = rho * (1 - math.cos(phi)) + vy * tau - G * tau * tau / 2
    return Flight(time_s=tau, land_deg=math.degrees(math.atan2(x, rho - y)) % 360)


def flight(loop: Loop) -> Flight | None:
    """The flight from where the push goes, as a stone thrown, to where it meets
    the circle again: ``τ = 4·v·sin φ/g``; ``None`` unless the ball falls off."""
    phi_deg = leave_deg(loop)
    if phi_deg is None:
        return None
    rho, phi = path_m(loop), math.radians(phi_deg)
    v = math.sqrt(-G * rho * math.cos(phi))
    return _land(rho, phi, v, 0.0)


@dataclass(frozen=True)
class LoopFigures:
    #: r_c, ρ, κ and the spin's share of the motion's energy, ``κ/(1 + κ)``.
    lift_m: float
    path_m: float
    spin: float
    spin_share: float
    #: The least start, m and in ρ; the start in ρ.
    least_m: float
    least_ratio: float
    start_ratio: float
    #: "through", "falls" or "back".
    outcome: str
    #: The speed at the loop's foot and at its top (``None`` unless through), m/s.
    foot_m_s: float
    top_m_s: float | None
    #: The circle's push in weights: at its foot, at its side and at its top, where reached.
    foot_g: float
    side_g: float | None
    top_g: float | None
    #: The push at the foot from the least start, ``2 + 4/(1 + κ)``.
    least_foot_g: float
    #: Where the ball leaves the track (° from the foot, the centre's height, m),
    #: how long it flies, s, and where it lands, °; ``None`` unless it falls.
    leave_deg: float | None
    leave_m: float | None
    flight_s: float | None
    land_deg: float | None
    #: Where a ball let go below the loop's middle turns back, °.
    turn_deg: float | None


def figures(loop: Loop) -> LoopFigures:
    """The page's numbers for ``loop``, every one a closed form."""
    rho, kappa, ending = path_m(loop), spin_factor(loop), outcome(loop)
    least, leave, fly = least_start_m(loop), leave_deg(loop), flight(loop)
    through = ending == "through"
    return LoopFigures(
        lift_m=lift_m(loop),
        path_m=rho,
        spin=kappa,
        spin_share=kappa / (1 + kappa),
        least_m=least,
        least_ratio=least / rho,
        start_ratio=loop.start_m / rho,
        outcome=ending,
        foot_m_s=speed_m_s(loop, 0.0),
        top_m_s=speed_m_s(loop, 2 * rho) if through else None,
        foot_g=normal_g(loop, 0.0),
        side_g=normal_g(loop, 90.0) if loop.start_m >= rho else None,
        top_g=normal_g(loop, 180.0) if through else None,
        least_foot_g=2 + 4 / (1 + kappa),
        leave_deg=leave,
        leave_m=None if leave is None else rho * (1 - math.cos(math.radians(leave))),
        flight_s=None if fly is None else fly.time_s,
        land_deg=None if fly is None else fly.land_deg,
        turn_deg=turn_deg(loop),
    )


# ── the track ────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Piece:
    """A stretch of the centre's path: where it begins along it, how long it is,
    its first point and slope (rad), and its curvature (1/m, to the left)."""

    from_m: float
    length_m: float
    x_m: float
    y_m: float
    slope: float
    curvature: float


def pieces(loop: Loop) -> tuple[Piece, ...]:
    """The ramp, the bend, the flat in, the circle and the flat out, the origin
    at the centre's lowest point in the loop, ``x`` along the flat, ``y`` up."""
    alpha, rho, lift = math.radians(RAMP_DEG), path_m(loop), lift_m(loop)
    bend = BEND * loop.loop_m - lift
    foot_x, foot_y = -ENTRY * loop.loop_m - bend * math.sin(alpha), bend * (1 - math.cos(alpha))
    ramp = (loop.start_m - foot_y) / math.sin(alpha)
    shape = (
        (ramp, foot_x - ramp * math.cos(alpha), loop.start_m, -alpha, 0.0),
        (bend * alpha, foot_x, foot_y, -alpha, 1 / bend),
        (ENTRY * loop.loop_m, -ENTRY * loop.loop_m, 0.0, 0.0, 0.0),
        (2 * math.pi * rho, 0.0, 0.0, 0.0, 1 / rho),
        (EXIT * loop.loop_m, 0.0, 0.0, 0.0, 0.0),
    )
    out, at = [], 0.0
    for length, x, y, slope, curvature in shape:
        out.append(Piece(from_m=at, length_m=length, x_m=x, y_m=y, slope=slope, curvature=curvature))
        at += length
    return tuple(out)


def _piece(track: tuple[Piece, ...], s: float) -> Piece:
    """The piece ``s`` lies on: the ramp before the start, the last past the end."""
    for p in track[1:]:
        if s < p.from_m:
            return track[track.index(p) - 1]
    return track[-1]


def point(track: tuple[Piece, ...], s: float) -> tuple[float, float, float, float]:
    """The centre ``s`` along the path: ``x``, ``y``, the slope (rad) and the curvature."""
    p = _piece(track, s)
    u = s - p.from_m
    if p.curvature == 0:
        return p.x_m + u * math.cos(p.slope), p.y_m + u * math.sin(p.slope), p.slope, 0.0
    r = 1 / p.curvature
    cx, cy = p.x_m - r * math.sin(p.slope), p.y_m + r * math.cos(p.slope)
    theta = p.slope + p.curvature * u
    return cx + r * math.sin(theta), cy - r * math.cos(theta), theta, p.curvature


# ── the run ──────────────────────────────────────────────────────────────────


def _accel(track: tuple[Piece, ...], kappa: float, s: float) -> float:
    """``s'' = −g·sin θ/(1 + κ)``: gravity along the path, shared with the spin."""
    return -G * math.sin(point(track, s)[2]) / (1 + kappa)


def push_g(track: tuple[Piece, ...], s: float, v: float) -> float:
    """``(v²·c + g·cos θ)/g``: the track's push on the body, in weights."""
    _, _, slope, curvature = point(track, s)
    return (v * v * curvature + G * math.cos(slope)) / G


def step(track: tuple[Piece, ...], kappa: float, s: float, v: float, h: float) -> tuple[float, float]:
    """One classical Runge–Kutta step of ``(s, v)``, written out."""
    a1 = _accel(track, kappa, s)
    s2, v2 = s + h / 2 * v, v + h / 2 * a1
    a2 = _accel(track, kappa, s2)
    s3, v3 = s + h / 2 * v2, v + h / 2 * a2
    a3 = _accel(track, kappa, s3)
    s4, v4 = s + h * v3, v + h * a3
    a4 = _accel(track, kappa, s4)
    return s + h / 6 * (v + 2 * v2 + 2 * v3 + v4), v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)


def _edge(track: tuple[Piece, ...], s: float, s1: float) -> float | None:
    """The first joint of two pieces a step from ``s`` to ``s1`` crosses, or ``None``."""
    edges = [p.from_m for p in track[1:]]
    if s1 > s:
        ahead = [e for e in edges if s < e <= s1]
        return min(ahead) if ahead else None
    behind = [e for e in edges if s1 < e < s]
    return max(behind) if behind else None


def advance(track: tuple[Piece, ...], kappa: float, s: float, v: float, h: float) -> tuple[float, float]:
    """A step of ``h``, split where it crosses a joint (found by halving), so no
    Runge–Kutta step spans a change of curvature, which would cost it its order."""
    s1, v1 = step(track, kappa, s, v, h)
    edge = _edge(track, s, s1)
    if edge is None:
        return s1, v1
    lo, hi = 0.0, h
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        sm = step(track, kappa, s, v, mid)[0]
        if (sm >= edge) if s1 > s else (sm <= edge):
            hi = mid
        else:
            lo = mid
    sa, va = step(track, kappa, s, v, hi)
    return advance(track, kappa, sa, va, h - hi)


@dataclass(frozen=True)
class LoopRun:
    #: Every step's moment, s, the centre's way along the path, m, and its speed, m/s.
    t_s: tuple[float, ...]
    s_m: tuple[float, ...]
    v_m_s: tuple[float, ...]
    #: "through", "landed" or "back", and when.
    end: str
    end_s: float
    #: When the ball left the track, its way and speed then the run's last;
    #: ``None`` if it did not.
    leave_s: float | None


def leave_at_m(loop: Loop) -> float | None:
    """How far along the path the ball leaves the track: the circle's start and
    ``ρ·φ`` round it; ``None`` unless it falls."""
    phi = leave_deg(loop)
    return None if phi is None else pieces(loop)[3].from_m + path_m(loop) * math.radians(phi)


def _happened(event: str, s: float, v: float, marks: tuple[float | None, float]) -> bool:
    """Whether ``event`` has happened by ``(s, v)``: the leave's point passed (or,
    where the ball falls, turned back on the circle, which it does only past
    that point: near the side the two lie within a step), the far flat's end
    passed, back at rest. ``marks`` are those two places."""
    if event == "leave":
        return marks[0] is not None and (s >= marks[0] or v < 0)
    if event == "through":
        return s >= marks[1]
    return v >= 0


def _when(
    track: tuple[Piece, ...], kappa: float, event: str, s: float, v: float, marks: tuple[float | None, float]
) -> float:
    """The moment within a step an event happens, by halving the step."""
    lo, hi = 0.0, STEP_S
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if _happened(event, *advance(track, kappa, s, v, mid), marks):
            hi = mid
        else:
            lo = mid
    return hi


def run(loop: Loop) -> LoopRun:
    """The ball from its start, a step a millisecond, until it leaves the track
    (the run's last state is the leave; the flight is :func:`flight_s`'s and
    :func:`moment`'s), is through the far flat, or is back at rest at the start."""
    track, kappa = pieces(loop), spin_factor(loop)
    marks = (leave_at_m(loop), track[-1].from_m + track[-1].length_m)
    ts, ss, vs = [0.0], [0.0], [0.0]
    while ts[-1] < MOST_S:
        s, v = ss[-1], vs[-1]
        s1, v1 = advance(track, kappa, s, v, STEP_S)
        events = [e for e in ("leave", "through") if _happened(e, s1, v1, marks)]
        if v < 0 <= v1:
            events.append("back")
        if events:
            at = {e: _when(track, kappa, e, s, v, marks) for e in events}
            first = min(events, key=lambda e: at[e])
            se, ve = advance(track, kappa, s, v, at[first])
            ts.append(ts[-1] + at[first])
            ss.append(se)
            vs.append(ve)
            if first == "leave":
                return LoopRun(tuple(ts), tuple(ss), tuple(vs), "landed", ts[-1] + flight_s(loop, se, ve), ts[-1])
            return LoopRun(tuple(ts), tuple(ss), tuple(vs), first, ts[-1], None)
        ts.append(ts[-1] + STEP_S)
        ss.append(s1)
        vs.append(v1)
    raise ValueError(f"the ball is still going after {MOST_S:g} s")


def flight_s(loop: Loop, s: float, v: float) -> float:
    """How long the body flies from the circle, ``s`` along the path at speed
    ``v``, until it meets the circle again."""
    rho = path_m(loop)
    phi = point(pieces(loop), s)[2]
    c2 = v * v + G * rho * math.cos(phi)
    return _land(rho, phi, v, min(0.0, c2)).time_s


@dataclass(frozen=True)
class Moment:
    #: The centre, m, the origin at its lowest point in the loop.
    x_m: float
    y_m: float
    #: Its speed, m/s; the body turned, rad (anticlockwise).
    speed_m_s: float
    turn_rad: float
    #: The track's push in weights and its slope under the body, rad; ``None`` off the track.
    push_g: float | None
    slope_rad: float | None
    #: "track", "flight" or "landed".
    phase: str


def _spin(loop: Loop, slope: float, s: float) -> float:
    """The body's turn on the track: a ball rolls, ``−s/r_c``; a block lies along the slope."""
    return slope if loop.body == "block" else -s / lift_m(loop)


def moment(loop: Loop, course: LoopRun, t: float) -> Moment:
    """Where the body is ``t`` into the run: on the track between two steps (their
    way and speed in proportion), in flight from where it left, or landed."""
    t = min(max(t, 0.0), course.end_s)
    if course.leave_s is not None and t > course.leave_s:
        return _flying(loop, course, t - course.leave_s, t >= course.end_s)
    track = pieces(loop)
    i = min(int(t / STEP_S), len(course.t_s) - 2)
    t0, t1 = course.t_s[i], course.t_s[i + 1]
    k = min(1.0, (t - t0) / (t1 - t0))
    s = course.s_m[i] + k * (course.s_m[i + 1] - course.s_m[i])
    v = course.v_m_s[i] + k * (course.v_m_s[i + 1] - course.v_m_s[i])
    x, y, slope, _ = point(track, s)
    return Moment(x, y, abs(v), _spin(loop, slope, s), push_g(track, s, v), slope, "track")


def _flying(loop: Loop, course: LoopRun, dt: float, landed: bool) -> Moment:
    """``dt`` after the leave: a stone thrown, its spin kept; landed at the run's end."""
    s, v = course.s_m[-1], course.v_m_s[-1]
    x0, y0, phi, curvature = point(pieces(loop), s)
    vx, vy = v * math.cos(phi), v * math.sin(phi)
    rate = v * curvature if loop.body == "block" else -v / lift_m(loop)
    return Moment(
        x_m=x0 + vx * dt,
        y_m=y0 + vy * dt - G * dt * dt / 2,
        speed_m_s=math.hypot(vx, vy - G * dt),
        turn_rad=_spin(loop, phi, s) + rate * dt,
        push_g=None,
        slope_rad=None,
        phase="landed" if landed else "flight",
    )
