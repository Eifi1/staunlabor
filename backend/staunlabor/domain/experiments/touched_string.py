"""Plucked in the middle, touched in the middle: the string that falls silent
(the page ``pluckpoint``).

The string, its pluck and its assumed ring-down are the plucked string's
(:mod:`plucked_string`, the page ``pluck``): a metre, 2.5 g a metre, 121 N, so
110 Hz open, pulled 5 mm aside. New here is a finger that touches the ringing
string lightly at a second point.

**What the pluck makes.** Plucked at the share ``β`` of its length, the string
has no partial with a node there (Young's law, as Helmholtz gives it in *On the
Sensations of Tone*, ch. IV): the ``n``-th pulls on the bridge as
``sin(nπβ)/n``.

**What the finger takes.** The finger at ``φ`` is a dashpot: it holds the string
back with ``R`` times the string's speed there. For a light finger (``R`` small
against the string's wave impedance ``Z = √(Tμ)``) each partial keeps its shape,
and its swing dies away as ``e^(−γₙ·t)`` with ``γₙ = R/(μL)·sin²(nπφ)``: half the
power ``R·v²`` over the partial's energy. Derived; ``R = g·Z`` makes it
``2·g·f₁·sin²(nπφ)``. ``g`` = 0.2 is assumed: no source read measures a finger.
Against the dashpot's exact solution this is right to 1.2 %, and the pitch it
leaves alone to 3 cents (the unit test solves it). A partial with a node under the finger loses nothing to it: "If we …
touch a vibrating string gently for a moment with the finger … we damp all those
simple vibrations which have no node at the point touched" (Helmholtz, ibid.).

**Both together.** With ``β = p/e`` and ``φ = q/d`` in lowest terms the pluck
leaves out the multiples of ``e``, the finger spares the multiples of ``d``.
Where ``e`` divides ``d``, above all where one touches the string at the point
plucked, nothing remains; otherwise the ``d``-th partial does, and the note is
``d·f₁``. Helmholtz did it on a piano: "Pluck the string at its middle point, and
immediately touch it there. The string will be completely silenced".

**What it leaves out.** The finger's width and give, its own mass, the coupling of
the partials through it and the tiny change of pitch it makes; the string's
stiffness, for which touching at the ``n``-th part stops being "a reliable way of
producing harmonics above about the 8th" (UNSW, "Strings, standing waves and
harmonics"); every partial above the sixteenth; and all that
:mod:`plucked_string` leaves out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.plucked_string import (
    HEIGHT_M,
    NEAREST_END,
    Pluck,
    PluckedString,
    fundamental_hz,
    missing,
    pull_n,
    ring_down,
    swing_m,
)

#: The partials the page counts, draws and plays.
PARTIALS = 16
#: g: the finger's resistance over the string's wave impedance, assumed.
GRIP = 0.2
#: How long the finger rests for the figure of what is left, s.
RESTS_S = 0.5

_STRING = PluckedString()


@dataclass(frozen=True)
class Setup:
    #: β: where the string is plucked, a share of its length from the bridge.
    pluck_at: float = 0.5
    #: φ: where the finger touches it, a share of its length from the bridge.
    touch_at: float = 0.5

    def __post_init__(self) -> None:
        for at in (self.pluck_at, self.touch_at):
            if not NEAREST_END <= at <= 1 - NEAREST_END:
                raise ValueError(
                    f"the string is plucked and touched {NEAREST_END:g} to {1 - NEAREST_END:g} of its length from the bridge"
                )


def _pluck(at: float) -> Pluck:
    return Pluck(at=at, height_m=HEIGHT_M)


def damping_per_s(n: int, touch_at: float) -> float:
    """``γₙ = 2·g·f₁·sin²(nπφ)``: how fast the resting finger takes the ``n``-th
    partial's swing; naught, exactly, with a node under it."""
    if n in missing(_pluck(touch_at), PARTIALS):
        return 0.0
    return 2 * GRIP * fundamental_hz(_STRING, _pluck(touch_at)) * math.sin(n * math.pi * touch_at) ** 2


