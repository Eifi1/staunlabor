"""The cicadas' checks: the 221 years of 13 and 17, a rival whose cycle divides the swarm's, the neighbouring prime, a shared
divisor, even cycles in odd and even years, and the mean over all starts.

The expected values are the sources' own or worked out here from their formulas, not by the engine's functions."""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import periodical_cicadas as engine

_CITE_MARKUS = (
    "M. Markus, O. Schulz, E. Goles, “Prey population cycles are stable in an evolutionary model if and only if their periods "
    "are prime”, ScienceAsia 28 (2002) 199–203"
)
_MARKUS = "https://www.scienceasia.org/2002.28.n3/v28_199_203.pdf"
_CITE_TOIVONEN = (
    "J. Toivonen, L. Fromhage, “Hybridization selects for prime-numbered life cycles in Magicicada”, Ecology and Evolution 10 "
    "(2020) 5259–5269"
)
_TOIVONEN = "https://pmc.ncbi.nlm.nih.gov/articles/PMC7319174/"

_TOGETHER = Source(
    cite="Y. Tanaka, J. Yoshimura, C. Simon, J. R. Cooley, K. Tainaka, “Allee effect in the selection for prime-numbered cycles "
    "in periodical cicadas”, PNAS 106 (2009) 8975–8979",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2690011/",
    quote="The fact that the two extant Magicicada life cycles (13 or 17 years) are prime-numbered means that where broods of "
    "different life cycles are adjacent, coemergences of adults occur rarely (only once every 221 years).",
)
_DIVIDES = Source(
    cite=_CITE_MARKUS,
    url=_MARKUS,
    quote="gcd(XM, YN) = XM, implying that Fy(XM, YN) = − 1 … it is - 1 if both predators and prey are present",
)
_FITNESS = Source(
    cite=_CITE_MARKUS,
    url=_MARKUS,
    quote="Analogously, we obtain the prey fitness Fy(X, Y) = 1 - 2gcd(X, Y)/X.",
)
_NEVER = Source(
    cite=_CITE_TOIVONEN,
    url=_TOIVONEN,
    quote="any two even‐numbered life cycles never coemerge when one life cycle emerges on odd years, and the other on even years",
)
_ON_AVERAGE = Source(
    cite=_CITE_TOIVONEN,
    url=_TOIVONEN,
    quote="We show that generally prime‐numbered cycles do not coemerge less often than nonprime‐numbered cycles and thus they "
    "do not appear to have any discernible advantage.",
)


def _page(cycle: int, rival: int, start: int = 0) -> engine.CicadasFigures:
    return engine.figures(engine.Cicadas(cycle=cycle, rival=rival, start=start))


def _met_percent(fitness: float) -> float:
    """A swarm met counts −1 and one not met +1, so the mean F leaves (1 − F)/2 of them met."""
    return 100 * (1 - fitness) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="together",
        unit="a",
        expected=lambda: 221.0,
        measured=lambda: float(_page(17, 13).multiple),
        tolerance=1e-9,
        sources=(_TOGETHER,),
        setting={"cycle": 17, "rival": 13, "start": 0},
    ),
    Case(
        key="divides",
        unit="%",
        # A fitness of −1: met every time.
        expected=lambda: 100.0,
        measured=lambda: _page(16, 8).share_percent,
        tolerance=1e-9,
        sources=(_DIVIDES,),
        setting={"cycle": 16, "rival": 8, "start": 0},
    ),
    Case(
        key="neighbour",
        unit="%",
        # F = 1 − 2 · 1/8 = 0.75, so 12.5 %.
        expected=lambda: _met_percent(1 - 2 * 1 / 8),
        measured=lambda: _page(17, 8).share_percent,
        tolerance=1e-9,
        sources=(_FITNESS,),
        derived=True,
        setting={"cycle": 17, "rival": 8, "start": 0},
    ),
    Case(
        key="shared",
        unit="%",
        # The greatest common divisor of 15 and 6 is 3: F = 1 − 2 · 3/6 = 0, so 50 %.
        expected=lambda: _met_percent(1 - 2 * 3 / 6),
        measured=lambda: _page(15, 6).share_percent,
        tolerance=1e-9,
        sources=(_FITNESS,),
        derived=True,
        setting={"cycle": 15, "rival": 6, "start": 0},
    ),
    Case(
        key="never",
        unit="%",
        expected=lambda: 0.0,
        measured=lambda: _page(14, 4, 1).share_percent,
        tolerance=1e-9,
        sources=(_NEVER,),
        setting={"cycle": 14, "rival": 4, "start": 1},
    ),
    Case(
        key="average",
        unit="%",
        # Of six starts one meets every swarm of 12 years and five none: 100/6 %, as for 17 years.
        expected=lambda: (100 + 5 * 0) / 6,
        measured=lambda: _page(12, 6, 0).average_percent,
        tolerance=1e-9,
        sources=(_ON_AVERAGE,),
        derived=True,
        setting={"cycle": 12, "rival": 6, "start": 0},
    ),
)
