"""The vibrating drumhead: a round membrane's modes, and how a flashing lamp slows and freezes them.

The exhibit is a round membrane stretched over a ring, swinging over a hundred
times a second, far too fast for the eye. Lit only by a lamp whose
flash rate the visitor sets, it seems to swing slowly as the rate nears the
membrane's, and stands still when the two agree: its rings and spokes freeze.

**The membrane** (:class:`Membrane`). The ideal membrane: a sheet with no
stiffness of its own, pulled with the tension ``T`` (newtons per metre of
edge), ``σ`` kilograms a square metre, held at the rim, radius ``a``. Its
small swing ``u`` obeys the wave equation ``∂²u/∂t² = c²·∇²u`` with
``u = 0`` at the rim, waves running at ``c = √(T/σ)`` (Wikipedia's "Vibration
of a circular membrane" writes the tension as the membrane resultant
``N*_rr`` and the mass per area as ``ρh``).

**The modes** (:func:`shape`, :func:`frequency_hz`). Separated in polar
co-ordinates, the swings that keep their shape are
``u_mn = J_m(j_mn·r/a)·cos(mφ)·cos(2π·f_mn·t)``, ``J_m`` Bessel's function of
the first kind and ``j_mn`` its ``n``-th positive zero, so the rim stays still;
they swing at ``f_mn = j_mn·c/(2π·a)``, the angular frequency
``ω_mn = j_mn·c/a`` of the source. The mode ``(m, n)`` has ``m`` nodal
diameters and ``n`` nodal circles, the rim counted (Russell's naming); the
inner circles stand at ``r = (j_mk/j_mn)·a``, ``k < n`` (:func:`nodal_circles`).
The tones are not whole multiples of the lowest: ``1 : 1.593 : 2.136 :
2.295 : 2.653 : 2.917 …`` (:func:`ratio`), where a string's are
``1 : 2 : 3 …``. The page's ladder (:func:`ladder`) is every mode below five
times the lowest: seventeen.

**Bessel's function, here** (:func:`bessel_j`, :func:`bessel_zero`). Its power
series, ``J_m(x) = Σ (−1)^k/(k!·(k + m)!)·(x/2)^(2k + m)``, each term from the
one before; on the ladder (``x`` below 12.4) it loses no more than a few
units in the twelfth place. Its zeros by a scan in steps of a quarter, the
``n``-th change of sign bracketing the ``n``-th zero, then by halving the
bracket until it cannot be halved: no derivative, nothing the browser's port
could do differently.

**The lamp** (:func:`seen_hz`, :func:`last_flash_s`). The eye sees the
membrane only at the flashes. A swing ``cos(2π·f·t)`` seen at ``f_s`` flashes a
second is, flash by flash, the swing ``cos(2π·(f − n·f_s)·t)`` for any whole
``n``; a standing swing has no direction, so it seems to swing at the slowest
of them, ``|f − n·f_s|`` with ``n`` the whole number nearest ``f/f_s``: the
alias nearest naught (Wikipedia's "Aliasing", real sinusoids). It stands
still when ``f`` is a whole multiple of ``f_s``: at ``f_s = f``, ``f/2``,
``f/3`` …. Between flashes the picture stays the last flash's.

**The strike** (:func:`struck`, :func:`shares`). A short blow at the point
``(ρ₀·a, 0)`` gives the membrane a push there and nothing else; each mode
takes it in proportion to its own shape at that point, and swings as
``sin(ω_mn·t)``: ``u = Σ b_mn·J_m(j_mn·ρ)·cos(m·φ)·sin(ω_mn·t)``,
``b_mn = J_m(j_mn·ρ₀)/(N_mn·j_mn)`` up to the blow's strength, ``N_mn`` the
mode's square integrated over the disc (:func:`norm_sq`: ``π·J₁(j)²`` for the
rings, ``(π/2)·J_{m+1}(j)²`` with spokes). The angle is measured from the
strike's diameter: the blow excites only the ``cos(m·φ)`` half of each pair.
Struck in the middle only the rings swing (``J_m(0) = 0`` for ``m ≥ 1``); struck
on a mode's nodal circle, that mode is missing. Derived from the modes'
orthogonality; the page says so. The share a mode takes is its swing's root
mean square over the membrane, ``|b_mn|·√N_mn``, over the largest.

**The exhibit's membrane.** 30 cm across, a quarter of a kilogram a square
metre, pulled with 400 N a metre: 40 m/s, the lowest tone 102.1 Hz. The page
starts with the mode (2, 1), two nodal diameters, at 218.0 Hz, under a lamp
flashing 217 times a second: it seems to swing about once a second.

**What it leaves out.** Every loss: a struck membrane here rings for ever, a
driven one swings steadily. The air above and below, which the membrane has
to move, and its own stiffness: both shift a real drum's tones. Swings so wide
that the tension changes. The rim's give. A flash that takes no time. Modes
above five times the lowest after a strike (a blow at a point excites every
mode, more and more weakly). How a real exhibit drives its membrane.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: The exhibit's membrane: 30 cm across, 0.25 kg a square metre, 400 N a metre
#: of edge: waves at 40 m/s.
RADIUS_M = 0.15
TENSION_N_M = 400.0
DENSITY_KG_M2 = 0.25

#: The page's start: the mode with two nodal diameters and the rim, driven, under
#: a lamp flashing 217 times a second.
START_M = 2
START_N = 1
LAMP_HZ = 217.0

#: The ladder: every mode whose tone is below this many times the lowest.
LADDER_TOP = 5.0

#: The highest order and argument the series is asked for: the ladder needs
#: orders to 8 (``J_{m+1}`` of its ``m = 7``) and arguments to 11.8.
MOST_ORDER = 10
MOST_X = 20.0

#: The scan that brackets a zero: zeros of one ``J_m`` lie about π apart.
_SCAN = 0.25
#: Below this share of a flash rate a swing is said to stand still.
STILL = 1e-9
#: The farthest from the middle a strike may land, a share of the radius.
STRIKE_MOST = 0.95


@dataclass(frozen=True)
class Membrane:
    #: a: the radius, to the rim.
    radius_m: float = RADIUS_M
    #: T: the tension, newtons per metre of edge.
    tension_n_m: float = TENSION_N_M
    #: σ: the mass per area.
    density_kg_m2: float = DENSITY_KG_M2

    def __post_init__(self) -> None:
        if not 0.05 <= self.radius_m <= 1:
            raise ValueError("the membrane is 5 cm to 1 m in radius")
        if not 10 <= self.tension_n_m <= 10_000:
            raise ValueError("the membrane is pulled with 10 to 10,000 N a metre")
        if not 0.01 <= self.density_kg_m2 <= 5:
            raise ValueError("the membrane weighs 0.01 to 5 kg a square metre")


def _order(m: int) -> None:
    if isinstance(m, bool) or not isinstance(m, int) or not 0 <= m <= MOST_ORDER:
        raise ValueError(f"an order is a whole number from 0 to {MOST_ORDER}")


def _count(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or n < 1:
        raise ValueError("a zero, a mode's circles, is counted from 1")


def bessel_j(m: int, x: float) -> float:
    """``J_m(x) = Σ (−1)^k/(k!·(k + m)!)·(x/2)^(2k + m)``, summed until a term no
    longer changes the sum, for ``0 ≤ x ≤`` :data:`MOST_X`."""
    _order(m)
    if not (math.isfinite(x) and 0 <= x <= MOST_X):
        raise ValueError(f"the series is used from 0 to {MOST_X:g}")
    half = x / 2
    term = 1.0
    for k in range(1, m + 1):
        term *= half / k
    total = term
    k = 0
    while term != 0:
        k += 1
        term *= -half * half / (k * (k + m))
        if abs(term) <= 1e-17 * abs(total) and k > half:
            break
        total += term
    return total


def bessel_zero(m: int, n: int) -> float:
    """``j_mn``: the ``n``-th positive zero of ``J_m``, bracketed by a scan in
    steps of :data:`_SCAN` and halved until the bracket cannot be halved."""
    _order(m)
    _count(n)
    return _zero(m, n)


@cache
def _zero(m: int, n: int) -> float:
    """Kept once found, behind the checks: a cache would take ``True`` for 1."""
    x, before, seen = _SCAN, bessel_j(m, _SCAN), 0
    while True:
        after = bessel_j(m, x + _SCAN)
        if (after > 0) != (before > 0):
            seen += 1
            if seen == n:
                return _halved(m, x, x + _SCAN, before)
        x, before = x + _SCAN, after


def _halved(m: int, lo: float, hi: float, at_lo: float) -> float:
    while True:
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            return mid
        value = bessel_j(m, mid)
        if value == 0:
            return mid
        if (value > 0) == (at_lo > 0):
            lo, at_lo = mid, value
        else:
            hi = mid


def wave_speed_m_s(membrane: Membrane) -> float:
    """``c = √(T/σ)``."""
    return math.sqrt(membrane.tension_n_m / membrane.density_kg_m2)


def frequency_hz(membrane: Membrane, m: int, n: int) -> float:
    """``f_mn = j_mn·c/(2π·a)``."""
    return bessel_zero(m, n) * wave_speed_m_s(membrane) / (2 * math.pi * membrane.radius_m)


def ratio(m: int, n: int) -> float:
    """``f_mn/f_01 = j_mn/j_01``: the same on any membrane."""
    return bessel_zero(m, n) / bessel_zero(0, 1)


@cache
def ladder() -> tuple[tuple[int, int], ...]:
    """Every mode ``(m, n)`` below :data:`LADDER_TOP` times the lowest, lowest
    first. A mode of order ``m`` is higher than the one of order ``m − 1`` with
    as many circles, so the search stops at the first order with none."""
    top = LADDER_TOP * bessel_zero(0, 1)
    found: list[tuple[float, int, int]] = []
    m = 0
    while bessel_zero(m, 1) < top:
        n = 1
        while bessel_zero(m, n) < top:
            found.append((bessel_zero(m, n), m, n))
            n += 1
        m += 1
    return tuple((m, n) for _, m, n in sorted(found))


def nodal_circles(m: int, n: int) -> tuple[float, ...]:
    """The inner nodal circles of ``(m, n)``, shares of the radius, inmost
    first: ``j_mk/j_mn`` for ``k < n``; the rim is the ``n``-th."""
    return tuple(bessel_zero(m, k) / bessel_zero(m, n) for k in range(1, n))


def nodal_diameters(m: int) -> tuple[float, ...]:
    """The nodal diameters of ``cos(m·φ)``, their angles in radians in
    ``[0, π)``: ``(2i + 1)·π/(2m)``."""
    _order(m)
    return tuple((2 * i + 1) * math.pi / (2 * m) for i in range(m))


def shape(m: int, n: int, rho: float, angle: float) -> float:
    """``J_m(j_mn·ρ)·cos(m·φ)``: the mode's swing at ``ρ`` radii from the middle,
    ``φ`` radians round from its axis, at its widest moment (unscaled)."""
    if not 0 <= rho <= 1:
        raise ValueError("a place on the membrane lies within the rim")
    return bessel_j(m, bessel_zero(m, n) * rho) * math.cos(m * angle)


def norm_sq(m: int, n: int) -> float:
    """``N_mn = ∫∫ shape² ρ dρ dφ`` over the disc of radius 1: ``π·J₁(j)²`` for
    ``m = 0``, ``(π/2)·J_{m+1}(j)²`` with spokes."""
    edge = bessel_j(m + 1, bessel_zero(m, n))
    tail = edge * edge
    return math.pi * tail if m == 0 else math.pi / 2 * tail


def _strike_at(rho0: float) -> None:
    if not (math.isfinite(rho0) and 0 <= rho0 <= STRIKE_MOST):
        raise ValueError(f"a strike lands from the middle to {STRIKE_MOST:g} of the radius")


def struck(rho0: float) -> tuple[float, ...]:
    """``b_mn = J_m(j_mn·ρ₀)/(N_mn·j_mn)`` for each mode of the ladder, in its
    order: the swing of each after a blow at ``ρ₀`` radii from the middle, up to
    the blow's strength."""
    _strike_at(rho0)
    return tuple(shape(m, n, rho0, 0.0) / (norm_sq(m, n) * bessel_zero(m, n)) for m, n in ladder())


