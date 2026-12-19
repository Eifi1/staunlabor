"""Throwing through prism goggles: goggles whose prisms shift the view sideways,
a ball thrown at a ring, the misses, how the thrower learns them away, and the
miss to the other side once the goggles come off.

**The goggles** (:func:`deviation_deg`). A prism of ``P`` prism dioptres turns
the light by ``d`` with ``P = 100·tan d``: 1 cm of displacement at 1 m
(Wikipedia, "Prism correction": "a prism of 1Δ would produce 1 cm visible
displacement at 100 cm"). Seen through it, the ring stands ``L·tan d`` aside of
where it is, towards the prism's apex. A thin prism of apex angle ``a`` and
index ``n`` turns the light by ``d = (n − 1)·a`` (the same article), so
:func:`apex_deg` is ``d/(n − 1)``, taken for a glass of ``n = 1.5`` (assumed);
past some 10° the formula holds only roughly. Fernández-Ruiz and Díaz (*Learning
& Memory* 6, 47, 1999) put 10, 20 and 30 prism dioptres before throwers 2 m
from a cross; Spang, Wischhusen and Fahle (*i-Perception* 8(2), 2017) wedge
prisms of about 16° before throwers 2.0 m from a spot.

**The throw** (:func:`throws`). The thrower aims at the ring where it is seen,
less the correction ``c`` the hand has learned so far, and the ball lands
``m = s − c + σ·z`` aside of the ring, in degrees as seen from the thrower:
``s = d`` through the goggles, naught without them, and ``σ·z`` the throw's own
scatter, ``σ = 2.2°`` (Spang et al.: before the prisms "the square root of mean
of the variances was 2.2°"), ``z`` a standard normal drawn from a seed. At the
wall that is ``L·tan m`` (:func:`aside_m`). Only the sideways miss is modelled:
the prisms shift the view sideways.

**The learning.** After each throw the thrower corrects the aim by a share
``B`` of the miss seen, and keeps a share ``A`` of what was learned before:
``c_{n+1} = A·c_n + B·m_n``, the one-process form of the model van der Kooij,
Brenner, van Beers and Smeets (*PLoS One* 10(2), e0117901, 2015) fit after Smith,
Ghazizadeh and Shadmehr (2006), with its "learning fraction" and "retention
fraction". Without forgetting (``A = 1``) the miss would shrink to naught;
with it the thrower settles at ``m* = s·(1 − A)/(1 − A + B)``
(:func:`settled_deg`), the incomplete adaptation Spang et al. measured with
throws. Through the goggles the miss above ``m*`` shrinks by ``A − B`` each
throw (:func:`ratio`); once they are off, the correction learned is itself the
miss, to the other side, and shrinks the same way: the after-effect.

**The numbers** (:data:`LEARN`, :data:`KEEP`). ``B = 0.11`` and ``A = 0.99``,
chosen to meet Spang et al.'s 38 throwers (their "T all"): through ~16° prisms
the model's mean miss over the first 30 throws is 5.32° (measured 5.30°, their
Table A4), and it settles at 1.33° (their exponential fit's offset, Table A3).
So the miss halves about every 5.4 throws. Kitazawa, Kohno and Uka (1995) found
pointing errors that "decreased with trials by an amount proportional to the
error in the preceding trial", which Fernández-Ruiz and Díaz give as "∼9%".

**The ring** (:func:`clear_m`). 40 cm across inside, the ball 7 cm (both
assumed: the museum gives no sizes); a throw goes through when the ball's
centre lands less than 16.5 cm aside.

**What it leaves out.** What a thrower makes up at once when the view jumps:
Spang et al.'s first throws through the prisms missed by 80 to 87.5 % of the
prisms' turn, not all of it, and their first throws without them by 63 to 69 %;
Fernández-Ruiz and Díaz found the after-effect smaller than the adaptation in
every group, where the model makes them equal. A second, slower way of learning
(the measured curves fall fast first, then slowly, and the after-effect leaves
a small lasting offset). Up and down, the throw's arc, the ball's flight, the
time between throws, and that one thrower differs from the next.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

#: B: the share of a throw's miss by which the next aim is corrected.
LEARN = 0.11
#: A: the share of the correction kept from one throw to the next.
KEEP = 0.99
#: σ: a throw's own scatter sideways, degrees as seen by the thrower.
SCATTER_DEG = 2.2
#: The ring, across inside, and the ball, metres (assumed).
RING_M = 0.40
BALL_M = 0.07
#: n: the refractive index taken for the prism's apex angle (assumed, a glass).
INDEX = 1.5
#: The engine's bounds: the strongest goggles, prism dioptres; the nearest and
#: farthest ring, m; the most throws counted.
MOST_DIOPTRES = 100.0
NEAREST_M = 0.5
FARTHEST_M = 10.0
MOST_THROWS = 1000
#: The page's start: the goggles on, no throw yet; a seed whose first throw
#: through the ring at 30 dioptres and 2 m is the 15th, near the expected 13th.
START_WORN = True
START_SEED = 1965

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Goggles:
    #: P: the prisms' power, prism dioptres (cm of displacement at 1 m).
    dioptres: float = 30.0
    #: L: from the thrower's eyes to the ring.
    distance_m: float = 2.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.dioptres) and 0 <= self.dioptres <= MOST_DIOPTRES):
            raise ValueError(f"the goggles' prisms have naught to {MOST_DIOPTRES:g} prism dioptres")
        if not (math.isfinite(self.distance_m) and NEAREST_M <= self.distance_m <= FARTHEST_M):
            raise ValueError(f"the ring hangs {NEAREST_M:g} to {FARTHEST_M:g} m away")


def _angle(angle_deg: float) -> None:
    if not (math.isfinite(angle_deg) and abs(angle_deg) < 90):
        raise ValueError("an angle aside is less than a right angle either way")


def deviation_deg(dioptres: float) -> float:
    """``d`` from ``P = 100·tan d``: how far the prisms turn the light."""
    if not (math.isfinite(dioptres) and 0 <= dioptres <= MOST_DIOPTRES):
        raise ValueError(f"the goggles' prisms have naught to {MOST_DIOPTRES:g} prism dioptres")
    return math.degrees(math.atan(dioptres / 100))


def apex_deg(dioptres: float) -> float:
    """``a = d/(n − 1)``: the apex angle of a thin prism of glass that turns the light by ``d``."""
    return deviation_deg(dioptres) / (INDEX - 1)


def aside_m(angle_deg: float, distance_m: float) -> float:
    """``L·tan m``: how far aside of the ring a point ``angle_deg`` aside lies at the wall."""
    _angle(angle_deg)
    if not (math.isfinite(distance_m) and NEAREST_M <= distance_m <= FARTHEST_M):
        raise ValueError(f"the ring hangs {NEAREST_M:g} to {FARTHEST_M:g} m away")
    return distance_m * math.tan(math.radians(angle_deg))


def clear_m() -> float:
    """How far aside the ball's centre may land and the ball still go through the ring."""
    return (RING_M - BALL_M) / 2


