"""One voice in the crowd (the page ``cocktail``): how much weaker a tone may be in a noise when
both ears are compared than when one ear listens alone.

A voice, here one pure tone of it, and a noise stand round a listener. Either comes to the two ears
with its own delay. The brain can line up the noise of both ears and take the one from the other: the
noise falls out, the tone, whose delay is another, stays. That is the equalisation-cancellation theory
(Durlach 1963), and the page's figure is the gain it gives, the binaural masking level difference.

**The gain** (:func:`gain_db`). ``10·lg((k − cos Δφ)/(k − ρ))`` with ``Δφ`` the difference between the
tone's and the noise's phase between the ears and ``ρ`` the noise's coherence, the share of it both ears
have in common (Culling, Lavandier and Jelfs 2009, eq. 3; in the Auditory Modeling Toolbox as
``bmld``). ``k`` is above 1 because the ears do not line up exactly: each is off by 0.25 of the loudness
and by 105 µs of the time, at random, so ``k = (1 + 0.25²)·exp((2πf·105 µs)²)`` (:func:`jitter`). Below
naught the gain counts as naught: in the model listening with two ears never makes it worse.

**The delays** are those of a steady tone round a rigid ball with an ear at each end of a diameter,
the page ``locate``'s exact solution (:func:`sound_location.tone`), the noise's at the tone's pitch.
Directions are degrees clockwise from the nose, seen from above. In headphones (``flipped``) there is no
head: the noise is the same in both ears and the tone is turned over in one, ``Δφ = 180°``, Hirsh's
experiment of 1948.

**One ear, and the same in both.** With noise and tone the same in both ears the theory gains nothing, so it
sets that case equal to one ear alone. Hirsh's gains are measured against that case, not against one ear: his
listeners heard a tone in one ear only (the noise in both) already 8.3, 5.6 and 2.1 dB lower at 200, 500 and
1000 Hz, his "interaural inhibition", so against it the flipped tone gained only 5.3, 5.2 and 5.5 dB.

**The level** is counted from the weakest tone one ear alone just hears in this noise, naught decibels.
So the gain says at once how far below that both ears still hear it.

**What it leaves out.** The head's shadow, which gives one ear less of the noise and so a second gain;
loudness differences between the ears in the cancellation, where the theory fails; speech, whose sounds
spread over many pitches (its gain is smaller), its sense, its pitch and the listener's attention; the
2 to 3 dB still measured for high tones, for which the theory has next to nothing; that very deep tones
gain less than it says; how people differ.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import sound_location

#: How far off each ear is when both are lined up, at random: the loudness as a share, the time in
#: microseconds (Durlach's, as the Auditory Modeling Toolbox has them).
OFF_LEVEL = 0.25
OFF_US = 105.0
#: How far above the noise's level in one hertz a tone of 500 Hz must lie to be just heard with the same
#: noise and the same tone in both ears, dB (Hirsh 1948, table I: 74.9 against 59.1; with the tone in one ear 69.3).
#: The page's sound takes it as one ear's limit, as the theory does.
JUST_HEARD_DB = 15.8
#: Hirsh's gains, the same noise in both ears, the tone turned over in one against alike in both: pitch, Hz, and dB (his table I, the
#: means of three listeners: condition 3 less condition 6).
MEASURED = ((100.0, 5.5), (200.0, 13.6), (500.0, 10.8), (1000.0, 7.6), (2000.0, 2.5), (5000.0, 2.6))

KINDS = ("room", "flipped")
PITCH_HZ = (100.0, 5000.0)
LEVEL_DB = (-20.0, 10.0)


@dataclass(frozen=True)
class Party:
    #: Round the listener, or in headphones with the tone turned over in one ear.
    kind: str = "room"
    #: Where the voice and the noise are, degrees clockwise from the nose.
    voice_deg: float = 0.0
    noise_deg: float = 60.0
    #: f: the voice's tone.
    pitch_hz: float = 500.0
    #: L: the tone against the weakest one ear alone just hears.
    level_db: float = -6.0
    #: rho: how alike the noise is in both ears; 1 without any echo.
    alike: float = 1.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the sounds are in a room or in headphones, the tone flipped")
        for angle in (self.voice_deg, self.noise_deg):
            if not (math.isfinite(angle) and -180 <= angle <= 180):
                raise ValueError("a direction is -180 to 180 degrees from the nose")
        if not (math.isfinite(self.pitch_hz) and PITCH_HZ[0] <= self.pitch_hz <= PITCH_HZ[1]):
            raise ValueError("the tone is 100 to 5000 Hz")
        if not (math.isfinite(self.level_db) and LEVEL_DB[0] <= self.level_db <= LEVEL_DB[1]):
            raise ValueError("the tone is -20 to 10 dB from what one ear just hears")
        if not (math.isfinite(self.alike) and 0 <= self.alike <= 1):
            raise ValueError("the noise is alike in both ears by 0 to 1")


@dataclass(frozen=True)
class CocktailFigures:
    #: How much earlier the right ear hears the tone and the noise; negative, the left.
    voice_us: float
    noise_us: float
    #: Δφ: how far apart the two phases lie, 0 to 180 degrees.
    apart_deg: float
    #: k: 1 if the ears lined up exactly.
    jitter: float
    #: The gain here, and the most at this pitch and in this room, for Δφ = 180°.
    gain_db: float
    most_db: float
    #: The gain as a factor: as if the noise had so many times less power.
    weaker: float
    #: How far above the weakest tone heard with both ears this one lies; negative, below.
    spare_db: float


def jitter(pitch_hz: float) -> float:
    """``k``: how far the lining up of both ears misses; it grows steeply with the pitch."""
    return (1 + OFF_LEVEL**2) * math.exp((2 * math.pi * pitch_hz * OFF_US * 1e-6) ** 2)


def gain_db(pitch_hz: float, apart_deg: float, alike: float) -> float:
    """How much weaker a tone may be for both ears than for one."""
    k = jitter(pitch_hz)
    return max(0.0, 10 * math.log10((k - math.cos(math.radians(apart_deg))) / (k - alike)))


def delay_us(direction_deg: float, pitch_hz: float) -> float:
    """How much earlier the right ear hears a steady tone from there, round the usual head."""
    return sound_location.tone(direction_deg, sound_location.HEAD_CM, pitch_hz).late_us


def apart_deg(voice_us: float, noise_us: float, pitch_hz: float) -> float:
    """The two delays' distance as an angle of the tone's swing, whole swings left out."""
    turned = abs(voice_us - noise_us) * 1e-6 * pitch_hz * 360 % 360
    return min(turned, 360 - turned)


def figures(party: Party) -> CocktailFigures:
    """Everything the page writes for one voice, one noise and one listener."""
    voice = noise = 0.0
    apart = 180.0
    if party.kind == "room":
        voice, noise = delay_us(party.voice_deg, party.pitch_hz), delay_us(party.noise_deg, party.pitch_hz)
        apart = apart_deg(voice, noise, party.pitch_hz)
    gain = gain_db(party.pitch_hz, apart, party.alike)
    return CocktailFigures(
        voice_us=voice,
        noise_us=noise,
        apart_deg=apart,
        jitter=jitter(party.pitch_hz),
        gain_db=gain,
        most_db=gain_db(party.pitch_hz, 180.0, party.alike),
        weaker=10 ** (gain / 10),
        spare_db=party.level_db + gain,
    )
