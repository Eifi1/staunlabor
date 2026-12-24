"""Where the blow does not sting: a rod held near one end and struck along its length.

The exhibit (the page ``sweetspot``) is a stick lying loose. A blow across it
drives its middle forward and at the same time turns it, and near the handle the
two work against each other: struck at one place, the *centre of percussion*, the
handle stays where it is for that instant. Besides, the stick bends and quivers;
struck at a *node* of that quiver, it does not. A bat's or racket's "sweet spot"
is looked for at the one or the other.

**The rod** (:class:`Rod`) is the wooden beam R. Cross struck with a tennis ball
("Center of percussion of hand-held implements", *Am. J. Phys.* 72, 622, 2004):
72 cm, 328 g, uniform. On it a weight as small as a point can be moved; put
where a hand holds, it stands for the hand's mass, as in his reckoning (0.5 kg,
7 cm from the end).

**The jolt** (:func:`jolt_m_s`). A blow of impulse ``J``, ``b`` beyond the centre of
mass, gives a point ``p`` on its other side ``v = J·(1/M − p·b/I)`` (Cross's eq. 4;
English Wikipedia, "Center of percussion"). It is naught at ``b = I/(p·M)``
(:func:`percussion_m`), for a uniform rod held at its end two thirds along. The
same length ``p + b`` is that of the string pendulum which swings as fast as the
rod hung there (:func:`swing_s`). If an axle holds the point fast instead, it has
to give ``−v/(1/M + p²/I)`` (:func:`axle_ns`, derived).

**The quiver** (:func:`buzz_m_s`). Both ends free, the beam's shapes solve
``φ⁗ = λ⁴·φ``, and across the weight ``φ‴`` leaps by ``λ⁴·(m/M_rod)·φ``. Bare, that is
``cosh λ·cos λ = 1`` (English Wikipedia, "Euler–Bernoulli beam theory"). Only the
lowest shape is kept: Cross saw no other of significance with his tennis ball.
Scaled so that its square, weighed with the mass, comes to one rod's mass, the
shape takes ``J·φ(x)·φ(g)/M_rod`` from a blow at ``x`` to the grip ``g`` (derived: the
blow's work on one mode). Its pitch is Cross's measured 193 Hz times ``(λ/λ₀)²``.

**Where the thing is more than the model.** The blow has no length here. Cross's
tennis ball stayed on for about 8 ms, longer than the quiver's swing, and a slow
push excites it much less: the model's quiver is the most there could be. The
rod is loose, and nothing pulls at it but the blow and the weight; a real hand is
wide and soft, damps the quiver and pushes back. Cross found that in the hand the
centre of percussion is no sharp place any more, and that the blow which felt
best was the one on the node. No shear, no strings, no ball, no higher shapes.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

#: Standard gravity, m/s².
G0 = 9.80665
#: The blow, N·s (assumed): what a tennis ball of 57 g at 17.5 m/s has when it stops dead.
BLOW_NS = 1.0
#: The bare beam's lowest pitch, measured (Cross 2004), and its root of cosh λ·cos λ = 1.
BARE_HZ = 193.0
BARE_ROOT = 4.730040744862704
#: A hand as Cross reckons it: its mass, and how far its middle is from the end.
HAND_KG = 0.5
HAND_AT_M = 0.07
#: Where the lowest root is looked for: a weight only ever lowers it, and never under 3.75.
ROOT_FROM, ROOT_TO = 3.7, 4.74
#: Slices of the scan for nodes, and of Simpson's rule on either side of the weight.
SCAN = 240
SLICES = 64

State = tuple[float, float, float, float]


@dataclass(frozen=True)
class Rod:
    length_m: float = 0.72
    mass_kg: float = 0.328
    #: The weight that is moved along it, and how far from the handle's end it sits.
    weight_kg: float = 0.0
    weight_at_m: float = HAND_AT_M
    #: The point of the handle where the hand feels it, and where the blow falls, from the same end.
    grip_m: float = 0.02
    hit_m: float = 0.66

    def __post_init__(self) -> None:
        if not (math.isfinite(self.length_m) and 0.1 <= self.length_m <= 3):
            raise ValueError("the rod is 0.1 to 3 m long")
        if not (math.isfinite(self.mass_kg) and 0.01 <= self.mass_kg <= 10):
            raise ValueError("the rod has 0.01 to 10 kg")
        if not (math.isfinite(self.weight_kg) and 0 <= self.weight_kg <= 1_000):
            raise ValueError("the weight has naught to 1000 kg")
        for at in (self.weight_at_m, self.grip_m, self.hit_m):
            _on(self.length_m, at)


def _on(length_m: float, x_m: float) -> None:
    if not (math.isfinite(x_m) and 0 <= x_m <= length_m):
        raise ValueError("a place on the rod lies between its ends")


def middle_m(r: Rod) -> float:
    """The centre of mass, from the handle's end."""
    return (r.mass_kg * r.length_m / 2 + r.weight_kg * r.weight_at_m) / (r.mass_kg + r.weight_kg)


