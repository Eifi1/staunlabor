"""The cat that turns as it falls (the page ``cat``): Kane and Scher's cat,
two equal cylinders joined at the waist that bend but never twist, turned over
in the air by sending the bend once round the body, its angular momentum naught
all the while.

A cat held upside down and let go lands on its feet, though nothing pushes it
and it starts without any spin. Marey photographed it at sixty pictures a
second (*Comptes rendus* 119, 714–717, 1894): the cat, its back first bent
down, straightens, bends the other way and twists; Guyou's note that follows
it says why it may, the sum of the areas "reste constamment nulle, bien que la
somme algébrique des rotations soit positive". Kane and Scher (*Int. J. Solids
Struct.* 5, 663–670, 1969; not read, behind the publisher's wall) gave the
model this module computes; it is read here from Montgomery's account
(*Gauge theory of the falling cat*, Fields Institute Communications 1,
193–218, 1993).

**The cat** (:class:`Fall`). Two identical solid cylinders, the front half and
the back half, each of half the cat's mass and length, joined where their axes
meet. Each has the moment ``A = ½·m·r²`` about its own axis and
``C = m·(3r² + h²)/12`` across it through its middle (Wikipedia's "List of
moments of inertia"), so a half ``λ`` times as long as thick has
``α = A/C = 6/(3 + 4λ²)``: Iwai's cylinders (*RIMS Kôkyûroku* 1692, 192–201,
2010), ``r = 1`` and ``h = 4``, give his ``α = 6/19``. The joint bends by ``δ``
(naught when the cat is straight; Montgomery's ``ψ = π − δ`` is the angle
between the two axes, each pointing out of the joint) in a direction that the
cat sends round its body. It does not twist: "Kane and Scher introduced the
no-twist constraint: ω₃,f = −ω₃,b", each half's spin about its own axis the
other's.

**Why it turns** (:func:`share`). With the angular momentum naught and the
centres of mass of both halves on the line through the cat's middle (they stay
there: only the joint moves off it), the bent cat can turn only about that line
(Montgomery: "the model cat can only rotate about the z-axis!"). While the bend
goes round the body by ``dρ``, it goes round in space by
``Γ(δ)·dρ`` the other way, with Montgomery's connection
``Γ = α·s/(c² + α·s²)``, ``s = cos(δ/2)``, ``c = sin(δ/2)`` (his eq. 11), and
the body turns by the rest, ``dχ = (1 − Γ)·dρ``. A whole round, the bend going
once round the body, turns the cat by ``360°·(1 − Γ)``: Montgomery's
"Rademaker–ter Braak meridians", whose turn ``2π·α·s/(c² + α·s²)`` is the same
turn counted the other way round, a full turn less. A half turn wants
``Γ = ½``, his ``ψ₀ = 2·sin⁻¹((α − √(1 − α + α²))/(α − 1))``; found here by
halving (:func:`flip_bend_deg`). For ``α = 1`` the connection is
``sin(ψ/2)·dθ`` and the turn is the solid angle of the cone each half sweeps,
``2π·(1 − cos(δ/2))``. How fast the bend goes round changes nothing of how far
the cat turns, only how long it takes.

**The round** (:func:`advance`). The page sends the bend once round in
``T`` seconds, from rest to rest, ``ρ = 2π·(u − sin(2πu)/(2π))`` with
``u = t/T`` (the page's own choice of a smooth start and stop). The turn is
stepped as two first-order equations, ``u' = 1/T`` and
``χ' = (1 − Γ(δ))·ρ'(u)``, by classical Runge–Kutta every millisecond, the step
split where the round ends, so a bend the reader changes in the middle of a
round is followed as it comes.

**Each half's angular momentum** (:func:`momentum`), about its own middle,
``C·(a × ȧ) + A·(ω·a)·a`` with ``a`` its axis: it lies along the bend, the
front half's one way and the back half's the other, ``C·tan(δ/2)·Γ·ρ'``; along
the cat's line each half's is naught by itself, its sweep round the cone and
its spin about its own axis cancelling.

**The fall** (:func:`land_s`). From rest, ``t = √(2h/g)`` (Wikipedia's
"Equations for a falling body"); Gerathewohl and Stallings (*J. Aviat. Med.*
28, 345–355, 1957) dropped their cats "from an altitude of about 20 inches",
0.32 s, and "the older ones turned upright immediately after release without
exception". The round starts at the release. The astronaut floats.

**The page's bodies.** The cat: 4 kg and 46 cm from head to tail's root
(Wikipedia's "Cat": "typically weigh 4–5 kg", "about 46 cm in head-to-body
length"), halves twice as long as thick (Iwai's). The astronaut: 75 kg and
1.75 m, halves three times as long as thick (assumed); Kane's work for NASA
applied the cat's turn to free-falling astronauts (NTRS 19700012125, its
abstract). A cat lands on its feet when it has turned within 30° of a half turn
(the page's own choice).

**What it leaves out.** The legs, the head and the tail: real cats pull their
front legs in and stretch the hind ones, turning the front half first (Marey;
Essén and Nordmark's "legs in—legs out", *Eur. J. Phys.* 39, 035004, 2018), and
twist the spine (Higurashi et al. 2026 measured its thoracic part twisting
freely); here the halves are equal, rigid and cannot twist. The air. How the
muscles make the bend go round, and how long a real cat takes: the round's time
is the reader's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

BODIES = ("cat", "astronaut")

#: The page's cat: its mass, kg, and its length from head to tail's root, m
#: (Wikipedia's "Cat"), each half twice as long as thick (Iwai's cylinders).
CAT_KG = 4.0
CAT_M = 0.46
CAT_SLENDER = 2.0
#: The astronaut (assumed): mass, kg, and height, m; halves three times as long as thick.
ASTRONAUT_KG = 75.0
ASTRONAUT_M = 1.75
ASTRONAUT_SLENDER = 3.0

#: Gerathewohl and Stallings' drop, "about 20 inches", m.
INCH_M = 0.0254
DROP_M = 20 * INCH_M

#: The page's start: the bend, °, and how long a round takes, s.
START_BEND_DEG = 60.0
START_ROUND_S = 0.3
#: Within this of a half turn, °, a landing cat is on its feet (the page's own choice).
FEET_DEG = 30.0

#: The step of the round, s, and the halvings that find the bend for a half turn.
STEP_S = 1e-3
HALVINGS = 60
#: A round's end this share of a step away counts as reached.
END_SLACK = 1e-9

#: The bounds the engine keeps.
LEAST_SLENDER = 0.25
MOST_SLENDER = 10.0
MOST_BEND_DEG = 170.0
LEAST_ROUND_S = 0.05
MOST_ROUND_S = 10.0
LEAST_DROP_M = 0.05
MOST_DROP_M = 10.0
#: The longest a single advance may reach, s.
MOST_S = 60.0

Vector = tuple[float, float, float]


@dataclass(frozen=True)
class Fall:
    #: The body: "cat" (falls) or "astronaut" (floats).
    body: str = "cat"
    #: λ: each half's length over its thickness.
    slender: float = CAT_SLENDER
    #: δ: the bend at the waist, ° (naught straight).
    bend_deg: float = START_BEND_DEG
    #: T: how long the bend takes to go once round the body, s.
    round_s: float = START_ROUND_S
    #: h: the drop from the hand to the floor, m (the astronaut's is not used).
    drop_m: float = DROP_M

    def __post_init__(self) -> None:
        if self.body not in BODIES:
            raise ValueError(f"the body is one of {', '.join(BODIES)}")
        if not (math.isfinite(self.slender) and LEAST_SLENDER <= self.slender <= MOST_SLENDER):
            raise ValueError(f"a half is {LEAST_SLENDER:g} to {MOST_SLENDER:g} times as long as thick")
        if not (math.isfinite(self.bend_deg) and 0 <= self.bend_deg <= MOST_BEND_DEG):
            raise ValueError(f"the bend is naught to {MOST_BEND_DEG:g}°")
        if not (math.isfinite(self.round_s) and LEAST_ROUND_S <= self.round_s <= MOST_ROUND_S):
            raise ValueError(f"a round takes {LEAST_ROUND_S:g} to {MOST_ROUND_S:g} s")
        if not (math.isfinite(self.drop_m) and LEAST_DROP_M <= self.drop_m <= MOST_DROP_M):
            raise ValueError(f"the drop is {LEAST_DROP_M:g} to {MOST_DROP_M:g} m")


@dataclass(frozen=True)
class State:
    #: Time since the release, s.
    t_s: float = 0.0
    #: u: the share of the round done, naught to one.
    phase: float = 0.0
    #: χ: how far the body has turned, rad.
    turn_rad: float = 0.0


def _check_state(s: State) -> None:
    if not (math.isfinite(s.t_s) and 0 <= s.t_s <= MOST_S):
        raise ValueError(f"a moment is naught to {MOST_S:g} s after the release")
    if not (math.isfinite(s.phase) and 0 <= s.phase <= 1):
        raise ValueError("the round's share is naught to one")
    if not math.isfinite(s.turn_rad):
        raise ValueError("the turn is a finite angle")


def mass_kg(fall: Fall) -> float:
    """The whole body's mass, kg."""
    return CAT_KG if fall.body == "cat" else ASTRONAUT_KG


