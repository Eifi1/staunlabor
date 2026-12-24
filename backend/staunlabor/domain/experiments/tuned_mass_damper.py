"""The ball in the tower (the page ``damper``): a tall house that sways in the
wind, and a heavy ball hung in its top that takes the swaying away.

**The model.** The tower's slowest swaying is one mass on one spring: the part
of the tower that sways, ``M``, its beat ``ω₁``, a little damping of its own
``ζ₁``. In it hangs the ball, ``m = µ·M``, on ropes of the length ``L``: a
pendulum, for small swings with the beat ``ω₂ = √(g/L)``, braked by pistons
(``ζ₂``, a drag in step with the speed). With ``x`` the tower's sway and ``r``
the ball's swing as seen in the tower,

    ``x'' + 2ζ₁ω₁·x' + ω₁²·x = ω₁²·s·sin φ + µ·(ω₂²·r + 2ζ₂ω₂·r')``
    ``r'' + 2ζ₂ω₂·r' + ω₂²·r = −x''``,  ``φ' = 2π/T_w``

where ``s`` is how far the wind's push would lean the tower if it stood still.
The steady swing is the 2 × 2 system solved in complex numbers
(:func:`answers`); the live one is stepped by Runge–Kutta (:func:`step`).

**The best tuning** (Den Hartog, Brock; the formulas from Štěpánek and Máca,
Acta Polytechnica CTU Proceedings 30, 2021, Table 1, and Habib, Detroux,
Viguié and Kerschen, arXiv:1604.03868, Eq. 1 and the example under Eq. 2).
Without damping of the tower's own, every curve of the sway against the wind's
beat goes through the same two points, whatever the pistons do. The ropes are
right where the two are equally high, ``f = ω₂/ω₁ = 1/(1 + µ)``, the pistons
where the curve is nearly level there, ``ζ₂ = √(3µ/(8·(1 + µ)))``. The points'
height ``√(1 + 2/µ)`` is derived here (no source read writes it down). These
are the fixed-point rules; Nishihara and Asami's exact optimum differs by less
than a thousandth for the balls of this page.

**The exhibit's tower** (:class:`Setup`) is modelled on Taipei 101 and is not
it. From sources: a swaying at 0.15 Hz (Chen, Wang and Huang, ESC2016-603), a
ball of 660 t, 0.24 % of the building (Jabin and Ghimire, STRUCTURE magazine,
January 2026). Assumed: 66,000 t that sway, near a quarter of the 275,000 t
the 0.24 % amount to, the share of a uniform mast that bends like a beam
clamped at its foot (its motion measured at the top); the tower's own damping of 1 %; a
wind that would lean the tower 1 cm; one simple pendulum's rope.

**What it leaves out.** Every faster swaying of the tower, and its twisting.
The wind as it is: gusts of every beat, for which :func:`gust_share` gives one
number (a push equally strong at every beat). Wide swings of the ball; the
real pistons' drag, which grows with the square of the speed; the stops. The
tower's softening in a storm, which lengthened its sway's time by up to 7 %
(ESC2016-603).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import Rhs, rk4

#: The tower: the beat of its slowest swaying, the mass that sways (assumed),
#: how far the wind's push would lean it if it stood still (assumed).
HOUSE_HZ = 0.15
HOUSE_T = 66_000.0
LEAN_CM = 1.0
#: The ball of Taipei 101, tonnes, and its share of the whole building.
BALL_T = 660.0
BUILDING_SHARE = 0.0024
#: The sliders' and the engine's ends.
MOST_BALL_T = 3300.0
LEAST_ROPE_M = 2.0
MOST_ROPE_M = 30.0
MOST_DAMPING = 0.6
MOST_OWN = 0.05
LEAST_WIND_S = 3.0
MOST_WIND_S = 15.0
#: The longest step of the live swing, seconds: some 600 a sway.
STEP_S = 0.01
#: The beats, as shares of the tower's, among which the worst is looked for.
SWEEP_FROM = 0.4
SWEEP_TO = 2.0
SWEEP_POINTS = 320
#: How far apart, each way, two sways are compared for the curve's slope.
SLOPE_STEP = 1e-5


@dataclass(frozen=True)
class Setup:
    #: m: the ball, tonnes; naught for a tower without one.
    ball_t: float = BALL_T
    #: L: the ropes, metres. The page's start is the best length, rounded.
    rope_m: float = 11.26
    #: ζ₂: the pistons' damping, as a share of the critical.
    damping: float = 0.06
    #: ζ₁: the tower's own.
    own: float = 0.01
    #: T_w: the wind pushes back and forth once in this time, seconds.
    wind_s: float = 1 / HOUSE_HZ

    def __post_init__(self) -> None:
        if not 0 <= self.ball_t <= MOST_BALL_T:
            raise ValueError(f"the ball weighs naught to {MOST_BALL_T:g} t")
        if not LEAST_ROPE_M <= self.rope_m <= MOST_ROPE_M:
            raise ValueError(f"the ropes are {LEAST_ROPE_M:g} to {MOST_ROPE_M:g} m long")
        if not 0 <= self.damping <= MOST_DAMPING:
            raise ValueError(f"the pistons' damping is naught to {MOST_DAMPING:g}")
        if not 0 <= self.own <= MOST_OWN:
            raise ValueError(f"the tower's own damping is naught to {MOST_OWN:g}")
        if not LEAST_WIND_S <= self.wind_s <= MOST_WIND_S:
            raise ValueError(f"the wind's beat is {LEAST_WIND_S:g} to {MOST_WIND_S:g} s")


def mass_ratio(s: Setup) -> float:
    """``µ = m/M``: the ball's share of the mass that sways."""
    return s.ball_t / HOUSE_T


