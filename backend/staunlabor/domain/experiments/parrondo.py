"""Two losing games that win (the page ``parrondo``): Parrondo's paradox, the
coin games of Harmer and Abbott.

Game A is a coin that wins a unit with ``½ − ε`` and loses it otherwise. Game B
looks at the player's capital first: a multiple of three, and it tosses a bad
coin, ``1/10 − ε``; any other capital, a good one, ``3/4 − ε`` (Harmer and
Abbott, *Statistical Science* 14, 206, 1999, eq. 5, "Parrondo's original
numbers"; *Nature* 402, 864, 1999). Each alone loses for ``ε > 0``. Played in
turns, two of A and two of B, or with a fair coin choosing which, they win: the
*Statistical Science* paper's Fig. 3, 100 games from a capital of naught at
``ε = 0.005``, averaged over 50 000 runs.

**Why** (Parrondo, Harmer and Abbott, *Phys. Rev. Lett.* 85, 5226, 2000). Game B
alone does not toss its bad coin a third of the time: from a multiple of three
it mostly loses a unit, and from there the good coin mostly brings it back. At
``ε = 0`` the capital's remainder by three settles at ``π = (5/13, 2/13, 6/13)``,
just often enough at the bad coin for the game to be fair,
``π₀·p₁ + (π₁ + π₂)·p₂ = ½``. A's steps shake the capital loose from that trap:
switched at random the bad coin comes up only ``245/709`` of the time, and B's
tosses win more than A's lose.

**How it is computed.** Only the capital's remainder by three matters to the
chances, so the games are a Markov chain on three states. :func:`course`
follows the chance of each remainder round by round from a capital of naught,
``s_{n+1} = P_g·s_n``, and adds up each round's expected gain
``Σ_r s_r·(2·p_g(r) − 1)``: the mean capital of all players who could play,
exactly. In the long run a pattern of ``L`` games repeats; at the start of each
cycle the remainders settle where the cycle's matrix ``T = P_{g_L}···P_{g_1}``
leaves them, its eigenvector for the eigenvalue 1, taken as the principal minors
of ``I − T`` (for three states the matrix-tree theorem); the long-run gain per
round, Ethier and Lee's "rate of profit" (arXiv:1901.08257), is the mean gain
over one cycle from there (:func:`rate`). It gives their ``18/709`` for the
random mixture, ``2416/35601`` for ABB, and ``3613392/47747645`` for ABABB,
the best of all periodic patterns (Dinis, *Phys. Rev. E* 77, 021124, 2008).
Key, Klosek and Abbott (arXiv:math/0206151) decide the same by products: a game
whose chances depend on the remainder alone wins, is fair or loses as the
product of its chances to win round the remainders is more than, equal to or
less than that of its chances to lose; game B's are both 9/160 at ``ε = 0``.

**The crowd** (:func:`crowd`): players with a Mulberry32 stream each, this
module's own (written again, as random_walk's, so a change there unchecks
nothing here), from the seed plus the player's number. Each round takes two
draws: the first chooses the game where the pattern is random (A below
:data:`MIX`), the second tosses the coin, a win where it is below the coin's
chance. Both are drawn whatever the pattern, so every pattern meets the same
coins, and a browser repeats them bit for bit.

**What it leaves out.** Games whose coins follow the last results rather than
the capital (Parrondo, Harmer and Abbott's game B′); other moduli and coins; a
player who chooses the game by the capital, which is no longer two games but a
third; the continuous flashing ratchet the games were drawn from (Harmer and
Abbott's notional potential of game B is in words only); stakes other than one
unit, and anyone going broke.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Game B looks at the capital's remainder by this: three, Parrondo's choice.
MODULUS = 3
#: The coins' chances to win at ε = 0: game A's, game B's bad coin (the capital
#: a multiple of three) and its good coin (any other capital).
COIN_A = 0.5
COIN_BAD = 0.1
COIN_GOOD = 0.75
#: The page's patterns, each the cycle of games it repeats; "R" is a round in
#: which a fair coin chooses A or B.
CYCLES = {
    "A": "A",
    "B": "B",
    "AB": "AB",
    "AABB": "AABB",
    "AAABB": "AAABB",
    "ABB": "ABB",
    "ABABB": "ABABB",
    "random": "R",
}
#: The random pattern's chance to play A.
MIX = 0.5
#: The page's start: Harmer and Abbott's ε, two of A then two of B, their 100
#: games, a thousand players, the seed of the year of their two papers.
START_EPSILON = 0.005
START_PATTERN = "AABB"
START_ROUNDS = 100
START_PLAYERS = 1000
START_SEED = 1999
#: The largest ε: the bad coin's chance is naught there.
MOST_EPSILON = 0.1
MOST_ROUNDS = 1000
MOST_PLAYERS = 10_000
#: The halvings of the search for the ε at which a pattern stops winning, and
#: the gain at ε = 0 below which it is taken as not winning at all (A, B and
#: AB are exactly fair there, but for the last bit).
HALVINGS = 60
NONE_GAINED = 1e-12
#: What is left of the start when the page calls it forgotten: a hundredth.
FORGOTTEN = 0.01

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5

type Shares = tuple[float, float, float]


@dataclass(frozen=True)
class Games:
    #: ε: what each coin is made worse by.
    epsilon: float = START_EPSILON
    #: Which games are played in turn: a key of :data:`CYCLES`.
    pattern: str = START_PATTERN

    def __post_init__(self) -> None:
        if not (math.isfinite(self.epsilon) and 0 <= self.epsilon <= MOST_EPSILON):
            raise ValueError(f"ε is naught to {MOST_EPSILON:g}")
        if self.pattern not in CYCLES:
            raise ValueError(f"the games are played as one of {', '.join(CYCLES)}")


def _rounds(rounds: int) -> None:
    if isinstance(rounds, bool) or not isinstance(rounds, int) or not 0 <= rounds <= MOST_ROUNDS:
        raise ValueError(f"the games are played naught to {MOST_ROUNDS} whole rounds")


def coins(epsilon: float) -> Shares:
    """The three coins' chances to win: A's ``½ − ε``, B's bad ``1/10 − ε`` and good ``3/4 − ε``."""
    return COIN_A - epsilon, COIN_BAD - epsilon, COIN_GOOD - epsilon


