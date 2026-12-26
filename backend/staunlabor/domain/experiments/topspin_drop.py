"""The ball that drops into the court (the page ``topspin``): a tennis ball hit hard from the baseline, and why
topspin leaves more angles that clear the net and still come down inside.

**The court.** Baseline to baseline 23.77 m, the net halfway, 0.9144 m high in the middle (R. Cross, "Ball Trajectories",
chapter 42, the author's PDF). The ball is hit right above the baseline and
flies straight along the court. As in Cross's reckoning it is a point: its middle has to pass the net's top and to land on
or before the line.

**The forces** (:func:`rates`; his Eqs. 42.1, 42.2, 43.a1 and 43.a2). Gravity, the drag ``½·ρ·C_D·A·v²`` against the flight and
the Magnus force ``½·ρ·C_L·A·v²`` square to it, downwards for topspin (the ball's top runs forwards), upwards for backspin.
With ``u = R·ω``, the skin's speed from the spin,

* ``C_L = 1/(2 + v/u)`` (Eq. 42.3), at most 1/2;
* ``C_D = 0.55 + 1/(22.5 + 4.2·(v/u)^2.5)^0.4``, his fit after A. Stepanek's measurements (*Am. J. Phys.* 56, 138, 1988; the paper
  itself was not read): spin adds drag too.

**The window** (:func:`window`): the least angle that clears the net and the largest that lands inside, both found by
halving. At 30 m/s from 1 m Cross prints 4.0° to 8.1° without spin and 5.5° to 11.9° at 20 turns a second.

**The bounce** (:func:`bounce`; Cross, "Tennis physics, anyone?", *Physics Today*, September 2008). Upwards the speed is reversed times
``e_y``. Along the ground the point that touches moves with ``s = v − u``. If the ball grips, that is turned round times ``e_x``;
friction acts at the touching point, so ``v + β·u`` stays, ``β`` the ball's share of ``m·R²``, and ``v`` loses ``β/(1 + β)·(1 + e_x)·s``.
Friction can give at most ``μ·(1 + e_y)`` times the speed downwards; if the grip asks for more, the ball slides and loses that much.
Clay and grass have his ``e_y`` and ``μ`` (for clay ``μ`` is the most he gives; for grass both are the middle of his ranges).
``e_x = 0.2`` is the middle of his 0.1 to 0.3 for most balls, ``β = 2/3`` that of a thin hollow ball: a real one's wall is
thick, its share a little less.

**Solving it.** Four equations by classical Runge–Kutta every :data:`STEP_S`; where the ball passes the net and lands is read off
the straight line between two steps, which is wrong by under a millimetre in height.

**Where the sources disagree.** R. Cross and C. Lindsey (Sports Engineering 2014; their report at Tennis Warehouse University) filmed
balls in flight and found a drag coefficient near 0.51 that spin did not raise, and lift coefficients from 0.1 to 0.3 for ``u/v`` from
0.14 to 0.53, with much scatter from shot to shot. The older fit is taken here because Cross's angles are reckoned with such a one.

**What it leaves out**: wind, the spin's slowing in the air, sidespin and shots across the court, the net's sag, the ball's own
size, the felt's wear, and how the racket gives the spin.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The ball, kg and m, and the air, kg/m³: Cross's.
BALL_KG = 0.057
RADIUS_M = 0.033
AIR_KG_M3 = 1.21
#: From the baseline to the net and to the other baseline, and the net's height in the middle, m.
NET_M = 11.887
COURT_M = 23.77
NET_HIGH_M = 0.9144
#: The drag without spin.
DRAG_PLAIN = 0.55
#: How much of the touching point's speed comes back when the ball grips, and the ball's share of m·R².
GRIP = 0.2
SHARE = 2 / 3
#: The step of the flight, s.
STEP_S = 0.01
#: The angles between which the window is looked for, degrees; up to here a steeper shot always flies farther. And how
#: often the range is halved.
SOUGHT_DEG = (-10.0, 30.0)
HALVINGS = 24
#: The bounds: speed (m/s), spin (turns a second, topspin plus), angle (degrees above the horizontal), height hit at (m).
SPEED_M_S = (25.0, 45.0)
SPIN_REV_S = (-20.0, 50.0)
ANGLE_DEG = (-5.0, 25.0)
HEIGHT_M = (0.3, 2.0)

Court = Literal["clay", "grass"]
Outcome = Literal["in", "net", "long"]
#: e_y, how much of the speed downwards comes back up, and the friction coefficient of a sliding ball.
COURTS: dict[Court, tuple[float, float]] = {"clay": (0.85, 0.9), "grass": (0.675, 0.55)}


@dataclass(frozen=True)
class Stroke:
    speed_m_s: float = 30.0
    #: Turns a second, topspin plus, backspin minus.
    spin_rev_s: float = 40.0
    angle_deg: float = 10.0
    height_m: float = 1.0
    court: Court = "clay"

    def __post_init__(self) -> None:
        bounds = (
            (self.speed_m_s, SPEED_M_S, "the ball is hit at 25 to 45 m/s"),
            (self.spin_rev_s, SPIN_REV_S, "the ball turns -20 to 50 times a second"),
            (self.angle_deg, ANGLE_DEG, "the ball leaves at -5 to 25 degrees"),
            (self.height_m, HEIGHT_M, "the ball is hit 0.3 to 2 m up"),
        )
        for value, (low, high), message in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)
        if self.court not in COURTS:
            raise ValueError("the court is clay or grass")


@dataclass(frozen=True)
class Moment:
    """Where the ball is and how it moves: seconds after the hit, metres from the baseline and up, m/s."""

    t_s: float
    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float


@dataclass(frozen=True)
class Bounce:
    """What the ground makes of a landing: the speeds along it and up, the skin's speed from the spin, and whether it gripped."""

    along_m_s: float
    up_m_s: float
    edge_m_s: float
    grips: bool


