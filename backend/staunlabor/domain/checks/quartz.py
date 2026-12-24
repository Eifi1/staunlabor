"""The tuning fork in the watch, checked: fifteen halvings of 32,768 swings against
Wikipedia's one pulse a second; a measured quartz fork's reckoned 36,293 Hz against the
paper's; the data sheet's worked example at 45 °C; Wikipedia's 110 s a year for ten
degrees; and, derived, what 5 °C takes in thirty days and a tine a thousandth of a
millimetre too long in a day.

The expected values are the sources' formulas or figures worked by hand, never the
engine's. There is no time loop: what is measured is the engine's :func:`figures`, the
numbers the page shows; the page draws the port (``simulate/quartz.ts``), held to the
engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quartz_watch as engine

_URL_CLOCK = "https://en.wikipedia.org/wiki/Quartz_clock"
_URL_CTS = "https://www.ctscorp.com/Files/DataSheets/Passives/FCP/Crystals/crystals-TF32-datasheet.pdf"
_CITE_CTS = "CTS Corporation, “TF32 Series Tuning Fork Crystal”, data sheet 008-0354-0 Rev. I (2017), p. 2"
_CITE_FORK = (
    "R. Blaauwgeers et al., “Quartz Tuning Fork: Thermometer, Pressure- and Viscometer for Helium Liquids”, "
    "J. Low Temp. Phys. 146, 537 (2007), §2.1, in the arXiv copy"
)
_URL_FORK = "https://arxiv.org/abs/cond-mat/0608385"

_CHAIN = Source(
    cite="Wikipedia, “Quartz clock”, §Explanation",
    url=_URL_CLOCK,
    quote="The output from that is fed into a second flip-flop, and so on through a chain of 15 flip-flops, each of "
    "which acts as an effective power of 2 frequency divider by dividing the frequency of the input signal by 2. The "
    "result is a 15-bit binary digital counter driven by the frequency that will overflow once per second, creating a "
    "digital pulse once per second.",
)
_BEAM = Source(
    cite="Wikipedia, “Quartz clock”, §Mechanism",
    url=_URL_CLOCK,
    quote="The basic formula for calculating the fundamental frequency f of vibration of a cantilever as a function of "
    "its dimensions (quadratic cross-section) is f = (1.875104²/2π)·(a/l²)·√(E/(12ρ)), where 1.875104 (rounded) is the "
    "smallest positive solution of the equation cos(x) cosh(x) = −1; l is the length of the cantilever; a is its "
    "thickness along the direction of motion; E is its Young's modulus; and ρ is its density.",
)
_FORK = Source(
    cite=_CITE_FORK,
    url=_URL_FORK,
    quote="We use forks with L = 3.12 mm, W = 0.352 mm, T = 0.402 mm, and D = 1.0 mm. For this geometry we find "
    "k = 1.48 · 10⁴ N/m and m_vac = 2.85 · 10⁻⁷ kg. This gives f0 = ω0/2π = 36293 Hz, which is 11% larger than the "
    "manufactured value of 32768 Hz at room temperature.",
)
_QUARTZ = Source(
    cite=_CITE_FORK,
    url=_URL_FORK,
    quote="Taking the known elasticity modulus E of quartz, E = 7.87 · 10¹⁰ N/m², the spring constant is given by "
    "k = (E/4) W (T/L)³ and the effective mass of one leg in vacuum is m_vac = 0.24267 ρ_q L W T, where we use for the "
    "density ρ_q = 2659 kg/m³, the density of quartz (neglecting the electrodes on the legs).",
)
_EXAMPLE = Source(
    cite=_CITE_CTS,
    url=_URL_CTS,
    quote="Ex. Find frequency stability at TA = +45°C: Δf = -0.034[45-25]², Δf = -0.034[20]², Δf = -13.6ppm",
)
_PARABOLA = Source(
    cite=_CITE_CTS,
    url=_URL_CTS,
    quote="Frequency Stability [Δf] at a given temperature, Δf = ß[TA -TM ]² … ß = Parabolic Coefficient, TA = Ambient "
    "Temperature, TM = Turnover Temperature … Turnover Temperature TM: MIN +20, TYP +25, MAX +30 °C … Parabolic "
    "Coefficient ß: -0.034 ±0.006 ppm/°C²",
)
_YEAR = Source(
    cite="Wikipedia, “Quartz clock”, §Temperature and frequency variation",
    url=_URL_CLOCK,
    quote="If, instead, the crystal experiences a ±10 °C temperature deviation, then the rate change will be "
    "(±10)² × −0.035 ppm = −3.5 ppm, which is equivalent to −110 seconds per year.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_E = 7.87e10
_RHO = 2659.0
_L, _W, _T = 3.12e-3, 0.352e-3, 0.402e-3
_DAY_S = 24 * 3600


def _pace() -> float:
    """``f·l²/a`` from the source's formula."""
    return 1.875104**2 / (2 * math.pi) * math.sqrt(_E / (12 * _RHO))


