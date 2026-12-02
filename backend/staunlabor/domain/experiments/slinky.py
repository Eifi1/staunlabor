"""The falling slinky: let go at the top, its bottom end stays in the air until the collapse reaches it.

The exhibit is a slinky hanging from a hand, stretched by its own weight.
The hand lets go: the top falls, the turns close one after the other from
the top down, and the bottom end hangs where it was, as if nobody had let
go, until the closed turns reach it. Only then does the whole slinky fall.

**Why.** Every piece of the hanging slinky is at rest: its weight is carried
by the pull of the piece above it, and that pull is the weight of everything
below. Letting go changes the forces at the top only. The piece below learns
of it only when the piece above it moves, and so on down: the news travels
as a wave, and the bottom is held exactly as before until it arrives. All
the while the forces inside the slinky cancel in pairs, so its centre of
mass falls as a stone does, with ``g`` from the first instant: the top falls
faster than a stone, the bottom not at all.

**The ideal slinky** (R. C. Cross, M. S. Wheatland, *Am. J. Phys.* 80 (2012)
1051, after M. G. Calkin, 1993). A tension spring: its turns touch when it is
closed, at the length ``ℓ₁``, and it takes the pull ``f₁`` to part them; once
parted it follows Hooke's law with the stiffness ``k`` of the whole slinky.
Hanging, each piece carries the weight below it, so the turns stand apart
down to the share ``ξ₁`` of the mass where that weight has fallen to ``f₁``,
``mg·(1 − ξ₁) = f₁``; below it they touch. Its hanging length is
``X_B = ℓ₁ + mg·ξ₁²/(2k)`` (their Eq. 11). Let go, the turns close behind a
front that runs down the slinky; momentum taken from gravity alone gives the
front's place, and it reaches the closed bottom at
``t_c = √(m·ξ₁³/(3k))`` (their Eq. 18), the collapse time.

**The model here** is a chain, not their closed form: the slinky cut into
:data:`PIECES` pieces of two turns each, a point mass at every joint (half a
piece's mass at either end), joined by springs of stiffness ``PIECES·k``
that pull with ``f₁`` when the turns just touch. Where two joints come closer
than that, the turns are closed and touch: a stiff spring
(:data:`CONTACT_RATIO` times quicker than the chain's quickest swing) pushes
them apart, with a damper at :data:`CONTACT_DAMPING` of the critical one so
that turns that meet stay together, as a real slinky's do (theirs are
modelled closing for good). Stepped by Runge–Kutta from the hanging slinky at
rest, at a step a fifth of a contact's swing: how stiff the contacts are, not
the slinky, sets the step. The page runs the same chain, ported line for line
(``simulate/slinky.ts``).

**What it leaves out.** The slinky hangs straight and falls straight: no
swing, no twist of its turns. Air. The hand, which lets go of the top turn at
once and takes nothing with it. A real slinky's turns close over a few turns
behind the front (their finite collapse, which does not change ``t_c``);
here the front is as sharp as the pieces are short. The model's own give:
closed turns press a little into each other (an eighth of their spacing on
the page's slinky), and the bottom starts a tenth of a per cent after
``t_c``.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4_second_order

#: The page's slinky has 86 turns (Cross and Wheatland's metal slinky A); the
#: model joins them two by two, into pieces.
TURNS = 86
PIECES = 43

#: How much quicker two touching turns swing against each other than the
#: chain's quickest swing, ``2·PIECES·√(k/m)``: stiff enough that closed
#: turns press into each other by an eighth of their spacing on the page's
#: slinky, soft enough to step.
CONTACT_RATIO = 100.0
#: The contact's damper, as a share of the critical one: turns that meet
#: hardly bounce. Without it they would hand the blow on as Newton's cradle
#: does, and the bottom would move long before the front reached it.
CONTACT_DAMPING = 0.5
#: Steps to one swing of a contact: ``h·ω_c = 2π/5 ≈ 1.26``. The quickest
#: motion of a closed stack, ``√2·ω_c`` and damped as here, then lies at
#: ``h·|λ| ≈ 1.78``, well inside the 2.70 where Runge–Kutta stops being
#: stable in its direction.
STEPS_PER_CONTACT = 5

#: The bottom counts as moving once it is a micrometre below where it hung:
#: far above what reaches it ahead of the front (10⁻¹⁴ m, rounding, up to
#: 99 % of ``t_c``; a tenth of a nanometre in the last per cent, as the
#: front's push runs through the closed turns), far below anything a page
#: draws.
MOVED_M = 1e-6
#: A sample is kept every this many steps.
SAMPLE_STEPS = 10
#: The longest run, in collapse times: the slinky has long fallen as one by
#: then.
MAX_COLLAPSES = 4.0
#: The least share of the slinky that hangs with its turns apart: below a
#: fifth, fewer than nine pieces would carry the whole stretch.
LEAST_OPEN = 0.2


@dataclass(frozen=True)
class Slinky:
    #: m: the whole slinky's mass (slinky A: 215.5 g).
    mass_kg: float = 0.2155
    #: k: the whole slinky's stiffness, once its turns are apart (their fit to
    #: slinky A's fall: 0.69 N/m).
    stiffness_n_m: float = 0.69
    #: ℓ₁: its length closed, every turn touching the next (58 mm).
    closed_m: float = 0.058
    #: f₁: the pull it takes to part its turns, chosen so that slinky A hangs
    #: 1.26 m long, as measured.
    pretension_n: float = 0.24

    def __post_init__(self) -> None:
        if not 0.02 <= self.mass_kg <= 2.0:
            raise ValueError("the slinky weighs between 20 g and 2 kg")
        if not 0.05 <= self.stiffness_n_m <= 20.0:
            raise ValueError("the slinky's stiffness lies between 0.05 and 20 N/m")
        if not 0.01 <= self.closed_m <= 0.5:
            raise ValueError("the closed slinky is between 1 cm and 50 cm long")
        if not 0 <= self.pretension_n <= (1 - LEAST_OPEN) * self.mass_kg * G:
            raise ValueError("the pull that parts the turns lies between nought and four fifths of the slinky's weight")


# ── the ideal slinky, Cross and Wheatland's closed forms ─────────────────────


def open_share(s: Slinky) -> float:
    """``ξ₁``: the share of the mass that hangs with its turns apart, where
    the weight below has fallen to the pretension, ``mg·(1 − ξ₁) = f₁``."""
    return 1 - s.pretension_n / (s.mass_kg * G)


def hanging_length_m(s: Slinky) -> float:
    """``X_B = ℓ₁ + mg·ξ₁²/(2k)``: from the hand to the bottom, hanging
    (Cross and Wheatland's Eq. 11)."""
    xi = open_share(s)
    return s.closed_m + s.mass_kg * G * xi * xi / (2 * s.stiffness_n_m)


def hanging_centre_m(s: Slinky) -> float:
    """``X_com = ℓ₁/2 + (mg/2k)·(1 − ξ₁/3)·ξ₁²``: from the hand to the centre
    of mass, hanging (their Eq. 12)."""
    xi = open_share(s)
    return s.closed_m / 2 + s.mass_kg * G / (2 * s.stiffness_n_m) * (1 - xi / 3) * xi * xi


def collapse_s(s: Slinky) -> float:
    """``t_c = √(m·ξ₁³/(3k))``: when the closing turns reach the closed
    bottom (their Eq. 18)."""
    xi = open_share(s)
    return math.sqrt(s.mass_kg * xi * xi * xi / (3 * s.stiffness_n_m))


# ── the chain ────────────────────────────────────────────────────────────────


def piece_kg(s: Slinky) -> float:
    """The mass of a piece of two turns, ``m/PIECES``."""
    return s.mass_kg / PIECES


def masses_kg(s: Slinky) -> list[float]:
    """The joints' masses, top first: half a piece at either end."""
    piece = piece_kg(s)
    return [piece / 2] + [piece] * (PIECES - 1) + [piece / 2]


def contact_rate(s: Slinky) -> float:
    """``ω_c``: how quickly two touching turns swing against each other,
    rad/s, :data:`CONTACT_RATIO` times the chain's quickest swing."""
    return CONTACT_RATIO * 2 * PIECES * math.sqrt(s.stiffness_n_m / s.mass_kg)


def contact(s: Slinky) -> tuple[float, float]:
    """The touching turns' spring, N/m, and damper, N·s/m: for two joints
    of a piece's mass, a swing at :func:`contact_rate`, damped at
    :data:`CONTACT_DAMPING` of the critical."""
    rate = contact_rate(s)
    half = piece_kg(s) / 2
    return half * rate * rate, 2 * CONTACT_DAMPING * half * rate


def step_s(s: Slinky) -> float:
    """The step, a fifth of a contact's swing: the steps to a collapse then
    depend on the open share ``ξ₁`` alone, not on the mass or the
    stiffness."""
    return 2 * math.pi / (STEPS_PER_CONTACT * contact_rate(s))


def hanging(s: Slinky) -> list[float]:
    """The joints at rest, metres below the hand, top first: each piece
    carries the weight of the joints below it, stretched by it where that
    weight is more than the pretension and pressed into its neighbour where
    it is less."""
    piece = piece_kg(s)
    stiff = PIECES * s.stiffness_n_m
    gap = s.closed_m / PIECES
    spring, _ = contact(s)
    x = [0.0]
    for j in range(1, PIECES + 1):
        weight = G * piece * (PIECES - j + 0.5)
        if weight >= s.pretension_n:
            x.append(x[-1] + gap + (weight - s.pretension_n) / stiff)
        else:
            x.append(x[-1] + gap + (weight - s.pretension_n) / (stiff + spring))
    return x


def accelerations(s: Slinky):
    """``a(x, v)`` of every joint, down positive, the hand gone: gravity and
    the pull of the pieces either side. A piece pulls with ``f₁`` and
    ``PIECES·k`` per metre beyond its closed length; closed further, its
    turns push back through the contact's spring and damper, never pull."""
    inverse = [1 / m for m in masses_kg(s)]
    stiff = PIECES * s.stiffness_n_m
    gap = s.closed_m / PIECES
    pre = s.pretension_n
    spring, damper = contact(s)

    def a(x: list[float], v: list[float]) -> list[float]:
        out = [G] * (PIECES + 1)
        for j in range(1, PIECES + 1):
            length = x[j] - x[j - 1]
            pull = pre + stiff * (length - gap)
            if length < gap:
                push = spring * (gap - length) - damper * (v[j] - v[j - 1])
                if push > 0:
                    pull -= push
            out[j - 1] += pull * inverse[j - 1]
            out[j] -= pull * inverse[j]
        return out

    return a


def centre_m(s: Slinky, x: list[float]) -> float:
    """The centre of mass, metres below the hand."""
    total = 0.0
    for m, xi in zip(masses_kg(s), x, strict=True):
        total += m * xi
    return total / s.mass_kg


def check_duration(s: Slinky, duration_s: float) -> None:
    """A run lasts more than nothing and at most :data:`MAX_COLLAPSES`
    collapse times."""
    if not 0 < duration_s <= MAX_COLLAPSES * collapse_s(s):
        raise ValueError(f"a run lasts more than nothing and at most {MAX_COLLAPSES:g} collapse times")


@dataclass(frozen=True)
class SlinkyRun:
    t: tuple[float, ...]
    #: The top turn, the bottom turn and the centre of mass, metres below the
    #: hand.
    top_m: tuple[float, ...]
    bottom_m: tuple[float, ...]
    centre_m: tuple[float, ...]


def run(s: Slinky, duration_s: float) -> SlinkyRun:
    """The slinky let go at ``t = 0`` from hanging at rest, stepped for
    ``duration_s``, a sample every :data:`SAMPLE_STEPS` steps."""
    check_duration(s, duration_s)
    a = accelerations(s)
    h = step_s(s)
    x = hanging(s)
    v = [0.0] * (PIECES + 1)
    steps = round(duration_s / h)
    out: dict[str, list[float]] = {k: [] for k in ("t", "top", "bottom", "centre")}
    for i in range(steps + 1):
        if i % SAMPLE_STEPS == 0:
            out["t"].append(i * h)
            out["top"].append(x[0])
            out["bottom"].append(x[PIECES])
            out["centre"].append(centre_m(s, x))
        if i < steps:
            x, v = rk4_second_order(a, x, v, h)
    return SlinkyRun(
        t=tuple(out["t"]),
        top_m=tuple(out["top"]),
        bottom_m=tuple(out["bottom"]),
        centre_m=tuple(out["centre"]),
    )


def bottom_leaves_s(s: Slinky) -> float:
    """When the bottom has moved :data:`MOVED_M` in the chain, interpolated
    within the step: the model's own collapse time, to set beside
    :func:`collapse_s`."""
    a = accelerations(s)
    h = step_s(s)
    x = hanging(s)
    v = [0.0] * (PIECES + 1)
    rest = x[PIECES]
    steps = round(MAX_COLLAPSES * collapse_s(s) / h)
    for i in range(steps):
        before = x[PIECES] - rest
        x, v = rk4_second_order(a, x, v, h)
        after = x[PIECES] - rest
        if after >= MOVED_M:
            return (i + (MOVED_M - before) / (after - before)) * h
    raise ValueError("the bottom did not move within the run")
