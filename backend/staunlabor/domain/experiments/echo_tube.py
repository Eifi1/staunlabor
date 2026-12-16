"""The echo tube: a clap, a shout or a whistle into a long tube, open at its far
end, comes back late and changed: duller, and a clap with a falling whistle
after it.

The exhibit is a long tube lying outdoors. One calls into its near end; the
sound runs to the far end, open, is thrown back there and returns. The page's
tube (:class:`Tube`) is 50 m long and 40 cm wide, its own choice: the length
and the width of a real echo tube vary from one to the next.

**The delay** (:func:`delay_s`). Sound runs at ``c = 331.3·√(1 + θ/273.15)``
m/s in dry air at ``θ`` °C (Wikipedia, "Speed of sound"); the echo comes back
after the round trip, ``2L/c``: 0.291 s in the page's tube at 20 °C.

**The walls** (:func:`wall_np_m`). In thin layers along the wall the air rubs
(viscosity) and swaps heat with it (the wall stays at its temperature); both
take energy from the sound. Kirchhoff's result for a tube of radius ``a``
(Rienstra and Hirschberg, "An Introduction to Acoustics", (2.13) and (4.80)):
the amplitude falls as ``e^(−α·x)`` along the tube, ``α = (1/(a·c))·√(π·f·ν)·
(1 + (γ − 1)/√Pr)``, ``ν = 1.5·10⁻⁵`` m²/s, ``γ = 1.4``, ``Pr = 0.72`` (their
numbers for air), and the wave is slowed by as much as it is damped: the wave
number grows by ``α`` too ((4.80): ``k − k₀ = ¼(1 − i)…``). So the walls damp
in proportion to ``√f``: highs more than lows.

**The open end** (:func:`end_reflection`). An open end throws a wave back with
its pressure turned over. Low tones come back almost whole, high ones partly
leave the tube: for an unflanged tube ``|R| = 1 − (ka)²/2 + …`` for ``ka ≪ 1``,
and the wave seems to turn round ``0.6133·a`` beyond the end (Levine and
Schwinger 1948). The page takes the formula Silva, Guillemain, Kergomard,
Mallaroni and Norris (J. Sound Vib. 2009) fitted to Levine and Schwinger's
reference values, the one of their two causal models with a non-integer
power: ``R = −(1 − i·ka/α_R)^(−(ν_R + 1))``, ``α_R = 1.2266``, ``ν_R = 0.504``
(their time factor ``e^(−iωt)``; the engine's is ``e^(+iωt)``, the
conjugate). It meets both low-frequency limits by construction (``α_R = η/β``,
``ν_R + 1 = 2η²/β`` with ``β = ½``, ``η = 0.6133``) and is causal, so no echo
comes back before the sound has arrived; they give its error on the modulus
and the end correction as under 8 % for ``ka ≤ 2``. The fit covers ``ka`` up to
3.83, where the first symmetric cross mode starts; above it the page keeps the
formula.

**The cross mode** (:func:`cross_echo`). A tube ``d`` wide carries, besides
the plane wave, cross modes: sound that zig-zags from wall to wall. The first
starts at ``f_c = j′₁₁·c/(π·d)``, ``j′₁₁ = 1.84118``, the first zero of
``J₁′`` (:func:`cross_zero`, by halving its series), 503 Hz in the page's tube.
Above ``f_c`` it travels along the tube at the group speed
``v_g = c·√(1 − (f_c/f)²)`` (Rienstra and Hirschberg (7.18), (7.20)): the nearer
``f`` is to ``f_c``, the slower, the later it comes back. A clap's cross mode
so returns as a tone falling towards ``f_c``: the sweep. Three things here are
the page's own choices, said so on the page: a call at the opening's rim
gives the cross mode as much as the plane wave at every frequency above
``f_c`` (on the tube's axis it gives none: the mode is still there); the far
end reflects it as the plane wave's formula does at the cross mode's own wave
number along the tube, ``k_z = k·√(1 − (f_c/f)²)``, which is total reflection
at ``f_c`` (Rienstra and Hirschberg: ``R = −1`` there) and the plane wave's far
above it; and its walls take as much per second as from the plane wave, so per
metre of tube ``α·c/v_g``.

**The echo** (:func:`trace`). The echo's spectrum is the call's times the
round trip's, ``H(f) = H₀(f) + s·H₁₁(f)``; its course in time the inverse
transform, written here (:func:`inverse_fft`, radix 2) over 2 s at 8192 samples
a second, the call 0.15 s in. What of the cross mode would arrive later than
1.65 s after the call is faded out from 1.35 s on, so nothing wraps round the
window. The calls are the page's own shapes: a clap a click of 0.12 ms
(Gaussian), its sound spread over every frequency up to some 2 kHz; a shout the
vowel a at 200 Hz, its harmonics strongest near 850 and 1610 Hz, the vowel's
two formants in a man's voice (Wikipedia, "Formant"); a whistle a tone of 1 kHz
with a weak octave. The traces are the sound's largest swing in each 32
samples (3.9 ms): the real part of the inverse transform of the spectrum's
positive half, doubled.

**What it leaves out.** The near end: the echo is the wave as it reaches the
opening again, before it leaves the tube, and the further echoes it would
throw back are not followed. Every cross mode but the first; how a cross mode
is really excited and reflected (above); the air's own damping, far smaller in
50 m than the walls'; the viscosity's change with the temperature (``ν`` is
the room's); a rough or bent tube, wind, and the ear.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from functools import cache
from typing import Literal

#: The speed of sound in dry air at 0 °C, m/s, and the absolute zero's offset
#: (Wikipedia, "Speed of sound").
SOUND_0C_M_S = 331.3
KELVIN = 273.15
#: Air's kinematic viscosity, m²/s, its ratio of specific heats and its Prandtl
#: number ``ν/a``, as Rienstra and Hirschberg give them for air under (2.13).
VISCOSITY_M2_S = 1.5e-5
GAMMA = 1.4
PRANDTL = 0.72
#: The open end's reflection, Silva et al. 2009, the causal (ν, α) model for
#: the unflanged pipe.
END_ALPHA = 1.2266
END_NU = 0.504
#: Where the first zero of ``J₁′`` is looked for, and the series' last term.
CROSS_FROM = 1.5
CROSS_TO = 2.2
SERIES_TINY = 1e-17
#: The tube: 10 to 100 m long, 5 to 60 cm across; the air −10 to 40 °C.
SHORTEST_M = 10.0
LONGEST_M = 100.0
NARROWEST_M = 0.05
WIDEST_M = 0.6
COLDEST_C = -10.0
WARMEST_C = 40.0
#: The page's tube and the frequency its figures start at.
LENGTH_M = 50.0
DIAMETER_M = 0.4
AIR_C = 20.0
CHOSEN_HZ = 250.0
#: The figures' frequencies: from 20 Hz to 4 kHz.
LOWEST_HZ = 20.0
HIGHEST_HZ = 4000.0
#: The transform: 8192 samples a second over 2 s; the call 0.15 s in; the
#: envelope's blocks of 32 samples.
SAMPLE_HZ = 8192.0
SAMPLES = 16384
CALL_AT_S = 0.15
BLOCK = 32
#: The cross mode's parts arriving this long after the call are faded out
#: (from ``FADE_FROM_S``, gone at ``LATEST_S``): nothing wraps round the window.
FADE_FROM_S = 1.35
LATEST_S = 1.65
#: The calls, the page's own shapes. The clap: a Gaussian click, ``σ`` in s.
CLAP_S = 1.2e-4
#: The shout: the vowel a, its tone and its harmonics up to ``HIGHEST_HZ``,
#: shaped by its two formants (Wikipedia, "Formant": a man's voice) as two
#: bumps ``FORMANT_WIDTH_HZ`` wide over a floor falling as ``1/n``; ``σ`` of its
#: Gaussian swell in s.
SHOUT_HZ = 200.0
FORMANTS_HZ = (850.0, 1610.0)
FORMANT_SHARES = (1.0, 0.6)
FORMANT_WIDTH_HZ = 200.0
SHOUT_FLOOR = 0.2
SHOUT_S = 0.05
#: The whistle: a tone and its octave, a tenth as strong; ``σ`` of its swell.
WHISTLE_HZ = 1000.0
WHISTLE_OCTAVE = 0.1
WHISTLE_S = 0.06
#: How much of a call goes into the cross mode, against the plane wave: at the
#: opening's rim as much, on the tube's axis nothing.
SHARES = {"rim": 1.0, "middle": 0.0}
#: The spectrum chart of a clap: this many frequencies, evenly on a log scale.
SPECTRUM_POINTS = 121
#: Nepers to decibels.
DB_PER_NP = 20 / math.log(10)

Call = Literal["clap", "shout", "whistle"]
Place = Literal["rim", "middle"]
CALLS: tuple[Call, ...] = ("clap", "shout", "whistle")
#: The page starts with a clap at the opening's rim.
START_CALL: Call = "clap"
START_PLACE: Place = "rim"


@dataclass(frozen=True)
class Tube:
    #: L: the tube's length, from the opening one calls into to the open far end.
    length_m: float = LENGTH_M
    #: d: its inside diameter.
    diameter_m: float = DIAMETER_M
    #: θ: the air, °C.
    air_c: float = AIR_C

    def __post_init__(self) -> None:
        if not SHORTEST_M <= self.length_m <= LONGEST_M:
            raise ValueError(f"the tube is {SHORTEST_M:g} to {LONGEST_M:g} m long")
        if not NARROWEST_M <= self.diameter_m <= WIDEST_M:
            raise ValueError(f"the tube is {NARROWEST_M * 100:g} to {WIDEST_M * 100:g} cm across")
        if not COLDEST_C <= self.air_c <= WARMEST_C:
            raise ValueError(f"the air is {COLDEST_C:g} to {WARMEST_C:g} °C")


def _hz(hz: float) -> None:
    if not (math.isfinite(hz) and LOWEST_HZ <= hz <= HIGHEST_HZ):
        raise ValueError(f"a frequency here is {LOWEST_HZ:g} to {HIGHEST_HZ:g} Hz")


def _call(call: str) -> None:
    if call not in CALLS:
        raise ValueError("a call is a clap, a shout or a whistle")


def _place(place: str) -> None:
    if place not in SHARES:
        raise ValueError("one calls at the opening's rim or in its middle")


def sound_m_s(celsius: float) -> float:
    """The speed of sound in dry air at ``celsius``: ``331.3·√(1 + θ/273.15)``."""
    if celsius <= -KELVIN:
        raise ValueError("no air is colder than absolute zero")
    return SOUND_0C_M_S * math.sqrt(1 + celsius / KELVIN)


def delay_s(tube: Tube) -> float:
    """The echo's delay, the round trip ``2L/c``."""
    return 2 * tube.length_m / sound_m_s(tube.air_c)


