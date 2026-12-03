"""The endless scale: twelve keys, each a semitone higher than the one before, and after the twelfth the first again.

The exhibit is a row of keys. Each plays a tone that sounds a step higher than
the one before; go on up the row and back to its first key, and that one
sounds higher still. The question it asks: which key plays the highest tone?
None does. Each key's tone is a Shepard tone (R. N. Shepard, "Circularity in
judgments of relative pitch", J. Acoust. Soc. Am. 36, 2346, 1964).

**A tone of octaves** (:func:`partials`). A key's tone is not one sine but
several, an octave apart: every C, or every F♯, across the envelope's span.
Each is as strong as one fixed envelope over log frequency says where it
stands: a raised cosine of its distance from the envelope's peak,
``W = ½·(1 + cos(π·d/(w/2)))``, ``d`` in octaves from the peak and ``w`` the
envelope's width, nothing beyond ``w/2`` (Wikipedia's "Shepard tone" gives the
raised cosine as an example; Shepard: "almost any smooth distribution that
tapers off to subthreshold levels at low and high frequencies would have done
as well as the cosine curve actually employed"). Counted from the envelope's
bottom, a partial ``x`` octaves up has ``W = ½·(1 − cos(2πx/w))``; the ``w``
partials of a step stand at ``x = φ + k``, ``k = 0 … w − 1``, ``φ`` where the
step's note lies above the bottom, within an octave. ``W`` is each partial's
intensity as a share of the peak's; its amplitude is ``√W``.

**One step up** shifts every partial up a semitone, ``×2^(1/12)``, under the
envelope that stays where it is: the top ones fade, the bottom ones grow.
After twelve steps every partial stands where the one above it stood, and the
spectrum is the first one again, exactly. The envelope's intensities add up
to ``w/2`` at every step and in between (the cosines of ``w`` points spaced
evenly round a whole turn add up to nothing), so no step is louder than
another; the spectrum's centre, the mean of its partials' log frequencies
counted by their intensity (:func:`centre_hz`), strays from the peak by at
most a few cents (:func:`wobble_cents`, 10.8 cents at six octaves), while every
partial climbs an octave in a round.

**The ear** (:func:`direction`). Shepard's listeners heard a pair of such
tones go the shorter way round the twelve notes' circle: up for a step of one
to five semitones, down for seven to eleven, and half an octave apart as often
up as down (Deutsch, "The paradox of pitch circularity", Acoustics Today,
2010, reporting Shepard 1964). The engine says that rule and no more of
hearing: the further a step is from the next note, the less sure the ear.

**The exhibit's tone** (:data:`PEAK_HZ`, :data:`OCTAVES`). The page's envelope
peaks at C5, 523.25 Hz (A4 tuned to 440 Hz), and spans six octaves, C2 to C8:
six partials a key (Shepard's had ten, the widest envelope the page allows). The
keys are the twelve notes from C, step 0, to B, step 11; the glide is the
continuous version (Risset's), any real step.

**What it leaves out.** How loud a partial sounds to the ear, which is not
its intensity alone (the ear hears the low and the very high partials
fainter); the tritone paradox's dependence on the listener (Deutsch 1986:
which of two tones half an octave apart is heard higher depends on their
notes and on who listens); the room; and any one instrument's timbre — the
partials are pure sines.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A4, the tuning the notes are counted from.
A4_HZ = 440.0
#: The steps of one round: the twelve semitones of an octave.
SEMITONES = 12
#: Half a round, a tritone: the step the ear takes as often up as down.
HALF_ROUND = SEMITONES // 2
#: C0, four octaves and nine semitones below A4: 16.35 Hz. Step 0 is C.
C0_HZ = A4_HZ * 2 ** (-57 / 12)
#: The envelope's peak at C5, 523.25 Hz.
PEAK_HZ = C0_HZ * 2**5
#: The envelope's width, in octaves: six partials a key, C2 to C8.
OCTAVES = 6
#: The envelope's bounds: at least two partials, at most Shepard's ten; its
#: peak within an octave either side of 500 Hz.
FEWEST_OCTAVES = 2
MOST_OCTAVES = 10
LOWEST_PEAK_HZ = 250.0
HIGHEST_PEAK_HZ = 1000.0


@dataclass(frozen=True)
class Envelope:
    #: Where it is strongest.
    peak_hz: float = PEAK_HZ
    #: How wide, in octaves: the number of partials a key plays.
    octaves: int = OCTAVES

    def __post_init__(self) -> None:
        if not LOWEST_PEAK_HZ <= self.peak_hz <= HIGHEST_PEAK_HZ:
            raise ValueError(f"the envelope peaks at {LOWEST_PEAK_HZ:g} to {HIGHEST_PEAK_HZ:g} Hz")
        if (
            isinstance(self.octaves, bool)
            or not isinstance(self.octaves, int)
            or not FEWEST_OCTAVES <= self.octaves <= MOST_OCTAVES
        ):
            raise ValueError(f"the envelope spans a whole {FEWEST_OCTAVES} to {MOST_OCTAVES} octaves")


@dataclass(frozen=True)
class Partial:
    hz: float
    #: Its intensity, as a share of the envelope's peak: 0 to 1.
    weight: float


def bottom_hz(envelope: Envelope) -> float:
    """Where the envelope begins, ``w/2`` octaves below its peak."""
    return envelope.peak_hz * 2 ** (-envelope.octaves / 2)


def top_hz(envelope: Envelope) -> float:
    """Where it ends, ``w/2`` octaves above its peak."""
    return envelope.peak_hz * 2 ** (envelope.octaves / 2)


def _bell(octaves: int, x: float) -> float:
    """The envelope ``x`` octaves above its bottom: ``½·(1 − cos(2πx/w))``,
    nothing outside it."""
    if not 0 <= x <= octaves:
        return 0.0
    return 0.5 * (1 - math.cos(2 * math.pi * x / octaves))


def weight(envelope: Envelope, hz: float) -> float:
    """The envelope at ``hz``: ``½·(1 + cos(π·d/(w/2)))``, ``d`` the octaves from
    its peak, nothing beyond ``w/2``."""
    if not hz > 0:
        raise ValueError("a partial has a frequency above nothing")
    return _bell(envelope.octaves, math.log2(hz / bottom_hz(envelope)))


def phase(envelope: Envelope, step: float) -> float:
    """``φ``: where the step's note lies above the envelope's bottom, in
    octaves, ``0 ≤ φ < 1``. Twelve steps on, the same."""
    if not math.isfinite(step):
        raise ValueError("a step is a number of semitones")
    bottom = math.log2(envelope.peak_hz / C0_HZ) - envelope.octaves / 2
    return (step / SEMITONES - bottom) % 1


def partials(envelope: Envelope, step: float) -> tuple[Partial, ...]:
    """The step's tone: every octave of its note within the envelope, the
    lowest first, ``w`` of them, at ``x = φ + k`` octaves above its bottom.
    The lowest one has no weight where it stands on the bottom itself."""
    at = phase(envelope, step)
    bottom = bottom_hz(envelope)
    return tuple(
        Partial(hz=bottom * 2 ** (at + k), weight=_bell(envelope.octaves, at + k)) for k in range(envelope.octaves)
    )


def loudness(envelope: Envelope, step: float) -> float:
    """The partials' intensities added: ``w/2`` at every step."""
    return sum(p.weight for p in partials(envelope, step))


