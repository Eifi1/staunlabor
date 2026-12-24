"""Two coins that made no agreement (the page ``entangled``): a game two partners
play without a word between them, which any plan wins three times in four and a
pair of entangled particles 85 times in a hundred.

**The game** is Clauser, Horne, Shimony and Holt's inequality told as one (Cleve,
Høyer, Toner and Watrous, *Consequences and limits of nonlocal strategies*, 2004,
arXiv quant-ph/0404076, §3.1; Wikipedia, "CHSH inequality", §CHSH game). A referee
throws two fair coins and hands each partner a card, circle or star. Each lays
down a coin, heads or tails, knowing only the own card. They win if the coins show
the same, except where both cards are stars: there the coins have to differ. In
the sources' bits: ``a ⊕ b = x ∧ y``.

**A plan** says what each lays at each card, so there are ``4 · 4 = 16`` pairs of
plans (:data:`PLANS`). Go round the four pairs of cards: at three of them the coins
are to be the same, so all four entries are, and at the fourth they must differ.
An odd number of the four is lost, one or three (:func:`plan_wins`; derived, and
gone through one by one). Plans drawn by chance the two share are a mixture of the
sixteen and win no more (Wikipedia, §Optimal classical strategy, which counts "at
most 8" strategies where its own numbers, four a player, make sixteen).

**The pair.** Each partner has one particle of a pair in the state ``(|00⟩ +
|11⟩)/√2``, here two photons, and measures it behind a filter turned to an angle
that depends on the card: found along it, heads, found across it, tails. By
quantum mechanics the two coins are the same with the chance ``cos²(α − β)``
(Cleve et al., §3.2), so filters at 0° and 45° against 22.5° and −22.5° win every
pair of cards with ``cos²(π/8)`` = 0.854, the most quantum mechanics allows
(Tsirelson). :func:`joint` works the four outcomes out from the state itself, so
that each partner's own coin is fair whatever the other does is a result, not an
assumption: no message can be sent so.

**A pair that is not perfect** is mixed with pure noise, a Werner state: with the
weight ``purity`` the entangled pair, else two coins that know nothing of each
other. It beats every plan only from ``1/√2`` = 0.707 on (Acín, Gisin and Toner
2006, arXiv quant-ph/0606138).

**The laboratories** (:data:`LABS`) report the sum of correlations ``S``, at most 2
for any plan; if the four pairs of cards come equally often the share won is ``1/2
+ S/8``. Hensen et al. (Delft 2015, arXiv 1508.05949) won 196 of 245 rounds;
:func:`luck` is the chance that the best plan does that well, 0.039 as they give.

**A note in each pocket** (:func:`note_same`): the trick's comparison. Both carry
the same direction, drawn anew for every pair, and lay heads if the filter stands
within 45° of it. Their coins are the same with ``1 − θ/90°``, a straight line:
three steps of 22.5° cost a quarter each, and at 67.5° they still agree in a
quarter of the pairs: three wins in four (derived).

**One round** is drawn from a seed (Mulberry32, three draws a round: the two cards,
then one of the four outcomes). To draw it the program has to look at both cards
at once, which the partners cannot: a program split into two halves without a link
between them is a plan, and wins at most three rounds in four.

**What it leaves out:** photons that are lost and detectors that miss them, which
the real experiments had to rule out as a way to cheat; the time a signal would
need between the two; and what the result means: it excludes that both answers were
fixed beforehand and that nothing passed between the partners, together, for cards
drawn freely. Which of these to give up is not decided by it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import product

HEADS = "H"
TAILS = "T"
#: Every pair of plans: the left partner's coin at the circle and at the star, then the right one's.
PLANS = tuple("".join(p) for p in product((HEADS, TAILS), repeat=4))
#: The four pairs of cards, left then right: 0 the circle, 1 the star.
CARDS = ((0, 0), (0, 1), (1, 0), (1, 1))
#: The most any plan wins.
PLAN_WIN = 0.75
#: Filters stand between these angles, degrees.
MOST_DEG = 90.0
#: The most rounds the page plays, and its first round's seed: the year of Bell's paper.
MOST_ROUNDS = 10_000
EXHIBIT_SEED = 1964
#: How many standard errors tell the pair from the best plan.
TELL_ERRORS = 3
#: A share this little above three quarters is rounding.
_ROUNDING = 1e-12

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
_DRAWS = 3


@dataclass(frozen=True)
class Game:
    """Who plays and how: by a plan, or with a pair of particles behind four filters."""

    #: ``plan`` or ``pair``.
    partners: str = "plan"
    #: One of :data:`PLANS`.
    plan: str = "HHHH"
    #: The filters' angles at each partner's cards, degrees.
    left_circle_deg: float = 0.0
    left_star_deg: float = 45.0
    right_circle_deg: float = 22.5
    right_star_deg: float = -22.5
    #: The entangled pair's weight, the rest noise.
    purity: float = 1.0


@dataclass(frozen=True)
class Lab:
    """A real experiment: its sum of correlations, that one's standard error, the metres between the two."""

    s: float
    error: float
    metres: float


