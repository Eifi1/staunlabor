"""The ballistic pendulum: a ball strikes a pendulum at rest, sticks in it or
bounces back off it, and the pendulum swings out; from how far, the ball's
speed, with no clock at all.

Benjamin Robins invented it to measure musket balls (*New Principles of
Gunnery*, 1742, Prop. VIII; read in the edition with Charles Hutton's notes,
London 1805, pp. 84–90, the scan at the Internet Archive). His pendulum was
iron faced with wood, 56 lb 3 oz, its centre of gravity 52 inches below the
axis, its centre of oscillation 62⅔ inches ("200 of its small swings were
performed in the time of 253 seconds"), the wood's centre, where the ball
struck, 66 inches; a ribbon fastened 71⅛ inches below the axis ran through a
clamp and was drawn out by the swing to the chord of its arc. A ball of 1/12 lb
drew it out 17¼ inches. The exhibit's twin is a box of sand on four rods: it
stays level as it swings, so every point of it moves on a circle of the rods'
length, and it swings as one point at that length (English Wikipedia's
"Ballistic pendulum": "Modern reproductions ... generally use a heavy weight
suspended by a very fine, lightweight arm"; Ackley's parallelogram linkage).

**The pendulum** (:class:`Pendulum`). Its mass ``M``, and from the axis down:
the point struck ``i``, the centre of gravity ``a``, the centre of oscillation
``o`` (its moment of inertia about the axis is ``I = M·a·o``, the "equivalent
length" ``ℓ = I/(M·a)`` of Wikipedia's "Pendulum (mechanics)"), the ribbon
``r``. The box of sand (:func:`box`) is all four at the rods' length.

**The hit** (:func:`hit`). Too short for the pendulum to move: the ball meets
the pendulum's mass as it resists at the point struck, ``M_s = M·a·o/i²``
(Robins' "compound ratio": "the pendulum will resist to the stroke in the same
manner, as if this last quantity of matter only (42 lb. ½ oz.) was concentrated
in that point"), the axis taking the rest of the push. With Newton's law of
restitution, ``e`` the ratio of the speeds of parting and of meeting (Wikipedia,
"Coefficient of restitution"), the point struck moves off at
``V = (1 + e)·m·v/(m + M_s)`` and the ball at ``v' = (m − e·M_s)·v/(m + M_s)``,
back where negative. ``e = 0``: the ball stays in the sand or the wood and
swings with it; ``e > 0``: it bounces off a hard face and flies away. A ball
that bounces back gives the pendulum its own momentum and then pushes off it
again: ``1 + e`` times the push of a ball that stays.

**The swing** (:func:`angle_deg`). After the hit only gravity acts:
``J·θ'' = −μ·g·sin θ`` with ``J = M·a·o (+ m·i²)`` and ``μ = M·a (+ m·i)``, the
ball's share counted while it stays; so ``θ'' = −ω₀²·sin θ``, ``ω₀² = g·μ/J``,
from ``θ = 0`` at the rate ``ω = V/i``. Its energy ``½Jω² = μg(1 − cos θ)``
gives the highest angle, ``sin(θ_max/2) = κ = ω/(2ω₀)``. The motion is exact,
DLMF §22.19 (eq. 22.19.3, for ``θ(0) = 0``): ``θ(t) = 2·am(ωt/2, 2ω₀/ω)``,
written for ``κ < 1`` as ``sin(θ/2) = κ·sn(ω₀t | κ²)`` and for ``κ > 1``, a
pendulum on rods going over the top, as ``θ = 2·am(κω₀t | 1/κ²)``; the period
``4K(κ²)/ω₀`` (Wikipedia's ``T = 4K(sin²(θ_max/2))·√(I/(mgr))``), a turn over
the top ``2K(1/κ²)/(κω₀)``. Jacobi's functions and ``K`` are the shared
pendulum's (``pendulum.py``, by the arithmetic-geometric mean).

**Back from the ribbon** (:func:`speed_from_chord`). The ribbon draws out the
chord ``c = 2r·sin(θ_max/2)``, so ``1 − cos θ_max = c²/(2r²)``, the versed
sine Robins took; with the ball in the pendulum the energy and the momentum
about the axis give ``v = (c/r)·√(g·μ·J)/(m·i)``. For the box,
``v = ((m + M)/m)·√(2gL(1 − cos θ))``, German Wikipedia's formula; Hutton's
rule for Robins' pendulum, ``v = 614.58·g·c·(p + b)/(b·i·r·n)`` with ``n`` its
small swings a minute, is the same with the ball counted at the centre of
gravity and the swings timed. Read as if the ball had stayed in, a ball that
bounced back reads ``1 + e`` times too fast for the box: Robins' warning that a
ball shattering on the iron, its pieces flying back, would not "ascertain the
velocity of the bullet".

**Energy** (:func:`figures`). Kept in the swing of a ball that stays: the
share ``m/(m + M_s)``, Robins' 1/505; turned into heat, ``(1 − e²)·M_s/(m + M_s)``
(Wikipedia's ``ΔT = −(1 − e²)·½·μ·u²``); the rest flies off with the ball.

**The exhibit's** (:func:`box`, :data:`START_BALL_KG`). A box of 1 kg with its
sand on rods of 1 m; a tennis ball of 57.7 g (the ITF's 56.0 to 59.4 g),
thrown at 15 m/s; off the hard face with ``e = 0.75`` (the ITF's drop test,
254 cm to 135–147 cm, gives 0.73 to 0.76): stuck in the sand the box swings to
15.0°, bounced back 26.4°, ``(1 + e)²`` = 3.06 times as high.

**What it leaves out.** The air's drag and the axis's friction: the swing goes
on undamped. The rods' mass and the box's tilt (the parallelogram keeps it
level). How long the hit takes, and any swing during it; the ball's spin and
any hit off the line through the axis; the sand or the wood the ball throws
up; a restitution that changes with the speed. Robins' pendulum's ``o`` is his
62⅔ inches; with today's gravity his 253 seconds give 62.60.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.pendulum import ellipk, jacobi

#: Robins' units: the inch and the avoirdupois pound (international, exact).
INCH_M = 0.0254
POUND_KG = 0.45359237

#: The engine's bounds: a pendulum's mass and lengths, a ball's mass and speed.
LEAST_PENDULUM_KG = 0.05
MOST_PENDULUM_KG = 200.0
LEAST_LENGTH_M = 0.05
MOST_LENGTH_M = 5.0
LEAST_BALL_KG = 1e-4
MOST_BALL_KG = 10.0
MOST_SPEED_M_S = 2000.0


@dataclass(frozen=True)
class Pendulum:
    #: M: the pendulum's mass, the box with its sand or Robins' iron and wood.
    mass_kg: float = 1.0
    #: i: from the axis to the point the ball strikes.
    impact_m: float = 1.0
    #: a: from the axis to the centre of gravity.
    gravity_m: float = 1.0
    #: o: from the axis to the centre of oscillation; I = M·a·o.
    oscillation_m: float = 1.0
    #: r: from the axis to where the ribbon is fastened.
    ribbon_m: float = 1.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.mass_kg) and LEAST_PENDULUM_KG <= self.mass_kg <= MOST_PENDULUM_KG):
            raise ValueError(f"a pendulum weighs {LEAST_PENDULUM_KG:g} to {MOST_PENDULUM_KG:g} kg")
        for length in (self.impact_m, self.gravity_m, self.oscillation_m, self.ribbon_m):
            if not (math.isfinite(length) and LEAST_LENGTH_M <= length <= MOST_LENGTH_M):
                raise ValueError(f"a pendulum's lengths are {LEAST_LENGTH_M:g} to {MOST_LENGTH_M:g} m")
        if self.oscillation_m < self.gravity_m:
            raise ValueError("the centre of oscillation is no nearer the axis than the centre of gravity")


@dataclass(frozen=True)
class Shot:
    #: m: the ball's mass.
    ball_kg: float = 0.0577
    #: v: its speed as it strikes.
    speed_m_s: float = 15.0
    #: e: naught, it stays in the pendulum; above, it bounces back off a hard face.
    restitution: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.ball_kg) and LEAST_BALL_KG <= self.ball_kg <= MOST_BALL_KG):
            raise ValueError(f"a ball weighs {LEAST_BALL_KG * 1000:g} g to {MOST_BALL_KG:g} kg")
        if not (math.isfinite(self.speed_m_s) and 0 <= self.speed_m_s <= MOST_SPEED_M_S):
            raise ValueError(f"a ball strikes at naught to {MOST_SPEED_M_S:g} m/s")
        if not (math.isfinite(self.restitution) and 0 <= self.restitution <= 1):
            raise ValueError("a restitution is naught to one")

    @property
    def stays(self) -> bool:
        """Whether the ball stays in the pendulum: a restitution of naught."""
        return self.restitution == 0


def box(mass_kg: float = 1.0, length_m: float = 1.0) -> Pendulum:
    """The box of sand on four rods of ``length_m``: it stays level, so it
    swings as one point at the rods' length, struck there, its ribbon there."""
    return Pendulum(mass_kg, length_m, length_m, length_m, length_m)