def shares(rho0: float) -> tuple[float, ...]:
    """Each ladder mode's swing after a blow at ``ρ₀``, as root mean square over
    the membrane, ``|b_mn|·√N_mn``, over the largest."""
    swings = [abs(b) * math.sqrt(norm_sq(m, n)) for b, (m, n) in zip(struck(rho0), ladder(), strict=True)]
    largest = max(swings)
    return tuple(s / largest for s in swings)


def _flashes(flash_hz: float) -> None:
    if not (math.isfinite(flash_hz) and 0.5 <= flash_hz <= 5000):
        raise ValueError("the lamp flashes 0.5 to 5000 times a second")


def seen_hz(frequency: float, flash_hz: float) -> float:
    """``|f − n·f_s|``, ``n`` the whole number nearest ``f/f_s``: how fast a
    swing at ``f`` seems to swing under ``f_s`` flashes a second, at most half
    the flash rate."""
    _flashes(flash_hz)
    if not (math.isfinite(frequency) and frequency >= 0):
        raise ValueError("a swing has a frequency of naught or more")
    n = math.floor(frequency / flash_hz + 0.5)
    return abs(frequency - n * flash_hz)


def last_flash_s(t_s: float, flash_hz: float) -> float:
    """When the last flash came, at or before ``t_s``, the first at naught:
    ``⌊t·f_s⌋/f_s``. The picture stays as it was then."""
    _flashes(flash_hz)
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from naught on")
    return math.floor(t_s * flash_hz) / flash_hz


