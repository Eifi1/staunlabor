"""Fifty weathers for tomorrow, checked: how long an error takes to double in the toy
atmosphere and in one driven harder, how widely its weather spreads, the balance its
energy keeps, how fifty runs make a probability, and whether 70 % means 70 %.

The model and its numbers stand in E. N. Lorenz and K. A. Emanuel, "Optimal Sites for
Supplementary Weather Observations: Simulation with a Small Model", *J. Atmos. Sci.* 55, 399
(1998), read as a PDF on 2026-12-25; the reliability in ECMWF's fact sheet on ensembles.

They hold this engine to the paper and the page's forecasts to what a probability means; none
of them is a test of the real atmosphere.

The page draws the browser port (``simulate/forecast.ts``), held to this engine; what is
measured here is the engine's :func:`climate`, :func:`figures` and :func:`told`.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ensemble_forecast as engine

_PAPER = (
    "E. N. Lorenz, K. A. Emanuel, “Optimal Sites for Supplementary Weather Observations: Simulation with a Small "
    "Model”, J. Atmos. Sci. 55, 399 (1998)"
)
_URL = "https://texmex.mit.edu/ftp/ftp/pub/emanuel/PAPERS/lorenz98.pdf"

_DOUBLING = Source(
    cite=f"{_PAPER}, section 3",
    url=_URL,
    quote="The leading Lyapunov exponent corresponds to a doubling time of 0.42 units, or 2.1 days, a value close to "
    "one that seems to prevail in some large atmospheric models",
)
_HARDER = Source(
    cite=f"{_PAPER}, section 3",
    url=_URL,
    quote="Increasing F to 10.0 has little effect on the qualitative appearance of curves like those in Figs. 1–4. "
    "Quantitatively, the doubling time is decreased to 1.5 days",
)
_USUAL = Source(
    cite=f"{_PAPER}, section 3",
    url=_URL,
    quote="Extended integrations indicate that X̄ = 2.3 and σ = 3.6, values well within the theoretical bounds.",
)
_BALANCE = Source(
    cite=f"{_PAPER}, section 2, eqs. 2 and 3",
    url=_URL,
    quote="it follows from multiplying (1) by X_j and averaging that (X²)‾ = F X̄, (2) whence (X²)‾ − X̄² = X̄ (F − X̄). (3) "
    "Since the variance σ² = (X²)‾ − X̄² of X is nonnegative",
)
_SHARE = Source(
    cite="Wikipedia, “Ensemble forecasting”",
    url="https://en.wikipedia.org/wiki/Ensemble_forecasting",
    quote="if 30 of 50 members indicated greater than 1 cm rainfall during the next 24 h, the probability of "
    "exceeding 1 cm could be estimated to be 60%.",
)
_RELIABLE = Source(
    cite="ECMWF, “Fact Sheet: Ensemble weather forecasting” (2020)",
    url="https://www.ecmwf.int/sites/default/files/medialibrary/2017-03/ecmwf-fact-sheet-ensemble-forecasting.pdf",
    quote="If a reliable forecast says that there is a 70% chance of top temperatures rising above a certain threshold, "
    "then in 70% of cases when such a forecast is made temperatures will indeed rise above that threshold.",
)

_PAGE = engine.Outlook()
_HARD = 10.0
#: The weather and the day on which exactly thirty of the fifty say rain.
_THIRTY = engine.Outlook(seed=12)
_THIRTY_DAY = 9.0
#: Of the ten groups of forecasts the one that said 70 to under 80 %.
_SEVENTY = 7


def _setting(day: float, **changes: float) -> dict[str, float | str]:
    return {**asdict(_PAGE), "day": day, **changes}


def _doubling(drive: float) -> float:
    return engine.climate(drive).doubling_days or math.inf


def _balanced() -> float:
    mean = engine.climate(_HARD).mean
    return math.sqrt(mean * (_HARD - mean))


CASES: tuple[Case, ...] = (
    Case(
        key="doubling",
        unit="d",
        expected=lambda: 2.1,
        measured=lambda: _doubling(_PAGE.drive),
        # The source gives two digits; an average over 1000 days is good to a few per cent.
        tolerance=0.05,
        sources=(_DOUBLING,),
        setting=_setting(1.0),
    ),
    Case(
        key="harder",
        unit="d",
        expected=lambda: 1.5,
        measured=lambda: _doubling(_HARD),
        tolerance=0.05,
        sources=(_HARDER,),
        setting=_setting(1.0, drive=_HARD),
    ),
    Case(
        key="usual",
        unit="",
        expected=lambda: 3.6,
        measured=lambda: engine.climate(_PAGE.drive).spread,
        # The source gives two digits.
        tolerance=0.02,
        sources=(_USUAL,),
        setting=_setting(15.0),
    ),
    Case(
        key="balance",
        unit="",
        expected=_balanced,
        measured=lambda: engine.climate(_HARD).spread,
        # Exact only over an endless time: after 1000 days the energy at the end is not that at the start.
        tolerance=2e-3,
        sources=(_BALANCE,),
        setting=_setting(15.0, drive=_HARD),
        derived=True,
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 60.0,
        measured=lambda: engine.figures(_THIRTY, engine.ensemble(_THIRTY), _THIRTY_DAY).wet_percent,
        tolerance=1e-9,
        sources=(_SHARE,),
        setting=_setting(_THIRTY_DAY, seed=_THIRTY.seed),
    ),
    Case(
        key="seventy",
        unit="%",
        expected=lambda: engine.told()[_SEVENTY].said_percent,
        measured=lambda: engine.told()[_SEVENTY].came_percent,
        # Some hundred forecasts, neighbouring places among them: a share counted from so few scatters.
        tolerance=0.15,
        sources=(_RELIABLE,),
        setting=_setting(8.75),
        # The source gives the rule, not a value: both shares are counted in the model.
        derived=True,
    ),
)
