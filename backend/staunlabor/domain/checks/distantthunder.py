"""Far thunder, checked: what the air takes from 125, 2000 and 4000 Hz, against the table of Crocker's *Handbook of Acoustics* as
Wikibooks prints it; a foghorn's 250 Hz in saturated air, by ISO 9613-1's formula worked by hand; the spreading; and after how many
kilometres a tenth of a 1000 Hz tone's pressure is left (derived from the same table).

The table carries a reader's mark of doubt for its low temperatures; the cases take its rows at 20 °C, and the unit test finds all its 24
rows within 2.5 % of the engine. The formula and the table share an origin, so the table proves the formula typed rightly, not the air.

What is measured is the engine's :func:`~staunlabor.domain.experiments.sound_absorption_air.figures`, which the page shows through its
port (``simulate/distantthunder.ts``, held to the engine by ``simulate/cases``).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_absorption_air as engine

_CITE_WB = "Wikibooks, “Engineering Acoustics/Outdoor Sound Propagation”, "
_URL_WB = "https://en.wikibooks.org/wiki/Engineering_Acoustics/Outdoor_Sound_Propagation"


def _row(humidity: str, numbers: str) -> Source:
    return Source(
        cite=_CITE_WB + "Table 1, after M. J. Crocker, Handbook of Acoustics (1998): "
        f"20 °C, {humidity} % relative humidity; 62.5, 125, 250, 500, 1000, 2000, 4000 and 8000 Hz",
        url=_URL_WB,
        quote=numbers,
    )


_HALF = _row("50", "0.123 0.445 1.32 2.73 4.66 9.86 29.4 104")
_MOIST = _row("70", "0.090 0.339 1.13 2.80 4.98 9.02 22.9 76.6")
_DRY = _row("10", "0.370 0.775 1.58 4.25 14.1 45.3 109 175")
_LAW = Source(
    cite=_CITE_WB + "§Attenuation by atmospheric absorption",
    url=_URL_WB,
    quote="A_a = −20 log₁₀[P(r)/P(0)] = −20 log₁₀[exp(−αr)] = a r dB where r, in meters, is the path length of the traveling "
    "wave, P(r) is the sound pressure after traveling the distance r",
)
_SPREAD = Source(
    cite=_CITE_WB + "§Spreading losses",
    url=_URL_WB,
    quote="A_s = 20 g log₁₀(r₂/r₁) dB … g = 1 for spherical wave propagation from a point source. It is noticed that for spherical "
    "wave propagation from a point source, doubling the distance from the source (r₂ = 2r₁) corresponds to a loss of 6 dB.",
)
_AIR = Source(
    cite="Sengpiel, “Formula for calculating the damping of air”, after ISO 9613-1:1993, sengpielaudio.com",
    url="https://sengpielaudio.com/AirdampingFormula.htm",
    quote="a = 8.686 · f² · ((1.84 · 10⁻¹¹ · (pa / pr)⁻¹ · (T / To)^1/2) + y) [dB/m] y = (T / To)^−5/2 · (0.01275 · "
    "exp (−2239.1 / T) · (frO + f² / frO)⁻¹ + z) z = 0.1068 · exp (−3352 / T) · (frN + f² / frN)⁻¹ frO = (pa / pr) "
    "· (24 + 4.04 · 10⁴ · h · ((0.02 + h) / (0.391 + h))) frN = (pa / pr) · (T / To)^−1/2 · (9 + 280 · h · exp "
    "(−4.170 · ((T / To)^−1/3 −1))) h = hr · ((psat / pr) / (pa / pr)) = hr · (psat / pa) psat = pr · 10^(−6.8346 · "
    "(To1 / T)^1.261 + 4.6151)",
)
_HORN = Source(
    cite="Wikipedia, “Diaphone”, §History",
    url="https://en.wikipedia.org/wiki/Diaphone",
    quote="the large “Type F”, which created a tone of about 250 Hz, found worldwide use as a fog signal, especially in lighthouses.",
)


def _setting(distance_m: float, celsius: float, humidity: float) -> dict[str, float]:
    return {"distance_m": distance_m, "celsius": celsius, "humidity": humidity}


_BASS = _setting(10_000.0, 20.0, 50.0)
_HISS = _setting(1000.0, 20.0, 50.0)
_PARCHED = _setting(1000.0, 20.0, 10.0)
_FOG = _setting(10_000.0, 10.0, 100.0)
_FAR = _setting(20_000.0, 20.0, 70.0)
_PAGE = _setting(5000.0, 20.0, 70.0)


def _figures(setting: dict[str, float]) -> engine.DistantthunderFigures:
    return engine.figures(engine.Way(**setting))


def _foghorn_db() -> float:
    """What 10 km of air at 10 °C and 100 % take from 250 Hz, by the formula as Sengpiel writes it, at 101.325 kPa."""
    f, t, t_o, t_o1, hr = 250.0, 283.15, 293.15, 273.16, 100.0
    h = hr * 10 ** (-6.8346 * (t_o1 / t) ** 1.261 + 4.6151)
    fr_o = 24 + 4.04e4 * h * ((0.02 + h) / (0.391 + h))
    fr_n = (t / t_o) ** (-1 / 2) * (9 + 280 * h * math.exp(-4.170 * ((t / t_o) ** (-1 / 3) - 1)))
    z = 0.1068 * math.exp(-3352 / t) * (fr_n + f**2 / fr_n) ** -1
    y = (t / t_o) ** (-5 / 2) * (0.01275 * math.exp(-2239.1 / t) * (fr_o + f**2 / fr_o) ** -1 + z)
    return 10_000 * 8.686 * f**2 * (1.84e-11 * (t / t_o) ** (1 / 2) + y)


CASES: tuple[Case, ...] = (
    Case(
        key="bass",
        unit="dB",
        # 0.445 dB a kilometre, ten kilometres.
        expected=lambda: 0.445 * 10,
        measured=lambda: _figures(_BASS).lost_db[1],
        # The table is rounded to three digits and the formula lies 1.2 % under it here.
        tolerance=0.02,
        sources=(_HALF, _LAW),
        setting=_BASS,
    ),
    Case(
        key="hiss",
        unit="dB",
        expected=lambda: 29.4,
        measured=lambda: _figures(_HISS).lost_db[6],
        # As above, 0.9 % over it.
        tolerance=0.02,
        sources=(_HALF, _LAW),
        setting=_HISS,
    ),
    Case(
        key="dry",
        unit="dB",
        expected=lambda: 45.3,
        measured=lambda: _figures(_PARCHED).lost_db[5],
        # As above, 0.4 % over it.
        tolerance=0.01,
        sources=(_DRY, _LAW),
        setting=_PARCHED,
    ),
    Case(
        key="foghorn",
        unit="dB",
        expected=_foghorn_db,
        measured=lambda: _figures(_FOG).lost_db[2],
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_HORN, _AIR),
        setting=_FOG,
    ),
    Case(
        key="spread",
        unit="dB",
        # From 100 m to 20 km, two hundred times as far: 46.02 dB.
        expected=lambda: 20 * math.log10(200),
        measured=lambda: _figures(_FAR).spread_db,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_SPREAD,),
        setting=_FAR,
    ),
    Case(
        key="tenth",
        unit="km",
        # A tenth of the pressure is 20 dB; at 4.98 dB a kilometre that is 4.016 km.
        expected=lambda: 20 / 4.98,
        measured=lambda: _figures(_PAGE).reach_km[4],
        # The table's 4.98 is rounded: half of its last digit is 0.1 %.
        tolerance=0.002,
        sources=(_MOIST, _LAW),
        derived=True,
        setting=_PAGE,
    ),
)