#: Hensen et al. 2015 (Delft); Storz et al. 2023 (ETH Zurich).
LABS = {
    "delft": Lab(s=2.42, error=0.20, metres=1280.0),
    "zurich": Lab(s=2.0747, error=0.0033, metres=30.0),
}
#: Delft's rounds, and how many of them were won.
DELFT_ROUNDS = 245
DELFT_WON = 196


@dataclass(frozen=True)
class EntangledFigures:
    """What the page reads off a game before a round is played."""

    #: The chance to win at each of :data:`CARDS`, and over all of them.
    wins: tuple[float, float, float, float]
    win: float
    #: The laboratories' sum of correlations, at most 2 for any plan.
    s: float
    #: How often each partner's own coin shows heads.
    left_heads: float
    right_heads: float
    #: The most that one partner's card changes the other's share of heads.
    signal: float
    #: Rounds after which, on average, the wins lie three standard errors above
    #: the best plan's; none if they never do.
    tell: int | None


@dataclass(frozen=True)
class Round:
    """One round: each partner's card (0 circle, 1 star) and coin, and whether they won."""

    left_card: int
    right_card: int
    left_coin: str
    right_coin: str
    won: bool


@dataclass(frozen=True)
class Tally:
    """Many rounds: played and won at each of :data:`CARDS`, each partner's heads,
    and the wins after every round."""

    played: tuple[int, int, int, int]
    won: tuple[int, int, int, int]
    left_heads: int
    right_heads: int
    running: tuple[int, ...]


def _checked(game: Game) -> None:
    if game.partners not in ("plan", "pair"):
        raise ValueError("the partners have a plan or a pair")
    if game.plan not in PLANS:
        raise ValueError(f"a plan is four coins, each {HEADS} or {TAILS}")
    angles = (game.left_circle_deg, game.left_star_deg, game.right_circle_deg, game.right_star_deg)
    if not all(-MOST_DEG <= angle <= MOST_DEG for angle in angles):
        raise ValueError(f"a filter stands between -{MOST_DEG:.0f} and {MOST_DEG:.0f} degrees")
    if not 0 <= game.purity <= 1:
        raise ValueError("a pair's purity is a share, 0 to 1")