def wave_number(tube: Tube, hz: float) -> float:
    """``k = 2π·f/c``, 1/m."""
    return 2 * math.pi * hz / sound_m_s(tube.air_c)


def _alpha(tube: Tube, hz: float) -> float:
    a = tube.diameter_m / 2
    thermal = 1 + (GAMMA - 1) / math.sqrt(PRANDTL)
    return math.sqrt(math.pi * hz * VISCOSITY_M2_S) * thermal / (a * sound_m_s(tube.air_c))


def wall_np_m(tube: Tube, hz: float) -> float:
    """Kirchhoff's damping by the walls, nepers a metre:
    ``α = (1/(a·c))·√(π·f·ν)·(1 + (γ − 1)/√Pr)``."""
    _hz(hz)
    return _alpha(tube, hz)


def reflection(ka: float) -> complex:
    """The open end's reflection at ``ka`` (the engine's ``e^(+iωt)``):
    ``−(1 + i·ka/α_R)^(−(ν_R + 1))``, as modulus and angle."""
    if not (math.isfinite(ka) and ka >= 0):
        raise ValueError("ka is naught or more")
    x = ka / END_ALPHA
    size = (1 + x * x) ** (-(END_NU + 1) / 2)
    turn = -(END_NU + 1) * math.atan(x)
    return complex(-size * math.cos(turn), -size * math.sin(turn))


