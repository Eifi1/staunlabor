"""The rope that pins itself down (the page ``knothold``): a clove hitch round a post, and the same rope only wound twice.

**The rope round the post** (Wikipedia, "Capstan equation"; the exhibit ``capstan``). Over one turn friction lets the tension
grow at most by the factor ``ε = e^(2πμ)``.

**The pinch** (B. F. Bayman, *Theory of hitches*, Am. J. Phys. 45, 185, 1977, as Ben Crowell, "The physics of knots", and
M. Krauel, *The Mathematical Theory of Hitches*, a student's paper at UCLA, set it out; Bayman's own paper is sold and was not
read). Where one part of the rope crosses over another, it presses the lower one on the post. What the lower one can hold
there grows with the tension ``T`` of the one above by ``η·T``. In a clove hitch the middle strand crosses over both others:

    T1 ≤ T0 + η·T2,   T2 ≤ ε·T1,   T3 ≤ ε·T2,   T4 ≤ T3 + η·T2

with ``T0`` at the free end and ``T4`` at the load. From the first two, ``T2·(1 − ηε) ≤ ε·T0``. For ``ηε ≥ 1`` that holds with
nothing at the free end, however hard the load pulls: the hitch holds by itself. For ``ηε < 1`` the free end needs
``T4·(1 − ηε)/(ε·(ε + η))`` (:func:`figures`). Without the crossing ``η`` is naught, and ``T4/ε²`` is left: never naught.

**How hard it presses** (:func:`squeeze`). Crowell gives ``η ≈ 4μ·√(r/R)`` for a rope (radius ``r``) that is thin against the
post (``R``). This page takes the taut upper strand's own geometry instead (derived): its middle runs at ``R + r``, over the
lower strand at ``R + 3r``, so it leaves the post at the angle ``β`` with ``cos β = (R + r)/(R + 3r)`` and presses with
``2·T·sin β``. With ``q = r/R`` that is ``4·√(q + 2q²)/(1 + 3q)`` times ``T``, Crowell's for small ``q``.

**What is drawn as the tensions** is the case in which the load came on last and friction holds back all it can from the
load's end; in a rope at rest the forces alone do not settle them.

**Left out:** friction of rope on rope, which helps to hold (Crowell: it only raises ``η``); the stretch that lies off the post
beside a crossing; the crossings' distance from one another; the rope's stiffness and softness; a jolt, creep, and a pull
from the side. T. G. Sano and others (*Extreme Mechanics Letters*, 2022) hung weights on clove hitches of soft silicone
rods: heavy ones slipped where light ones held, which no model of this kind has.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

WAYS = ("hitch", "turns")
#: The bounds: the friction of rope on post, the rope's and the post's diameters, mm, the load and the hand at the free end, N.
FRICTION = (0.05, 0.5)
ROPE_MM = (2.0, 20.0)
POST_MM = (40.0, 1000.0)
LOAD_N = (100.0, 5000.0)
HAND_N = (0.0, 100.0)
#: The thickest rope the bounds allow, as a share of the post.
MOST_RATIO = ROPE_MM[1] / POST_MM[0]
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    """The page's start: a clove hitch or two turns, a climbing rope's friction on steel (Kane 2007), 0.25, 10 mm of rope on
    100 mm of post, 1000 N, and nobody at the free end."""

    way: str = "hitch"
    friction: float = 0.25
    rope_mm: float = 10.0
    post_mm: float = 100.0
    load_n: float = 1000.0
    hand_n: float = 0.0

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError("the rope is tied in a hitch or only wound in turns")
        if not FRICTION[0] <= self.friction <= FRICTION[1]:
            raise ValueError("the friction coefficient is 0.05 to 0.5")
        if not ROPE_MM[0] <= self.rope_mm <= ROPE_MM[1]:
            raise ValueError("the rope is 2 to 20 mm thick")
        if not POST_MM[0] <= self.post_mm <= POST_MM[1]:
            raise ValueError("the post is 40 to 1000 mm thick")
        if not LOAD_N[0] <= self.load_n <= LOAD_N[1]:
            raise ValueError("the load pulls with 100 to 5000 N")
        if not HAND_N[0] <= self.hand_n <= HAND_N[1]:
            raise ValueError("the hand holds with 0 to 100 N")


def squeeze(ratio: float) -> float:
    """``4·√(q + 2q²)/(1 + 3q)``: the press on the strand below, as a share of the tension in the strand above."""
    return 4 * math.sqrt(ratio + 2 * ratio * ratio) / (1 + 3 * ratio)


def threshold(ratio: float) -> float:
    """The friction from which the hitch holds by itself, ``ηε = 1``: the range halved until it is found."""
    low, high = 0.0, 1.0
    press = squeeze(ratio)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if press * middle * math.exp(2 * math.pi * middle) < 1:
            low = middle
        else:
            high = middle
    return high


def least_ratio(friction: float) -> float | None:
    """The thinnest rope, as a share of the post, that holds by itself: ``squeeze(q) = 1/(με)`` solved for ``q``. ``None`` where
    not even the page's thickest rope on its thinnest post does."""
    press = math.exp(-2 * math.pi * friction) / friction
    if press > squeeze(MOST_RATIO):
        return None
    a, b, c = 32 - 9 * press**2, 16 - 6 * press**2, press**2
    # (32 − 9k²)·q² + (16 − 6k²)·q − k² = 0, written so that nothing cancels.
    root = math.sqrt(b * b + 4 * a * c)
    return 2 * c / (b + root)


@dataclass(frozen=True)
class KnotholdFigures:
    #: ε, what one turn multiplies by; η, what a crossing adds; ηε, once round the loop. η is naught without a crossing.
    turn: float
    pinch: float
    gain: float
    #: Whether the rope holds with nobody at the free end, and whether it holds now.
    locks: bool
    holds: bool
    #: T0 to T4, from the free end to the load, N; T0 is what the free end needs at least.
    tensions_n: tuple[float, float, float, float, float]
    #: How hard the middle strand presses each strand below it on the post, N.
    press_n: float
    #: The friction from which this rope on this post holds by itself, and the thickest post on which it does; None for turns,
    #: the post also where there is none.
    threshold: float | None
    post_most_mm: float | None


def figures(setup: Setup) -> KnotholdFigures:
    """The page's numbers for one rope on one post."""
    hitch = setup.way == "hitch"
    ratio = setup.rope_mm / setup.post_mm
    turn = math.exp(2 * math.pi * setup.friction)
    share = squeeze(ratio) if hitch else 0.0
    pinch = setup.friction * share
    middle = setup.load_n / (turn + pinch)
    needed = max(0.0, middle / turn - pinch * middle)
    least = least_ratio(setup.friction) if hitch else None
    return KnotholdFigures(
        turn=turn,
        pinch=pinch,
        gain=pinch * turn,
        locks=pinch * turn >= 1,
        holds=setup.hand_n >= needed,
        tensions_n=(needed, middle / turn, middle, turn * middle, setup.load_n),
        press_n=share * middle,
        threshold=threshold(ratio) if hitch else None,
        post_most_mm=None if least is None else setup.rope_mm / least,
    )