def length_m(fall: Fall) -> float:
    """The whole body's length, m: twice a half's."""
    return CAT_M if fall.body == "cat" else ASTRONAUT_M


def weightless(fall: Fall) -> bool:
    """The astronaut floats; the cat falls."""
    return fall.body == "astronaut"


def alpha(slender: float) -> float:
    """``α = A/C = 6/(3 + 4λ²)``: a solid cylinder's moment about its axis over
    its moment across it, for one ``λ`` times as long as thick."""
    if not (math.isfinite(slender) and LEAST_SLENDER <= slender <= MOST_SLENDER):
        raise ValueError(f"a half is {LEAST_SLENDER:g} to {MOST_SLENDER:g} times as long as thick")
    return 6 / (3 + 4 * slender * slender)


def inertias(fall: Fall) -> tuple[float, float]:
    """``A = ½·m·r²`` and ``C = m·(3r² + h²)/12``: one half's moments about
    its own axis and across it through its middle, kg·m²."""
    m, h = mass_kg(fall) / 2, length_m(fall) / 2
    r = h / (2 * fall.slender)
    return m * r * r / 2, m * (3 * r * r + h * h) / 12


def share(alpha_: float, bend_deg: float) -> float:
    """``Γ = α·s/(c² + α·s²)``, ``s = cos(δ/2)``, ``c = sin(δ/2)``: how far
    the bend goes round in space while it goes once round the body, as a share
    (Montgomery's connection); one for a straight cat, naught folded double."""
    if not (math.isfinite(alpha_) and 0 < alpha_ <= 2):
        raise ValueError("α is above naught and at most 2")
    if not (math.isfinite(bend_deg) and 0 <= bend_deg <= 180):
        raise ValueError("the bend is naught to 180°")
    half = math.radians(bend_deg) / 2
    s, c = math.cos(half), math.sin(half)
    return alpha_ * s / (c * c + alpha_ * s * s)


