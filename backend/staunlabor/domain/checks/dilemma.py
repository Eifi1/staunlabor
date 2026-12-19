"""The prisoner's dilemma, checked: always defect against tit for tat where
Axelrod and Hamilton's condition (1) is an equality, a half for ``w``, against
their ``T + wP/(1 − w)`` and ``R/(1 − w)``; two tit for tats with mistakes in a
long game, against Imhof, Fudenberg and Nowak's ``(R + S + T + P)/4``; two
win-stay, lose-shifts with mistakes, against the first order of their matrix
(B.1); always defect against win-stay, lose-shift, against the same matrix's
``(P + T)/2``; generous tit for tat's forgiveness, against Molander's formula
in the *Stanford Encyclopedia of Philosophy*; and the share of always defect
after one generation of the one-shot game, against the encyclopedia's
proportional fitness rule with Axelrod and Hamilton's payoffs.

The task's references were written from memory. Axelrod and Hamilton 1981 was
read in the authors' copy (the University of Michigan's), its page 1393 from
the scan. Axelrod's two papers of 1980 (*J. Conflict Resolution* 24, 3 and
379) and his book of 1984 were not read: what this page takes from them comes
through the 1981 paper (200 moves, 14 entries and a random one, ``w =
.99654``) and Wikipedia. Nowak and Sigmund 1993 was read in its abstract only
(the letter is behind Nature's paywall); its strategy's rule and its weakness
against always defect come from Imhof, Fudenberg and Nowak 2007, read in full
at PubMed Central. The encyclopedia's "after 25% of an opponent's defections"
for 5, 3, 1, 0 does not follow from its own formula, which gives a third; the
case uses the formula.

There is no time loop: the page draws the browser port (``simulate/dilemma.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's linear solve.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dilemma as engine

_URL_AH = "https://websites.umich.edu/axe/research/Axelrod%20and%20Hamilton%20EC%201981.pdf"
_CITE_AH = "R. Axelrod, W. D. Hamilton, “The Evolution of Cooperation”, Science 211, 1390–1396 (1981)"
_URL_IFN = "https://pmc.ncbi.nlm.nih.gov/articles/PMC2460568/"
_CITE_IFN = (
    "L. A. Imhof, D. Fudenberg, M. A. Nowak, “Tit-for-tat or Win-stay, Lose-shift?”, "
    "J. Theor. Biol. 247, 574–580 (2007), author manuscript at PubMed Central"
)
_URL_SEP = "https://plato.stanford.edu/entries/prisoner-dilemma/"
_CITE_SEP = "S. Kuhn, “Prisoner's Dilemma”, Stanford Encyclopedia of Philosophy (revision of 24 October 2025)"

_FIG1 = Source(
    cite=f"{_CITE_AH}, p. 1392, Fig. 1",
    url=_URL_AH,
    quote="R=3 Reward for mutual cooperation … S=0 Sucker's payoff … T=5 Temptation to defect … P=1 Punishment "
    "for mutual defection. Fig. 1. The Prisoner's Dilemma game. The payoff to player A is shown with illustrative "
    "numerical values. The game is defined by T > R > P > S and R > (S + T)/2.",
)
_INVADE = Source(
    cite=f"{_CITE_AH}, p. 1393",
    url=_URL_AH,
    quote="When TIT FOR TAT plays another TIT FOR TAT, it gets a payoff of R each move for a total of R + wR + "
    "w²R . . . , which is R/(1 − w). ALL D playing with TIT FOR TAT gets T on the first move and P thereafter, so "
    "it cannot invade TIT FOR TAT if R/(1 − w) ≥ T + wP/(1 − w)",
)
_STABLE = Source(
    cite=f"{_CITE_AH}, p. 1393, (1)",
    url=_URL_AH,
    quote="neither of these two strategies (and hence no strategy at all) can invade TIT FOR TAT if and only if "
    "both w ≥ (T − R)/(T − P) and w ≥ (T − R)/(R − S) (1)",
)
_W = Source(
    cite=f"{_CITE_AH}, p. 1392",
    url=_URL_AH,
    quote="Our model is based on the more realistic assumption that the number of interactions is not fixed in "
    "advance. Instead, there is some probability, w, that after the current interaction the same two individuals "
    "will meet again.",
)
_ECHO = Source(
    cite=f"{_CITE_IFN}, §1",
    url=_URL_IFN,
    quote="If two TFT players interact with each other and one defects by mistake, then the other one will "
    "retaliate, which in turn leads to a sequence of alternating moves of cooperation and defection. In the "
    "presence of noise, in an infinitely repeated game, the expected payoff per round for TFT versus TFT is only "
    "(R + S + T + P)/4.",
)
_MATRIX = Source(
    cite=f"{_CITE_IFN}, Appendix B",
    url=_URL_IFN,
    quote="We now derive the payoffs for the strategies ALLC, ALLD, TFT and WSLS in the infinitely repeated PD when "
    "in each round each player makes an error with probability ε > 0. … Computing the ergodic distribution of the "
    "realized actions for each pair of strategies, we obtain the payoff matrix in (B.1), where all terms of "
    "order O(ε²) have been ignored.",
)
_WSLS_WSLS = Source(
    cite=f"{_CITE_IFN}, (B.1), row and column WSLS",
    url=_URL_IFN,
    quote="R + ε(T + 2P + S − 4R)",
)
_REPAIR = Source(
    cite=f"{_CITE_IFN}, Fig. 1",
    url=_URL_IFN,
    quote="WSLS cooperates against itself most of the time: A mistake by one of two players that use WSLS triggers a "
    "single round of punishment and then both return to cooperation.",
)
_ALLD_WSLS = Source(
    cite=f"{_CITE_IFN}, (B.1), row ALLD, column WSLS",
    url=_URL_IFN,
    quote="(P + T)/2 + (ε/2)(R + S − T − P)",
)
_EXPLOITED = Source(
    cite=f"{_CITE_IFN}, §1 and Appendix C",
    url=_URL_IFN,
    quote="However, WSLS is exploited by ALLD in every second round whereas TFT is not. … If (P + T)/2 > R, then "
    "ALLD strictly dominates WSLS",
)
_GENEROUS = Source(
    cite=f"{_CITE_SEP}, §15",
    url=_URL_SEP,
    quote="Molander calculates that when the mix is set so that, following a defection, one cooperates with "
    "probability g(R, P, T, S) = min{1 − (T − R)/(R − S), (R − P)/(T − P)}, the generous strategies will get the "
    "highest score with each other that is possible without allowing stingy strategies to do better against them "
    "than TFT does. Following Nowak and Sigmund, we label this strategy generous TFT, or GTFT.",
)
_REPLICATOR = Source(
    cite=f"{_CITE_SEP}, §16",
    url=_URL_SEP,
    quote="This amounts to the condition that the proportion p_i* of each strategy s_i in the successor population "
    "is determined by the equation p_i* = p_i(V_i / V), where V_i is the score of s_i in the current round and V is "
    "the average of all scores in the population. Thus every strategy that scores above the population average "
    "will increase in number and every one that scores below the average will decrease.",
)
_ONE_SHOT = Source(
    cite=f"{_CITE_AH}, p. 1392",
    url=_URL_AH,
    quote="In the case of the Prisoner's Dilemma played only once, no strategy can invade the strategy of pure "
    "defection. … So in the single-shot Prisoner's Dilemma, to defect always is an evolutionarily stable strategy.",
)

#: Fig. 1's payoffs, written out again by hand, not taken from the engine.
_T, _R, _P, _S = 5.0, 3.0, 1.0, 0.0
#: Where (1)'s first bound is an equality: (T − R)/(T − P).
_HALF = (_T - _R) / (_T - _P)
#: The longest game the page offers, 10 000 rounds on average.
_LONG = 0.9999
_SEVEN = engine.STRATEGIES
_PAGE = engine.Payoffs()


def _cell(eps: float, w: float, one: str, other: str) -> float:
    """What ``one`` gets a round against ``other`` in the page's table."""
    t = engine.figures(_SEVEN, _PAGE, eps, w, 0).tournament
    return t.table[_SEVEN.index(one)][_SEVEN.index(other)]


