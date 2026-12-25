"""Which note was that, checked: the low E string against the list of piano keys in English Wikipedia; a string without its
ground tone against "Missing fundamental"; how well the octave's half period fits, how well a sound under hiss fits, the
pitch a tuner says that takes the second fit, and the cents lost with whole samples, each worked out from what YIN's
paper or Wikipedia states (derived).

Read: A. de Cheveigné and H. Kawahara's paper of 2002 in full, P. McLeod and G. Wyvill's of 2005 in full (a copy at the
Internet Archive). Wikipedia's "Electronic tuner" has ordinary tuners measure the average period of the waveform; by which
method a given one does so was found nowhere, so no device is checked.

There is no time loop: the page draws the browser port (``simulate/pitchfinder.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pitch_detection as engine

_KEYS = Source(
    cite="Wikipedia, “Piano key frequencies”",
    url="https://en.wikipedia.org/wiki/Piano_key_frequencies",
    quote="The following equation gives the frequency f (Hz) of the nth key on the idealized standard piano with the "
    "49th key tuned to A4 at 440 Hz",
)
_DIVISOR = Source(
    cite="Wikipedia, “Missing fundamental”, §Explanation",
    url="https://en.wikipedia.org/wiki/Missing_fundamental",
    quote="The pitch of the missing fundamental, usually at the greatest common divisor of the frequencies present, is "
    "not, however, always perceived.",
)
_YIN = (
    "A. de Cheveigné, H. Kawahara, “YIN, a fundamental frequency estimator for speech and music”, J. Acoust. Soc. Am. "
)
_YIN_URL = "https://doi.org/10.1121/1.1458024"
_MULTIPLES = Source(
    cite=_YIN + "111 (2002) 1917, §II A",
    url=_YIN_URL,
    quote="In response to a periodic signal, the ACF shows peaks at multiples of the period. The “autocorrelation "
    "method” chooses the highest non-zero-lag peak by exhaustive search within a range of lags",
)
_POWER = Source(
    cite=_YIN + "111 (2002) 1917, §II D",
    url=_YIN_URL,
    quote="The second is zero if the signal is periodic with period T, and is unaffected by adding or subtracting "
    "periodic components at that period. It can be interpreted as the “aperiodic power” component of the signal power.",
)
_HALF_SAMPLE = Source(
    cite=_YIN + "111 (2002) 1917, §II E",
    url=_YIN_URL,
    quote="The previous steps work as advertised if the period is a multiple of the sampling period. If not, the "
    "estimate may be incorrect by up to half the sampling period.",
)
_CENT = Source(
    cite="Wikipedia, “Cent (music)”, §Use",
    url="https://en.wikipedia.org/wiki/Cent_(music)",
    quote="If one knows the frequencies f1 and f2 of two notes, the number of cents c measuring the interval from f1 to "
    "f2 is: c = 1200 · log2(f2/f1)",
)
_HARMONIC = Source(
    cite="P. McLeod, G. Wyvill, “A smarter way to find pitch”, Proc. International Computer Music Conference (2005), "
    "figure 2",
    url="https://web.archive.org/web/2015/http://www.cs.otago.ac.nz/tartini/papers/A_Smarter_Way_to_Find_Pitch.pdf",
    quote="A graph showing the NSDF of a signal with a strong second harmonic. The real pitch here has a period of 190. "
    "But close matches are made at half this period.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the A string in tune without hiss, and what the case changes."""
    out: dict[str, float | str] = {"key": 25, "cents": 0.0, "sound": "full", "hiss_pct": 0.0, "enough_pct": 90.0}
    out.update(values)
    return out


def _half_period_fit() -> float:
    """After half a period the even partials fit perfectly and the odd ones are upside down."""
    powers = [a * a for a in (0.25, 1.0, 0.2, 0.5, 0.1, 0.3)]
    return (sum(powers[1::2]) - sum(powers[0::2])) / sum(powers)


CASES: tuple[Case, ...] = (
    Case(
        key="lowe",
        unit="Hz",
        # The list's 20th key, E2.
        expected=lambda: 82.40689,
        measured=lambda: engine.figures(engine.Setup(key=20, sound="full", hiss_pct=0.0)).found_hz,
        # The parabola between the samples misses the top by a hundredth of a cent or two.
        tolerance=1e-4,
        sources=(_KEYS,),
        setting=_setting(key=20),
    ),
    Case(
        key="missing",
        unit="Hz",
        # The greatest common divisor of 220, 330, 440, 550 and 660 Hz.
        expected=lambda: 110.0,
        measured=lambda: engine.figures(engine.Setup(sound="missing", hiss_pct=0.0)).found_hz,
        tolerance=1e-4,
        sources=(_DIVISOR,),
        setting=_setting(sound="missing"),
    ),
    Case(
        key="half",
        unit="",
        expected=_half_period_fit,
        measured=lambda: engine.figures(engine.Setup(sound="octave", hiss_pct=0.0, enough_pct=80.0)).found_match,
        # 25 ms are not a whole number of the string's periods, and the best fit lies a little beside the half.
        tolerance=1e-3,
        sources=(_HARMONIC,),
        derived=True,
        setting=_setting(sound="octave", enough_pct=80.0),
    ),
    Case(
        key="hiss",
        unit="",
        # The periodic share of the power: 1/(1 + 0.33²) = 0.902.
        expected=lambda: 1 / (1 + 0.33**2),
        measured=lambda: engine.figures(engine.Setup(sound="full", hiss_pct=33.0)).found_match,
        # One hiss of 551 samples: its power and its chance likeness to the sound differ from snippet to snippet.
        tolerance=0.01,
        sources=(_POWER,),
        derived=True,
        setting=_setting(hiss_pct=33.0),
    ),
    Case(
        key="second",
        unit="Hz",
        # The D string's 146.8324 Hz halved: the second fit lies closer to a whole sample than the first.
        expected=lambda: 146.8324 / 2,
        measured=lambda: engine.figures(engine.Setup(key=30, sound="full", hiss_pct=0.0, enough_pct=100.0)).found_hz,
        tolerance=1e-4,
        sources=(_MULTIPLES, _KEYS),
        derived=True,
        setting=_setting(key=30, enough_pct=100.0),
    ),
    Case(
        key="whole",
        unit="cent",
        # The B string: 22,050/246.9417 = 89.29 samples, taken as 89.
        expected=lambda: 1200 * math.log2(22050 / 89 / 246.9417),
        measured=lambda: engine.figures(engine.Setup(key=39, sound="full", hiss_pct=0.0)).whole_cents,
        # The list rounds the string's pitch to seven digits.
        tolerance=1e-3,
        sources=(_HALF_SAMPLE, _CENT),
        derived=True,
        setting=_setting(key=39),
    ),
)
