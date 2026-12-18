"""The tuning fork's pure tone: its overtones die fast, the fundamental stays, and not everywhere.

The exhibit is a large steel tuning fork. Struck hard, it clangs: its lowest
tone comes with overtones far above it, not whole multiples of it. The
overtones die within a second or two; what stays is a pure tone, and turned
by the ear, the fork is loud in some directions and nearly silent in others.

**The tines** (:class:`Fork`, :func:`frequency_hz`). Each tine a clamped-free
Euler–Bernoulli beam, held at the yoke and free at its tip, swinging in the
plane of the fork, the two tines always against each other (Rossing, Russell
& Brown 1992: the symmetrical modes are two cantilever beams). Its modes need
``cosh(βL)·cos(βL) + 1 = 0`` (Wikipedia's "Euler–Bernoulli beam theory"),
whose roots ``β_n·L`` = 1.8751, 4.6941, 7.8548 are found here by a scan for a
change of sign and halving (:func:`root`); a mode swings at
``f_n = (β_n·L)²/(2π·L²)·√(E·I/μ)``, ``I/A = b²/12`` for a tine of
rectangular section ``b`` thick along its swing (Wikipedia's "Tuning fork").
The overtones stand at ``(β_n/β_1)²`` = 6.267 and 17.547 times the
fundamental (:func:`ratio`); a string's are 2 and 3.

**The modes' shapes** (:func:`shape`, :func:`nodes`).
``φ_n(ξ) = cosh β_nξ − cos β_nξ − σ_n·(sinh β_nξ − sin β_nξ)``,
``σ_n = (cosh β_n + cos β_n)/(sinh β_n + sin β_n)``, ``ξ = x/L`` from the yoke
(Wikipedia's shape with ``A₁ = 1``): its square averages 1 over the tine and
its tip swings ±2, both checked by the tests. The clang's node lies at
0.783 of the tine, about a fifth of it from the tip.

**The blow** (:class:`Strike`, :func:`pulse`, :func:`swings`). A blow at
``ξ₀`` pushes each mode in proportion to its own shape there, ``φ_n(ξ₀)``,
times what the blow's force holds at the mode's frequency: a force rising and
falling as half a sine in the contact time ``T`` holds
``S = |cos(π·f·T)/(1 − (2fT)²)|`` of its impulse at ``f`` (its Fourier
transform, derived; the half sine is assumed). Short (a hard mallet) it holds
every mode alike; long (a soft one) it misses the overtones. Each mode's
energy after the blow is then ``∝ (φ_n(ξ₀)·S_n)²``, since every shape's square
averages 1: struck at the tip by a short blow, every mode gets the same
energy; struck at the clang's node, the clang none. The page gives each
mode's swing as the square root of its energy over the fundamental's.

**The losses** (:func:`decay_s`). Every mode loses the same share of its
energy in a swing, the quality factor ``Q`` = 1000 (Wikipedia's "Q factor":
"Tuning forks have quality factors around 1000"), so each swing's amplitude
falls as ``e^(−t/τ)``, ``τ = 2Q/ω = Q/(π·f)``. An overtone at 6.27 times the
frequency dies 6.27 times as fast. That every mode keeps the same ``Q`` is
assumed: the source gives one ``Q`` for a fork.

**The sound around it** (:func:`pattern`, :func:`quietest_deg`). In its
fundamental mode a fork is a linear quadrupole, two dipoles against each other
on one line (Russell 2000, *Am. J. Phys.* 68, 1139, eq. 4):
``p = (A/r)·[(1 − 3cos²θ)·(ik/r − 1/r² + k²/3) − k²/3]``, ``θ`` from the line
through the tines. Close by (``kr ≪ 1``) it is ``∝ 3cos²θ − 1``, quiet at
54.7° and half as loud across the tines as along them; far off (``kr ≫ 1``)
``∝ cos²θ``, quiet across them. The page gives the pattern over its value
along the tines, at the ear's distance; each overtone, its tines also against
each other, radiates with the same pattern at its own ``k`` (derived). The
quietest direction is in closed form: with ``u = 1 − 3cos²θ`` the pattern is
``|u·B − b|``, ``B = a + i·kr``, ``a = (kr)²/3 − 1``, ``b = (kr)²/3``, least at
``u = a·b/(a² + (kr)²)`` (derived; within ``[−2, 1]`` for every ``kr``).

**The page's fork.** Steel (200 GPa, 7900 kg/m³), tines 50 cm long and 4 cm
thick: 130.05 Hz, the clang 815.0 Hz, the third mode 2282 Hz; ``τ`` 2.45,
0.39 and 0.14 s. It starts struck hard at the tip, heard 5 cm from the
tines, along their line.

**What it leaves out.** How well each mode sends its energy into the air and
how the ear weighs it: the page gives each mode's energy, and its sound plays
it as it is. The yoke's and the stem's give, and the hand. The modes above
the third, the modes across the fork's plane and those where both tines swing
the same way. Swings so wide that the tines stiffen, and the octave a stem
pressed on a table gives. The quadrupole as a point: the tines' spacing small
against the wavelength, which a large fork's overtones are not. The air
between the tines, where a head between them would be.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import cache

#: Steel: Young's modulus (A36, Wikipedia's "Young's modulus") and the middle of
#: the density's usual range, 7750 to 8050 kg/m³ (Wikipedia's "Steel").
YOUNGS_PA = 200e9
DENSITY_KG_M3 = 7900.0
#: The page's fork: tines 50 cm long, 4 cm thick along their swing.
LENGTH_M = 0.5
THICKNESS_M = 0.04
#: Every mode's quality factor: a tuning fork's, "around 1000".
QUALITY = 1000.0
#: The speed of sound, as Russell takes it.
SOUND_M_S = 343.0
#: The modes the page keeps: the fundamental, the clang and the third.
MODES = 3
#: The blow's contact time, a soft (rubber) and a hard (metal) mallet: assumed.
SOFT_S = 2e-3
HARD_S = 5e-5
#: The page's start: struck hard at the tip, heard 5 cm away along the tines.
START_AT = 1.0
START_DISTANCE_M = 0.05
START_TURN_DEG = 0.0
#: "Pure": every overtone this far below the fundamental, a hundredth of its swing.
PURE_DB = 40.0
#: The quietest a level is given, dB: a quiet direction's own level is −∞ close by.
FLOOR_DB = -120.0
#: The lowest a blow may land, a share of the tine from the yoke.
STRIKE_LEAST = 0.05
#: A tine is a beam while it is this many times as long as it is thick.
SLENDER = 5.0

#: The scan that brackets a root: the roots lie about π apart.
_SCAN = 0.25
#: The scan that brackets a node along the tine.
_NODE_SCAN = 0.01


@dataclass(frozen=True)
class Fork:
    #: L: a tine's length, from the yoke to its tip.
    length_m: float = LENGTH_M
    #: b: its thickness along its swing.
    thickness_m: float = THICKNESS_M
    #: E and ρ: the metal's.
    youngs_pa: float = YOUNGS_PA
    density_kg_m3: float = DENSITY_KG_M3

    def __post_init__(self) -> None:
        if not 0.05 <= self.length_m <= 2:
            raise ValueError("a tine is 5 cm to 2 m long")
        if not 0.001 <= self.thickness_m <= 0.2:
            raise ValueError("a tine is 1 mm to 20 cm thick")
        if self.length_m < SLENDER * self.thickness_m:
            raise ValueError(f"a tine is at least {SLENDER:g} times as long as it is thick")
        if not 1e9 <= self.youngs_pa <= 1e12:
            raise ValueError("the metal's modulus is 1 to 1000 GPa")
        if not 500 <= self.density_kg_m3 <= 25_000:
            raise ValueError("the metal weighs 500 to 25,000 kg a cubic metre")


@dataclass(frozen=True)
class Strike:
    #: ξ₀: where the blow lands, a share of the tine from the yoke.
    at: float = START_AT
    #: T: how long the mallet touches the tine.
    contact_s: float = HARD_S

    def __post_init__(self) -> None:
        if not (math.isfinite(self.at) and STRIKE_LEAST <= self.at <= 1):
            raise ValueError(f"a blow lands from {STRIKE_LEAST:g} of the tine to its tip")
        if not 1e-6 <= self.contact_s <= 0.05:
            raise ValueError("a mallet touches the tine for 1 µs to 50 ms")


@dataclass(frozen=True)
class Ear:
    #: r: from the middle between the tines.
    distance_m: float = START_DISTANCE_M
    #: θ: the ear's direction from the line through the tines, degrees.
    turn_deg: float = START_TURN_DEG

    def __post_init__(self) -> None:
        if not 0.01 <= self.distance_m <= 10:
            raise ValueError("the ear is 1 cm to 10 m from the fork")
        if not math.isfinite(self.turn_deg):
            raise ValueError("the fork is turned by a finite angle")


def _count(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or n < 1:
        raise ValueError("a mode is counted from 1")


def _clamped(x: float) -> float:
    """``cos x + 1/cosh x``: naught where ``cosh x·cos x + 1`` is, without the
    overflow of ``cosh`` far out."""
    return math.cos(x) + 1 / math.cosh(x)


def root(n: int) -> float:
    """``β_n·L``: the ``n``-th root of ``cosh(βL)·cos(βL) + 1 = 0``, bracketed
    by a scan in steps of :data:`_SCAN` and halved until the bracket cannot be
    halved."""
    _count(n)
    return _root(n)


@cache
def _root(n: int) -> float:
    """Kept once found: a cache would take ``True`` for 1, so :func:`root`
    checks first."""
    x, before, seen = _SCAN, _clamped(_SCAN), 0
    while True:
        after = _clamped(x + _SCAN)
        if (after > 0) != (before > 0):
            seen += 1
            if seen == n:
                return _halved(_clamped, x, x + _SCAN, before)
        x, before = x + _SCAN, after


def _halved(f: Callable[[float], float], lo: float, hi: float, at_lo: float) -> float:
    while True:
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            return mid
        value = f(mid)
        if value == 0:
            return mid
        if (value > 0) == (at_lo > 0):
            lo, at_lo = mid, value
        else:
            hi = mid


def ratio(n: int) -> float:
    """``f_n/f_1 = (β_n/β_1)²``: the same on any fork."""
    return (root(n) / root(1)) ** 2


def stiffness_m2_s(fork: Fork) -> float:
    """``√(E·I/μ) = b·√(E/(12ρ))``: a rectangular tine's ``I/A = b²/12``."""
    return fork.thickness_m * math.sqrt(fork.youngs_pa / (12 * fork.density_kg_m3))