def chance(game: str, remainder: int, epsilon: float) -> float:
    """The chance to win a round of ``game`` ("A", "B", or "R" for a fair coin
    choosing) with the capital's remainder by three ``remainder``."""
    a, bad, good = coins(epsilon)
    b = bad if remainder == 0 else good
    if game == "A":
        return a
    if game == "B":
        return b
    if game == "R":
        return MIX * a + (1 - MIX) * b
    raise ValueError("a round is game A, game B, or a coin choosing")


def step(shares: Shares, game: str, epsilon: float) -> tuple[Shares, float]:
    """One round on the chances of the three remainders: where they are after it,
    and the round's expected gain ``Σ_r s_r·(2·p_g(r) − 1)``."""
    after = [0.0, 0.0, 0.0]
    gain = 0.0
    for r in range(MODULUS):
        p = chance(game, r, epsilon)
        after[(r + 1) % MODULUS] += shares[r] * p
        after[(r - 1) % MODULUS] += shares[r] * (1 - p)
        gain += shares[r] * (2 * p - 1)
    return (after[0], after[1], after[2]), gain


@dataclass(frozen=True)
class Course:
    """The games from a capital of naught, exactly: what every player could
    have, on average, and the chance of each remainder."""

    #: The expected capital after naught, one, … rounds.
    means: tuple[float, ...]
    #: The chances of the remainders 0, 1, 2 after naught, one, … rounds.
    shares: tuple[Shares, ...]


def course(games: Games, rounds: int) -> Course:
    """``s_{n+1} = P_g·s_n`` from the capital naught, ``rounds`` rounds, the
    expected gains added up."""
    _rounds(rounds)
    cycle = CYCLES[games.pattern]
    shares: Shares = (1.0, 0.0, 0.0)
    mean = 0.0
    means, all_shares = [mean], [shares]
    for n in range(rounds):
        shares, gain = step(shares, cycle[n % len(cycle)], games.epsilon)
        mean += gain
        means.append(mean)
        all_shares.append(shares)
    return Course(tuple(means), tuple(all_shares))


def mean_after(games: Games, rounds: int) -> float:
    """The expected capital after ``rounds`` rounds from naught, as :func:`course` adds it up."""
    _rounds(rounds)
    cycle = CYCLES[games.pattern]
    shares: Shares = (1.0, 0.0, 0.0)
    mean = 0.0
    for n in range(rounds):
        shares, gain = step(shares, cycle[n % len(cycle)], games.epsilon)
        mean += gain
    return mean