@dataclass(frozen=True)
class TopspinFigures:
    outcome: Outcome
    #: Where the ball lands (as if there were no net), and how high it is over the net's place; none if it lands before it.
    lands_m: float
    over_net_m: float | None
    flight_s: float
    landing_deg: float
    #: The same shot without spin.
    plain_outcome: Outcome
    plain_lands_m: float
    #: The Magnus force at the hit, N, and in the ball's weights; the two coefficients there.
    lift_n: float
    lift_weights: float
    lift_coefficient: float
    drag_coefficient: float
    #: The angles that land in, with this spin and with none; none if there are none.
    window: tuple[float, float] | None
    plain_window: tuple[float, float] | None
    #: The speed along the ground before and after the bounce, and after it if the same landing had no spin.
    before_m_s: float
    after_m_s: float
    after_plain_m_s: float
    grips: bool
    #: How high the ball rises after the bounce, in the air and with the spin it then has.
    kick_m: float


def edge_m_s(spin_rev_s: float) -> float:
    """The skin's speed from the spin, ``u = R·ω``, topspin plus."""
    return 2 * math.pi * RADIUS_M * spin_rev_s


def lift_coefficient(speed_m_s: float, edge: float) -> float:
    """``C_L``, downwards plus: with topspin the air pushes the ball down."""
    return 0.0 if edge == 0 else math.copysign(1 / (2 + speed_m_s / abs(edge)), edge)


def drag_coefficient(speed_m_s: float, edge: float) -> float:
    if edge == 0:
        return DRAG_PLAIN
    return DRAG_PLAIN + 1 / (22.5 + 4.2 * (speed_m_s / abs(edge)) ** 2.5) ** 0.4


def push_n(speed_m_s: float) -> float:
    """``½·ρ·A·v²``: the air's force for a coefficient of one."""
    return 0.5 * AIR_KG_M3 * math.pi * RADIUS_M**2 * speed_m_s**2


def rates(edge: float, vx: float, vy: float) -> tuple[float, float]:
    """The acceleration along the court and upwards."""
    speed = math.hypot(vx, vy)
    if speed == 0:
        return 0.0, -G
    k = push_n(speed) / (BALL_KG * speed)
    lift, drag = lift_coefficient(speed, edge), drag_coefficient(speed, edge)
    return k * (lift * vy - drag * vx), -k * (lift * vx + drag * vy) - G


def fly(start: Moment, edge: float) -> tuple[Moment, ...]:
    """The way from ``start`` to the ground, a moment every step and the landing."""

    def f(_: float, s: tuple[float, ...]) -> tuple[float, ...]:
        return s[2], s[3], *rates(edge, s[2], s[3])

    way = [start]
    state: tuple[float, ...] = (start.x_m, start.y_m, start.vx_m_s, start.vy_m_s)
    while True:
        after = rk4(f, 0.0, state, STEP_S)
        t = start.t_s + STEP_S * len(way)
        if after[1] <= 0:
            share = state[1] / (state[1] - after[1])
            x, _, vx, vy = (a + share * (b - a) for a, b in zip(state, after, strict=True))
            way.append(Moment(t - (1 - share) * STEP_S, x, 0.0, vx, vy))
            return tuple(way)
        way.append(Moment(t, *after))
        state = after


