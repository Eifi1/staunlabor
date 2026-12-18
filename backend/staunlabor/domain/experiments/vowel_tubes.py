"""The talking tubes (the page ``vowels``): one buzz through tubes of different
inner shapes comes out as a, e, i, o or u.

The exhibit is a reed on a pump: blown alone it croaks; put on a tube, the same
buzz sounds fuller and, tube by tube, becomes one of the five vowels. The tubes
are the vocal tract cast in plastic: Arai's plate models (Acoust. Sci. & Tech.
28, 2007, Table 1) stack sixteen plates 10 mm thick, each with a round hole,
the holes' diameters those of Chiba and Kajiyama's five Japanese vowels.

**The air** (:func:`speed_of_sound_m_s`). Sound runs at
``c = 331.3·√(1 + θ/273.15)`` m/s in dry air at ``θ`` °C (Wikipedia, "Speed of
sound"): 343.2 m/s at 20 °C.

**The tube** (:class:`Tube`). Sections of equal length, glottis (the reed) to
lips (the open end), each with its own cross-section: Kelly and Lochbaum's
concatenated tube (Wikipedia, "Articulatory synthesis"). Plane waves only, no
losses on the way. A section of length ``l`` and area ``A`` is the lossless
transmission line's two-port (Wikipedia, "Two-port network", ``γ = jk``),
``[[cos kl, j·Z₀·sin kl], [j·sin kl/Z₀, cos kl]]``, ``Z₀ = ρc/A`` (Wikipedia,
"Acoustic impedance"), ``k = 2πf/c``; the tube's matrix is the sections'
product, glottis first. ``ρc`` cancels from everything here, so ``Z₀ = 1/A``.

**The ends.** At the reed the tube is closed: the reed feeds it a volume
velocity, whatever the pressure. At the lips it opens into the room: the air
there moves as a plug of length ``δ = 0.6133·r`` (Levine and Schwinger's end
correction for an unflanged pipe of radius ``r``, as Wikipedia's "End
correction" gives it), the load ``Z = j·ω·ρ·δ/A``; or, "ideal", ``p = 0``.
With ``[p_g, U_g] = M·[p_L, U_L]`` and ``p_L = Z·U_L``, the lips' volume
velocity over the reed's is ``1/D(f)``, ``D = M₂₁·Z + M₂₂``, real for a
lossless tube (:func:`denominator`).

**The formants** (:func:`formants_hz`) are the tube's resonances, where ``D``
is naught: found by a scan in steps of :data:`SCAN_HZ` for a change of sign, then
by halving the bracket until it cannot be halved, every one up to
:data:`TOP_HZ`. A straight tube closed at one end resonates at
``(2n − 1)·c/(4L)`` (Wikipedia, "Acoustic resonance"): 490, 1471 and 2452 Hz
for 17.5 cm at 20 °C with the ideal end; 474, 1422 and 2370 Hz with the end
correction of a tube 2 cm across.

**The sound** (:func:`level`, :func:`harmonics`) is Klatt's (J. Acoust. Soc.
Am. 67, 1980): ``P(f) = S(f)·T(f)·R(f)``. The source, a train of pulses at the
pitch ``f₀`` through a low-pass at 0 Hz, 100 Hz wide (his ``RGP``), falls at
about 12 dB an octave: ``S = 1/(1 + (2f/B_G)²)``. The tract is the product of
the formants' resonances, his eq. (6a), with his default widths 50, 70, 110,
250, 200 and 1000 Hz (Table I), the widths a lossless tube does not have. The
radiation from the mouth is the volume velocity's derivative, ``R ∝ f``. The
page plays the harmonics ``h·f₀`` up to :data:`TOP_HZ` with these amplitudes.

**The tubes.** Straight: 17.5 cm, 2 cm across (16 sections). Arai's plates:
16 × 10 mm (diameters from his Table 1, numbered from the lips, reversed here).
Story's MRI tract of one man (J. Acoust. Soc. Am. 123, 2008, Table I: 44
sections, the tract's length as given). The vowel chart: Hillenbrand et al.'s
means and standard deviations for 45 men, 48 women and 46 children (J. Acoust.
Soc. Am. 97, 1995, the data file ``vowdata.ds``): a "hod", e "hayed", i
"heed", o "hoed", u "who'd".

**The narrowing** (:func:`nomogram`): the straight tube with 3 cm of it
narrowed to 0.3 cm², the narrow part moved from the reed to the lips, its
lowest three formants at each place.

**What it leaves out.** Every loss in the tube (the walls' give, friction and
heat at the walls, which Story's calculation keeps and which raise his closed
vowels' lowest formant); the radiation's resistance and the end correction's
fall at high frequencies; waves across the tube, which matter above some
4 kHz in the widest; the side branches (nose, sinuses); how the reed itself
sounds and how the tube acts back on it; a pair of formants closer than the
scan's step, which is missed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: c = 331.3·√(1 + θ/273.15) m/s (Wikipedia, "Speed of sound").
SOUND_0C_M_S = 331.3
KELVIN_0C = 273.15
#: Levine and Schwinger's end correction of an unflanged pipe, a share of its radius.
END_SHARE = 0.6133
#: The formants and the harmonics played, up to here; the scan's step.
TOP_HZ = 5000.0
SCAN_HZ = 5.0
#: Klatt (1980), Table I: the default widths of formants 1 to 6, Hz; a seventh
#: and higher take the sixth's.
BANDWIDTHS_HZ = (50.0, 70.0, 110.0, 250.0, 200.0, 1000.0)
#: Klatt's source: impulses through a low-pass resonator at 0 Hz, 100 Hz wide.
SOURCE_WIDTH_HZ = 100.0

#: The page's start: Arai's tube for "a", 20 °C, a buzz at 120 Hz, the open
#: end corrected.
START_KIND = "plates"
START_VOWEL = "a"
TEMPERATURE_C = 20.0
PITCH_HZ = 120.0

VOWELS = ("a", "e", "i", "o", "u")
KINDS = ("straight", "plates", "mri")
GROUPS = ("men", "women", "children")

#: The straight tube: 17.5 cm, 2 cm across, in 16 sections.
STRAIGHT_LENGTH_M = 0.175
STRAIGHT_DIAMETER_MM = 20.0
STRAIGHT_SECTIONS = 16

#: Arai (2007), Table 1: the holes' diameters in mm, "Index no. from lips", 1 to 16.
PLATES_MM = {
    "i": (24, 14, 12, 10, 10, 10, 16, 24, 32, 32, 32, 32, 32, 32, 12, 12),
    "e": (24, 22, 22, 20, 18, 16, 16, 18, 24, 28, 30, 30, 30, 30, 12, 12),
    "a": (32, 28, 30, 34, 38, 38, 34, 30, 26, 20, 14, 12, 16, 26, 12, 12),
    "o": (14, 22, 26, 32, 38, 38, 34, 28, 22, 16, 14, 16, 22, 30, 12, 12),
    "u": (16, 14, 20, 22, 24, 26, 22, 14, 18, 26, 30, 30, 30, 30, 12, 12),
}
PLATE_M = 0.01


def _numbers(text: str) -> tuple[float, ...]:
    return tuple(float(x) for x in text.split())


#: Story (2008), Table I: 44 areas in cm², glottis (section 1) to lips, of [ɑ],
#: [e], [i], [o], [u]; the tract's length (VTL) in cm.
MRI_CM2 = {
    "a": _numbers(
        "0.56 0.62 0.66 0.78 0.97 1.16 1.12 0.82 0.55 0.45 0.37 0.29 0.21 0.15 0.16 "
        "0.25 0.34 0.43 0.54 0.61 0.67 0.98 1.76 2.75 3.52 4.08 4.74 5.61 6.6 7.61 "
        "8.48 9.06 9.29 9.26 9.06 8.64 7.91 6.98 6.02 5.13 4.55 4.52 4.71 4.72"
    ),
    "e": _numbers(
        "0.29 0.26 0.3 0.4 0.55 0.74 0.99 1.09 0.9 0.69 0.77 1.31 2.13 2.74 3.03 "
        "3.23 3.33 3.27 3.09 2.84 2.66 2.46 2.14 1.79 1.44 1.17 1 0.88 0.8 0.81 "
        "0.85 0.84 0.86 0.96 1.18 1.35 1.48 1.62 1.49 1.29 1.24 1.17 1.04 0.95"
    ),
    "i": _numbers(
        "0.51 0.59 0.62 0.72 1.24 2.3 3.3 3.59 3.22 2.86 3 3.61 4.39 4.95 5.17 "
        "5.16 5.18 5.26 5.2 5.02 4.71 4.13 3.43 2.83 2.32 1.83 1.46 1.23 1.08 0.94 "
        "0.8 0.67 0.55 0.46 0.4 0.36 0.35 0.35 0.38 0.51 0.74 0.92 0.96 0.91"
    ),
    "o": _numbers(
        "0.38 0.45 0.57 0.77 1.31 1.92 1.74 1.11 0.75 0.59 0.57 0.68 0.73 0.67 0.58 "
        "0.49 0.44 0.42 0.49 0.53 0.38 0.3 0.45 0.61 0.71 0.79 0.86 1.01 1.41 2.09 "
        "3 4.1 5.16 6.22 7.34 8.15 8.61 8.37 6.76 4.37 2.3 1.06 0.58 0.47"
    ),
    "u": _numbers(
        "0.54 0.61 0.66 0.75 1.13 1.99 2.83 2.9 2.52 2.4 2.83 3.56 3.99 3.89 3.5 "
        "3.04 2.64 2.44 2.31 2.07 1.8 1.52 1.14 0.74 0.42 0.22 0.14 0.2 0.47 0.89 "
        "1.15 1.42 2.17 3.04 3.69 4.7 5.74 5.41 3.82 2.34 1.35 0.65 0.29 0.16"
    ),
}
MRI_LENGTH_CM = {"a": 17.09, "e": 16.98, "i": 16.90, "o": 18.33, "u": 19.59}

#: Hillenbrand et al. (1995), ``vowdata.ds``: F1's mean and standard deviation,
#: then F2's, in Hz, for men, women and children ("ah", "ei", "iy", "oa", "uw").
CHART = {
    "a": {
        "men": (756.489, 62.285, 1308.933, 111.015),
        "women": (921.125, 96.743, 1525.830, 124.963),
        "children": (991.913, 129.108, 1688.932, 163.325),
    },
    "e": {
        "men": (476.089, 40.962, 2089.867, 139.597),
        "women": (535.479, 62.951, 2525.625, 154.479),
        "children": (565.043, 60.245, 2649.370, 163.362),
    },
    "i": {
        "men": (342.689, 28.231, 2322.778, 136.311),
        "women": (437.250, 40.621, 2761.313, 147.440),
        "children": (452.152, 44.813, 3081.674, 191.268),
    },
    "o": {
        "men": (497.733, 42.636, 910.356, 98.147),
        "women": (555.458, 80.599, 1035.521, 122.557),
        "children": (598.913, 65.350, 1139.955, 158.288),
    },
    "u": {
        "men": (379.667, 33.261, 992.244, 113.286),
        "women": (459.667, 38.679, 1105.521, 205.257),
        "children": (492.674, 44.850, 1403.933, 334.608),
    },
}

#: The narrowing of the trick: the straight tube in 35 sections of 0.5 cm, six
#: of them (3 cm) narrowed to 0.3 cm², centred from 1.5 cm to 16 cm from the reed.
NARROW_SECTIONS = 35
NARROW_CM2 = 0.3
NARROW_SPAN = 6
NARROW_CENTRES_CM = tuple(1.5 + 0.5 * i for i in range(30))

#: The bounds a tube is held to: sections, each area, the length; the air; the pitch.
MOST_SECTIONS = 64
AREA_CM2 = (0.05, 20.0)
LENGTH_M = (0.05, 0.3)
CELSIUS = (-30.0, 60.0)
PITCH = (50.0, 500.0)


@dataclass(frozen=True)
class Tube:
    #: The cross-sections, glottis (the reed) first, lips (the open end) last.
    areas_cm2: tuple[float, ...]
    #: From the reed to the open end; every section is as long as the next.
    length_m: float

    def __post_init__(self) -> None:
        if not 1 <= len(self.areas_cm2) <= MOST_SECTIONS:
            raise ValueError(f"a tube has 1 to {MOST_SECTIONS} sections")
        if not all(math.isfinite(a) and AREA_CM2[0] <= a <= AREA_CM2[1] for a in self.areas_cm2):
            raise ValueError("each section is 0.05 to 20 cm² across")
        if not (math.isfinite(self.length_m) and LENGTH_M[0] <= self.length_m <= LENGTH_M[1]):
            raise ValueError("a tube is 5 to 30 cm long")


def _circle_cm2(diameter_mm: float) -> float:
    return math.pi * (diameter_mm / 20) ** 2


def preset(kind: str, vowel: str) -> Tube:
    """The page's tubes: ``"straight"`` (the vowel unused), Arai's ``"plates"``
    or Story's ``"mri"`` tract for ``vowel``."""
    if kind not in KINDS:
        raise ValueError("a tube is straight, plates or mri")
    if vowel not in VOWELS:
        raise ValueError("a vowel is a, e, i, o or u")
    if kind == "straight":
        return Tube((_circle_cm2(STRAIGHT_DIAMETER_MM),) * STRAIGHT_SECTIONS, STRAIGHT_LENGTH_M)
    if kind == "plates":
        holes = PLATES_MM[vowel]
        return Tube(tuple(_circle_cm2(d) for d in reversed(holes)), PLATE_M * len(holes))
    return Tube(MRI_CM2[vowel], MRI_LENGTH_CM[vowel] / 100)


