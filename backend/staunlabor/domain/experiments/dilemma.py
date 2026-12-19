"""The prisoner's dilemma, played again and again: two players choose each
round to cooperate (C) or to defect (D); strategies meet in a round robin, and
a population of them changes over generations, with and without mistakes.

**The game** (:class:`Payoffs`). Both cooperating get the reward ``R``, both
defecting the punishment ``P``; one who defects against a cooperator gets the
temptation ``T``, the cooperator the sucker's payoff ``S``. Axelrod and
Hamilton (*Science* 211, 1390, 1981, Fig. 1): "The game is defined by
T > R > P > S and R > (S + T)/2", with the illustrative values 5, 3, 1, 0,
which their tournaments used. Whatever the other does, defecting pays more in
one round, and both defecting is worse for both than both cooperating.

**The strategies** (:func:`rule`): seven, each its first move and, after that,
its chance to cooperate given the last round's two moves (its own first), as
the literature writes memory-one strategies (Imhof, Fudenberg and Nowak, *J.
Theor. Biol.* 247, 574, 2007): always cooperate, always defect; tit for tat
(cooperates first, then does what the other did, Rapoport's winner of both of
Axelrod's tournaments); generous tit for tat, which after a defection still
cooperates with ``g = min{1 − (T − R)/(R − S), (R − P)/(T − P)}`` (Molander
1985, as the *Stanford Encyclopedia of Philosophy*'s "Prisoner's Dilemma"
gives it; a third with 5, 3, 1, 0); win-stay, lose-shift or Pavlov (Nowak and
Sigmund, *Nature* 364, 56, 1993), which keeps its move after ``T`` or ``R``
and switches after ``P`` or ``S``; grim, which cooperates only after both
cooperated, and so once anyone defected defects for good (the memory-one
``(1, 0, 0, 0)``); and random, a coin each round (Axelrod's "totally random
strategy").

**Mistakes** (:func:`trembling`). Each move, the first too, comes out the
other way with chance ``ε``: a rule's chance to cooperate ``x`` becomes
``ε + (1 − 2ε)·x``. Both players see the moves as played.

**A match** (each pair of :func:`tournament`). After every round the game
goes on with chance ``w`` (Axelrod and Hamilton's "probability, w, that after
the current interaction the same two individuals will meet again"; Axelrod's
second round set ``w = .99654``), so it lasts ``1/(1 − w)`` rounds on average.
The last round's two moves are a Markov chain on four states (CC, CD, DC,
DD); with the start ``π₀`` and the step ``M`` the expected payoff of the whole
game is ``Σ wᵗ·π₀·Mᵗ·u = π₀·(I − wM)⁻¹·u``, solved exactly as four linear
equations, and the page shows it a round, times ``1 − w``. Without mistakes
this is Axelrod and Hamilton's ``R/(1 − w)`` and ``T + wP/(1 − w)``; with
mistakes and a long game it tends to the chain's steady state, Imhof et al.'s
matrix (B.1), whose first order in ``ε`` the checks use.

**The tournament** (:func:`tournament`): every strategy against every one,
itself too (Axelrod's round robin), its score the mean a round over its
partners. **The population** (:func:`ecology`): equal shares at first; each
generation a strategy's share grows in proportion to its score against the
population, ``p_i* = p_i·V_i/V`` (the *Stanford Encyclopedia*'s "proportional
fitness" rule, the replicator dynamics; Axelrod's "ecological analysis"). It is
Euler's step of the replicator equation ``ẋ_i = x_i·(f_i − φ)`` with the step
``1/φ`` (derived).

**The reader's game** (:func:`game`) and **a duel** (:func:`duel`) are played
move by move with a seeded generator of this module's own, Mulberry32
(galton's, dice's and the others', written again here so a change there
unchecks nothing here), whose 32-bit steps a browser repeats bit for bit; its
state is the seed plus one step per draw. Round ``i`` takes the four draws from
``4i`` on.

**What it leaves out.** Strategies that remember more than one round, learn,
or count rounds (with a known last round, defecting throughout is the only
stable answer: Axelrod and Hamilton); mistakes of seeing rather than of doing;
mutations that bring a strategy back once it has died out (a share once tiny
stays tiny); a finite population and its chance drift (Imhof et al.'s Moran
process); payoffs below naught (a share cannot grow by a negative score).
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal, cast

#: A move: cooperate or defect.
Move = Literal["C", "D"]
Strategy = Literal["allc", "alld", "tft", "gtft", "wsls", "grim", "random"]
#: The seven strategies, in the page's order.
STRATEGIES: tuple[Strategy, ...] = ("allc", "alld", "tft", "gtft", "wsls", "grim", "random")

#: Axelrod's second round: the chance that a move is not the last.
AXELROD_W = 0.99654
#: The most ``w``: a game of 10 000 rounds on average.
MOST_W = 0.9999
#: The most a move goes wrong: at a half every move is a coin.
MOST_MISTAKE = 0.5
#: The largest payoff the engine takes.
MOST_PAYOFF = 100.0
#: The longest game the reader plays, and the longest duel.
MOST_ROUNDS = 1000
#: The most generations the population is followed.
MOST_GENERATIONS = 2000
#: A share under a thousandth counts as died out, for the page's words.
GONE = 1e-3
#: The page's start: no mistakes, Axelrod's ``w``, tit for tat across the
#: table, 200 generations, and the reader's first game's seed, the year
#: Axelrod's first tournament was published.
START_MISTAKE = 0.0
START_W = AXELROD_W
START_OPPONENT: Strategy = "tft"
START_GENERATIONS = 200
EXHIBIT_SEED = 1980
#: Two points a round closer than this count as equal: at ``ε = ½`` every move
#: is a coin and every match a draw, which the solve gives only to rounding.
TIE = 1e-12
#: The trick's duels: 16 rounds, the first player slipping in the fourth.
DUEL_ROUNDS = 16
DUEL_SLIP = 3

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: The four states of a round, the player's own move first, and the same
#: states as the other player sees them.
_STATES: tuple[tuple[Move, Move], ...] = (("C", "C"), ("C", "D"), ("D", "C"), ("D", "D"))
_SEEN_BY_OTHER = (0, 2, 1, 3)


@dataclass(frozen=True)
class Payoffs:
    #: T, R, P, S: a round's points.
    temptation: float = 5.0
    reward: float = 3.0
    punishment: float = 1.0
    sucker: float = 0.0

    def __post_init__(self) -> None:
        t, r, p, s = self.temptation, self.reward, self.punishment, self.sucker
        values = (t, r, p, s)
        if not all(isinstance(v, (int, float)) and v == v and abs(v) <= MOST_PAYOFF for v in values):
            raise ValueError(f"a payoff is a number up to {MOST_PAYOFF:g}")
        if not t > r > p > s >= 0:
            raise ValueError("a dilemma needs T > R > P > S ≥ 0")
        if not 2 * r > t + s:
            raise ValueError("taking turns to exploit must pay less than cooperating: 2R > T + S")

    def points(self, state: int) -> float:
        """The player's points in state ``state`` (CC, CD, DC, DD)."""
        return (self.reward, self.sucker, self.temptation, self.punishment)[state]