def ratio() -> float:
    """``A − B``: the share of the miss above its settled value left after a throw."""
    return KEEP - LEARN


def settled_deg(shift_deg: float) -> float:
    """``m* = s·(1 − A)/(1 − A + B)``: the miss the thrower settles at through goggles
    that shift the view by ``shift_deg``, without the scatter."""
    _angle(shift_deg)
    return shift_deg * (1 - KEEP) / (1 - KEEP + LEARN)


def halving() -> float:
    """``ln 2/ln(1/(A − B))``: the throws it takes the miss above its settled value to halve."""
    return math.log(2) / -math.log(ratio())


def expected_deg(shift_deg: float, correction_deg: float, throws: int) -> float:
    """The miss of the throw ``throws`` throws on, without its scatter, through goggles
    that shift the view by ``shift_deg`` (naught: without them), for a hand that
    carries ``correction_deg`` now: ``c_n = c* + (c₀ − c*)·(A − B)^n``, ``c* = s − m*``."""
    _angle(shift_deg)
    _angle(correction_deg)
    if isinstance(throws, bool) or not isinstance(throws, int) or not 0 <= throws <= MOST_THROWS:
        raise ValueError(f"naught to {MOST_THROWS} whole throws on")
    learned = shift_deg - settled_deg(shift_deg)
    return shift_deg - (learned + (correction_deg - learned) * ratio() ** throws)


