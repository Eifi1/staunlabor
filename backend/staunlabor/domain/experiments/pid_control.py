"""Three knobs hold the speed (the page ``autopilot``): a car's cruise control meets a hill, and three gains decide how it copes.

The car is the one of Åström and Murray's "Feedback Systems" (2nd edition, v3.1.5, §4.1): the engine's pull at the wheels against
rolling friction, the air and the hill, ``m·v′ = α·u·T(α·v) − m·g·C_r − ½·ρ·C_d·A·v² − m·g·sin θ``, in fourth gear, set to 20 m/s.
Its hill rises within a second and does not end. The controller is the textbook's too, ``u = u₀ + k_p·e + k_i·∫e dt + k_d·e′`` with
``e = 20 m/s − v`` and ``u₀`` the throttle that holds the speed on the level; the throttle ends at naught and at full
(:func:`drive`, Runge and Kutta in steps of :data:`STEP_S`).

**One thing is added.** In the book the engine follows the throttle at once, and it says that its model "is not valid for very rapid
changes of the throttle". Here the pull follows with a lag of the first order, ``τ·f′ = u − f``, as control papers model it (0.5 s in
W. B. Qin, arXiv:2206.12742); the page's start of 1 s is a slow engine, chosen so that the lag shows. With it the small deviations obey
``τλ³ + (1 + aτ + b·k_d)λ² + (a + b·k_p)λ + b·k_i = 0``, and by Routh and Hurwitz they die away as long as
``(1 + aτ + b·k_d)(a + b·k_p) > τ·b·k_i``: too much of the integral part swings, and the two others hold against it
(:class:`Figures`' ``edge_i``).

**Wind-up**: while the throttle is at its end the integral part goes on collecting. With ``capped`` the book's remedy is on, its
back-calculation with ``k_aw = 2`` (Example 11.6).

**Assumed**: the lag; that the controller lets go below 40 km/h, where a real one mostly cannot be used either (Wikipedia, "Cruise
control": "typically around 25 or 30 mph"). **Left out**: changing down, which a real car would do on the steep hill; the brakes; a
noisy speedometer, the reason why the derivative part is often left off; the further lags of a real car, with which too much of
the proportional part alone can swing without end as well.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The car of "Feedback Systems", §4.1: its mass, kg, gravity, m/s², rolling friction, the air's density, kg/m³, drag and front, m².
MASS_KG = 1600.0
GRAVITY = 9.8
ROLLING = 0.01
AIR_KG_M3 = 1.3
DRAG = 0.32
FRONT_M2 = 2.4
#: Its engine: the greatest torque, N·m, the speed at which it has it, rad/s, how fast the torque falls beside it; and fourth gear, 1/m.
TORQUE_NM = 190.0
BEST_RAD_S = 420.0
FALLS = 0.4
GEAR = 12.0
#: The speed that is set, m/s: 72 km/h.
SET_M_S = 20.0
#: Below this the controller lets go and the run ends, m/s: 40 km/h.
LEAST_M_S = 40 / 3.6
#: When the road begins to rise, s, and how long the slope takes to reach its full steepness.
FOOT_S = 5.0
BEND_S = 1.0
#: How fast the integral part is brought back while the throttle is at its end, 1/s: the book's k_aw.
UNWIND = 2.0
#: The run, s, its step, and every how many steps it is written down.
RUN_S = 60.0
STEP_S = 0.02
EVERY = 5
#: So near the set speed counts as holding it, km/h, and the run's last part, s, in which swinging is looked for.
NEAR_KMH = 1.0
TAIL_S = 30.0
#: So near reads as the set speed itself, km/h.
SAME_KMH = 0.05
#: What the sliders reach: the three gains as shares of full throttle, a m/s, a metre and a m/s²; the hill, degrees; the lag, s.
P = (0.0, 1.5)
I = (0.0, 0.5)  # noqa: E741
D = (0.0, 2.0)
SLOPE_DEG = (1.0, 6.0)
LAG_S = (0.1, 2.0)

_KMH = 3.6


@dataclass(frozen=True)
class Cruise:
    """The three gains, the hill, degrees, the engine's lag, s, and whether the integral part is held back at full throttle."""

    p: float = 0.2
    i: float = 0.0
    d: float = 0.0
    slope_deg: float = 4.0
    lag_s: float = 1.0
    capped: bool = False

    def __post_init__(self) -> None:
        for name, (low, high) in {"p": P, "i": I, "d": D, "slope_deg": SLOPE_DEG, "lag_s": LAG_S}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Sample:
    """A moment: the time, s, the speed, m/s, the way, m, what each part asks of the throttle, and the throttle itself."""

    t_s: float
    speed_m_s: float
    way_m: float
    p: float
    i: float
    d: float
    throttle: float


