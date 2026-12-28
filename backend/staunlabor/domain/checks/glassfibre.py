"""Light under the ocean, checked against what the Swedish academy, a data sheet and Wikipedia say of glass fibres: what is left after one
kilometre, the wavelength of the least loss, the loss beyond it, and the delay of a call between Sydney and New York. How far the last photon
gets and how clear the pulse is at the other shore are derived: they hang on the pulse assumed.

Read on 2026-12-28: the academy's popular text whole, its longer one in part; Corning's sheet; the patent's part on the losses; of Chen and
others the part on the amplifiers' noise; Wikipedia's articles in part. Of Khrapko and others only what Wikipedia quotes.

The expected values are the sources', or their numbers worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fibre_loss as engine

_FIBRE = "https://en.wikipedia.org/wiki/Optical_fiber"

_CORNING = Source(
    cite="Corning, “SMF-28e+ Optical Fiber, Product Information” (PI-1463), Maximum Attenuation and Performance Characterizations",
    url="https://www.corning.com/media/worldwide/coc/documents/Fiber/product-information-sheets/PI-1463-AEN.pdf",
    quote="1310 ≤ 0.35 … 1550 ≤ 0.20 … 1625 ≤ 0.23 … Effective Group Index of Refraction (neff) … 1550 nm: 1.4679",
)
_PATENT = Source(
    cite="US patent 7194171 B2, “Dispersion compensating optical fiber …”, equation 11",
    url="https://patents.google.com/patent/US7194171B2/en",
    quote="An absorption loss in the infrared range is represented by C·exp(−D/λ) where C is a constant (=6.65×10 12 ) and D is a constant "
    "(=52.67).",
)
_ACADEMY = Source(
    cite="The Royal Swedish Academy of Sciences, “The masters of light” (popular information on the Nobel Prize in Physics 2009)",
    url="https://www.nobelprize.org/prizes/physics/2009/popular-information/",
    quote="Today 95 percent of the light remains after having been transmitted a full kilometer",
)
_LEAST = Source(
    cite="Wikipedia, “Optical fiber”, §Attenuation, after Khrapko and others, IEEE Photonics Technology Letters 36, 539 (2024)",
    url=_FIBRE,
    quote="Minimum attenuation is 0.1400 dB/km at 1560 nm wavelength.",
)
_CALL = Source(
    cite="Wikipedia, “Optical fiber”, §Refractive index",
    url=_FIBRE,
    quote="a simple rule of thumb is that a signal using optical fiber for communication will travel at around 200,000 kilometers per second",
)
_NOISE = Source(
    cite="C. Chen, F. Zhou, Y. Liu, S. Xiao, “Throughput Maximization Leveraging Just-Enough SNR Margin and Channel Spacing Optimization”, "
    "arXiv 2106.07536, equation 3",
    url="https://arxiv.org/abs/2106.07536",
    quote="where Np is the number of spans, Lspan (km) is the length of one span between two optical amplifiers, α is the fiber attenuation "
    "factor",
)
_IDEAL = Source(
    cite="Wikipedia, “Optical amplifier”, §Noise",
    url="https://en.wikipedia.org/wiki/Optical_amplifier",
    quote="Noise figure in an ideal DFA is 3 dB, while practical amplifiers can have noise figure as large as 6–8 dB.",
)


def _loss_by_hand() -> float:
    """At 1550 nm, dB/km: scattering, flaws, absorption."""
    return 0.97 / 1.55**4 + 0.02 + 6.65e12 * math.exp(-52.67 / 1.55)


def _photons_by_hand() -> float:
    """In 1 mW for a tenth of a nanosecond, at 1550 nm."""
    return 1e-13 / (6.62607015e-34 * 299_792_458 / 1550e-9)


def _clear_by_hand() -> float:
    """65 amplifiers, one every 100 km, each adding its gain less one."""
    gain = 10 ** (_loss_by_hand() * 100 / 10)
    return _photons_by_hand() / (65 * (gain - 1))


def _clear(setup: engine.Setup) -> float:
    clear = engine.figures(setup).clear_log10
    return 0.0 if clear is None else 10**clear


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: 1550 nm, 6600 km, no amplifier, the pulse at its start, and what the case changes."""
    return {"wave_nm": 1550.0, "length_km": 6600.0, "amplifiers": 0, "km": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="kilometre",
        unit="%",
        expected=lambda: 95.0,
        measured=lambda: engine.figures(engine.Setup()).after_km_pct,
        # "95 percent": two digits.
        tolerance=0.01,
        sources=(_ACADEMY, _CORNING),
        setting=_setting(),
    ),
    Case(
        key="window",
        unit="nm",
        expected=lambda: 1560.0,
        measured=lambda: float(engine.clearest_nm()),
        # Another glass, of pure silica: it scatters less, and its best wavelength lies a little lower.
        tolerance=0.01,
        sources=(_LEAST, _PATENT),
        setting=_setting(wave_nm=1560.0),
    ),
    Case(
        key="infrared",
        unit="dB/km",
        expected=lambda: 0.23,
        measured=lambda: engine.loss_db_km(1625.0),
        # The sheet gives the greatest loss allowed; the curve may lie below it, not above.
        tolerance=0.07,
        sources=(_CORNING, _PATENT),
        setting=_setting(wave_nm=1625.0),
    ),
    Case(
        key="delay",
        unit="ms",
        # 16 000 km at 200 000 km/s.
        expected=lambda: 80.0,
        measured=lambda: engine.figures(engine.Setup(length_km=16_000.0)).delay_ms,
        # A rule of thumb: the light is 2 % faster than its round number.
        tolerance=0.03,
        sources=(_CALL, _CORNING),
        setting=_setting(length_km=16_000.0),
    ),
    Case(
        key="photon",
        unit="km",
        expected=lambda: 10 * math.log10(_photons_by_hand()) / _loss_by_hand(),
        measured=lambda: engine.figures(engine.Setup()).last_photon_km,
        tolerance=1e-9,
        sources=(_PATENT, _CORNING),
        derived=True,
        setting=_setting(km=6600.0),
    ),
    Case(
        key="clear",
        unit="",
        expected=_clear_by_hand,
        measured=lambda: _clear(engine.Setup(amplifiers=65)),
        tolerance=1e-9,
        sources=(_NOISE, _IDEAL),
        derived=True,
        setting=_setting(amplifiers=65, km=6600.0),
    ),
)
