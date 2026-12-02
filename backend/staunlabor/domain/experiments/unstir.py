"""Unstirring: a drop of ink stirred into glycerine comes back when the stirring is turned back.

The exhibit is two upright glass cylinders, one inside the other, with
glycerine in the gap between them and a drop of ink in it. Turn the inner
cylinder four times and the drop is drawn out into a thin band wound round
the gap; turn it back four times and the drop is there again, nearly as it
was.

**The flow.** Between an inner cylinder of radius ``R₁`` turning at ``Ω`` and
an outer one of radius ``R₂`` at rest, a slow, thick liquid goes round in
circles at ``v(r) = A·r + B/r``, the circular Couette flow, with
``A = −Ω·R₁²/(R₂² − R₁²)`` and ``B = Ω·R₁²·R₂²/(R₂² − R₁²)``: the inner
wall's speed at ``R₁``, none at ``R₂``. A ring of liquid at ``r`` turns at
``v/r``, so while the cylinder turns by an angle ``α`` the ring turns by
``s(r)·α``, ``s(r) = R₁²·(R₂² − r²)/(r²·(R₂² − R₁²))`` (:func:`share`): all of
the turn at the inner wall, none at the outer. The share depends on ``r``
alone, not on how fast or when the cylinder turned. So every bit of ink stands
where the cylinder's angle says, and with the cylinder back where it started,
every bit is back where it started.

**Only while friction rules.** That is a Stokes flow's: the liquid's friction
outweighs its inertia, the Reynolds number ``Re = ρ·Ω·R₁·d/η`` (``d = R₂ − R₁``)
is small (:func:`reynolds`), and the flow follows the cylinder at once, within
the time friction takes to cross the gap, ``d²/ν`` (:func:`settle_s`). It
keeps no motion of its own, so it has nothing to unwind but what the cylinder
did. With glycerine and a turn in four seconds ``Re`` is 0.63 and ``d²/ν``
0.2 s. Water is 1400 times thinner: it coasts on when the hand stops, lags when
it starts, and past Taylor's number of 1708 (:func:`taylor`) its circles roll
up into Taylor's vortices, which carry ink across the gap. The engine computes
none of that: it is the slow flow's model only, and the page says so whenever
the liquid or the hand leaves it.

**Diffusion.** Ink is no fixed set of points: its molecules wander, in each
direction ``2·D·t`` in square on average, with ``D = k_B·T/(6π·η·a)``
(:func:`diffusivity_m2_s`, Stokes, Einstein and Sutherland), ``a`` the
molecule's radius, taken as 0.5 nm. In glycerine that is a few micrometres in
a minute, but a step across the gap changes the share of the turn a bit gets,
so on the way back it lands a little off: the drop returns a little blurred.

**How it is computed.** The drop is :attr:`Couette.particles` points filling a
disc in the middle of the gap, laid out on a sunflower's spiral, so it is
filled evenly without chance (:func:`start`). Each step (:func:`step`) turns
every point exactly by ``s(r)·Δα`` and then gives it a kick across and along
the gap, each uniform with variance ``2·D·Δt``, from the module's own seeded
generator (Mulberry32, 32-bit integer steps a browser computes alike), and a
point kicked through a wall bounces off it (:func:`reflect`). Uniform rather
than normal kicks: their sum over many steps is normal all the same, and the
arithmetic needs no logarithm or cosine, which a browser and Python may round
differently.

**What it leaves out.** The liquid's inertia, and with it all that water does
(the lag, the coasting, Taylor's vortices); the cylinders' ends, top and
bottom, where the flow is not the long cylinders' circles; the ink's weight
(slightly denser than glycerine, it sinks slowly); the drop's height: the
model is the gap seen from above.
"""

from __future__ import annotations

import math
from collections.abc import Iterable
from dataclasses import dataclass

#: Boltzmann's constant, J/K (exact since 2019).
K_B = 1.380649e-23
#: The room, 20 °C, in kelvin.
ROOM_K = 293.15
#: The ink's molecule as a sphere, its radius in m: a dye molecule about a
#: nanometre across (assumed; the page says so).
INK_RADIUS_M = 0.5e-9