def struck(speed_m_s: float, angle_deg: float, height_m: float) -> Moment:
    """The ball as it leaves the racket, above the baseline."""
    a = math.radians(angle_deg)
    return Moment(0.0, 0.0, height_m, speed_m_s * math.cos(a), speed_m_s * math.sin(a))


def over_net_m(way: tuple[Moment, ...]) -> float | None:
    """How high the ball is where the net stands; none if it lands before it."""
    for a, b in itertools.pairwise(way):
        if b.x_m >= NET_M:
            return a.y_m + (NET_M - a.x_m) / (b.x_m - a.x_m) * (b.y_m - a.y_m)
    return None


def outcome(way: tuple[Moment, ...]) -> Outcome:
    height = over_net_m(way)
    if height is None or height <= NET_HIGH_M:
        return "net"
    return "in" if way[-1].x_m <= COURT_M else "long"


def _halved(low: float, high: float, past: tuple[Outcome, ...], speed: float, spin: float, height: float) -> float:
    """The angle at which the outcome becomes one of ``past``."""
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if outcome(fly(struck(speed, middle, height), edge_m_s(spin))) in past:
            high = middle
        else:
            low = middle
    return high


def window(speed_m_s: float, spin_rev_s: float, height_m: float) -> tuple[float, float] | None:
    """The angles that clear the net and land inside, degrees; none if every ball over the net flies too far."""
    least = _halved(*SOUGHT_DEG, ("in", "long"), speed_m_s, spin_rev_s, height_m)
    if outcome(fly(struck(speed_m_s, least, height_m), edge_m_s(spin_rev_s))) == "long":
        return None
    return least, _halved(least, SOUGHT_DEG[1], ("long",), speed_m_s, spin_rev_s, height_m)


def bounce(along: float, down: float, edge: float, court: Court) -> Bounce:
    """The ball after the ground: it grips, or slides where friction cannot give what the grip asks for."""
    back, friction = COURTS[court]
    asked = SHARE / (1 + SHARE) * (1 + GRIP) * (along - edge)
    most = friction * (1 + back) * down
    grips = abs(asked) <= most
    lost = asked if grips else math.copysign(most, asked)
    return Bounce(along - lost, back * down, edge + lost / SHARE, grips)


def rebound(stroke: Stroke, landing: Moment) -> tuple[Moment, ...]:
    """The way from the landing to the next one."""
    b = bounce(landing.vx_m_s, -landing.vy_m_s, edge_m_s(stroke.spin_rev_s), stroke.court)
    return fly(Moment(landing.t_s, landing.x_m, 0.0, b.along_m_s, b.up_m_s), b.edge_m_s)


def figures(stroke: Stroke) -> TopspinFigures:
    """The page's numbers for one shot."""
    edge = edge_m_s(stroke.spin_rev_s)
    start = struck(stroke.speed_m_s, stroke.angle_deg, stroke.height_m)
    way, plain = fly(start, edge), fly(start, 0.0)
    end = way[-1]
    after = bounce(end.vx_m_s, -end.vy_m_s, edge, stroke.court)
    lift = lift_coefficient(stroke.speed_m_s, edge)
    lift_n = push_n(stroke.speed_m_s) * lift
    return TopspinFigures(
        outcome=outcome(way),
        lands_m=end.x_m,
        over_net_m=over_net_m(way),
        flight_s=end.t_s,
        landing_deg=math.degrees(math.atan2(-end.vy_m_s, end.vx_m_s)),
        plain_outcome=outcome(plain),
        plain_lands_m=plain[-1].x_m,
        lift_n=lift_n,
        lift_weights=lift_n / (BALL_KG * G),
        lift_coefficient=lift,
        drag_coefficient=drag_coefficient(stroke.speed_m_s, edge),
        window=window(stroke.speed_m_s, stroke.spin_rev_s, stroke.height_m),
        plain_window=window(stroke.speed_m_s, 0.0, stroke.height_m),
        before_m_s=end.vx_m_s,
        after_m_s=after.along_m_s,
        after_plain_m_s=bounce(end.vx_m_s, -end.vy_m_s, 0.0, stroke.court).along_m_s,
        grips=after.grips,
        kick_m=max(moment.y_m for moment in rebound(stroke, end)),
    )
