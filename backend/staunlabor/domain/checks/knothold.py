"""The rope that pins itself down, checked: how a crossing pinches a thin rope, against Crowell's estimate; two turns without a
crossing (derived); the needed hand on a thick post, walked strand by strand (derived); the friction from which the hitch holds by
itself, solved another way (derived), and against Leuthäusser's own model; and twice the load, which needs twice the hand.

Bayman's *Theory of hitches* (1977) and Maddocks and Keller's *Ropes in equilibrium* (1987) are sold and were not read; what
they say is taken from those who set it out. There is no route: what is measured is the engine's functions, which the port
(``simulate/knothold.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hitch_friction as engine

_CROWELL_URL = "https://www.lightandmatter.com/article/knots.html"
_CROWELL_CITE = "B. Crowell, “The physics of knots”, §Bayman’s theory of hitches"
_KRAUEL_URL = "https://www.math.ucla.edu/~radko/191.1.05w/matt.pdf"
_KRAUEL_CITE = "M. Krauel, “The Mathematical Theory of Hitches” (UCLA, course paper)"

_KINK = Source(
    cite=_CROWELL_CITE,
    url=_CROWELL_URL,
    quote="when the ratio of the rope's radius r to that of the post R is small, and the crossover is isolated from other "
    "crossovers …, α ≈ 4√(r/R) (in radians), and u ≈ 4μ√(r/R).",
)
_LOOP = Source(
    cite=f"{_CROWELL_CITE}, equation 4",
    url=_CROWELL_URL,
    quote="For uε ≥ 1, the assumptions made above are not logically consistent … It is not possible for the knot to slip, even "
    "if the working end has zero tension and the load is infinite.",
)
_TURNS = Source(
    cite=f"{_KRAUEL_CITE}, inequality 3",
    url=_KRAUEL_URL,
    quote="T2 ≤ T1ε^n (n = number of turns). Here ε = e^(2πμ).",
)
_CHAIN = Source(
    cite=f"{_KRAUEL_CITE}, inequalities 5a to 5d",
    url=_KRAUEL_URL,
    quote="T1 ≤ T0 + ηT2, (5a) T2 ≤ ε T1, (5b) T3 ≤ ε T2, (5c) T4 ≤ T3 + ηT2. (5d)",
)
_CLOVE = Source(
    cite="U. Leuthäusser, Frictional mechanics of knots (2023), table 1, µc",
    url="https://www.sigmadewe.com/fileadmin/user_upload/pdf-Dateien/Frictional_mechanics_of_knots.pdf",
    quote="Clove knot Eq. (22) 4 2.75π 0.2 3.08",
)
_LINEAR = Source(
    cite="T. G. Sano et al., Exploring the inner workings of the clove hitch knot, Extreme Mechanics Letters (2022), §8, on "
    "Maddocks and Keller 1987",
    url="https://www.epfl.ch/labs/flexlab/wp-content/uploads/2022/05/102_Sano_EML_CloveHitch.pdf",
    quote="The issue of non-locality of the contact has been partially incorporated in past literature [14], predicting that, "
    "when the hitch knot slips, the larger load of the two extremities, T high, is linear to the other load T low.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "way": "hitch",
        "friction": 0.25,
        "rope_mm": 10.0,
        "post_mm": 100.0,
        "load_n": 1000.0,
        "hand_n": 0.0,
    }
    return out | values


def _figures(**values: float | str) -> engine.KnotholdFigures:
    return engine.figures(engine.Setup(**_setting(**values)))  # type: ignore[arg-type]


def _walked() -> float:
    """The free end's need, N, for 1 N there: round and round the loop until it settles, then out to the load."""
    turn = math.exp(math.pi / 2)
    # The taut upper strand: middle at 155 mm on the post, at 165 mm over the crossing.
    pinch = 0.25 * 2 * math.sqrt(1 - (155 / 165) ** 2)
    middle = 0.0
    for _ in range(400):
        middle = turn * (1 + pinch * middle)
    return 1000 / (turn * middle + pinch * middle)


def _settled() -> float:
    """The friction at which ``μ = ln(1/(k·μ))/2π``, by putting the answer back in, half of it at a time."""
    press = 2 * math.sqrt(1 - (55 / 65) ** 2)
    friction = 0.2
    for _ in range(200):
        friction = (friction + math.log(1 / (press * friction)) / (2 * math.pi)) / 2
    return friction


CASES: tuple[Case, ...] = (
    Case(
        key="thin",
        unit="",
        # 4·0.25·√(2/1000) = 0.0447; the page's own geometry has 0.0445.
        expected=lambda: 4 * 0.25 * math.sqrt(2 / 1000),
        measured=lambda: _figures(rope_mm=2.0, post_mm=1000.0).pinch,
        # The source's formula is for thin ropes: 0.4 per cent off at 1 to 500.
        tolerance=0.01,
        sources=(_KINK,),
        setting=_setting(rope_mm=2.0, post_mm=1000.0),
    ),
    Case(
        key="turns",
        unit="N",
        # Two turns: 4π·0.25 = π, so 1000 N / e^π = 43.2 N.
        expected=lambda: 1000 * math.exp(-math.pi),
        measured=lambda: _figures(way="turns").tensions_n[0],
        tolerance=1e-6,
        sources=(_TURNS,),
        derived=True,
        setting=_setting(way="turns"),
    ),
    Case(
        key="walked",
        unit="N",
        expected=_walked,
        measured=lambda: _figures(post_mm=300.0).tensions_n[0],
        tolerance=1e-6,
        sources=(_CHAIN, _KINK),
        derived=True,
        setting=_setting(post_mm=300.0),
    ),
    Case(
        key="threshold",
        unit="",
        expected=_settled,
        measured=lambda: _figures().threshold or 0.0,
        tolerance=1e-6,
        sources=(_LOOP, _TURNS),
        derived=True,
        setting=_setting(friction=0.23),
    ),
    Case(
        key="other",
        unit="",
        # His 0.2 stands for any post and counts rope on rope too; this page has 0.226 for one of ten rope diameters.
        expected=lambda: 0.2,
        measured=lambda: _figures().threshold or 0.0,
        tolerance=0.15,
        sources=(_CLOVE,),
        setting=_setting(friction=0.2),
    ),
    Case(
        key="double",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: (
            _figures(post_mm=300.0, load_n=2000.0).tensions_n[0] / _figures(post_mm=300.0, load_n=1000.0).tensions_n[0]
        ),
        tolerance=1e-9,
        sources=(_LINEAR,),
        setting=_setting(post_mm=300.0, load_n=2000.0),
    ),
)
