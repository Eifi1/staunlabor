"""Four colours are enough, checked: the ways to paint a country with five round
it, from the wheel's polynomial; the 240 ways for twelve countries of five
neighbours each, from the OEIS; the 30 borders such a map can have at the most;
that Switzerland needs four colours, from the odd ring round Schwyz; Bern's
eleven neighbours; and the rule without a second look, which takes one colour
more than a country meets painted neighbours.

The task's references were written from memory. Gonthier's article in the
Notices of the AMS stood behind a check of the browser and was not read; his
report of 2005 on the same proof was. The numbers of cases in Appel and Haken's
proof differ between the sources (1,834 and 1,482 in English Wikipedia, 1,936
and 1,476 in German, 1,476 on Robertson, Sanders, Seymour and Thomas's page), so
the page says "well over a thousand".

The page runs the browser port (``simulate/fourcolours.ts``), held to this
engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import map_colouring as engine

_WHEEL = Source(
    cite="Wikipedia, “Wheel graph” (Wₙ has n − 1 vertices on its rim)",
    url="https://en.wikipedia.org/wiki/Wheel_graph",
    quote="The chromatic polynomial of the wheel graph Wₙ is : P_Wₙ(x) = x((x − 2)^(n − 1) − (−1)^n(x − 2)).",
)
_ICOSAHEDRON = Source(
    cite="OEIS A218514, “Number of n-colorings of the icosahedral graph” (n = 0, 1, 2, …)",
    url="https://oeis.org/A218514",
    quote="0,0,0,0,240,80400,4012560,76848240,825447840",
)
_SPARSE = Source(
    cite="Wikipedia, “Planar graph”, §Euler's formula",
    url="https://en.wikipedia.org/wiki/Planar_graph",
    quote="using Euler's formula, one can then show that these graphs are sparse in the sense that if v ≥ 3: e ≤ 3v − 6.",
)
_NEVADA = Source(
    cite="Wikipedia, “Four color theorem”, §Three-coloring",
    url="https://en.wikipedia.org/wiki/Four_color_theorem",
    quote="However, landlocked Nevada (NV) has five neighbors (an odd number): these neighbors require three colors, "
    "and it must be differently colored from them, thus four colors are needed here.",
)
_SCHWYZ = Source(
    cite="Wikipedia (deutsch), „Kanton Schwyz“, Geographie",
    url="https://de.wikipedia.org/wiki/Kanton_Schwyz",
    quote="grenzt an die sieben Kantone Uri, Glarus, St. Gallen, Zürich, Zug, Luzern und Nidwalden",
)
_BERN = Source(
    cite="Wikipedia (deutsch), „Kanton Bern“, Geographie",
    url="https://de.wikipedia.org/wiki/Kanton_Bern",
    quote="Im Norden grenzt er an die Kantone Jura, Solothurn und Aargau, im Westen an die Kantone Neuenburg, Waadt "
    "und Freiburg, im Osten an die Kantone Luzern, Nidwalden, Obwalden und Uri und im Süden an den Kanton Wallis.",
)
_GREEDY = Source(
    cite="Wikipedia, “Greedy coloring”, §Degeneracy",
    url="https://en.wikipedia.org/wiki/Greedy_coloring",
    quote="With the degeneracy ordering, the greedy coloring will use at most d + 1 colors. This is because, when "
    "colored, each vertex will have at most d already-colored neighbors",
)

_BERN_NEIGHBOURS = ("JU", "SO", "AG", "NE", "VD", "FR", "LU", "NW", "OW", "UR", "VS")


def _setting(name: str, way: str, colours: int) -> dict[str, float | str]:
    return {"map": name, "way": way, "colours": float(colours)}


def _peeled_colours() -> float:
    net = engine.atlas("swiss").net
    return float(max(c for _, c in engine.paint_in_order(net, engine.peeled_order(net), 7).steps))


CASES: tuple[Case, ...] = (
    Case(
        key="ring",
        unit="",
        expected=lambda: 4.0 * ((4 - 2) ** 5 - (4 - 2)),
        measured=lambda: float(engine.ways(engine.atlas("ring"), 4)),
        tolerance=0.0,
        sources=(_WHEEL,),
        setting=_setting("ring", "search", 4),
    ),
    Case(
        key="twelve",
        unit="",
        expected=lambda: 240.0,
        measured=lambda: float(engine.ways(engine.atlas("twelve"), 4)),
        tolerance=0.0,
        sources=(_ICOSAHEDRON,),
        setting=_setting("twelve", "search", 4),
    ),
    Case(
        key="edges",
        unit="",
        expected=lambda: 3.0 * 12 - 6,
        measured=lambda: float(engine.borders(engine.atlas("twelve").net)),
        tolerance=0.0,
        sources=(_SPARSE,),
        setting=_setting("twelve", "peeled", 6),
        derived=True,
    ),
    Case(
        key="schwyz",
        unit="",
        # Three for the odd ring of the seven, one for Schwyz.
        expected=lambda: 3.0 + 1,
        measured=lambda: float(engine.fewest(engine.atlas("swiss"))),
        tolerance=0.0,
        sources=(_NEVADA, _SCHWYZ),
        setting=_setting("swiss", "search", 4),
        derived=True,
    ),
    Case(
        key="bern",
        unit="",
        expected=lambda: float(len(_BERN_NEIGHBOURS)),
        measured=lambda: float(len(engine.atlas("swiss").net[engine.CANTONS.index("BE")])),
        tolerance=0.0,
        sources=(_BERN,),
        setting=_setting("swiss", "listed", 5),
    ),
    Case(
        key="peeled",
        unit="",
        expected=lambda: 3.0 + 1,
        measured=_peeled_colours,
        tolerance=0.0,
        sources=(_GREEDY,),
        setting=_setting("swiss", "peeled", 7),
        derived=True,
    ),
)
