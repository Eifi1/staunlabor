"""The shortest round trip, checked: the TSPLIB's fourteen towns against their
proven shortest tour; the 181,440 trips through ten towns, tried one by one; the
rule of the nearest pin against Johnson and McGeoch's average on a hundred random
pins; the additions of the exact method; the average of all trips; and twelve
pins on a circle, where the shortest trip is known beforehand.

The task's references were written from memory; all were read on 2026-12-22.
``burma14``'s lengths follow the TSPLIB's page of questions and answers, which
cuts the minutes off the degrees: its manual of 1995 rounds them, and so read the
shortest tour would come to 3454, not to the 3323 the manual itself lists.

Two cases are derived: the average of all trips, by counting the trips that hold
a leg, and the circle, from the shortest trip not crossing itself.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import travelling_salesman as engine

_URL_TSPLIB = "https://comopt.ifi.uni-heidelberg.de/software/TSPLIB95"
_URL_TSP = "https://en.wikipedia.org/wiki/Travelling_salesman_problem"
_URL_JOHNSON = "https://www.cs.ubc.ca/~hutter/previous-earg/EmpAlgReadingGroup/TSP-JohMcg97.pdf"

_BEST = Source(
    cite="G. Reinelt, TSPLIB, “Optimal solutions for symmetric TSPs”",
    url=f"{_URL_TSPLIB}/tsp/TSP-BEST.html",
    quote="However, due to enormous algorithmic progress all problems are now solved to optimality!! … burma14 : 3323",
)
_GEO = Source(
    cite="G. Reinelt, TSPLIB, “Questions and Answers”, on the lengths of type GEO",
    url=f"{_URL_TSPLIB}/tsp/TSPFAQ.html",
    quote="PI = 3.141592; deg = (int) x[i]; min = x[i] - deg; rad = PI * (deg + 5.0 * min / 3.0) / 180.0; … "
    "RRR = 6378.388; … dij = (int) ( RRR * acos( 0.5*((1.0+q1)*q2 - (1.0-q1)*q3) ) + 1.0);",
)
_CYCLES = Source(
    cite="Wikipedia, “Hamiltonian path”, §Properties",
    url="https://en.wikipedia.org/wiki/Hamiltonian_path",
    quote="The number of different Hamiltonian cycles in a complete undirected graph on n vertices is (n − 1)!/2",
)
_SEQUENCE = Source(
    cite="The On-Line Encyclopedia of Integer Sequences, A001710",
    url="https://oeis.org/A001710",
    quote="1, 1, 1, 3, 12, 60, 360, 2520, 20160, 181440, 1814400, 19958400, … For m >= 3, a(m-1) is the number of "
    "distinct Hamiltonian circuits in a complete simple graph with m vertices.",
)
_NEAREST = Source(
    cite="D. S. Johnson and L. A. McGeoch, “The Traveling Salesman Problem: A Case Study in Local Optimization” "
    "(the authors' version of 1995), table 1",
    url=_URL_JOHNSON,
    quote="Average Percent Excess over the Held-Karp Lower Bound … Random Euclidean Instances … N = 10² … NN 25.6",
)
_BOUND = Source(
    cite="Johnson and McGeoch, as before, §2.3",
    url=_URL_JOHNSON,
    quote="Let C_HK(N) be the expected ratio of the Held-Karp bound to √N for N-city random Euclidean instances. Then "
    "for N ≥ 100, C_HK(N) ∼ .70805 + .52229/N^0.5 + 1.31572/N − 3.07474/N^1.5",
)
_HELD_KARP = Source(
    cite="Wikipedia, “Held–Karp algorithm”, §Time",
    url="https://en.wikipedia.org/wiki/Held%E2%80%93Karp_algorithm",
    quote="for a total time across all subset sizes … = (n−1)(n−2) 2^{n−3} = Θ(n² 2ⁿ)",
)
_SIMPLE = Source(
    cite="Wikipedia, “Travelling salesman problem”, §Euclidean",
    url=_URL_TSP,
    quote="For points in the Euclidean plane, the optimal solution to the travelling salesman problem forms a simple "
    "polygon through all of the points",
)

#: The boards of a hundred pins the average is taken over.
_BOARDS = 200


@cache
def _all(n: int) -> engine.Search:
    km = engine.board("swiss", n).km
    # One more than there are: the search has to stop by itself.
    return engine.go_on(km, engine.begin(km), engine.tours(n) + 1)


def _nearest_over() -> float:
    boards = (engine.board("hundred", seed=engine.EXHIBIT_SEED + k) for k in range(_BOARDS))
    mean = sum(engine.length(b.km, engine.nearest(b.km, 0)) for b in boards) / _BOARDS
    n = engine.HUNDRED
    bound = (0.70805 + 0.52229 / n**0.5 + 1.31572 / n - 3.07474 / n**1.5) * math.sqrt(n) * engine.SIDE_KM
    return 100 * (mean / bound - 1)


def _mean() -> float:
    km = engine.board("swiss", 8).km
    # Every leg stands twice in the table, and is in 2/(n − 1) of the trips.
    return sum(sum(row) for row in km) / 2 * 2 / 7


CASES: tuple[Case, ...] = (
    Case(
        key="burma",
        unit="km",
        expected=lambda: 3323.0,
        measured=lambda: engine.shortest(engine.board("burma").km).km,
        # Whole kilometres, added.
        tolerance=1e-12,
        sources=(_BEST, _GEO),
        setting={"board": "burma", "lay": "shortest"},
    ),
    Case(
        key="tours",
        unit="",
        expected=lambda: 181_440.0,
        measured=lambda: float(_all(10).tried),
        tolerance=1e-12,
        sources=(_CYCLES, _SEQUENCE),
        setting={"board": "swiss", "n": 10.0, "tried": 181_440.0},
    ),
    Case(
        key="nearest",
        unit="%",
        expected=lambda: 25.6,
        measured=_nearest_over,
        # The mean of 200 boards scatters by some 0.6 points of 25.6, 2 %; their own by about as much and more.
        tolerance=0.08,
        sources=(_NEAREST, _BOUND),
        setting={"board": "hundred", "seed": float(engine.EXHIBIT_SEED), "lay": "nearest"},
    ),
    Case(
        key="steps",
        unit="",
        expected=lambda: 11 * 10 * 2.0**9,
        measured=lambda: float(engine.shortest(engine.board("swiss", 12).km).steps),
        tolerance=1e-12,
        sources=(_HELD_KARP,),
        setting={"board": "swiss", "n": 12.0, "lay": "shortest"},
    ),
    Case(
        key="mean",
        unit="km",
        expected=_mean,
        measured=lambda: _all(8).sum_km / _all(8).tried,
        # Exact but for the doubles' last digits.
        tolerance=1e-9,
        sources=(_CYCLES,),
        setting={"board": "swiss", "n": 8.0, "tried": 2520.0},
        derived=True,
    ),
    Case(
        key="ring",
        unit="km",
        expected=lambda: 2 * 12 * 100 * math.sin(math.pi / 12),
        measured=lambda: engine.shortest(engine.board("ring", 12).km).km,
        tolerance=1e-9,
        sources=(_SIMPLE,),
        setting={"board": "ring", "n": 12.0, "lay": "shortest"},
        derived=True,
    ),
)