def inertia_kg_m2(r: Rod) -> float:
    """The moment of inertia about the centre of mass."""
    c = middle_m(r)
    rod = r.mass_kg * (r.length_m * r.length_m / 12 + (r.length_m / 2 - c) ** 2)
    return rod + r.weight_kg * (r.weight_at_m - c) ** 2


def jolt_m_s(r: Rod, x_m: float) -> float:
    """How fast the blow sets the place ``x_m`` moving, the bending left out; with the blow is positive."""
    _on(r.length_m, x_m)
    c = middle_m(r)
    return BLOW_NS * (1 / (r.mass_kg + r.weight_kg) + (x_m - c) * (r.hit_m - c) / inertia_kg_m2(r))


def percussion_m(r: Rod) -> float | None:
    """The centre of percussion for the grip, from the handle's end; ``None`` where it is not on the rod."""
    c = middle_m(r)
    lever = (c - r.grip_m) * (r.mass_kg + r.weight_kg)
    if lever == 0:
        return None
    at = c + inertia_kg_m2(r) / lever
    return at if 0 <= at <= r.length_m else None


def swing_s(r: Rod) -> float | None:
    """One small swing to and fro of the rod hung at the grip; ``None`` hung at or above its middle's place."""
    p = middle_m(r) - r.grip_m
    if p <= 0:
        return None
    mass = r.mass_kg + r.weight_kg
    return 2 * math.pi * math.sqrt((inertia_kg_m2(r) + mass * p * p) / (mass * G0 * p))


def axle_ns(r: Rod) -> float:
    """The impulse an axle through the grip gives the rod to stay put; against the blow is negative."""
    p = middle_m(r) - r.grip_m
    return -jolt_m_s(r, r.grip_m) / (1 / (r.mass_kg + r.weight_kg) + p * p / inertia_kg_m2(r))


def _cross(y: State, z: float) -> State:
    """``(φ, φ′/λ, φ″/λ², φ‴/λ³)`` carried ``z = λ·Δξ`` along the bare beam (Krylov's functions)."""
    ch, sh, co, si = math.cosh(z), math.sinh(z), math.cos(z), math.sin(z)
    s, t, u, v = (ch + co) / 2, (sh + si) / 2, (ch - co) / 2, (sh - si) / 2
    a, b, c, d = y
    return (
        a * s + b * t + c * u + d * v,
        a * v + b * s + c * t + d * u,
        a * u + b * v + c * s + d * t,
        a * t + b * u + c * v + d * s,
    )


def _state(lam: float, share: float, at: float, start: State, xi: float) -> State:
    """The state at ``xi`` from the handle's end on, over the weight: ``share`` rods heavy, at ``at``."""
    if xi <= at:
        return _cross(start, lam * xi)
    y = _cross(start, lam * at)
    return _cross((y[0], y[1], y[2], y[3] + lam * share * y[0]), lam * (xi - at))


def _far(lam: float, share: float, at: float) -> tuple[State, State]:
    """The far end's state for the handle's end let go shifted, and let go tilted (both free of force).
    A weight on the very tip still has its leap to make."""
    ends = []
    for start in ((1.0, 0.0, 0.0, 0.0), (0.0, 1.0, 0.0, 0.0)):
        y = _state(lam, share, at, start, 1.0)
        ends.append((y[0], y[1], y[2], y[3] + lam * share * y[0]) if at >= 1 else y)
    return ends[0], ends[1]


