"""The plucked string: where a string is plucked sets its sound; how long it is, its tone.

The exhibit is a long steel string over a sounding box, a bridge at one end and
a nut at the other, and a fret to press it down anywhere between. Pressed down
to two thirds of its length, it sounds a fifth higher; to half, an octave.
Plucked in the middle, near the bridge or anywhere between, it sounds the same
note and yet not the same.

**The tone** (:func:`fundamental_hz`). An ideal string of sounding length
``L``, pulled with ``T``, of ``μ`` kilograms a metre, sounds its lowest tone at
``f₁ = (1/2L)·√(T/μ)`` and its harmonics at ``fₙ = n·f₁`` (Mersenne's laws, as
Wikipedia's "String vibration" gives them). The fret leaves the share ``s`` of
the open length ``L₀`` sounding, ``L = s·L₀``: ``f₁ ∝ 1/s``, two thirds a fifth
(3 : 2), half an octave (2 : 1).

**The pluck** (:func:`swing_m`). Pulled aside by ``h`` at ``p = β·L`` from the
bridge and let go from rest, the string starts as a triangle. Its sine series
is ``y(x, t) = Σ aₙ·sin(nπx/L)·cos(2πfₙt)`` with
``aₙ = 2hL²/(n²π²·p(L − p))·sin(nπp/L) = 2h/(n²π²·β(1 − β))·sin(nπβ)``
(Russell's "The Plucked Fixed-Fixed String"). Each harmonic gets as much as its
own shape is high at the pluck point, over ``n²``: a harmonic with a node there
gets nothing (Young's law, as Helmholtz gives it). Plucked in the middle, every
even harmonic is missing; at a fifth of the length, the fifth and the tenth.

**The motion, exactly** (:func:`place_m`, :func:`corners`). The series is not
needed to draw the string: released from rest, it is the mean of the triangle,
continued oddly and with period ``2L``, carried left and right at
``v = √(T/μ)`` (d'Alembert's formula): ``y = ½·[y₀*(x − vt) + y₀*(x + vt)]``.
The string stays straight between two kinks that run apart from the pluck
point, reflect at the ends and meet again, round the parallelogram of the
triangle and its mirror image; after half a period the string is the triangle
turned over and mirrored end for end, ``y(x, 1/2f₁) = −y₀(L − x)``.

**What the body hears** (:func:`pull_n`). A string moves almost no air; the
sounding box is driven by the string's pull on the bridge, the tension times
the string's slope there, ``T·∂y/∂x`` at ``x = 0``. Its ``n``-th harmonic is
``Fₙ = T·(nπ/L)·aₙ``: ``n`` times what the swing alone would say, so the pull
falls as ``1/n`` where the swing falls as ``1/n²``. The page plays these.

**The ring-down** (:func:`ring_down`), assumed and said: a real string loses
its higher harmonics first. The page lets the ``n``-th fade as
``e^(−n·t/τ)`` with ``τ`` = 2 s, not computed from the string, its air or its
bridge.

**The exhibit's string** (:class:`PluckedString`). A steel string a metre long
between nut and bridge, 2.5 g a metre, pulled with 121 N:
220 m/s, 110 Hz open, the A two octaves below 440 Hz. The page starts plucking
it a fifth of its length from the bridge, 5 mm high.

**What it leaves out.** The string's stiffness, which lifts its higher
harmonics a little above whole multiples (inharmonicity); the stretch a pluck
adds to the tension, kept small here by holding the string's slope under a
tenth; the finger or the plectrum, which leave no sharp corner and touch the
string over a width; the bridge's give and the box's own resonances; the loss
of every harmonic, which the drawing leaves out altogether (slowed down as the
page shows it, a real string would take minutes to ring down) and the sound
only assumes; the
swing out of the drawing's plane.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The exhibit's string: a metre from nut to bridge, 2.5 g a metre, 121 N:
#: 220 m/s and 110 Hz open.
LENGTH_M = 1.0
TENSION_N = 121.0
DENSITY_KG_M = 0.0025

#: The page's first pluck: a fifth of the sounding length from the bridge, 5 mm high.
AT = 0.2
HEIGHT_M = 0.005

#: The harmonics the page names and draws, and those the speaker plays.
HARMONICS = 12
PLAYED = 16

#: The sound's ring-down, assumed: the first harmonic falls to 1/e in this
#: long, the n-th n times faster.
DECAY_S = 2.0

#: The bounds. The fret leaves at least a quarter of the string sounding (two
#: octaves up); a pluck at least a twentieth of the sounding length from
#: either end, at most a centimetre high, and never steeper than a tenth, so
#: the tension stays the tension (the model's straight, unstretched string).
SHORTEST_STOP = 0.25
NEAREST_END = 0.05
HIGHEST_M = 0.01
STEEPEST = 0.1

#: How near a whole number ``n·β`` must be for the harmonic to count as missing:
#: the page's pluck points lie on a grid of 1/120, the float's last bits off.
_WHOLE = 1e-9


@dataclass(frozen=True)
class PluckedString:
    #: L₀: the open string, nut to bridge.
    length_m: float = LENGTH_M
    #: T: what it is pulled with.
    tension_n: float = TENSION_N
    #: μ: its mass per metre.
    density_kg_m: float = DENSITY_KG_M

    def __post_init__(self) -> None:
        if not 0.3 <= self.length_m <= 2:
            raise ValueError("the string runs 30 cm to 2 m from nut to bridge")
        if not 10 <= self.tension_n <= 500:
            raise ValueError("the string is pulled with 10 to 500 N")
        if not 0.0002 <= self.density_kg_m <= 0.05:
            raise ValueError("the string weighs 0.2 to 50 g a metre")


@dataclass(frozen=True)
class Pluck:
    #: β: where it is plucked, a share of the sounding length from the bridge.
    at: float = AT
    #: h: how far it is pulled aside there, up (positive) or down.
    height_m: float = HEIGHT_M
    #: s: the share of the open length left sounding by the fret; 1 open.
    stop: float = 1.0

    def __post_init__(self) -> None:
        if not NEAREST_END <= self.at <= 1 - NEAREST_END:
            raise ValueError(
                f"the string is plucked {NEAREST_END:g} to {1 - NEAREST_END:g} of its length from the bridge"
            )
        if not 0 < abs(self.height_m) <= HIGHEST_M:
            raise ValueError(f"a pluck pulls the string aside by more than nothing and at most {HIGHEST_M:g} m")
        if not SHORTEST_STOP <= self.stop <= 1:
            raise ValueError(f"the fret leaves {SHORTEST_STOP:g} to all of the string sounding")


def sounding_m(string: PluckedString, pluck: Pluck) -> float:
    """``L = s·L₀``: the length between the fret and the bridge. Refuses a pluck
    steeper than :data:`STEEPEST` on it, where the string would stretch."""
    length = pluck.stop * string.length_m
    if abs(pluck.height_m) > STEEPEST * min(pluck.at, 1 - pluck.at) * length:
        raise ValueError(f"a pluck so high so near an end bends the string steeper than {STEEPEST:g}")
    return length


def wave_speed_m_s(string: PluckedString) -> float:
    """``v = √(T/μ)``."""
    return math.sqrt(string.tension_n / string.density_kg_m)


def fundamental_hz(string: PluckedString, pluck: Pluck) -> float:
    """``f₁ = (1/2L)·√(T/μ)`` on the sounding length."""
    return wave_speed_m_s(string) / (2 * sounding_m(string, pluck))


def _harmonic(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or n < 1:
        raise ValueError("a harmonic has a whole number, at least 1")


def _sin_pi(x: float) -> float:
    """``sin(πx)``, taken from the nearest whole number of half-turns, so a
    pluck point on the grid gives a node's nought exactly where ``n·β`` is a
    whole float."""
    k = math.floor(x + 0.5)
    s = math.sin(math.pi * (x - k))
    return (-s if k % 2 else s) + 0.0


def swing_m(pluck: Pluck, n: int) -> float:
    """``aₙ = 2h/(n²π²·β(1 − β))·sin(nπβ)``: the ``n``-th harmonic's swing,
    signed, the same on any length."""
    _harmonic(n)
    beta = pluck.at
    return 2 * pluck.height_m / (n * n * math.pi**2 * beta * (1 - beta)) * _sin_pi(n * beta)


def pull_n(string: PluckedString, pluck: Pluck, n: int) -> float:
    """``Fₙ = T·(nπ/L)·aₙ``: the ``n``-th harmonic of the string's pull on the
    bridge, signed, its tension times the ``n``-th mode's slope there."""
    return string.tension_n * n * math.pi / sounding_m(string, pluck) * swing_m(pluck, n)


