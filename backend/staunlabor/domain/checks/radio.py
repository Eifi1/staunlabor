"""The radio's knob, checked: the capacitor for the lowest station of the medium
wave, against the crystal radio's formula; the bandwidth of a circuit of quality
108, against ``F₀/Q``; the losses as a resistance, against ``Q = R√(C/L)``; the
time a swing takes to die, against the decay's bond with the bandwidth; and two
derived ones, worked out from the circuit's admittance: how far the circuit
swings under the neighbour 9 kHz on, and how much of a station's 4.5 kHz a sharp
circuit leaves.

There is no time loop: the page draws the browser port (``simulate/radio.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, the derived ones with the circuit's
admittance and not the engine's closed form.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tuned_circuit as engine

_URL_CRYSTAL = "https://en.wikipedia.org/wiki/Crystal_radio"
_URL_Q = "https://en.wikipedia.org/wiki/Q_factor"
_URL_RLC = "https://en.wikipedia.org/wiki/RLC_circuit"
_URL_AM = "https://en.wikipedia.org/wiki/Amplitude_modulation"
_URL_MW = "https://en.wikipedia.org/wiki/Medium_wave"

_TUNED = Source(
    cite="Wikipedia, “Crystal radio”, §Tuned circuit",
    url=_URL_CRYSTAL,
    quote="The frequency of the station received is the resonant frequency f of the tuned circuit, determined by the "
    "capacitance C of the capacitor and the inductance L of the coil: f = 1/(2π√(LC)).",
)
_CHANNELS = Source(
    cite="Wikipedia, “Medium wave”, §Spectrum and channel allocation",
    url=_URL_MW,
    quote="For Europe, Africa and Asia the MW band consists of 120 channels with carrier frequencies from 531 to "
    "1602 kHz spaced every 9 kHz. Frequency coordination avoids the use of adjacent channels in one area.",
)
_SOUND = Source(
    cite="Wikipedia, “Medium wave”, §Sound quality",
    url=_URL_MW,
    quote="The channel steps of 9 and 10 kHz would ordinarily require limiting the audio bandwidth to 4.5 and 5 kHz, "
    "respectively, without causing any interference to adjacent channels, because the audio spectrum is transmitted "
    "twice, once on each side band",
)
_BANDWIDTH = Source(
    cite="Wikipedia, “Q factor”, §Relationship between Q and bandwidth",
    url=_URL_Q,
    quote="The 2-sided bandwidth relative to a resonant frequency of F0 (Hz) is F0/Q. For example, an antenna tuned to "
    "have a Q value of 10 and a centre frequency of 100 kHz would have a 3 dB bandwidth of 10 kHz.",
)
_PARALLEL = Source(
    cite="Wikipedia, “Q factor”, §RLC circuits",
    url=_URL_Q,
    quote="For a parallel RLC circuit, the Q factor is the inverse of the series case: Q = R√(C/L) = R/(ω0L) = ω0RC",
)
_ATTENUATION = Source(
    cite="Wikipedia, “RLC circuit”, §Bandwidth",
    url=_URL_RLC,
    quote="The bandwidth is related to attenuation by Δω = 2α, where the units are radians per second and nepers per "
    "second respectively.",
)
_DIES = Source(
    cite="Wikipedia, “RLC circuit”, §Underdamped response",
    url=_URL_RLC,
    quote="The oscillation decays at a rate determined by the attenuation α. The exponential in α describes the "
    "envelope of the oscillation.",
)
_ADMITTANCE = Source(
    cite="Wikipedia, “RLC circuit”, §Frequency domain (the parallel circuit)",
    url=_URL_RLC,
    quote="The complex admittance of this circuit is given by adding up the admittances of the components: "
    "1/Z = 1/ZL + 1/ZC + 1/ZR = 1/(jωL) + jωC + 1/R.",
)
_SIDEBANDS = Source(
    cite="Wikipedia, “Amplitude modulation”, §Analysis",
    url=_URL_AM,
    quote="Therefore, the modulated signal has three components: the carrier wave c(t) which is unchanged in "
    "frequency, and two sidebands with frequencies slightly above and below the carrier frequency fc.",
)

#: The page's coil, H, and the station the page's text is about, Hz, written out by hand.
_COIL_H = 200e-6
_STATION_HZ = 972e3


def _farads(hz: float) -> float:
    """The source's ``f = 1/(2π√(LC))`` turned round."""
    return 1 / (4 * math.pi**2 * hz**2 * _COIL_H)


