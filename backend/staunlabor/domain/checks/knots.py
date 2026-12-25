"""What holds a knot, checked: the friction from which it holds itself, against Maddocks and Keller's condition as Wikipedia
prints it and against Leuthäusser's table; his table's ratio of pull to hold for a very tight reef knot; the force at a
granny knot's free end, against the balance walked through piece by piece (derived); the twists of the reef knot's six
crossings, against Patil's figure; and the trefoil's nine colourings.

The first case takes the granny knot, very tight: the condition is stated for the reef knot, but for one whole turn of
wrapping, which in Leuthäusser's reckoning is this page's tightest granny knot. The table's loosely laid reef knot (2.68) is not
taken: his formula gives it at 2.5π, not at the 2.6π printed beside it. Maddocks and Keller (*SIAM J. Appl. Math.* 47,
1185, 1987) is sold and was not read. There is no route: what is measured is the engine's functions, which the port
(``simulate/knots.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import knot_friction as engine

_PAPER = "https://www.sigmadewe.com/fileadmin/user_upload/pdf-Dateien/Frictional_mechanics_of_knots.pdf"
_CITE = "U. Leuthäusser, Frictional mechanics of knots (2023)"

_TURN = Source(
    cite="Wikipedia, “Reef knot”, §Physical analysis",
    url="https://en.wikipedia.org/wiki/Reef_knot",
    quote="An approximate physical analysis predicts that a reef knot will hold if 2μe^(μπ) ≥ 1, where μ is the relevant "
    "coefficient of friction. This inequality holds if μ ≳ 0.24. Experiments show that the critical value of μ is "
    "actually somewhat lower.",
)
_GRANNY = Source(cite=f"{_CITE}, table 1, µc", url=_PAPER, quote="granny knot Eq.(19) 4 1.6π − 2π 0.24 − 0.26")
_TIGHT = Source(
    cite=f"{_CITE}, table 1, 1/T(µ = 0.08)", url=_PAPER, quote="square knot Eq.(19) 4 2.6π − 3π 0.20 − 0.21 2.68 − 3.08"
)
_BALANCE = Source(
    cite=f"{_CITE}, section 4",
    url=_PAPER,
    quote="N lies in the plane Ey’z of Fig. 3 in z direction. … Because of the knot symmetry, the angles … are equal. … "
    "Thus N = F2.",
)
_TWISTS = Source(
    cite="V. P. Patil et al., Topological mechanics of knots and tangles, Science 367, 71–75 (2020), fig. 3D",
    url="https://math.mit.edu/~dunkel/Papers/2020PaEtAl_Science.pdf",
    quote="Reef (Re) … (N, τ, Γ) = (6, 1.0, 4.0)",
)
_NINE = Source(
    cite="Wikipedia, “Fox n-coloring”, §Number of colorings",
    url="https://en.wikipedia.org/wiki/Fox_n-coloring",
    quote="For example, the standard minimal crossing diagram of the Trefoil knot has 9 distinct tricolorings",
)


def _setting(knot: str = "reef", tight: float = 0.0, friction: float = 0.22) -> dict[str, float | str]:
    return {"knot": knot, "tight": tight, "friction": friction, "pull_n": 100.0, "held_n": 0.0, "diagram": "trefoil"}


def _walked() -> float:
    """The force at the free end, N, piece by piece (eqs. 14 to 18), for 1 N in the middle of the loop. How the angle is
    shared out between the pieces does not matter; here the outer one has 0.2π of the half's 0.8π."""
    mu = 0.22
    outer, inner = 0.2 * math.pi, 0.6 * math.pi
    middle = 1.0
    pinch = 2 * mu * middle
    pulled = middle * math.exp(mu * inner) * math.exp(mu * outer) + pinch
    free = middle * math.exp(-mu * inner) * math.exp(-mu * outer) - pinch
    return 100.0 * free / pulled


CASES: tuple[Case, ...] = (
    Case(
        key="turn",
        unit="",
        expected=lambda: 0.24,
        measured=lambda: engine.figures(engine.Setup("granny", 1.0)).threshold,
        tolerance=0.02,
        sources=(_TURN,),
        setting=_setting("granny", 1.0, 0.24),
    ),
    Case(
        key="granny",
        unit="",
        expected=lambda: 0.26,
        measured=lambda: engine.figures(engine.Setup("granny")).threshold,
        tolerance=0.02,
        sources=(_GRANNY,),
        setting=_setting("granny", 0.0, 0.26),
    ),
    Case(
        key="tight",
        unit="",
        expected=lambda: 3.08,
        measured=lambda: 1 / engine.figures(engine.Setup("reef", 1.0, 0.08)).share,
        tolerance=0.002,
        sources=(_TIGHT,),
        setting=_setting("reef", 1.0, 0.08),
    ),
    Case(
        key="free_end",
        unit="N",
        expected=_walked,
        measured=lambda: engine.figures(engine.Setup("granny")).needed_n,
        tolerance=1e-6,
        sources=(_BALANCE,),
        derived=True,
        setting=_setting("granny"),
    ),
    Case(
        key="twists",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.fluctuation("reef"),
        tolerance=1e-9,
        sources=(_TWISTS,),
        setting=_setting(),
    ),
    Case(
        key="nine",
        unit="",
        expected=lambda: 9.0,
        measured=lambda: float(engine.colourings("trefoil")),
        tolerance=1e-9,
        sources=(_NINE,),
        setting=_setting(),
    ),
)
