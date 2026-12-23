"""Silence from two sounds (the page ``silence``): the noise played once more upside
down, and what is left of the two at the ear when the second comes a little late or a
little too weak.

A microphone on the outside of a headphone's cup hears the noise, the electronics turn it
over, and the loudspeaker in the cup plays it: "a sound wave with the same amplitude but
with an inverted phase" (English Wikipedia, "Active noise control"). Paul Lueg wrote it
down first (US patent 2,043,416, filed in Germany on 27 January 1933, granted on 9 June
1936): "the two sound waves will silence each other or dampen each other".

**What is left** (:func:`residue`). At the ear the pressures add, ``p(t) ∓ g·p(t − τ)``:
``g`` how strong the counter sound is, ``τ`` how late it comes. Of a steady tone of pitch
``f`` stays the share ``r = √((1 − g)² + 2g·(1 − cos 2πfτ))``; with ``g = 1`` that is
``2·|sin πfτ|``, the ``‖e‖² = 2w²p²·[1 − cos(ω·Δt)]`` of the paper on synchronisation
errors (arXiv 2310.04249, equation 18). In decibels ``20·log₁₀ r``. So a delay counts only
against the length of one swing: ten decibels quieter up to a twentieth of a swing late,
nothing gained from a sixth on (:func:`quiet_to_hz`, derived). A whole swing late, a
steady tone is silent again.

**One knock** (:func:`pressure`). A bump three swings long, ``e^(−t²/2s²)·cos 2πft`` with
``s = 1/(2f)``: it does not come again, so a whole swing late nothing meets it. What is
left is told by its energy, ``r² = (1 − g)² + 2g·(1 − ρ(τ))`` with the knock's likeness to
itself ``ρ`` in closed form (derived, held to a sum over the pressure by the tests).

**The room** (:func:`patch_half_m`). Noise from every direction, the counter sound from a
loudspeaker, both equal and opposite at one point. A distance ``Δ`` off, along a line that
leads ``Δ·cos φ`` further from the loudspeaker, ``ε = 2·(1 − sin(kΔ)/(kΔ)·cos(kΔ·cos φ))``
is left of the energy: Rafaely's equation 14 for a pure tone (arXiv 2310.04191, 2001), the
loudspeaker's own fall with distance left out as in his limit ``r₁ ≈ r₀``. On the line to
the loudspeaker it is ten decibels quieter over ``0.088 λ``, the well-known "tenth of a
wavelength"; across it over twice that.

**What it leaves out.** The cup's padding, which dampens high pitches by itself; the
microphone's, loudspeaker's and ear canal's own response, which change strength and delay
with the pitch; feedback systems, whose microphone sits inside the cup; adaptive filters,
which readjust all the time; the electronics' own hiss. The 20 µs and the full strength of
the page's start are assumed, no maker's figures.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound in air at 20 °C, m/s ("about 343 m/s", Wikipedia).
SOUND_M_S = 343.0
#: From ear to ear, m (Wikipedia's note to "Active noise control": "about 21.5 cm").
HEAD_M = 0.215
#: What "ten decibels quieter" leaves of the pressure and of the energy.
QUIET_DB = -10.0
QUIET = 10 ** (QUIET_DB / 20)
#: Under a millionth of the noise's pressure, 120 decibels down, counts as nothing left: a
#: tone one swing late cancels exactly, and what the rounding leaves of it is no sound.
HUSHED = 1e-6
#: The knock's half width in swings: ``s·f``.
SPAN = 0.5
#: The noises and what the loudspeaker does with them: its sign.
KINDS = ("tone", "knock")
COUNTERS = {"off": 0, "same": 1, "inverted": -1}
#: The engine's bounds: pitch in Hz, delay in µs, strength.
PITCH_HZ = (20.0, 20_000.0)
MOST_DELAY_US = 10_000.0
MOST_STRENGTH = 2.0


@dataclass(frozen=True)
class Phones:
    #: A steady tone or one knock.
    kind: str = "tone"
    #: f: swings a second.
    pitch_hz: float = 100.0
    #: What the loudspeaker plays: nothing, the noise as it is, or upside down.
    counter: str = "inverted"
    #: τ: how late the counter sound is, µs.
    delay_us: float = 20.0
    #: g: its strength against the noise's.
    strength: float = 1.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError(f"the noise is one of {', '.join(KINDS)}")
        if self.counter not in COUNTERS:
            raise ValueError(f"the counter sound is one of {', '.join(COUNTERS)}")
        if not (math.isfinite(self.pitch_hz) and PITCH_HZ[0] <= self.pitch_hz <= PITCH_HZ[1]):
            raise ValueError("the pitch is 20 to 20000 Hz")
        if not (math.isfinite(self.delay_us) and 0 <= self.delay_us <= MOST_DELAY_US):
            raise ValueError("the delay is naught to 10000 µs")
        if not (math.isfinite(self.strength) and 0 <= self.strength <= MOST_STRENGTH):
            raise ValueError("the strength is naught to 2")


def pressure(kind: str, swings: float) -> float:
    """The noise's pressure ``swings`` swings after its crest, its crest 1."""
    if kind not in KINDS:
        raise ValueError(f"the noise is one of {', '.join(KINDS)}")
    if not math.isfinite(swings):
        raise ValueError("a time is a number")
    tone = math.cos(2 * math.pi * swings)
    return tone if kind == "tone" else tone * math.exp(-(swings**2) / (2 * SPAN**2))


