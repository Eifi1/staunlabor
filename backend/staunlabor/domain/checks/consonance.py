"""Two tones whose partials grate or meet, checked: the calm fifth of tones with
whole-number partials, the octave as listeners put it, the wider "octave" of
stretched tones as listeners put it, the bar's (derived), and the roughest
distance of two pure tones (derived).

Read on 2026-12-24: W. A. Sethares, "Local consonance and the relationship between
timbre and scale" (J. Acoust. Soc. Am. 94, 1218, 1993, on his page), his article
"Relating Tuning and Timbre" and his program ``dissmeasure``; Marjieh et al.,
Nature Communications 15, 1482 (2024), the full text at Europe PMC; the abstract
of McDermott et al., Nature 535, 547 (2016); English Wikipedia's "Consonance and
dissonance", "Critical band" and "Roughness (psychophysics)". Plomp and Levelt's
paper of 1965 was not read, only what these say of it.

The listeners' two peaks are measurements with their own uncertainty; the
tolerance is that uncertainty. There is no route: what is measured is the engine's
:func:`curve`, which the browser port (``simulate/consonance.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import consonance_beats as engine

_ARTICLE = "https://sethares.engr.wisc.edu/consemi.html"
_PAPER = "https://sethares.engr.wisc.edu/paperspdf/consonance.pdf"
_LISTENERS_URL = "https://doi.org/10.1038/s41467-024-45812-z"

_SIMPLE = Source(
    cite="W. A. Sethares, “Relating Tuning and Timbre”",
    url=_ARTICLE,
    quote="Looking at the data more closely shows that the minima do not occur at exactly the scale steps of the 12 tone "
    "equal tempered scale. Rather, they occur at the “nearby” simple ratios 1:1, 2:1, 3:2, 4:3, 5:4, and 5:3 respectively",
)
_LISTENERS = Source(
    cite="R. Marjieh et al., “Timbral effects on consonance …”, Nature Communications 15, 1482 (2024), Study 2A",
    url=_LISTENERS_URL,
    quote="for dyads comprising stretched tones, we clearly see preferences for stretched octaves (peak at 12.78, 95% "
    "confidence intervals = [12.68, 12.88] semitones; an unstretched octave would be 12.00 semitones) contrasting with "
    "the results from harmonic tones (peak at 12.04, 95% confidence intervals = [11.97, 12.11] semitones)",
)
_STRETCH = Source(
    cite="R. Marjieh et al., “Timbral effects on consonance …”, Nature Communications 15, 1482 (2024), Study 2A",
    url=_LISTENERS_URL,
    quote="γ=1.9 then defines a compressed tone, γ=2 defines a standard harmonic tone, and γ=2.1 defines a stretched tone",
)
_BEAM = Source(
    cite="W. A. Sethares, “Relating Tuning and Timbre”, §A Xylophone Tuning",
    url=_ARTICLE,
    quote="The first seven frequencies of an ideal beam which is free to vibrate at both ends are given by Fletcher and "
    "Rossing as f, 2.758f, 5.406f, 8.936f, 13.35f, 18.645f, 24.82f .",
)
_MEET = Source(
    cite="W. A. Sethares, J. Acoust. Soc. Am. 94, 1218 (1993), §II",
    url=_PAPER,
    quote="Essentially, a minimum occurs whenever two of the partials coincide.",
)
_WORST = Source(
    cite="W. A. Sethares, J. Acoust. Soc. Am. 94, 1218 (1993), §II",
    url=_PAPER,
    quote="Taking the derivative of Eq. (1) and setting it to zero shows that the point of maximum dissonance occurs when "
    "d* = [1/(a−b)]ln(a/b).",
)
_PROGRAM = Source(
    cite="W. A. Sethares, “Some Useful Computer Programs”, dissmeasure",
    url="https://sethares.engr.wisc.edu/comprog.html",
    quote="Dstar=0.24; S1=0.0207; S2=18.96; C1=5; C2=-5; A1=-3.51; A2=-5.75;",
)


def _setting(tone: str, cents: float, lower_hz: float = 262.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"tone": tone, "cents": cents, "lower_hz": lower_hz}


def _calmest(tone: str, low: float, high: float) -> float:
    """The deepest dip of the tone's curve on 262 Hz between two intervals, in cents."""
    dips = [d for d in engine.curve(tone, 262.0).dips if low < d.cents < high]
    return min(dips, key=lambda d: d.share).cents


CASES: tuple[Case, ...] = (
    Case(
        key="fifth",
        unit="ct",
        # 3 : 2 in cents.
        expected=lambda: 1200 * math.log2(3 / 2),
        measured=lambda: _calmest("harmonic", 600.0, 800.0),
        tolerance=1e-6,
        sources=(_SIMPLE,),
        setting=_setting("harmonic", 702.0),
    ),
    Case(
        key="octave",
        unit="ct",
        # The listeners' peak, 12.04 semitones, and half of its 95 % interval, 0.07; the page has 1200.
        expected=lambda: 1204.0,
        measured=lambda: _calmest("harmonic", 100.0, 1350.0),
        tolerance=0.07 / 12.04,
        sources=(_LISTENERS,),
        setting=_setting("harmonic", 1200.0),
    ),
    Case(
        key="stretched",
        unit="ct",
        # The listeners' peak, 12.78 semitones, and half of its 95 % interval, 0.10; the page has 1284.5.
        expected=lambda: 1278.0,
        measured=lambda: _calmest("stretched", 100.0, 1350.0),
        tolerance=0.10 / 12.78,
        sources=(_LISTENERS, _STRETCH),
        setting=_setting("stretched", 1284.0),
    ),
    Case(
        key="bar",
        unit="ct",
        # The third partial of the lower note meets the second of the higher: 5.406 / 2.758.
        expected=lambda: 1200 * math.log2(5.406 / 2.758),
        measured=lambda: _calmest("bar", 100.0, 1350.0),
        tolerance=1e-6,
        sources=(_BEAM, _MEET),
        derived=True,
        setting=_setting("bar", 1165.0),
    ),
    Case(
        key="pure",
        unit="Hz",
        # ln(5.75/3.51)/(5.75 − 3.51) = 0.22035, times (0.0207·440 + 18.96)/0.24 = 116.95 Hz. The page gives the
        # place to a thousandth of a cent, so a few millionths may be missing.
        expected=lambda: math.log(5.75 / 3.51) / (5.75 - 3.51) * (0.0207 * 440 + 18.96) / 0.24,
        measured=lambda: engine.curve("pure", 440.0).worst_hz,
        tolerance=1e-5,
        sources=(_WORST, _PROGRAM),
        derived=True,
        setting=_setting("pure", 99.0, 440.0),
    ),
)