def missing(pluck: Pluck, count: int = HARMONICS) -> tuple[int, ...]:
    """The harmonics up to ``count`` with a node at the pluck point: ``n·β``
    whole (Young's law)."""
    _harmonic(count)
    return tuple(n for n in range(1, count + 1) if abs(n * pluck.at - math.floor(n * pluck.at + 0.5)) < _WHOLE)


def heard(string: PluckedString, pluck: Pluck, count: int = PLAYED) -> tuple[float, ...]:
    """Each harmonic's pull on the bridge, up to ``count``, as a share of the
    strongest: what the speaker plays, before the ring-down."""
    _harmonic(count)
    pulls = [abs(pull_n(string, pluck, n)) for n in range(1, count + 1)]
    strongest = max(pulls)
    return tuple(p / strongest for p in pulls)


def ring_down(n: int, since_s: float) -> float:
    """``e^(−n·t/τ)``, assumed: the ``n``-th harmonic's share left ``since_s``
    after the pluck."""
    _harmonic(n)
    if not (math.isfinite(since_s) and since_s >= 0):
        raise ValueError("a ring-down is counted from the pluck on")
    return math.exp(-n * since_s / DECAY_S)


def _initial(pluck: Pluck, u: float) -> float:
    """The triangle at ``u`` lengths from the bridge, ``0 ≤ u ≤ 1``."""
    beta, h = pluck.at, pluck.height_m
    return h * u / beta if u <= beta else h * (1 - u) / (1 - beta)


