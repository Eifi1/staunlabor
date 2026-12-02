"""Rubens' flame tube: a row of small flames on a pipe stands in waves to a tone.

The exhibit is a long pipe, closed at both ends, with a row of small holes
along its top. It is filled with a burnable gas, and the gas leaking from the
holes is lit: a row of small flames, all alike. A loudspeaker at one end plays
a tone. At certain tones the flames stand in waves, tall and short, the same
distance apart all along; between those tones they stand nearly level again.

**The sound** (:func:`pressure`). The gas in the pipe carries a sound wave,
its pressure ``p(x, t) = Re[p̂(x)·e^{iωt}]`` obeying the damped wave equation
``∂²p/∂t² + γ·∂p/∂t = c²·∂²p/∂x²``, ``c`` the speed of sound in the gas,
``γ`` the losses (the walls', the holes', the loudspeaker's) as one rate. At
the far end, a cap, the gas cannot move: ``∂p/∂x = 0``. The loudspeaker at
``x = 0`` is taken as a piston that sends a wave of ``P₀`` into the pipe,
``∂p̂/∂x = −ik·P₀`` there; in an endless pipe that wave would be all. Steadily,

    ``p̂(x) = −i·P₀·cos(k(L − x))/sin(kL)``, ``k = (ω/c)·√(1 − iγ/ω)``.

Where ``kL`` is near ``nπ`` — a whole number of half-waves in the pipe —
``sin(kL)`` is nearly nought and the sound stands, loud: at ``fₙ = n·c/(2L)``,
the tones of a pipe closed at both ends (Acoustic resonance, closed at both
ends), the eigenvalues ``(nπc/L)²`` of ``−c²·∂²/∂x²`` with ``∂p/∂x = 0`` at
both ends, its modes ``cos(nπx/L)``. Both ends are then pressure antinodes,
and between them the nodes stand every half wavelength. The pressure's swing
``|p̂(x)| = P₀·√(cos²(a(L − x)) + sinh²(b(L − x)))/√(sin²(aL) + sinh²(bL))``
with ``k = a − ib``; at the cap, in tune, about ``2c·P₀/(γL)``. Off tune it
falls: a damped resonance curve.

**The flames** (:func:`flow`). The gas stands in the pipe a little above the
room's pressure, ``p_g``; through a hole it flows as fast as the square root
of the pressure difference allows (Bernoulli), and a flame stands as tall as
the flow feeding it (Rubens tube, Explanation, after Ficken and Stephenson
1979). Where the sound swings the pressure by ``p̂``, the flow swings with it,
and the flame takes the average:
``h/h₀ = ⟨√max(0, 1 + r·sin θ)⟩`` over a swing, ``r = |p̂|/p_g``. The square
root bends down, so a swing up adds less than an equal swing down takes away:
where the pressure swings, the flame is lower, down to 0.844 of its height at
``r = 1.53``. Past ``r = 1`` the pressure drops below the room's for part of
each swing, and no gas comes out then (the flame is not fed backwards; Ficken
and Stephenson saw gas and air drawn in, "gulping"); the rest of each swing
pushes ever harder, and from ``r = 4.33`` on the flames are tallest where the
pressure swings most. Ficken and Stephenson report the flames tallest at the
pressure nodes in normal use, and that this reverses at low gas pressure or
loud sound; the reversal "has not been fully explained" (Gardner, Gee and Dix
2009). The model's own reversal is this one, and the page says no more of it.
The average is a closed form in the complete elliptic integrals, computed by
the arithmetic–geometric mean.

**What it leaves out.** How tall a real flame stands for its flow, and how it
flickers in the sound: the model gives the flow and takes the height in step
with it. The holes, which as many small necks shift the pipe's lower tones
upwards (Gardner, Gee and Dix measured up to 58 %) and so stretch the flames'
spacing past half a wavelength at the lowest tones; the loudspeaker's own
mechanics, which make its end no rigid cap and the sound it sends depend on
the gas; the losses' growth with the tone (here one rate); the flames' heat,
which warms the gas and raises its speed of sound; sound so loud that it is
no longer linear.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The speed of sound at 20 °C and one atmosphere, m/s: propane and methane
#: (natural gas is mostly methane) from NIST's Chemistry WebBook, dry air from
#: Wikipedia's "Speed of sound".
SOUND_M_S: dict[str, float] = {"propane": 246.59, "methane": 445.01, "air": 343.0}

#: The gases the pipe may hold, the exhibit's first.
GASES = ("propane", "methane", "air")

#: Air does not burn: a pipe full of it carries the sound and shows no flames.
BURNING = ("propane", "methane")

#: Between two holes along the pipe's top, m: 60 holes on a metre and a half.
HOLE_SPACING_M = 0.025

#: The tones the loudspeaker plays, Hz.
LOWEST_HZ = 20.0
HIGHEST_HZ = 2000.0

#: Where the page starts: between the pipe's fifth and sixth tones, the flames
#: nearly level.
START_HZ = 450.0

#: A sound level's reference, Pa (rms): 0 dB.
REFERENCE_PA = 20e-6

#: Steps of the searches below: the golden section shrinks its bracket to
#: 0.618 of itself each step, bisection to half; 80 take both far below a
#: float's last digit.
_SEARCH_STEPS = 80

#: The arithmetic–geometric mean's steps at most: it doubles its digits each
#: step once near, and stops when the two means agree.
_AGM_STEPS = 40

_GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Tube:
    #: L: from the loudspeaker to the cap.
    length_m: float = 1.5
    #: What the pipe holds, one of :data:`GASES`.
    gas: str = "propane"
    #: γ: the losses, the walls', the holes' and the loudspeaker's, as one rate.
    damping_per_s: float = 40.0
    #: P₀: the wave the loudspeaker sends into the pipe, Pa.
    drive_pa: float = 25.0
    #: p_g: how far the gas in the pipe stands above the room's pressure, Pa.
    gas_pa: float = 150.0

    def __post_init__(self) -> None:
        if not 0.5 <= self.length_m <= 5:
            raise ValueError("a flame tube is 50 cm to 5 m long")
        if self.gas not in GASES:
            raise ValueError(f"the pipe holds one of {', '.join(GASES)}")
        if not 1 <= self.damping_per_s <= 400:
            raise ValueError("the losses lie between 1 and 400 per second")
        if not 0 < self.drive_pa <= 2000:
            raise ValueError("the loudspeaker sends more than nothing and at most 2000 Pa")
        if not 10 <= self.gas_pa <= 5000:
            raise ValueError("the gas stands 10 to 5000 Pa above the room's pressure")


def sound_m_s(tube: Tube) -> float:
    """``c``: the speed of sound in the pipe's gas."""
    return SOUND_M_S[tube.gas]