def tuning(s: Setup) -> float:
    """``f = ω₂/ω₁``: the ball's beat over the tower's, ``ω₂ = √(g/L)``."""
    return math.sqrt(G / s.rope_m) / (2 * math.pi * HOUSE_HZ)


def rope_for(f: float) -> float:
    """``L = g/(f·ω₁)²``: the rope that gives the ball ``f`` times the tower's beat."""
    return G / (f * 2 * math.pi * HOUSE_HZ) ** 2


def best_tuning(mu: float) -> float:
    """``1/(1 + µ)``: both fixed points equally high."""
    return 1 / (1 + mu)


def best_damping(mu: float) -> float:
    """``√(3µ/(8·(1 + µ)))``: the curve nearly level at both."""
    return math.sqrt(3 * mu / (8 * (1 + mu)))


def fixed_points(mu: float, f: float) -> tuple[float, float]:
    """The two beats of the wind (as shares of the tower's) at which the pistons
    do not count, for a tower without damping of its own: where the sway without
    pistons and with a jammed ball are equal and opposite,
    ``(2 + µ)·g⁴ − 2·(1 + f²·(1 + µ))·g² + 2f² = 0``."""
    half = 1 + f * f * (1 + mu)
    root = math.sqrt(half * half - 2 * f * f * (2 + mu))
    return math.sqrt((half - root) / (2 + mu)), math.sqrt((half + root) / (2 + mu))


def answers(s: Setup, g: float) -> tuple[complex, complex] | None:
    """The tower's sway and the ball's place in space for a wind of ``g`` times
    the tower's beat, as multiples of the standing lean, with their lag behind
    the push; ``None`` where they would grow without end."""
    mu, f = mass_ratio(s), tuning(s)
    pull = complex(f * f, 2 * s.damping * f * g)
    ball = pull - g * g
    # A massless ball would still resonate: without one only the tower counts.
    if mu == 0:
        house = complex(1 - g * g, 2 * s.own * g)
        return None if house == 0 else (1 / house, 0j)
    whole = (complex(1 - g * g, 2 * s.own * g) + mu * pull) * ball - mu * pull * pull
    return None if whole == 0 else (ball / whole, pull / whole)


def sway(s: Setup, g: float) -> float | None:
    """How far the tower sways to one side at ``g`` times its beat, as a multiple
    of the standing lean; ``None`` without end."""
    both = answers(s, g)
    return None if both is None else abs(both[0])