@dataclass(frozen=True)
class Rule:
    """A memory-one strategy: its chance to cooperate in the first round, and
    after each of the last round's states (its own move first)."""

    first: float
    after: tuple[float, float, float, float]


@dataclass(frozen=True)
class Match:
    """What each player of a match gets a round, on average over the game."""

    first: float
    second: float


@dataclass(frozen=True)
class Tournament:
    names: tuple[Strategy, ...]
    #: ``table[i][j]``: what ``names[i]`` gets a round against ``names[j]``.
    table: tuple[tuple[float, ...], ...]
    #: The mean a round over all partners, itself included.
    scores: tuple[float, ...]
    #: 1 for the best; equal scores share a place.
    ranks: tuple[int, ...]
    #: Scores at least as much as its partner in every match, and never more.
    never_behind: tuple[bool, ...]
    never_ahead: tuple[bool, ...]


@dataclass(frozen=True)
class Round:
    #: The first player's move as meant and as played, the other's likewise.
    meant: Move
    mine: Move
    their_meant: Move
    theirs: Move
    my_points: float
    their_points: float


@dataclass(frozen=True)
class Game:
    rounds: tuple[Round, ...]
    #: The game ended after its last round.
    over: bool
    mine: float
    theirs: float


@dataclass(frozen=True)
class DilemmaFigures:
    tournament: Tournament
    #: The shares after the last generation, and the first generation each
    #: fell under :data:`GONE` (None if it never did).
    shares: tuple[float, ...]
    gone_at: tuple[int | None, ...]
    #: The strategy with the largest share at the end.
    leader: Strategy
    #: Generous tit for tat's chance to forgive.
    generosity: float