def burns(tube: Tube) -> bool:
    """Whether the pipe's gas burns: air does not."""
    return tube.gas in BURNING


def mode_hz(tube: Tube, n: int) -> float:
    """``fₙ = n·c/(2L)``: the ``n``-th tone of the pipe closed at both ends."""
    if n < 1:
        raise ValueError("a tone has at least one half-wave")
    return n * sound_m_s(tube) / (2 * tube.length_m)


def half_waves(tube: Tube, hz: float) -> float:
    """``2Lf/c``: how many half-waves of the tone fit in the pipe."""
    return 2 * tube.length_m * hz / sound_m_s(tube)


def half_wave_m(tube: Tube, hz: float) -> float:
    """``λ/2 = c/(2f)``: half a wavelength of the tone in the gas."""
    _check_tone(hz)
    return sound_m_s(tube) / (2 * hz)


def _check_tone(hz: float) -> None:
    if not LOWEST_HZ <= hz <= HIGHEST_HZ:
        raise ValueError(f"the loudspeaker plays {LOWEST_HZ:g} to {HIGHEST_HZ:g} Hz")


def wavenumber(tube: Tube, hz: float) -> complex:
    """``k = (ω/c)·√(1 − iγ/ω) = a − ib``: the tone's wave in the damped gas,
    ``a`` its turning, ``b`` its fading along the pipe. The root written out,
    ``√(1 − is) = √((r + 1)/2) − i·s/(2·√((r + 1)/2))`` with ``r = √(1 + s²)``,
    as the browser computes it."""
    _check_tone(hz)
    omega = 2 * math.pi * hz
    s = tube.damping_per_s / omega
    re = math.sqrt((math.hypot(1.0, s) + 1) / 2)
    scale = omega / sound_m_s(tube)
    return complex(scale * re, -scale * s / (2 * re))