def speed_of_sound_m_s(celsius: float) -> float:
    """``331.3·√(1 + θ/273.15)``: dry air at ``celsius``."""
    if not (math.isfinite(celsius) and CELSIUS[0] <= celsius <= CELSIUS[1]):
        raise ValueError("the air is −30 to 60 °C")
    return SOUND_0C_M_S * math.sqrt(1 + celsius / KELVIN_0C)


def end_correction_m(tube: Tube) -> float:
    """``δ = 0.6133·r``, ``r`` the open end's radius."""
    return END_SHARE * math.sqrt(tube.areas_cm2[-1] * 1e-4 / math.pi)


def _sound(sound_m_s: float) -> None:
    if not (math.isfinite(sound_m_s) and 100 <= sound_m_s <= 1000):
        raise ValueError("sound runs at 100 to 1000 m/s")


def denominator(tube: Tube, frequency_hz: float, sound_m_s: float, corrected: bool) -> float:
    """``D = M₂₂ + M₂₁·Z`` at ``frequency_hz``: the reed's volume velocity over
    the lips'. Each section's matrix is ``[[a, j·b], [j·c, d]]`` with ``a, b, c,
    d`` real, and so is their product; the end's load ``Z = j·X``,
    ``X = k·δ/A`` (``ρc`` cancels), so ``D = d − c·X``."""
    _sound(sound_m_s)
    if not (math.isfinite(frequency_hz) and frequency_hz >= 0):
        raise ValueError("a frequency is naught or more")
    k = 2 * math.pi * frequency_hz / sound_m_s
    turn = k * tube.length_m / len(tube.areas_cm2)
    cos, sin = math.cos(turn), math.sin(turn)
    a, b, c, d = 1.0, 0.0, 0.0, 1.0
    for area in tube.areas_cm2:
        a, b, c, d = (
            a * cos - b * area * sin,
            a * sin / area + b * cos,
            c * cos + d * area * sin,
            d * cos - c * sin / area,
        )
    load = k * end_correction_m(tube) / tube.areas_cm2[-1] if corrected else 0.0
    return d - c * load