def _loose(lam: float, share: float, at: float) -> float:
    """Naught where the far end is free of torque and force too."""
    a, b = _far(lam, share, at)
    return a[2] * b[3] - a[3] * b[2]


def _halved(f: Callable[[float], float], lo: float, hi: float) -> float:
    """The root between ``lo`` and ``hi``, halved until the bracket cannot be."""
    low = f(lo)
    while True:
        mid = (lo + hi) / 2
        if mid in (lo, hi):
            return mid
        if (f(mid) > 0) == (low > 0):
            lo = mid
        else:
            hi = mid


@lru_cache(maxsize=256)
def _mode(share: float, at: float) -> tuple[float, float, float]:
    """The lowest root, how much tilt goes with a shift of one at the handle's end, and the scale."""
    lam = _halved(lambda x: _loose(x, share, at), ROOT_FROM, ROOT_TO)
    a, b = _far(lam, share, at)
    tilt = -a[2] / b[2]
    start = (1.0, tilt, 0.0, 0.0)

    def square(xi: float) -> float:
        return _state(lam, share, at, start, xi)[0] ** 2

    total = share * square(at)
    for lo, hi in ((0.0, at), (at, 1.0)):
        h = (hi - lo) / SLICES
        for k in range(SLICES + 1):
            total += (1 if k in (0, SLICES) else 4 if k % 2 else 2) * square(lo + k * h) * h / 3
    return lam, tilt, 1 / math.sqrt(total)


def root(r: Rod) -> float:
    """``λ`` of the lowest shape."""
    return _mode(r.weight_kg / r.mass_kg, r.weight_at_m / r.length_m)[0]


def shape(r: Rod, x_m: float) -> float:
    """The lowest shape at ``x_m``, positive at the handle's end; ±2 at the bare rod's ends."""
    _on(r.length_m, x_m)
    share, at = r.weight_kg / r.mass_kg, r.weight_at_m / r.length_m
    lam, tilt, scale = _mode(share, at)
    return scale * _state(lam, share, at, (1.0, tilt, 0.0, 0.0), x_m / r.length_m)[0]


def nodes_m(r: Rod) -> list[float]:
    """The places the quiver leaves at rest, from the handle's end."""
    out = []
    step = r.length_m / SCAN
    for k in range(SCAN):
        lo, hi = k * step, min(r.length_m, (k + 1) * step)
        if (shape(r, lo) > 0) != (shape(r, hi) > 0):
            out.append(_halved(lambda x: shape(r, x), lo, hi))
    return out


def buzz_hz(r: Rod) -> float:
    """The quiver's pitch: Cross's 193 Hz, lowered by the weight."""
    return BARE_HZ * (root(r) / BARE_ROOT) ** 2


def buzz_m_s(r: Rod, x_m: float) -> float:
    """How fast the quiver swings the place ``x_m`` at the start; its size is the swing's most."""
    return BLOW_NS * shape(r, r.hit_m) * shape(r, x_m) / r.mass_kg


def bend_m(r: Rod, x_m: float, t_s: float) -> float:
    """How far the quiver has the place ``x_m`` off the straight rod ``t_s`` after the blow."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the time counts from the blow on")
    turns = 2 * math.pi * buzz_hz(r)
    return buzz_m_s(r, x_m) * math.sin(turns * t_s) / turns


@dataclass(frozen=True)
class SweetspotFigures:
    middle_m: float
    inertia_kg_m2: float
    #: From the handle's end; the node is the one farthest from it.
    percussion_m: float | None
    node_m: float
    #: At the grip: the throw (with the blow positive), the quiver's fastest, its pitch.
    jolt_m_s: float
    buzz_m_s: float
    buzz_hz: float
    axle_ns: float
    swing_s: float | None


def figures(r: Rod) -> SweetspotFigures:
    """The page's numbers for ``r``."""
    return SweetspotFigures(
        middle_m=middle_m(r),
        inertia_kg_m2=inertia_kg_m2(r),
        percussion_m=percussion_m(r),
        node_m=nodes_m(r)[-1],
        jolt_m_s=jolt_m_s(r, r.grip_m),
        buzz_m_s=abs(buzz_m_s(r, r.grip_m)),
        buzz_hz=buzz_hz(r),
        axle_ns=axle_ns(r),
        swing_s=swing_s(r),
    )
