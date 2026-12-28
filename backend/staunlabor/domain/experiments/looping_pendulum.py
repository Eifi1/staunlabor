"""The mug catches itself (the page ``loopingpendulum``): a mug and a small nut on one string over a pencil. Held out at the side
and let go, the nut whirls round the pencil, winds the string up, and the mug stops before it reaches the floor.

**The model** is Collin Dannheim, Luke Ignell, Brendan O'Donnell, Robert McNees and Constantin Rasinariu's, "Looping Pendulum:
Theory, Simulation, and Experiment" (2021, arXiv:2103.14752), Eqs. (18) to (22). ``l`` is the free string from the pencil to the
nut, ``θ`` the angle the string lies round the pencil (naught where it would leave it on the mug's side, half a turn where the nut
hangs straight down), ``u = l' + R·θ'`` the mug's speed upwards. Along the nut's string and across it:

``T₁ = m·(l·θ'² − u' − g·cos θ) − γ·v·u``
``l·θ'' = g·sin θ − 2·u·θ' + R·θ'² − (γ·v·l·θ' + α·|l·θ'|·l²·θ')/m``

and for the mug ``M·u' = T₂ − M·g − γ·|u|·u``. Friction makes the difference of the two pulls, by the capstan equation: while the
string slips, ``T₂ = T₁·e^(±μθ)``, plus while the mug sinks, minus while it rises.

**At rest** (their "halting") the string sticks, ``u = 0``, for as long as ``T₁·e^(−μθ) ≤ M·g ≤ T₁·e^(μθ)``; else it slips again.
One coefficient serves both, as in the paper.

**The numbers.** The coefficient 0.34 is the paper's, fitted to kite string on an aluminium rod; for a pencil no source was found.
The air's coefficients are the paper's estimates, "of order 10⁻³" for each body and for the string. The nut's 10 g are the paper's
light mass; its other sizes (0.585 m of string, 22.6° below level) are read off its Fig. 7.

**The run** goes by the classical fourth-order steps, shorter the faster the nut whirls; a stop, the floor and the winding's end are
met by a shortened step. It ends where the nut is within a centimetre of the pencil (a real one strikes it), where the mug reaches
the floor, where the string goes slack or comes off the pencil (then these equations no longer hold), or after four seconds.

**Left out:** the string's weight and stretch (the paper saw the mug bounce a little), the string crossing itself on the pencil,
the nut's way past the mug's string (it has to swing a little to the side), the sway of the mug, a grip that differs at rest.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import astuple, dataclass
from typing import Literal

G = 9.81
#: The nut, and how near it comes to the pencil.
NUT_KG = 0.01
NEAR_M = 0.01
#: The air's coefficients: of the nut and of the mug, kg/m; of the string, kg/m².
BODY_AIR = 1e-3
STRING_AIR = 1e-3
#: How far the mug hangs above the floor at the start, as a share of the string between pencil and nut.
FLOOR_SHARE = 0.9
#: The longest step, s; the most the nut may turn in one, rad; the longest run, s.
STEP_S = 1e-3
STEP_RAD = 0.04
LONGEST_S = 4.0
TURN = 2 * math.pi

#: Held: the nut has come to the pencil and the mug hangs still. Pencil: it has, and the mug still moves. Loose: a slack string.
Ending = Literal["held", "floor", "pencil", "loose", "time"]
#: The state: free string l, m; angle θ, rad; θ', rad/s; the mug's speed upwards u, m/s; its height over its start, m; what
#: the rubbing and the air have taken, J.
State = tuple[float, float, float, float, float, float, float]


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The mug's mass, g.
    mug_g: float = 300.0
    #: How far below level the nut's string points as it is let go, degrees: 0 is level, 90 hangs straight down.
    below_deg: float = 0.0
    #: The string between the pencil and the nut, m.
    string_m: float = 0.6
    #: The pencil's diameter, mm.
    rod_mm: float = 7.0
    #: The friction coefficient of string on pencil.
    mu: float = 0.34

    def __post_init__(self) -> None:
        _within("mug_g", self.mug_g, 100, 600)
        _within("below_deg", self.below_deg, 0, 90)
        _within("string_m", self.string_m, 0.3, 0.8)
        _within("rod_mm", self.rod_mm, 4, 20)
        _within("mu", self.mu, 0, 0.6)


@dataclass(frozen=True)
class Moment:
    """The two bodies ``t_s`` after the nut is let go."""

    t_s: float
    #: The free string, m; the angle it lies round the pencil, rad; how fast the nut goes round, rad/s.
    free_m: float
    angle_rad: float
    spin_rad_s: float
    #: How far the mug has sunk, m, and how fast it sinks, m/s.
    drop_m: float
    sink_m_s: float
    #: The nut's pull on the string, and the most weight the string holds with it, ``T₁·e^(μθ)``, N.
    nut_pull_n: float
    holds_n: float
    #: What the rubbing and the air have taken of the energy so far, J.
    heat_j: float
    air_j: float


@dataclass(frozen=True)
class Run:
    moments: tuple[Moment, ...]
    ending: Ending
    #: Where in ``moments`` the mug first came to rest; None if it never did.
    stop: int | None


def _pull(s: Setup, y: State, lift: float) -> float:
    """``T₁``, for the mug's acceleration ``lift``."""
    free, theta, spin, u = y[:4]
    v = math.hypot(u, free * spin)
    return NUT_KG * (free * spin * spin - lift - G * math.cos(theta)) - BODY_AIR * v * u