#: Glycerine at 20 °C: 1.412 Pa·s and 1.261 g/cm³ (Wikipedia, "Glycerol").
GLYCERINE_PA_S = 1.412
GLYCERINE_KG_M3 = 1261.0
#: Water at 20 °C, 1.0016 mPa·s (Wikipedia, "Viscosity", after the CRC Handbook).
WATER_PA_S = 1.0016e-3
#: Honey at 20 °C is 2 to 10 Pa·s (the same table): the page's thick end.
HONEY_PA_S = 10.0
#: What the page's slider spans, Pa·s: water to honey.
THINNEST_PA_S = 1e-3
THICKEST_PA_S = 10.0

#: The exhibit's pace: a turn in four seconds.
PACE_RAD_S = 2 * math.pi / 4
#: Four turns forward, then four back.
TURNS = 4
#: The page's frame: sixty a second.
FRAME_S = 1 / 60
#: The longest step taken: the page's frame loop clamps a frame to 50 ms.
MOST_STEP_S = 0.05
#: The most points a drop is made of.
MOST_PARTICLES = 4000
#: Taylor's critical number for the narrow gap, the inner cylinder turning alone.
TAYLOR_CRITICAL = 1708.0

#: The sunflower's angle between one point and the next, π·(3 − √5).
GOLDEN_RAD = math.pi * (3 - math.sqrt(5))

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Couette:
    """The exhibit: the two cylinders, the liquid between them, the drop."""

    inner_m: float = 0.03
    outer_m: float = 0.045
    viscosity_pa_s: float = GLYCERINE_PA_S
    density_kg_m3: float = GLYCERINE_KG_M3
    #: The drop's radius; it sits in the middle of the gap.
    drop_m: float = 0.004
    particles: int = 800
    seed: int = 1960

    def __post_init__(self) -> None:
        if not 0.005 <= self.inner_m < self.outer_m <= 0.5:
            raise ValueError("the inner radius lies between 5 mm and 50 cm, inside the outer")
        if not 1e-4 <= self.viscosity_pa_s <= 100:
            raise ValueError("the liquid's viscosity lies between 0.1 mPa·s and 100 Pa·s")
        if not 500 <= self.density_kg_m3 <= 3000:
            raise ValueError("the liquid's density lies between 500 and 3000 kg/m³")
        if not 0 < self.drop_m < (self.outer_m - self.inner_m) / 2:
            raise ValueError("the drop fits in the gap")
        if not 1 <= self.particles <= MOST_PARTICLES:
            raise ValueError(f"a drop is 1 to {MOST_PARTICLES} points")
        if not 0 <= self.seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")


@dataclass(frozen=True)
class Ink:
    """The drop's points and how far the cylinder has turned."""

    #: Each point's distance from the axis, m.
    r_m: tuple[float, ...]
    #: Each point's angle round the axis, rad, counted on past a turn.
    theta: tuple[float, ...]
    #: How far the inner cylinder has turned since the drop was put in, rad.
    turned_rad: float
    #: How long the drop has been in, s.
    t_s: float
    #: The generator's state, for the next kick.
    state: int


@dataclass(frozen=True)
class Figures:
    """What the page states of an exhibit, at the exhibit's pace."""

    gap_m: float
    #: Where the drop's middle sits from the axis.
    middle_m: float
    #: The share of the cylinder's turn the drop's middle, inner and outer edge make.
    middle_share: float
    inner_share: float
    outer_share: float
    #: How many turns apart the drop's inner and outer edge are after four turns.
    spread_turns: float
    reynolds: float
    taylor: float
    settle_s: float
    diffusivity_m2_s: float
    #: How far the ink wanders in a minute, each way: √(2·D·60 s).
    minute_m: float


def _radius(c: Couette, r: float) -> None:
    if not c.inner_m <= r <= c.outer_m:
        raise ValueError("the place lies in the gap")


def gap_m(c: Couette) -> float:
    return c.outer_m - c.inner_m


def middle_m(c: Couette) -> float:
    """Where the drop sits: the middle of the gap."""
    return (c.inner_m + c.outer_m) / 2


