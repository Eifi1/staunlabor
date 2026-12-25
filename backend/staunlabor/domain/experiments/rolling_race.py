"""A ball, a cylinder, a ring and a can of soup race down a ramp (the page
``souprace``): which rolls down fastest, and what the soup inside has to do with it.

**The three solid ones** (:func:`solid_share`). Rolling without slipping, a body's
acceleration is the slope's pull over its mass and its turning inertia,
``a = F/(m + I/r²)`` (Wikipedia, "Rolling"), so ``a = g·sin α/(1 + β)`` with
``β = I/(m·r²)``: 2/5 for a solid ball, 1/2 for a solid cylinder, 1 for a thin
ring ("List of moments of inertia"). Mass and radius drop out. The part
``1/(1 + β)`` is called the *share* here: of the acceleration of a body that
slides without friction, and also of the energy of the drop that goes into moving on.

**The can** is the No. 1 Picnic can of R. B. Bankhead's "Soup Can Races" (ASEE
2013, paper 5979): 65 mm across, a side of 38.5 g, two lids of 6.25 g each, 296 g
of chicken broth. The side turns as a ring, the lids as discs. What is in it:

* ``free``: contents that never turn, Bankhead's assumption for the broth: only
  the steel's inertia counts;
* ``solid``: contents that turn with the can as a cylinder, his condensed tomato soup;
* ``liquid``: a liquid of kinematic viscosity ``ν`` that fills the can and is
  dragged round from the wall inwards.

**The liquid** follows Supekar and Panchagnula (arXiv 1408.6654): the liquid's
speed round the axis obeys ``∂u/∂t = ν·∂/∂r((1/r)·∂(r·u)/∂r)``, sticks to the wall,
and its friction there is what the can has to pull. They invert the Laplace
transform numerically; here its poles are worked out (derived). With ``m`` the
liquid's mass, ``M`` the whole can's, ``M' = M + I_steel/R²`` and ``κ = M'/(2m)``
the transform of the speed is ``F/(s²·(M' + 2m·I₂(q)/(q·I₁(q))))``,
``q² = s·R²/ν``; its poles are ``s = −k²·ν/R²`` with ``κ·k + J₂(k)/J₁(k) = 0``
(:func:`roots`), one in each ``(nπ, nπ + π/2)``, and

``v(t) = a_∞·t + C − Σ A_k·e^(−k²νt/R²)``,
``A_k = F·R²/(ν·m·k²·(1 + 4κ + κ²k²))``, ``C = F·m·R²/(48·ν·(M' + m/2)²)``.

It starts as the can with free contents and ends at ``a_∞ = F/(M' + m/2)``, the
acceleration of the same can frozen, whatever the viscosity: their terminal state.
The viscosity only sets how long that takes, some ``R²/ν``.

**What it leaves out.** That the flow breaks up: the paper finds it unstable
beyond a Reynolds number of about 5.6, which water passes almost at once, so a
real broth is dragged along sooner than here, between ``liquid`` and ``solid``. The lids
dragging on the liquid, an air bubble, rolling friction, air. Sliding: the ramp
is taken to grip; :func:`grip` says how much that needs.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from functools import lru_cache

#: Standard gravity, m/s².
G0 = 9.80665
#: ``I/(m·r²)`` of the three solid bodies.
BETAS = {"ball": 2 / 5, "cylinder": 1 / 2, "ring": 1.0}
#: Every racer, in the lanes' order.
RACERS = ("ball", "cylinder", "ring", "can")
CONTENTS = ("free", "liquid", "solid")
#: The place of the innermost bit of soup the page draws, as a part of the radius.
INNER = 0.3
#: How many poles the liquid's sums take.
POLES = 100
#: The bounds: the slope, degrees, the ramp, m, the viscosity, mm²/s.
ANGLE_DEG = (1.0, 30.0)
LENGTH_M = (0.5, 5.0)
VISCOSITY_MM2_S = (1.0, 100_000.0)


@dataclass(frozen=True)
class Setup:
    #: The ramp: its slope and its length.
    angle_deg: float = 10.0
    length_m: float = 2.0
    #: The radius of the ball, the cylinder and the ring; it changes nothing.
    size_m: float = 0.0325
    #: The can: its radius, its side, both lids together, what is in it.
    can_radius_m: float = 0.0325
    side_kg: float = 0.0385
    lids_kg: float = 0.0125
    soup_kg: float = 0.296
    contents: str = "liquid"
    viscosity_mm2_s: float = 1.0

    def __post_init__(self) -> None:
        def within(value: float, low: float, high: float) -> bool:
            return math.isfinite(value) and low <= value <= high

        if not within(self.angle_deg, *ANGLE_DEG):
            raise ValueError("the ramp is 1 to 30 degrees steep")
        if not within(self.length_m, *LENGTH_M):
            raise ValueError("the ramp is 0.5 to 5 m long")
        if not (within(self.size_m, 0.005, 0.2) and within(self.can_radius_m, 0.005, 0.2)):
            raise ValueError("the bodies have a radius of 5 mm to 20 cm")
        if not (within(self.side_kg, 0, 5) and within(self.lids_kg, 0, 5)):
            raise ValueError("the can's side and its lids weigh naught to 5 kg")
        if not within(self.soup_kg, 0.01, 5):
            raise ValueError("the can holds 10 g to 5 kg")
        if self.contents not in CONTENTS:
            raise ValueError(f"the contents are one of {', '.join(CONTENTS)}")
        if not within(self.viscosity_mm2_s, *VISCOSITY_MM2_S):
            raise ValueError("the viscosity is 1 to 100000 mm²/s")


def solid_share(beta: float) -> float:
    """``1/(1 + β)``: a rolling body's acceleration over ``g·sin α``."""
    if not (math.isfinite(beta) and beta >= 0):
        raise ValueError("I/(m·r²) is naught or more")
    return 1 / (1 + beta)


