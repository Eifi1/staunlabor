"""One tone made of many, checked: the partials over the orchestra's A, the pitch
of a tone without its fundamental, the square wave's overshoot, a triangle wave's
power (derived), and what the phases change and leave alone (derived).

Read on 2026-12-24: English Wikipedia's "Timbre", "Harmonic series (music)",
"Missing fundamental", "Gibbs phenomenon", "Square wave", "Triangle wave",
"Sawtooth wave", "Parseval's identity", "Ohm's acoustic law"; Helmholtz, *On the
Sensations of Tone* (Ellis's translation of 1875, the Internet Archive's text),
chapters V and VI.

The expected values are worked by hand from the sources, never the engine's own.
There is no route: what is measured is the engine's :func:`figures`, which the
browser port (``simulate/timbre.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import harmonic_timbre as engine

_TIMBRE = Source(
    cite="Wikipedia, “Timbre”, §Harmonics",
    url="https://en.wikipedia.org/wiki/Timbre",
    quote="When the tuning note in an orchestra or concert band is played, the sound is a combination of 440 Hz, 880 Hz, "
    "1320 Hz, 1760 Hz, and so on.",
)
_MISSING = Source(
    cite="Wikipedia, “Missing fundamental”",
    url="https://en.wikipedia.org/wiki/Missing_fundamental",
    quote="However, smaller loudspeakers may not produce low frequencies, so in our example, the 100 Hz component may be "
    "missing. Nevertheless, a pitch corresponding to the fundamental may still be heard.",
)
_GIBBS = Source(
    cite="Wikipedia, “Gibbs phenomenon”, §Square wave example",
    url="https://en.wikipedia.org/wiki/Gibbs_phenomenon",
    quote="for a very large N value) overshoot this jump by an error approaching c⋅(0.089489872236…) at one end and "
    "undershoot it by the same amount at the other end",
)
_TRIANGLE = Source(
    cite="Wikipedia, “Triangle wave”",
    url="https://en.wikipedia.org/wiki/Triangle_wave",
    quote="Like a square wave, the triangle wave contains only odd harmonics. However, the higher harmonics roll off much "
    "faster than in a square wave (proportional to the inverse square of the harmonic number as opposed to just the "
    "inverse).",
)
_PARSEVAL = Source(
    cite="Wikipedia, “Parseval's identity”",
    url="https://en.wikipedia.org/wiki/Parseval%27s_identity",
    quote="The identity asserts the equality of the energy of a periodic signal (given as the integral of the squared "
    "amplitude of the signal) and the energy of its frequency domain representation (given as the sum of squares of the "
    "amplitudes).",
)
_SAWTOOTH = Source(
    cite="Wikipedia, “Sawtooth wave”",
    url="https://en.wikipedia.org/wiki/Sawtooth_wave",
    quote="While a square wave is constructed from only odd harmonics, a sawtooth wave's sound is harsh and clear and its "
    "spectrum contains both even and odd harmonics of the fundamental frequency.",
)
_OHM = Source(
    cite="Wikipedia, “Ohm's acoustic law”",
    url="https://en.wikipedia.org/wiki/Ohm%27s_acoustic_law",
    quote="Hermann von Helmholtz elaborated the law into what is often today known as Ohm's acoustic law, by adding that "
    "the quality of a tone depends solely on the number and relative strength of its partial simple tones, and not on "
    "their relative phases.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: ten partials of a sawtooth on 220 Hz, and what the case changes."""
    out: dict[str, float | str] = {
        "recipe": "sawtooth",
        "phase": "start",
        "lowest": 1,
        "highest": 10,
        "pitch_hz": 220.0,
    }
    out.update(values)
    return out


def _figures(**values: float | str) -> engine.TimbreFigures:
    """The engine's answer to the same setting."""
    s = _setting(**values)
    return engine.figures(
        engine.Mix(
            levels=engine.recipe(str(s["recipe"])),
            phase=str(s["phase"]),
            lowest=int(s["lowest"]),
            highest=int(s["highest"]),
            pitch_hz=float(s["pitch_hz"]),
        )
    )


CASES: tuple[Case, ...] = (
    Case(
        key="orchestra",
        unit="Hz",
        # The fourth partial of the A: 4 · 440.
        expected=lambda: 1760.0,
        measured=lambda: _figures(highest=4, pitch_hz=440.0).top_hz,
        tolerance=1e-9,
        sources=(_TIMBRE,),
        setting=_setting(highest=4, pitch_hz=440.0),
    ),
    Case(
        key="missing",
        unit="Hz",
        # 200, 300, 400 and 500 Hz: the greatest common divisor is 100.
        expected=lambda: 100.0,
        measured=lambda: _figures(lowest=2, highest=5, pitch_hz=100.0).repeats_hz,
        tolerance=1e-9,
        sources=(_MISSING,),
        setting=_setting(lowest=2, highest=5, pitch_hz=100.0),
    ),
    Case(
        key="overshoot",
        unit="%",
        # The limit, 8.949 % of the jump; ten partials, five of them odd, reach 9.116 %.
        expected=lambda: 8.9489872236,
        measured=lambda: 100 * (_figures(recipe="square").peak - math.pi / 4) / (math.pi / 2),
        tolerance=0.025,
        sources=(_GIBBS,),
        setting=_setting(recipe="square"),
    ),
    Case(
        key="triangle",
        unit="%",
        # 1 / (1 + 1/3⁴ + 1/5⁴ + …) = 96/π⁴ = 98.55 %; stopped at ten partials 98.57 %.
        expected=lambda: 9600 / math.pi**4,
        measured=lambda: 100 * _figures(recipe="triangle", phase="crest").first_share,
        tolerance=5e-4,
        sources=(_TRIANGLE, _PARSEVAL),
        derived=True,
        setting=_setting(recipe="triangle", phase="crest"),
    ),
    Case(
        key="crests",
        unit="",
        # All ten crests at once: 1 + 1/2 + 1/3 + … + 1/10 = 7381/2520 = 2.929.
        expected=lambda: 7381 / 2520,
        measured=lambda: _figures(phase="crest").peak,
        tolerance=1e-9,
        sources=(_SAWTOOTH,),
        derived=True,
        setting=_setting(phase="crest"),
    ),
    Case(
        key="same_power",
        unit="",
        # √(½·(1 + 1/4 + 1/9 + … + 1/100)) = √(1.549768/2) = 0.8803, the phases nowhere in it.
        expected=lambda: math.sqrt(1.5497677311665408 / 2),
        measured=lambda: _figures(phase="alternate").rms,
        tolerance=1e-9,
        sources=(_PARSEVAL, _OHM),
        derived=True,
        setting=_setting(phase="alternate"),
    ),
)
