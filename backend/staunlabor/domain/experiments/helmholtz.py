"""The bottle organ: eight bottles blown across, their water levels tuned to a
scale; the more water, the higher the tone, and three quarters full is an
octave up.

The exhibit is a row of eight equal bottles with water in them. Blown across
its mouth, a bottle sounds the tone of the air inside it; water takes the place
of air, and the less air is left, the higher the tone. The page computes each
bottle's tone and the water each needs for the major scale over the empty
bottle's tone.

**Helmholtz's formula** (:func:`formula_hz`). The air in the neck moves to and
fro as one plug; the air in the body is the spring it compresses: the mass
``ρ·A·L′`` on the spring ``ρ·c²·A²/V`` (German Wikipedia, "Helmholtz-Resonator")
swings at ``f = (c/2π)·√(A/(V·L′))`` (Wikipedia, "Helmholtz resonance"), ``A``
the neck's cross-section, ``V`` the air in the body, ``L′`` the neck's length
with its end corrections, the air that moves with the plug beyond either end:
``L′ = L + 1.5·r`` for a neck of radius ``r`` whose outer end is unflanged
(Monteiro, Stari, Cabeza and Martí 2018, "A bottle of tea as a universal
Helmholtz resonator", arXiv:1805.04014; Irvine, "Beverage bottles as Helmholtz
resonators", Vibrationdata Newsletter, January 2004). Rayleigh's flanged end,
"probably not far from ·82 R" (*The Theory of Sound* II §307), and Levine and
Schwinger's unflanged 0.6133·r (Wikipedia, "End correction") sum to 1.43·r;
Wolfe (UNSW, "Helmholtz Resonance") takes "0.6 times the radius at the outside
end, and one radius at the inside end", "very approximately". The speed of
sound in dry air ``c = 331.3·√(1 + θ/273.15)`` m/s (Wikipedia, "Speed of
sound").

**A quarter of the air, an octave up** (:func:`formula_share`). The formula's
tone goes as ``1/√V``: a quarter of the air doubles it, and a step of ``s``
semitones of the equal-tempered scale, the ratio ``2^(s/12)`` (Wikipedia,
"Equal temperament"), takes the air down to ``2^(−s/6)`` of the empty
bottle's, whatever the bottle: three quarters of the body filled for the
octave.

**Where the formula fails** (:func:`tone_hz`, :func:`fails_share`). The formula
holds "only in the limit when the wave-length is indefinitely great in
comparison with the dimensions of the vessel" (Rayleigh §303; Monteiro et al.:
"valid provided that the linear dimensions are smaller than the typical
wavelength"). As water rises the tone climbs, its wave shortens, and the neck
is no longer short against it. The page's tone takes the neck as what it is, a
pipe of length ``L′``, open to the room and closed below by the body's air as
a spring: ``x·tan x = A·L′/V``, ``x = 2π·f·L′/c`` (derived: the neck's air
column, closed by the compliance ``V/(ρc²)``, as a pipe's impedance gives it).
While ``x ≪ 1`` it is the formula; it lies under it by ``1/√(1 + A·L′/(3V))``
to the next order; the formula is 5 % high once ``x`` reaches 0.52, the neck a
twelfth of the wavelength long; full to the neck, with no air left, the
formula's tone is infinite, and the neck alone sounds as a pipe closed by the
water, ``x = π/2``, ``f = c/(4·L′)``. The levels for the scale are found on this
tone, by halving.

**The bottles** (:data:`BOTTLES`). Monteiro et al.'s bottle of tea, 435 cm³ of
air to the neck, the neck 29.0 mm across and 70 mm long; Irvine's 2-litre soda
bottle, 2 L, the neck 0.875 in across and 1.2 in long; a wine bottle of 75 cl,
750 cm³ to the neck, its neck 18.5 mm across and 9 cm long with the shoulder's
narrow part. The bodies' widths are assumed (they shape only the drawing and
the water's height in it: the tone knows the air's volume, not its shape), and
so is everything of the wine bottle.

**What it leaves out.** The body's own wave: its air is taken as one spring,
which holds while the body is short against the wavelength, as the neck's
does not; a tall bottle's tone lies a little lower. The shoulder: the body is a
cylinder up to the neck's foot, the neck a cylinder of one width, a real
bottle's taper between the two belongs to neither (where the neck ends "cannot
be defined unambiguously", Barro et al. 2023, arXiv:2305.07483). The end
corrections' change as the water nears the neck. The breath: the lip and the
jet over the mouth add to its end correction, and blown air is warmer than the
room (Monteiro et al.). The glass's give, the losses that set how long a tone
rings, the overtones.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The speed of sound in dry air at 0 °C, m/s, and the absolute zero's offset
#: (Wikipedia, "Speed of sound": ``331.3·√(1 + θ/273.15)``).
SOUND_0C_M_S = 331.3
KELVIN = 273.15
#: The neck's two end corrections together, in radii: ``L′ = L + 1.5·r``
#: (Monteiro et al. 2018; Irvine 2004).
END_RADII = 1.5
#: The equal-tempered scale: A4 at 440 Hz, its number, twelve semitones an octave.
A4_HZ = 440.0
A4_NUMBER = 69
SEMITONES = 12
#: The major scale over the empty bottle, in semitones: eight bottles, the
#: eighth an octave up.
SCALE: tuple[int, ...] = (0, 2, 4, 5, 7, 9, 11, 12)
#: How far the formula may lie above the page's tone before the page says it
#: fails: 5 %.
FAILS = 0.05
#: The bottles on the page: name, the body across, the air in it up to the
#: neck, the neck across and long, all in m and m³.
BOTTLES: tuple[tuple[str, float, float, float, float], ...] = (
    ("wine", 0.070, 750e-6, 0.0185, 0.090),
    ("tea", 0.065, 435e-6, 0.029, 0.070),
    ("soda", 0.104, 2e-3, 0.875 * 0.0254, 1.2 * 0.0254),
)
#: The tunes the bottles play, each note a step of :data:`SCALE` (0 the empty
#: bottle, 7 the octave) and its length in beats: the scale up; «Ah! vous
#: dirai-je, maman» (Twinkle, twinkle); the theme of Beethoven's «Ode an die
#: Freude».
# fmt: off
MELODIES: dict[str, tuple[tuple[int, float], ...]] = {
    "scale": ((0, 1.0), (1, 1.0), (2, 1.0), (3, 1.0), (4, 1.0), (5, 1.0), (6, 1.0), (7, 1.0)),
    "twinkle": (
        (0, 1.0), (0, 1.0), (4, 1.0), (4, 1.0), (5, 1.0), (5, 1.0), (4, 2.0),
        (3, 1.0), (3, 1.0), (2, 1.0), (2, 1.0), (1, 1.0), (1, 1.0), (0, 2.0),
    ),
    "joy": (
        (2, 1.0), (2, 1.0), (3, 1.0), (4, 1.0), (4, 1.0), (3, 1.0), (2, 1.0), (1, 1.0),
        (0, 1.0), (0, 1.0), (1, 1.0), (2, 1.0), (2, 1.5), (1, 0.5), (1, 2.0),
    ),
}
# fmt: on
#: A beat, s.
BEAT_S = 0.4
#: The page's start: eight empty wine bottles at 20 °C, the scale, the first bottle chosen.
START_BOTTLE = "wine"
START_AIR_C = 20.0
START_MELODY = "scale"


@dataclass(frozen=True)
class Bottle:
    #: Across the body inside, m: only for the drawing and the water's height.
    body_d_m: float = 0.070
    #: The air in the body up to the neck's foot, empty, m³.
    volume_m3: float = 750e-6
    #: Across the neck inside, and its length, m.
    neck_d_m: float = 0.0185
    neck_l_m: float = 0.090
    #: The air's temperature, °C.
    air_c: float = START_AIR_C

    def __post_init__(self) -> None:
        if not (math.isfinite(self.body_d_m) and 0.02 <= self.body_d_m <= 0.3):
            raise ValueError("the body is 2 to 30 cm across")
        if not (math.isfinite(self.volume_m3) and 20e-6 <= self.volume_m3 <= 10e-3):
            raise ValueError("the body holds 20 mL to 10 L")
        if not (math.isfinite(self.neck_d_m) and 0.005 <= self.neck_d_m <= 0.06 and self.neck_d_m < self.body_d_m):
            raise ValueError("the neck is 5 mm to 6 cm across, narrower than the body")
        if not (math.isfinite(self.neck_l_m) and 0 <= self.neck_l_m <= 0.3):
            raise ValueError("the neck is naught to 30 cm long")
        if not (math.isfinite(self.air_c) and -30 <= self.air_c <= 60):
            raise ValueError("the air is −30 to 60 °C")


@dataclass(frozen=True)
class Note:
    #: The nearest note of the equal-tempered scale: 0 for C to 11 for B, its
    #: octave (C4 is middle C), and how far above it the frequency lies.
    key: int
    octave: int
    cents: float


def _share(share: float) -> None:
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("the water fills naught to all of the body")


def bottle(name: str, air_c: float = START_AIR_C) -> Bottle:
    """The page's ``name`` (wine, tea, soda) in air at ``air_c``."""
    for known, body, volume, neck, length in BOTTLES:
        if known == name:
            return Bottle(body_d_m=body, volume_m3=volume, neck_d_m=neck, neck_l_m=length, air_c=air_c)
    raise ValueError(f"no bottle {name!r}")