def amplitude_pa(tube: Tube, hz: float, x_m: float) -> float:
    """``|p̂(x)|``: how far the sound swings the pressure at ``x_m`` from the
    loudspeaker, each way. ``|cos(k·s)|² = cos²(as) + sinh²(bs)`` and
    ``|sin(kL)|² = sin²(aL) + sinh²(bL)``, ``s = L − x``."""
    k = wavenumber(tube, hz)
    a, b = k.real, -k.imag
    s, length = tube.length_m - x_m, tube.length_m
    top = math.sqrt(math.cos(a * s) ** 2 + math.sinh(b * s) ** 2)
    bottom = math.sqrt(math.sin(a * length) ** 2 + math.sinh(b * length) ** 2)
    return tube.drive_pa * top / bottom


def pressure(tube: Tube, hz: float, x_m: float) -> complex:
    """``p̂(x) = −i·P₀·cos(k(L − x))/sin(kL)``: the steady sound at ``x_m``, the
    pressure there ``Re[p̂·e^{iωt}]`` above the gas's own. Written out in real
    parts, as the browser computes it."""
    k = wavenumber(tube, hz)
    a, b = k.real, -k.imag
    s, length = tube.length_m - x_m, tube.length_m
    # cos(u − iv) = cos u·cosh v + i·sin u·sinh v; sin(u − iv) = sin u·cosh v − i·cos u·sinh v.
    cr, ci = math.cos(a * s) * math.cosh(b * s), math.sin(a * s) * math.sinh(b * s)
    sr, si = math.sin(a * length) * math.cosh(b * length), -math.cos(a * length) * math.sinh(b * length)
    d = sr * sr + si * si
    qr, qi = (cr * sr + ci * si) / d, (ci * sr - cr * si) / d
    return complex(tube.drive_pa * qi, -tube.drive_pa * qr)


def pressure_pa(tube: Tube, hz: float, x_m: float, phase: float) -> float:
    """The sound's pressure at ``x_m`` at the phase ``phase`` of a swing,
    ``Re[p̂·e^{iφ}]``: a strobe lamp a little off the tone shows the gas so,
    with ``φ`` slowly turning."""
    p = pressure(tube, hz, x_m)
    return p.real * math.cos(phase) - p.imag * math.sin(phase)


# ── the flames ──────────────────────────────────────────────────────────────


def _elliptic(m: float) -> tuple[float, float]:
    """The complete elliptic integrals ``K(m)`` and ``E(m)``, ``0 ≤ m < 1``, by
    the arithmetic–geometric mean: ``K = π/(2·AGM(1, √(1 − m)))`` and
    ``E = K·(1 − Σ 2^(j−1)·c_j²)``."""
    if not 0 <= m < 1:
        raise ValueError("the parameter lies in [0, 1)")
    a, b, c = 1.0, math.sqrt(1 - m), math.sqrt(m)
    weight = 0.5
    total = weight * c * c
    for _ in range(_AGM_STEPS):
        if c == 0:
            break
        a, b, c = (a + b) / 2, math.sqrt(a * b), (a - b) / 2
        weight *= 2
        total += weight * c * c
    k = math.pi / (2 * a)
    return k, k * (1 - total)