@dataclass(frozen=True)
class Figures:
    #: The throttle that holds the set speed on the level and on this hill, shares of full.
    level: float
    need: float
    #: What full throttle gives at the set speed, m/s² (b), and how fast a deviation would die away by itself there on the hill, 1/s (a).
    gain: float
    fade: float
    #: The integral gain from which on small swings grow, linearised at the set speed on the hill.
    edge_i: float
    #: How far the speed fell below the set one and rose above it, km/h, and by how much it was off at the end.
    below_kmh: float
    above_kmh: float
    end_kmh: float
    #: The furthest off in the run's last part, km/h: the least and the greatest.
    tail_kmh: tuple[float, float]
    #: How often in the whole run the speed got more than ``NEAR_KMH`` off on the other side than before, the first time counted: a dip
    #: made good too well is 2, only from 3 on does the speed go to and fro.
    sides: int
    #: From when on, counted from the hill's foot, the speed stays within ``NEAR_KMH`` to the run's end; none if it does not.
    back_s: float | None
    #: When the speed was first within ``SAME_KMH`` of the set one again, from the foot, s, and how long the controller asked for full throttle or more.
    regain_s: float | None
    full_s: float
    #: When the controller let go, from the foot, s.
    out_s: float | None


@dataclass(frozen=True)
class Drive:
    samples: tuple[Sample, ...]
    figures: Figures


def _torque(speed: float) -> float:
    """The engine's torque at full throttle, N·m."""
    return TORQUE_NM * (1 - FALLS * (GEAR * speed / BEST_RAD_S - 1) ** 2)


def _against(speed: float, slope: float) -> float:
    """What holds the car back, N: the wheels' rolling, the air, the hill (radians)."""
    return MASS_KG * GRAVITY * (ROLLING + math.sin(slope)) + AIR_KG_M3 * DRAG * FRONT_M2 * speed * speed / 2


def _need(speed: float, slope: float) -> float:
    """The throttle that keeps this speed on this slope."""
    return _against(speed, slope) / (GEAR * _torque(speed))


def _slope(cruise: Cruise, t_s: float) -> float:
    return math.radians(cruise.slope_deg) * min(1.0, max(0.0, (t_s - FOOT_S) / BEND_S))


#: The run's state: the speed, m/s, the pull as a share of full throttle's, the integral part, the way, m.
_State = tuple[float, float, float, float]


def _rates(cruise: Cruise, t_s: float, state: _State) -> tuple[_State, float]:
    """How the state changes, and what the controller asks of the throttle, which may be more than there is."""
    speed, pull, total, _ = state
    faster = (GEAR * pull * _torque(speed) - _against(speed, _slope(cruise, t_s))) / MASS_KG
    short = SET_M_S - speed
    asked = _need(SET_M_S, 0.0) + cruise.p * short + total - cruise.d * faster
    given = min(1.0, max(0.0, asked))
    # Without an integral part there is nothing to bring back.
    unwind = UNWIND * (given - asked) if cruise.capped and cruise.i > 0 else 0.0
    return (faster, (given - pull) / cruise.lag_s, cruise.i * short + unwind, speed), asked


def _ahead(state: _State, by: _State, h: float) -> _State:
    return (state[0] + h * by[0], state[1] + h * by[1], state[2] + h * by[2], state[3] + h * by[3])