def pull(setup: Setup) -> float:
    """``g·sin α``: the acceleration of a body that slides without friction."""
    return G0 * math.sin(math.radians(setup.angle_deg))


def can_kg(setup: Setup) -> float:
    return setup.side_kg + setup.lids_kg + setup.soup_kg


def steel_inertia_kg(setup: Setup) -> float:
    """``I_steel/R²``: the side as a ring, the lids as discs."""
    return setup.side_kg + setup.lids_kg / 2


def start_share(setup: Setup) -> float:
    """``M/M'``: the can's share while its contents do not turn."""
    return can_kg(setup) / (can_kg(setup) + steel_inertia_kg(setup))


def end_share(setup: Setup) -> float:
    """``M/(M' + m/2)``: the can's share once its contents keep up with it."""
    return can_kg(setup) / (can_kg(setup) + steel_inertia_kg(setup) + setup.soup_kg / 2)


def _ratio(k: float) -> float:
    """``J₂(k)/J₁(k)`` by the recurrence ``J_(n+1)/J_n = 1/(2(n + 1)/k − J_(n+2)/J_(n+1))``, from far up."""
    ratio = 0.0
    for n in range(math.floor(k) + 40, 0, -1):
        ratio = 1 / (2 * (n + 1) / k - ratio)
    return ratio


@lru_cache(maxsize=256)
def roots(kappa: float) -> tuple[float, ...]:
    """The first :data:`POLES` roots of ``κ·k + J₂(k)/J₁(k) = 0``, each halved
    out of ``(nπ, nπ + π/2)``; for ``κ ≥ ½``, which every filled can has."""
    if not (math.isfinite(kappa) and kappa >= 0.5):
        raise ValueError("κ is a half or more")
    found = []
    for n in range(1, POLES + 1):
        low, high = n * math.pi, (n + 0.5) * math.pi
        while True:
            mid = 0.5 * (low + high)
            if mid <= low or mid >= high:
                break
            # J₁/J₂ falls through −1/(κk) once here and has no pole inside.
            if 1 / _ratio(mid) + 1 / (kappa * mid) > 0:
                low = mid
            else:
                high = mid
        found.append(low)
    return tuple(found)