def _lift(s: Setup, y: State, way: int) -> float:
    """The mug's acceleration upwards while the string slips ``way`` (−1: the mug sinks, 1: it rises), or sticks (0)."""
    if way == 0:
        return 0.0
    mug = s.mug_g / 1000
    share = math.exp(-way * s.mu * y[1])
    return (share * _pull(s, y, 0.0) - mug * G - BODY_AIR * abs(y[3]) * y[3]) / (mug + share * NUT_KG)


def _slopes(s: Setup, y: State, way: int) -> State:
    free, theta, spin, u = y[:4]
    r = s.rod_mm / 2000
    v = math.hypot(u, free * spin)
    across = free * spin
    drag = BODY_AIR * v * across + STRING_AIR * abs(across) * across * free
    turning = (G * math.sin(theta) - 2 * u * spin + r * spin * spin - drag / NUT_KG) / free
    lift = _lift(s, y, way)
    pull = _pull(s, y, lift)
    heat = abs(pull * (math.exp(-way * s.mu * theta) - 1) * u)
    # The air's force times the way against it: across the string, along it, and the mug's.
    air = drag * across + BODY_AIR * v * u * u + BODY_AIR * abs(u) ** 3
    return (u - r * spin, spin, turning, lift, u, heat, air)


def _step(s: Setup, y: State, way: int, dt: float) -> State:
    def along(k: State, by: float) -> State:
        return tuple(a + by * b for a, b in zip(y, k, strict=True))  # type: ignore[return-value]

    k1 = _slopes(s, y, way)
    k2 = _slopes(s, along(k1, dt / 2), way)
    k3 = _slopes(s, along(k2, dt / 2), way)
    k4 = _slopes(s, along(k3, dt), way)
    mean: State = tuple((a + 2 * b + 2 * c + d) / 6 for a, b, c, d in zip(k1, k2, k3, k4, strict=True))  # type: ignore[assignment]
    return along(mean, dt)


def _way(s: Setup, y: State) -> int:
    """Which way the string slips from rest: not at all while the nut's pull and the friction hold the mug."""
    pull = _pull(s, y, 0.0)
    grip = math.exp(s.mu * y[1])
    weight = s.mug_g / 1000 * G
    if pull * grip < weight:
        return -1
    return 1 if pull / grip > weight else 0


def _moment(s: Setup, t: float, y: State, way: int) -> Moment:
    pull = _pull(s, y, _lift(s, y, way))
    return Moment(t, y[0], y[1], y[2], 0.0 - y[4], 0.0 - y[3], pull, pull * math.exp(s.mu * y[1]), y[5], y[6])


def _cut(s: Setup, y: State, after: State, way: int) -> tuple[float, bool]:
    """What share of the step to take: all of it, or as far as the nut's or the mug's end or the mug's standstill; and whether the
    mug then stands still."""
    share, still = 1.0, False
    if after[0] < NEAR_M:
        share = (y[0] - NEAR_M) / (y[0] - after[0])
    floor = -FLOOR_SHARE * s.string_m
    if after[4] < floor:
        share = min(share, (y[4] - floor) / (y[4] - after[4]))
    if y[3] * way > 0 and after[3] * way < 0:
        rest = y[3] / (y[3] - after[3])
        share, still = min(share, rest), rest <= share
    return share, still


def _ending(s: Setup, y: State, way: int, pull: float) -> Ending | None:
    """How the run ends here, or None if it goes on."""
    if y[0] <= NEAR_M + 1e-9:
        return "pencil" if way else "held"
    if -y[4] >= FLOOR_SHARE * s.string_m - 1e-9:
        return "floor"
    return "loose" if pull <= 0 or y[1] <= 0 else None