def _stepped(cruise: Cruise, t_s: float, state: _State) -> _State:
    """One step of Runge and Kutta."""
    h = STEP_S
    a, _ = _rates(cruise, t_s, state)
    b, _ = _rates(cruise, t_s + h / 2, _ahead(state, a, h / 2))
    c, _ = _rates(cruise, t_s + h / 2, _ahead(state, b, h / 2))
    d, _ = _rates(cruise, t_s + h, _ahead(state, c, h))
    mean = (
        (a[0] + 2 * b[0] + 2 * c[0] + d[0]) / 6,
        (a[1] + 2 * b[1] + 2 * c[1] + d[1]) / 6,
        (a[2] + 2 * b[2] + 2 * c[2] + d[2]) / 6,
        (a[3] + 2 * b[3] + 2 * c[3] + d[3]) / 6,
    )
    return _ahead(state, mean, h)


@dataclass
class _Watch:
    """What is noted at every step of a run."""

    below: float = 0.0
    above: float = 0.0
    low: float = 0.0
    high: float = 0.0
    side: int = 0
    sides: int = 0
    far_s: float = 0.0
    regain_s: float | None = None
    full: int = 0

    def note(self, t_s: float, off_kmh: float, asked: float) -> None:
        self.below = max(self.below, -off_kmh)
        self.above = max(self.above, off_kmh)
        if t_s >= RUN_S - TAIL_S:
            self.low = min(self.low, off_kmh)
            self.high = max(self.high, off_kmh)
        if abs(off_kmh) > NEAR_KMH:
            self.far_s = t_s
            side = 1 if off_kmh > 0 else -1
            self.sides += side != self.side
            self.side = side
        # "Again": the car has first to be slower.
        if self.regain_s is None and self.below > 2 * SAME_KMH and off_kmh >= -SAME_KMH:
            self.regain_s = t_s - FOOT_S
        if asked >= 1:
            self.full += 1


def _sample(cruise: Cruise, t_s: float, state: _State) -> tuple[Sample, float]:
    rates, asked = _rates(cruise, t_s, state)
    short = SET_M_S - state[0]
    given = min(1.0, max(0.0, asked))
    return Sample(t_s, state[0], state[3], cruise.p * short, state[2], -cruise.d * rates[0], given), asked


def _edge(cruise: Cruise, fade: float, gain: float) -> float:
    """The integral gain at which small swings neither grow nor die away."""
    brake = 1 + fade * cruise.lag_s + gain * cruise.d
    return max(0.0, brake * (fade + gain * cruise.p) / (cruise.lag_s * gain))


def drive(cruise: Cruise) -> Drive:
    """The run up the hill, and the page's numbers."""
    level = _need(SET_M_S, 0.0)
    state: _State = (SET_M_S, level, 0.0, 0.0)
    watch = _Watch()
    samples = [_sample(cruise, 0.0, state)[0]]
    out: float | None = None
    for k in range(1, round(RUN_S / STEP_S) + 1):
        state = _stepped(cruise, (k - 1) * STEP_S, state)
        t_s = k * STEP_S
        now, asked = _sample(cruise, t_s, state)
        watch.note(t_s, _KMH * (state[0] - SET_M_S), asked)
        if state[0] < LEAST_M_S:
            out = t_s - FOOT_S
        if k % EVERY == 0 or out is not None:
            samples.append(now)
        if out is not None:
            break
    slope = math.radians(cruise.slope_deg)
    need = _need(SET_M_S, slope)
    gain = GEAR * _torque(SET_M_S) / MASS_KG
    steeper = 2 * FALLS * TORQUE_NM / BEST_RAD_S * (1 - GEAR * SET_M_S / BEST_RAD_S)
    fade = (AIR_KG_M3 * DRAG * FRONT_M2 * SET_M_S - need * GEAR**2 * steeper) / MASS_KG
    end = _KMH * (state[0] - SET_M_S)
    return Drive(
        samples=tuple(samples),
        figures=Figures(
            level=level,
            need=need,
            gain=gain,
            fade=fade,
            edge_i=_edge(cruise, fade, gain),
            below_kmh=watch.below,
            above_kmh=watch.above,
            end_kmh=end,
            tail_kmh=(watch.low, watch.high),
            sides=watch.sides,
            back_s=None if abs(end) > NEAR_KMH else max(0.0, watch.far_s - FOOT_S),
            regain_s=watch.regain_s,
            full_s=watch.full * STEP_S,
            out_s=out,
        ),
    )