def formants_hz(tube: Tube, sound_m_s: float, corrected: bool) -> tuple[float, ...]:
    """Every zero of :func:`denominator` up to :data:`TOP_HZ`, lowest first: a
    scan in steps of :data:`SCAN_HZ` for a change of sign, each bracket halved
    until it cannot be halved. ``D(0) = 1``."""
    found: list[float] = []
    before = 1.0
    for step in range(1, int(TOP_HZ / SCAN_HZ) + 1):
        f = step * SCAN_HZ
        after = denominator(tube, f, sound_m_s, corrected)
        if (after > 0) != (before > 0):
            found.append(_halved(tube, sound_m_s, corrected, f - SCAN_HZ, f, before))
        before = after
    return tuple(found)


def _halved(tube: Tube, sound_m_s: float, corrected: bool, lo: float, hi: float, at_lo: float) -> float:
    while True:
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            return mid
        value = denominator(tube, mid, sound_m_s, corrected)
        if value == 0:
            return mid
        if (value > 0) == (at_lo > 0):
            lo, at_lo = mid, value
        else:
            hi = mid


def quarter_wave_hz(length_m: float, sound_m_s: float, n: int = 1) -> float:
    """``(2n − 1)·c/(4L)``: the ``n``-th resonance of a straight tube closed at
    one end, its open end ideal."""
    _sound(sound_m_s)
    if isinstance(n, bool) or not isinstance(n, int) or n < 1:
        raise ValueError("a resonance is counted from 1")
    return (2 * n - 1) * sound_m_s / (4 * length_m)