def sound_m_s(air_c: float) -> float:
    """``331.3·√(1 + θ/273.15)``: dry air at ``air_c``."""
    return SOUND_0C_M_S * math.sqrt(1 + air_c / KELVIN)


def neck_area_m2(b: Bottle) -> float:
    """``A = π·d²/4``."""
    return math.pi * b.neck_d_m * b.neck_d_m / 4


def end_m(b: Bottle) -> float:
    """The neck's two end corrections, ``1.5·r``."""
    return END_RADII * b.neck_d_m / 2


def effective_m(b: Bottle) -> float:
    """``L′ = L + 1.5·r``: the plug of air that moves."""
    return b.neck_l_m + end_m(b)


def body_h_m(b: Bottle) -> float:
    """The body's height up to the neck's foot, a cylinder ``body_d_m`` across."""
    return b.volume_m3 / (math.pi * b.body_d_m * b.body_d_m / 4)


def air_m3(b: Bottle, share: float) -> float:
    """The air left in the body with ``share`` of it filled with water."""
    _share(share)
    return b.volume_m3 * (1 - share)


def formula_hz(b: Bottle, share: float) -> float:
    """Helmholtz's ``f = (c/2π)·√(A/(V·L′))``; refused with no air left."""
    air = air_m3(b, share)
    if air == 0:
        raise ValueError("with no air left the formula has no tone")
    return sound_m_s(b.air_c) / (2 * math.pi) * math.sqrt(neck_area_m2(b) / (air * effective_m(b)))