@dataclass(frozen=True)
class _Drag:
    """The liquid's sums, ready: ``a_∞``, ``C``, ``R²/ν`` and each pole's ``k``, ``A_k`` and decay rate."""

    a_end: float
    lead: float
    spread_s: float
    poles: tuple[tuple[float, float, float], ...]


@lru_cache(maxsize=256)
def _drag(setup: Setup) -> _Drag:
    soup = setup.soup_kg
    heavy = can_kg(setup) + steel_inertia_kg(setup)
    force = can_kg(setup) * pull(setup)
    kappa = heavy / (2 * soup)
    spread = setup.can_radius_m**2 / (setup.viscosity_mm2_s * 1e-6)
    poles = tuple(
        (k, force * spread / (soup * k * k * (1 + 4 * kappa + (kappa * k) ** 2)), k * k / spread) for k in roots(kappa)
    )
    lead = force * soup * spread / (48 * (heavy + soup / 2) ** 2)
    return _Drag(force / (heavy + soup / 2), lead, spread, poles)


def _racer(who: str) -> None:
    if who not in RACERS:
        raise ValueError(f"a racer is one of {', '.join(RACERS)}")


def _time(t: float) -> None:
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time is naught or more")


def steady_share(setup: Setup, who: str) -> float | None:
    """The share where it stays the same all the way; ``None`` for a can of liquid."""
    _racer(who)
    if who != "can":
        return solid_share(BETAS[who])
    return {"free": start_share(setup), "liquid": None, "solid": end_share(setup)}[setup.contents]


def way_m(setup: Setup, who: str, t: float) -> float:
    """How far ``who`` has rolled ``t`` seconds after the start."""
    _time(t)
    share = steady_share(setup, who)
    if share is not None:
        return share * pull(setup) * t * t / 2
    d = _drag(setup)
    late = sum(a * -math.expm1(-rate * t) / rate for _, a, rate in d.poles)
    return max(0.0, d.a_end * t * t / 2 + d.lead * t - late)


def speed_m_s(setup: Setup, who: str, t: float) -> float:
    """How fast ``who`` rolls ``t`` seconds after the start."""
    _time(t)
    share = steady_share(setup, who)
    if share is not None:
        return share * pull(setup) * t
    d = _drag(setup)
    return max(0.0, d.a_end * t + d.lead - sum(a * math.exp(-rate * t) for _, a, rate in d.poles))


def share_now(setup: Setup, who: str, t: float) -> float:
    """The acceleration over ``g·sin α`` at ``t``."""
    _time(t)
    share = steady_share(setup, who)
    if share is not None:
        return share
    d = _drag(setup)
    return (d.a_end + sum(a * rate * math.exp(-rate * t) for _, a, rate in d.poles)) / pull(setup)


def finish_s(setup: Setup, who: str) -> float:
    """When ``who`` is at the foot: ``√(2L/a)``; for the liquid, halved between its first and its last share's."""
    share = steady_share(setup, who)
    if share is not None:
        return math.sqrt(2 * setup.length_m / (share * pull(setup)))
    low = math.sqrt(2 * setup.length_m / (start_share(setup) * pull(setup)))
    high = math.sqrt(2 * setup.length_m / (end_share(setup) * pull(setup)))
    while high - low > 1e-13 * high:
        mid = 0.5 * (low + high)
        if way_m(setup, who, mid) < setup.length_m:
            low = mid
        else:
            high = mid
    return 0.5 * (low + high)


def bessel_j1(x: float) -> float:
    """``J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ``, the midpoint rule in ``⌊x⌋ + 40`` points."""
    points = math.floor(x) + 40
    total = 0.0
    for j in range(points):
        tau = math.pi * (j + 0.5) / points
        total += math.cos(tau - x * math.sin(tau))
    return total / points