#: Robins' example (Prop. VIII): 56 lb 3 oz; the centre of gravity 52 in below
#: the axis, the centre of oscillation 62⅔ in, the wood's centre 66 in, the
#: ribbon 71⅛ in; his ball 1/12 lb, the ribbon drawn out 17¼ in.
ROBINS = Pendulum(
    mass_kg=(56 + 3 / 16) * POUND_KG,
    impact_m=66 * INCH_M,
    gravity_m=52 * INCH_M,
    oscillation_m=(62 + 2 / 3) * INCH_M,
    ribbon_m=(71 + 1 / 8) * INCH_M,
)
ROBINS_BALL_KG = POUND_KG / 12
ROBINS_CHORD_M = 17.25 * INCH_M

#: The exhibit's box and ball: 1 kg of box and sand on rods of 1 m, a tennis
#: ball of 57.7 g at 15 m/s; its hard face's restitution; the page's start.
START_MASS_KG = 1.0
START_LENGTH_M = 1.0
START_BALL_KG = 0.0577
START_SPEED_M_S = 15.0
HARD_RESTITUTION = 0.75
START_PENDULUM = "box"
START_FACE = "soft"


def struck_kg(p: Pendulum) -> float:
    """``M_s = M·a·o/i²``: the pendulum's mass as it resists a blow at the
    point struck (Robins' 42 lb ½ oz for his 56 lb 3 oz)."""
    return p.mass_kg * p.gravity_m * p.oscillation_m / p.impact_m**2