def flow(ratio: float) -> float:
    """``⟨√max(0, 1 + r·sin θ)⟩``: the gas through a hole where the sound swings
    the pressure ``ratio`` times the gas's own, over a swing, as a share of the
    flow without sound — and, the flame as tall as its flow, the flame's height
    as a share of its height without sound.

    With ``θ = π/2 − 2u`` the root is ``√(1 + r)·√(1 − m·sin²u)``,
    ``m = 2r/(1 + r)``: up to ``r = 1`` the average is ``(2/π)·√(1 + r)·E(m)``;
    beyond, where no gas comes out while the pressure inside is below the
    room's, the integral stops at ``m·sin²u = 1`` and, by the reciprocal
    modulus, is ``(2/π)·√(2r)·(E(q) − (1 − q)·K(q))``, ``q = (1 + r)/(2r)``."""
    if ratio < 0:
        raise ValueError("a swing is no less than nothing")
    if ratio <= 1:
        m = 2 * ratio / (1 + ratio)
        # At r = 1 exactly, E(1) = 1, where the mean's start √(1 − m) is nought.
        e = 1.0 if m == 1 else _elliptic(m)[1]
        return 2 / math.pi * math.sqrt(1 + ratio) * e
    q = (1 + ratio) / (2 * ratio)
    k, e = _elliptic(q)
    return 2 / math.pi * math.sqrt(2 * ratio) * (e - (1 - q) * k)


def _golden(f: Callable[[float], float], lo: float, hi: float) -> float:
    """Where ``f`` is largest in ``[lo, hi]``, ``f`` rising then falling there:
    golden-section search."""
    a, b = lo, hi
    c, d = b - _GOLDEN * (b - a), a + _GOLDEN * (b - a)
    fc, fd = f(c), f(d)
    for _ in range(_SEARCH_STEPS):
        if fc >= fd:
            b, d, fd = d, c, fc
            c = b - _GOLDEN * (b - a)
            fc = f(c)
        else:
            a, c, fc = c, d, fd
            d = a + _GOLDEN * (b - a)
            fd = f(d)
    return (a + b) / 2


def _lowest() -> tuple[float, float]:
    r = _golden(lambda r: -flow(r), 1.0, 3.0)
    return r, flow(r)


def _turn() -> float:
    """Where the flow, having dipped, is back at the flow without sound: by
    bisection, ``flow`` rising through 1 between 2 and 10."""
    lo, hi = 2.0, 10.0
    for _ in range(_SEARCH_STEPS):
        mid = (lo + hi) / 2
        if flow(mid) < 1:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


#: The swing, as a share of the gas pressure, where a flame is lowest, and how low.
LOWEST_RATIO, LOWEST_FLOW = _lowest()

#: The swing from which a flame stands taller than one without sound: from
#: here on the flames are tallest where the pressure swings most.
TURN_RATIO = _turn()


def holes_m(tube: Tube) -> tuple[float, ...]:
    """Where the holes are, from the loudspeaker: about every
    :data:`HOLE_SPACING_M`, the first and the last half a spacing from the ends."""
    count = max(1, math.floor(tube.length_m / HOLE_SPACING_M + 0.5))
    return tuple((j + 0.5) * tube.length_m / count for j in range(count))


def flame(tube: Tube, hz: float, x_m: float) -> float:
    """The flame at ``x_m`` as a share of its height without sound."""
    if not burns(tube):
        raise ValueError("air does not burn")
    return flow(amplitude_pa(tube, hz, x_m) / tube.gas_pa)


def flames(tube: Tube, hz: float) -> tuple[float, ...]:
    """Every hole's flame, from the loudspeaker on, as shares of a flame without sound."""
    return tuple(flame(tube, hz, x) for x in holes_m(tube))


def tall_flames(tube: Tube, hz: float) -> int:
    """How many flames stand taller than their neighbours: the crests of the
    row, an end's flame counted if it is taller than its one neighbour."""
    row = flames(tube, hz)
    last = len(row) - 1
    return sum(1 for i, h in enumerate(row) if (i == 0 or h > row[i - 1]) and (i == last or h >= row[i + 1]))