# ── checks ───────────────────────────────────────────────────────────────────


def _mistake(eps: float) -> None:
    if not (isinstance(eps, (int, float)) and 0 <= eps <= MOST_MISTAKE):
        raise ValueError(f"a mistake's chance is naught to {MOST_MISTAKE:g}")


def _go_on(w: float) -> None:
    if not (isinstance(w, (int, float)) and 0 <= w <= MOST_W):
        raise ValueError(f"the chance of another round is naught to {MOST_W:g}")


def _whole(n: int, most: int, what: str) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not 0 <= n <= most:
        raise ValueError(f"{what} are naught to {most} whole ones")


def _strategy(name: str) -> None:
    if name not in STRATEGIES:
        raise ValueError(f"no strategy {name!r}")


def _names(names: Sequence[str]) -> tuple[Strategy, ...]:
    for name in names:
        _strategy(name)
    if not names or len(set(names)) != len(names):
        raise ValueError("one to seven different strategies take part")
    return tuple(cast(Strategy, name) for name in names)


def _seeded(seed: int) -> None:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


# ── the strategies ───────────────────────────────────────────────────────────


def generosity(p: Payoffs) -> float:
    """``g = min{1 − (T − R)/(R − S), (R − P)/(T − P)}``: how often generous
    tit for tat cooperates after the other defected."""
    t, r, q, s = p.temptation, p.reward, p.punishment, p.sucker
    return min(1 - (t - r) / (r - s), (r - q) / (t - q))


def rule(name: str, p: Payoffs) -> Rule:
    """The strategy ``name`` as a first move and a response to the last round."""
    _strategy(name)
    g = generosity(p)
    rules = {
        "allc": Rule(1.0, (1.0, 1.0, 1.0, 1.0)),
        "alld": Rule(0.0, (0.0, 0.0, 0.0, 0.0)),
        "tft": Rule(1.0, (1.0, 0.0, 1.0, 0.0)),
        "gtft": Rule(1.0, (1.0, g, 1.0, g)),
        "wsls": Rule(1.0, (1.0, 0.0, 0.0, 1.0)),
        "grim": Rule(1.0, (1.0, 0.0, 0.0, 0.0)),
        "random": Rule(0.5, (0.5, 0.5, 0.5, 0.5)),
    }
    return rules[name]


def trembling(r: Rule, eps: float) -> Rule:
    """``ε + (1 − 2ε)·x``: the rule as played when each move comes out the
    other way with chance ``ε``."""
    _mistake(eps)

    def blur(x: float) -> float:
        return eps + (1 - 2 * eps) * x

    a = r.after
    return Rule(blur(r.first), (blur(a[0]), blur(a[1]), blur(a[2]), blur(a[3])))


# ── a match, exactly ─────────────────────────────────────────────────────────


def _pair(x: float, y: float) -> list[float]:
    """The four states' chances when the first cooperates with ``x``, the
    second with ``y``."""
    return [x * y, x * (1 - y), (1 - x) * y, (1 - x) * (1 - y)]