def frequency_hz(fork: Fork, n: int) -> float:
    """``f_n = (β_n·L)²/(2π·L²)·√(E·I/μ)``."""
    return root(n) ** 2 / (2 * math.pi * fork.length_m**2) * stiffness_m2_s(fork)


def _sigma_parts(beta: float) -> tuple[float, float]:
    """``σ`` and ``1 − σ``, the second without the loss of ``1 − σ`` when ``σ``
    is nearly 1: ``1 − σ = (sin β − cos β − e^(−β))/(sinh β + sin β)``."""
    below = math.sinh(beta) + math.sin(beta)
    return (math.cosh(beta) + math.cos(beta)) / below, (math.sin(beta) - math.cos(beta) - math.exp(-beta)) / below


def shape(n: int, xi: float) -> float:
    """``φ_n(ξ) = cosh βξ − cos βξ − σ·(sinh βξ − sin βξ)``, ``ξ`` from the
    yoke: written as ``((1 − σ)·e^(βξ) + (1 + σ)·e^(−βξ))/2 − cos βξ + σ·sin βξ``,
    so the large ``cosh`` and ``sinh`` do not cancel."""
    if not (math.isfinite(xi) and 0 <= xi <= 1):
        raise ValueError("a place on the tine lies from the yoke to the tip")
    beta = root(n)
    sigma, rest = _sigma_parts(beta)
    z = beta * xi
    return (rest * math.exp(z) + (1 + sigma) * math.exp(-z)) / 2 - math.cos(z) + sigma * math.sin(z)