def resonance_hz(tube: Tube, n: int) -> float:
    """Where the sound at the cap swings widest near the ``n``-th tone: searched
    between ``(n ± ½)·f₁``. A little below ``fₙ``, by the losses."""
    f1 = mode_hz(tube, 1)
    lo, hi = max(LOWEST_HZ, (n - 0.5) * f1), min(HIGHEST_HZ, (n + 0.5) * f1)
    return _golden(lambda hz: amplitude_pa(tube, hz, tube.length_m), lo, hi)


def flame_spacing_m(tube: Tube, hz: float) -> float:
    """How far apart the two tall flames nearest the cap stand, along the
    pipe, searched in the first two half-waves from the cap (``π/a`` each).
    Only where they stand at the pressure nodes: where the sound swings
    nowhere more than :data:`LOWEST_RATIO` times the gas pressure."""
    if not burns(tube):
        raise ValueError("air does not burn")
    k = wavenumber(tube, hz)
    half = math.pi / k.real
    if 2 * half > tube.length_m:
        raise ValueError("fewer than two half-waves fit in the pipe at this tone")
    loudest = amplitude_pa(tube, hz, 0.0) / tube.gas_pa
    if loudest > LOWEST_RATIO:
        raise ValueError("the sound swings so far that the tall flames no longer stand at the nodes")
    length = tube.length_m
    near = _golden(lambda x: flame(tube, hz, x), length - half, length)
    far = _golden(lambda x: flame(tube, hz, x), length - 2 * half, length - half)
    return near - far


@dataclass(frozen=True)
class RubensFigures:
    sound_m_s: float
    #: f₁ = c/(2L).
    fundamental_hz: float
    #: 2Lf/c, and the tone ``n·c/(2L)`` nearest the one played.
    half_waves: float
    nearest: int
    nearest_hz: float
    #: λ/2 = c/(2f), m.
    half_wave_m: float
    #: The sound's swing at the cap, Pa, its level, dB, and its share of the gas pressure.
    end_pa: float
    end_db: float
    end_ratio: float
    #: The row's tallest and shortest flames, as shares of one without sound;
    #: ``None`` in air, which does not burn.
    tallest: float | None
    shortest: float | None
    #: How many flames stand taller than their neighbours.
    tall: int | None
    #: Whether the flame where the sound swings least is the taller of it and
    #: the one where it swings most: the tall flames at the nodes.
    tall_at_nodes: bool | None
    #: Whether the sound somewhere swings past the gas pressure, so that for
    #: part of each swing no gas comes out ("gulping").
    gulping: bool | None


def figures(tube: Tube, hz: float) -> RubensFigures:
    """The page's numbers for ``tube`` sounded at ``hz``."""
    end = amplitude_pa(tube, hz, tube.length_m)
    fitting = half_waves(tube, hz)
    nearest = max(1, math.floor(fitting + 0.5))
    burning = burns(tube)
    tallest = shortest = None
    tall = None
    at_nodes = gulping = None
    if burning:
        row = flames(tube, hz)
        tallest, shortest = max(row), min(row)
        tall = tall_flames(tube, hz)
        swings = [amplitude_pa(tube, hz, x) for x in holes_m(tube)]
        quiet, loud = min(swings), max(swings)
        at_nodes = flow(quiet / tube.gas_pa) >= flow(loud / tube.gas_pa)
        gulping = loud > tube.gas_pa
    return RubensFigures(
        sound_m_s=sound_m_s(tube),
        fundamental_hz=mode_hz(tube, 1),
        half_waves=fitting,
        nearest=nearest,
        nearest_hz=mode_hz(tube, nearest),
        half_wave_m=half_wave_m(tube, hz),
        end_pa=end,
        end_db=20 * math.log10(end / math.sqrt(2) / REFERENCE_PA),
        end_ratio=end / tube.gas_pa,
        tallest=tallest,
        shortest=shortest,
        tall=tall,
        tall_at_nodes=at_nodes,
        gulping=gulping,
    )
