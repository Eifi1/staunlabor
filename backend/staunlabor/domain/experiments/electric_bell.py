"""The bell that switches itself off (the page ``doorbell``): an electromagnet pulls a springy arm towards a gong, and on
its way the arm opens the very contact that feeds the magnet.

The mechanism is Wikipedia's ("Electric bell", the interrupter bell): the magnet pulls the clapper over, "This opens a pair
of electrical contacts attached to the clapper arm, interrupting the current", the arm springs away, the contact closes,
and it begins again. That much does not yet explain why it goes **on**. Lord Rayleigh said what is missing (*The Theory of
Sound*, vol. I, 2nd ed. 1894, § 64, of Helmholtz's fork interrupter): if the force depended only on where the fork is, "the
work done in passing through any position would be undone on the return", and nothing would be left against friction. The
current has to lag, by its self-induction for one; then the magnet gives the arm more on the way in than it takes on the
way out.

**The model** (:class:`Bell`). The arm is a mass on a spring with a little friction, its place ``x`` counted from rest
towards the gong: ``m·ẍ = −k·x − b·ẋ + K·i²``. The contact is closed below ``CONTACT_MM`` and open above it. Closed, the
current grows as a coil lets it, ``i → U/R`` with the time constant ``L/R``; open, it is naught at once, and what the coil had
stored, ``½·L·i²``, goes into the spark. The magnet's pull grows with the square of the current (Wikipedia, "Electromagnet":
``F = B²·A/(2µ₀)``, and ``B`` as the current in a circuit with an air gap). At the gong the arm bounces with ``BOUNCE`` of its
speed.

Between two events every piece is linear, so the arm's motion is written down exactly (:func:`_glide`) and the events are
found by bisection: a scheme that noticed the opening a step late would itself be a lag, and would keep even the coil without
inductance ringing.

**Without inductance** the swings about the contact die away. The arm would flutter there ever faster and smaller; below
``HOVER_M_S`` the engine lets it stand, the contact half made: the state of rest German Wikipedia's "Wagnerscher Hammer"
describes for an interrupter without lag.

**Two lasting states.** With the page's bell and some 2.1 to 2.3 V an arm that already swings goes on opening the contact, while
one pressed from rest comes to a stop with the contact closed. :func:`figures` always starts from rest, so the page presses the
bell anew at every new setting.

**What it leaves out.** The pull's growing as the arm comes near, and the voltage the moving arm induces (the pull here
depends on the current alone); the contact's own leaf spring, which follows the arm and is a second lag in real bells; the
spark's duration, in which the current goes on for a moment, a third one; iron that stays magnetic; the arm's bending. All
the bell's numbers are chosen, not a maker's.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace
from itertools import pairwise

#: The arm with its clapper, kg; its friction as a share of the critical one.
MASS_KG = 0.01
DAMPING = 0.05
#: The coil's resistance, ohm, and its pull, N per A².
COIL_OHM = 8.0
PULL_N_A2 = 0.4
#: Where the contact opens, from rest towards the gong, mm.
CONTACT_MM = 1.0
#: The share of its speed the arm keeps at the gong.
BOUNCE = 0.5
#: Slower than this through the contact, m/s, a coil without inductance leaves the arm standing there.
HOVER_M_S = 0.002

#: The sliders' ranges: the battery, V, the spring, N/m, the inductance, mH, how far the gong is from rest, mm.
BATTERY_V = (1.0, 12.0)
SPRING_N_M = (30.0, 200.0)
INDUCTANCE_MH = (0.0, 100.0)
GONG_MM = (1.5, 8.0)

#: The stretch after which an event is looked for, s, and the longest run asked at once.
SCAN_S = 1e-4
MOST_RUN_S = 20.0
#: The figures: how long the bell runs in, and how long it is then watched, s.
RUN_IN_S = 4.0
WATCH_S = 1.0
#: At most so many openings are watched.
MOST_ROUNDS = 12
#: The least inductance that is not none, mH: with less, a round is over within a few of the looks above.
LEAST_MH = 1.0


@dataclass(frozen=True)
class Bell:
    #: U, k, L and the gong's distance from the arm at rest.
    battery_v: float = 6.0
    spring_n_m: float = 60.0
    inductance_mh: float = 40.0
    gong_mm: float = 3.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.battery_v, BATTERY_V, "the battery has {} to {} V"),
            (self.spring_n_m, SPRING_N_M, "the spring has {} to {} N/m"),
            (self.inductance_mh, INDUCTANCE_MH, "the coil has {} to {} mH"),
            (self.gong_mm, GONG_MM, "the gong is {} to {} mm away"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what.format(f"{low:g}", f"{high:g}"))
        if 0 < self.inductance_mh < LEAST_MH:
            raise ValueError(f"the coil has no inductance or at least {LEAST_MH:g} mH")


@dataclass(frozen=True)
class State:
    """Where the arm is, m, how fast, m/s, the current, A, whether the contact is closed, whether the arm stands fluttering at
    the contact; and what has been counted since the button was pressed."""

    x: float = 0.0
    v: float = 0.0
    i: float = 0.0
    closed: bool = True
    hovers: bool = False
    #: Seconds; contacts opened; strokes on the gong; the openings' stored energy, J, all of it in sparks.
    t: float = 0.0
    breaks: int = 0
    strikes: int = 0
    spark_j: float = 0.0
    #: When the contact last opened and the gong was last struck; naught before the first time.
    broke_t: float = 0.0
    struck_t: float = 0.0
    #: The magnet's work on the arm while it moves towards the gong, and away from it (naught or less), J.
    given_j: float = 0.0
    taken_j: float = 0.0


def current_a(bell: Bell) -> float:
    """``U/R``: the current the closed contact would end at."""
    return bell.battery_v / COIL_OHM


def lag_s(bell: Bell) -> float:
    """``τ = L/R``: the time in which the current comes to 63 % of its end."""
    return bell.inductance_mh / 1000 / COIL_OHM


def pull_n(state: State) -> float:
    """``K·i²``: the magnet's pull on the arm."""
    return PULL_N_A2 * state.i * state.i


