"""Seeing with the ears, checked: an echo back after 5 ms from 85 cm; the 17 m a search call's
pause leaves free; how far a loud bat hears a small moth, against field recordings from Panama;
how much a flying horseshoe bat lowers its call; a ball far larger than the wave; and the echo's
level at 2.5 m, worked by hand with the air's absorption after ISO 9613-1 (derived).

What is measured is the engine's
:func:`~staunlabor.domain.experiments.bat_echolocation.figures`, which the page shows through
its port (``simulate/bat.ts``, held to the engine by ``engine-cases.json``). The expected
values are the sources', worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bat_echolocation as engine

_CITE_WIKI = "Wikipedia, “Animal echolocation”, §“Pulse interval”, after W. Wilson and C. Moss (2004)"
_URL_WIKI = "https://en.wikipedia.org/wiki/Animal_echolocation"
_SURLYKKE = (
    "A. Surlykke and E. K. V. Kalko, “Echolocating bats cry out loud to detect their prey”, PLoS ONE 3, e2036 (2008), "
)
_URL_SURLYKKE = "https://doi.org/10.1371/journal.pone.0002036"

_NEAR = Source(
    cite=_CITE_WIKI,
    url=_URL_WIKI,
    quote="With a pulse interval of 5 ms (typical of a bat in the final moments of a capture attempt), the bat can "
    "only detect objects up to 85 cm away.",
)
_PAUSE = Source(
    cite=_CITE_WIKI,
    url=_URL_WIKI,
    quote="For example, a pulse interval of 100 ms (typical of a bat searching for insects) allows sound to travel in "
    "air roughly 34 meters so a bat can only detect objects as far away as 17 meters (the sound has to travel out and "
    "back).",
)
_RANGE = Source(
    cite=_SURLYKKE + "caption of Table 2; for Lasiurus ega (Tables 1 and 2) 32 kHz, 123.4 dB and 7 m",
    url=_URL_SURLYKKE,
    quote="Estimated bat echolocation detection distances in m for a mealworm (target strength – 40 dB), a small moth "
    "(−20 dB), and a large moth (−5 dB) using the estimated maximum source levels for the nine bat species with "
    "sufficient data.",
)
_EQUATION = Source(
    cite=_SURLYKKE + "Methods",
    url=_URL_SURLYKKE,
    quote="with SL: source level, TS: target strength, 2TL: two-way transmission loss from spherical spreading and "
    "atmospheric attenuation, and DT: detection threshold for the bat.",
)
_COMPENSATE = Source(
    cite="D. Schoeppler, K. Kost, H.-U. Schnitzler and A. Denzinger, “Transmitter and receiver of the low frequency "
    "horseshoe bat Rhinolophus paradoxolophus are functionally matched for fluttering target detection”, J. Comp. "
    "Physiol. A 209 (2023), Discussion; f_ref there is about 29.16 kHz",
    url="https://doi.org/10.1007/s00359-022-01571-0",
    quote="The maximum about 500–750 Hz just below the threshold minimum covers the frequency range of the emitted CF2 "
    "during flight, e.g., at flight speeds up to 3.8 m/s, the CF2 is 625 Hz below fref.",
)
_BALL = Source(
    cite="Wikipedia, “Target strength”, §“Formula”",
    url="https://en.wikipedia.org/wiki/Target_strength",
    quote="Target strength of a sphere with radius a, large compared to the wavelength, assuming reference distance 1 "
    "meter: σ = π · a² TS = 10 · log[σ/4π] dB = 10 · log[a²/4] dB",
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

_NEAR_SET = {"distance_m": 0.85, "speed_ms": 1.0, "pitch_khz": 45.0, "prey_mm": 10.0, "level_db": 120.0}
_PAUSE_SET = {"distance_m": 6.0, "speed_ms": 5.0, "pitch_khz": 45.0, "prey_mm": 10.0, "level_db": 120.0}
_RANGE_SET = {"distance_m": 6.0, "speed_ms": 5.0, "pitch_khz": 32.0, "prey_mm": 40.0, "level_db": 123.4}
_SHIFT_SET = {"distance_m": 2.0, "speed_ms": 3.8, "pitch_khz": 28.5, "prey_mm": 10.0, "level_db": 120.0}
_BALL_SET = {"distance_m": 2.0, "speed_ms": 5.0, "pitch_khz": 100.0, "prey_mm": 40.0, "level_db": 120.0}
_ECHO_SET = {"distance_m": 2.5, "speed_ms": 5.0, "pitch_khz": 100.0, "prey_mm": 40.0, "level_db": 130.0}


def _figures(setting: dict[str, float]) -> engine.EchoFigures:
    return engine.figures(engine.Hunt(**setting))


def _large_ball_db(diameter_m: float) -> float:
    """The source's 10·log(a²/4) a metre away, and 20 dB more at a tenth of a metre."""
    return 10 * math.log10((diameter_m / 2) ** 2 / 4) + 20


