"""The penguins' huddle, checked: how long a bird waits for its turn against the reckoning of the paper the model is after,
and the spread that paper gives for turns drawn by chance; and by hand, from the sources' numbers, the open sides of a
six-cornered huddle, its length in metres and the paper's Péclet number (derived).

All sources were read on 2026-12-25. What the paper gives as pictures only (how much longer the huddle grows with the
wind) is not compared: its text has no numbers for it but one, eight times as long as thick at a Péclet number of 100,
which this page's grid does not reach. No case holds the model to living birds: no source read counts who stood outside
and for how long.

There is no fine time loop: the page draws the browser port (``simulate/penguins.ts``), held to this engine by
``simulate/cases``. The expected values are worked by hand from the sources' numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import penguin_huddle as engine

_CITE = (
    "A. Waters, F. Blanchette and A. D. Kim, “Modeling Huddling Penguins”, PLoS ONE 7 (2012) e50277, "
    "doi:10.1371/journal.pone.0050277"
)
_URL = "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0050277"
_WAIT = Source(
    cite=f"{_CITE}, §Equal Access to the Warmth of the Huddle",
    url=_URL,
    quote="In a huddle of N penguins, one would expect that an even distribution of heat would cause each penguin to "
    "relocate approximately every N time steps.",
)
_CHANCE = Source(
    cite=f"{_CITE}, §Equal Access to the Warmth of the Huddle",
    url=_URL,
    quote="We note that the typical standard deviation of the waiting time for low levels of random variations, "
    "σw ≳ 0.05, is far lower than what one would observe if the moving penguin was chosen perfectly randomly σw = 0.987 "
    "for N = 40 and σw = 0.998 for N = 300.",
)
_GRID = Source(
    cite=f"{_CITE}, §Generate a Huddle and Determine the Huddle Boundary",
    url=_URL,
    quote="It is well known mathematically that the densest packing of disks on a flat plane corresponds to having the "
    "center of each disk placed on a hexagonal or honeycomb lattice, so that each disk is inscribed in a regular "
    "hexagon and touches six neighboring disks. Moreover, direct observations reveal that huddling penguins generally "
    "position themselves on a hexagonal grid",
)
_DENSITY = Source(
    cite=f"{_CITE}, §Introduction",
    url=_URL,
    quote="The number density in a huddle at a colony may be as high as 10 birds/m²",
)
_RADIUS = Source(
    cite=f"{_CITE}, §Compute the Temperature Profile Around the Huddle",
    url=_URL,
    quote="We also rescale distances by the size of the huddle L, which corresponds to the radius of a huddle with the "
    "same number of penguins disposed to fill a disk",
)
_SHAPE = Source(
    cite=f"{_CITE}, §Deterministic Case",
    url=_URL,
    quote="Figure 2 shows a huddle consisting of 100 penguins with R = 4 and a Péclet number of 10.",
)
_HEXAGON = Source(
    cite="Wikipedia, “Centered hexagonal number”",
    url="https://en.wikipedia.org/wiki/Centered_hexagonal_number",
    quote="In mathematics and combinatorics, a centered hexagonal number, or centered hexagon number, is a centered "
    "figurate number that represents a hexagon with a dot in the center and all other dots surrounding the center dot in "
    "a hexagonal lattice. … 1, 7, 19, 37",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its first huddle, before anybody has moved, and what the case changes."""
    out: dict[str, float | str] = {"birds": 60.0, "wind": 2.0, "whim": 0.25, "turns": 0.0, "moving": "yes"}
    out.update(values)
    return out


def _wait() -> float:
    wait = engine.figures(engine.run(engine.Setup(birds=40), 200)).wait
    assert wait is not None
    return wait


CASES: tuple[Case, ...] = (
    Case(
        key="turn",
        unit="",
        # Every bird once in as many turns as there are birds: 40.
        expected=lambda: 40.0,
        measured=_wait,
        # 39.9: only finished waits are counted, and those still waiting at the end are the longer ones.
        tolerance=0.01,
        sources=(_WAIT,),
        setting=_setting(birds=40.0, turns=200.0),
    ),
    Case(
        key="chance",
        unit="",
        # The source's own figure for 40 birds.
        expected=lambda: 0.987,
        measured=lambda: engine.figures(engine.begin(engine.Setup(birds=40))).chance,
        # The source gives three digits: √(39/40) = 0.98742.
        tolerance=6e-4,
        sources=(_CHANCE,),
        setting=_setting(birds=40.0),
    ),
    Case(
        key="sides",
        unit="",
        # 37 birds in three rings round one. Six corners with three open sides, twelve edge birds with two: 42 of 222.
        expected=lambda: (6 * 3 + 12 * 2) / (37 * 6),
        measured=lambda: engine.figures(engine.begin(engine.Setup(birds=37))).open_share,
        # Two whole numbers' quotient: rounding only.
        tolerance=1e-9,
        sources=(_HEXAGON, _GRID),
        derived=True,
        setting=_setting(birds=37.0),
    ),
    Case(
        key="length",
        unit="m",
        # Ten birds a square metre, each on a hexagon of √3/2·a²: a = 0.3398 m; seven birds in the middle row: 2.379 m.
        expected=lambda: 7 / math.sqrt(10 * math.sqrt(3) / 2),
        measured=lambda: engine.figures(engine.begin(engine.Setup(birds=37))).length_m,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_DENSITY, _HEXAGON),
        derived=True,
        setting=_setting(birds=37.0),
    ),
    Case(
        key="peclet",
        unit="",
        # A disc for 100 birds has a radius of √(100·0.8660/π) = 5.250 distances; times a wind of 1.9: 9.98, about 10.
        expected=lambda: 1.9 * math.sqrt(100 * math.sqrt(3) / 2 / math.pi),
        measured=lambda: engine.figures(engine.begin(engine.Setup(birds=100, wind=1.9, whim=0.0))).peclet,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_RADIUS, _SHAPE),
        derived=True,
        setting=_setting(birds=100.0, wind=1.9, whim=0.0),
    ),
)
