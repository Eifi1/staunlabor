"""Two losing games that win, checked: game B's bad coin played 5/13 of the
time at ε = 0, and 245/709 of the time when A and B are switched at random,
against Parrondo, Harmer and Abbott's stationary distributions; its 0.3836 at
ε = 0.005, against Wikipedia's figure from the transition matrix; the best
pattern's rate of profit, ABABB's 3613392/47747645, against Ethier and Lee's
exact value of Dinis's sequence; and Harmer and Abbott's two-and-two after 100
games at ε = 0.005, its gain and the ε at which it stops winning, against their
Fig. 3 and its inset.

The task's references were written from memory and hold: Harmer and Abbott,
*Nature* 402, 864 (1999), read only in its first paragraph (the rest is behind
the publisher's paywall), and *Statistical Science* 14, 206 (1999), read in
full from the archived Project Euclid PDF; Wikipedia's "Parrondo's paradox".
The stationary distributions are Parrondo, Harmer and Abbott's (*Phys. Rev.
Lett.* 85, 5226, 2000), read on arXiv; the rates of profit Ethier and Lee's
(arXiv:1901.08257), the best sequence Dinis's (arXiv:1409.6497). Wikipedia's
0.3836 is credited to D. Minor (*College Mathematics Journal* 34, 15, 2003),
which was not read.

There is no time loop: the page draws the browser port (``simulate/parrondo.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' own figures, or read off their figure, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import parrondo as engine

_PRL_CITE = (
    "J. M. R. Parrondo, G. P. Harmer, D. Abbott, “New paradoxical games based on Brownian ratchets”, "
    "Phys. Rev. Lett. 85, 5226–5229 (2000); arXiv:cond-mat/0003386v4, p. 2"
)
_PRL_URL = "https://arxiv.org/abs/cond-mat/0003386"
_STATSCI_CITE = "G. P. Harmer, D. Abbott, “Parrondo’s paradox”, Statistical Science 14(2), 206–213 (1999)"
_STATSCI_URL = "https://doi.org/10.1214/ss/1009212247"

_PRL_GAMES = Source(
    cite=_PRL_CITE,
    url=_PRL_URL,
    quote="For the choice, p = 1/2 − ϵ, p1 = 1/10 − ϵ, and p2 = 3/4 − ϵ, with ϵ > 0, the two games have a tendency "
    "to lose. More precisely ⟨X(t)⟩ is a decreasing function of the number of runs t. However, if in each run we "
    "randomly choose the game we play, then, for ϵ small enough, ⟨X(t)⟩ is an increasing function of t.",
)
_PRL_ALONE = Source(
    cite=_PRL_CITE,
    url=_PRL_URL,
    quote="We see that the probability of X(t) being multiple of three is bigger than 1/3, due to the very rules of "
    "game B. The precise value of the equilibrium probability can be calculated by defining the Markov process "
    "Y(t) ≡ X(t) mod 3, which only takes on three values, Y(t) = 0, 1, 2. The stationary distribution for Y(t), "
    "when ϵ = 0 is given by: π0 = 5/13; π1 = 2/13; π2 = 6/13. The fairness of the game is indicated by "
    "π0 p1 + (π1 + π2)p2 = 1/2.",
)
_PRL_SWITCHED = Source(
    cite=_PRL_CITE,
    url=_PRL_URL,
    quote="When coin A comes to play, the stationary distribution changes. For instance, if games A and B are "
    "switched at random, one has: π0′ = 245/709; π1′ = 180/709; π2′ = 284/709. The game is no longer fair because "
    "π0′ = 245/709 = 0.346 is closer to 1/3 than π0 = 0.385, for the “bad coin” and now the “good coin,” B2, is "
    "played more often than before.",
)
_WIKI = Source(
    cite="Wikipedia, “Parrondo's paradox”, §Coin-tossing example",
    url="https://en.wikipedia.org/wiki/Parrondo%27s_paradox",
    quote="Harmer and Abbott show via simulation that if M = 3 and ϵ = 0.005, Game B is an almost surely losing "
    "game as well. In fact, Game B is a Markov chain, and an analysis of its state transition matrix (again with "
    "M=3) shows that the steady state probability of using coin 2 is 0.3836, and that of using coin 3 is 0.6164.",
)
_ETHIER = Source(
    cite="S. N. Ethier, J. Lee, “How strong can the Parrondo effect be?”, arXiv:1901.08257 (2019), §1, eq. (3)",
    url="https://arxiv.org/abs/1901.08257",
    quote="Dinis (2008) found that the pattern ABABB has the highest rate of profit, namely "
    "µ(ABABB) = 3613392/47747645 ≈ 0.0756769.",
)
_DINIS = Source(
    cite="L. Dinis, “Optimal sequence for Parrondo games”, Phys. Rev. E 77, 021124 (2008); arXiv:1409.6497, abstract",
    url="https://arxiv.org/abs/1409.6497",
    quote="The algorithm can be used to find the optimal sequence for any finite number of turns or in the steady "
    "state, showing that ABABB. . . is the sequence with the highest steady state average gain.",
)
_STATSCI_GAMES = Source(
    cite=f"{_STATSCI_CITE}, §1.2, eq. (5), p. 208",
    url=_STATSCI_URL,
    quote="Game B is a little more complex and can be generally described by the following statement. If the "
    "present capital is a multiple of M, then the chance of winning is p1, if not, then the chance of winning is "
    "p2. Substituting Parrondo’s original numbers for these variables, M = 3, p1 = 1/10 − ε and p2 = 3/4 − ε, "
    "gives game B as",
)
_STATSCI_FIG3 = Source(
    cite=f"{_STATSCI_CITE}, §2 and Fig. 3, p. 209",
    url=_STATSCI_URL,
    quote="Consider the scenario if we start switching between the two losing games, play two games of A, two games "
    "of B, two of A, and so on. … The result, which is quite counter intuitive, is that we start winning. … "
    "FIG. 3. The main plot shows the effect of playing A and B individually and the effect of switching between "
    "games A and B. The simulation was performed by playing (A^a_0.005 B^b_0.005)^(100/a+b)(0) and averaged over "
    "50,000 trails. The values of a and b are shown by the vectors [a, b].",
)
_STATSCI_CRITICAL = Source(
    cite=f"{_STATSCI_CITE}, §3, p. 211, and the caption of Fig. 3, p. 209",
    url=_STATSCI_URL,
    quote="As ε is increased, the gain falls until a critical value of ε is reached. This is about 0.012 (see the "
    "inset of Figure 3.) when alternating the games no longer produces a winning expectation. … That is, the inset "
    "shows the outcome after the 100th game is played.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_ALONE = 5 / 13
_SWITCHED = 245 / 709
_STEADY = 0.3836
_BEST = 3613392 / 47747645
#: Read off Fig. 3 at 100 games: the [2,2] line ends at 1.37 (the 400-dpi scan,
#: 244 pixels a unit between the grid lines at 1.0 and 1.5).
_TWO_TWO = 1.37
_CRITICAL = 0.012
_ROUNDS = 100


def _setting(epsilon: float, pattern: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: ε, the pattern and Harmer and Abbott's 100 games."""
    return {"epsilon": epsilon, "pattern": pattern, "rounds": float(_ROUNDS)}