#: The length the source's formula asks for at 32,768 Hz: 3.284 mm.
_LENGTH_M = math.sqrt(_pace() * _T / 32768)
_MICRON_M = 1e-6
_PAGE = engine.Watch()


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's trimmed fork at 25 °C, fifteen halvings, and what the case changes."""
    out: dict[str, float | str] = {
        "length_m": engine.trimmed_length_m(),
        "thickness_m": _T,
        "temperature_c": 25.0,
        "stages": 15.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="chain",
        unit="1/s",
        # 32768 halved fifteen times: 16384, 8192, … 2, 1.
        expected=lambda: 32768 / 2**15,
        measured=lambda: engine.figures(_PAGE).steps_hz,
        # The page's length is a square root: rounding only.
        tolerance=1e-12,
        sources=(_CHAIN,),
        setting=_setting(),
    ),
    Case(
        key="real_fork",
        unit="Hz",
        # √(k/m)/2π with k = (E/4)·W·(T/L)³ and m = 0.24267·ρ·L·W·T: 36,293 Hz as printed.
        expected=lambda: 36_293.0,
        measured=lambda: engine.figures(engine.Watch(length_m=_L, thickness_m=_T)).hz,
        # The source prints whole hertz.
        tolerance=2e-5,
        sources=(_FORK, _QUARTZ, _BEAM),
        setting=_setting(length_m=_L),
    ),
    Case(
        key="example",
        unit="ppm",
        # −0.034 · 20² = −13.6.
        expected=lambda: -13.6,
        measured=lambda: engine.figures(engine.Watch(temperature_c=45.0)).shift_ppm,
        tolerance=1e-12,
        sources=(_EXAMPLE, _PARABOLA),
        setting=_setting(temperature_c=45.0),
    ),
    Case(
        key="year",
        unit="s",
        # The source's −110 s a year at ±10 °C, with −0.035 for the data sheet's −0.034.
        expected=lambda: -110.0,
        measured=lambda: engine.figures(engine.Watch(temperature_c=35.0)).gain_year_s,
        # 0.034 for 0.035 is 3 %; the source rounds 110.4.
        tolerance=0.03,
        sources=(_YEAR, _PARABOLA),
        setting=_setting(temperature_c=35.0),
    ),
    Case(
        key="cold_month",
        unit="s",
        # −0.034·10⁻⁶ · 20² · 30 · 86400 s = −35.25 s.
        expected=lambda: -0.034e-6 * (25 - 5) ** 2 * 30 * _DAY_S,
        measured=lambda: engine.figures(engine.Watch(temperature_c=5.0)).gain_month_s,
        # A small difference of large numbers: rounding only.
        tolerance=1e-8,
        sources=(_PARABOLA,),
        derived=True,
        setting=_setting(temperature_c=5.0),
    ),
    Case(
        key="micron",
        unit="s",
        # f ∝ 1/l²: ((l/(l + 1 µm))² − 1) · 86400 s = −52.6 s.
        expected=lambda: ((_LENGTH_M / (_LENGTH_M + _MICRON_M)) ** 2 - 1) * _DAY_S,
        measured=lambda: engine.figures(engine.Watch(length_m=_PAGE.length_m + _MICRON_M)).gain_day_s,
        tolerance=1e-8,
        sources=(_BEAM, _QUARTZ),
        derived=True,
        setting=_setting(length_m=engine.trimmed_length_m() + _MICRON_M),
    ),
)