def unlike(kind: str, swings: float) -> float:
    """``1 − ρ``: how unlike the noise is to itself ``swings`` swings later, 0 to 2. Written
    with ``sin²`` and ``expm1``, so that a short delay's tiny rest keeps its digits."""
    if kind not in KINDS:
        raise ValueError(f"the noise is one of {', '.join(KINDS)}")
    if not math.isfinite(swings):
        raise ValueError("a time is a number")
    # From the nearest whole swing, where the sine is naught and not its rounding.
    turned = 2 * math.sin(math.pi * (swings - math.floor(swings + 0.5))) ** 2
    if kind == "tone":
        return turned
    apart = -(swings**2) / (4 * SPAN**2)
    ripple = math.exp(-((2 * math.pi * SPAN) ** 2))
    return -math.expm1(apart) + math.exp(apart) * turned / (1 + ripple)


def residue(p: Phones) -> float:
    """``r``: what is left at the ear, the noise alone being 1; of a knock the root of its energy."""
    sign, g = COUNTERS[p.counter], p.strength
    if sign == 0:
        return 1.0
    off = unlike(p.kind, p.pitch_hz * p.delay_us / 1e6)
    return math.sqrt((1 - g) ** 2 + 2 * g * off if sign < 0 else max(0.0, (1 + g) ** 2 - 2 * g * off))


def level_db(share: float) -> float | None:
    """``20·log₁₀ r``; ``None`` where nothing is left (:data:`HUSHED`)."""
    if not (math.isfinite(share) and share >= 0):
        raise ValueError("a share is naught or more")
    return 20 * math.log10(share) if share > HUSHED else None


def quiet_to_hz(delay_us: float, strength: float, share: float) -> float | None:
    """Up to which pitch the counter sound leaves at most ``share`` of a steady tone:
    ``arccos(((1 + g²) − r²)/(2g))/(2πτ)``. Naught where its strength is too far off for any
    pitch; ``None`` where it does so for every pitch, with no delay or hardly any strength."""
    if not (math.isfinite(share) and 0 < share <= 1):
        raise ValueError("the share asked for is over naught and at most 1")
    if not (math.isfinite(delay_us) and delay_us >= 0 and math.isfinite(strength) and strength >= 0):
        raise ValueError("a delay and a strength are naught or more")
    room = share**2 - (1 - strength) ** 2
    if room < 0 or (strength == 0 and share < 1):
        return 0.0
    if delay_us == 0 or room >= 4 * strength:
        return None
    return math.acos(1 - room / (2 * strength)) / (2 * math.pi * delay_us / 1e6)


def _left(x: float, cos_phi: float) -> float:
    """``ε = 2·(1 − sin x/x·cos(x·cos φ))``, never under naught by a rounding."""
    return max(0.0, 2 * (1 - (math.sin(x) / x if x > 0 else 1.0) * math.cos(x * cos_phi)))


def patch_half_m(pitch_hz: float, cos_phi: float) -> float:
    """How far from the point of silence it is still ten decibels quieter, by halving:
    ``ε`` grows all the way to ``x = 1``, where it is over a tenth in every direction."""
    if not (math.isfinite(pitch_hz) and PITCH_HZ[0] <= pitch_hz <= PITCH_HZ[1]):
        raise ValueError("the pitch is 20 to 20000 Hz")
    if not (math.isfinite(cos_phi) and -1 <= cos_phi <= 1):
        raise ValueError("a direction's cosine is −1 to 1")
    low, high = 0.0, 1.0
    for _ in range(52):
        middle = (low + high) / 2
        if _left(middle, cos_phi) <= QUIET**2:
            low = middle
        else:
            high = middle
    return low * SOUND_M_S / (2 * math.pi * pitch_hz)


@dataclass(frozen=True)
class SilenceFigures:
    #: r and its decibels against the noise alone; None for nothing left at all.
    residue: float
    level_db: float | None
    #: One swing, ms; how late the counter sound is in swings; how far sound goes in the delay, m.
    swing_ms: float
    late_swings: float
    way_m: float
    #: A steady tone upside down: ten decibels quieter up to, quieter at all up to.
    quiet_hz: float | None
    gain_hz: float | None
    #: The wavelength, and the quiet patch's width on the line to a loudspeaker in the room.
    wavelength_m: float
    patch_m: float


def figures(p: Phones) -> SilenceFigures:
    """The page's numbers for ``p``."""
    left = residue(p)
    return SilenceFigures(
        residue=left,
        level_db=level_db(left),
        swing_ms=1000 / p.pitch_hz,
        late_swings=p.pitch_hz * p.delay_us / 1e6,
        way_m=SOUND_M_S * p.delay_us / 1e6,
        quiet_hz=quiet_to_hz(p.delay_us, p.strength, QUIET),
        gain_hz=quiet_to_hz(p.delay_us, p.strength, 1.0),
        wavelength_m=SOUND_M_S / p.pitch_hz,
        patch_m=2 * patch_half_m(p.pitch_hz, 1.0),
    )
