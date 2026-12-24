"""Twelve fifths do not meet: a keyboard's twelve notes tuned by fifths, what is
left over, and where a tuning hides it (the page ``temperament``).

**The gap** (:data:`COMMA_CT`). A pure fifth is the ratio 3 : 2, an octave 2 : 1.
Twelve fifths, ``(3/2)¹² = 129.746``, are not seven octaves, ``2⁷ = 128``: they
overshoot by ``3¹²/2¹⁹``, the Pythagorean comma, 23.46 cents (a cent is a
hundredth of an equal semitone, ``1200·log₂`` of a ratio). No number of fifths
ever fits: a power of three is odd, a power of two is even (Steck, *Musical
Temperament*, §2.5.1). And four pure fifths less two octaves, ``81/64``, are wider
than the pure third ``5/4`` by the syntonic comma ``81/80``, 21.51 cents.

**The tunings** (:class:`Tuning`). The twelve notes stand in the order of the
fifths from E♭ to G♯, the usual place of the seam (English Wikipedia, "Wolf
interval", "Pythagorean tuning"). ``chain``: eleven equal fifths, each narrower
than pure by ``t`` cents, and the last, G♯ to E♭, takes what is left, ``8400 − 11``
of them: ``t = 0`` is Pythagorean, a quarter of the syntonic comma meantone, a
twelfth of the Pythagorean comma equal temperament. ``werckmeister``: Werckmeister's
"correct temperament" of 1691, called Werckmeister III: C–G, G–D, D–A and B–F♯
narrower by a quarter of the Pythagorean comma, the others pure.

**The error of a key's fifth and third** (:func:`figures`) is the interval on the
keyboard less the pure one, in cents. The twelve fifths' errors of any tuning with
pure octaves add up to minus the comma: it can be pushed about, not removed.

**Beats.** Two notes nearly in a simple ratio have partials that nearly meet: the
fifth's second with the root's third, the third's fourth with the root's fifth.
They swell and fade ``|2·f₅ − 3·f₁|`` and ``|4·f₃ − 5·f₁|`` times a second. Pitches
stand on A4 = 440 Hz; the root is in the octave from middle C.

**What it leaves out.** Real strings are stiff: their partials lie a little sharp,
and tuners stretch the octaves for it ("Piano tuning", "Piano key frequencies").
Here every partial is an exact multiple and every octave exactly 2 : 1. And how
much of an error an ear or a style of music takes: no figure here judges that.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: An octave in cents, and how many fifths and octaves are laid against each other.
OCTAVE_CT = 1200.0
NOTES = 12
OCTAVES = 7
#: A pure fifth, 3 : 2, and a pure major third, 5 : 4, in cents.
FIFTH_CT = 1200 * math.log2(3 / 2)
THIRD_CT = 1200 * math.log2(5 / 4)
#: Twelve pure fifths less seven octaves; four less two octaves and a pure third.
COMMA_CT = NOTES * FIFTH_CT - OCTAVES * OCTAVE_CT
SYNTONIC_CT = 4 * FIFTH_CT - 2 * OCTAVE_CT - THIRD_CT
#: How much narrower a fifth is than pure in equal temperament and in quarter-comma meantone.
EQUAL_CT = COMMA_CT / NOTES
MEANTONE_CT = SYNTONIC_CT / 4
KINDS = ("chain", "werckmeister")
#: The most a chain's fifths are narrowed (ct).
NARROWED_MOST = 7.0
#: Of the fifths from E♭ on, those Werckmeister narrows: C–G, G–D, D–A, B–F♯.
WERCKMEISTER = (3, 4, 5, 8)
#: Where C and A stand in the order of the fifths from E♭ on, and the A's pitch.
C_AT = 3
A_AT = 6
A4_HZ = 440.0
#: How many partials of root, third and fifth are played: up to the ones that meet.
PARTIALS = (5, 4, 3)


@dataclass(frozen=True)
class Tuning:
    #: One of :data:`KINDS`.
    kind: str = "chain"
    #: How much narrower than pure each fifth of the chain is (ct); read for ``chain`` alone.
    narrowed_ct: float = 0.0
    #: The triad's root, counted in fifths from E♭ on: 0 E♭, 3 C, 11 G♯.
    key: int = C_AT
    #: How many of the twelve fifths are laid.
    laid: int = NOTES

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the tuning is a chain of equal fifths or Werckmeister's")
        if not (math.isfinite(self.narrowed_ct) and 0 <= self.narrowed_ct <= NARROWED_MOST):
            raise ValueError(f"a fifth is narrowed by 0 to {NARROWED_MOST:g} cents")
        if self.key not in range(NOTES):
            raise ValueError("the key is a whole number from 0 to 11")
        if self.laid not in range(NOTES + 1):
            raise ValueError("the fifths laid are a whole number from 0 to 12")


def laid_fifths(t: Tuning) -> list[float]:
    """The twelve fifths as they are laid one on the other, from E♭ on (ct)."""
    if t.kind == "chain":
        return [FIFTH_CT - t.narrowed_ct] * NOTES
    return [FIFTH_CT - (COMMA_CT / 4 if i in WERCKMEISTER else 0) for i in range(NOTES)]


def places(t: Tuning) -> list[float]:
    """The twelve notes, from E♭ on by fifths, in cents above C within an octave."""
    fifths = laid_fifths(t)
    from_c = [sum(fifths[C_AT:i]) if i >= C_AT else -sum(fifths[i:C_AT]) for i in range(NOTES)]
    return [ct % OCTAVE_CT for ct in from_c]


def interval_ct(notes: list[float], root: int, fifths_on: int) -> float:
    """From note ``root`` up to the one ``fifths_on`` further, within an octave (ct)."""
    return (notes[(root + fifths_on) % NOTES] - notes[root]) % OCTAVE_CT


@dataclass(frozen=True)
class TuningFigures:
    #: The twelve notes (ct above C), and how far the fifths laid have climbed (ct).
    places_ct: list[float]
    climbed_ct: float
    #: All twelve laid, less seven octaves (ct): over, or short if negative.
    miss_ct: float
    #: Each key's fifth and third on the keyboard, less the pure ones (ct).
    fifths_ct: list[float]
    thirds_ct: list[float]
    #: The triad of the key chosen: its three pitches, and the beats of its fifth and third a second.
    root_hz: float
    third_hz: float
    fifth_hz: float
    fifth_beats: float
    third_beats: float


def figures(t: Tuning) -> TuningFigures:
    """The page's numbers for ``t``."""
    laid = laid_fifths(t)
    notes = places(t)
    root = A4_HZ * 2 ** ((notes[t.key] - notes[A_AT]) / OCTAVE_CT)
    third = root * 2 ** (interval_ct(notes, t.key, 4) / OCTAVE_CT)
    fifth = root * 2 ** (interval_ct(notes, t.key, 1) / OCTAVE_CT)
    return TuningFigures(
        places_ct=notes,
        climbed_ct=sum(laid[: t.laid]),
        miss_ct=sum(laid) - OCTAVES * OCTAVE_CT,
        fifths_ct=[interval_ct(notes, i, 1) - FIFTH_CT for i in range(NOTES)],
        thirds_ct=[interval_ct(notes, i, 4) - THIRD_CT for i in range(NOTES)],
        root_hz=root,
        third_hz=third,
        fifth_hz=fifth,
        fifth_beats=abs(2 * fifth - 3 * root),
        third_beats=abs(4 * third - 5 * root),
    )


def voices_hz(root_hz: float, third_hz: float, fifth_hz: float) -> list[float]:
    """The partials played: the root's, then the third's, then the fifth's (Hz)."""
    notes = zip((root_hz, third_hz, fifth_hz), PARTIALS, strict=True)
    return [n * hz for hz, most in notes for n in range(1, most + 1)]