def _frequency(f: float) -> None:
    if not (math.isfinite(f) and 0 <= f <= 2 * TOP_HZ):
        raise ValueError(f"a frequency is 0 to {2 * TOP_HZ:g} Hz here")


def source_level(f: float) -> float:
    """Klatt's voicing source, ``1/(1 + (2f/B_G)²)``: 1 at 0 Hz, falling 12 dB
    an octave well above 50 Hz."""
    _frequency(f)
    return 1 / (1 + (2 * f / SOURCE_WIDTH_HZ) ** 2)


def bandwidth_hz(n: int) -> float:
    """The ``n``-th formant's width, Klatt's default (Table I)."""
    if isinstance(n, bool) or not isinstance(n, int) or n < 1:
        raise ValueError("a formant is counted from 1")
    return BANDWIDTHS_HZ[min(n, len(BANDWIDTHS_HZ)) - 1]


def transfer(f: float, formants: tuple[float, ...]) -> float:
    """``|T(f)| = Π |s_n|²/|(s + s_n)(s + s_n*)|``, ``s = j2πf``,
    ``s_n = πB_n + j2πF_n`` (Klatt's eq. 6a): 1 at 0 Hz."""
    _frequency(f)
    w = 2 * math.pi * f
    out = 1.0
    for n, formant in enumerate(formants, start=1):
        if not (math.isfinite(formant) and formant > 0):
            raise ValueError("a formant lies above naught")
        sigma, wn = math.pi * bandwidth_hz(n), 2 * math.pi * formant
        out *= (sigma * sigma + wn * wn) / (math.hypot(sigma, w + wn) * math.hypot(sigma, w - wn))
    return out


