"""How often must one listen?, checked: a tone of six tenths of the sampling rate comes back at four tenths, and the
page's start, 7000 Hz listened to 8000 times a second, as 1000 Hz, against the aliases' rule; the compact disc's limit;
a tone written with 16 bits against Wikipedia's 98.09 dB; the digital telephone's 64,000 bits a second; and, derived, a
tone written with a single bit, where the rule for the rounding noise no longer holds.

The expected values are the sources' own numbers or worked by hand, never the engine's functions; what is measured is
the engine's :func:`figures`, the numbers the page shows, and for the whistle the tone it rebuilds (its port is held to them by ``engine-cases.json``).

The 16-bit tone is one of 997 Hz: 997 and 44,100 have no common factor, so none of a second's 44,100 samples falls on
the same place of the wave as another, as the source's evenly spread error asks. A tone that fits the rate, as
1000 Hz does 8000, repeats eight values, and its error is whatever these eight happen to have.
"""

from __future__ import annotations

import math
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tone_sampling as engine

_FOLDING = Source(
    cite="Wikipedia, “Nyquist frequency”, §Folding frequency",
    url="https://en.wikipedia.org/wiki/Nyquist_frequency",
    quote="The black dot plotted at 0.6 fs represents the amplitude and frequency of a sinusoidal function whose "
    "frequency is 60% of the sample rate. The other three dots indicate the frequencies and amplitudes of three other "
    "sinusoids that would produce the same set of samples as the actual sinusoid that was sampled. Undersampling of "
    "the sinusoid at 0.6 fs is what allows there to be a lower-frequency alias.",
)
_ALIASES = Source(
    cite="Wikipedia, “Aliasing”, §Sampling sinusoidal functions",
    url="https://en.wikipedia.org/wiki/Aliasing",
    quote="thus, we can write all the alias frequencies as positive values: fN(f)≜|f+Nfs|. … The most common "
    "reconstruction technique produces the smallest of the fN(f) frequencies.",
)
_DISC = Source(
    cite="Wikipedia, “Compact Disc Digital Audio”",
    url="https://en.wikipedia.org/wiki/Compact_Disc_Digital_Audio",
    quote="An audio CD can technically represent frequencies up to 22.05 kHz, the Nyquist frequency of the 44.1 kHz "
    "sample rate, although in practice an upper frequency limit of 20 kHz is specified in order to leave a transition "
    "band for the required low-pass anti-aliasing filter.",
)
_NOISE = Source(
    cite="Wikipedia, “Quantization (signal processing)”, §Quantization noise model",
    url="https://en.wikipedia.org/wiki/Quantization_(signal_processing)",
    quote="When the input signal is a full-amplitude sine wave the distribution of the signal is no longer uniform, "
    "and the corresponding equation is instead SQNR≈1.761+6.02⋅Q dB … In this case a 16-bit ADC has a maximum "
    "signal-to-noise ratio of 98.09 dB.",
)
_COARSE = Source(
    cite="Wikipedia, “Quantization (signal processing)”, §Quantization noise model",
    url="https://en.wikipedia.org/wiki/Quantization_(signal_processing)",
    quote="For low-resolution ADCs, low-level signals in high-resolution ADCs, and for simple waveforms the "
    "quantization noise is not uniformly distributed, making this model inaccurate.",
)
_PHONE = Source(
    cite="Wikipedia, “G.711”, §Features",
    url="https://en.wikipedia.org/wiki/G.711",
    quote="64 kbit/s bit rate (8 kHz sampling frequency × 8 bits per sample)",
)


def _one_bit_db() -> float:
    """A full cosine written as +½ or −½. The error's power is the mean of ``(|cos| − ½)²``:
    ``½ − 2/π + ¼``; the tone's is ½."""
    return 10 * math.log10(0.5 / (0.75 - 2 / math.pi))


def _heard_hz(s: engine.Setup) -> float:
    """The tone made from the numbers, as the page draws and plays it: how often a second it rises through naught,
    counted over a tenth of a second."""
    places = [engine.rebuilt(s, (i + 0.5) / 40_000) for i in range(4_000)]
    return 10.0 * sum(a < 0 <= b for a, b in pairwise(places))


def _setting(**values: float) -> dict[str, float | str]:
    """The page as "Set it up" leaves it: the start, the filter off, with what the case changes."""
    return {"tone_hz": 7000.0, "rate_hz": 8000.0, "bits": 16.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="fold",
        unit="Hz",
        # 0.6 of 10,000 Hz comes back as 0.4 of it.
        expected=lambda: 0.4 * 10_000,
        measured=lambda: float(engine.figures(engine.Setup(6000, 10_000)).returned_hz),
        # Whole numbers.
        tolerance=1e-12,
        sources=(_FOLDING,),
        setting=_setting(tone_hz=6000.0, rate_hz=10_000.0),
    ),
    Case(
        key="whistle",
        unit="Hz",
        # N = −1: |7000 − 8000|; every other N lies further off.
        expected=lambda: min(abs(7000.0 + n * 8000.0) for n in range(-5, 6)),
        measured=lambda: _heard_hz(engine.Setup()),
        tolerance=1e-12,
        sources=(_ALIASES,),
        setting=_setting(),
    ),
    Case(
        key="disc",
        unit="Hz",
        expected=lambda: 22_050.0,
        measured=lambda: engine.figures(engine.Setup(rate_hz=44_100)).limit_hz,
        tolerance=1e-12,
        sources=(_DISC,),
        setting=_setting(rate_hz=44_100.0),
    ),
    Case(
        key="sixteen",
        unit="dB",
        expected=lambda: 98.09,
        measured=lambda: engine.figures(engine.Setup(997, 44_100, 16)).error_db or 0.0,
        # The source's figure stands for an error spread evenly over the step; the page adds up the real ones, 98.15.
        tolerance=0.1 / 98.09,
        sources=(_NOISE,),
        setting=_setting(tone_hz=997.0, rate_hz=44_100.0),
    ),
    Case(
        key="phone",
        unit="bit/s",
        expected=lambda: 64_000.0,
        measured=lambda: float(engine.figures(engine.Setup(tone_hz=3400, bits=8)).bits_s),
        tolerance=1e-12,
        sources=(_PHONE,),
        setting=_setting(tone_hz=3400.0, bits=8.0),
    ),
    Case(
        key="one_bit",
        unit="dB",
        # 10·log₁₀(0.5/(0.75 − 2/π)) = 6.444; the rule would say 1.761 + 6.02 = 7.78.
        expected=_one_bit_db,
        measured=lambda: engine.figures(engine.Setup(997, 44_100, 1)).error_db or 0.0,
        # 44,100 places on the wave against all of them: the mean of |cos| differs by some 10⁻⁹.
        tolerance=1e-6,
        sources=(_COARSE,),
        derived=True,
        setting=_setting(tone_hz=997.0, rate_hz=44_100.0, bits=1.0),
    ),
)