def _one_shot_share() -> float:
    """``p* = p·V/V̄`` for always defect after one generation of the single
    round, from equal shares, each pair's points read off Fig. 1: five of the
    seven open with C, always defect with D, random with either at a half."""
    opens_c = 5
    alld = (opens_c * _T + _P + (_T + _P) / 2) / 7
    nice = (opens_c * _R + _S + (_R + _S) / 2) / 7
    coin = (opens_c * (_R + _T) / 2 + (_S + _P) / 2 + (_R + _S + _T + _P) / 4) / 7
    mean = (alld + opens_c * nice + coin) / 7
    return alld / 7 / mean


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: no mistakes, Axelrod's w, his payoffs,
    tit for tat across the table, all seven in a population of 200
    generations, and what the case changes."""
    out: dict[str, float | str] = {
        "mistake": 0.0,
        "w": engine.AXELROD_W,
        "temptation": _T,
        "opponent": "tft",
        "generations": float(engine.START_GENERATIONS),
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="invade",
        unit="",
        # w = (5 − 3)/(5 − 1) = 0.5: always defect gets (1 − w)·(T + w·P/(1 − w)) = 2.5 + 0.5 = 3 a round,
        # as much as tit for tat against itself, R.
        expected=lambda: (1 - _HALF) * (_T + _HALF * _P / (1 - _HALF)),
        measured=lambda: _cell(0.0, _HALF, "alld", "tft"),
        # Four linear equations against two lines by hand: rounding only.
        tolerance=1e-12,
        sources=(_INVADE, _STABLE, _W, _FIG1),
        setting=_setting(w=_HALF),
    ),
    Case(
        key="echo",
        unit="",
        # (5 + 3 + 1 + 0)/4 = 2.25 a round, at a mistake in twenty moves.
        expected=lambda: (_R + _S + _T + _P) / 4,
        measured=lambda: _cell(0.05, _LONG, "tft", "tft"),
        # The source's game is endless; 10 000 rounds on average still remember the start: 0.035 % above.
        tolerance=1e-3,
        sources=(_ECHO, _MATRIX, _FIG1),
        setting=_setting(mistake=0.05, w=_LONG, opponent="tft"),
    ),
    Case(
        key="repair",
        unit="",
        # 3 + 0.01·(5 + 2 + 0 − 12) = 2.95 a round.
        expected=lambda: _R + 0.01 * (_T + 2 * _P + _S - 4 * _R),
        measured=lambda: _cell(0.01, _LONG, "wsls", "wsls"),
        # The source keeps only the first order in ε; the next is 0.04 % here.
        tolerance=1e-3,
        sources=(_WSLS_WSLS, _MATRIX, _REPAIR, _FIG1),
        setting=_setting(mistake=0.01, w=_LONG, opponent="wsls"),
    ),
    Case(
        key="exploited",
        unit="",
        # (1 + 5)/2 = 3 a round, without mistakes: as much as win-stay, lose-shift gets from its own kind.
        expected=lambda: (_P + _T) / 2,
        measured=lambda: _cell(0.0, _LONG, "alld", "wsls"),
        # A game of 10 000 rounds on average opens with T: (T + wP)/(1 + w) is 3.3·10⁻⁵ above.
        tolerance=1e-4,
        sources=(_ALLD_WSLS, _EXPLOITED, _MATRIX, _FIG1),
        setting=_setting(w=_LONG, opponent="wsls"),
    ),
    Case(
        key="generous",
        unit="",
        # min{1 − 2/3, 2/4} = 1/3.
        expected=lambda: min(1 - (_T - _R) / (_R - _S), (_R - _P) / (_T - _P)),
        measured=lambda: engine.figures(_SEVEN, _PAGE, 0.0, engine.AXELROD_W, 0).generosity,
        # The same formula by another hand.
        tolerance=1e-12,
        sources=(_GENEROUS, _FIG1),
        setting=_setting(opponent="gtft"),
    ),
    Case(
        key="one_shot",
        unit="",
        # V = 29/7 for always defect, 16.5/7 for the five that open with C, 22.75/7 for random; V̄ = 134.25/49:
        # always defect's seventh grows to 29/134.25 = 0.2160.
        expected=_one_shot_share,
        measured=lambda: engine.figures(_SEVEN, _PAGE, 0.0, 0.0, 1).shares[_SEVEN.index("alld")],
        # Fractions by hand against a solve and a generation: rounding only.
        tolerance=1e-12,
        sources=(_REPLICATOR, _ONE_SHOT, _FIG1),
        setting=_setting(w=0.0, generations=1.0, opponent="alld"),
    ),
)