def end_reflection(tube: Tube, hz: float) -> complex:
    """The open far end's reflection of the plane wave at ``hz``."""
    _hz(hz)
    return reflection(wave_number(tube, hz) * tube.diameter_m / 2)


def end_correction_m(tube: Tube, hz: float) -> float:
    """How far beyond the end the wave seems to turn round: the reflection's
    lag over ``2k``, ``(ν_R + 1)·atan(ka/α_R)/(2k)``; ``0.613·a`` at low tones."""
    _hz(hz)
    k = wave_number(tube, hz)
    return (END_NU + 1) * math.atan(k * tube.diameter_m / 2 / END_ALPHA) / (2 * k)


def bessel_j(m: int, x: float) -> float:
    """``J_m(x)`` by its power series, each term from the one before, summed
    until a term no longer changes the sum (``m`` 0 to 2, ``x`` 0 to 3)."""
    if m not in (0, 1, 2):
        raise ValueError("the orders here are 0, 1 and 2")
    if not (math.isfinite(x) and 0 <= x <= 3):
        raise ValueError("the series is used from 0 to 3")
    half = x / 2
    term = 1.0
    for j in range(1, m + 1):
        term *= half / j
    total = term
    j = 0
    while abs(term) > SERIES_TINY * abs(total):
        j += 1
        term *= -half * half / (j * (j + m))
        total += term
    return total


