"""The light weight holds up the heavy one (the page ``swingingmasses``): two weights on one string over two pulleys. The light one
is held out to the side and let go; it swings, and its swinging pulls the heavier one up again each time it has sunk.

**The model** is the swinging Atwood's machine of Wikipedia's article of that name (after N. B. Tufillaro, T. A. Abbott and
D. J. Griffiths, 1984): ``r`` is the string from the pulley to the light weight ``m``, ``θ`` its angle from straight down, ``M`` the
heavy weight, which only goes up and down.

``(M + m)·r̈ = m·r·θ̇² + m·g·cos θ − M·g``
``r·θ̈ = −2·ṙ·θ̇ − g·sin θ``

The string pulls on both with ``T = M·(g + r̈)``. That is ``M·m/(M + m)·(g·(1 + cos θ) + r·θ̇²)``, never below naught: the string stays
taut whatever the setting.

**The run** goes by the classical fourth-order steps, shorter the faster the light weight goes round. It ends where the light weight
is within 4 cm of its pulley's middle (a real one strikes it), where the heavy weight is 10 cm below its own, or after 15 seconds.

**The balance**: for each angle of release there is one ratio ``M/m`` for which the light weight swings to the mirror image of its start
and back on the same path; the page finds it as the ratio with which the heavy weight stands still as the light one passes the
lowest point (then the second half mirrors the first).

**Left out:** the pulleys' size and mass, the string's weight, and every loss. O. Pujol and others (Physica D 239, 1067, 2010;
arXiv:0912.5168) built the machine: their pulleys of 2.5 cm made the paths lopsided, and with the losses the light weight came ever
closer to its pulley.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import astuple, dataclass
from typing import Literal

G = 9.81
#: The light weight, g.
LIGHT_G = 100.0
#: Both sides of the string together, from pulley to weight, m.
ROPE_M = 1.2
#: How near the light weight comes to its pulley's middle, and the heavy one to its own, m.
NEAR_M = 0.04
TOP_M = 0.1
#: The longest step, s; the most the light weight may turn in one, rad; the longest run, s.
STEP_S = 2e-3
STEP_RAD = 0.02
LONGEST_S = 15.0
#: The heaviest ratio looked at for the balance, and how often the span is halved.
RATIO_MOST = 4.0
HALVINGS = 30

#: Pulley: the light weight has come to its pulley. Top: the heavy one has. Time: neither has, for as long as the page computes.
Ending = Literal["pulley", "top", "time"]
#: The state: string to the light weight r, m; ṙ, m/s; its angle θ, rad; θ̇, rad/s.
State = tuple[float, float, float, float]


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The heavy weight, g.
    heavy_g: float = 160.0
    #: How far from straight down the light weight is let go, degrees.
    angle_deg: float = 90.0
    #: The string from the pulley to the light weight at the start, m.
    string_m: float = 0.5

    def __post_init__(self) -> None:
        _within("heavy_g", self.heavy_g, 110, 400)
        _within("angle_deg", self.angle_deg, 0, 120)
        _within("string_m", self.string_m, 0.3, 0.7)


@dataclass(frozen=True)
class Moment:
    """The two weights ``t_s`` after the light one is let go."""

    t_s: float
    #: The string to the light weight, m, its angle from straight down, rad, and how fast it goes round, rad/s.
    string_m: float
    angle_rad: float
    spin_rad_s: float
    #: How fast the heavy weight sinks, m/s.
    sink_m_s: float
    #: The string's pull, in weights of the light one.
    pull: float


@dataclass(frozen=True)
class Run:
    moments: tuple[Moment, ...]
    ending: Ending


def _slopes(ratio: float, y: State) -> State:
    r, v, angle, spin = y
    out = (r * spin * spin + G * (math.cos(angle) - ratio)) / (ratio + 1)
    return v, out, spin, (-2 * v * spin - G * math.sin(angle)) / r


def _step(ratio: float, y: State, dt: float) -> State:
    def along(k: State, by: float) -> State:
        return tuple(a + by * b for a, b in zip(y, k, strict=True))  # type: ignore[return-value]

    k1 = _slopes(ratio, y)
    k2 = _slopes(ratio, along(k1, dt / 2))
    k3 = _slopes(ratio, along(k2, dt / 2))
    k4 = _slopes(ratio, along(k3, dt))
    mean: State = tuple((a + 2 * b + 2 * c + d) / 6 for a, b, c, d in zip(k1, k2, k3, k4, strict=True))  # type: ignore[assignment]
    return along(mean, dt)


def _moment(ratio: float, t: float, y: State) -> Moment:
    return Moment(t, y[0], y[2], y[3], 0.0 - y[1], ratio * (1 + _slopes(ratio, y)[1] / G))


def _longest_step(y: State) -> float:
    return min(STEP_S, STEP_RAD / max(abs(y[3]), 1e-9))


def run(s: Setup) -> Run:
    """The light weight let go, step by step, to the end; a pulley is met by a shortened last step."""
    ratio = s.heavy_g / LIGHT_G
    far = ROPE_M - TOP_M
    y: State = (s.string_m, 0.0, math.radians(s.angle_deg), 0.0)
    t = 0.0
    moments = [_moment(ratio, t, y)]
    ending: Ending = "time"
    while ending == "time" and t < LONGEST_S:
        dt = min(_longest_step(y), LONGEST_S - t)
        after = _step(ratio, y, dt)
        if after[0] <= NEAR_M or after[0] >= far:
            ending = "pulley" if after[0] <= NEAR_M else "top"
            goal = NEAR_M if ending == "pulley" else far
            dt *= (goal - y[0]) / (after[0] - y[0])
            after = _step(ratio, y, dt)
        y = after
        t += dt
        moments.append(_moment(ratio, t, y))
    return Run(tuple(moments), ending)


def at(r: Run, t_s: float) -> Moment:
    """The moment ``t_s`` after the start, between two steps in proportion; before the start and after the end the nearest."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    k = bisect_right([m.t_s for m in r.moments], t_s)
    if k == 0 or k == len(r.moments):
        return r.moments[0 if k == 0 else -1]
    a, b = r.moments[k - 1], r.moments[k]
    part = (t_s - a.t_s) / (b.t_s - a.t_s)
    return Moment(*(v + (w - v) * part for v, w in zip(astuple(a), astuple(b), strict=True)))