def _iso_db_per_m(f: float, celsius: float, hr: float) -> float:
    """ISO 9613-1 as Sengpiel writes it out, at sea level's 101.325 kPa."""
    t, t_o, t_o1 = celsius + 273.15, 293.15, 273.16
    h = hr * 10 ** (-6.8346 * (t_o1 / t) ** 1.261 + 4.6151)
    fr_o = 24 + 4.04e4 * h * ((0.02 + h) / (0.391 + h))
    fr_n = (t / t_o) ** (-1 / 2) * (9 + 280 * h * math.exp(-4.170 * ((t / t_o) ** (-1 / 3) - 1)))
    z = 0.1068 * math.exp(-3352 / t) * (fr_n + f**2 / fr_n) ** -1
    y = (t / t_o) ** (-5 / 2) * (0.01275 * math.exp(-2239.1 / t) * (fr_o + f**2 / fr_o) ** -1 + z)
    return 8.686 * f**2 * ((1.84e-11 * (t / t_o) ** (1 / 2)) + y)


def _echo_by_hand_db() -> float:
    """The call's level and the ball's, less twice the spreading from 0.1 to 2.5 m and twice the air's share."""
    spreading = 20 * math.log10(2.5 / 0.1)
    air = _iso_db_per_m(100_000.0, 15.0, 80.0) * (2.5 - 0.1)
    return 130.0 + _large_ball_db(0.04) - 2 * spreading - 2 * air


CASES: tuple[Case, ...] = (
    Case(
        key="near",
        unit="ms",
        expected=lambda: 5.0,
        measured=lambda: _figures(_NEAR_SET).delay_ms,
        # The source's bat stands still; the slowest here flies 1 m/s towards the echo: 0.3 % sooner.
        # Its 85 cm are rounded to the centimetre, 0.6 %.
        tolerance=0.01,
        sources=(_NEAR,),
        setting=_NEAR_SET,
    ),
    Case(
        key="pause",
        unit="m",
        expected=lambda: 17.0,
        measured=lambda: _figures(_PAUSE_SET).clear_m,
        # "roughly 34 meters": rounded to the metre, half of one is 1.5 %.
        tolerance=0.015,
        sources=(_PAUSE,),
        setting=_PAUSE_SET,
    ),
    Case(
        key="range",
        unit="m",
        expected=lambda: 7.0,
        measured=lambda: _figures(_RANGE_SET).range_m,
        # Rounded to the metre there, and for a tropical night of 28 °C at 100 % humidity, whose
        # air swallows a third less at this pitch: a metre in seven.
        tolerance=1 / 7,
        sources=(_RANGE, _EQUATION),
        setting=_RANGE_SET,
    ),
    Case(
        key="shift",
        unit="kHz",
        expected=lambda: 0.625,
        measured=lambda: _figures(_SHIFT_SET).shift_khz,
        # The speed to a tenth of a metre a second (1.3 %), the threshold's pitch not to better than
        # the 30 to 90 Hz by which the source sees it vary.
        tolerance=0.05,
        sources=(_COMPENSATE,),
        setting=_SHIFT_SET,
    ),
    Case(
        key="ball",
        unit="dB",
        expected=lambda: _large_ball_db(0.04),
        measured=lambda: _figures(_BALL_SET).strength_db,
        # The ball is ten waves long: the joint to the long waves takes less than a millionth.
        tolerance=1e-5,
        sources=(_BALL,),
        derived=True,
        setting=_BALL_SET,
    ),
    Case(
        key="echo",
        unit="dB",
        expected=_echo_by_hand_db,
        measured=lambda: _figures(_ECHO_SET).echo_db,
        tolerance=1e-5,
        sources=(_EQUATION, _AIR),
        derived=True,
        setting=_ECHO_SET,
    ),
)