def _bare(s: Setup) -> Setup:
    """The same tower and wind without the ball."""
    return Setup(ball_t=0.0, rope_m=s.rope_m, damping=s.damping, own=s.own, wind_s=s.wind_s)


def _candidates(s: Setup) -> list[float]:
    """The beats the worst one is looked for between: an even sweep, and where the
    tower would resonate with free pistons and with a jammed ball, whose peaks
    may be thinner than the sweep's step."""
    step = (SWEEP_TO - SWEEP_FROM) / SWEEP_POINTS
    beats = [SWEEP_FROM + i * step for i in range(SWEEP_POINTS + 1)]
    mu, f = mass_ratio(s), tuning(s)
    half = (1 + f * f * (1 + mu)) / 2
    root = math.sqrt(half * half - f * f)
    beats += [math.sqrt(half - root), math.sqrt(half + root), 1 / math.sqrt(1 + mu)]
    return sorted(g for g in beats if SWEEP_FROM <= g <= SWEEP_TO)


def worst(s: Setup) -> tuple[float, float] | None:
    """The wind's beat (as a share of the tower's) that sways the tower furthest,
    and how far; ``None`` where some beat would sway it without end."""
    if s.own == 0 and (s.ball_t == 0 or s.damping == 0):
        return None

    def at(g: float) -> float:
        return sway(s, g) or 0.0

    beats = _candidates(s)
    heights = [at(g) for g in beats]
    # A tuned ball leaves two peaks almost equally high: each is climbed, not only the one the sweep saw higher.
    highest = max(heights)
    peaks: list[tuple[float, float]] = []
    for i, height in enumerate(heights):
        around = heights[max(0, i - 1) : i + 2]
        if height < max(around) or height < 0.9 * highest:
            continue
        low, high = beats[max(0, i - 1)], beats[min(len(beats) - 1, i + 1)]
        # By the slope, not the height: at the top the heights agree to the last bit over a wide stretch.
        for _ in range(50):
            middle = (low + high) / 2
            if at(middle + SLOPE_STEP) > at(middle - SLOPE_STEP):
                low = middle
            else:
                high = middle
        g = (low + high) / 2
        peaks.append((g, at(g)))
    return max(peaks, key=lambda peak: peak[1])


def gust_share(s: Setup) -> float | None:
    """How far the tower sways in gusts, against the same tower without the ball:
    the root of the mean square for a push equally strong at every beat (white
    noise), in closed form (the integral of ``|H|²`` of a fourth-order system);
    ``None`` for a tower without damping of its own, which such gusts would
    sway without end."""
    if s.own == 0:
        return None
    mu, f = mass_ratio(s), tuning(s)
    if mu == 0:
        return 1.0
    c1, c2 = 2 * s.own, 2 * s.damping * f
    b0, b1 = f * f, c2
    a0 = f * f
    a1 = c2 + c1 * f * f
    a2 = 1 + f * f * (1 + mu) + c1 * c2
    a3 = c1 + c2 * (1 + mu)
    # With a₄ = 1, b₂ = 1 and b₃ = 0; over π, which the bare tower's 1/(2·ζ₁) leaves out too.
    top = -a0 * a1 - a0 * a3 * (b1 * b1 - 2 * b0) + b0 * b0 * (a1 - a2 * a3)
    square = top / (a0 * (a0 * a3 * a3 + a1 * a1 - a1 * a2 * a3))
    return math.sqrt(square * 2 * s.own)


@dataclass(frozen=True)
class DamperFigures:
    #: µ and f: the ball's share of the swaying mass, its beat over the tower's.
    mass_ratio: float
    tuning: float
    #: The ball's own time back and forth, s.
    ball_s: float
    #: The rope and the pistons that suit this ball best; None without a ball.
    best_rope_m: float | None
    best_damping: float | None
    #: The sway to one side at the wind's beat, cm, with the ball and without; None without end.
    house_cm: float | None
    bare_cm: float | None
    #: The ball's swing to one side as seen in the tower, cm, and how far it is behind the tower, degrees.
    swing_cm: float | None
    behind_deg: float | None
    #: The share of the wind's work the ball's pistons turn into heat.
    taken: float | None
    #: The furthest sway at any beat, cm, and that beat's time, s; None without end.
    worst_cm: float | None
    worst_s: float | None
    #: The sway in gusts against the tower without the ball.
    gusts: float | None