def level(f: float, formants: tuple[float, ...]) -> float:
    """``S(f)·T(f)·R(f)`` with ``R = f/1 kHz``: the sound's amplitude at ``f``
    in front of the open end, in no unit."""
    return source_level(f) * transfer(f, formants) * f / 1000


def harmonics(pitch_hz: float, formants: tuple[float, ...]) -> tuple[float, ...]:
    """The buzz's harmonics ``h·f₀`` up to :data:`TOP_HZ` after the tube, each
    over the loudest."""
    if not (math.isfinite(pitch_hz) and PITCH[0] <= pitch_hz <= PITCH[1]):
        raise ValueError("the buzz is 50 to 500 Hz")
    levels = [level(h * pitch_hz, formants) for h in range(1, int(TOP_HZ / pitch_hz) + 1)]
    loudest = max(levels)
    return tuple(v / loudest for v in levels)


def narrowed(centre_cm: float) -> Tube:
    """The trick's tube: the straight one in :data:`NARROW_SECTIONS` sections,
    those whose middles lie less than half of :data:`NARROW_SPAN` sections from
    ``centre_cm`` (from the reed) narrowed to :data:`NARROW_CM2`: six where
    ``centre_cm`` falls on a joint, as every centre of the chart does."""
    piece_cm = STRAIGHT_LENGTH_M * 100 / NARROW_SECTIONS
    half = NARROW_SPAN * piece_cm / 2
    if not (math.isfinite(centre_cm) and half <= centre_cm <= STRAIGHT_LENGTH_M * 100 - half):
        raise ValueError("the narrow part lies within the tube")
    wide = _circle_cm2(STRAIGHT_DIAMETER_MM)
    areas = tuple(NARROW_CM2 if abs((i + 0.5) * piece_cm - centre_cm) < half else wide for i in range(NARROW_SECTIONS))
    return Tube(areas, STRAIGHT_LENGTH_M)


def nomogram() -> tuple[tuple[float, float, float, float], ...]:
    """At each of :data:`NARROW_CENTRES_CM`, the narrowed tube's lowest three
    formants at 20 °C, the end corrected: ``(centre_cm, F1, F2, F3)``."""
    c = speed_of_sound_m_s(TEMPERATURE_C)
    rows = []
    for centre in NARROW_CENTRES_CM:
        f1, f2, f3 = formants_hz(narrowed(centre), c, True)[:3]
        rows.append((centre, f1, f2, f3))
    return tuple(rows)


@dataclass(frozen=True)
class VowelFigures:
    #: c: how fast sound runs in the tube's air.
    speed_m_s: float
    #: L: the tube's length.
    length_m: float
    #: δ: how much longer the open end makes it act; 0 when ideal.
    end_m: float
    #: c/(4L): a straight tube's lowest resonance, its end ideal.
    quarter_hz: float
    #: The tube's formants up to TOP_HZ, lowest first.
    formants_hz: tuple[float, ...]


def figures(tube: Tube, celsius: float, corrected: bool) -> VowelFigures:
    """The page's numbers for ``tube`` in air at ``celsius``."""
    c = speed_of_sound_m_s(celsius)
    return VowelFigures(
        speed_m_s=c,
        length_m=tube.length_m,
        end_m=end_correction_m(tube) if corrected else 0.0,
        quarter_hz=quarter_wave_hz(tube.length_m, c),
        formants_hz=formants_hz(tube, c, corrected),
    )