def _whole(value: int, low: int, high: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{what} is a whole number from {low} to {high}")


def _wins(left: str, right: str, x: int, y: int) -> bool:
    """The rule: the same coins, except where both cards are stars."""
    return (left == right) != (x == 1 and y == 1)


def plan_wins(plan: str) -> int:
    """How many of the four pairs of cards a plan wins: three or one."""
    if plan not in PLANS:
        raise ValueError(f"a plan is four coins, each {HEADS} or {TAILS}")
    return sum(_wins(plan[x], plan[2 + y], x, y) for x, y in CARDS)


def _filters(game: Game, x: int, y: int) -> tuple[float, float]:
    """The two filters' angles at these cards, radians."""
    left = game.left_star_deg if x else game.left_circle_deg
    right = game.right_star_deg if y else game.right_circle_deg
    return left * math.pi / 180, right * math.pi / 180


def _outcomes(game: Game, x: int, y: int) -> tuple[float, float, float, float]:
    if game.partners == "plan":
        laid = game.plan[x] + game.plan[2 + y]
        return (float(laid == "HH"), float(laid == "HT"), float(laid == "TH"), float(laid == "TT"))
    alpha, beta = _filters(game, x, y)
    left = ((math.cos(alpha), math.sin(alpha)), (-math.sin(alpha), math.cos(alpha)))
    right = ((math.cos(beta), math.sin(beta)), (-math.sin(beta), math.cos(beta)))
    chances = []
    for u in left:
        for v in right:
            # The state (|00> + |11>)/sqrt 2 seen along u on the left and v on the right.
            amplitude = (u[0] * v[0] + u[1] * v[1]) / math.sqrt(2)
            chances.append(game.purity * amplitude * amplitude + (1 - game.purity) / 4)
    return (chances[0], chances[1], chances[2], chances[3])


def joint(game: Game, x: int, y: int) -> tuple[float, float, float, float]:
    """The chances of heads-heads, heads-tails, tails-heads and tails-tails at the cards ``x``, ``y``."""
    _checked(game)
    if (x, y) not in CARDS:
        raise ValueError("a card is 0, the circle, or 1, the star")
    return _outcomes(game, x, y)


def same_chance(deg: float, purity: float = 1.0) -> float:
    """How often a pair's two coins are the same with ``deg`` degrees between the filters."""
    return (1 + purity * math.cos(2 * deg * math.pi / 180)) / 2


def note_same(deg: float) -> float:
    """The same for two notes with one direction drawn by chance: a straight line, 1 at 0° to 0 at 90°."""
    if not 0 <= deg <= MOST_DEG:
        raise ValueError(f"the filters stand 0 to {MOST_DEG:.0f} degrees apart")
    return 1 - deg / MOST_DEG


def lab_win(lab: str) -> tuple[float, float]:
    """A laboratory's share of rounds won and its standard error, from its ``S``."""
    if lab not in LABS:
        raise ValueError("the laboratories are delft and zurich")
    return (0.5 + LABS[lab].s / 8, LABS[lab].error / 8)


def _tell(win: float) -> int | None:
    lead = win - PLAN_WIN
    if lead <= _ROUNDING:
        return None
    return math.ceil(TELL_ERRORS * TELL_ERRORS * PLAN_WIN * (1 - PLAN_WIN) / (lead * lead))


def figures(game: Game) -> EntangledFigures:
    """The page's figures for a game."""
    _checked(game)
    outcomes = [_outcomes(game, x, y) for x, y in CARDS]
    same = [hh + tt for hh, _, _, tt in outcomes]
    wins = (same[0], same[1], same[2], 1 - same[3])
    win = (wins[0] + wins[1] + wins[2] + wins[3]) / 4
    left = [hh + ht for hh, ht, _, _ in outcomes]
    right = [hh + th for hh, _, th, _ in outcomes]
    changes = (left[0] - left[1], left[2] - left[3], right[0] - right[2], right[1] - right[3])
    return EntangledFigures(
        wins=wins,
        win=win,
        s=8 * win - 4,
        left_heads=(left[0] + left[1] + left[2] + left[3]) / 4,
        right_heads=(right[0] + right[1] + right[2] + right[3]) / 4,
        signal=max(abs(change) for change in changes),
        tell=_tell(win),
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _played(chances: list[tuple[float, float, float, float]], seed: int, index: int) -> Round:
    x = 0 if _draw(seed, _DRAWS * index) < 0.5 else 1
    y = 0 if _draw(seed, _DRAWS * index + 1) < 0.5 else 1
    hh, ht, th, _ = chances[2 * x + y]
    u = _draw(seed, _DRAWS * index + 2)
    left = HEADS if u < hh + ht else TAILS
    right = HEADS if u < hh or hh + ht <= u < hh + ht + th else TAILS
    return Round(left_card=x, right_card=y, left_coin=left, right_coin=right, won=_wins(left, right, x, y))


def round_at(game: Game, seed: int, index: int) -> Round:
    """Round ``index`` (from 0) of the game drawn from ``seed``."""
    _checked(game)
    _whole(seed, 0, _MASK, "a seed")
    _whole(index, 0, MOST_ROUNDS - 1, "a round")
    return _played([_outcomes(game, x, y) for x, y in CARDS], seed, index)


def tally(game: Game, seed: int, rounds: int) -> Tally:
    """The first ``rounds`` rounds of the game drawn from ``seed``, counted."""
    _checked(game)
    _whole(seed, 0, _MASK, "a seed")
    _whole(rounds, 0, MOST_ROUNDS, "the rounds")
    chances = [_outcomes(game, x, y) for x, y in CARDS]
    played = [0, 0, 0, 0]
    won = [0, 0, 0, 0]
    left = right = wins = 0
    running = []
    for index in range(rounds):
        r = _played(chances, seed, index)
        at = 2 * r.left_card + r.right_card
        played[at] += 1
        won[at] += r.won
        wins += r.won
        left += r.left_coin == HEADS
        right += r.right_coin == HEADS
        running.append(wins)
    return Tally(
        played=(played[0], played[1], played[2], played[3]),
        won=(won[0], won[1], won[2], won[3]),
        left_heads=left,
        right_heads=right,
        running=tuple(running),
    )


def luck(won: int, rounds: int) -> float:
    """The chance that the best plan wins ``won`` of ``rounds`` rounds or more:
    the tail of a binomial with three quarters, built from its likeliest count
    outwards and divided by the sum, so no term leaves the floats."""
    _whole(rounds, 0, MOST_ROUNDS, "the rounds")
    _whole(won, 0, rounds, "the rounds won")
    mode = min(rounds, math.floor((rounds + 1) * PLAN_WIN))
    odds = PLAN_WIN / (1 - PLAN_WIN)
    weights = [0.0] * (rounds + 1)
    weights[mode] = 1.0
    for k in range(mode, rounds):
        weights[k + 1] = weights[k] * (rounds - k) / (k + 1) * odds
    for k in range(mode, 0, -1):
        weights[k - 1] = weights[k] * k / (rounds - k + 1) / odds
    total = above = 0.0
    for k in range(rounds, -1, -1):
        total += weights[k]
        if k >= won:
            above += weights[k]
    return above / total