def _glide(bell: Bell, s: State) -> Callable[[float], tuple[float, float, float]]:
    """The arm's place and speed and the current a time after ``s``, as long as nothing happens: the free swing about where
    the full pull would hold it, and the current's lag as two dying terms."""
    k, w2, g = bell.spring_n_m, bell.spring_n_m / MASS_KG, DAMPING * math.sqrt(bell.spring_n_m / MASS_KG)
    wd = math.sqrt(w2 - g * g)
    end = current_a(bell) if s.closed else 0.0
    rest = PULL_N_A2 * end * end / k
    lag = lag_s(bell)
    # Without inductance, and with the contact open, the current is at its end at once.
    short = 0.0 if lag == 0 or not s.closed else s.i - end
    rate = 1 / lag if short != 0 else 0.0
    one = PULL_N_A2 * 2 * end * short / MASS_KG / (rate * rate - 2 * g * rate + w2)
    two = PULL_N_A2 * short * short / MASS_KG / (4 * rate * rate - 4 * g * rate + w2)
    a = s.x - rest - one - two
    b = (s.v + rate * one + 2 * rate * two + g * a) / wd

    def at(t: float) -> tuple[float, float, float]:
        dies, cos, sin = math.exp(-g * t), math.cos(wd * t), math.sin(wd * t)
        e = math.exp(-rate * t)
        x = rest + one * e + two * e * e + dies * (a * cos + b * sin)
        v = -rate * one * e - 2 * rate * two * e * e + dies * ((b * wd - g * a) * cos - (a * wd + g * b) * sin)
        return x, v, end + short * e

    return at


def _worked(s: State, at: Callable[[float], tuple[float, float, float]], dt: float) -> State:
    """``s`` a time ``dt`` on, the magnet's work added up by Simpson's rule and put to the way the arm goes."""
    x, v, i = at(dt)
    if not s.closed:
        return replace(s, x=x, v=v, i=0.0, t=s.t + dt)
    (_, v0, i0), (_, v1, i1) = at(0.0), at(dt / 2)
    work = PULL_N_A2 * dt / 6 * (i0 * i0 * v0 + 4 * i1 * i1 * v1 + i * i * v)
    given, taken = s.given_j + max(0.0, work), s.taken_j + min(0.0, work)
    return replace(s, x=x, v=v, i=i, t=s.t + dt, given_j=given, taken_j=taken)


def _flutters(bell: Bell) -> bool:
    """Whether the arm can come to rest at the contact: no inductance, and a full pull stronger than the spring there."""
    return bell.inductance_mh == 0 and PULL_N_A2 * current_a(bell) ** 2 > bell.spring_n_m * CONTACT_MM / 1000


def _event(bell: Bell, s: State) -> State:
    """What happens at a boundary: the contact opens with its spark or closes, or the arm bounces off the gong."""
    if s.closed:
        if _flutters(bell) and s.v < HOVER_M_S:
            return replace(s, x=CONTACT_MM / 1000, v=0.0, hovers=True)
        spark = s.spark_j + bell.inductance_mh / 2000 * s.i * s.i
        return replace(s, x=CONTACT_MM / 1000, i=0.0, closed=False, breaks=s.breaks + 1, spark_j=spark, broke_t=s.t)
    if s.v > 0:
        return replace(s, x=bell.gong_mm / 1000, v=-BOUNCE * s.v, strikes=s.strikes + 1, struck_t=s.t)
    return replace(s, x=CONTACT_MM / 1000, closed=True)