def cycle_matrix(games: Games) -> tuple[Shares, Shares, Shares]:
    """``T = P_{g_L}···P_{g_1}``: column ``r`` the chances of the remainders one
    cycle of the pattern after starting at ``r``."""
    cycle = CYCLES[games.pattern]
    columns = []
    for r in range(MODULUS):
        shares: Shares = (1.0 if r == 0 else 0.0, 1.0 if r == 1 else 0.0, 1.0 if r == 2 else 0.0)
        for game in cycle:
            shares, _ = step(shares, game, games.epsilon)
        columns.append(shares)
    return (
        (columns[0][0], columns[1][0], columns[2][0]),
        (columns[0][1], columns[1][1], columns[2][1]),
        (columns[0][2], columns[1][2], columns[2][2]),
    )


def stationary(games: Games) -> Shares:
    """``π = T·π``: the remainders' chances at the start of a cycle in the long
    run, each as the principal minor of ``I − T`` that leaves it out, scaled to
    add up to one."""
    t = cycle_matrix(games)
    a = [[(1.0 if i == j else 0.0) - t[i][j] for j in range(MODULUS)] for i in range(MODULUS)]
    minors = (
        a[1][1] * a[2][2] - a[1][2] * a[2][1],
        a[0][0] * a[2][2] - a[0][2] * a[2][0],
        a[0][0] * a[1][1] - a[0][1] * a[1][0],
    )
    total = minors[0] + minors[1] + minors[2]
    return minors[0] / total, minors[1] / total, minors[2] / total


def rate(games: Games) -> float:
    """The long-run gain per round: the gains of one cycle from :func:`stationary`, over its length."""
    cycle = CYCLES[games.pattern]
    shares = stationary(games)
    total = 0.0
    for game in cycle:
        shares, gain = step(shares, game, games.epsilon)
        total += gain
    return total / len(cycle)


def bad_share(games: Games) -> float | None:
    """The share of game B's tosses made with the bad coin in the long run;
    ``None`` where B is never played. A random round counts as one of B's: the
    choice does not look at the capital."""
    cycle = CYCLES[games.pattern]
    shares = stationary(games)
    bad, tosses = 0.0, 0
    for game in cycle:
        if game != "A":
            bad += shares[0]
            tosses += 1
        shares, _ = step(shares, game, games.epsilon)
    return bad / tosses if tosses else None


def break_even(epsilon: float) -> float:
    """``(p₂ − ½)/(p₂ − p₁)``: the share of bad tosses at which B's tosses neither win nor lose."""
    _, bad, good = coins(epsilon)
    return (good - 0.5) / (good - bad)


def share_a(pattern: str) -> float:
    """How many of the rounds are game A's: the pattern's A's over its length,
    :data:`MIX` for the random pattern."""
    cycle = CYCLES[pattern]
    return MIX if cycle == "R" else cycle.count("A") / len(cycle)


def critical_epsilon(pattern: str, rounds: int | None = None) -> float | None:
    """The ε at which ``pattern`` stops winning: in the long run, or after
    ``rounds`` rounds from naught; by halving between naught and
    :data:`MOST_EPSILON`. ``None`` where it does not win even at ε = 0, or still
    wins at the largest ε."""
    if rounds is not None:
        _rounds(rounds)

    def gain(epsilon: float) -> float:
        games = Games(epsilon=epsilon, pattern=pattern)
        return rate(games) if rounds is None else mean_after(games, rounds)

    if gain(0.0) <= NONE_GAINED or gain(MOST_EPSILON) > 0:
        return None
    low, high = 0.0, MOST_EPSILON
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if gain(middle) > 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def forgetting(games: Games) -> float:
    """By what a round shrinks what is left of the start: ``|λ₂|^(1/L)``, ``λ₂``
    the larger of ``T``'s two other eigenvalues, the roots of
    ``λ² − (tr T − 1)·λ + det T``."""
    t = cycle_matrix(games)
    trace = t[0][0] + t[1][1] + t[2][2]
    det = (
        t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1])
        - t[0][1] * (t[1][0] * t[2][2] - t[1][2] * t[2][0])
        + t[0][2] * (t[1][0] * t[2][1] - t[1][1] * t[2][0])
    )
    s = trace - 1
    disc = s * s - 4 * det
    if disc < 0:
        modulus = math.sqrt(det)
    else:
        root = math.sqrt(disc)
        modulus = max(abs(s + root), abs(s - root)) / 2
    return modulus ** (1 / len(CYCLES[games.pattern]))