def _turn(frequency: float, t_s: float) -> float:
    """``2π`` times the part of a period ``f·t`` reaches past its last whole one:
    the phase, kept small however long the clock has run."""
    cycles = frequency * t_s
    return 2 * math.pi * (cycles - math.floor(cycles))


def driven_weight(membrane: Membrane, m: int, n: int, t_s: float) -> float:
    """``cos(2π·f_mn·t)``: how much of its widest swing the mode ``(m, n)``,
    driven alone, has at ``t_s``. The page draws its shape times this."""
    return math.cos(_turn(frequency_hz(membrane, m, n), t_s))


def struck_weights(membrane: Membrane, rho0: float, t_s: float) -> tuple[float, ...]:
    """``b_mn·sin(2π·f_mn·t)`` for each mode of the ladder: the membrane ``t_s``
    after a blow at ``ρ₀``, as weights on the modes' shapes. The page draws
    their sum."""
    return tuple(
        b * math.sin(_turn(frequency_hz(membrane, m, n), t_s)) for b, (m, n) in zip(struck(rho0), ladder(), strict=True)
    )


def driven(membrane: Membrane, m: int, n: int, rho: float, angle: float, t_s: float) -> float:
    """The mode ``(m, n)`` swinging alone, ``shape·cos(2π·f_mn·t)``."""
    return shape(m, n, rho, angle) * driven_weight(membrane, m, n, t_s)