def _slope_j1(x: float) -> float:
    """``J₁′(x) = (J₀(x) − J₂(x))/2``."""
    return (bessel_j(0, x) - bessel_j(2, x)) / 2


@cache
def cross_zero() -> float:
    """``j′₁₁``, the first zero of ``J₁′``: the bracket halved until it cannot
    be halved."""
    lo, hi = CROSS_FROM, CROSS_TO
    at_lo = _slope_j1(lo)
    while True:
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            return mid
        value = _slope_j1(mid)
        if value == 0:
            return mid
        if (value > 0) == (at_lo > 0):
            lo, at_lo = mid, value
        else:
            hi = mid


def cutoff_hz(tube: Tube) -> float:
    """The first cross mode's cut-off, ``f_c = j′₁₁·c/(π·d)``."""
    return cross_zero() * sound_m_s(tube.air_c) / (math.pi * tube.diameter_m)


def _along(tube: Tube, hz: float) -> float:
    """``√(1 − (f_c/f)²)``: the cross mode's group speed over ``c``, and its
    wave number along the tube over ``k``; naught at and below ``f_c``."""
    ratio = cutoff_hz(tube) / hz
    return math.sqrt(1 - ratio * ratio) if ratio < 1 else 0.0


def group_speed_m_s(tube: Tube, hz: float) -> float:
    """The cross mode's speed along the tube, ``c·√(1 − (f_c/f)²)``; naught at
    and below the cut-off, where it does not travel."""
    _hz(hz)
    return sound_m_s(tube.air_c) * _along(tube, hz)


def cross_arrival_s(tube: Tube, hz: float) -> float | None:
    """When the cross mode at ``hz`` is back, ``2L/v_g``; ``None`` at and below
    the cut-off."""
    speed = group_speed_m_s(tube, hz)
    return 2 * tube.length_m / speed if speed > 0 else None