def figures(s: Setup) -> DamperFigures:
    """The page's numbers for the steady swing."""
    mu, f = mass_ratio(s), tuning(s)
    g = 1 / (HOUSE_HZ * s.wind_s)
    both, bare, peak = answers(s, g), sway(_bare(s), g), worst(s)
    swing = behind = taken = None
    if mu > 0 and both is not None:
        house, ball = both
        swing = abs(ball - house) * LEAN_CM
        # A tower stock-still has no swing to be behind (free pistons, the wind in the ball's beat).
        if abs(house) > 0:
            # The angle of ``(P − g²)/P``, P the pull: the same for tower and ball whatever else moves them.
            pull, push = f * f, 2 * s.damping * f * g
            behind = math.degrees(math.atan2(push, pull - g * g) - math.atan2(push, pull))
        pistons = mu * s.damping * f * abs(ball - house) ** 2
        lost = pistons + s.own * abs(house) ** 2
        taken = pistons / lost if lost > 0 else None
    return DamperFigures(
        mass_ratio=mu,
        tuning=f,
        ball_s=1 / (HOUSE_HZ * f),
        best_rope_m=rope_for(best_tuning(mu)) if mu > 0 else None,
        best_damping=best_damping(mu) if mu > 0 else None,
        house_cm=None if both is None else abs(both[0]) * LEAN_CM,
        bare_cm=None if bare is None else bare * LEAN_CM,
        swing_cm=swing,
        behind_deg=behind,
        taken=taken,
        worst_cm=None if peak is None else peak[1] * LEAN_CM,
        worst_s=None if peak is None else 1 / (HOUSE_HZ * peak[0]),
        gusts=gust_share(s),
    )


#: The live swing: the tower's sway and the ball's swing in it, cm; their
#: speeds, cm/s; the wind's phase, rad.
State = tuple[float, ...]
REST: State = (0.0, 0.0, 0.0, 0.0, 0.0)


def steady(s: Setup) -> State | None:
    """The settled swing at the moment the wind's push passes through naught;
    ``None`` where there is none to settle to."""
    both = answers(s, 1 / (HOUSE_HZ * s.wind_s))
    if both is None:
        return None
    house = both[0] * LEAN_CM
    swing = both[1] * LEAN_CM - house if s.ball_t > 0 else 0j
    wind = 2 * math.pi / s.wind_s
    # The push is the imaginary part of e^(iφ), and so is each answer to it.
    return house.imag, swing.imag, house.real * wind, swing.real * wind, 0.0


def rates(s: Setup) -> Rhs:
    """The two swings and the wind's phase as five first-order equations."""
    mu = mass_ratio(s)
    w1 = 2 * math.pi * HOUSE_HZ
    w2 = w1 * tuning(s)
    wind = 2 * math.pi / s.wind_s

    def rhs(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        x, r, vx, vr, phase = y
        pull = w2 * w2 * r + 2 * s.damping * w2 * vr
        ax = w1 * w1 * (LEAN_CM * math.sin(phase) - x) - 2 * s.own * w1 * vx + mu * pull
        # Without a ball nothing swings in the tower.
        return (vx, vr, ax, -pull - ax, wind) if mu > 0 else (vx, 0.0, ax, 0.0, wind)

    return rhs


def step(s: Setup, y: State, seconds: float) -> State:
    """``seconds`` on from ``y``, in even steps of at most ``STEP_S``."""
    if not 0 <= seconds <= 3600:
        raise ValueError("a run is naught to an hour long")
    n = math.ceil(seconds / STEP_S)
    rhs = rates(s)
    for _ in range(n):
        y = rk4(rhs, 0.0, y, seconds / n)
    return y
