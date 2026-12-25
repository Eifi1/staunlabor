"""Candles that flicker in time, checked: the least number of candles whose flame flickers against Chen and others' three;
how often three candles pulse against Gergely and others' 10.19 Hz; a single candle's still flame against the point where
the model's two equations stand still, found by halving (derived); two bundles together below
Gergely and others' leap, and in turn further off against Manoj and others' 180 degrees; and the distance of the leap against Gergely and others' 3 to 4 cm.

The model's numbers were chosen by its authors to fit two bundles of six candles, so the leap is no prediction; the least
number of candles and the frequency of three were not fitted by them. What is measured is the engine's reading of a run, as
the page shows it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import candle_oscillator as engine

_GERGELY = "A. Gergely, B. Sándor, C. Paizs, R. Tötös, Z. Néda, “Flickering candle flames and their collective behavior” (2022)"
_GERGELY_URL = "https://arxiv.org/abs/2207.02019"
_MANOJ = (
    "K. Manoj, S. A. Pawar, R. I. Sujith, “Experimental Evidence of Amplitude Death and Phase-Flip Bifurcation between "
    "In-Phase and Anti-Phase Synchronization”, Scientific Reports 8, 11626 (2018)"
)
_MANOJ_URL = "https://doi.org/10.1038/s41598-018-30026-3"

_LEAST = Source(
    cite="T. Chen, X. Guo, J. Jia, J. Xiao, “Frequency and Phase Characteristics of Candle Flame Oscillation”, "
    "Scientific Reports 9, 342 (2019)",
    url="https://doi.org/10.1038/s41598-018-36754-w",
    quote="When the number is less than 3, the flames remain stable yet non-periodic. When the number is equal to or "
    "greater than 3, oscillation appears and the frequency monotonically decreases as the number increases.",
)
_THREE = Source(
    cite=f"{_GERGELY}, table 1 (200 l/h: mean 10,19, σ 0,29)",
    url=_GERGELY_URL,
    quote="Influence of the incoming flow rate on the oscillation frequency inside the tube. Results for a bundle with "
    "three candles in triangular arrangement and 21% oxygen concentration.",
)
_MODEL = Source(
    cite=f"{_GERGELY}, eq. (7)",
    url=_GERGELY_URL,
    quote="these new coupled dynamical equations allow for either a limit-cycle or a fix point. … In the violet region "
    "there is no limit-cycle, suggesting a stable flame.",
)
_TOGETHER = Source(
    cite=f"{_GERGELY}, abstract and on figure 9 (bundles of 3 and of 6 candles)",
    url=_GERGELY_URL,
    # Not Manoj and others: their bundles of four were in step from 0 to 1 cm only, and took turns from 2 cm on.
    quote="a discontinuous phase transition between an in-phase synchronized state at small separation distance and a "
    "counter-phase synchronized state at larger separation distances … for both bundles sizes the transition … takes place "
    "between a separation distance from 3 to 4cm.",
)
_IN_TURN = Source(
    cite=_MANOJ,
    url=_MANOJ_URL,
    quote="at these distances both the oscillators exhibit AP synchronization …, wherein the time series of each "
    "oscillator shows a phase difference of nearly 180 deg",
)
_LEAP = Source(
    cite=f"{_GERGELY}, on figure 9",
    url=_GERGELY_URL,
    quote="for both bundles sizes the transition between the in-phase synchronization and counter-phase synchronization "
    "takes place between a separation distance from 3 to 4cm.",
)


def _still() -> float:
    """The temperature at which one candle's two equations both stand still, over the room's: ``v = 1/(1 + a_v e)`` put
    into ``u = a_u v e``, with ``e = exp(cu/(c + u))``, solved by halving between 20 and 30."""
    a_u, a_v, c = 10.0, 1 / 3, 5.1
    low, high = 20.0, 30.0
    for _ in range(60):
        u = (low + high) / 2
        e = math.exp(c * u / (c + u))
        if a_u * e / (1 + a_v * e) > u:
            low = u
        else:
            high = u
    return 1 + low / c


def _after(setup: engine.Setup, seconds: float) -> engine.Reading:
    return engine.reading(engine.advance(engine.begin(setup), setup, seconds), setup)


def _bundle(candles: int) -> dict[str, float | str]:
    return {"bundles": 1, "candles": candles}


def _pair(distance_cm: float, lag: float) -> dict[str, float | str]:
    return {"bundles": 2, "distance_cm": distance_cm, "lag": lag}


CASES: tuple[Case, ...] = (
    Case(
        key="least",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(engine.least_flickering()),
        tolerance=1e-9,
        sources=(_LEAST,),
        setting=_bundle(2),
    ),
    Case(
        key="three",
        unit="Hz",
        expected=lambda: 10.19,
        measured=lambda: engine.alone_hz(engine.Setup(bundles=1, candles=3)) or 0.0,
        # Twice the measurement's own scatter, 0.29 Hz.
        tolerance=0.057,
        sources=(_THREE,),
        setting=_bundle(3),
    ),
    Case(
        key="still",
        unit="",
        expected=_still,
        measured=lambda: _after(engine.Setup(bundles=1, candles=1), 1.0).heat,
        tolerance=1e-6,
        sources=(_MODEL,),
        setting=_bundle(1),
        derived=True,
    ),
    Case(
        key="together",
        unit="%",
        expected=lambda: 0.0,
        measured=lambda: 100 * (_after(engine.Setup(distance_cm=2.2, lag=0.25), 8.0).lag or 0.0),
        # Half a per cent of a pulse is 2 degrees.
        tolerance=0.5,
        sources=(_TOGETHER,),
        setting=_pair(2.2, 0.25),
    ),
    Case(
        key="in_turn",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * (_after(engine.Setup(distance_cm=4.0, lag=0.25), 8.0).lag or 0.0),
        tolerance=0.01,
        sources=(_IN_TURN,),
        setting=_pair(4.0, 0.25),
    ),
    Case(
        key="leap",
        unit="cm",
        expected=lambda: 3.5,
        measured=engine.leap_cm,
        # The measured leap lies between 3 and 4 cm: half a centimetre either way.
        tolerance=0.143,
        sources=(_LEAP,),
        setting=_pair(3.1, 0.1),
    ),
)
