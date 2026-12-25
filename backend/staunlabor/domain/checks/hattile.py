"""The hat that never repeats, checked: the tile's area against the paper's formula, the floor laid without an overlap, a
step's growth against the golden ratio's fourth power, plain hats per mirrored one against the paper's second set of rules
(derived), every mirrored hat in its shell of three plain ones, and the six ways a plain hat lies.

Both papers were read as the TeX sources arXiv keeps (2303.10798, the copy-edited journal version, and 2305.17743); the
quotes are theirs, with the TeX commands written out. That no floor of hats repeats is their theorem and no case here: a
count on a patch cannot show it. There is no time loop: the page draws the port (``simulate/hattile.ts``), held to this
engine by ``simulate/cases``.
"""

from __future__ import annotations

import math
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import einstein_hat as engine

_CITE = (
    "D. Smith, J. S. Myers, C. S. Kaplan, C. Goodman-Strauss, “An aperiodic monotile”, Combinatorial Theory 4 (1), 2024 "
    "(arXiv:2303.10798)"
)
_URL = "https://arxiv.org/abs/2303.10798"

_AREA = Source(cite=f"{_CITE}, §6", url=_URL, quote="Tile(a,b) has area √3(2a² + √3ab + b²).")
_SIDES = Source(cite=f"{_CITE}, §6", url=_URL, quote="Thus the hat is Tile(1, √3) and the turtle is Tile(√3, 1).")
_LAID = Source(
    cite=f"{_CITE}, §2",
    url=_URL,
    quote="It can easily be checked that the elided hats borne by these tiles fit together with no gaps and no overlaps.",
)
_GROWTH = Source(
    cite=f"{_CITE}, §2",
    url=_URL,
    quote="The implied substitution matrix would necessarily yield a rational asymptotic increase in area after "
    "substitution, whereas we already know that the hat tiling inflates areas by a factor of φ⁴.",
)
_PAIRS = Source(
    cite=f"{_CITE}, §2",
    url=_URL,
    quote="We can then define just two combinatorial substitution rules: one replaces a two-hat compound by a cluster of a "
    "compound and five hats (labelled H₇ in the figure), and the other replaces a single hat by a cluster of a compound and "
    "six hats (labelled H₈).",
)
_SHELL = Source(
    cite=f"{_CITE}, §2",
    url=_URL,
    quote="Within the cluster, we are particularly interested in the “shell” of three light blue tiles adjacent to each "
    "reflected tile. Every reflected tile resides in a congruent, non-overlapping copy of this shell.",
)
_WAYS = Source(
    cite=f"{_CITE}, §2",
    url=_URL,
    quote="Because the hats are aligned with the underlying kite grid, unreflected tiles come in six orientations, all of "
    "which also appear as chain directions.",
)


def _area() -> float:
    """The engine's outline by the shoelace formula; a step of the grid's second direction is √3/2 high."""
    corners = (*engine.OUTLINE, engine.OUTLINE[0])
    return math.sqrt(3) / 2 * abs(sum(a * d - b * c for (a, b), (c, d) in pairwise(corners))) / 2


def _kites_apart(steps: int) -> float:
    """Different kites per hat: 8 if no two hats share one."""
    hats = engine.patch(steps)
    return len({engine.moved(place, kite) for place in hats for kite in engine.KITES}) / len(hats)


def _plain_per_mirrored() -> float:
    """Pairs ``p`` and single hats ``s`` by the paper's two rules, ``p' = p + s`` and ``s' = 5p + 6s``, to the limit; a pair
    holds the one mirrored hat and a plain one, so plain per mirrored are ``(p + s)/p``."""
    p, s = 1, 0
    for _ in range(40):
        p, s = p + s, 5 * p + 6 * s
    return (p + s) / p


def _shell_share(steps: int) -> float:
    """The mirrored hats whose three neighbours lie as in the first cluster, over all mirrored hats; every shell's hats
    counted once."""
    hats = set(engine.patch(steps))
    turns, _, x, y = engine.CLUSTERS["H"][3]
    shells: list[tuple[int, int, int, int]] = []
    mirrored = [place for place in hats if place[1]]
    for place in mirrored:
        turn = (place[0] - turns) % 6
        dx, dy = engine.moved((turn, 0, 0, 0), (x, y))
        home = (turn, 0, place[2] - dx, place[3] - dy)
        shells += [((turn + h[0]) % 6, 0, *engine.moved(home, h[2:])) for h in engine.CLUSTERS["H"][:3]]
    return len(hats & set(shells)) / (3 * len(mirrored))


def _setting(steps: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the steps grown, and no copy moved."""
    return {"steps": float(steps)}


CASES: tuple[Case, ...] = (
    Case(
        key="area",
        unit="",
        # √3·(2 + 3 + 3) = 8√3 = 13.856, with the short side 1.
        expected=lambda: math.sqrt(3) * (2 + math.sqrt(3) * math.sqrt(3) + 3),
        measured=_area,
        # Whole numbers times √3: only rounding is left.
        tolerance=1e-12,
        sources=(_AREA, _SIDES),
        setting=_setting(0),
    ),
    Case(
        key="laid",
        unit="",
        # Eight kites a hat; one kite covered twice would make it 8 − 1/7921.
        expected=lambda: 8.0,
        measured=lambda: _kites_apart(engine.MOST_STEPS),
        tolerance=1e-9,
        sources=(_LAID,),
        setting=_setting(engine.MOST_STEPS),
    ),
    Case(
        key="growth",
        unit="",
        # φ⁴ = (7 + 3√5)/2 = 6.8541; the page's last step 7921/1156 = 6.8521.
        expected=lambda: ((1 + math.sqrt(5)) / 2) ** 4,
        measured=lambda: engine.count(4).hats / engine.count(3).hats,
        # The source's factor is the limit; after four steps 3·10⁻⁴ are left.
        tolerance=1e-3,
        sources=(_GROWTH,),
        setting=_setting(4),
    ),
    Case(
        key="mirrored",
        unit="",
        # (p + s)/p → φ⁴ = 6.8541; the page's largest floor 6912/1009 = 6.8503.
        expected=_plain_per_mirrored,
        measured=lambda: engine.count(4).ratio,
        # Not 1e-6: the rules' limit is an endless floor's, and this one ends; 6·10⁻⁴ are left.
        tolerance=1e-3,
        sources=(_PAIRS, _GROWTH),
        derived=True,
        setting=_setting(4),
    ),
    Case(
        key="shell",
        unit="",
        # All 1009 mirrored hats: 3027 plain ones in their shells, none counted twice.
        expected=lambda: 1.0,
        measured=lambda: _shell_share(engine.MOST_STEPS),
        tolerance=1e-9,
        sources=(_SHELL,),
        setting=_setting(engine.MOST_STEPS),
    ),
    Case(
        key="ways",
        unit="",
        expected=lambda: 6.0,
        measured=lambda: float(len({place[0] for place in engine.patch(2) if not place[1]})),
        tolerance=1e-9,
        sources=(_WAYS,),
        setting=_setting(2),
    ),
)