def turn_per_round_deg(fall: Fall) -> float:
    """``360°·(1 − Γ)``: how far one round of the bend turns the body."""
    return 360 * (1 - share(alpha(fall.slender), fall.bend_deg))


def flip_bend_deg(slender: float) -> float:
    """The bend at which one round turns the body by exactly half a turn,
    ``Γ = ½``, found by halving: ``Γ`` falls from one to naught as the bend
    goes from straight to folded double."""
    a = alpha(slender)
    lo, hi = 0.0, 180.0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if share(a, mid) > 0.5:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def round_angle(phase: float) -> float:
    """``ρ = 2π·(u − sin(2πu)/(2π))``: how far the bend has gone round the
    body, rad, a share ``u`` into the round, from rest to rest."""
    if not (math.isfinite(phase) and 0 <= phase <= 1):
        raise ValueError("the round's share is naught to one")
    return 2 * math.pi * phase - math.sin(2 * math.pi * phase)


def round_rate(phase: float, round_s: float) -> float:
    """``ρ' = 2π·(1 − cos(2πu))/T``: how fast the bend goes round the body, rad/s."""
    if not (math.isfinite(phase) and 0 <= phase <= 1):
        raise ValueError("the round's share is naught to one")
    if phase >= 1:
        return 0.0
    return 2 * math.pi * (1 - math.cos(2 * math.pi * phase)) / round_s