def run(s: Setup) -> Run:
    """The two let go, step by step, to the end."""
    y: State = (s.string_m, math.radians(90 + s.below_deg), 0.0, 0.0, 0.0, 0.0, 0.0)
    way = -1
    t = 0.0
    stop: int | None = None
    moments = [_moment(s, t, y, way)]
    ending: Ending | None = None
    while ending is None and t < LONGEST_S:
        dt = min(STEP_S, STEP_RAD / max(abs(y[2]), 1e-9), LONGEST_S - t)
        after = _step(s, y, way, dt)
        share, still = _cut(s, y, after, way)
        if share < 1:
            after = _step(s, y, way, share * dt)
        # At a standstill, all but the rounding: the string sticks, or slips the way it is pulled.
        if way == 0 or still or after[3] * way < 0:
            if way and stop is None:
                stop = len(moments)
            after = (*after[:3], 0.0, *after[4:])
            way = _way(s, after)
        y = after
        t += share * dt
        moments.append(_moment(s, t, y, way))
        ending = _ending(s, y, way, moments[-1].nut_pull_n)
    return Run(tuple(moments), ending or "time", stop)


def at(r: Run, t_s: float) -> Moment:
    """The moment ``t_s`` after the start, between two steps in proportion; before the start and after the end the nearest."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    times = [m.t_s for m in r.moments]
    k = bisect_right(times, t_s)
    if k == 0 or k == len(times):
        return r.moments[0 if k == 0 else -1]
    a, b = r.moments[k - 1], r.moments[k]
    part = (t_s - a.t_s) / (b.t_s - a.t_s)
    return Moment(*(v + (w - v) * part for v, w in zip(astuple(a), astuple(b), strict=True)))


@dataclass(frozen=True)
class Figures:
    ending: Ending
    #: How long the run is, s, and how often the string lies round the pencil at its end.
    end_s: float
    turns: float
    #: How deep the mug came, m.
    deepest_m: float
    #: When the mug first came to rest, s; None if it never did.
    stop_s: float | None
    #: From when on the string holds more than the mug weighs, so that the mug slows, s; None if it never does.
    brake_s: float | None
    #: The mug's weight, N.
    weight_n: float
    #: At the stop (without one, at the end): the nut's pull in multiples of its weight, by what the friction multiplies it, the
    #: turns round the pencil by then, how fast the nut flies, m/s.
    pull_weights: float
    grip: float
    stop_turns: float
    nut_m_s: float
    #: There too, J: what the mug's sinking gave; what the nut has, in motion and height; the mug's motion; the rubbing; the air.
    given_j: float
    nut_j: float
    mug_j: float
    heat_j: float
    air_j: float
    #: The turns with which the nut's mere weight would hold the mug; None without friction.
    alone_turns: float | None
    #: How long the mug would take to the floor if the nut only hung straight down, without air, s.
    plain_s: float


def figures(s: Setup, r: Run) -> Figures:
    """The page's numbers of the run ``r`` of ``s``."""
    last = r.moments[-1]
    then = last if r.stop is None else r.moments[r.stop]
    mug = s.mug_g / 1000
    floor = FLOOR_SHARE * s.string_m
    deepest = max(m.drop_m for m in r.moments)
    slowing = next((m.t_s for m in r.moments if m.holds_n >= mug * G), None)
    speed = math.hypot(then.sink_m_s, then.free_m * then.spin_rad_s)
    radius = s.rod_mm / 2000

    def height(free: float, angle: float) -> float:
        return radius * math.sin(angle) + free * math.cos(angle)

    risen = height(then.free_m, then.angle_rad) - height(s.string_m, math.radians(90 + s.below_deg))
    half = NUT_KG * math.exp(s.mu * math.pi)
    return Figures(
        ending=r.ending,
        end_s=last.t_s,
        turns=last.angle_rad / TURN,
        deepest_m=deepest,
        stop_s=None if r.stop is None else then.t_s,
        brake_s=slowing,
        pull_weights=then.nut_pull_n / (NUT_KG * G),
        grip=math.exp(s.mu * then.angle_rad),
        weight_n=mug * G,
        stop_turns=then.angle_rad / TURN,
        nut_m_s=speed,
        given_j=mug * G * then.drop_m,
        nut_j=NUT_KG * (speed**2 / 2 + G * risen),
        mug_j=mug * then.sink_m_s**2 / 2,
        heat_j=then.heat_j,
        air_j=then.air_j,
        alone_turns=math.log(mug / NUT_KG) / (TURN * s.mu) if s.mu > 0 else None,
        plain_s=math.sqrt(2 * floor * (mug + half) / (G * (mug - half))),
    )
