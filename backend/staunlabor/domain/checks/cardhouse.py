"""The house of cards, checked: one leaning card as a textbook's ladder at a smooth wall, the ceiling no load exceeds as
the same ladder with all the weight at its top, the number of cards of a house, what a second storey adds, how far a laid
card reaches, and the lean at which every height holds as the angle of friction.

Read on 2026-12-25: the OpenStax page, the OEIS entry, the Wikibooks and Wikipedia pages in their source text, R.
Fitzpatrick's page in the Internet Archive's copy (its own server's certificate could not be verified). No source with a
house of cards' own balance could be read; it is derived from the ladder's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import house_of_cards as engine

_LADDER = Source(
    cite="OpenStax, University Physics Volume 1, §12.2, example 12.5 “A Ladder Resting Against a Wall”",
    url="https://openstax.org/books/university-physics-volume-1/pages/12-2-examples-of-static-equilibrium",
    quote="A uniform ladder is L = 5.0 m long and weighs 400.0 N. … F = w/2 cot β = 400.0 N/2 cot 53° = 150.7 N … the "
    "coefficient of static friction is μs = f/N = 150.7/400.0 = 0.377.",
)
_LOADED = Source(
    cite="R. Fitzpatrick, Classical Mechanics: an introductory course (University of Texas at Austin), “Ladders and walls”, "
    "on a ladder of negligible mass and a workman",
    url="https://web.archive.org/web/2020/https://farside.ph.utexas.edu/teaching/301/lectures/node129.html",
    quote="Note that if tan θ > 1/μ then the workman can climb all the way along the ladder without any slippage occurring.",
)
_COUNT = Source(
    cite="The On-Line Encyclopedia of Integer Sequences, A005449 “Second pentagonal numbers: a(n) = n*(3*n + 1)/2”",
    url="https://oeis.org/A005449",
    quote="0, 2, 7, 15, 26, 40, 57, 77, 100, 126 … Also number of cards to build an n-tier house of cards.",
)
_BUILT = Source(
    cite="Wikibooks, “Building a House of Cards”",
    url="https://en.wikibooks.org/wiki/Building_a_House_of_Cards",
    quote="Then bridge the space between the two structures with an additional card to form a level platform … On the "
    "developed platform, place two more cards (as described in step 1) completing the pyramid",
)
_ANGLE = Source(
    cite="Wikipedia, “Friction”, section “Angle of friction”",
    url="https://en.wikipedia.org/wiki/Friction#Angle_of_friction",
    quote="For certain applications, it is more useful to define static friction in terms of the maximum angle before which "
    "one of the items will begin sliding. This is called the angle of friction or friction angle.",
)

#: The textbook's 53° from the floor is 37° from the vertical.
_BOOK = engine.Setup(lean_deg=37.0, table=0.38)
_FOUR = engine.Setup(storeys=4, table=0.6)
_TWO = engine.Setup(storeys=2)
_WIDEST = engine.Setup(lean_deg=30.0, table=0.6, card=0.6, storeys=2)
_ANY = engine.Setup(lean_deg=19.0, storeys=8)


def _setting(s: engine.Setup) -> dict[str, float]:
    """What the page's "Set it up" sets."""
    return {"lean_deg": s.lean_deg, "table": s.table, "card": s.card, "storeys": s.storeys}


CASES: tuple[Case, ...] = (
    Case(
        key="ladder",
        unit="",
        expected=lambda: 0.377,
        measured=lambda: engine.figures(_BOOK).needed,
        # The book gives three figures.
        tolerance=0.0014,
        sources=(_LADDER,),
        setting=_setting(_BOOK),
    ),
    Case(
        key="ceiling",
        unit="",
        # The lean of 25° is 65° from the floor: μ = 1/tan 65°.
        expected=lambda: 1 / math.tan(math.radians(65)),
        measured=lambda: engine.figures(_TWO).ceiling,
        tolerance=1e-6,
        sources=(_LOADED,),
        derived=True,
        setting=_setting(_TWO),
    ),
    Case(
        key="count",
        unit="",
        expected=lambda: 26,
        measured=lambda: engine.figures(_FOUR).cards,
        tolerance=1e-6,
        sources=(_COUNT,),
        setting=_setting(_FOUR),
    ),
    Case(
        key="second",
        unit="",
        # Half the upper pair and half the laid card, 1½ cards on each ridge: (1 + 1½)/(2 + 1½) = 5/7 of tan 25°.
        expected=lambda: 5 / 7 * math.tan(math.radians(25)),
        measured=lambda: engine.figures(_TWO).needed,
        tolerance=1e-6,
        sources=(_BUILT, _LADDER),
        derived=True,
        setting=_setting(_TWO),
    ),
    Case(
        key="reach",
        unit="",
        # Two cards and the one laid across make a triangle of equal sides at 30°: one card length from ridge to ridge.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_WIDEST).span,
        tolerance=1e-6,
        sources=(_BUILT,),
        derived=True,
        setting=_setting(_WIDEST),
    ),
    Case(
        key="tilt",
        unit="°",
        # arctan 0.35 = 19.29°.
        expected=lambda: math.degrees(math.atan(0.35)),
        measured=lambda: engine.figures(_ANY).any_deg,
        tolerance=1e-6,
        sources=(_ANGLE, _LOADED),
        derived=True,
        setting=_setting(_ANY),
    ),
)
