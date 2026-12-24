"""The sunflower's spirals, checked: the golden angle against Wikipedia's digits;
the two sets of spirals at the rim of 500 florets against the 34 and 55 that
Prusinkiewicz and Lindenmayer count on a sunflower; the same head on the angle of
the Lucas series against that series; the distance of the rim's neighbours, where
they come closest, against the fourth root of 3/5, worked by hand; the narrowest
place at 137.3° against the law of cosines for the two florets that stand there;
and the angle that the elements find by themselves against Douady and Couder's
137.47°.

The task's references were written from memory. Vogel's paper (1979) and Ridley's
(1982) were not read: both are Elsevier's, behind a paywall. Vogel's formula is
taken from Prusinkiewicz and Lindenmayer's book, whose authors put chapter 4
online, and from Wikipedia. Of Douady and Couder's letter of 1992 only the
abstract is open; their paper of 1996, which gives the simulation in full, was
read in the copy of the University of Vermont. In its scan ``ψ`` and ``≈`` are
lost; the quotes leave the gaps out.

What is measured is the engine's :func:`~staunlabor.domain.experiments.phyllotaxis.figures`
and :func:`~staunlabor.domain.experiments.phyllotaxis.settle`, the numbers the page
shows through its port (``simulate/sunflower.ts``, held to the engine by
``engine-cases.json``).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import phyllotaxis as engine

_ABOP = "P. Prusinkiewicz, A. Lindenmayer, The Algorithmic Beauty of Plants (New York: Springer, 1990)"
_URL_ABOP = "https://algorithmicbotany.org/papers/abop/abop-ch4.pdf"
_URL_DC = "https://pdodds.w3.uvm.edu/files/papers/others/1996/douady1996a.pdf"
_CITE_DC = (
    "S. Douady, Y. Couder, Phyllotaxis as a Dynamical Self Organizing Process, Part I, J. theor. Biol. 178, 255 (1996)"
)

_GOLDEN = Source(
    cite="Wikipedia, “Golden angle”",
    url="https://en.wikipedia.org/wiki/Golden_angle",
    quote="The golden angle is then the angle subtended by the smaller arc of length b. It measures approximately "
    "137.5077640500378546463487...° … the exact value of the golden angle is 360(1 − 1/φ) = 360(2 − φ) = 360/φ² = "
    "180(3 − √5) degrees",
)
_VOGEL = Source(
    cite=f"{_ABOP}, §4.1, eq. 4.1",
    url=_URL_ABOP,
    quote="In order to describe the pattern of florets (or seeds) in a sunflower head, Vogel proposed the formula "
    "φ = n ∗ 137.5°, r = c √n … Assuming that all florets have the same size and are densely packed, the total "
    "number of florets that fit inside a disc of radius r is proportional to the disk area.",
)
_COUNTED = Source(
    cite=f"{_ABOP}, §4.1, p. 102",
    url=_URL_ABOP,
    quote="In the image of a domestic sunflower capitulum (Figure 4.4), one can discern 34 spirals running clockwise "
    "and 55 spirals running counterclockwise. The number of perceived spirals depends on the capitulum size expressed "
    "in terms of the number of component florets.",
)
_WIKI_HEAD = Source(
    cite="Wikipedia, “Common sunflower”, §Floret arrangement",
    url="https://en.wikipedia.org/wiki/Common_sunflower",
    quote="Typically, there are 34 spirals in one direction and 55 in the other; however, in a very large sunflower "
    "head there could be 89 in one direction and 144 in the other.",
)
_LUCAS = Source(
    cite="J. Swinton, E. Ochu, The MSI Turing’s Sunflower Consortium, R. Soc. Open Sci. 3, 160091 (2016), §2.1",
    url="https://doi.org/10.1098/rsos.160091",
    quote="The Lucas sequence is the sequence of integers 1,3,4,7,11,18,29,47,76,123… obeying the same rule but with a "
    "different starting condition",
)
_LUCAS_ANGLE = Source(
    cite=f"{_CITE_DC}, §5",
    url=_URL_DC,
    quote="which are related to the Lucas series built as the Fibonacci series, but with initial terms one and three "
    "(the divergence angle then tending towards 99.502°).",
)
_HURWITZ = Source(
    cite="Wikipedia, “Hurwitz's theorem (number theory)”",
    url="https://en.wikipedia.org/wiki/Hurwitz%27s_theorem_(number_theory)",
    quote="The theorem states that for every irrational number ξ there are infinitely many relatively prime integers "
    "m, n such that |ξ − m/n| < 1/(√5 n²).",
)
_HEXAGONS = Source(
    cite="Wikipedia, “Circle packing”, §Densest packing",
    url="https://en.wikipedia.org/wiki/Circle_packing",
    quote="the highest-density lattice packing of circles is the hexagonal packing arrangement, in which the centres "
    "of the circles are arranged in a hexagonal lattice (staggered rows, like a honeycomb)",
)
_THREE = Source(
    cite=f"{_ABOP}, Figure 4.2",
    url=_URL_ABOP,
    quote="Generating phyllotactic patterns on a disk. These three patterns differ only by the value of the divergence "
    "angle α, equal to (a) 137.3°, (b) 137.5° (the correct value), and (c) 137.6°.",
)
_RUN = Source(
    cite=f"{_CITE_DC}, §4.1",
    url=_URL_DC,
    quote="In order to decide the place of appearance of the incipient particle at each period T, we compute the value "
    "of the total energy caused by the previous particles along the circle C. The new element is placed at the point of "
    "the circle where this energy is at its minimum, corresponding to the largest possible space.",
)
_FOUND = Source(
    cite=f"{_CITE_DC}, Fig. 5(a)",
    url=_URL_DC,
    quote="Pattern obtained after a transient from G=1 (distichous mode), to a constant value G=0.01, in a "
    "characteristic time of six plastochrones. The final divergence steady angle is 137.47° and the parastichy numbers "
    "are (13, 21).",
)

#: Douady and Couder's angle of the Lucas series, and the head on which 89's neighbours come closest.
_LUCAS_DEG = 99.502
_CLOSEST_89 = 1454
_FOUND_DEG = 137.47


def _both(head: engine.Head) -> float:
    """How many spirals the two sets at the rim have together."""
    first, second = engine.figures(head).first, engine.figures(head).second
    return float(first.count + (second.count if second else 0))


def _lucas(k: int) -> int:
    """1, 3, 4, 7, 11, …: the ``k``-th of them, from 0."""
    a, b = 1, 3
    for _ in range(k):
        a, b = b, a + b
    return a


def _narrowest() -> float:
    """Florets 193 and 172 at 137.3°, by the law of cosines, over the honeycomb's distance."""
    turn = math.radians(21 * 137.3 - 8 * 360)
    squared = 193 + 172 - 2 * math.sqrt(193 * 172) * math.cos(turn)
    return math.sqrt(squared / (2 * math.pi / math.sqrt(3)))


