"""The wheel in the wind, checked: Betz's 16/27 and the two thirds of the air it lets through, eight
times the power in twice the wind, the NREL 5-MW reference turbine at 8 m/s and its rated wind,
and a year of Rayleigh's winds against the integral in closed form.

The expected values are the sources' numbers or their formulas worked by hand, never the engine's.
The reference turbine's two are of a simple rule (one share of the wind until the generator is
full) against the report's simulated curve, so they are allowed one per cent.

There is no time loop to check: the page draws the browser port (``simulate/windturbine.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import betz_limit as engine

_BETZ_URL = "https://en.wikipedia.org/wiki/Betz%27s_law"
_NREL_URL = "https://www.osti.gov/servlets/purl/947422"
_NREL = "J. Jonkman et al., Definition of a 5-MW Reference Wind Turbine for Offshore System Development (NREL, 2009)"

_LIMIT = Source(
    cite="Wikipedia, “Betz's law”",
    url=_BETZ_URL,
    quote="According to Betz's law, no wind turbine of any mechanism can capture more than 16/27 (59.3%) of the "
    "kinetic energy in wind.",
)
_THIRDS = Source(
    cite="Wikipedia, “Betz's law”, §Understanding the Betz results",
    url=_BETZ_URL,
    quote="Since A1 = 2/3 S at the Betz limit, the rotor extracts 8/9 of 2/3, or 16/27, of the incoming kinetic energy.",
)
_EIGHT = Source(
    cite="Wikipedia, “Betz's law”, §Betz's law and coefficient of performance",
    url=_BETZ_URL,
    quote="The power in the wind increases by a factor of 8 from 12.5 to 25 m/s",
)
_TABLE = Source(
    cite="NREL, FLORIS, turbine_library/nrel_5MW.yaml (power_thrust_table)",
    url="https://raw.githubusercontent.com/NREL/floris/main/floris/turbine_library/nrel_5MW.yaml",
    quote="NREL 5MW reference wind turbine. … wind_speed: … 8.0 … power: … 1771.1659528893977",
)
_SHARE = Source(
    cite=f"{_NREL}, §7.2",
    url=_NREL_URL,
    quote="we found that the peak power coefficient of 0.482 occurred at a tip-speed ratio of 7.55 … With the rated "
    "generator speed of 1173.7 rpm, rated electric power of 5 MW, and a generator efficiency of 94.4%, the rated "
    "mechanical power is 5.296610 MW",
)
_RATED = Source(
    cite=f"{_NREL}, Table 1-1",
    url=_NREL_URL,
    quote="Rotor, Hub Diameter 126 m, 3 m … Cut-In, Rated, Cut-Out Wind Speed 3 m/s, 11.4 m/s, 25 m/s",
)
_RAYLEIGH = Source(
    cite="Wikipedia, “Wind power”, §Wind energy resources",
    url="https://en.wikipedia.org/wiki/Wind_power",
    quote="The Weibull factor is often close to 2 and therefore a Rayleigh distribution can be used as a less "
    "accurate, but simpler model.",
)

_BEST = engine.Wheel(rest=1 / 3)
_STORM = engine.Wheel(wind_m_s=25.0)
_EIGHT_M_S = engine.Wheel()
_FULL = engine.Wheel(wind_m_s=11.4)


def _setting(w: engine.Wheel) -> dict[str, float | str]:
    return {key: float(value) for key, value in asdict(w).items()}


def _year_by_hand() -> float:
    """The integral in closed form. With ``s = π/4·(v/6)²`` the winds up to the full generator add up
    to a difference of incomplete gamma functions ``γ(5/2, s)``, the stronger ones to one of exponentials."""

    def gamma(s: float) -> float:
        return 0.75 * math.sqrt(math.pi) * math.erf(math.sqrt(s)) - math.exp(-s) * (s**1.5 + 1.5 * math.sqrt(s))

    mean = 6.0
    circle = math.pi * 126.0**2 / 4
    full = (5e6 / (0.482 * 0.944 * 0.5 * 1.225 * circle)) ** (1 / 3)
    first, last, off = (math.pi / 4 * (v / mean) ** 2 for v in (3.0, full, 25.0))
    rising = (2 * mean / (math.sqrt(math.pi) * full)) ** 3 * (gamma(last) - gamma(first))
    return rising + math.exp(-last) - math.exp(-off)


CASES: tuple[Case, ...] = (
    Case(
        key="betz",
        unit="",
        # 16/27 = 0.59259.
        expected=lambda: 16 / 27,
        measured=lambda: engine.figures(_BEST).caught_share,
        tolerance=1e-12,
        sources=(_LIMIT,),
        setting=_setting(_BEST),
    ),
    Case(
        key="two_thirds",
        unit="m",
        # A circle of 126 m, two thirds of its area: 126 · √(2/3) = 102.88 m across.
        expected=lambda: 126 * math.sqrt(2 / 3),
        measured=lambda: engine.figures(_BEST).ahead_m,
        tolerance=1e-12,
        sources=(_THIRDS,),
        setting=_setting(_BEST),
    ),
    Case(
        key="eightfold",
        unit="",
        expected=lambda: 8.0,
        measured=lambda: engine.figures(_STORM).wind_kw / engine.figures(engine.Wheel(wind_m_s=12.5)).wind_kw,
        tolerance=1e-12,
        sources=(_EIGHT,),
        setting=_setting(_STORM),
    ),
    Case(
        key="table",
        unit="kW",
        # The table's own entry at 8 m/s; the page's rule gives 1779 kW, 0.5 % more.
        expected=lambda: 1771.1659528893977,
        measured=lambda: engine.figures(_EIGHT_M_S).machine_kw,
        tolerance=1e-2,
        sources=(_TABLE, _SHARE),
        setting=_setting(_EIGHT_M_S),
    ),
    Case(
        key="rated",
        unit="m/s",
        # The report's rated wind; near it the real control gives a little less than the best share.
        expected=lambda: 11.4,
        measured=lambda: engine.figures(_FULL).rated_m_s,
        tolerance=1e-2,
        sources=(_RATED, _SHARE),
        setting=_setting(_FULL),
    ),
    Case(
        key="year",
        unit="",
        # 0.24671, by the incomplete gamma function instead of Simpson's sum.
        expected=_year_by_hand,
        measured=lambda: engine.figures(_EIGHT_M_S).capacity,
        tolerance=1e-6,
        sources=(_RAYLEIGH, _RATED),
        setting=_setting(_EIGHT_M_S),
        derived=True,
    ),
)
