"""How a protein finds its shape, checked: the shapes of the thread of 13 beads against the published numbers of
self-avoiding walks; the best scores of the threads of 8 and 20 beads against the paper they come from; Levinthal's count
for a protein of 100 amino acids; from which length on trying them all outlasts the universe; and the share of the time
the shortest thread spends folded, against Boltzmann's factor.

What is measured is the engine's :func:`figures` and :func:`walk`, which the page runs through the browser port. The
expected values are worked out from the sources, never from the engine's own counts.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import protein_folding as engine

_URL_PAPER = "https://arxiv.org/abs/2211.14939"
_URL_PARADOX = "https://en.wikipedia.org/wiki/Levinthal%27s_paradox"

_WALKS = Source(
    cite="The On-Line Encyclopedia of Integer Sequences, A001411, “Number of n-step self-avoiding walks on square "
    "lattice.”",
    url="https://oeis.org/A001411",
    quote="1, 4, 12, 36, 100, 284, 780, 2172, 5916, 16268, 44100, 120292, 324932, 881500, 2374444, 6416596",
)
_TABLE = Source(
    cite="K. Yang and others, “Applying Deep Reinforcement Learning to the HP Model for Protein Structure Prediction” "
    "(2022), Table 1",
    url=_URL_PAPER,
    quote="20mer-A 20 HPHPPHHPHPPHPHHPPHPH −9",
)
_EIGHT = Source(
    cite="K. Yang and others, “Applying Deep Reinforcement Learning to the HP Model for Protein Structure Prediction” "
    "(2022), Fig. 4",
    url=_URL_PAPER,
    quote="HP sequence of length N=8, S =HPPHHPPH. The red SAW path has an optimal score of 3, giving a folding with "
    "three H-H contacts.",
)
_ANGLES = Source(
    cite="Wikipedia, “Levinthal's paradox”, §History",
    url=_URL_PARADOX,
    quote="For example, a polypeptide of 100 residues will have 200 different phi and psi bond angles, two for each "
    "residue. If each torsion angle can be in one of three stable conformations, the protein may adopt a maximum of "
    "3^200 different conformations",
)
_RATE = Source(
    cite="Wikipedia, “Levinthal's paradox”, §History",
    url=_URL_PARADOX,
    quote="This remains true even if conformations are sampled at rapid nanosecond or picosecond rates.",
)
_AGE = Source(
    cite="Wikipedia, “Age of the universe”",
    url="https://en.wikipedia.org/wiki/Age_of_the_universe",
    quote="the age of the universe is 13.8 billion years",
)
_BOLTZMANN = Source(
    cite="Wikipedia, “Boltzmann distribution”",
    url="https://en.wikipedia.org/wiki/Boltzmann_distribution",
    quote="The ratio of probabilities of two states is known as the Boltzmann factor and only depends on the states' "
    "energy difference",
)
_LONG = 200_000


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {"beads": 20, "temperature": 0.45, "seed": 4, "residues": 100, **changed}


def _walked(setup: engine.Setup, *, stop: bool) -> engine.Thread:
    return engine.walk(setup, engine.begin(setup), _LONG, stop=stop)


def _folded_share() -> float:
    thread = _walked(engine.Setup(beads=4, temperature=1.0), stop=False)
    return thread.folded / thread.steps


CASES: tuple[Case, ...] = (
    Case(
        key="count",
        unit="",
        # 324,932 walks of 12 steps. The 4 straight ones are one shape; of the others 8 each (4 turns, 2 mirror
        # images): (324,932 − 4)/8 + 1 = 40,617.
        expected=lambda: (324_932 - 4) / 8 + 1,
        measured=lambda: float(engine.figures(engine.Setup(beads=13)).total),
        tolerance=1e-6,
        sources=(_WALKS,),
        setting=_setting(beads=13),
        derived=True,
    ),
    Case(
        key="eight",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(engine.figures(engine.Setup(beads=8)).goal),
        tolerance=1e-6,
        sources=(_EIGHT,),
        setting=_setting(beads=8),
    ),
    Case(
        key="twenty",
        unit="",
        expected=lambda: 9.0,
        measured=lambda: float(_walked(engine.Setup(), stop=True).contacts),
        tolerance=1e-6,
        sources=(_TABLE,),
        setting=_setting(steps=_LONG, until="best"),
    ),
    Case(
        key="share",
        unit="%",
        # Of the 36 walks of three steps 8 have the contact, 28 have none: 8e/(8e + 28) at a temperature of one contact.
        expected=lambda: 100 * 8 * math.e / (8 * math.e + 28),
        measured=lambda: 100 * _folded_share(),
        # A random run of 200,000 steps: chance leaves it a per cent or two away.
        tolerance=0.03,
        sources=(_BOLTZMANN, _WALKS),
        setting=_setting(beads=4, temperature=1.0, steps=_LONG),
        derived=True,
    ),
    Case(
        key="hundred",
        unit="",
        # The power of ten of 3^200, by the logarithm: 95.4.
        expected=lambda: math.log10(3**200),
        measured=lambda: engine.figures(engine.Setup(residues=100)).log_shapes,
        tolerance=1e-6,
        sources=(_ANGLES,),
        setting=_setting(residues=100),
    ),
    Case(
        key="universe",
        unit="",
        # 13.8 thousand million years hold 4.35·10^29 picoseconds; 3^62 is less than that, 3^64 more.
        expected=lambda: float(next(n for n in range(1, 200) if 3 ** (2 * n) > 13.8e9 * 365.25 * 86_400 * 1e12)),
        measured=lambda: float(engine.figures(engine.Setup(residues=32)).outlasts),
        tolerance=1e-6,
        sources=(_ANGLES, _RATE, _AGE),
        setting=_setting(residues=32),
        derived=True,
    ),
)