def _plane(tube: Tube, hz: float) -> complex:
    alpha = _alpha(tube, hz)
    trip = 2 * tube.length_m
    turn = reflection(wave_number(tube, hz) * tube.diameter_m / 2)
    return turn * cmath.exp(complex(-alpha * trip, -(wave_number(tube, hz) + alpha) * trip))


def plane_echo(tube: Tube, hz: float) -> complex:
    """The plane wave's round trip, ``R(ka)·e^(−2Lα)·e^(−i·2L(k + α))``."""
    _hz(hz)
    return _plane(tube, hz)


def fade(arrival_s: float) -> float:
    """The window's fade for a part arriving ``arrival_s`` after the call: 1
    to 1.35 s, a cosine's square to 1.65 s, nothing after."""
    if arrival_s <= FADE_FROM_S:
        return 1.0
    if arrival_s >= LATEST_S:
        return 0.0
    return math.cos(0.5 * math.pi * (arrival_s - FADE_FROM_S) / (LATEST_S - FADE_FROM_S)) ** 2


def _cross(tube: Tube, hz: float) -> complex:
    q = _along(tube, hz)
    if q == 0:
        return 0j
    k_z = wave_number(tube, hz) * q
    alpha = _alpha(tube, hz) / q
    trip = 2 * tube.length_m
    turn = reflection(k_z * tube.diameter_m / 2) * fade(trip / (sound_m_s(tube.air_c) * q))
    return turn * cmath.exp(complex(-alpha * trip, -(k_z + alpha) * trip))


def cross_echo(tube: Tube, hz: float) -> complex:
    """The first cross mode's round trip, as the plane wave's at its own wave
    number along the tube, ``k_z = k·q``, its walls' damping ``α/q`` a metre,
    ``q = √(1 − (f_c/f)²)``; faded by its arrival; nothing at and below ``f_c``."""
    _hz(hz)
    return _cross(tube, hz)


def _trip(tube: Tube, share: float, hz: float) -> complex:
    """``H₀ + s·H₁₁`` at any frequency from naught on: at naught the open end
    throws the wave back whole and turned over, and nothing is damped."""
    if hz == 0:
        return complex(-1.0, 0.0)
    plane = _plane(tube, hz)
    return plane + share * _cross(tube, hz) if share else plane


def echo(tube: Tube, place: str, hz: float) -> complex:
    """The whole round trip, ``H₀ + s·H₁₁``, ``s`` the call's share in the cross mode."""
    _place(place)
    _hz(hz)
    return _trip(tube, SHARES[place], hz)


def lines(call: str) -> tuple[tuple[float, float], ...]:
    """A tone's lines, ``(frequency, level)``: the shout's harmonics up to
    4 kHz on its vowel's shape, the whistle's tone and octave; a clap has none."""
    _call(call)
    if call == "whistle":
        return ((WHISTLE_HZ, 1.0), (2 * WHISTLE_HZ, WHISTLE_OCTAVE))
    if call == "clap":
        return ()
    out = []
    for n in range(1, int(HIGHEST_HZ / SHOUT_HZ) + 1):
        f = n * SHOUT_HZ
        bumps = sum(
            share * math.exp(-(((f - mid) / FORMANT_WIDTH_HZ) ** 2))
            for mid, share in zip(FORMANTS_HZ, FORMANT_SHARES, strict=True)
        )
        out.append((f, SHOUT_FLOOR / n + bumps))
    return tuple(out)


def _swell_s(call: str) -> float:
    return SHOUT_S if call == "shout" else WHISTLE_S