def _speed_below(ratio: float, angle: float) -> float:
    """``ṙ`` as the light weight, let go at ``angle`` on a string of 1 m, first passes the lowest point; if it comes to the pulley
    before, ``ṙ`` there, below naught."""
    y: State = (1.0, 0.0, angle, 0.0)
    while y[2] > 0:
        after = _step(ratio, y, _longest_step(y))
        if after[0] <= NEAR_M:
            return after[1]
        if after[2] <= 0:
            return y[1] + (after[1] - y[1]) * y[2] / (y[2] - after[2])
        y = after
    return y[1]


def balance(angle_deg: float) -> float:
    """The ratio of the weights for which the light one, let go at ``angle_deg``, swings to and fro on one path: above it the heavy
    weight still sinks as the light one passes the lowest point, below it it already rises. Straight down it is 1."""
    _within("angle_deg", angle_deg, 0, 120)
    if angle_deg == 0:
        return 1.0
    low, high = 1.0, RATIO_MOST
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _speed_below(middle, math.radians(angle_deg)) > 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@dataclass(frozen=True)
class Figures:
    #: How long the run is, s.
    end_s: float
    #: How far the heavy weight came below its start, and above it, m.
    deepest_m: float
    highest_m: float
    #: The string's strongest pull, and its mean from the release to the heavy weight's last standstill (without one, to the end), in
    #: weights of the light one.
    most_pull: float
    mean_pull: float
    #: How far the light weight is from its end at the pulley at the start, m, and how long the heavy one would take to pull it there if
    #: it only hung straight down, s.
    room_m: float
    hanging_s: float
    #: The heavy weight with which the light one, let go at this angle, would swing to and fro on one path, g.
    balance_g: float


def figures(s: Setup, r: Run) -> Figures:
    """The page's numbers of the run ``r`` of ``s``."""
    m = r.moments
    turns = [k for k in range(1, len(m)) if m[k - 1].sink_m_s * m[k].sink_m_s < 0]
    last = turns[-1] if turns else len(m) - 1
    total = sum((m[k].t_s - m[k - 1].t_s) * (m[k].pull + m[k - 1].pull) / 2 for k in range(1, last + 1))
    room = s.string_m - NEAR_M
    return Figures(
        end_s=m[-1].t_s,
        deepest_m=s.string_m - min(x.string_m for x in m),
        highest_m=max(x.string_m for x in m) - s.string_m,
        most_pull=max(x.pull for x in m),
        mean_pull=total / m[last].t_s,
        room_m=room,
        hanging_s=math.sqrt(2 * room * (s.heavy_g + LIGHT_G) / (G * (s.heavy_g - LIGHT_G))),
        balance_g=LIGHT_G * balance(s.angle_deg),
    )
