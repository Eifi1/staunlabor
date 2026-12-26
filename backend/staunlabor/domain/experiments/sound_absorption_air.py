"""Far thunder only rumbles (the page ``distantthunder``): what a few kilometres of air leave of a high and of a low tone.

Close by, thunder cracks; far off it is a dull rumble (World Meteorological Organization, International Cloud Atlas, "Thunder"), and its
pitch sinks with the distance "because the higher frequencies are selectively absorbed" (Environment and Climate Change Canada). The page
``thunder`` has why it lasts; here it is why it is dull.

**The air's share** (:func:`figures`). Every kilometre takes the same number of decibels from a tone, ``A = a·d``, so what is left of its
pressure is ``10^(−A/20)``, a power of the distance. ``a`` is ISO 9613-1's for a pure tone in still air near sea level
(``whisper.air_db_per_m``): friction and heat conduction, and the oxygen's and the nitrogen's molecules, which take up energy in the
pressure's crest and give it back too late. It grows with the pitch, at every temperature and humidity here, from a tenth of a decibel a
kilometre at 63 Hz to some hundred at 8000 Hz.

**How far a tone comes.** After ``20/a`` kilometres a tenth of its pressure is left. Turned round, at a given distance there is a pitch
above which less than a tenth arrives (:func:`_tenth_hz`, by halving, since ``a`` only grows with the pitch).

**What does not dull it.** That the sound spreads out takes ``20·lg(d/d₀)`` from every tone alike, here from ``NEAR_M`` on, for a point; a
flash is kilometres long, so near by it is less.

**What it leaves out.** What the thunder is like at its start: the page lets all eight octaves begin equally strong, a choice, so that
what is seen at the ear is the air's doing alone. H. E. Bass and R. E. Losely (J. Acoust. Soc. Am. 57, 822, 1975) took the absorption out
of the recorded spectra of six thunders and found them alike within 5 dB from 50 to 500 Hz. Also left out: the ground, wind and layers
of warm and cold air (which often bend the sound away altogether), eddies, the droplets of cloud, rain and fog, which take more, the
great pressure close to the channel, and the ear, which is duller for low tones. A tenth of the pressure is a mark, not the edge of
hearing. No route: the page asks the port (``simulate/distantthunder.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.whisper import air_db_per_m

#: The middles of the eight octaves drawn, Hz.
BANDS_HZ = (63, 125, 250, 500, 1000, 2000, 4000, 8000)
#: Sound in dry air at 0 °C, m/s, and that in kelvin.
SOUND_0 = 331.3
ZERO_K = 273.15
#: What the reader sets: how far the flash is, m, the air's temperature, °C, and its humidity, %.
DISTANCE_M = (100.0, 20_000.0)
CELSIUS = (-10.0, 35.0)
HUMIDITY = (10.0, 100.0)
#: From here the spreading is counted, m.
NEAR_M = 100.0
#: A tenth of the pressure, dB; the pitches among which its limit is looked for, Hz (ISO 9613-1's), and the halvings.
TENTH_DB = 20.0
PITCH_HZ = (50.0, 10_000.0)
HALVINGS = 50


@dataclass(frozen=True)
class Way:
    """The way from the flash to the ear; the page starts 5 km off in a summer thunderstorm's air."""

    distance_m: float = 5000.0
    celsius: float = 20.0
    humidity: float = 70.0

    def __post_init__(self) -> None:
        bounds = (
            ("the flash is", self.distance_m, DISTANCE_M, "m away"),
            ("the air has", self.celsius, CELSIUS, "°C"),
            ("the humidity is", self.humidity, HUMIDITY, "%"),
        )
        for name, value, (low, high), unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g} {unit}")


@dataclass(frozen=True)
class DistantthunderFigures:
    #: How long after the flash the sound comes, s.
    delay_s: float
    #: What spreading out takes from every tone alike, from ``NEAR_M`` on, dB.
    spread_db: float
    #: For each octave: what the air takes, dB, the share of the pressure left, and after how many km a tenth is left.
    lost_db: tuple[float, ...]
    left: tuple[float, ...]
    reach_km: tuple[float, ...]
    #: Above this pitch less than a tenth of the pressure arrives, Hz; ``None`` where that is so of no pitch up to 10 kHz.
    tenth_hz: float | None


def _lost_db(way: Way, hz: float) -> float:
    """What the air takes from a tone on the whole way, dB."""
    return air_db_per_m(hz, way.celsius, way.humidity) * way.distance_m


def _tenth_hz(way: Way) -> float | None:
    """The pitch of which just a tenth of the pressure arrives, found by halving the octaves."""
    low, high = PITCH_HZ
    if _lost_db(way, high) <= TENTH_DB:
        return None
    for _ in range(HALVINGS):
        middle = math.sqrt(low * high)
        if _lost_db(way, middle) <= TENTH_DB:
            low = middle
        else:
            high = middle
    return low


def figures(way: Way) -> DistantthunderFigures:
    """What arrives of the eight octaves, and when."""
    lost = tuple(_lost_db(way, hz) for hz in BANDS_HZ)
    return DistantthunderFigures(
        delay_s=way.distance_m / (SOUND_0 * math.sqrt(1 + way.celsius / ZERO_K)),
        spread_db=20 * math.log10(way.distance_m / NEAR_M),
        lost_db=lost,
        left=tuple(10 ** (-db / 20) for db in lost),
        reach_km=tuple(TENTH_DB / db * way.distance_m / 1000 for db in lost),
        tenth_hz=_tenth_hz(way),
    )