def _swing(hz: float, quality: float) -> complex:
    """The voltage at ``hz`` on a circuit tuned to the page's station, against its most: ``Z/R``, the three
    admittances added as the source adds them."""
    farads = _farads(_STATION_HZ)
    ohms = quality * math.sqrt(_COIL_H / farads)
    omega = 2 * math.pi * hz
    return 1 / (1 / complex(0, omega * _COIL_H) + complex(0, omega * farads) + 1 / ohms) / ohms


def _setting(dial_khz: float, quality: float) -> dict[str, float | str]:
    return {"dial_khz": dial_khz, "quality": quality}


def _at(dial_khz: float, quality: float) -> engine.RadioFigures:
    return engine.figures(engine.Setup(dial_khz, quality))


CASES: tuple[Case, ...] = (
    Case(
        key="capacitor",
        unit="pF",
        # 1/((2π · 531 kHz)² · 200 µH) = 449.2 pF.
        expected=lambda: _farads(531e3) * 1e12,
        measured=lambda: _at(531.0, 100.0).capacitor_pf,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_TUNED, _CHANNELS),
        setting=_setting(531.0, 100.0),
    ),
    Case(
        key="bandwidth",
        unit="kHz",
        # 972 kHz / 108 = 9 kHz, one channel.
        expected=lambda: 972 / 108,
        measured=lambda: _at(972.0, 108.0).bandwidth_khz,
        # The page's is the distance between the two half-power edges: rounding only.
        tolerance=1e-9,
        sources=(_BANDWIDTH, _CHANNELS),
        setting=_setting(972.0, 108.0),
    ),
    Case(
        key="losses",
        unit="kΩ",
        # 100 · √(200 µH / 134.05 pF) = 122.1 kΩ.
        expected=lambda: 100 * 2 * math.pi * _STATION_HZ * _COIL_H / 1e3,
        measured=lambda: _at(972.0, 100.0).resistance_kohm,
        # ω₀L for √(L/C): rounding only.
        tolerance=1e-12,
        sources=(_PARALLEL, _TUNED),
        setting=_setting(972.0, 100.0),
    ),
    Case(
        key="dying",
        unit="µs",
        # 1/α with 2α = 2π · 9.72 kHz: 32.7 µs.
        expected=lambda: 1e6 * 2 / (2 * math.pi * 9.72e3),
        measured=lambda: _at(972.0, 100.0).ring_us,
        # The same decay by the bandwidth instead of the quality.
        tolerance=1e-12,
        sources=(_ATTENUATION, _DIES, _BANDWIDTH),
        setting=_setting(972.0, 100.0),
    ),
    Case(
        key="neighbour",
        unit="%",
        # |Z(981 kHz)|/R = 0.4768.
        expected=lambda: 100 * abs(_swing(981e3, 100.0)),
        measured=lambda: 100 * _at(972.0, 100.0).second_share,
        # Three admittances added against the closed form: the difference of two near-equal ones costs digits.
        tolerance=1e-9,
        sources=(_ADMITTANCE, _CHANNELS),
        derived=True,
        setting=_setting(972.0, 100.0),
    ),
    Case(
        key="treble",
        unit="%",
        # Half the sum of Z(976.5 kHz)/R and the conjugate of Z(967.5 kHz)/R: 0.3387.
        expected=lambda: 50 * abs(_swing(976.5e3, 300.0) + _swing(967.5e3, 300.0).conjugate()),
        measured=lambda: 100 * _at(972.0, 300.0).treble_share,
        # As above.
        tolerance=1e-9,
        sources=(_ADMITTANCE, _SIDEBANDS, _SOUND),
        derived=True,
        setting=_setting(972.0, 300.0),
    ),
)
