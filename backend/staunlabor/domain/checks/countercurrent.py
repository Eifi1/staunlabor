"""Warm feet would be costly, checked: the half that streams running the same way can hand over at most, and the formulas
for equal streams, the same way and against each other; what feet with the vessels apart cost, by hand (derived), and
the loop through foot and leg walked round until it settles (derived).

No case holds the model against a living duck: the measured loss of a mallard's feet (0.42 kcal an hour) was found, but not
the blood flow or the contact that went with it, so any agreement would be chosen. The page says how far off it starts.
There is no time loop: the page draws the browser port (``simulate/countercurrent.ts``), held to this engine by
``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import counter_current as engine

_HALF = Source(
    cite="Wikipedia, “Countercurrent exchange”, §Cocurrent flow—half transfer",
    url="https://en.wikipedia.org/wiki/Countercurrent_exchange",
    quote="With equal flows in the two tubes, this method of exchange is only capable of moving half of the property "
    "from one flow to the other, no matter how long the exchanger is.",
)
_NTU = "https://en.wikipedia.org/wiki/NTU_method"
_SAME = Source(
    cite="Wikipedia, “NTU method”, §Relating Effectiveness to the Number of Transfer Units (NTU)",
    url=_NTU,
    quote="the effectiveness of a parallel flow heat exchanger is calculated with: "
    "ε = (1 − exp[−NTU(1 + C_r)])/(1 + C_r)",
)
_BALANCED = Source(
    cite="Wikipedia, “NTU method”, §Relating Effectiveness to the Number of Transfer Units (NTU)",
    url=_NTU,
    quote="For a balanced counter-current flow heat exchanger (balanced meaning C_r = 1 …): ε = NTU/(1 + NTU)",
)
_SINGLE = Source(
    cite="Wikipedia, “NTU method”, §Relating Effectiveness to the Number of Transfer Units (NTU)",
    url=_NTU,
    quote="or when one of the heat exchanger fluids is being held at a fixed temperature. In this special case the heat "
    "exchanger behavior is independent of the flow arrangement and the effectiveness is given by: ε = 1 − e^{−NTU}",
)
_BODY = Source(
    cite="P. R. Ehrlich, D. S. Dobkin, D. Wheye, “Temperature Regulation and Behavior”, Birds of Stanford (1988)",
    url="https://web.stanford.edu/group/stanfordbirds/text/essays/Temperature_Regulation.html",
    quote="while the core temperature of a duck or gull standing on ice may be 104 degrees F, its feet may be only "
    "slightly above freezing.",
)

#: Written out again by hand: the warmth 5 ml of blood a minute carry, W/K, and the share that 0.4 W/K take from it.
_STREAM = 1.06 * 3.5 * 5 / 60
_GIVEN = 1 - math.exp(-0.4 / _STREAM)


def _figures(arrangement: str, contact: float, flow: float = 5.0) -> engine.LegFigures:
    return engine.figures(engine.Leg(arrangement, contact, flow))


def _walked() -> float:
    """The loss after so many rounds of the loop, begun with a vein as cold as the ice."""
    share = 3 / (_STREAM + 3)
    returns_from_foot = arrives = 0.0
    for _ in range(200):
        arrives = 40 - share * (40 - returns_from_foot)
        returns_from_foot = arrives * (1 - _GIVEN)
    return _STREAM * (arrives - returns_from_foot)


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * _figures("same", 10, 1).exchanged,
        tolerance=1e-6,
        sources=(_HALF,),
        setting={"arrangement": "same", "contact_w_k": 10, "flow_ml_min": 1, "ground_c": 0},
    ),
    Case(
        key="same",
        unit="%",
        expected=lambda: 100 * (1 - math.exp(-2 * 0.3 / _STREAM)) / 2,
        measured=lambda: 100 * _figures("same", 0.3).exchanged,
        tolerance=1e-6,
        sources=(_SAME,),
        setting={"arrangement": "same", "contact_w_k": 0.3, "flow_ml_min": 5, "ground_c": 0},
    ),
    Case(
        key="opposite",
        unit="%",
        expected=lambda: 100 * (3 / _STREAM) / (1 + 3 / _STREAM),
        measured=lambda: 100 * _figures("opposite", 3).exchanged,
        tolerance=1e-6,
        sources=(_BALANCED,),
        setting={"arrangement": "opposite", "contact_w_k": 3, "flow_ml_min": 5, "ground_c": 0},
    ),
    Case(
        key="apart",
        unit="W",
        expected=lambda: _STREAM * _GIVEN * (104 - 32) / 1.8,
        measured=lambda: _figures("apart", 3).apart_w,
        tolerance=1e-6,
        sources=(_SINGLE, _BODY),
        setting={"arrangement": "apart", "contact_w_k": 3, "flow_ml_min": 5, "ground_c": 0},
        derived=True,
    ),
    Case(
        key="loop",
        unit="W",
        expected=_walked,
        measured=lambda: _figures("opposite", 3).loss_w,
        tolerance=1e-6,
        sources=(_BALANCED, _SINGLE),
        setting={"arrangement": "opposite", "contact_w_k": 3, "flow_ml_min": 5, "ground_c": 0},
        derived=True,
    ),
)
