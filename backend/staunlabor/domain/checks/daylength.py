"""The wind and the day's length, checked: the day of an ordinary year over one with the air at rest, against Rosen and
Salstein's ``1.68·10⁻²⁹·M``; the wind for a millisecond, against Wikipedia's 2.7 m/s; the shortest day's place in the
year, from Wikipedia's two waves (derived); a year without wind on the clock and a day of it at the equator (both
derived); and how far the earth's clock swings over the year, against the formula for UT2 of the U.S. Naval
Observatory.

What is measured is the engine's :func:`figures`. The expected values are the sources' numbers worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import earth_spin as engine

_URL_WAVES = "https://en.wikipedia.org/wiki/Day_length_fluctuations"

_SHELL = Source(
    cite="R. D. Rosen, D. A. Salstein, Variations in Atmospheric Angular Momentum and the Length of Day, "
    "NASA CR-170502 (1983), §4, eqs. 2 to 4",
    url="https://ntrs.nasa.gov/citations/19830014610",
    quote="we have set I = I_shell = 7.04 x 10^37 kg m^2. … Δl.o.d. ≃ l.o.d./(ωI) ΔM = 1.68 x 10^-29 ΔM … the mean "
    "value of M during 1976-80 was ~1.4 x 10^26 kg m^2 s^-1, we may infer from (4) that were this amount to be "
    "transferred entirely to the earth's shell the l.o.d. would change by 2.3 ms.",
)
_WIND = Source(
    cite="Wikipedia, “Day length fluctuations”, §Exchange of angular momentum",
    url=_URL_WAVES,
    quote="one may consider the total atmosphere to rotate rigidly with velocity u (in m/s) without surface friction. "
    "Then this value is related to the corresponding change of the length of day Δτ (in milliseconds) as u≈2.7Δτ.",
)
_WAVES = Source(
    cite="Wikipedia, “Day length fluctuations”, §Observations",
    url=_URL_WAVES,
    quote="one recognizes an annual period of LOD with an amplitude of 0.34 milliseconds, maximizing on February 3, "
    "and a semiannual period with an amplitude of 0.29 milliseconds, maximizing on May 8",
)
_GROUND = Source(
    cite="Wikipedia, “Earth's rotation”",
    url="https://en.wikipedia.org/wiki/Earth%27s_rotation",
    quote="Earth's rotational speed is about 1,674.7 km/h (1,040.6 mph; 465.2 m/s; 1,526.2 ft/s) at the equator",
)
_UT2 = Source(
    cite="U.S. Naval Observatory, IERS Bulletin A, general information",
    url="https://maia.usno.navy.mil/ser7/ser7.dat",
    quote="UT2-UT1 = 0.022 sin(2*pi*T) - 0.012 cos(2*pi*T) - 0.006 sin(4*pi*T) + 0.007 cos(4*pi*T) where "
    "pi = 3.14159265... and T is the date in Besselian years.",
)

#: Rosen and Salstein's equation 4 and mean, by hand: 1.68·10⁻²⁹ s · 1.4·10²⁶ = 2.352 ms.
_MEAN_MS = 1.68e-29 * 1.4e26 * 1000
#: Their coefficient is rounded to three digits, the engine's is worked out: 1.683, 0.2 % more.
_ROUNDED = 3e-3


def _august_ms() -> float:
    """The two waves on 7 August, the 219th day: 185 days after 3 February, 91 after 8 May."""
    yearly = 0.34 * math.cos(2 * math.pi * 185 / 365)
    return yearly + 0.29 * math.cos(4 * math.pi * 91 / 365)


def _ut2_swing_ms() -> float:
    """From the earth's clock most behind to most ahead, by the formula for UT2, day by day."""
    late = []
    for day in range(365):
        a = 2 * math.pi * day / 365
        late.append(22 * math.sin(a) - 12 * math.cos(a) - 6 * math.sin(2 * a) + 7 * math.cos(2 * a))
    return max(late) - min(late)


def _swing_ms() -> float:
    late = [engine.figures(engine.Setup(day=float(day))).clock_ms for day in range(1, 366)]
    return max(late) - min(late)


def _wind_a_ms() -> float:
    shown = engine.figures(engine.Setup(day=34.0))
    return shown.wind_m_s / shown.day_ms


def _setting(day: float = 1.0, strength: float = 1.0) -> dict[str, float | str]:
    return {"day": day, "strength": strength}


CASES: tuple[Case, ...] = (
    Case(
        key="mean",
        unit="ms",
        # 1.68e-29 s · 1.4e26 = 2.352 ms; the source writes 2.3.
        expected=lambda: _MEAN_MS,
        measured=lambda: engine.figures(engine.Setup()).mean_ms,
        tolerance=_ROUNDED,
        sources=(_SHELL,),
        setting=_setting(),
    ),
    Case(
        key="wind",
        unit="m/s",
        expected=lambda: 2.7,
        measured=_wind_a_ms,
        # The source gives two digits; the engine has 2.717.
        tolerance=0.01,
        sources=(_WIND,),
        setting=_setting(day=34.0),
    ),
    Case(
        key="august",
        unit="ms",
        # 0.34 · cos(2π·185/365) + 0.29 · cos(4π·91/365) = -0.6297.
        expected=_august_ms,
        measured=lambda: engine.figures(engine.Setup(day=219.0)).longer_ms,
        # The same two waves by another hand.
        tolerance=1e-9,
        sources=(_WAVES,),
        derived=True,
        setting=_setting(day=219.0),
    ),
    Case(
        key="calm",
        unit="ms",
        # 364 days, each 2.352 ms shorter: 856 ms ahead.
        expected=lambda: -364 * _MEAN_MS,
        measured=lambda: engine.figures(engine.Setup(day=365.0, strength=0.0)).clock_ms,
        tolerance=_ROUNDED,
        sources=(_SHELL,),
        derived=True,
        setting=_setting(day=365.0, strength=0.0),
    ),
    Case(
        key="ground",
        unit="m",
        # 465.2 m/s · 2.352 ms = 1.094 m.
        expected=lambda: -465.2 * _MEAN_MS / 1000,
        measured=lambda: engine.figures(engine.Setup(strength=0.0)).behind_m,
        tolerance=_ROUNDED,
        sources=(_SHELL, _GROUND),
        derived=True,
        setting=_setting(strength=0.0),
    ),
    Case(
        key="clock",
        unit="ms",
        # 59.5 ms from most behind to most ahead.
        expected=_ut2_swing_ms,
        measured=_swing_ms,
        # Two descriptions of the season from different years of measuring: 48.8 against 59.5 ms, 18 % less.
        tolerance=0.2,
        sources=(_UT2, _WAVES),
        setting=_setting(day=156.0),
    ),
)
