"""Steps that turn into music, checked against Wikipedia's worked ladder of five digits (its highest voltage and its one step), its rule
for a sine wave written in steps, and the 6 dB a digit brings (all sourced); by hand, a tone of a single digit, which is a square wave,
and the step from 127 to 128 with a top resistor one per cent too large (derived).

The rule for the steps' noise takes the error as evenly spread, which eight digits come close to; the page adds up the real errors of
2205 numbers. The text on the page says so.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import resistor_ladder as engine

_LADDER_URL = "https://en.wikipedia.org/wiki/Resistor_ladder"
_NOISE_URL = "https://en.wikipedia.org/wiki/Quantization_(signal_processing)"
_WORKED = Source(
    cite="Wikipedia, “Resistor ladder”, §Voltage Mode",
    url=_LADDER_URL,
    quote="For example, if n=5 (hence 2ⁿ = 32) and Vref = 3.3 volts (typical CMOS logic 1 voltage), then Vout will vary between 0 volts "
    "(D = 0 = 00000₂) and the maximum (D = 31 = 11111₂): Vout = (3.3 volts) × 31/2⁵ = 3.196875 volts with steps (corresponding to "
    "D = 1 = 00001₂) ΔVout = (3.3 volts) × 1/2⁵ = 0.103125 volts.",
)
_CROSSING = Source(
    cite="Wikipedia, “Resistor ladder”, §Voltage Mode",
    url=_LADDER_URL,
    quote="Small inaccuracies in the MSB resistors can entirely overwhelm the contribution of the LSB resistors. This may result in "
    "non-monotonic behavior at major crossings, such as from 01111₂ to 10000₂.",
)
_RULE = Source(
    cite="Wikipedia, “Quantization (signal processing)”, §Quantization noise model",
    url=_NOISE_URL,
    quote="When the input signal is a full-amplitude sine wave the distribution of the signal is no longer uniform, and the corresponding "
    "equation is instead SQNR ≈ 1.761 + 6.02⋅Q dB",
)
_PER_BIT = Source(
    cite="Wikipedia, “Quantization (signal processing)”, §Quantization error models",
    url=_NOISE_URL,
    quote="The potential signal-to-quantization-noise power ratio therefore changes by 4, or 10⋅log₁₀(4), approximately 6 dB per bit.",
)
_SQUARE = Source(
    cite="Wikipedia, “Total harmonic distortion”, §Examples",
    url="https://en.wikipedia.org/wiki/Total_harmonic_distortion",
    quote="a pure square wave has a THDF equal to THDF = √(π²/8 − 1) ≈ 0.483 = 48.3%.",
)
_LEFT = Source(
    cite="Wikipedia, “Signal-to-noise and distortion ratio”, §SINAD",
    url="https://en.wikipedia.org/wiki/SINAD",
    quote="The ratio of (a) the power of a test signal, i.e. a sine wave, to (b) the residual received power, i.e. noise-plus-distortion "
    "power.",
)

_START = engine.Setup()
_FIVE = engine.Setup(number=31, bits=5, reference_v=3.3)
_ONE_STEP = engine.Setup(number=1, bits=5, reference_v=3.3)
_SEVEN = engine.Setup(number=100, bits=7)
_ONE_DIGIT = engine.Setup(number=1, bits=1)
_TOO_LARGE = engine.Setup(number=128, off_pct=1.0)


def _crossing_mv() -> float:
    """128 is ``U`` through 2.02 R against naught through 2 R; 127 is naught through 2.02 R against 127/128 of ``U`` through 2 R."""
    return 1000 * (5 * 2 / 4.02 - 5 * 127 / 128 * 2.02 / 4.02)


CASES: tuple[Case, ...] = (
    Case(
        key="highest",
        unit="V",
        expected=lambda: 3.196875,
        measured=lambda: engine.figures(_FIVE).voltage_v,
        tolerance=1e-9,
        sources=(_WORKED,),
        setting=dict(asdict(_FIVE)),
    ),
    Case(
        key="step",
        unit="V",
        expected=lambda: 0.103125,
        measured=lambda: engine.figures(_ONE_STEP).voltage_v,
        tolerance=1e-9,
        sources=(_WORKED,),
        setting=dict(asdict(_ONE_STEP)),
    ),
    Case(
        key="rule",
        unit="dB",
        expected=lambda: 1.761 + 6.02 * 8,
        measured=lambda: engine.figures(_START).tone_db,
        # The rule takes the error as evenly spread over a step; at the crests, where the tone lingers, it is not.
        tolerance=0.004,
        sources=(_RULE,),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="per_digit",
        unit="dB",
        expected=lambda: 10 * math.log10(4),
        measured=lambda: engine.figures(_START).tone_db - engine.figures(_SEVEN).tone_db,
        # "Approximately", for the same reason.
        tolerance=0.01,
        sources=(_PER_BIT,),
        setting=dict(asdict(_SEVEN)),
    ),
    Case(
        key="one_digit",
        unit="dB",
        expected=lambda: -10 * math.log10(math.pi**2 / 8 - 1),
        measured=lambda: engine.figures(_ONE_DIGIT).tone_db,
        # 2205 places on the wave against all of them, and an odd number of them cannot be half up, half down.
        tolerance=1e-5,
        sources=(_SQUARE, _LEFT),
        setting=dict(asdict(_ONE_DIGIT)),
        derived=True,
    ),
    Case(
        key="crossing",
        unit="mV",
        expected=_crossing_mv,
        measured=lambda: 1000 * engine.figures(_TOO_LARGE).jump_v,
        tolerance=1e-9,
        sources=(_CROSSING,),
        setting=dict(asdict(_TOO_LARGE)),
        derived=True,
    ),
)