def neck_x(q: float) -> float:
    """The root of ``x·tan x = q`` in ``[0, π/2]``, by halving on
    ``x·sin x − q·cos x``, which rises through it; ``π/2`` for ``q = ∞``."""
    if math.isnan(q) or q < 0:
        raise ValueError("q is naught or more")
    if math.isinf(q):
        return math.pi / 2
    lo, hi = 0.0, math.pi / 2
    while True:
        mid = (lo + hi) / 2
        if mid in (lo, hi):
            return lo
        if mid * math.sin(mid) < q * math.cos(mid):
            lo = mid
        else:
            hi = mid


def _x(b: Bottle, share: float) -> float:
    """``x = k·L′`` of the page's tone: ``q = A·L′/V``, infinite with no air."""
    air = air_m3(b, share)
    q = math.inf if air == 0 else neck_area_m2(b) * effective_m(b) / air
    return neck_x(q)


def tone_hz(b: Bottle, share: float) -> float:
    """The page's tone: the neck a pipe closed by the body's air, ``x·tan x =
    A·L′/V``, ``f = x·c/(2π·L′)``."""
    return _x(b, share) * sound_m_s(b.air_c) / (2 * math.pi * effective_m(b))


def neck_hz(b: Bottle) -> float:
    """Full to the neck: the neck alone a pipe closed by the water, ``c/(4·L′)``."""
    return sound_m_s(b.air_c) / (4 * effective_m(b))


def _halve(reached: Callable[[float], bool]) -> float:
    """The least share in ``(0, 1]`` where ``reached`` holds, false below it and
    true above, by halving to the last bit."""
    lo, hi = 0.0, 1.0
    while True:
        mid = (lo + hi) / 2
        if mid in (lo, hi):
            return hi
        if reached(mid):
            hi = mid
        else:
            lo = mid