def call_spectrum(call: str, hz: float) -> complex:
    """The call's spectrum at ``hz`` (any frequency from naught on): the clap's
    Gaussian click ``e^(−(2πfσ)²/2)``, a tone's lines each widened by its
    swell; the call centred ``CALL_AT_S`` in."""
    _call(call)
    if not (math.isfinite(hz) and hz >= 0):
        raise ValueError("a frequency is naught or more")
    if call == "clap":
        size = math.exp(-((2 * math.pi * hz * CLAP_S) ** 2) / 2)
    else:
        sigma = _swell_s(call)
        size = sum(level * math.exp(-((2 * math.pi * (hz - f) * sigma) ** 2) / 2) for f, level in lines(call))
    return size * cmath.exp(complex(0, -2 * math.pi * hz * CALL_AT_S))


def inverse_fft(values: list[complex]) -> list[complex]:
    """``z_n = Σ_k X_k·e^(+2πi·kn/N)``, ``N`` a power of two: radix 2, in
    place after the bit-reversed order, the twiddles from their own angles."""
    n = len(values)
    if n < 2 or n & (n - 1):
        raise ValueError("the transform's length is a power of two")
    out = list(values)
    j = 0
    for i in range(1, n):
        bit = n >> 1
        while j & bit:
            j ^= bit
            bit >>= 1
        j |= bit
        if i < j:
            out[i], out[j] = out[j], out[i]
    size = 2
    while size <= n:
        half = size // 2
        twiddles = [complex(math.cos(2 * math.pi * m / size), math.sin(2 * math.pi * m / size)) for m in range(half)]
        for start in range(0, n, size):
            for m in range(half):
                a, b = out[start + m], out[start + m + half] * twiddles[m]
                out[start + m], out[start + m + half] = a + b, a - b
        size *= 2
    return out


def _envelope(spectrum: list[complex]) -> list[float]:
    """The sound's largest swing in each block: the spectrum's positive half
    doubled, the rest naught, inverted; its real part is the sound."""
    step = SAMPLE_HZ / SAMPLES
    doubled = [x * (2 * step if k else step) for k, x in enumerate(spectrum)]
    signal = inverse_fft(doubled + [0j] * (SAMPLES - len(doubled)))
    return [max(abs(z.real) for z in signal[i : i + BLOCK]) for i in range(0, SAMPLES, BLOCK)]


@dataclass(frozen=True)
class Trace:
    #: The block's start, s from the window's start (the call is 0.15 s in).
    times_s: tuple[float, ...]
    #: The call's and the echo's largest swing in each block, over the call's
    #: largest.
    call: tuple[float, ...]
    echo: tuple[float, ...]