def ring_throw(g: Goggles) -> int | None:
    """The first throw (counting from one) from which, from a fresh start through
    the goggles, the throws land through the ring without their scatter; ``None``
    where even the settled miss is too far aside. From the closed form's
    logarithm, then stepped to the first such throw."""
    s = deviation_deg(g.dioptres)
    room = math.degrees(math.atan(clear_m() / g.distance_m))
    low = settled_deg(s)
    if s < room:
        return 1
    if low >= room:
        return None
    guess = math.ceil(math.log((room - low) / (s - low)) / math.log(ratio()))
    n = min(MOST_THROWS, max(0, guess))
    while n > 0 and expected_deg(s, 0.0, n - 1) < room:
        n -= 1
    while n < MOST_THROWS and expected_deg(s, 0.0, n) >= room:
        n += 1
    return n + 1 if expected_deg(s, 0.0, n) < room else None


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, 32-bit integer steps that
    a browser's ``Math.imul`` and ``>>>`` repeat bit for bit (galton's,
    written again here so a change there cannot move these throws)."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def _normals(seed: int) -> Iterator[float]:
    """Standard normals from ``seed`` by Marsaglia's polar method: a point drawn
    in the square from −1 to 1 until it lies inside the circle of radius one
    (and not at its centre), stretched by ``√(−2·ln q/q)``; both of the pair, in turn."""
    draws = _draws(seed)
    while True:
        u = 2 * next(draws) - 1
        v = 2 * next(draws) - 1
        q = u * u + v * v
        if 0 < q < 1:
            f = math.sqrt(-2 * math.log(q) / q)
            yield u * f
            yield v * f


@dataclass(frozen=True)
class Throw:
    #: Whether the goggles were on.
    worn: bool
    #: c: the correction the hand carried into the throw, degrees.
    correction_deg: float
    #: s − c: where the throw would have landed without its scatter, degrees aside.
    expected_deg: float
    #: m: where it landed, degrees aside (positive: the way the goggles shift the view).
    miss_deg: float
    #: L·tan m: the same at the wall.
    aside_m: float
    #: Whether the ball went through the ring.
    through: bool


@dataclass(frozen=True)
class Run:
    throws: tuple[Throw, ...]
    #: The correction the hand carries into the next throw.
    correction_deg: float


def throws(g: Goggles, worn: Sequence[bool], seed: int | None) -> Run:
    """The throws whose goggles ``worn`` says, one after the other, from a fresh
    start; each scattered by a normal drawn from ``seed``, none if it is ``None``."""
    if len(worn) > MOST_THROWS or any(not isinstance(on, bool) for on in worn):
        raise ValueError(f"at most {MOST_THROWS} throws, each with the goggles on or off")
    if seed is not None and (isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK):
        raise ValueError("a seed is a whole number from naught to 2³² − 1")
    s = deviation_deg(g.dioptres)
    normals = _normals(seed) if seed is not None else None
    c, out = 0.0, []
    for on in worn:
        expected = (s if on else 0.0) - c
        miss = expected + (SCATTER_DEG * next(normals) if normals is not None else 0.0)
        x = aside_m(miss, g.distance_m)
        out.append(Throw(on, c, expected, miss, x, abs(x) < clear_m()))
        c = KEEP * c + LEARN * miss
    return Run(tuple(out), c)


@dataclass(frozen=True)
class GogglesFigures:
    #: d: how far the prisms turn the light; the view's shift at the ring.
    deviation_deg: float
    shift_m: float
    #: a: a thin glass prism's apex angle for d.
    apex_deg: float
    #: How far aside the ball may land and still go through.
    clear_m: float
    #: m*: the miss the thrower settles at through the goggles.
    settled_deg: float
    #: The throws it takes the miss above m* to halve.
    halving: float
    #: The first throw from which they land through the ring; None: never.
    ring_throw: int | None


def figures(g: Goggles) -> GogglesFigures:
    """The page's numbers for goggles ``g`` at the ring's distance."""
    d = deviation_deg(g.dioptres)
    return GogglesFigures(
        deviation_deg=d,
        shift_m=aside_m(d, g.distance_m),
        apex_deg=apex_deg(g.dioptres),
        clear_m=clear_m(),
        settled_deg=settled_deg(d),
        halving=halving(),
        ring_throw=ring_throw(g),
    )