@dataclass(frozen=True)
class ParrondoFigures:
    #: The coins: A's, B's bad and B's good chance to win.
    coin_a: float
    coin_bad: float
    coin_good: float
    #: How many of the rounds are A's.
    share_a: float
    #: The long-run gain per round: the pattern's, A's alone and B's alone.
    rate: float
    rate_a: float
    rate_b: float
    #: The expected capital after the page's rounds from naught.
    mean: float
    #: The remainders at a cycle's start in the long run.
    stationary: Shares
    #: The share of B's tosses with the bad coin; the share at which they break even.
    bad_share: float | None
    break_even: float
    #: The ε at which the pattern stops winning, in the long run and after the page's rounds.
    critical: float | None
    critical_rounds: float | None
    #: By what a round shrinks what is left of the start, and the rounds until a hundredth is left.
    forgetting: float
    forgotten_rounds: float


def figures(games: Games, rounds: int) -> ParrondoFigures:
    """The page's numbers for ``games`` played ``rounds`` rounds."""
    a, bad, good = coins(games.epsilon)
    fade = forgetting(games)
    return ParrondoFigures(
        coin_a=a,
        coin_bad=bad,
        coin_good=good,
        share_a=share_a(games.pattern),
        rate=rate(games),
        rate_a=rate(Games(epsilon=games.epsilon, pattern="A")),
        rate_b=rate(Games(epsilon=games.epsilon, pattern="B")),
        mean=mean_after(games, rounds),
        stationary=stationary(games),
        bad_share=bad_share(games),
        break_even=break_even(games.epsilon),
        critical=critical_epsilon(games.pattern),
        critical_rounds=critical_epsilon(games.pattern, rounds) if rounds > 0 else None,
        forgetting=fade,
        forgotten_rounds=math.log(FORGOTTEN) / math.log(fade),
    )


# ── the crowd ────────────────────────────────────────────────────────────────


def _draw(state: int) -> tuple[int, float]:
    """Mulberry32's next state and its draw in ``[0, 1)``: 32-bit integer
    steps, so a browser's ``Math.imul`` and ``>>>`` give the same numbers."""
    state = (state + _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, ((t ^ (t >> 14)) & _MASK) / 4294967296


@dataclass(frozen=True)
class Crowd:
    """Many players from consecutive seeds, each playing the same rounds."""

    #: The players' mean capital after naught, one, … rounds.
    means: tuple[float, ...]
    #: Each player's capital after the last round.
    finals: tuple[int, ...]
    #: The share of the players above their start after the last round.
    ahead: float
    #: The shares of the players at the remainders 0, 1, 2 after the last round.
    remainders: Shares


def crowd(games: Games, players: int, rounds: int, seed: int) -> Crowd:
    """``players`` players, player ``j`` drawing from ``seed + j``, ``rounds``
    rounds each from a capital of naught: per round a draw that chooses the
    game (used where the pattern is random) and a draw that tosses the coin."""
    _rounds(rounds)
    if isinstance(players, bool) or not isinstance(players, int) or not 1 <= players <= MOST_PLAYERS:
        raise ValueError(f"a crowd is 1 to {MOST_PLAYERS} whole players")
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    cycle = CYCLES[games.pattern]
    states = [(seed + j) & _MASK for j in range(players)]
    capitals = [0] * players
    means = [0.0]
    for n in range(rounds):
        game = cycle[n % len(cycle)]
        for j in range(players):
            states[j], choose = _draw(states[j])
            states[j], toss = _draw(states[j])
            played = game if game != "R" else ("A" if choose < MIX else "B")
            p = chance(played, capitals[j] % MODULUS, games.epsilon)
            capitals[j] += 1 if toss < p else -1
        means.append(sum(capitals) / players)
    counts = [0, 0, 0]
    for c in capitals:
        counts[c % MODULUS] += 1
    return Crowd(
        means=tuple(means),
        finals=tuple(capitals),
        ahead=sum(1 for c in capitals if c > 0) / players,
        remainders=(counts[0] / players, counts[1] / players, counts[2] / players),
    )
