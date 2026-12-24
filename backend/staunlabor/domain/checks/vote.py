"""Three counts, three winners, checked: Condorcet's 81 ballots by points and the 21 ballots of the page's start in a
duel, as the Stanford Encyclopedia of Philosophy counts them; the share of circles among elections by lot for three and
for 101 voters, as Wikipedia tables it; the elections the page draws by lot against the same table; and the worth of a
second place that turns the start's result (derived).

The expected values are the sources' numbers or worked out here from their rankings, not by the engine's counting.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import voting_paradox as engine

_CITE = "E. Pacuit, “Voting Methods”, The Stanford Encyclopedia of Philosophy (Fall 2024 Edition)"
_URL = "https://plato.stanford.edu/archives/fall2024/entries/voting-methods/"

_START = Source(
    cite=f"{_CITE}, §2.1",
    url=_URL,
    quote="# Voters | Ranking: 1 | A B C; 7 | A C B; 7 | B C A; 6 | C B A. Candidate A is the Condorcet loser (both B and "
    "C beat candidate A, 13 – 8); however, A is the plurality rule winner … (A is first with 8 votes, B is second with 7 "
    "votes and C is third with 6 votes)",
)
_CONDORCET = Source(
    cite=f"{_CITE}, §3.1.1",
    url=_URL,
    quote="Consider the following voting situation with 81 voters and three candidates from Condorcet 1785. # Voters | "
    "Ranking: 30 | A B C; 1 | A C B; 29 | B A C; 10 | B C A; 10 | C A B; 1 | C B A … BS(B) = 2 × 39 + 1 × 31 + 0 × 11 = 109",
)
_SCORES = Source(
    cite=f"{_CITE}, §2.1",
    url=_URL,
    quote="A scoring rule is any method that calculates a score based on weights assigned to candidates according to where "
    "they fall in the voters’ rankings.",
)
_LOT = Source(
    cite="Wikipedia, “Condorcet paradox”, §Impartial culture model",
    url="https://en.wikipedia.org/wiki/Condorcet_paradox",
    quote="for odd n, p_n = 3q_n − 1/2 … n: 3, 101, 201, 301, 401, 501, 601; p_n: 5.556%, 8.690%, 8.732%, 8.746%, 8.753%, "
    "8.757%, 8.760%",
)


def _setting(votes: tuple[int, ...] = (1, 7, 0, 7, 0, 6), voters: int = 101) -> dict[str, float | str]:
    keys = ("abc", "acb", "bac", "bca", "cab", "cba")
    return {**{key: float(n) for key, n in zip(keys, votes, strict=True)}, "voters": float(voters)}


_1785 = (30, 1, 29, 10, 10, 1)


def _turns() -> float:
    turns = engine.figures(engine.Setup()).turns_at
    assert turns is not None
    return turns


def _drawn(voters: int) -> int:
    """The circles in all the elections the page can draw."""
    return sum(engine.cycles_drawn(voters, batch) for batch in range(engine.MOST_ELECTIONS // engine.BATCH))


CASES: tuple[Case, ...] = (
    Case(
        key="duel",
        unit="",
        # C stands above A on the 7 ballots BCA and the 6 CBA.
        expected=lambda: 13.0,
        measured=lambda: float(engine.figures(engine.Setup()).ahead[2]),
        tolerance=1e-9,
        sources=(_START,),
        setting=_setting(),
    ),
    Case(
        key="points",
        unit="",
        expected=lambda: 2 * 39 + 1 * 31 + 0 * 11,
        measured=lambda: float(engine.figures(engine.Setup(votes=_1785)).points[1]),
        tolerance=1e-9,
        sources=(_CONDORCET,),
        setting=_setting(_1785),
    ),
    Case(
        key="three",
        unit="%",
        expected=lambda: 5.556,
        measured=lambda: 100 * engine.cycle_share(3),
        # The table gives four digits: half of the last one is 0.9 in ten thousand.
        tolerance=1e-4,
        sources=(_LOT,),
        setting=_setting(voters=3),
    ),
    Case(
        key="hundred",
        unit="%",
        expected=lambda: 8.690,
        measured=lambda: 100 * engine.cycle_share(101),
        tolerance=1e-4,
        sources=(_LOT,),
        setting=_setting(),
    ),
    Case(
        key="worth",
        unit="",
        # 8 = 7 + 7·g = 6 + 14·g.
        expected=lambda: 1 / 7,
        measured=_turns,
        tolerance=1e-9,
        sources=(_START, _SCORES),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="drawn",
        unit="%",
        expected=lambda: 5.556,
        # The page's own elections, drawn from its fixed start: 575 circles in 10 000.
        measured=lambda: 100 * _drawn(3) / engine.MOST_ELECTIONS,
        # Drawn by lot: 0.45 points, 8.1 % of the share, are what 95 of 100 such series keep to.
        tolerance=0.081,
        sources=(_LOT,),
        setting=_setting(voters=3),
    ),
)