def _continued(pluck: Pluck, u: float) -> float:
    """``y₀*``: the triangle continued oddly about each end, period 2 lengths."""
    w = u % 2.0
    return _initial(pluck, w) if w <= 1 else -_initial(pluck, 2 - w)


def _shift(cycles: float) -> float:
    if not math.isfinite(cycles):
        raise ValueError("the string has swung a finite number of times")
    # In a period each wave runs twice the length there and back.
    return 2 * (cycles % 1.0)


def place_m(pluck: Pluck, xi: float, cycles: float) -> float:
    """``y = ½·[y₀*(ξ − 2θ) + y₀*(ξ + 2θ)]``: the string at ``ξ = x/L`` from the
    bridge, ``θ = f₁·t`` periods after it was let go (d'Alembert's formula)."""
    if not 0 <= xi <= 1:
        raise ValueError("a place on the string lies between the bridge (0) and the fret (1)")
    shift = _shift(cycles)
    if xi in (0, 1):
        # The ends are held: the two waves cancel there, to the last bit.
        return 0.0
    return 0.5 * (_continued(pluck, xi - shift) + _continued(pluck, xi + shift))


def corners(pluck: Pluck, cycles: float) -> tuple[tuple[float, float], ...]:
    """The string's ends and kinks, ``(ξ, y)`` from the bridge on, ``θ`` periods
    after the pluck: straight between them, so the line through them is the
    string, exactly. A kink of either wave stands where ``ξ ∓ 2θ`` meets ``±β``
    again, every two lengths."""
    shift = _shift(cycles)
    found = {0.0, 1.0}
    for s in (shift, -shift):
        for c in (pluck.at, -pluck.at):
            xi = (c + s) % 2.0
            if xi <= 1:
                found.add(xi)
    return tuple((xi, place_m(pluck, xi, cycles)) for xi in sorted(found))


@dataclass(frozen=True)
class PluckFigures:
    #: L: between the fret and the bridge.
    sounding_m: float
    wave_speed_m_s: float
    fundamental_hz: float
    #: f₁ over the open string's, ``1/s``, and the same in cents.
    ratio: float
    cents: float
    #: a₁ … a₁₂: each harmonic's swing, signed.
    swings_m: tuple[float, ...]
    #: F₁ … F₁₂: each harmonic's pull on the bridge, signed.
    pulls_n: tuple[float, ...]
    #: The harmonics up to the twelfth with a node at the pluck point.
    missing: tuple[int, ...]


def figures(string: PluckedString, pluck: Pluck) -> PluckFigures:
    """The page's numbers for ``pluck`` on ``string``."""
    return PluckFigures(
        sounding_m=sounding_m(string, pluck),
        wave_speed_m_s=wave_speed_m_s(string),
        fundamental_hz=fundamental_hz(string, pluck),
        ratio=1 / pluck.stop,
        cents=1200 * math.log2(1 / pluck.stop),
        swings_m=tuple(swing_m(pluck, n) for n in range(1, HARMONICS + 1)),
        pulls_n=tuple(pull_n(string, pluck, n) for n in range(1, HARMONICS + 1)),
        missing=missing(pluck),
    )
