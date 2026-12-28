"""The string nobody plucks, checked: the partial that Wikipedia's A string and E string share; the undertone Helmholtz names
for the string c′; his table of how sharply a body answers that rings for a given number of vibrations; the tempered major
third that passes a string by; and, derived, one string worked out as an echo that runs to and fro.

The task named the Wikipedia articles "Sympathetic resonance" and "Sympathetic string"; the numbers come from the book the
first of them leans on, Helmholtz's *On the Sensations of Tone*. No measured levels of a sung-to piano were found. What is
measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sympathetic_string as engine

_URL_BOOK = "https://archive.org/details/onsensationsofto00helmrich"
_BOOK = "H. L. F. Helmholtz, On the Sensations of Tone, trans. A. J. Ellis (Longmans, Green, 1895)"

_SHARED = Source(
    cite="Wikipedia, “Sympathetic resonance”, §Sympathetic resonance in music instruments",
    url="https://en.wikipedia.org/wiki/Sympathetic_resonance",
    quote="For example, an A string at 440 Hz will cause an E string at 330 Hz to resonate, because they share an overtone "
    "of 1320 Hz (the third harmonic of A and fourth harmonic of E).",
)
_UNDERTONES = Source(
    cite=f"{_BOOK}, p. 47",
    url=_URL_BOOK,
    quote="The motion of the chip is greatest when one of the under tones of c′ … is struck, as c, F, C …",
)
_TABLE = Source(
    cite=f"{_BOOK}, pp. 142–143, table",
    url=_URL_BOOK,
    quote="Difference of Pitch, in terms of an equally tempered Tone, necessary to reduce the intensity of sympathetic "
    "vibration to 1/10 of that produced by perfect unisonance: … One eighth of a Tone. Number of vibrations after which the "
    "intensity of tone in a sonorous body whose sound is allowed to die out, reduces to 1/10 of its original amount: … 38.00",
)
_THIRD = Source(
    cite="Wikipedia, “Equal temperament”, §Comparison with just intonation",
    url="https://en.wikipedia.org/wiki/Equal_temperament",
    quote="Major third … 386.31 … +13.69",
)
_ECHO = Source(
    cite=f"{_BOOK}, p. 39",
    url=_URL_BOOK,
    quote="The sounding board first communicates the agitations which it receives from the air excited by the singer, to the "
    "points where the string is fastened. The magnitude of any single such agitation is of course infinitesimally small. A "
    "very large number of such effects must necessarily be aggregated, before any sensible motion of the string can be caused.",
)

#: The derived case: the string of A3, a whistle 10 cents above it for 2 s, falling to a tenth in 3.4 s.
_HZ, _BESIDE, _SING, _RING = 220.0, 10.0, 2.0, 3.4


def _trips_db() -> float:
    """Each push of the bridge runs to the far end and back, a little weaker, and meets the pushes since; against the same sum
    for a string tuned to the whistle."""
    tone = _HZ * 2 ** (_BESIDE / 1200)

    def pushes(string: float) -> float:
        kept = 10 ** (-1 / (_RING * string))
        trips = range(round(_SING * string))
        return abs(sum(kept**k * cmath.exp(-2j * math.pi * k * tone / string) for k in trips))

    return 20 * math.log10(pushes(_HZ) / pushes(tone))


def _setting(**changed: float | str) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "voice": "a",
        "key": 37,
        "cents": 0.0,
        "sing_s": 2.0,
        "ring_s": 3.4,
        "free": "pedal",
        "held": 40,
    }
    return {**page, **changed}


def _shared_hz() -> float:
    shown = engine.figures(engine.Song("a", 49, ring_s=0.3, free="one", held=44))
    return shown.loudest.voice_partial * shown.sung_hz


CASES: tuple[Case, ...] = (
    Case(
        key="shared",
        unit="Hz",
        expected=lambda: 1320.0,
        measured=_shared_hz,
        # The voice's partial is exactly three times 440 Hz.
        tolerance=1e-9,
        sources=(_SHARED,),
        setting=_setting(key=49, ring_s=0.3, free="one", held=44),
    ),
    Case(
        key="undertone",
        unit="",
        # F lies a twelfth below c′: its third partial is c′.
        expected=lambda: 3.0,
        measured=lambda: float(engine.figures(engine.Song("i", 21, free="one", held=40)).loudest.voice_partial),
        # A count.
        tolerance=1e-9,
        sources=(_UNDERTONES,),
        setting=_setting(voice="i", key=21, free="one"),
    ),
    Case(
        key="window",
        unit="ct",
        # An eighth of a tone of 200 cents.
        expected=lambda: 25.0,
        # 38 vibrations of 110 Hz to a tenth of the intensity, so twice as long to a tenth of the amplitude: 0.691 s.
        measured=lambda: engine.figures(engine.Song("whistle", 25, sing_s=10.0, ring_s=0.691)).tenth_cents,
        # The table is rounded.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=_setting(voice="whistle", key=25, sing_s=10.0, ring_s=0.691),
    ),
    Case(
        key="third",
        unit="ct",
        expected=lambda: 13.69,
        measured=lambda: engine.figures(engine.Song(free="one", held=65)).loudest.gap_cents,
        # Two decimals in the source.
        tolerance=0.001,
        sources=(_THIRD,),
        setting=_setting(free="one", held=65),
    ),
    Case(
        key="trips",
        unit="dB",
        expected=_trips_db,
        measured=lambda: engine.figures(engine.Song("whistle", 37, _BESIDE, _SING, _RING, "one", 37)).loudest.db,
        # The page reckons the pushes as an even stream, the sum has 440 single ones.
        tolerance=0.001,
        sources=(_ECHO,),
        setting=_setting(voice="whistle", cents=_BESIDE, free="one", held=37),
        derived=True,
    ),
)