def _rhs(fall: Fall):
    gap = 1 - share(alpha(fall.slender), fall.bend_deg)

    def f(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        u = min(max(y[0], 0.0), 1.0)
        return (1 / fall.round_s, gap * round_rate(u, fall.round_s))

    return f


def _step(fall: Fall, s: State, h: float) -> State:
    """One step of ``h``, split where the round ends: past it nothing turns."""
    if s.phase >= 1:
        return State(t_s=s.t_s + h, phase=1.0, turn_rad=s.turn_rad)
    left = (1 - s.phase) * fall.round_s
    # A round's end within a billionth of a step counts as reached: the shares
    # summed step by step miss one by the last bits, and the round would end a
    # step late.
    if h >= left - END_SLACK * STEP_S:
        _, turn = rk4(_rhs(fall), s.t_s, (s.phase, s.turn_rad), left)
        return State(t_s=s.t_s + h, phase=1.0, turn_rad=turn)
    phase, turn = rk4(_rhs(fall), s.t_s, (s.phase, s.turn_rad), h)
    return State(t_s=s.t_s + h, phase=min(phase, 1.0), turn_rad=turn)


def advance(fall: Fall, s: State, dt: float) -> State:
    """The state ``dt`` seconds on: Runge–Kutta in equal steps of at most
    :data:`STEP_S`, each split where the round ends."""
    _check_state(s)
    if not (math.isfinite(dt) and dt >= 0 and s.t_s + dt <= MOST_S):
        raise ValueError(f"a step goes forward, to at most {MOST_S:g} s after the release")
    n = max(1, math.ceil(dt / STEP_S - 1e-9))
    h = dt / n
    out = s
    for _ in range(n):
        out = _step(fall, out, h)
    return out


def _bend_dir(beta: float) -> Vector:
    """``n(β)``: the bend's direction round the cat's line, ``β`` from up."""
    return (0.0, -math.sin(beta), math.cos(beta))


@dataclass(frozen=True)
class Pose:
    #: The joint, the halves' middles, their axes out of the joint and their
    #: legs (the belly's side), m and unit vectors; x along the cat's line to
    #: the front, z up, the centre of mass at naught.
    joint: Vector
    front_centre: Vector
    back_centre: Vector
    front_axis: Vector
    back_axis: Vector
    front_legs: Vector
    back_legs: Vector
    #: n: where the bend points, and β, its angle round the line from up, rad.
    bend: Vector
    bend_rad: float


def pose(fall: Fall, s: State) -> Pose:
    """Where the halves are: each turned from straight by ``Rx(β)·Ry(±δ/2)·Rx(ρ)``,
    ``β = χ − ρ`` the bend's angle in space."""
    _check_state(s)
    theta = math.radians(fall.bend_deg) / 2
    rho = round_angle(s.phase)
    beta = s.turn_rad - rho
    n = _bend_dir(beta)
    cb, sb = math.cos(beta), math.sin(beta)
    ct, st = math.cos(theta), math.sin(theta)
    cr, sr = math.cos(rho), math.sin(rho)
    ell = length_m(fall) / 4

    def turned(v: Vector) -> Vector:
        return (v[0], v[1] * cb - v[2] * sb, v[1] * sb + v[2] * cb)

    return Pose(
        joint=(0.0, -ell * st * n[1], -ell * st * n[2]),
        front_centre=(ell * ct, 0.0, 0.0),
        back_centre=(-ell * ct, 0.0, 0.0),
        front_axis=(ct, st * n[1], st * n[2]),
        back_axis=(-ct, st * n[1], st * n[2]),
        front_legs=turned((-st * cr, -sr, ct * cr)),
        back_legs=turned((st * cr, -sr, ct * cr)),
        bend=n,
        bend_rad=beta,
    )


def momentum(fall: Fall, s: State) -> Vector:
    """The front half's angular momentum about its own middle, kg·m²/s; the
    back half's is its opposite. ``C·(a × ȧ) + A·(ω·a)·a``, with ``a`` the
    half's axis, ``ȧ = β'·sin(δ/2)·∂n/∂β`` and its spin
    ``ω·a = β'·cos(δ/2) + ρ'``, ``β' = −Γ·ρ'``, comes to
    ``C·tan(δ/2)·Γ·ρ'·n``: along the bend, naught along the cat's line (derived;
    the tests differentiate the pose instead). Written so, it is naught there to
    the bit, where the sum of its two parts left a rounding's worth."""
    _check_state(s)
    _, big_c = inertias(fall)
    gamma = share(alpha(fall.slender), fall.bend_deg)
    theta = math.radians(fall.bend_deg) / 2
    size = big_c * math.tan(theta) * gamma * round_rate(s.phase, fall.round_s)
    n = _bend_dir(s.turn_rad - round_angle(s.phase))
    return (0.0, size * n[1], size * n[2])


def land_s(fall: Fall) -> float | None:
    """``t = √(2h/g)``: when the cat reaches the floor; the astronaut floats."""
    return None if weightless(fall) else math.sqrt(2 * fall.drop_m / G)


def height_m(fall: Fall, t_s: float) -> float:
    """How high the cat still is, ``h − ½·g·t²``, never below the floor; the
    astronaut floats where it is."""
    if not (math.isfinite(t_s) and 0 <= t_s <= MOST_S):
        raise ValueError(f"a moment is naught to {MOST_S:g} s after the release")
    if weightless(fall):
        return fall.drop_m
    return max(0.0, fall.drop_m - G * t_s * t_s / 2)


def on_feet(turn_deg: float) -> bool:
    """Whether a cat turned by ``turn_deg`` lands within :data:`FEET_DEG` of a half turn."""
    off = abs(math.remainder(turn_deg - 180, 360))
    return off <= FEET_DEG


@dataclass(frozen=True)
class CatRun:
    #: Every step's time, s, share of the round and turn, °.
    t_s: list[float]
    phase: list[float]
    turn_deg: list[float]
    end: State
    #: When the round ended, s; None where the cat landed first.
    round_end_s: float | None
    #: When the cat landed, s; None for the astronaut.
    land_s: float | None
    #: The turn at the run's end, and how far the bend went round in space, °.
    landed_deg: float
    space_deg: float
    #: Whether the cat landed on its feet; None for the astronaut.
    on_feet: bool | None


def run(fall: Fall) -> CatRun:
    """The release, stepped every millisecond: to the landing (the cat), to the
    round's end (the astronaut)."""
    landing = land_s(fall)
    end_s = fall.round_s if landing is None else landing
    s = State()
    t_s, phase, turn = [0.0], [0.0], [0.0]
    round_end: float | None = None
    n = max(1, math.ceil(end_s / STEP_S - 1e-9))
    h = end_s / n
    for _ in range(n):
        before = s.phase
        s = _step(fall, s, h)
        if before < 1 <= s.phase:
            round_end = fall.round_s
        t_s.append(s.t_s)
        phase.append(s.phase)
        turn.append(math.degrees(s.turn_rad))
    landed = math.degrees(s.turn_rad)
    return CatRun(
        t_s=t_s,
        phase=phase,
        turn_deg=turn,
        end=s,
        round_end_s=round_end,
        land_s=landing,
        landed_deg=landed,
        space_deg=math.degrees(round_angle(s.phase) - s.turn_rad),
        on_feet=None if landing is None else on_feet(landed),
    )


@dataclass(frozen=True)
class CatFigures:
    #: α, and one half's moments about its axis and across it, kg·m².
    alpha: float
    axial_kg_m2: float
    transverse_kg_m2: float
    #: Γ: the bend's round in space per round round the body.
    share: float
    #: One round's turn of the body and of the bend in space, °.
    turn_deg: float
    space_deg: float
    #: The bend for a half turn in one round, °, and the rounds a half turn takes now.
    flip_bend_deg: float
    rounds_to_flip: float | None
    #: How far the cat falls while the bend goes once round, m.
    round_drop_m: float
    #: The run: when it lands, s, by how much it has turned then, °, and whether on its feet.
    land_s: float | None
    landed_deg: float
    on_feet: bool | None
    #: The largest angular momentum of a half during the round, kg·m²/s.
    peak_momentum: float


def figures(fall: Fall) -> CatFigures:
    """The page's numbers for ``fall``."""
    a = alpha(fall.slender)
    big_a, big_c = inertias(fall)
    gamma = share(a, fall.bend_deg)
    turn = turn_per_round_deg(fall)
    course = run(fall)
    theta = math.radians(fall.bend_deg) / 2
    # At the round's middle the bend goes round fastest, 4π/T.
    peak = big_c * math.tan(theta) * gamma * 4 * math.pi / fall.round_s
    return CatFigures(
        alpha=a,
        axial_kg_m2=big_a,
        transverse_kg_m2=big_c,
        share=gamma,
        turn_deg=turn,
        space_deg=360 * gamma,
        flip_bend_deg=flip_bend_deg(fall.slender),
        rounds_to_flip=None if turn == 0 else 180 / turn,
        round_drop_m=G * fall.round_s**2 / 2,
        land_s=course.land_s,
        landed_deg=course.landed_deg,
        on_feet=course.on_feet,
        peak_momentum=peak,
    )