def kept(setup: Setup, since_s: float, touched_s: float) -> tuple[float, ...]:
    """Each partial's share left ``since_s`` after the pluck, the finger having
    rested ``touched_s`` of them: the string's own ring-down times the finger's."""
    if not (math.isfinite(touched_s) and 0 <= touched_s <= since_s):
        raise ValueError("the finger rests for naught to all of the time since the pluck")
    return tuple(
        ring_down(n, since_s) * math.exp(-damping_per_s(n, setup.touch_at) * touched_s) for n in range(1, PARTIALS + 1)
    )


def levels(setup: Setup, since_s: float, touched_s: float) -> tuple[float, ...]:
    """Each partial's pull on the bridge now, over the strongest's at the pluck."""
    pluck = _pluck(setup.pluck_at)
    pulls = [abs(pull_n(_STRING, pluck, n)) for n in range(1, PARTIALS + 1)]
    strongest = max(pulls)
    return tuple(p / strongest * k for p, k in zip(pulls, kept(setup, since_s, touched_s), strict=True))


def shape_m(setup: Setup, xi: float, cycles: float, since_s: float, touched_s: float) -> float:
    """``y = Σ aₙ·kₙ·sin(nπξ)·cos(2πnθ)``: the string at ``ξ`` lengths from the
    bridge, ``θ`` periods after the pluck, of its first sixteen partials."""
    if not 0 <= xi <= 1:
        raise ValueError("a place on the string lies between the bridge (0) and the nut (1)")
    pluck = _pluck(setup.pluck_at)
    return sum(
        swing_m(pluck, n) * k * math.sin(n * math.pi * xi) * math.cos(2 * math.pi * n * cycles)
        for n, k in enumerate(kept(setup, since_s, touched_s), start=1)
    )


@dataclass(frozen=True)
class PluckpointFigures:
    #: f₁: the open string's fundamental.
    fundamental_hz: float
    #: The partials the pluck does not make: a node where it is plucked.
    missing: tuple[int, ...]
    #: The partials the finger does not damp: a node where it rests.
    spared: tuple[int, ...]
    #: Those spared that the pluck has made.
    left: tuple[int, ...]
    #: The note that remains under the finger, the lowest left; None if none is.
    tone_hz: float | None
    #: Of the partials the pluck makes, the one the finger damps most slowly.
    slowest: int
    #: How soon the fundamental falls to 1/e under the finger, s.
    fundamental_fades_s: float
    #: The strongest partial after the finger has rested RESTS_S from the pluck
    #: on, over the strongest at the pluck.
    left_share: float


def _slowest(setup: Setup, gone: tuple[int, ...]) -> int:
    """The lowest partial made that no other outlasts under the finger: two can
    be damped alike but for a last bit, which must not choose between them."""
    made = [n for n in range(1, PARTIALS + 1) if n not in gone]
    least = min(damping_per_s(n, setup.touch_at) for n in made)
    return next(n for n in made if damping_per_s(n, setup.touch_at) < least + 1e-9)


def figures(setup: Setup) -> PluckpointFigures:
    """The page's numbers for ``setup``."""
    f1 = fundamental_hz(_STRING, _pluck(setup.pluck_at))
    gone = missing(_pluck(setup.pluck_at), PARTIALS)
    spared = missing(_pluck(setup.touch_at), PARTIALS)
    left = tuple(n for n in spared if n not in gone)
    # The string's own ring-down takes the fundamental too.
    own = -math.log(ring_down(1, 1.0))
    return PluckpointFigures(
        fundamental_hz=f1,
        missing=gone,
        spared=spared,
        left=left,
        tone_hz=left[0] * f1 if left else None,
        slowest=_slowest(setup, gone),
        fundamental_fades_s=1 / (own + damping_per_s(1, setup.touch_at)),
        left_share=max(levels(setup, RESTS_S, RESTS_S)),
    )