def coefficients(c: Couette, rate: float) -> tuple[float, float]:
    """The Couette profile's ``A`` and ``B`` with the outer cylinder at rest:
    ``A = −Ω·R₁²/(R₂² − R₁²)``, ``B = Ω·R₁²·R₂²/(R₂² − R₁²)``."""
    inner2, outer2 = c.inner_m**2, c.outer_m**2
    return -rate * inner2 / (outer2 - inner2), rate * inner2 * outer2 / (outer2 - inner2)


def speed_m_s(c: Couette, rate: float, r: float) -> float:
    """The liquid's speed round the axis at ``r``: ``v = A·r + B/r``."""
    _radius(c, r)
    a, b = coefficients(c, rate)
    return a * r + b / r


def share(c: Couette, r: float) -> float:
    """The share of the cylinder's turn a ring of liquid at ``r`` makes:
    ``s(r) = R₁²·(R₂² − r²)/(r²·(R₂² − R₁²))``, ``v/(r·Ω)``."""
    inner2, outer2 = c.inner_m**2, c.outer_m**2
    return inner2 * (outer2 - r * r) / (r * r * (outer2 - inner2))


def kinematic_m2_s(c: Couette) -> float:
    """``ν = η/ρ``."""
    return c.viscosity_pa_s / c.density_kg_m3


def reynolds(c: Couette, rate: float) -> float:
    """``Re = ρ·Ω·R₁·d/η``: the inner wall's speed across the gap, inertia
    over friction."""
    return c.density_kg_m3 * abs(rate) * c.inner_m * gap_m(c) / c.viscosity_pa_s


def taylor(c: Couette, rate: float) -> float:
    """Taylor's number in the narrow gap's form, the outer cylinder at rest:
    ``Ta = 2·Ω²·R₁²·d³/((R₁ + R₂)·ν²)``; past 1708 Taylor's vortices set in."""
    nu = kinematic_m2_s(c)
    return 2 * rate * rate * c.inner_m**2 * gap_m(c) ** 3 / ((c.inner_m + c.outer_m) * nu * nu)


def settle_s(c: Couette) -> float:
    """``d²/ν``: how long friction takes to cross the gap, the time the flow
    needs to follow a change of the cylinder's rate."""
    return gap_m(c) ** 2 / kinematic_m2_s(c)


def diffusivity_m2_s(c: Couette) -> float:
    """The ink's ``D = k_B·T/(6π·η·a)``."""
    return K_B * ROOM_K / (6 * math.pi * c.viscosity_pa_s * INK_RADIUS_M)


def wander_m(c: Couette, t_s: float) -> float:
    """How far the ink wanders in ``t_s``, each way, root mean square: ``√(2·D·t)``."""
    if t_s < 0:
        raise ValueError("a time is not negative")
    return math.sqrt(2 * diffusivity_m2_s(c) * t_s)


def figures(c: Couette) -> Figures:
    middle = middle_m(c)
    inner_share = share(c, middle - c.drop_m)
    outer_share = share(c, middle + c.drop_m)
    return Figures(
        gap_m=gap_m(c),
        middle_m=middle,
        middle_share=share(c, middle),
        inner_share=inner_share,
        outer_share=outer_share,
        spread_turns=TURNS * (inner_share - outer_share),
        reynolds=reynolds(c, PACE_RAD_S),
        taylor=taylor(c, PACE_RAD_S),
        settle_s=settle_s(c),
        diffusivity_m2_s=diffusivity_m2_s(c),
        minute_m=wander_m(c, 60.0),
    )