def _solve(a: list[list[float]], b: list[float]) -> list[float]:
    """``a·z = b`` by Gauss's elimination without exchanging rows: ``a`` here
    is ``(I − wM)ᵀ``, whose columns are diagonally dominant (``M``'s rows sum
    to one and ``w ≤ 1``), so no pivot is ever small."""
    n = len(b)
    m = [[*row, b[i]] for i, row in enumerate(a)]
    for c in range(n):
        for r in range(c + 1, n):
            f = m[r][c] / m[c][c]
            for k in range(c, n + 1):
                m[r][k] -= f * m[c][k]
    z = [0.0] * n
    for r in range(n - 1, -1, -1):
        z[r] = (m[r][n] - sum(m[r][k] * z[k] for k in range(r + 1, n))) / m[r][r]
    return z


def _match(one: Rule, other: Rule, p: Payoffs, w: float) -> Match:
    start = _pair(one.first, other.first)
    step = [_pair(one.after[s], other.after[_SEEN_BY_OTHER[s]]) for s in range(4)]
    # z·(I − wM) = π₀ is (I − wM)ᵀ·zᵀ = π₀ᵀ: z_s the discounted rounds spent in s.
    a = [[(1.0 if i == j else 0.0) - w * step[j][i] for j in range(4)] for i in range(4)]
    z = _solve(a, start)
    first = sum(z[s] * p.points(s) for s in range(4))
    second = sum(z[s] * p.points(_SEEN_BY_OTHER[s]) for s in range(4))
    return Match(first=(1 - w) * first, second=(1 - w) * second)


# ── the tournament and the population ────────────────────────────────────────


def tournament(names: Sequence[str], p: Payoffs, eps: float, w: float) -> Tournament:
    """Every strategy of ``names`` against every one, itself too; each pair's
    game is solved once, so a match's two halves come from one calculation."""
    kept = _names(names)
    _mistake(eps)
    _go_on(w)
    rules = [trembling(rule(n, p), eps) for n in kept]
    k = len(kept)
    table = [[0.0] * k for _ in range(k)]
    for i in range(k):
        for j in range(i, k):
            m = _match(rules[i], rules[j], p, w)
            table[i][j] = m.first
            table[j][i] = m.second if j != i else m.first
    scores = tuple(sum(row) / k for row in table)
    return Tournament(
        names=kept,
        table=tuple(tuple(row) for row in table),
        scores=scores,
        ranks=tuple(1 + sum(other > s + TIE for other in scores) for s in scores),
        never_behind=tuple(all(table[i][j] >= table[j][i] - TIE for j in range(k)) for i in range(k)),
        never_ahead=tuple(all(table[i][j] <= table[j][i] + TIE for j in range(k)) for i in range(k)),
    )


def grow(table: Sequence[Sequence[float]], shares: Sequence[float]) -> tuple[float, ...]:
    """One generation: ``p_i* = p_i·V_i/V``, ``V_i = Σ_j a_ij·p_j`` and ``V`` their mean."""
    k = len(shares)
    scores = [sum(table[i][j] * shares[j] for j in range(k)) for i in range(k)]
    mean = sum(shares[i] * scores[i] for i in range(k))
    return tuple(shares[i] * scores[i] / mean for i in range(k))


def ecology(names: Sequence[str], p: Payoffs, eps: float, w: float, generations: int) -> tuple[tuple[float, ...], ...]:
    """The shares from equal ones, generation by generation: ``generations + 1`` rows."""
    _whole(generations, MOST_GENERATIONS, "generations")
    t = tournament(names, p, eps, w)
    shares = tuple(1 / len(t.names) for _ in t.names)
    out = [shares]
    for _ in range(generations):
        shares = grow(t.table, shares)
        out.append(shares)
    return tuple(out)


