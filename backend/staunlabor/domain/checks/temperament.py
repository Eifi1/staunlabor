"""Twelve fifths that do not meet, checked: the comma, meantone's wolf and its
sharpest third, Werckmeister's third on C, and the beats of the fifth and the
third on middle C in equal temperament (derived).

The task's references were written from memory. Read on 2026-12-23: English
Wikipedia's "Pythagorean comma", "Wolf interval", "Piano tuning", "Piano key
frequencies", and D. A. Steck's *Musical Temperament* (University of Oregon,
revision 0.2.9). The task asked for an open table of beat rates: Wikipedia's
"Piano tuning" had one until 22 November 2026, when it was taken out as
unsourced. The beats are therefore worked out here from the published pitches
and the rule for partials that meet; the old table (revision 1024905401) has the
same 0.885824 and 10.3824.

The expected values are the sources' ratios worked by hand, never the engine's
own. There is no route: what is measured is the engine's :func:`figures`, which
the browser port (``simulate/temperament.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import musical_tuning as engine

_STECK = "https://atomoptics.uoregon.edu/~dsteck/teaching/temperament/temperament.pdf"

_COMMA = Source(
    cite="Wikipedia, “Pythagorean comma”",
    url="https://en.wikipedia.org/wiki/Pythagorean_comma",
    quote="It is equal to the frequency ratio (1.5)^12⁄2^7 = 531441⁄524288 ≈ 1.01364, or about 23.46 cents, roughly a "
    "quarter of a semitone",
)
_WOLF = Source(
    cite="Wikipedia, “Wolf interval”, §Quarter comma meantone",
    url="https://en.wikipedia.org/wiki/Wolf_interval",
    quote="the wolf is about 737.637 cents, or 35.682 cents sharper than a perfect fifth of ratio exactly 3:2, and this "
    "is the original “howling” wolf fifth.",
)
_SHARP = Source(
    cite="D. A. Steck, “Musical Temperament”, rev. 0.2.9, §4.1",
    url=_STECK,
    quote="Note also that while most of the major thirds are just (eight of them, in fact), the remaining four major "
    "thirds […] are distinctly sharp, forming the interval 32/25 = 1.28, about 41.1 ¢ sharp",
)
_WERCKMEISTER = Source(
    cite="D. A. Steck, “Musical Temperament”, rev. 0.2.9, §5.2",
    url=_STECK,
    quote="However, the ‘‘main’’ C–E third is not too far off; the ratio is the Pythagorean major third (81/64) "
    "compressed by 3/4 of the Pythagorean comma, or […] about 4 ¢ sharp of pure.",
)
_PITCHES = Source(
    cite="Wikipedia, “Piano key frequencies” (C4 261.6256, E4 329.6276, G4 391.9954 Hz)",
    url="https://en.wikipedia.org/wiki/Piano_key_frequencies",
    quote="This is a list of the fundamental frequencies in hertz (cycles per second) of the keys of a modern 88-key "
    "standard or 112-key extended piano in twelve-tone equal temperament, with the 49th key, the fifth A (called A4), "
    "tuned to 440 Hz",
)
_PARTIALS = Source(
    cite="Wikipedia, “Piano tuning”, §Temperament",
    url="https://en.wikipedia.org/wiki/Piano_tuning",
    quote="two strings that are close to a simple harmonic ratio such as a perfect fifth beat at higher pitches (at their "
    "coincident harmonics), because of the difference in pitch between their coincident harmonics.",
)


def _cents(ratio: float) -> float:
    return 1200 * math.log2(ratio)


#: The narrowings, written out again: a quarter of 81/80, a twelfth of 3¹²/2¹⁹.
_MEANTONE = _cents(81 / 80) / 4
_EQUAL = _cents(3**12 / 2**19) / 12


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: pure fifths, C major, all twelve laid, and what the case changes."""
    out: dict[str, float | str] = {"kind": "chain", "narrowed_ct": 0.0, "key": 3, "laid": 12}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="comma",
        unit="ct",
        # 1200 · log₂(531441/524288) = 23.46.
        expected=lambda: _cents(531441 / 524288),
        measured=lambda: engine.figures(engine.Tuning()).miss_ct,
        tolerance=1e-9,
        sources=(_COMMA,),
        setting=_setting(),
    ),
    Case(
        key="wolf",
        unit="ct",
        # Seven octaves less eleven fifths of ⁴√5, over a pure one: 35.68.
        expected=lambda: _cents(2**7 / 5 ** (11 / 4) / 1.5),
        measured=lambda: engine.figures(engine.Tuning(narrowed_ct=_MEANTONE)).fifths_ct[11],
        tolerance=1e-9,
        sources=(_WOLF,),
        setting=_setting(narrowed_ct=_MEANTONE, key=11),
    ),
    Case(
        key="sharp_third",
        unit="ct",
        # (32/25)/(5/4) = 128/125: 41.06.
        expected=lambda: _cents((32 / 25) / (5 / 4)),
        measured=lambda: engine.figures(engine.Tuning(narrowed_ct=_MEANTONE)).thirds_ct[8],
        tolerance=1e-9,
        sources=(_SHARP,),
        setting=_setting(narrowed_ct=_MEANTONE, key=8),
    ),
    Case(
        key="werckmeister",
        unit="ct",
        # (81/64) · (2¹⁹/3¹²)^(3/4) over 5/4: 3.91.
        expected=lambda: _cents(81 / 64 * (2**19 / 3**12) ** 0.75 / (5 / 4)),
        measured=lambda: engine.figures(engine.Tuning(kind="werckmeister")).thirds_ct[3],
        tolerance=1e-9,
        sources=(_WERCKMEISTER,),
        setting=_setting(kind="werckmeister"),
    ),
    Case(
        key="fifth_beats",
        unit="1/s",
        # 3 · 261.6256 − 2 · 391.9954 = 0.886; four decimals of the pitches leave 0.0003 of it open.
        expected=lambda: 3 * 261.6256 - 2 * 391.9954,
        measured=lambda: engine.figures(engine.Tuning(narrowed_ct=_EQUAL)).fifth_beats,
        tolerance=5e-4,
        sources=(_PITCHES, _PARTIALS),
        derived=True,
        setting=_setting(narrowed_ct=_EQUAL),
    ),
    Case(
        key="third_beats",
        unit="1/s",
        # 4 · 329.6276 − 5 · 261.6256 = 10.382.
        expected=lambda: 4 * 329.6276 - 5 * 261.6256,
        measured=lambda: engine.figures(engine.Tuning(narrowed_ct=_EQUAL)).third_beats,
        tolerance=5e-4,
        sources=(_PITCHES, _PARTIALS),
        derived=True,
        setting=_setting(narrowed_ct=_EQUAL),
    ),
)
