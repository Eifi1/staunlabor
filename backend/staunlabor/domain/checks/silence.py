"""Silence from two sounds, checked: 20 µs late at 3000 Hz, against the residue of a paper
on synchronisation errors; the noise played as it is, against twice the amplitude of two
waves in phase; a tenth too weak, against the decibel's definition (derived); Wikipedia's
800 Hz from the side, silenced at one ear, at the other (derived from its numbers); a knock
one swing late, against the energy summed over its pressure (derived); and the quiet patch
at 300 Hz, against Rafaely's 0.088 wavelengths.

The task's references were written from memory. Elliott and Nelson's review (IEEE Signal
Processing Magazine, 1993) stands on a page that asks for the university's network and was
not read; the tenth of a wavelength is taken from Rafaely (2001, arXiv 2310.04191), who
quotes it and works it out as 0.088. Lueg's patent was read at Google Patents: filed on
8 March 1934 in the United States, in Germany on 27 January 1933, granted on 9 June 1936.

There is no time loop: the page draws the browser port (``simulate/silence.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' formulas worked
by hand, never the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import noise_cancelling as engine

_URL_ANC = "https://en.wikipedia.org/wiki/Active_noise_control"

_SYNC = Source(
    cite="Guo Yu, “Analysis on the Influence of Synchronization Error on Fixed-filter Active Noise Control” (2023), "
    "arXiv 2310.04249, equation 18 (∇t written Δt)",
    url="https://arxiv.org/abs/2310.04249",
    quote="The magnitude of the error signal is represented as ||e(t)||² = 2w₁²pₐ² [1 − cos(ω₀Δt)]. … we can know when "
    "Δt equals to 0, the anti-noise can counterbalance to the effect of disturbance noise. But |Δt| increase, the "
    "pressure of residual sound at the error microphone will also increase.",
)
_IN_PHASE = Source(
    cite="Wikipedia, “Wave interference”, §Mechanisms",
    url="https://en.wikipedia.org/wiki/Wave_interference",
    quote="Constructive interference: If the phase difference is an even multiple of π: … then |cos(φ/2)| = 1, so the "
    "sum of the two waves is a wave with twice the amplitude",
)
_DECIBEL = Source(
    cite="Wikipedia, “Decibel”, §Root-power (field) quantities",
    url="https://en.wikipedia.org/wiki/Decibel",
    quote="L_F = ln(F/F₀) Np = 10 log₁₀(F²/F₀²) dB = 20 log₁₀(F/F₀) dB",
)
_OPPOSITE = Source(
    cite="Wikipedia, “Active noise control”, §Explanation",
    url=_URL_ANC,
    quote="A noise-cancellation speaker emits a sound wave with the same amplitude but with an inverted phase (also "
    "known as antiphase) relative to the original sound.",
)
_EARS = Source(
    cite="Wikipedia, “Active noise control”, note to §Applications",
    url=_URL_ANC,
    quote="The average head is about 21.5 cm (8.5 in) from ear to ear. Assuming the speed of sound is 343 meters per "
    "second (1125 feet per second), the full wavelength of a tone of 1600 Hz reaches from ear to ear. A tone of half "
    "that frequency, 800 Hz, has a wavelength twice as long. A single such tone coming from the side will appear at "
    "the two ears 180 degrees out of phase—one ear compared to the other.",
)
_LOUDER = Source(
    cite="Wikipedia, “Active noise control”, §Applications",
    url=_URL_ANC,
    quote="such a noise coming directly from the front will be easily reduced by an active system but coming from the "
    "side will tend to cancel at one ear while being reinforced at the other, making the noise louder, not softer.",
)
_PERIODIC = Source(
    cite="Wikipedia, “Active noise control”, §Applications",
    url=_URL_ANC,
    quote="Periodic sounds, even complex ones, are easier to cancel than random sounds due to the repetition in the "
    "waveform.",
)
_PATCH = Source(
    cite="B. Rafaely, “Zones of quiet in a broadband diffuse sound field” (2001), arXiv 2310.04191, §5",
    url="https://arxiv.org/abs/2310.04191",
    quote="It is important to note that the size of the zone of quiet for the 300 Hz pure-tone, defined by 2∆r for "
    "ε = 0.1, i.e. 10 dB attenuation, is about 0.088λ, which is slightly smaller than the 0.1λ rule derived by Nelson "
    "and Elliott",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_SOUND = 343.0
_HEAD = 0.215


def _knock_left(swings_late: float) -> float:
    """The energy of ``p(t) − p(t − τ)`` over that of ``p(t)``, summed in thousandths of a
    swing over twenty swings, its root: ``p = e^(−2u²)·cos 2πu``, ``u`` in swings."""

    def p(u: float) -> float:
        return math.exp(-2 * u * u) * math.cos(2 * math.pi * u)

    times = [k / 1000 - 10 for k in range(20_001)]
    rest = math.fsum((p(u) - p(u - swings_late)) ** 2 for u in times)
    return math.sqrt(rest / math.fsum(p(u) ** 2 for u in times))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "kind": "tone",
        "pitch_hz": 100.0,
        "counter": "inverted",
        "delay_us": 20.0,
        "strength": 1.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="late",
        unit="",
        # √(2·(1 − cos(2π·3000·20·10⁻⁶))) = 0.3748: 8.5 dB quieter.
        expected=lambda: math.sqrt(2 * (1 - math.cos(2 * math.pi * 3000 * 20e-6))),
        measured=lambda: engine.figures(engine.Phones(pitch_hz=3000.0)).residue,
        # The engine writes the same with a sine: rounding only.
        tolerance=1e-9,
        sources=(_SYNC,),
        setting=_setting(pitch_hz=3000.0),
    ),
    Case(
        key="doubled",
        unit="dB",
        # 20·log₁₀ 2 = 6.02 dB.
        expected=lambda: 20 * math.log10(2),
        measured=lambda: engine.figures(engine.Phones(counter="same", delay_us=0.0)).level_db or 0.0,
        tolerance=1e-9,
        sources=(_IN_PHASE, _DECIBEL),
        setting=_setting(counter="same", delay_us=0.0),
    ),
    Case(
        key="weak",
        unit="dB",
        # A tenth of the pressure is left: 20·log₁₀ 0.1 = −20 dB.
        expected=lambda: 20 * math.log10(0.1),
        measured=lambda: engine.figures(engine.Phones(delay_us=0.0, strength=0.9)).level_db or 0.0,
        tolerance=1e-9,
        sources=(_OPPOSITE, _DECIBEL),
        derived=True,
        setting=_setting(delay_us=0.0, strength=0.9),
    ),
    Case(
        key="ears",
        unit="",
        # 21.5 cm further is 627 µs later, half a swing of 800 Hz: 2·|sin(π·800·0.215/343)| = 2.0.
        expected=lambda: 2 * abs(math.sin(math.pi * 800 * _HEAD / _SOUND)),
        measured=lambda: engine.figures(engine.Phones(pitch_hz=800.0, delay_us=1e6 * _HEAD / _SOUND)).residue,
        tolerance=1e-9,
        sources=(_EARS, _LOUDER),
        derived=True,
        setting=_setting(pitch_hz=800.0, delay_us=1e6 * _HEAD / _SOUND),
    ),
    Case(
        key="knock",
        unit="",
        # The energy of the difference, summed over the pressure: r = 1.124, a decibel louder.
        expected=lambda: _knock_left(1.0),
        measured=lambda: (
            engine.figures(engine.Phones(kind="knock", pitch_hz=2000.0, counter="inverted", delay_us=500.0)).residue
        ),
        # The sum over a smooth bump that has died down at both ends is exact to rounding.
        tolerance=1e-9,
        sources=(_PERIODIC,),
        derived=True,
        setting=_setting(kind="knock", pitch_hz=2000.0, delay_us=500.0),
    ),
    Case(
        key="patch",
        unit="m",
        # 0.088 · 343/300 m = 10.06 cm.
        expected=lambda: 0.088 * _SOUND / 300,
        measured=lambda: engine.figures(engine.Phones(pitch_hz=300.0)).patch_m,
        # "about 0.088λ" is rounded to its last digit: half a digit is 0.6 %.
        tolerance=0.006,
        sources=(_PATCH,),
        setting=_setting(pitch_hz=300.0),
    ),
)