def _step(bell: Bell, s: State, dt: float) -> tuple[State, float]:
    """On from ``s`` by ``dt`` or to the next event, whichever comes first; what is left of ``dt``."""
    if s.hovers and _flutters(bell):
        # On the average the current that pulls just as hard as the spring there.
        return replace(s, i=math.sqrt(bell.spring_n_m * CONTACT_MM / 1000 / PULL_N_A2), t=s.t + dt), 0.0
    if s.hovers:
        s = replace(s, hovers=False, i=0.0)
    at = _glide(bell, s)
    contact, gong = CONTACT_MM / 1000, bell.gong_mm / 1000

    def past(t: float) -> bool:
        x, v, _ = at(t)
        # The way through a boundary only: the arm leaves it on the right side of it by a rounding at most.
        return (x > contact and v > 0) if s.closed else ((x > gong and v > 0) or (x < contact and v < 0))

    if not past(dt):
        return _worked(s, at, dt), 0.0
    low, high = 0.0, dt
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (low, middle) if past(middle) else (middle, high)
    return _event(bell, _worked(s, at, high)), dt - high


def advance(bell: Bell, state: State, seconds: float) -> State:
    """The bell ``seconds`` on, the button held down."""
    if not (math.isfinite(seconds) and 0 <= seconds <= MOST_RUN_S):
        raise ValueError(f"a run is naught to {MOST_RUN_S:g} s")
    left = seconds
    while left > 1e-12:
        dt = min(SCAN_S, left)
        state, rest = _step(bell, state, dt)
        left -= dt - rest
    return state


def _rounds(bell: Bell) -> list[list[State]]:
    """The bell run in, then watched from one opening of the contact to the next, at most ``MOST_ROUNDS`` of them, each as the
    states from step to step; none where the contact opens no more."""
    state = advance(bell, State(), RUN_IN_S)
    until = state.t + WATCH_S
    rounds: list[list[State]] = []
    while state.t < until and not state.hovers and len(rounds) <= MOST_ROUNDS:
        after, _ = _step(bell, state, SCAN_S)
        if after.breaks > state.breaks:
            rounds.append([])
        if rounds:
            rounds[-1].append(after)
        state = after
    # The first entry of each round is its opening; the last round is cut off, and only its opening counts.
    return [[*this, following[0]] for this, following in pairwise(rounds)]


@dataclass(frozen=True)
class BellFigures:
    #: rings, hums (the arm swings and does not reach the gong), stands (fluttering at the contact), held (never opens it).
    outcome: str
    #: Strokes on the gong and openings of the contact a second; the arm's own swings a second without the magnet.
    strikes_hz: float
    breaks_hz: float
    own_hz: float
    #: How far towards the gong the arm comes, mm.
    reach_mm: float
    #: The magnet's work a round, mJ: on the way to the gong, on the way back (naught or less), and what remains.
    given_mj: float
    taken_mj: float
    gain_mj: float
    #: The energy in one spark, mJ; the current's end, A, and its lag, ms.
    spark_mj: float
    end_a: float
    lag_ms: float
    #: One round, from opening to opening: the arm's place, mm, and the magnet's pull, N. The area it goes round is the work
    #: that remains. Empty where the contact opens no more.
    loop: list[tuple[float, float]]


def figures(bell: Bell) -> BellFigures:
    """The page's numbers for ``bell`` once it has run in."""
    rounds = _rounds(bell)
    own = math.sqrt(bell.spring_n_m / MASS_KG * (1 - DAMPING**2)) / (2 * math.pi)
    if rounds:
        first, last = rounds[0][0], rounds[-1][-1]
        n, seconds = len(rounds), last.t - first.t
        strikes = (last.strikes - first.strikes) / seconds
        outcome, breaks = "rings" if strikes > 0 else "hums", n / seconds
        reach = max(s.x for states in rounds for s in states)
        given, taken = (last.given_j - first.given_j) / n, (last.taken_j - first.taken_j) / n
        spark = (last.spark_j - first.spark_j) / n
    else:
        still = advance(bell, State(), RUN_IN_S)
        strikes = breaks = given = taken = spark = 0.0
        outcome = "stands" if still.hovers else "held"
        reach = still.x
    return BellFigures(
        outcome=outcome,
        strikes_hz=strikes,
        breaks_hz=breaks,
        own_hz=own,
        reach_mm=1000 * reach,
        given_mj=1000 * given,
        taken_mj=1000 * taken,
        gain_mj=1000 * (given + taken),
        spark_mj=1000 * spark,
        end_a=current_a(bell),
        lag_ms=1000 * lag_s(bell),
        loop=[(1000 * s.x, pull_n(s)) for s in rounds[0]] if rounds else [],
    )


def trace(bell: Bell, seconds: float, points: int) -> list[tuple[float, float, float]]:
    """From the press on: seconds, the arm's place, mm, the current, A."""
    if not (math.isfinite(seconds) and 0 < seconds <= MOST_RUN_S and 1 <= points <= 2000):
        raise ValueError(f"a trace is up to {MOST_RUN_S:g} s in 1 to 2000 points")
    state = State()
    out = [(0.0, 0.0, 0.0)]
    for n in range(1, points + 1):
        state = advance(bell, state, seconds / points)
        out.append((n * seconds / points, 1000 * state.x, state.i))
    return out