def share_for_hz(b: Bottle, hz: float) -> float | None:
    """How much of the body the water must fill for the page's tone to reach
    ``hz``; none below the empty bottle's tone or above the neck's."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("a tone has a frequency above nothing")
    empty = tone_hz(b, 0.0)
    if hz == empty:
        return 0.0
    if hz < empty or hz > neck_hz(b):
        return None
    return _halve(lambda s: tone_hz(b, s) >= hz)


def scale_shares(b: Bottle) -> tuple[float | None, ...]:
    """The water for the eight bottles of the major scale over the empty one's tone."""
    empty = tone_hz(b, 0.0)
    return tuple(0.0 if step == 0 else share_for_hz(b, empty * 2 ** (step / SEMITONES)) for step in SCALE)


def formula_share(step: int) -> float:
    """By the formula, the water for ``step`` semitones over the empty bottle:
    ``1 − 2^(−s/6)``, the same for every bottle."""
    if not 0 <= step <= 2 * SEMITONES:
        raise ValueError("a step is naught to two octaves")
    return 1 - 2 ** (-step / (SEMITONES / 2))


def fails_x() -> float:
    """``x`` where the formula lies :data:`FAILS` above the page's tone:
    ``√(tan x/x) = 1.05``, by halving between 0.1 and 1.5."""
    lo, hi = 0.1, 1.5
    while True:
        mid = (lo + hi) / 2
        if mid in (lo, hi):
            return hi
        if math.tan(mid) / mid < (1 + FAILS) ** 2:
            lo = mid
        else:
            hi = mid


def fails_share(b: Bottle) -> float:
    """From how much water on the formula is 5 % high: where ``A·L′/V``
    reaches ``x·tan x`` at :func:`fails_x`; naught if already at the start."""
    x = fails_x()
    air = neck_area_m2(b) * effective_m(b) / (x * math.tan(x))
    return max(0.0, 1 - air / b.volume_m3)


def note(hz: float) -> Note:
    """The nearest equal-tempered note, A4 at 440 Hz, and the cents above it."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("a tone has a frequency above nothing")
    number = A4_NUMBER + SEMITONES * math.log2(hz / A4_HZ)
    nearest = math.floor(number + 0.5)
    return Note(key=nearest % SEMITONES, octave=nearest // SEMITONES - 1, cents=100 * (number - nearest))


def cents(low_hz: float, high_hz: float) -> float:
    """``1200·log₂(f₂/f₁)``."""
    if not (low_hz > 0 and high_hz > 0):
        raise ValueError("an interval is between two tones above nothing")
    return 1200 * math.log2(high_hz / low_hz)


@dataclass(frozen=True)
class BottleFigures:
    #: The share filled, the water's height and volume, the air left.
    share: float
    water_m: float
    water_m3: float
    air_m3: float
    #: The speed of sound, the neck's area, its end corrections and effective length, the body's height.
    sound_m_s: float
    neck_area_m2: float
    end_m: float
    effective_m: float
    body_h_m: float
    #: The page's tone and its x = k·L′, its wavelength; the formula's (none with no air), how far above.
    tone_hz: float
    x: float
    wavelength_m: float
    formula_hz: float | None
    excess: float | None
    #: The empty bottle's tone, this one's cents over it, the neck's own as a closed pipe.
    empty_hz: float
    cents_over_empty: float
    neck_hz: float
    #: The water for the eight bottles of the scale by the page's tone (none out of reach), the
    #: eighth's for the octave, and the formula's; where the formula fails.
    scale: tuple[float | None, ...]
    octave_share: float | None
    formula_octave_share: float
    fails_share: float


def figures(b: Bottle, share: float) -> BottleFigures:
    """The page's numbers for ``b`` filled to ``share``."""
    air = air_m3(b, share)
    tone = tone_hz(b, share)
    empty = tone_hz(b, 0.0)
    formula = formula_hz(b, share) if air > 0 else None
    c = sound_m_s(b.air_c)
    scale = scale_shares(b)
    return BottleFigures(
        share=share,
        water_m=share * body_h_m(b),
        water_m3=b.volume_m3 - air,
        air_m3=air,
        sound_m_s=c,
        neck_area_m2=neck_area_m2(b),
        end_m=end_m(b),
        effective_m=effective_m(b),
        body_h_m=body_h_m(b),
        tone_hz=tone,
        x=_x(b, share),
        wavelength_m=c / tone,
        formula_hz=formula,
        excess=None if formula is None else formula / tone - 1,
        empty_hz=empty,
        cents_over_empty=cents(empty, tone),
        neck_hz=neck_hz(b),
        scale=scale,
        octave_share=scale[-1],
        formula_octave_share=formula_share(SEMITONES),
        fails_share=fails_share(b),
    )