def centre_hz(envelope: Envelope, step: float) -> float:
    """The spectrum's centre: the mean of its partials' log frequencies, each
    counted by its intensity."""
    tone = partials(envelope, step)
    total = sum(p.weight for p in tone)
    return 2 ** (sum(p.weight * math.log2(p.hz) for p in tone) / total)


def wobble_cents(envelope: Envelope) -> float:
    """The farthest the centre strays from the peak over a round, in cents.
    With ``u = 2φ − 1`` the centre stands
    ``u/2 − sin(πu/w)/(2·sin(π/w))`` octaves off the peak, farthest where
    ``cos(πu/w) = (w/π)·sin(π/w)``."""
    w = envelope.octaves
    u = w / math.pi * math.acos(w / math.pi * math.sin(math.pi / w))
    return 1200 * abs(u / 2 - math.sin(math.pi * u / w) / (2 * math.sin(math.pi / w)))


def note(step: float) -> int:
    """The key sounding: 0 for C to 11 for B, the nearest while gliding."""
    if not math.isfinite(step):
        raise ValueError("a step is a number of semitones")
    return math.floor(step + 0.5) % SEMITONES


def direction(from_step: int, to_step: int) -> str:
    """Which way the ear takes a step, the shorter way round the circle of
    notes: ``"up"``, ``"down"``, ``"same"``, or ``"either"`` half a round
    apart."""
    if not isinstance(from_step, int) or not isinstance(to_step, int):
        raise ValueError("the ear compares two keys, whole steps")
    apart = (to_step - from_step) % SEMITONES
    if apart == 0:
        return "same"
    if apart == HALF_ROUND:
        return "either"
    return "up" if apart < HALF_ROUND else "down"


def nearest_step(step: float, key: int) -> int:
    """The step of ``key`` nearest the step sounding now: the shorter way
    round, up where both are half a round."""
    if not isinstance(key, int) or not 0 <= key < SEMITONES:
        raise ValueError(f"a key is one of the {SEMITONES} notes, 0 to {SEMITONES - 1}")
    here = math.floor(step + 0.5)
    apart = (key - here) % SEMITONES
    return here + (apart if apart <= HALF_ROUND else apart - SEMITONES)


@dataclass(frozen=True)
class ShepardFigures:
    #: The key sounding, 0 (C) to 11 (B).
    note: int
    #: Where the envelope begins and ends.
    bottom_hz: float
    top_hz: float
    #: The strongest partial now.
    loudest_hz: float
    #: The spectrum's centre, and how far it stands from the peak, in cents.
    centre_hz: float
    centre_cents: float
    #: The intensities added: the same at every step, half the partials' number.
    loudness: float
    #: The farthest the centre strays from the peak over a round, in cents.
    wobble_cents: float


def figures(envelope: Envelope, step: float) -> ShepardFigures:
    """The page's numbers at ``step``."""
    tone = partials(envelope, step)
    centre = centre_hz(envelope, step)
    return ShepardFigures(
        note=note(step),
        bottom_hz=bottom_hz(envelope),
        top_hz=top_hz(envelope),
        loudest_hz=max(tone, key=lambda p: p.weight).hz,
        centre_hz=centre,
        centre_cents=1200 * math.log2(centre / envelope.peak_hz),
        loudness=loudness(envelope, step),
        wobble_cents=wobble_cents(envelope),
    )