@dataclass(frozen=True)
class Hit:
    #: V: the point struck's speed just after the hit.
    point_m_s: float
    #: v': the ball's speed just after, back towards the thrower where negative.
    ball_m_s: float
    #: ω = V/i: the pendulum's rate just after.
    rate_rad_s: float


def hit(p: Pendulum, s: Shot) -> Hit:
    """``V = (1 + e)·m·v/(m + M_s)``, ``v' = (m − e·M_s)·v/(m + M_s)``: the ball
    and the pendulum's mass at the point struck, Newton's law of restitution."""
    m, ms, v, e = s.ball_kg, struck_kg(p), s.speed_m_s, s.restitution
    point = (1 + e) * m * v / (m + ms)
    return Hit(point_m_s=point, ball_m_s=(m - e * ms) * v / (m + ms), rate_rad_s=point / p.impact_m)


def moment_kg_m(p: Pendulum, s: Shot) -> float:
    """``μ = M·a (+ m·i)``: what gravity's pull on the swinging body turns
    with, the ball's share while it stays."""
    return p.mass_kg * p.gravity_m + (s.ball_kg * p.impact_m if s.stays else 0.0)


def inertia_kg_m2(p: Pendulum, s: Shot) -> float:
    """``J = M·a·o (+ m·i²)``: the swinging body's moment of inertia about the axis."""
    return p.mass_kg * p.gravity_m * p.oscillation_m + (s.ball_kg * p.impact_m**2 if s.stays else 0.0)


def small_rate(p: Pendulum, s: Shot) -> float:
    """``ω₀ = √(g·μ/J)``: the swinging body's small swings' angular frequency."""
    return math.sqrt(G * moment_kg_m(p, s) / inertia_kg_m2(p, s))


def modulus(p: Pendulum, s: Shot) -> float:
    """``κ = ω/(2ω₀) = sin(θ_max/2)``: below one it swings, above one it goes
    over the top."""
    return hit(p, s).rate_rad_s / (2 * small_rate(p, s))


