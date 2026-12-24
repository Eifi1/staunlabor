"""The hoop that does not fall (the page ``hulahoop``): a hoop rolling round a
body whose middle is swung in a small circle; what keeps it turning, and what
keeps it up.

Two questions, answered by two papers. **Round**: A. P. Seyranian and A. O.
Belyakov, *How to twirl a hula-hoop* (arXiv:1101.0072, Am. J. Phys. 79, 712), and
X. Zhu, O. Pomerenk and L. Ristroph, *Geometrically modulated contact forces
enable hula hoop levitation* (PNAS 122, e2411588121, 2025), take the hoop as a
thin ring that rolls round a circular body without slipping while the body's
middle runs on a circle of radius ``a`` with the beat ``ω``. With ``δ`` the angle
by which the hoop's middle leads the body's (naught when it lies straight
outwards), ``D = R − r`` and ``φ̇ = ω + δ̇`` the hoop's own turning::

    δ̈ = −a·ω²·sin δ/(2D) − c·N·r·sign(φ̇)/(2D²),   N = a·ω²·cos δ + D·φ̇²

``N`` is the body's push on a kilogram of the hoop, ``c`` the rolling resistance
(Zhu's equations 7 to 12, Seyranian's equation 5 with another friction). The
hoop is a pendulum in the turning body's frame: it falls into step or it does
not. **Up**: the push stands at right angles to the body's surface, so where the
body widens downwards at the slope ``β`` a part of it carries (Zhu's equations 1
and 2)::

    S = ω²·(a − r + R·cos β)·tan β/g

in units of the hoop's weight. ``S = 1`` is a level; it holds only where ``S``
falls on the way up (equations 3 and 24), which a waist gives and a cone does not.

**The friction's derivative.** Zhu's dissipation function ``D = c·F_N·|v|`` has a
normal force that itself depends on the speed; differentiated as a whole it gives
a drag of ``a + 3D`` where the friction law of their equation 10 has ``a + D``. With
their numbers that is 3.7° behind, their "≈ −4°", against 1.4° here. This engine
takes the friction law; :func:`lag` is the only figure it touches.

**This model's own**, in neither paper: the live run joins the two, taking the
push of the moment, ``ω²·a·cos δ + φ̇²·(R·cos β − r)``, for the lift, and lets the
hoop climb or sink at ``DRIFT·(S − 1)``. The papers say only which way it goes; the
speed is chosen for the eye and no figure rests on it. The body is a tailor's
dummy with assumed measures: a waist 11 cm in radius, hips 25 cm below it, Zhu's
hyperboloid with an asymptotic 25°.

Not modelled: a body that is not round, or that gives and answers (people can
steer), the friction that helps to carry, the hoop's thickness, the air, the
winding by which a real hoop climbs.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The dummy: the radius at the waist, how far the hips and the top are from it, m.
WAIST_M = 0.11
HIPS_M = 0.25
TOP_M = 0.15
#: The hourglass's asymptotic slope and the cone's slope, degrees.
HOURGLASS_DEG = 25.0
CONE_DEG = 14.0
#: The rolling resistance, Zhu's for rubber on a hard surface.
RESISTANCE = 0.01
#: How fast the hoop is drawn climbing or sinking, m/s for every weight too much or too little.
DRIFT = 0.15
#: Where a launched hoop is laid on, m from the waist.
START_M = -0.1
#: The bounds of a setup.
LEAST_BEAT = 0.5
MOST_BEAT = 3.0
LEAST_SWING_M = 0.01
MOST_SWING_M = 0.1
LEAST_HOOP_M = 0.6
MOST_HOOP_M = 1.2
MOST_LAUNCH = 2.0
#: The longest step of the live run, s: some 80 a turn at the fastest beat.
STEP_S = 0.004
MOST_RUN_S = 600.0
#: Halvings of an interval, more than a float's digits need.
HALVINGS = 80

#: What people chose for three hoops, across in m and beats a second: Balasubramaniam
#: and Turvey, Biol. Cybern. 90, 176 (2004), experiment 2, seven participants.
CHOSEN = ((0.804, 1.84), (0.75, 2.01), (0.704, 2.19))

Body = Literal["hourglass", "cone", "straight"]
#: δ, rad; φ̇, rad/s; the contact's height from the waist, m; the angle the body's middle
#: has gone round and the angle the hoop has rolled by, rad.
State = tuple[float, ...]
End = Literal["down", "up", "off"]


@dataclass(frozen=True)
class Setup:
    #: The hips' circles a second.
    beat_hz: float = 2.0
    #: a: the radius of that circle, m.
    swing_m: float = 0.03
    #: 2R: the hoop across, m.
    hoop_m: float = 0.8
    #: The hoop's turning when it is let go, as a share of the beat.
    launch: float = 1.0
    body: Body = "hourglass"

    def __post_init__(self) -> None:
        if not LEAST_BEAT <= self.beat_hz <= MOST_BEAT:
            raise ValueError(f"the hips make {LEAST_BEAT:g} to {MOST_BEAT:g} circles a second")
        if not LEAST_SWING_M <= self.swing_m <= MOST_SWING_M:
            raise ValueError(f"the hips' circle has a radius of {LEAST_SWING_M:g} to {MOST_SWING_M:g} m")
        if not LEAST_HOOP_M <= self.hoop_m <= MOST_HOOP_M:
            raise ValueError(f"the hoop is {LEAST_HOOP_M:g} to {MOST_HOOP_M:g} m across")
        if not 0 <= self.launch <= MOST_LAUNCH:
            raise ValueError(f"the hoop is launched at naught to {MOST_LAUNCH:g} times the beat")
        if self.body not in ("hourglass", "cone", "straight"):
            raise ValueError("the body is an hourglass, a cone or straight")


def omega(s: Setup) -> float:
    """The beat, rad/s."""
    return 2 * math.pi * s.beat_hz


def profile(body: Body, z: float) -> tuple[float, float]:
    """The body's radius at the height ``z`` and ``tan β``, how fast it widens
    downwards (Zhu's equations 25 and 27; their cone, cut off at the waist)."""
    if body == "straight":
        return WAIST_M, 0.0
    if body == "cone":
        slope = math.tan(math.radians(CONE_DEG))
        return WAIST_M - z * slope, slope
    slope = math.tan(math.radians(HOURGLASS_DEG))
    radius = math.hypot(WAIST_M, z * slope)
    return radius, -z * slope * slope / radius


def share(s: Setup, z: float) -> float:
    """``S = ω²·(a − r + R·cos β)·tan β/g``: how much of its weight the hoop is
    carried with at the height ``z``, in step with the hips."""
    radius, slope = profile(s.body, z)
    reach = s.swing_m - radius + s.hoop_m / 2 / math.hypot(1, slope)
    return omega(s) ** 2 * reach * slope / G


def firmness(s: Setup, z: float) -> float:
    """``K``: the hourglass's curvature over the one it needs at the height ``z``
    for the hoop to come back after a push (Zhu's equation 4); above one it does."""
    radius, slope = profile("hourglass", z)
    cos = 1 / math.hypot(1, slope)
    widest = math.tan(math.radians(HOURGLASS_DEG))
    curvature = (WAIST_M * widest) ** 2 / radius**3 * cos**3
    reach = s.swing_m - radius + s.hoop_m / 2 * cos**3
    # sin² β·cos β = tan² β·cos³ β: naught at the waist itself, where any curve is enough.
    needed = slope * slope * cos**3
    return math.inf if needed == 0 else curvature * reach / needed


def _strongest(s: Setup) -> float:
    """The height between hips and waist at which the hourglass carries most: the
    hips, unless ``K`` falls below one above them."""
    if firmness(s, -HIPS_M) > 1:
        return -HIPS_M
    low, high = -HIPS_M, 0.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if firmness(s, middle) > 1:
            high = middle
        else:
            low = middle
    return (low + high) / 2


def least_beat(s: Setup) -> float | None:
    """The slowest beat, 1/s, at which the hourglass carries the hoop anywhere."""
    if s.body != "hourglass":
        return None
    return s.beat_hz / math.sqrt(share(s, _strongest(s)))


def level(s: Setup) -> float | None:
    """The height at which the hourglass holds the hoop, m from the waist, or none."""
    if s.body != "hourglass":
        return None
    low, high = _strongest(s), 0.0
    if share(s, low) < 1:
        return None
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if share(s, middle) > 1:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def tipping(s: Setup) -> float | None:
    """The cone's one height, m from the waist, at which the push just carries the
    hoop: below it sinks, above it climbs; none if it is not on the body."""
    if s.body != "cone":
        return None
    slope = math.tan(math.radians(CONE_DEG))
    reach = G / (omega(s) ** 2 * slope)
    radius = s.swing_m + s.hoop_m / 2 / math.hypot(1, slope) - reach
    z = (WAIST_M - radius) / slope
    return z if -HIPS_M <= z <= TOP_M else None


def _tightness(s: Setup, z: float) -> float:
    """``√(a/(2D))``: the swing about being in step, in units of the beat."""
    return math.sqrt(s.swing_m / (2 * (s.hoop_m / 2 - profile(s.body, z)[0])))


def lag(s: Setup, z: float) -> float:
    """``δ`` in step, rad: the hoop trails by as much as makes good the rolling
    resistance, ``sin δ = −c·r·(a·cos δ + D)/(a·D)``."""
    radius = profile(s.body, z)[0]
    reach = s.hoop_m / 2 - radius
    # p·sin δ + q·cos δ = −1 with q/p the resistance's small share.
    p, q = s.swing_m / (RESISTANCE * radius), s.swing_m / reach
    return -math.asin(1 / math.hypot(p, q)) - math.atan2(q, p)


def wobble(s: Setup, y: State) -> float:
    """How far the hoop swings about being in step: the most its turning differs
    from the beat on that swing, as a share of the beat (resistance aside)."""
    most = 2 * _tightness(s, y[2]) * math.sin(y[0] / 2)
    return math.hypot(y[1] / omega(s) - 1, most)


@dataclass(frozen=True)
class HulaFigures:
    #: The height that holds and the cone's height that tips, m from the waist.
    level_m: float | None
    tipping_m: float | None
    #: The slowest beat that carries, 1/s.
    least_hz: float | None
    #: At the height that holds: the slope, °, and the push in the hoop's weights.
    slope_deg: float | None
    push: float | None
    #: At the height that holds, else where the hoop is laid on: how far the hoop trails
    #: in step, °, and how long one swing about it takes, s.
    lag_deg: float
    swing_s: float
    #: The slowest and the fastest launch near enough to be caught, shares of the beat,
    #: resistance aside.
    slowest: float
    fastest: float


def figures(s: Setup) -> HulaFigures:
    """The page's numbers for a setup."""
    held = level(s)
    slope = None if held is None else math.atan(profile(s.body, held)[1])
    z = START_M if held is None else held
    tight = _tightness(s, z)
    reach = 2 * _tightness(s, START_M)
    return HulaFigures(
        level_m=held,
        tipping_m=tipping(s),
        least_hz=least_beat(s),
        slope_deg=None if slope is None else math.degrees(slope),
        push=None if slope is None else 1 / math.sin(slope),
        lag_deg=math.degrees(lag(s, z)),
        swing_s=1 / (s.beat_hz * tight),
        slowest=max(0.0, 1 - reach),
        fastest=1 + reach,
    )


def launched(s: Setup) -> State:
    """The hoop let go: straight outwards, turning at the launch's share of the beat."""
    return (0.0, s.launch * omega(s), START_M, 0.0, 0.0)


def settled(s: Setup) -> State:
    """The hoop in step at the height that holds, or where it is laid on."""
    held = level(s)
    z = START_M if held is None else held
    return (lag(s, z), omega(s), z, 0.0, 0.0)


def ended(s: Setup, y: State) -> End | None:
    """How a run is over: off the hips, off the top, or the hoop lost the body."""
    delta, turning, z = y[:3]
    if z <= -HIPS_M:
        return "down"
    if z >= TOP_M:
        return "up"
    reach = s.hoop_m / 2 - profile(s.body, z)[0]
    pressed = s.swing_m * omega(s) ** 2 * math.cos(delta) + reach * turning * turning
    return "off" if pressed <= 0 else None


def step(s: Setup, y: State, seconds: float) -> State:
    """``seconds`` on from ``y``, in even steps of at most ``STEP_S``; a run that is over stays."""
    if not 0 <= seconds <= MOST_RUN_S:
        raise ValueError(f"a run is naught to {MOST_RUN_S:g} s long")
    beat = omega(s)
    drive = s.swing_m * beat * beat

    def rates(_t: float, y: State) -> State:
        delta, turning, z = y[:3]
        radius, slope = profile(s.body, z)
        reach = s.hoop_m / 2 - radius
        pressed = max(0.0, drive * math.cos(delta) + reach * turning * turning)
        way = (turning > 0) - (turning < 0)
        pull = -drive * math.sin(delta) / (2 * reach)
        drag = RESISTANCE * pressed * radius * way / (2 * reach * reach)
        push = drive * math.cos(delta) + (s.hoop_m / 2 / math.hypot(1, slope) - radius) * turning * turning
        return (turning - beat, pull - drag, DRIFT * (push * slope / G - 1), beat, turning * reach / (s.hoop_m / 2))

    n = math.ceil(seconds / STEP_S)
    for _ in range(n):
        if ended(s, y):
            break
        y = rk4(rates, 0.0, y, seconds / n)
    return y