def _found() -> float:
    """The mean of the last 39 of 99 turns."""
    late = engine.settle(100)[60:]
    return sum(late) / len(late)


CASES: tuple[Case, ...] = (
    Case(
        key="golden",
        unit="°",
        expected=lambda: 137.5077640500378546,
        measured=lambda: engine.Head().angle_deg,
        tolerance=1e-12,
        sources=(_GOLDEN,),
        setting={"angle_deg": engine.GOLDEN_DEG, "florets": 500.0},
    ),
    Case(
        key="rim",
        unit="",
        expected=lambda: 34.0 + 55.0,
        measured=lambda: _both(engine.Head()),
        tolerance=1e-12,
        sources=(_COUNTED, _WIKI_HEAD),
        setting={"angle_deg": engine.GOLDEN_DEG, "florets": 500.0},
    ),
    Case(
        key="lucas",
        unit="",
        # 47 + 76, two neighbours of the series, are its next member.
        expected=lambda: float(_lucas(9)),
        measured=lambda: _both(engine.Head(_LUCAS_DEG)),
        tolerance=1e-12,
        sources=(_LUCAS, _LUCAS_ANGLE),
        setting={"angle_deg": _LUCAS_DEG, "florets": 500.0},
    ),
    Case(
        key="even",
        unit="%",
        # √(2π/√5) over √(2π/√3): 88.01 %.
        expected=lambda: 100 * 0.6**0.25,
        measured=lambda: 100 * engine.figures(engine.Head(florets=_CLOSEST_89)).first.apart / engine.HONEYCOMB,
        # The formula reckons with a flat lattice and with 1/√5 for all m: 7·10⁻⁵ off at m = 89.
        tolerance=1e-4,
        sources=(_VOGEL, _HURWITZ, _HEXAGONS),
        setting={"angle_deg": engine.GOLDEN_DEG, "florets": float(_CLOSEST_89)},
        derived=True,
    ),
    Case(
        key="spokes",
        unit="%",
        expected=lambda: 100 * _narrowest(),
        measured=lambda: 100 * engine.figures(engine.Head(137.3)).room,
        tolerance=1e-9,
        sources=(_VOGEL, _THREE, _HEXAGONS),
        setting={"angle_deg": 137.3, "florets": 500.0},
        derived=True,
    ),
    Case(
        key="found",
        unit="°",
        expected=lambda: _FOUND_DEG,
        measured=_found,
        # The turns still sway by up to 0.23° about their mean: 1.7·10⁻³ of it.
        tolerance=1.7e-3,
        sources=(_RUN, _FOUND),
        setting={"angle_deg": _FOUND_DEG, "florets": 500.0},
    ),
)
