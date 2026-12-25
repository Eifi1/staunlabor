"""Two switches, one lamp, checked: the positions with light for two and for three switches against
the encyclopaedia's counts; the wire followed through five switches against the rule of even and odd;
Shannon's sentence that any switch changes the lamp, tried in all positions of six; his number of
contacts; and plain switches in a row, whose idle flips can be counted by hand.

The page runs the browser port (``simulate/staircaseswitch.ts``), held to this engine by
``simulate/cases``. The expected values are worked by hand here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import two_way_switching as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/Multiway_switching"
_SHANNON = "https://fab.cba.mit.edu/classes/862.16/notes/computation/Shannon-1937.pdf"
_THESIS = "C. E. Shannon, “A Symbolic Analysis of Relay and Switching Circuits”, thesis, MIT 1937, p. 46"

_TWO = Source(
    cite="Wikipedia, “Multiway switching”, §Two locations",
    url=_WIKIPEDIA,
    quote="Using the traveler system, there are four possible permutations of switch positions: two with the light "
    "on and two with the light off.",
)
_THREE = Source(
    cite="Wikipedia, “Multiway switching”, §More than two locations",
    url=_WIKIPEDIA,
    quote="Using three switches, there are eight possible permutations of switch positions: four with the light on "
    "and four with the light off.",
)
_XOR = Source(
    cite="Wikipedia, “Exclusive or”",
    url="https://en.wikipedia.org/wiki/Exclusive_or",
    quote="With multiple inputs, XOR is true if and only if the number of true inputs is odd.",
)
_ANY = Source(
    cite=_THESIS,
    url=_SHANNON,
    quote="If at any one of the points the position of the switch is changed, the total number of variables which "
    "equals zero is changed by one, so that if the light is on, it will be turned off and if already off, it will be "
    "turned on.",
)
_CONTACTS = Source(
    cite=_THESIS,
    url=_SHANNON,
    quote="These circuits each require 4(n-1) elements. They will be recognized as the familiar circuit for "
    "controlling a light from n points",
)
_SERIES = Source(
    cite="Wikipedia, “Series and parallel circuits”, §Series circuits, Switches",
    url="https://en.wikipedia.org/wiki/Series_and_parallel_circuits",
    quote="Two or more switches in series form a logical AND; the circuit only carries current if all switches are "
    "closed.",
)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {"wiring": setup.wiring, "count": float(setup.count), "down": float(setup.down)}


_PAIR = engine.Setup("stairs", 2, 0b11)
_TRIO = engine.Setup("stairs", 3, 0b011)
_FIVE = engine.Setup("stairs", 5, 0b01101)
_SIX = engine.Setup("stairs", 6, 0b010010)
_ROW = engine.Setup("series", 4, 0b0111)


def _agree() -> float:
    """The positions of five switches in which the followed wire and the count of switches down say the same."""
    every = (engine.Setup("stairs", 5, down) for down in range(32))
    return float(sum(engine.lit(setup) == (setup.down.bit_count() % 2 == 0) for setup in every))


def _working_flips() -> float:
    """The share of the 384 flips of six switches that change the lamp, added up position by position, %."""
    every = (engine.Setup("stairs", 6, down) for down in range(64))
    return 100.0 * sum(engine.figures(setup).working for setup in every) / (64 * 6)


CASES: tuple[Case, ...] = (
    Case(
        key="two",
        unit="",
        # Both up or both down.
        expected=lambda: 2.0,
        measured=lambda: float(engine.figures(_PAIR).lit_positions),
        tolerance=0.0,
        sources=(_TWO,),
        setting=_setting(_PAIR),
    ),
    Case(
        key="three",
        unit="",
        # None down, or two of three: 1 + 3.
        expected=lambda: 1.0 + 3.0,
        measured=lambda: float(engine.figures(_TRIO).lit_positions),
        tolerance=0.0,
        sources=(_THREE,),
        setting=_setting(_TRIO),
    ),
    Case(
        key="parity",
        unit="",
        expected=lambda: 2.0**5,
        measured=_agree,
        tolerance=0.0,
        sources=(_XOR,),
        setting=_setting(_FIVE),
    ),
    Case(
        key="any",
        unit="%",
        expected=lambda: 100.0,
        measured=_working_flips,
        tolerance=0.0,
        sources=(_ANY,),
        setting=_setting(_SIX),
    ),
    Case(
        key="contacts",
        unit="",
        expected=lambda: 4.0 * (6 - 1),
        measured=lambda: float(engine.figures(_SIX).contacts),
        tolerance=0.0,
        sources=(_CONTACTS,),
        setting=_setting(_SIX),
    ),
    Case(
        key="series",
        unit="%",
        # A switch in the row counts only while the three others are closed: one of their eight positions.
        expected=lambda: 100.0 / 2**3,
        measured=lambda: 100.0 * engine.figures(_ROW).works_share,
        tolerance=0.0,
        sources=(_SERIES,),
        setting=_setting(_ROW),
        derived=True,
    ),
)
