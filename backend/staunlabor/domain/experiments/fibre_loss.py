"""Light under the ocean (the page ``glassfibre``): a pulse of light in a glass fibre, how far it gets by itself, and what amplifiers do for it.

**The loss** (:func:`loss_db_km`). Each kilometre takes the same share, so what is left falls as ``10^(−α·L/10)``, with ``α`` in decibels per
kilometre. The glass scatters the light, ``A/λ⁴`` as the air does the sky's, and beyond about 1.6 µm absorbs it, ``C·exp(−D/λ)``; ``B`` is
what flaws of the fibre add. The form and ``C`` and ``D`` are a patent's of Sumitomo Electric (US 7194171 B2, equation 11). ``A`` and ``B``
are chosen here so that the curve meets the greatest losses Corning's data sheet allows its SMF-28e+ at 1310 and 1550 nm, 0.35 and 0.20 dB/km.

**The pulse** (:func:`figures`). Assumed: 1 mW for a tenth of a nanosecond, at 1550 nm some 780 000 photons. Without amplifiers it is given
up where a single photon is left on average.

**The amplifiers** stand at even distances and make good exactly what the stretch before them took. Each adds light of its own, ``G − 1``
photons for a gain ``G`` in the time and the band of one pulse: the least an amplifier can add (Wikipedia, "Optical amplifier": 3 dB of noise
figure for an ideal one). A chain of ``N`` adds ``N·(G − 1)`` (Chen and others, arXiv 2106.07536, equation 3). The pulse counts as lost where
that is as many photons as its own.

**The delay** is the length over the speed ``c/n``, with the data sheet's group index 1.4679 for every colour.

**What it leaves out.** Splices and plugs; the water band near 1383 nm, which older fibres have; that erbium amplifies only near 1550 nm; real
amplifiers' greater noise; that pulses spread, and that strong light changes the glass it runs through; that a receiver needs many photons a
pulse and mends errors by calculation; the many colours sent at once.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Scattering, dB/km·µm⁴; the flaws, dB/km; the infrared absorption, dB/km and µm.
SCATTER = 0.97
FLAWS = 0.02
INFRARED = 6.65e12
INFRARED_UM = 52.67
#: The light's speed in empty space, km/s, and how many times slower a pulse is in the fibre.
LIGHT_KM_S = 299_792.458
GROUP_INDEX = 1.4679
#: Planck's constant, J·s.
PLANCK = 6.62607015e-34
#: The pulse, assumed: its power, W, and its length, s.
PULSE_W = 1e-3
PULSE_S = 1e-10

WAVE_NM = (600.0, 1700.0)
LENGTH_KM = (100.0, 16_000.0)
AMPLIFIERS = (0, 200)


@dataclass(frozen=True)
class Setup:
    """The light's wavelength, nm; the cable's length, km; how many amplifiers stand along it, at even distances."""

    wave_nm: float = 1550.0
    length_km: float = 6600.0
    amplifiers: int = 0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the wavelength, nm,", self.wave_nm, WAVE_NM),
            ("the length, km,", self.length_km, LENGTH_KM),
            ("the amplifiers", self.amplifiers, AMPLIFIERS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.amplifiers != int(self.amplifiers):
            raise ValueError("the amplifiers must be a whole number")


@dataclass(frozen=True)
class FibreFigures:
    """What becomes of the pulse. Numbers of photons are given as their powers of ten: across an ocean they leave the range of a float."""

    #: The loss, dB/km; what is left after one kilometre, %; the way after which one hundredth is left, km.
    loss_db_km: float
    after_km_pct: float
    hundredth_km: float
    #: The photons sent, and the way after which one is left without an amplifier, km.
    sent_log10: float
    last_photon_km: float
    #: From one amplifier to the next, km; the photons left at the end of such a stretch.
    span_km: float
    arriving_log10: float
    #: The amplifiers' own light behind the last of them, in photons a pulse, and how many times it the pulse is; none without amplifiers.
    noise_log10: float | None
    clear_log10: float | None
    #: ``arrives``, ``dark`` (not one photon left on a stretch) or ``drowned`` (in the amplifiers' own light); how far it got, km.
    end: str
    reach_km: float
    #: The time the whole way takes, ms.
    delay_ms: float


@dataclass(frozen=True)
class Moment:
    """The pulse on its way: its photons, the amplifiers passed, the photons they added (none before the first), the time, ms."""

    photons_log10: float
    passed: int
    noise_log10: float | None
    ms: float


def loss_db_km(wave_nm: float) -> float:
    """The fibre's loss at a wavelength, dB/km."""
    um = wave_nm / 1000
    return SCATTER / um**4 + FLAWS + INFRARED * math.exp(-INFRARED_UM / um)


def clearest_nm() -> int:
    """The wavelength of the least loss, to a whole nanometre."""
    return min(range(int(WAVE_NM[0]), int(WAVE_NM[1]) + 1), key=loss_db_km)


def _added_log10(span_db: float) -> float:
    """The photons one amplifier adds, ``G − 1``, as a power of ten; beyond 150 dB the one is lost in the rounding, and the power soon too great."""
    return span_db / 10 if span_db > 150 else math.log10(10 ** (span_db / 10) - 1)


def figures(setup: Setup) -> FibreFigures:
    """The loss, the photons, the noise and the delay of a cable."""
    loss = loss_db_km(setup.wave_nm)
    sent = math.log10(PULSE_W * PULSE_S * setup.wave_nm * 1e-9 / (PLANCK * LIGHT_KM_S * 1000))
    last = 10 * sent / loss
    count = int(setup.amplifiers)
    span = setup.length_km / (count + 1)
    span_db = loss * span
    added = _added_log10(span_db)
    noise = added + math.log10(count) if count else None
    end, reach = "arrives", setup.length_km
    if span > last:
        end, reach = "dark", last
    elif noise is not None and noise >= sent:
        # The first amplifier behind which the added light is as much as the pulse's own.
        end, reach = "drowned", span * min(count, math.ceil(10 ** (sent - added)))
    return FibreFigures(
        loss_db_km=loss,
        after_km_pct=100 * 10 ** (-loss / 10),
        hundredth_km=20 / loss,
        sent_log10=sent,
        last_photon_km=last,
        span_km=span,
        arriving_log10=sent - span_db / 10,
        noise_log10=noise,
        clear_log10=None if noise is None else sent - noise,
        end=end,
        reach_km=reach,
        delay_ms=1000 * setup.length_km * GROUP_INDEX / LIGHT_KM_S,
    )


def moment(setup: Setup, km: float) -> Moment:
    """The pulse after ``km`` of the way, at most as far as it gets. At an amplifier it has just been amplified."""
    whole = figures(setup)
    if not 0 <= km <= setup.length_km:
        raise ValueError("the way must be naught to the cable's length")
    here = min(km, whole.reach_km)
    # A billionth of a stretch, so that k·span/span counts as k.
    passed = min(int(setup.amplifiers), math.floor(here / whole.span_km + 1e-9))
    since_db = whole.loss_db_km * max(0.0, here - passed * whole.span_km)
    return Moment(
        # Where the last photon is left the difference is naught but for the rounding.
        photons_log10=max(0.0, round(whole.sent_log10 - since_db / 10, 12)),
        passed=passed,
        noise_log10=_added_log10(whole.loss_db_km * whole.span_km) + math.log10(passed) - since_db / 10
        if passed
        else None,
        ms=1000 * here * GROUP_INDEX / LIGHT_KM_S,
    )