def _shown(epsilon: float, pattern: str) -> engine.ParrondoFigures:
    return engine.figures(engine.Games(epsilon=epsilon, pattern=pattern), _ROUNDS)


def _bad(epsilon: float, pattern: str) -> float:
    share = _shown(epsilon, pattern).bad_share
    assert share is not None
    return share


def _critical() -> float:
    critical = _shown(0.005, "AABB").critical_rounds
    assert critical is not None
    return critical


CASES: tuple[Case, ...] = (
    Case(
        key="alone",
        unit="",
        # Game B alone at ε = 0: the bad coin 5/13 = 38.46 % of the time, not a third.
        expected=lambda: _ALONE,
        measured=lambda: _bad(0.0, "B"),
        # The page's principal minors against the source's fraction: rounding only.
        tolerance=1e-12,
        sources=(_PRL_ALONE, _PRL_GAMES),
        setting=_setting(0.0, "B"),
    ),
    Case(
        key="switched",
        unit="",
        # A or B by a fair coin at ε = 0: the bad coin 245/709 = 34.56 % of the time.
        expected=lambda: _SWITCHED,
        measured=lambda: _bad(0.0, "random"),
        tolerance=1e-12,
        sources=(_PRL_SWITCHED, _PRL_GAMES),
        setting=_setting(0.0, "random"),
    ),
    Case(
        key="steady",
        unit="",
        # Game B alone at ε = 0.005: coin 2, the bad one, 0.3836 of the time.
        expected=lambda: _STEADY,
        measured=lambda: _bad(0.005, "B"),
        # The source's four digits: half a unit in the last, 0.00005 of 0.3836.
        tolerance=1.5e-4,
        sources=(_WIKI, _STATSCI_GAMES),
        setting=_setting(0.005, "B"),
    ),
    Case(
        key="best",
        unit="",
        # ABABB at ε = 0: 3613392/47747645 = 0.0756769 units a round in the long run.
        expected=lambda: _BEST,
        measured=lambda: _shown(0.0, "ABABB").rate,
        tolerance=1e-9,
        sources=(_ETHIER, _DINIS),
        setting=_setting(0.0, "ABABB"),
    ),
    Case(
        key="two_two",
        unit="",
        # AABB at ε = 0.005 from naught: Fig. 3's [2,2] at 1.37 after 100 games.
        expected=lambda: _TWO_TWO,
        measured=lambda: _shown(0.005, "AABB").mean,
        # Their 50 000 runs leave the mean of 100 games ±0.045 (a standard error),
        # the reading ±0.02: a tenth, three standard errors and the reading.
        tolerance=0.1,
        sources=(_STATSCI_FIG3, _STATSCI_GAMES),
        setting=_setting(0.005, "AABB"),
    ),
    Case(
        key="critical",
        unit="",
        # AABB after 100 games from naught wins up to ε = 0.012, the source's "about 0.012".
        expected=lambda: _CRITICAL,
        measured=_critical,
        # "About": the inset's ticks are 0.005 apart, read to a tenth of one.
        tolerance=0.05,
        sources=(_STATSCI_CRITICAL, _STATSCI_FIG3),
        setting=_setting(0.012, "AABB"),
    ),
)