def struck_swing(membrane: Membrane, rho0: float, rho: float, angle: float, t_s: float) -> float:
    """The membrane ``t_s`` after a blow at ``ρ₀``: ``Σ b_mn·sin(2π·f_mn·t)·shape``
    over the ladder, ``φ`` from the strike's diameter."""
    return sum(
        w * shape(m, n, rho, angle) for w, (m, n) in zip(struck_weights(membrane, rho0, t_s), ladder(), strict=True)
    )


@dataclass(frozen=True)
class DrumFigures:
    #: c: how fast waves run on the membrane.
    wave_speed_m_s: float
    #: f₀₁: the lowest tone.
    fundamental_hz: float
    #: The chosen mode's tone, and over the lowest.
    frequency_hz: float
    ratio: float
    #: How fast the chosen mode seems to swing under the lamp, and whether it stands.
    seen_hz: float
    still: bool
    #: Every mode of the ladder, lowest first: its tone, and how fast it seems to swing.
    ladder_hz: tuple[float, ...]
    ladder_seen_hz: tuple[float, ...]


def figures(membrane: Membrane, m: int, n: int, flash_hz: float) -> DrumFigures:
    """The page's numbers for the mode ``(m, n)`` of ``membrane`` under ``flash_hz``."""
    f = frequency_hz(membrane, m, n)
    seen = seen_hz(f, flash_hz)
    tones = tuple(frequency_hz(membrane, mm, nn) for mm, nn in ladder())
    return DrumFigures(
        wave_speed_m_s=wave_speed_m_s(membrane),
        fundamental_hz=frequency_hz(membrane, 0, 1),
        frequency_hz=f,
        ratio=ratio(m, n),
        seen_hz=seen,
        still=seen < STILL * flash_hz,
        ladder_hz=tones,
        ladder_seen_hz=tuple(seen_hz(tone, flash_hz) for tone in tones),
    )