@lru_cache(maxsize=256)
def _shapes(kappa: float, at: float) -> tuple[float, ...]:
    """``J₁(k·ρ)/(ρ·J₁(k))`` of every pole: its liquid's turning at ``ρ = r/R``, over the wall's."""
    return tuple(bessel_j1(k * at) / (at * bessel_j1(k)) for k in roots(kappa))


def turned_part(setup: Setup, at: float, t: float) -> float:
    """How far the contents at ``at`` of the radius have turned in ``t``, as a part of the can's own turning."""
    _time(t)
    if not (math.isfinite(at) and 0.05 <= at <= 1):
        raise ValueError("a place in the soup is 0.05 to 1 of the radius")
    if setup.contents == "solid":
        return 1.0
    way = way_m(setup, "can", t)
    if setup.contents == "free" or way <= 0:
        return 0.0
    d = _drag(setup)
    heavy = can_kg(setup) + steel_inertia_kg(setup)
    shapes = _shapes(heavy / (2 * setup.soup_kg), at)
    late = sum(a * shape * -math.expm1(-rate * t) / rate for (_, a, rate), shape in zip(d.poles, shapes, strict=True))
    turned = d.a_end * t * t / 2 + (d.lead - d.a_end * d.spread_s * (1 - at * at) / 8) * t - late
    return min(1.0, max(0.0, turned / way))


def grip(setup: Setup, who: str) -> float:
    """``(1 − share)·tan α``: the friction coefficient ``who`` needs to roll and
    not slide; a can of liquid once its contents keep up, when it needs most."""
    share = steady_share(setup, who)
    return (1 - (end_share(setup) if share is None else share)) * math.tan(math.radians(setup.angle_deg))


def tie_mm2_s(setup: Setup, who: str) -> float | None:
    """The viscosity with which a can of liquid is down together with ``who``,
    halved in its logarithm; ``None`` where the can wins or loses with every liquid."""
    goal = finish_s(setup, who)

    def later(viscosity: float) -> bool:
        return finish_s(replace(setup, contents="liquid", viscosity_mm2_s=viscosity), "can") > goal

    low, high = VISCOSITY_MM2_S
    if later(low) or not later(high):
        return None
    for _ in range(50):
        mid = math.sqrt(low * high)
        if later(mid):
            high = mid
        else:
            low = mid
    return math.sqrt(low * high)


@dataclass(frozen=True)
class Finish:
    """One racer at the foot."""

    who: str
    #: At the foot: when, how fast, and the part of the drop's energy that is in moving on.
    time_s: float
    speed_m_s: float
    forward: float


@dataclass(frozen=True)
class Figures:
    #: Every racer, the quickest first; equal ones in the lanes' order.
    finishes: tuple[Finish, ...]
    #: The height of the ramp.
    drop_m: float
    #: The can's share as it starts, at the foot, and once its contents keep up.
    can_start: float
    can_foot: float
    can_end: float
    #: The friction coefficient the ramp needs so that none of the four slides.
    grip: float
    #: How far the soup near the middle has turned at the foot, as a part of the can's turning.
    inner_turned: float
    #: The viscosities with which the can is level with each of the others, in the lanes' order.
    ties: tuple[float | None, ...]


def figures(setup: Setup) -> Figures:
    """The page's numbers for one race."""
    drop = setup.length_m * math.sin(math.radians(setup.angle_deg))
    finishes = []
    for who in RACERS:
        time = finish_s(setup, who)
        speed = speed_m_s(setup, who, time)
        finishes.append(Finish(who, time, speed, speed * speed / (2 * G0 * drop)))
    return Figures(
        finishes=tuple(sorted(finishes, key=lambda f: f.time_s)),
        drop_m=drop,
        can_start=start_share(setup),
        can_foot=share_now(setup, "can", finish_s(setup, "can")),
        can_end=end_share(setup),
        grip=max(grip(setup, who) for who in RACERS),
        inner_turned=turned_part(setup, INNER, finish_s(setup, "can")),
        ties=tuple(tie_mm2_s(setup, who) for who in RACERS if who != "can"),
    )
