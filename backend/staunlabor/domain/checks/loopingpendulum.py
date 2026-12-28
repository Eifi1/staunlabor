"""The mug catches itself, checked: how far and how long a measured and computed looping pendulum's heavy mass falls, and how often its
string has wound itself up (Dannheim and others); the fall of the mug whose nut only hangs straight down, their formula; the turns with
which a resting nut would hold the mug (the capstan equation); and, derived, that the energy the mug gives up is all accounted for."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import looping_pendulum as engine

_PAPER = "https://arxiv.org/abs/2103.14752"
_CITE = (
    "C. Dannheim, L. Ignell, B. O'Donnell, R. McNees and C. Rasinariu, “Looping Pendulum: Theory, Simulation, and "
    "Experiment” (2021), arXiv:2103.14752"
)
_DROP = Source(
    cite=f"{_CITE}, Section IV",
    url=_PAPER,
    quote="The model predicts that the mass drops a distance ∆y2,num = −0.37 m before halting, and the observed value was "
    "∆y2,exp = −0.37 m.",
)
_STOP = Source(
    cite=f"{_CITE}, Section IV",
    url=_PAPER,
    quote="The numerical solution predicts that M2 halts 0.38 s after M1 is released, which is again in good agreement with "
    "the observed halt time of 0.40 s.",
)
_FRICTION = Source(
    cite=f"{_CITE}, Section IV",
    url=_PAPER,
    quote="An example of a best-fit for the case M2/M1 = 10, yielding the value µ = 0.34, is shown in Fig. 6.",
)
_SPIRAL = Source(
    cite=f"{_CITE}, Fig. 11",
    url=_PAPER,
    quote="After mass M2 halts in Fig. 7a, mass M1 follows the spiral described by Eqs. (B1)-(B2) with ℓhalt = 0.196 m and "
    "θhalt = 4.738.",
)
_REACHES = Source(
    cite=f"{_CITE}, Appendix B",
    url=_PAPER,
    quote="The value of θ when M1 reaches the rod (ℓ = 0) is θhalt + ℓhalt/R",
)
_STRAIGHT = Source(
    cite=f"{_CITE}, Fig. 5 and Eq. (23)",
    url=_PAPER,
    quote="The masses are suspended vertically and released from rest. Mass M2 moves downwards with a constant acceleration "
    "(ignoring air resistance) that depends on g, µ, and the ratio M2/M1.",
)
_CAPSTAN = Source(
    cite="Wikipedia, “Capstan equation”",
    url="https://en.wikipedia.org/wiki/Capstan_equation",
    quote="the resistance to slip increases exponentially with the coefficient of friction, the number of turns around the cylinder",
)
_RUBBING = Source(
    cite=f"{_CITE}, Section II",
    url=_PAPER,
    quote="The tensions T1 and T2 will differ because of friction between the string and the rod.",
)

#: The paper's trial of its Fig. 7: 100 g and 10 g, a rod of 1.2 to 1.3 cm; the string and the angle are read off the figure.
_TRIAL = engine.Setup(mug_g=100.0, below_deg=22.6, string_m=0.585, rod_mm=12.5, mu=0.34)
_STRAIGHT_DOWN = engine.Setup(mug_g=100.0, below_deg=90.0)
_PAGE = engine.Setup()


def _figures(s: engine.Setup) -> engine.Figures:
    return engine.figures(s, engine.run(s))


def _straight_s() -> float:
    """From ``½·g·(M − m·e^(μπ))/(M + m·e^(μπ))·t²``, over the 54 cm to the floor."""
    nut = 0.01 * math.exp(0.34 * math.pi)
    return math.sqrt(2 * 0.54 / (9.81 * (0.1 - nut) / (0.1 + nut)))


def _spent_j() -> float:
    shown = _figures(_PAGE)
    return shown.nut_j + shown.heat_j + shown.air_j


CASES: tuple[Case, ...] = (
    Case(
        key="drop",
        unit="m",
        expected=lambda: 0.37,
        measured=lambda: _figures(_TRIAL).deepest_m,
        # A length and an angle are read off a figure, and the air's coefficients are estimates.
        tolerance=0.05,
        sources=(_DROP, _FRICTION),
        setting=dict(asdict(_TRIAL)),
    ),
    Case(
        key="stop",
        unit="s",
        expected=lambda: 0.38,
        measured=lambda: _figures(_TRIAL).stop_s or math.nan,
        tolerance=0.05,
        sources=(_STOP,),
        setting=dict(asdict(_TRIAL)),
    ),
    Case(
        key="wound",
        unit="",
        # Up to a centimetre from the rod, where the page's run ends.
        expected=lambda: (4.738 + (0.196 - 0.01) / 0.00625) / (2 * math.pi),
        measured=lambda: _figures(_TRIAL).turns,
        tolerance=0.08,
        sources=(_SPIRAL, _REACHES),
        setting=dict(asdict(_TRIAL)),
    ),
    Case(
        key="straight",
        unit="s",
        expected=_straight_s,
        measured=lambda: _figures(_STRAIGHT_DOWN).end_s,
        # The formula is without the air.
        tolerance=0.01,
        sources=(_STRAIGHT,),
        setting=dict(asdict(_STRAIGHT_DOWN)),
    ),
    Case(
        key="alone",
        unit="",
        expected=lambda: math.log(300 / 10) / (0.34 * 2 * math.pi),
        measured=lambda: _figures(_PAGE).alone_turns or math.nan,
        tolerance=1e-9,
        sources=(_CAPSTAN, _FRICTION),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="energy",
        unit="J",
        expected=lambda: 0.3 * 9.81 * _figures(_PAGE).deepest_m,
        measured=_spent_j,
        tolerance=1e-6,
        sources=(_RUBBING,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