def angle_deg(p: Pendulum, s: Shot, t: float) -> float:
    """``θ(t) = 2·am(ωt/2, 2ω₀/ω)`` (DLMF 22.19.3), ``t`` seconds after the hit,
    degrees, counted on through every turn over the top."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a time after the hit is naught or more")
    k, w0 = modulus(p, s), small_rate(p, s)
    if k == 0:
        return 0.0
    if k <= 1:
        # sin(θ/2) = κ·sn(ω₀t | κ²), the argument taken modulo the period 4K so
        # a minute in is as exact as a second; at κ = 1 sn is tanh.
        u = w0 * t if k == 1 else math.fmod(w0 * t, 4 * ellipk(k * k))
        sn, _, _ = jacobi(u, k * k)
        return math.degrees(2 * math.asin(max(-1.0, min(1.0, k * sn))))
    # Over the top: θ = 2·am(κω₀t | 1/κ²); am grows by π every 2K.
    half = 2 * ellipk(1 / (k * k))
    u = k * w0 * t
    turns = math.floor(u / half)
    sn, cn, _ = jacobi(u - turns * half, 1 / (k * k))
    return math.degrees(2 * (math.atan2(sn, cn) + turns * math.pi))


def period_s(p: Pendulum, s: Shot) -> float | None:
    """A whole swing, ``4K(κ²)/ω₀``; over the top a whole turn,
    ``2K(1/κ²)/(κω₀)``; ``None`` at ``κ = 1``, where it creeps up to the top
    for ever."""
    k, w0 = modulus(p, s), small_rate(p, s)
    if k < 1:
        return 4 * ellipk(k * k) / w0
    if k == 1:
        return None
    return 2 * ellipk(1 / (k * k)) / (k * w0)


def speed_from_chord(p: Pendulum, ball_kg: float, chord_m: float) -> float:
    """``v = (c/r)·√(g·μ·J)/(m·i)``: the ball's speed read from the ribbon, as
    if the ball stayed in the pendulum (``μ`` and ``J`` with it)."""
    if not (math.isfinite(chord_m) and 0 <= chord_m <= 2 * p.ribbon_m):
        raise ValueError("a ribbon is drawn out naught to twice its distance from the axis")
    s = Shot(ball_kg=ball_kg, speed_m_s=0.0)
    root = math.sqrt(G * moment_kg_m(p, s) * inertia_kg_m2(p, s))
    return chord_m / p.ribbon_m * root / (ball_kg * p.impact_m)


#: The speed of Robins' ball that draws his ribbon out 17¼ in: the page's start
#: for his pendulum, 510.0 m/s (1673 ft/s; Hutton's rule 1672, his note 1669).
ROBINS_SPEED_M_S = speed_from_chord(ROBINS, ROBINS_BALL_KG, ROBINS_CHORD_M)


@dataclass(frozen=True)
class BallisticFigures:
    #: M_s: the pendulum's mass at the point struck.
    struck_kg: float
    #: V and v' just after the hit (v' negative going back); ω.
    point_m_s: float
    ball_m_s: float
    rate_rad_s: float
    #: κ = sin(θ_max/2), and whether the pendulum goes over the top (κ > 1).
    modulus: float
    over: bool
    #: θ_max; the ribbon's chord; how high the point struck rises: None over the top.
    top_deg: float | None
    chord_m: float | None
    rise_m: float | None
    #: A swing (a turn over the top), None at κ = 1; the small swings' period.
    period_s: float | None
    small_period_s: float
    #: Shares of the ball's energy: in the swing, flying off with the ball, turned to heat.
    ball_j: float
    kept: float
    flown: float
    lost: float
    #: The speed read from the ribbon as if the ball stayed; None over the top.
    read_m_s: float | None
    #: How much higher the point struck rises than if the ball had stayed: κ²/κ₀².
    higher: float


def figures(p: Pendulum, s: Shot) -> BallisticFigures:
    """The page's numbers for ``s`` striking ``p``."""
    h, k = hit(p, s), modulus(p, s)
    swinging = 0.5 * inertia_kg_m2(p, s) * h.rate_rad_s**2
    flying = 0.0 if s.stays else 0.5 * s.ball_kg * h.ball_m_s**2
    ball = 0.5 * s.ball_kg * s.speed_m_s**2
    swings = k <= 1
    chord = 2 * p.ribbon_m * k if swings else None
    stuck = modulus(p, Shot(ball_kg=s.ball_kg, speed_m_s=s.speed_m_s))
    return BallisticFigures(
        struck_kg=struck_kg(p),
        point_m_s=h.point_m_s,
        ball_m_s=h.ball_m_s,
        rate_rad_s=h.rate_rad_s,
        modulus=k,
        over=not swings,
        top_deg=math.degrees(2 * math.asin(k)) if swings else None,
        chord_m=chord,
        rise_m=2 * p.impact_m * k * k if swings else None,
        period_s=period_s(p, s),
        small_period_s=2 * math.pi / small_rate(p, s),
        ball_j=ball,
        kept=swinging / ball if ball > 0 else 0.0,
        flown=flying / ball if ball > 0 else 0.0,
        # The balance, not the restitution's formula, which the tests hold it to; at e = 1
        # rounding may leave a few units of the last place below naught.
        lost=max(0.0, (ball - swinging - flying) / ball) if ball > 0 else 0.0,
        read_m_s=speed_from_chord(p, s.ball_kg, chord) if chord is not None else None,
        higher=(k / stuck) ** 2 if stuck > 0 else 1.0,
    )
