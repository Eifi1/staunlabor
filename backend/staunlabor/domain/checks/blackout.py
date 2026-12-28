"""The grid that goes dark, checked: how much a line takes over from its lost twin and how strong a tie has to be, against the lemmas of
Bernstein and others on their ring; the load that a factor of safety leaves; the N−1 rule, which has to hold for every line; and
derived, by hand: what the control room has to cut on the ring, and what is left once a station is cut off.

The page draws the browser port (``simulate/blackout.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the source's formulas and the grids' numbers, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import grid_cascade as engine

_PAPER = "A. Bernstein, D. Bienstock, D. Hay, M. Uzunoglu, G. Zussman, Power Grid Vulnerability to Geographically Correlated Failures (2012)"
_URL = "https://arxiv.org/abs/1206.1099"
_LEMMA = Source(
    cite=f"{_PAPER}, lemma 4.5",
    url=_URL,
    quote="Consider an M-ring, in which line (0, M) failed. Then, after the first iteration: (i) The flow along line (0, M)′ is 2M/(2M + 0.5).",
)
_COROLLARY = Source(
    cite=f"{_PAPER}, corollary 4.6",
    url=_URL,
    quote="An M-ring requires power capacity of 1/9 on its tie lines and a power capacity of 1 on its internal lines to withstand any "
    "failure of one line.",
)
_FACTOR = Source(
    cite=f"{_PAPER}, section V-A",
    url=_URL,
    quote="In this case, we solve (1)–(2) for the original grid graph (without failures) and set the power capacity to u_ij = K · f_ij, "
    "where K ≥ 1.",
)
_RULE = Source(
    cite=f"{_PAPER}, section V-A",
    url=_URL,
    quote="In this case, we solve (1)–(2) for N graphs, each resulting from a single line failure event. The power capacity is set to "
    "u_ij = K · max_r f^r_ij, where f^r_ij is the flow assigned to line (i, j) when considering the rth failure event.",
)
_UCTE = Source(
    cite="UCTE, Final Report of the Investigation Committee on the 28 September 2003 Blackout in Italy (April 2004), section 3.1",
    url="https://eepublicdownloads.entsoe.eu/clean-documents/pre2015/publications/ce/otherreports/20040427_UCTE_IC_Final_report.pdf",
    quote="It basically sets the requirement that a single incident should not jeopardize the secure operation of the interconnected network.",
)
_SHEDDING = Source(
    cite=f"{_PAPER}, section III",
    url=_URL,
    quote="Thus, within each component, we adjust the total demand to equal the total supply, by decreasing the demand (supply) by the "
    "same factor at all loads (generators).",
)
#: The ring's unit of power here, MW, and its M.
_UNIT = 1000.0
_M = 2


def _setting(grid: str, rule: str, reserve: float, cut: int, acts: str = "no") -> dict[str, float | str]:
    return {"grid": grid, "rule": rule, "use": 1.0, "reserve": reserve, "cut": cut, "acts": acts}


CASES: tuple[Case, ...] = (
    Case(
        key="twin",
        unit="MW",
        expected=lambda: _UNIT * 2 * _M / (2 * _M + 0.5),
        measured=lambda: engine.run(engine.Setup(grid="ring", reserve=0.8, cut=1))[1].flows[1],
        tolerance=1e-9,
        sources=(_LEMMA,),
        setting=_setting("ring", "even", 0.8, 1),
    ),
    Case(
        key="tie",
        unit="MW",
        expected=lambda: _UNIT / 9,
        measured=lambda: engine.limits("ring", "rule", 0.0)[4],
        tolerance=1e-9,
        sources=(_COROLLARY,),
        setting=_setting("ring", "rule", 0.0, 1),
    ),
    Case(
        key="factor",
        unit="",
        expected=lambda: 1 / 1.2,
        measured=lambda: engine.figures(engine.Setup(reserve=0.2)).fullest,
        tolerance=1e-9,
        sources=(_FACTOR,),
        setting=_setting("country", "even", 0.2, 0),
    ),
    Case(
        key="rule",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.by_chance("country", "rule", 0.0)[1],
        tolerance=1e-9,
        sources=(_RULE, _UCTE),
        setting=_setting("country", "rule", 0.0, 6),
    ),
    Case(
        key="shed",
        unit="",
        expected=lambda: 1 - 600 / (_UNIT * 8 / 9),
        measured=lambda: engine.figures(engine.Setup(grid="ring", reserve=0.2, cut=1, acts=True)).shed,
        tolerance=1e-9,
        sources=(_LEMMA, _FACTOR),
        derived=True,
        setting=_setting("ring", "even", 0.2, 1, "yes"),
    ),
    Case(
        key="island",
        unit="",
        expected=lambda: (1400 + 1500) / (1400 + 1500 + 2200),
        measured=lambda: engine.figures(engine.Setup(reserve=2.0, cut=6)).supplied,
        tolerance=1e-9,
        sources=(_SHEDDING,),
        derived=True,
        setting=_setting("country", "even", 2.0, 6),
    ),
)