def trace(tube: Tube, call: str, place: str) -> Trace:
    """The call and its echo against time: the inverse transform of the call's
    spectrum and of the call's times the round trip's."""
    _call(call)
    _place(place)
    step = SAMPLE_HZ / SAMPLES
    bins = [k * step for k in range(SAMPLES // 2 + 1)]
    sent = [call_spectrum(call, f) for f in bins]
    trip = [_trip(tube, SHARES[place], f) for f in bins]
    heard = [x * h for x, h in zip(sent, trip, strict=True)]
    call_env, echo_env = _envelope(sent), _envelope(heard)
    top = max(call_env)
    return Trace(
        times_s=tuple(i * BLOCK / SAMPLE_HZ for i in range(len(call_env))),
        call=tuple(v / top for v in call_env),
        echo=tuple(v / top for v in echo_env),
    )


@dataclass(frozen=True)
class Level:
    #: A frequency of the call, and how strong the call, the plane wave's echo
    #: and the cross mode's echo are there, each over the call's strongest.
    hz: float
    call: float
    plane: float
    cross: float


def spectrum(tube: Tube, call: str, place: str) -> tuple[Level, ...]:
    """The call's and the echo's spectrum, for the chart: a clap at
    ``SPECTRUM_POINTS`` frequencies evenly on a log scale from 20 Hz to 4 kHz,
    a tone at its lines."""
    _place(place)
    share = SHARES[place]
    tones = lines(call)
    if tones:
        top = max(level for _, level in tones)
        points = [(f, level / top) for f, level in tones]
    else:
        span = math.log(HIGHEST_HZ / LOWEST_HZ)
        hzs = [min(HIGHEST_HZ, LOWEST_HZ * math.exp(span * i / (SPECTRUM_POINTS - 1))) for i in range(SPECTRUM_POINTS)]
        points = [(f, abs(call_spectrum(call, f))) for f in hzs]
    return tuple(
        Level(hz=f, call=level, plane=level * abs(_plane(tube, f)), cross=level * share * abs(_cross(tube, f)))
        for f, level in points
    )


#: The clap's parts of the cross mode the drawing follows: those back this many
#: times the plane wave's delay after the call.
SWEEP_LATER = (1.1, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0)


@dataclass(frozen=True)
class Part:
    #: A part of the cross mode: its frequency, its speed along the tube, when
    #: it is back (s after the call), and how strong it is back, over the
    #: call's strongest.
    hz: float
    speed_m_s: float
    arrival_s: float
    level: float


def sweep(tube: Tube, call: str, place: str) -> tuple[Part, ...]:
    """The cross mode's parts the drawing follows down the tube and back: a
    clap's at ``SWEEP_LATER`` times the delay, ``f = f_c/√(1 − 1/r²)``, within
    4 kHz; a tone's lines above the cut-off."""
    _place(place)
    share = SHARES[place]
    f_c = cutoff_hz(tube)
    tones = lines(call)
    if tones:
        top = max(level for _, level in tones)
        picked = [(f, level / top) for f, level in tones if f > f_c]
    else:
        hzs = [f_c / math.sqrt(1 - 1 / (r * r)) for r in SWEEP_LATER]
        picked = [(f, abs(call_spectrum(call, f))) for f in hzs if f <= HIGHEST_HZ]
    out = []
    for f, level in picked:
        speed = group_speed_m_s(tube, f)
        out.append(
            Part(
                hz=f,
                speed_m_s=speed,
                arrival_s=2 * tube.length_m / speed,
                level=level * share * abs(_cross(tube, f)),
            )
        )
    return tuple(out)


@dataclass(frozen=True)
class EchoFigures:
    #: The air and the tube: the speed of sound, the echo's delay, the cross
    #: mode's cut-off.
    sound_m_s: float
    delay_s: float
    cutoff_hz: float
    #: At the chosen frequency: ``ka``; the walls' damping a metre and over the
    #: round trip; the open end's loss and where it seems to turn the wave; the
    #: plane wave's echo, how far below the call (dB, a loss counted positive).
    ka: float
    wall_np_m: float
    wall_db: float
    end_db: float
    end_correction_m: float
    plane_db: float
    #: The cross mode there: its speed and when it is back; ``None`` each at
    #: and below the cut-off.
    group_speed_m_s: float | None
    cross_arrival_s: float | None


def figures(tube: Tube, hz: float) -> EchoFigures:
    """The page's numbers for ``tube`` at the chosen frequency ``hz``."""
    _hz(hz)
    alpha = _alpha(tube, hz)
    wall_db = DB_PER_NP * alpha * 2 * tube.length_m
    end_db = -20 * math.log10(abs(end_reflection(tube, hz)))
    speed = group_speed_m_s(tube, hz)
    return EchoFigures(
        sound_m_s=sound_m_s(tube.air_c),
        delay_s=delay_s(tube),
        cutoff_hz=cutoff_hz(tube),
        ka=wave_number(tube, hz) * tube.diameter_m / 2,
        wall_np_m=alpha,
        wall_db=wall_db,
        end_db=end_db,
        end_correction_m=end_correction_m(tube, hz),
        plane_db=wall_db + end_db,
        group_speed_m_s=speed if speed > 0 else None,
        cross_arrival_s=cross_arrival_s(tube, hz),
    )