def nodes(n: int) -> tuple[float, ...]:
    """Where the ``n``-th mode stands still along the tine, shares from the
    yoke: ``n − 1`` of them, bracketed in steps of :data:`_NODE_SCAN` and
    halved."""
    _count(n)
    found: list[float] = []
    before = shape(n, _NODE_SCAN)
    k = 1
    while len(found) < n - 1:
        after = shape(n, (k + 1) * _NODE_SCAN)
        if (after > 0) != (before > 0):
            found.append(_halved(lambda xi: shape(n, xi), k * _NODE_SCAN, (k + 1) * _NODE_SCAN, before))
        k, before = k + 1, after
    return tuple(found)


def _sinc(z: float) -> float:
    return 1.0 if z == 0 else math.sin(z) / z


def pulse(f_hz: float, contact_s: float) -> float:
    """``|cos(π·f·T)/(1 − (2fT)²)|``: what a half sine of force ``T`` long holds
    at ``f``, over its impulse; written ``(π/2)/(1 + u)·sinc(π(1 − u)/2)``,
    ``u = 2fT``, which has no hole at ``u = 1`` (there it is ``π/4``)."""
    if not (math.isfinite(f_hz) and f_hz >= 0):
        raise ValueError("a frequency is naught or more")
    if not (math.isfinite(contact_s) and contact_s > 0):
        raise ValueError("a contact lasts longer than naught")
    u = 2 * f_hz * contact_s
    return abs(math.pi / 2 / (1 + u) * _sinc(math.pi * (1 - u) / 2))