def uniform(state: int) -> tuple[int, float]:
    """One Mulberry32 draw: the next state and a number in ``[0, 1)``."""
    state = (state + _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, ((t ^ (t >> 14)) & _MASK) / 4294967296


def reflect(r: float, inner: float, outer: float) -> float:
    """A point kicked through a wall, bounced back off it into the gap."""
    if r < inner:
        r = 2 * inner - r
    elif r > outer:
        r = 2 * outer - r
    return min(max(r, inner), outer)


def start(c: Couette) -> Ink:
    """The drop as put in: a disc in the middle of the gap, at angle 0, its
    points on a sunflower's spiral (point ``k`` at ``a·√((k + ½)/N)`` from the
    middle, turned ``k`` golden angles on)."""
    middle = middle_m(c)
    rs: list[float] = []
    thetas: list[float] = []
    for k in range(c.particles):
        rho = c.drop_m * math.sqrt((k + 0.5) / c.particles)
        phi = k * GOLDEN_RAD
        x = middle + rho * math.cos(phi)
        y = rho * math.sin(phi)
        rs.append(math.sqrt(x * x + y * y))
        thetas.append(math.atan2(y, x))
    return Ink(r_m=tuple(rs), theta=tuple(thetas), turned_rad=0.0, t_s=0.0, state=c.seed)


def step(c: Couette, ink: Ink, turn_rad: float, dt_s: float) -> Ink:
    """The cylinder turned by ``turn_rad`` over ``dt_s``: every point turned by
    its ring's share, then kicked by diffusion over ``dt_s`` (none when no
    time passes)."""
    if not 0 <= dt_s <= MOST_STEP_S:
        raise ValueError(f"a step lasts 0 to {MOST_STEP_S:g} s")
    thetas = [th + share(c, r) * turn_rad for r, th in zip(ink.r_m, ink.theta, strict=True)]
    rs = list(ink.r_m)
    state = ink.state
    if dt_s > 0:
        # Uniform on ±√3·σ has the variance σ² = 2·D·Δt.
        reach = math.sqrt(3 * 2 * diffusivity_m2_s(c) * dt_s)
        for i, r in enumerate(rs):
            state, u = uniform(state)
            state, w = uniform(state)
            across = r + reach * (2 * u - 1)
            along = reach * (2 * w - 1)
            rs[i] = reflect(math.sqrt(across * across + along * along), c.inner_m, c.outer_m)
            thetas[i] += math.atan2(along, across)
    return Ink(
        r_m=tuple(rs),
        theta=tuple(thetas),
        turned_rad=ink.turned_rad + turn_rad,
        t_s=ink.t_s + dt_s,
        state=state,
    )


def run(c: Couette, moves: Iterable[tuple[float, float]], ink: Ink | None = None) -> Ink:
    """The drop through ``moves``, each ``(turn, dt)`` a step, from ``ink`` or
    from the drop as put in."""
    now = start(c) if ink is None else ink
    for turn, dt in moves:
        now = step(c, now, turn, dt)
    return now


def cranked(turns: float, pace_rad_s: float = PACE_RAD_S, frame_s: float = FRAME_S) -> list[tuple[float, float]]:
    """The cylinder turned by ``turns`` (back where negative) at a steady pace,
    frame by frame: whole frames, and the rest in a last, shorter one."""
    if pace_rad_s <= 0 or not 0 < frame_s <= MOST_STEP_S:
        raise ValueError("a pace is positive and a frame 0 to 50 ms")
    total = turns * 2 * math.pi
    per = math.copysign(pace_rad_s * frame_s, total)
    whole = math.floor(abs(total) / abs(per))
    moves = [(per, frame_s)] * whole
    rest = total - whole * per
    if rest != 0:
        moves.append((rest, abs(rest) / pace_rad_s))
    return moves


def apart_m(a: Ink, b: Ink) -> float:
    """How far the points of two inks are from each other, root mean square:
    how far a drop is from where it was put in."""
    if len(a.r_m) != len(b.r_m):
        raise ValueError("two inks of the same drop")
    total = 0.0
    for r1, t1, r2, t2 in zip(a.r_m, a.theta, b.r_m, b.theta, strict=True):
        total += max(0.0, r1 * r1 + r2 * r2 - 2 * r1 * r2 * math.cos(t1 - t2))
    return math.sqrt(total / len(a.r_m))


def wandered_m(a: Ink, b: Ink) -> float:
    """How far the points have wandered, each way, root mean square: half the
    mean square distance, the ``2·D·t`` of one direction."""
    return apart_m(a, b) / math.sqrt(2)
