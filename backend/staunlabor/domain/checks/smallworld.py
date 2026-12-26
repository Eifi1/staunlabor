"""A few long links, checked: the mean number of handshakes on a small ring, counted by hand; the two limits of the paper of 1998,
a large ring and links at random; the share of acquaintances who know each other, without a moved link and with a tenth of them
moved; and the letters of 1969, whose lengths were read off a figure, against the mean the paper gives.

What is measured is the engine's :func:`measure`, :func:`town` and :func:`letters`, which the browser port
(``simulate/smallworld.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import small_world as engine

_WATTS = "D. J. Watts, S. H. Strogatz, “Collective dynamics of ‘small-world’ networks”, Nature 393, 440–442 (1998)"
_WATTS_URL = "https://doi.org/10.1038/30918"
_SKETCH = Source(
    cite=f"{_WATTS}, captions of figures 1 and 2",
    url=_WATTS_URL,
    quote="We start with a ring of n vertices, each connected to its k nearest neighbours by undirected edges. (For clarity, n = 20 "
    "and k = 4 in the schematic examples shown here …) … Here L is defined as the number of edges in the shortest path between two "
    "vertices, averaged over all pairs of vertices.",
)
_LIMITS = Source(
    cite=f"{_WATTS}, p. 440",
    url=_WATTS_URL,
    quote="In this regime, we find that L ~ n/2k ≫ 1 and C ~ 3/4 as p → 0, while L ≈ L_random ~ ln(n)/ln(k) and "
    "C ≈ C_random ~ k/n ≪ 1 as p → 1.",
)
_CLIQUE = Source(
    cite="Wikipedia, “Watts–Strogatz model”, §Clustering coefficient",
    url="https://en.wikipedia.org/wiki/Watts%E2%80%93Strogatz_model",
    quote="For the ring lattice the clustering coefficient C(0) = 3(K−2)/(4(K−1)), and so tends to 3/4 as K grows, independently of "
    "the system size.",
)
_CUBED = Source(
    cite="A. Barrat, M. Weigt, “On the properties of small-world network models”, Eur. Phys. J. B 13, 547–560 (2000), §II.C, eq. 8",
    url="https://arxiv.org/abs/cond-mat/9903411",
    quote="The behaviour of C(p) is therefore very simply described by C(p) ≈ C(0)(1 − p)³, and the dependence on N is very small.",
)
_LETTERS = Source(
    cite="J. Travers, S. Milgram, “An Experimental Study of the Small World Problem”, Sociometry 32, 425–443 (1969), p. 431",
    url="https://www.cis.upenn.edu/~mkearns/teaching/NetworkedLife/travers_milgram.pdf",
    quote="“Chain length” is here defined as the number of intermediaries required to link starters and target. The mean of the "
    "distribution is 5.2 links.",
)

_SEED = engine.Setup().seed


def _net(people: int, friends: int, moved: int) -> engine.Net:
    return engine.measure(engine.town(people, engine.moves(people, friends, _SEED), moved))


CASES: tuple[Case, ...] = (
    Case(
        key="sketch",
        unit="",
        # The nine to one side are 1, 1, 2, 2, 3, 3, 4, 4, 5 handshakes away, those to the other side as well, the one across 5.
        expected=lambda: (2 * (1 + 1 + 2 + 2 + 3 + 3 + 4 + 4 + 5) + 5) / 19,
        measured=lambda: _net(20, 4, 0).mean,
        tolerance=1e-9,
        sources=(_SKETCH,),
        setting={"people": 20, "friends": 4, "moved": 0},
        derived=True,
    ),
    Case(
        key="ring",
        unit="",
        # 500/(2 · 10) = 25; the ring counts whole handshakes and gives 25.45. The rule is for large rings: 2 % allowed.
        expected=lambda: 500 / (2 * 10),
        measured=lambda: _net(500, 10, 0).mean,
        tolerance=0.02,
        sources=(_LIMITS,),
        setting={"people": 500, "friends": 10, "moved": 0},
    ),
    Case(
        key="clique",
        unit="",
        expected=lambda: 3 * (10 - 2) / (4 * (10 - 1)),
        measured=lambda: _net(500, 10, 0).clique,
        tolerance=1e-9,
        sources=(_CLIQUE,),
        setting={"people": 500, "friends": 10, "moved": 0},
    ),
    Case(
        key="cubed",
        unit="",
        # 2/3 · 0.9³ = 0.486; one town of 500 is not the mean of many, and corrections go as 1/n: 5 % allowed.
        expected=lambda: 2 / 3 * 0.9**3,
        measured=lambda: _net(500, 10, 250).clique,
        tolerance=0.05,
        sources=(_CUBED,),
        setting={"people": 500, "friends": 10, "moved": 250, "seed": _SEED},
    ),
    Case(
        key="random",
        unit="",
        # ln 500/ln 10 = 2.70 is how it grows, not an exact mean; the town gives 2.94: 10 % allowed.
        expected=lambda: math.log(500) / math.log(10),
        measured=lambda: _net(500, 10, 2500).mean,
        tolerance=0.1,
        sources=(_LIMITS,),
        setting={"people": 500, "friends": 10, "moved": 2500, "seed": _SEED},
    ),
    Case(
        key="letters",
        unit="",
        # 330 people in between over 64 letters are 5.16, which the paper rounds to 5.2.
        expected=lambda: 5.2,
        measured=engine.letters,
        tolerance=0.01,
        sources=(_LETTERS,),
        setting={},
    ),
)