def decay_s(fork: Fork, n: int) -> float:
    """``τ_n = 2Q/ω_n = Q/(π·f_n)``: the time its swing falls to ``1/e``."""
    return QUALITY / (math.pi * frequency_hz(fork, n))


def _time(t_s: float) -> None:
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from the blow on")


def _given(fork: Fork, strike: Strike) -> tuple[float, ...]:
    """``|φ_n(ξ₀)·S(f_n, T)|`` for each kept mode: its swing after the blow, up
    to the blow's strength."""
    return tuple(abs(shape(n, strike.at) * pulse(frequency_hz(fork, n), strike.contact_s)) for n in range(1, MODES + 1))


def swings(fork: Fork, strike: Strike, t_s: float) -> tuple[float, ...]:
    """Each kept mode's swing ``t_s`` after the blow, over the fundamental's
    right after it: the square root of their energies' ratio."""
    _time(t_s)
    given = _given(fork, strike)
    return tuple(g / given[0] * math.exp(-t_s / decay_s(fork, n)) for n, g in enumerate(given, start=1))


def wavenumber(f_hz: float) -> float:
    """``k = 2π·f/c`` in air."""
    if not (math.isfinite(f_hz) and f_hz > 0):
        raise ValueError("a tone has a frequency above naught")
    return 2 * math.pi * f_hz / SOUND_M_S


def _kr(kr: float) -> None:
    if not (math.isfinite(kr) and kr > 0):
        raise ValueError("kr is above naught")


def _bracket(kr: float, cos_sq: float) -> complex:
    """Russell's square bracket times ``r²``: ``u·(a + i·kr) − b``."""
    x2 = kr * kr
    return (1 - 3 * cos_sq) * complex(x2 / 3 - 1, kr) - x2 / 3


