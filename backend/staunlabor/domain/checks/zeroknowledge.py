"""The checks of proving without telling: a cheat's chance after one round, two rounds and five times as many rounds as the map has
borders, the same where every second round finds the cheat, an honest prover who is never caught, and the rounds it takes until a
cheat's chance is down to one percent.

The expected values are worked out here from the sources' own words, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import zero_knowledge as engine

_CORNELL = "CS 6830 Cryptography, Cornell University, 2011, scribe notes, “Lecture 17: Zero-knowledge proofs − Part 2”, p. 17-3"
_CORNELL_URL = "https://www.cs.cornell.edu/courses/cs6830/2011fa/scribes/lecture17.pdf"
_WIKI_URL = "https://en.wikipedia.org/wiki/Zero-knowledge_proof"

_ONE = Source(
    cite=_CORNELL,
    url=_CORNELL_URL,
    quote="Soundness follows by noticing that in each iteration, a cheating prover P* can succeed with probability 1 − 1/|E|.",
)
_MANY = Source(
    cite=_CORNELL,
    url=_CORNELL_URL,
    quote="The protocol is repeated n|E| times, so P* can succeed with probability at most (1 − 1/|E|)^(n|E|) ∼ (1/e)^n.",
)
_TWO = Source(
    cite="M. Green, “Zero Knowledge Proofs: An illustrated primer”, A Few Thoughts on Cryptographic Engineering, 27 November 2014",
    url="https://blog.cryptographyengineering.com/2014/11/27/zero-knowledge-proofs-illustrated-primer/",
    quote="The chance that Google fools me twice in a row is now (E-1)/E * (E-1)/E (or about 99.8% probability for our 1,000 edge "
    "example above).",
)
_HALF = Source(
    cite="Wikipedia, “Zero-knowledge proof”, section “The Ali Baba cave”",
    url=_WIKI_URL,
    quote="If they were to repeat this trick many times, say 20 times, her chance of successfully anticipating all of Victor's "
    "requests would be reduced to 1 in 2²⁰, or roughly one in a million.",
)
_COMPLETE = Source(
    cite="Wikipedia, “Zero-knowledge proof”, section “Definition”",
    url=_WIKI_URL,
    quote="Completeness: if the statement is true, then an honest verifier (that is, one following the protocol properly) will be "
    "convinced of this fact by an honest prover.",
)


def _after(name: str, rounds: int) -> engine.Figures:
    setup = engine.Setup(map=name)
    return engine.figures(setup, engine.play_on(setup, (), rounds))


def _setting(name: str, rounds: int) -> dict[str, float | str]:
    return {"map": name, "prover": "knows", "shuffle": 1, "seed": 1, "rounds": rounds}


CASES: tuple[Case, ...] = (
    Case(
        key="one",
        unit="%",
        expected=lambda: 100 * (1 - 1 / 20),
        measured=lambda: _after("middle", 1).cheat_percent,
        tolerance=1e-9,
        sources=(_ONE,),
        setting=_setting("middle", 1),
    ),
    Case(
        key="two",
        unit="%",
        # Thirty borders instead of a thousand.
        expected=lambda: 100 * (30 - 1) / 30 * (30 - 1) / 30,
        measured=lambda: _after("large", 2).cheat_percent,
        tolerance=1e-9,
        sources=(_TWO,),
        setting=_setting("large", 2),
    ),
    Case(
        key="many",
        unit="%",
        # Five times as many rounds as the small map has borders.
        expected=lambda: 100 * (9 / 10) ** (5 * 10),
        measured=lambda: _after("small", 50).cheat_percent,
        tolerance=1e-9,
        sources=(_MANY,),
        setting=_setting("small", 50),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 100 / 2**20,
        measured=lambda: _after("middle", 20).half_percent,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting("middle", 20),
    ),
    Case(
        key="honest",
        unit="",
        expected=lambda: float(engine.MOST_ROUNDS),
        measured=lambda: float(_after("large", engine.MOST_ROUNDS).rounds),
        tolerance=1e-9,
        sources=(_COMPLETE,),
        setting=_setting("large", engine.MOST_ROUNDS),
    ),
    Case(
        key="enough",
        unit="",
        # 0.95ⁿ ≤ 0.01, and the next whole round.
        expected=lambda: math.ceil(math.log(100) / (math.log(20) - math.log(19))),
        measured=lambda: float(_after("middle", 90).needed),
        tolerance=1e-9,
        sources=(_ONE,),
        derived=True,
        setting=_setting("middle", 90),
    ),
)
