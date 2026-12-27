"""The warm water that sloshes back, checked: how long its echo is away, how long a
swing takes without weather and how high it goes, where a sea with a weak echo comes
to rest, another way of stepping the same rule, and the rhythm of the real one.

The rule and its numbers stand in I. Boutle, R. H. S. Taylor and R. A. Römer, "El Niño
and the Delayed Action Oscillator" (arXiv:physics/0603083), read as a PDF on 2026-12-25;
M. J. Suarez and P. S. Schopf's paper of 1988 was read in its abstract only.

Two of the cases are no tests of the ocean: the height of 2 °C is what the paper's
``b`` was chosen for, and its ``α`` and ``δ`` were picked where the rhythm fits. They
hold this engine to the paper. The last one holds it to the events counted.

The page draws the browser port (``simulate/elnino.ts``), held to this engine; what is
measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import enso_oscillator as engine

_PAPER = "I. Boutle, R. H. S. Taylor, R. A. Römer, “El Niño and the Delayed Action Oscillator”, arXiv:physics/0603083"
_URL = "https://arxiv.org/abs/physics/0603083"

_DELAY = Source(
    cite=f"{_PAPER}, §III.E",
    url=_URL,
    quote="a delay of 262 days for the Rossby propagation to the western boundary, and a further 87 days for the return "
    "of the Kelvin waves, a total delay of ∆ = 349 days.",
)
_PERIOD = Source(
    cite=f"{_PAPER}, §III.E",
    url=_URL,
    quote="we find e.g. for α = 0.7, δ = 3 a period τ′ = 11.1 which corresponds to a true DAO period of "
    "τ = τ′/k = 3.5 years.",
)
_SCALES = Source(
    cite=f"{_PAPER}, §IV.A",
    url=_URL,
    quote="Choosing α = 0.7, δ = 3 as the standard ENSO-DAO model for the next few sections allows us to calculate "
    "k = 3.14/years, b = 1.09 °C−2/years",
)
_HEIGHT = Source(
    cite=f"{_PAPER}, §IV.A",
    url=_URL,
    quote="In order to estimate b we shall take T′/T as the ratio of their respective maxima/minima. Figure 1 shows the "
    "maximum anomaly is on average 2 °C",
)
_FIXED = Source(
    cite=f"{_PAPER}, §III.C",
    url=_URL,
    quote="the fixed point solutions are T̄ = 0, ±√(1 − α). […] for α < 0.5 the fixed point is always stable and "
    "attracting, regardless of the initial conditions.",
)
_RULE = Source(
    cite=f"{_PAPER}, eq. (2)",
    url=_URL,
    quote="dT′/dt′ = T′ − (T′)³ − αT′(t′ − δ), where we have scaled time by t′ = kt and temperature by T′ = √(b/k) T.",
)
_OBSERVED = Source(
    cite=f"{_PAPER}, §II",
    url=_URL,
    quote="Since 1899, there have been 29 recorded El Niño events, giving an average period for ENSO of 3.7 years [14].",
)

#: The paper's numbers by hand, not the engine's.
_K, _B, _ALPHA = 3.14, 1.09, 0.7


def _stepped_c() -> float:
    """The height of the swings with the western shore 16 000 km away, by the rule without units in
    Runge and Kutta's steps of 1/400 of the echo's time, the past read as a parabola's middle."""
    delta = _K * 16e6 * (1 / 0.47 + 1 / 1.4) / 86400 / 365.24
    n = 400
    h = delta / n
    temps = [0.3] * (n + 1)

    def rate(x: float, late: float) -> float:
        return x - x**3 - _ALPHA * late

    for _ in range(60 * n):
        now = temps[-1]
        before, first, last = temps[-n - 2 if len(temps) > n + 1 else 0], temps[-n - 1], temps[-n]
        middle = (6 * first + 3 * last - before) / 8
        a = rate(now, first)
        b = rate(now + h * a / 2, middle)
        c = rate(now + h * b / 2, middle)
        d = rate(now + h * c, last)
        temps.append(now + h * (a + 2 * b + 2 * c + d) / 6)
    return max(temps[-20 * n :]) * math.sqrt(_K / _B)


def _setting(**changes: float) -> dict[str, float | str]:
    return {**asdict(engine.Sea()), **changes}


CASES: tuple[Case, ...] = (
    Case(
        key="delay",
        unit="d",
        expected=lambda: 349.0,
        measured=lambda: engine.figures(engine.Sea()).delay_days,
        # The source gives whole days, and rounds both ways.
        tolerance=2e-3,
        sources=(_DELAY,),
        setting=_setting(),
    ),
    Case(
        key="period",
        unit="a",
        expected=lambda: 11.1 / _K,
        measured=lambda: engine.figures(engine.Sea(weather=0.0)).mean_years or 0.0,
        # The source gives three digits, from a Fourier transform over 600 years.
        tolerance=1e-2,
        sources=(_PERIOD, _SCALES),
        setting=_setting(weather=0.0),
    ),
    Case(
        key="height",
        unit="°C",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Sea(weather=0.0)).highest_c,
        # The source's b has three digits.
        tolerance=1e-3,
        sources=(_HEIGHT, _SCALES),
        setting=_setting(weather=0.0),
    ),
    Case(
        key="rests",
        unit="°C",
        expected=lambda: math.sqrt((1 - 0.3) * _K / _B),
        measured=lambda: engine.figures(engine.Sea(echo=0.3, weather=0.0)).highest_c,
        tolerance=1e-6,
        sources=(_FIXED, _RULE),
        setting=_setting(echo=0.3, weather=0.0),
        derived=True,
    ),
    Case(
        key="stepped",
        unit="°C",
        expected=_stepped_c,
        measured=lambda: engine.figures(engine.Sea(shore_km=16000.0, weather=0.0)).highest_c,
        # Both ways' steps have an error of their own.
        tolerance=1e-4,
        sources=(_RULE, _SCALES),
        setting=_setting(shore_km=16000.0, weather=0.0),
    ),
    Case(
        key="observed",
        unit="a",
        expected=lambda: 3.7,
        measured=lambda: engine.figures(engine.Sea()).mean_years or 0.0,
        # 29 events and another way of counting; the model's α and δ were picked where the rhythm fits.
        tolerance=0.05,
        sources=(_OBSERVED,),
        setting=_setting(),
    ),
)