def pattern(kr: float, turn_deg: float) -> float:
    """The linear quadrupole's pressure ``turn_deg`` from the line through the
    tines, over its value along that line, at ``kr``."""
    _kr(kr)
    if not math.isfinite(turn_deg):
        raise ValueError("an angle is finite")
    c = math.cos(math.radians(turn_deg))
    return abs(_bracket(kr, c * c)) / abs(_bracket(kr, 1.0))


def _least_u(kr: float) -> float:
    x2 = kr * kr
    a, b = x2 / 3 - 1, x2 / 3
    return a * b / (a * a + x2)


def quietest_deg(kr: float) -> float:
    """The quietest direction between 0° and 90°: ``cos²θ = (1 − u)/3`` with
    ``u = a·b/(a² + (kr)²)``."""
    _kr(kr)
    return math.degrees(math.acos(math.sqrt((1 - _least_u(kr)) / 3)))


def decibels(share: float) -> float:
    """``20·log₁₀`` of a swing's or a pressure's share, no lower than
    :data:`FLOOR_DB`."""
    if not (math.isfinite(share) and share >= 0):
        raise ValueError("a share is naught or more")
    return FLOOR_DB if share <= 10 ** (FLOOR_DB / 20) else 20 * math.log10(share)


def heard(fork: Fork, strike: Strike, ear: Ear, t_s: float) -> tuple[float, ...]:
    """Each kept mode at the ear ``t_s`` after the blow: its swing times its
    pattern at its own ``k·r``, over the fundamental's right after the blow
    along the tines' line."""
    return tuple(
        s * pattern(wavenumber(frequency_hz(fork, n)) * ear.distance_m, ear.turn_deg)
        for n, s in enumerate(swings(fork, strike, t_s), start=1)
    )


def pure_s(fork: Fork, strike: Strike, ear: Ear) -> float:
    """From when on every overtone at the ear stays :data:`PURE_DB` under the
    fundamental: for each, ``ln(h_n/h_1·10^(PURE/20))/(1/τ_n − 1/τ_1)``, or
    naught if it starts under it already."""
    at = heard(fork, strike, ear, 0.0)
    slow = 1 / decay_s(fork, 1)
    times = [0.0]
    for n in range(2, MODES + 1):
        over = at[n - 1] / at[0] * 10 ** (PURE_DB / 20)
        if over > 1:
            times.append(math.log(over) / (1 / decay_s(fork, n) - slow))
    return max(times)


@dataclass(frozen=True)
class TuningForkFigures:
    #: The kept modes' tones, and over the fundamental.
    frequencies_hz: tuple[float, ...]
    ratios: tuple[float, ...]
    #: Each mode's swing falls to 1/e in this time.
    decay_s: tuple[float, ...]
    #: Each mode at the ear right after the blow, dB over the fundamental along the tines.
    levels_db: tuple[float, ...]
    #: The fundamental's k·r at the ear, its level there over its level along the tines,
    #: and its quietest direction with the level there.
    kr: float
    at_ear_db: float
    quietest_deg: float
    quietest_db: float
    #: From when on the tone is pure at the ear.
    pure_s: float


def figures(fork: Fork, strike: Strike, ear: Ear) -> TuningForkFigures:
    """The page's numbers for ``fork`` struck by ``strike`` and heard at ``ear``."""
    tones = tuple(frequency_hz(fork, n) for n in range(1, MODES + 1))
    kr = wavenumber(tones[0]) * ear.distance_m
    quiet = quietest_deg(kr)
    return TuningForkFigures(
        frequencies_hz=tones,
        ratios=tuple(ratio(n) for n in range(1, MODES + 1)),
        decay_s=tuple(decay_s(fork, n) for n in range(1, MODES + 1)),
        levels_db=tuple(decibels(h) for h in heard(fork, strike, ear, 0.0)),
        kr=kr,
        at_ear_db=decibels(pattern(kr, ear.turn_deg)),
        quietest_deg=quiet,
        quietest_db=decibels(pattern(kr, quiet)),
        pure_s=pure_s(fork, strike, ear),
    )