def figures(names: Sequence[str], p: Payoffs, eps: float, w: float, generations: int) -> DilemmaFigures:
    """The tournament and where the population stands after ``generations``."""
    t = tournament(names, p, eps, w)
    series = ecology(names, p, eps, w, generations)
    last = series[-1]
    gone = tuple(next((g for g, row in enumerate(series) if row[i] < GONE), None) for i in range(len(t.names)))
    lead = max(range(len(last)), key=lambda i: last[i])
    return DilemmaFigures(tournament=t, shares=last, gone_at=gone, leader=t.names[lead], generosity=generosity(p))


# ── the reader's game and a duel, seeded ─────────────────────────────────────


def draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _meant(r: Rule, last: tuple[Move, Move] | None, u: float) -> Move:
    """The move ``r`` means, by the draw ``u``: C when ``u`` is under its chance."""
    chance = r.first if last is None else r.after[_STATES.index(last)]
    return "C" if u < chance else "D"


def _played(move: Move, u: float, eps: float) -> Move:
    """The move as played: the other way when ``u`` is under ``ε``."""
    if u < eps:
        return "D" if move == "C" else "C"
    return move


def _round(meant: Move, mine: Move, their_meant: Move, theirs: Move, p: Payoffs) -> Round:
    state = _STATES.index((mine, theirs))
    return Round(meant, mine, their_meant, theirs, p.points(state), p.points(_SEEN_BY_OTHER[state]))


def game(opponent: str, moves: Sequence[str], p: Payoffs, eps: float, w: float, seed: int) -> Game:
    """The reader's ``moves`` against ``opponent``: round ``i`` draws the
    opponent's choice, its slip, the reader's slip and whether the game goes
    on. Moves after the game's end are not played."""
    _mistake(eps)
    _go_on(w)
    _seeded(seed)
    if len(moves) > MOST_ROUNDS or any(m not in ("C", "D") for m in moves):
        raise ValueError(f"a game is up to {MOST_ROUNDS} moves, each C or D")
    r = rule(opponent, p)
    rounds: list[Round] = []
    over = False
    for i, pressed in enumerate(moves):
        meant: Move = "C" if pressed == "C" else "D"
        last = (rounds[-1].theirs, rounds[-1].mine) if rounds else None
        their_meant = _meant(r, last, draw(seed, 4 * i))
        theirs = _played(their_meant, draw(seed, 4 * i + 1), eps)
        mine = _played(meant, draw(seed, 4 * i + 2), eps)
        rounds.append(_round(meant, mine, their_meant, theirs, p))
        if draw(seed, 4 * i + 3) >= w or len(rounds) == MOST_ROUNDS:
            over = True
            break
    return Game(
        rounds=tuple(rounds),
        over=over,
        mine=sum(x.my_points for x in rounds),
        theirs=sum(x.their_points for x in rounds),
    )


def duel(
    first: str, second: str, rounds: int, p: Payoffs, eps: float, seed: int, slips: Sequence[int] = ()
) -> tuple[Round, ...]:
    """``rounds`` rounds of two strategies, each move going wrong with ``ε``;
    in the rounds ``slips`` (from 0) the first player's move goes wrong on top
    of that. Round ``i`` draws the first's choice and slip, then the second's."""
    _mistake(eps)
    _seeded(seed)
    _whole(rounds, MOST_ROUNDS, "rounds")
    if any(isinstance(s, bool) or not isinstance(s, int) or not 0 <= s < rounds for s in slips):
        raise ValueError("a slip is in one of the rounds played")
    one, other = rule(first, p), rule(second, p)
    out: list[Round] = []
    for i in range(rounds):
        mine_last = (out[-1].mine, out[-1].theirs) if out else None
        theirs_last = (out[-1].theirs, out[-1].mine) if out else None
        meant = _meant(one, mine_last, draw(seed, 4 * i))
        mine = _played(meant, draw(seed, 4 * i + 1), eps)
        if i in slips:
            mine = "D" if mine == "C" else "C"
        their_meant = _meant(other, theirs_last, draw(seed, 4 * i + 2))
        theirs = _played(their_meant, draw(seed, 4 * i + 3), eps)
        out.append(_round(meant, mine, their_meant, theirs, p))
    return tuple(out)
