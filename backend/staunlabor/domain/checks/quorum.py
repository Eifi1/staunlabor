"""Bacteria that wait for company, checked: a culture's signal after twelve hours, against the threshold its own source reckons with; the signal of
bacteria that are switched on, against the source's "ten times larger"; the number at which dark ones light up and the one at which bright ones go
dark, against the turning points of the balance found by narrowing an interval; the room each has then, against the number turned round; and an
hour of filling without amplification, against the law of a leaking vessel (these four derived).

Hense and colleagues solve their model for a colony with diffusion, not for a stirred cube, so the numbers of bacteria are this site's own and
marked derived; their parameters are the paper's. The expected values are worked by hand from the source's numbers, never from the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quorum_sensing as engine

_URL = "https://doi.org/10.3390/s120404156"
_CITE = "B. A. Hense, J. Müller, C. Kuttler, A. Hartmann, “Spatial Heterogeneity of Autoinducer Regulation Systems”, Sensors 12 (2012) 4156"

_CULTURE = Source(
    cite=f"{_CITE}, §4.1, Basic Production Rate",
    url=_URL,
    quote="Assume that x(t) is the AHL concentration (in mol/l), α̃ the basic production rate (in mol/(cell·s)), and x(0) = 0. … ẋ = α̃p(t), "
    "x(0) = 0 … x(t) = p(0)α̃/b(e^bt − 1) = α̃/b(p(t) − p(0)) … As p(T) ≫ p(0), we have x̂ ≈ α̃p(T)/b … We find from the data of Gray and "
    "Greenberg [37], b = 0.32/h, T = 12h, P(12) = p(12h) = 180×10⁸ cells/l",
)
_THRESHOLD = Source(
    cite=f"{_CITE}, §4.1, Threshold",
    url=_URL,
    quote="The threshold is around 10 nmol/l [35]. This is in the same magnitude as an estimation for Pseudomonas putida [36], where one finds that "
    "the threshold is 70 nmol/l.",
)
_TENFOLD = Source(
    cite=f"{_CITE}, §4.1, Induced Production Rate",
    url=_URL,
    quote="We set the maximal production rate α + β ten times larger than α, orientating ourselves rather at the data for Pseudomonas putida [36] "
    "than [38].",
)
_FORM = Source(
    cite=f"{_CITE}, §2.1 and §4.1, Hill Coefficient",
    url=_URL,
    quote="Following the usual modelling approach [12], we use a constant production rate to indicate the basic expression, and a Hill function that "
    "corresponds to the increased production rate in the induced state. … The complete production rate is multiplied by the cell concentration. … We "
    "choose n = 2.5 [36].",
)

#: The source's numbers, written out again by hand: the threshold, nmol/l, the growth, 1/h, the culture's bacteria a nanolitre, and a cell's share.
_K, _B, _P, _N = 10.0, 0.32, 180e8 / 1e9, 2.5
_A = _K * _B / _P


def _balance(x: float) -> float:
    """Bacteria in the cube that keep up the signal ``x`` when the water is exchanged once an hour."""
    return x / (_A * (1 + 9 * x**_N / (_K**_N + x**_N)))


def _turn(low: float, high: float, sign: int) -> float:
    """The balance's greatest (``sign`` 1) or least value between two signals: a third of the interval cut off again and again."""
    for _ in range(100):
        third = (high - low) / 3
        if sign * _balance(low + third) < sign * _balance(high - third):
            low += third
        else:
            high -= third
    return _balance((low + high) / 2)


def _setting(**values: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, no signal and no time gone, and what the case changes."""
    return {"cells": 1.0, "loss_h": 1.0, "feedback": 9.0, "grows": 1.0, "signal_nm": 0.0, "hours": 0.0, **values}


def _after(setup: engine.Setup, hours: float) -> engine.State:
    return engine.advance(setup, engine.begin(setup), hours)


_START = _P * math.exp(-_B * 12)


def _page() -> engine.QuorumFigures:
    return engine.figures(engine.Setup(), engine.begin(engine.Setup()))


def _bright_over_basic() -> float:
    """The signal a full cube comes to rest at, over the one it would without amplification."""
    rests = []
    for feedback in (9.0, 0.0):
        setup = engine.Setup(cells=1000.0, feedback=feedback, grows=False)
        rests.append(engine.figures(setup, engine.begin(setup)).rest_nm or math.nan)
    return rests[0] / rests[1]


CASES: tuple[Case, ...] = (
    Case(
        key="culture",
        unit="nmol/l",
        expected=lambda: _K,
        measured=lambda: _after(engine.Setup(cells=_START, loss_h=0.0, feedback=0.0), 12.0).signal_nm,
        # The source drops the bacteria of the start, e^(−3.84) = 2.1 % of the end's: 9.785.
        tolerance=0.025,
        sources=(_CULTURE, _THRESHOLD),
        setting=_setting(cells=_START, loss_h=0.0, feedback=0.0, hours=12.0),
    ),
    Case(
        key="tenfold",
        unit="",
        expected=lambda: 10.0,
        measured=_bright_over_basic,
        # At 1778 nmol/l the switch is on to 2 parts in a million.
        tolerance=1e-5,
        sources=(_TENFOLD, _FORM),
        setting=_setting(cells=1000.0, grows=0.0, hours=12.0),
    ),
    Case(
        key="on",
        unit="",
        expected=lambda: _turn(1.0, 6.0, 1),
        measured=lambda: _page().on_cells or math.nan,
        tolerance=1e-6,
        sources=(_FORM, _THRESHOLD, _TENFOLD, _CULTURE),
        derived=True,
        setting=_setting(cells=13.0, grows=0.0, hours=24.0),
    ),
    Case(
        key="off",
        unit="",
        expected=lambda: _turn(6.0, 20.0, -1),
        measured=lambda: _page().off_cells or math.nan,
        tolerance=1e-6,
        sources=(_FORM, _THRESHOLD, _TENFOLD, _CULTURE),
        derived=True,
        setting=_setting(cells=11.0, grows=0.0, signal_nm=50.0, hours=24.0),
    ),
    Case(
        key="room",
        unit="µm",
        # A cube 100 µm across, shared among 12.32 bacteria.
        expected=lambda: 100 / _turn(1.0, 6.0, 1) ** (1 / 3),
        measured=lambda: _page().room_um or math.nan,
        tolerance=1e-6,
        sources=(_FORM, _THRESHOLD, _TENFOLD, _CULTURE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="fill",
        unit="nmol/l",
        # 1.7778 nmol/l at rest, 63.2 % of it after one exchange's time.
        expected=lambda: 10 * _A * (1 - math.exp(-1)),
        measured=lambda: _after(engine.Setup(cells=10.0, feedback=0.0, grows=False), 1.0).signal_nm,
        tolerance=1e-6,
        sources=(_FORM, _CULTURE),
        derived=True,
        setting=_setting(cells=10.0, feedback=0.0, grows=0.0, hours=1.0),
    ),
)
