"""The snowflake grown cell by cell, checked: the first step by hand from Reiter's weights; the plate
that grows from dry air, ring by ring; the water the ice has taken against what the air is missing
(derived); how much more a plate's corner is given than its side's middle, against the resting vapour
relaxed cell by cell (derived); and the six arms, alike to the last cell.

Reiter's paper was read in his own preprint; the published version, behind the publisher's paywall,
was not. Gravner and Griffeath's two-dimensional paper (2008) was not read; the page does not use it.

There is no route: the page draws the browser port (``simulate/snowflake.ts``), held to this
engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import snow_crystal as engine

_CITE = "C. A. Reiter, “A local cellular model for snow crystal growth” (preprint; Chaos, Solitons & Fractals 23, 2005)"
_URL = "https://webbox.lafayette.edu/~reiterc/mvp/sfn/sfn_pp.pdf"
_CITE_LI = "J. Li, L. P. Schaposnik, “Interface control and snow crystal growth” (2015), arXiv:1505.02042"
_URL_LI = "https://arxiv.org/abs/1505.02042"

_WEIGHTS = Source(
    cite=f"{_CITE}, §Model and Parameter Diagram",
    url=_URL,
    quote="We will use the average of the current cell value with the average of its nearest neighbors. Thus, the "
    "center cell has weight 1/2 while the six neighboring cells each have weight 1/12.",
)
_STAGE = Source(
    cite=f"{_CITE}, §Model and Parameter Diagram",
    url=_URL,
    quote="At the next stage, the values of the cells are given by the values at the receptive sites plus a constant "
    "plus a diffusion term. The diffusion term is a local average of a modified cellular field obtained by setting "
    "the receptive sites to zero.",
)
_PLATES = Source(
    cite=f"{_CITE}, §Model and Parameter Diagram",
    url=_URL,
    quote="When β = 0 and γ = 0, no growth appears. When β = 0 and γ > 0, plates form, the rate depending upon γ.",
)
_CONSERVED = Source(
    cite=f"{_CITE_LI}, §II",
    url=_URL_LI,
    quote="it states that a cell z retains (1 − α/2) fraction of ut−(z), uniformly distributes the remaining to its "
    "six neighbours, and receives α/12 fraction from each neighbour. The total amount of ut(z) would be conserved "
    "within the entire system",
)
_SIXFOLD = Source(
    cite=f"{_CITE_LI}, §III",
    url=_URL_LI,
    quote="Since there is a six fold symmetry, we only focus on one twelfth of the cells",
)
_CORNERS = Source(
    cite="K. G. Libbrecht, “Snow Crystals” (2019), arXiv:1910.06389, fig. 1.9",
    url="https://arxiv.org/abs/1910.06389",
    quote="The six corners of a thin hexagonal plate stick out into the humid air around it. Water vapor condenses "
    "preferentially on the corners as a result, making them stick out even farther.",
)

_LITTLE = 0.0005
_STEPS = 60


def _air(vapour: float, added: float, steps: float) -> dict[str, float | str]:
    return {"vapour": vapour, "added": added, "uneven_pct": 0.0, "steps": steps}


def _first() -> float:
    flake = engine.Crystal(engine.Air(0.4, _LITTLE), 0)
    flake.step()
    return flake.water(1, 0)


def _plate() -> float:
    flake = engine.Crystal(engine.Air(0.0, 0.05), 0)
    flake.grow(200)
    return float(flake.ice)


def _taken() -> float:
    """What the ice and its rim hold after the steps."""
    flake = engine.Crystal(engine.Air(0.4, _LITTLE), 0)
    flake.grow(_STEPS)
    return sum(flake.kept) / engine.ONE


def _missing() -> float:
    """The first cell of ice, what the air is short of (a rim's or ice's cell of all it held at the start),
    and what the rim's cells were given from outside, counted step by step."""
    flake = engine.Crystal(engine.Air(0.4, _LITTLE), 0)
    given = 0.0
    for _ in range(_STEPS):
        given += _LITTLE * len(flake.rim)
        flake.step()
    short = sum(0.4 - v / engine.ONE for v in flake.vapour)
    # The first cell of ice stands where air would: it is not water that came out of the air.
    return 1 - 0.4 + short + given


def _corner_by_rows() -> float:
    """The resting vapour about the plate by plain averaging, each cell in turn the mean of its six
    neighbours, on coordinates; the corner's gift over the middle's."""
    side, air = engine.PLATE + 1, engine.PLATE_AIR
    reach = range(-2 * air, 2 * air + 1)
    free = [
        (q, r)
        for q in reach
        for r in reach
        if max(abs(q), abs(r), abs(q + r)) > side and q * q + q * r + r * r < air * air
    ]
    # One twelfth of the turn is enough: every other cell equals its image there.
    images = {}
    for q, r in free:
        a, b = sorted((abs(q), abs(r), abs(q + r)))[:2]
        images[q, r] = (b, a)
    kept = sorted(set(images.values()))
    u = dict.fromkeys(kept, 1.0)

    def held(q: int, r: int) -> float:
        if (q, r) in images:
            return u[images[q, r]]
        return 0.0 if max(abs(q), abs(r), abs(q + r)) <= side else 1.0

    def about(q: int, r: int) -> float:
        return sum(held(q + a, r + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, -1), (-1, 1)))

    for _ in range(1200):
        for cell in kept:
            u[cell] += 1.8 * (about(*cell) / 6 - u[cell])
    half = side // 2
    return about(side, 0) / about(side - half, half)


def _corner() -> float:
    given = engine.uptake()
    return given[0] / given[len(given) // 2]


def _alike() -> float:
    flake = engine.Crystal(engine.Air(0.8, _LITTLE), 0)
    flake.grow(95)
    return flake.look().alike_pct


CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="",
        # 0.4 of its own, 3 of its 6 neighbours are free air: 3 · 0.4/12 = 0.1, and 0.0005: 0.5005.
        expected=lambda: 0.4 + 3 * 0.4 / 12 + 0.0005,
        measured=_first,
        # Water is counted in units of 2⁻⁴⁰, about 1e-12, and rounded down.
        tolerance=1e-11,
        sources=(_WEIGHTS, _STAGE),
        setting=_air(0.4, _LITTLE, 1.0),
    ),
    Case(
        key="plate",
        unit="",
        # A ring every 1/0.05 = 20 steps, 10 rings in 200: 1 + 6·(1 + 2 + … + 10) = 331 cells.
        expected=lambda: float(1 + 6 * sum(range(1, 11))),
        measured=_plate,
        # A count.
        tolerance=0.0,
        sources=(_PLATES,),
        setting=_air(0.0, 0.05, 200.0),
    ),
    Case(
        key="water",
        unit="",
        expected=_missing,
        measured=_taken,
        # Every spreading cell rounds down by less than 2⁻⁴⁰: over all cells and steps under 1e-6.
        tolerance=1e-6,
        sources=(_CONSERVED,),
        derived=True,
        setting=_air(0.4, _LITTLE, float(_STEPS)),
    ),
    Case(
        key="corner",
        unit="",
        expected=_corner_by_rows,
        measured=_corner,
        # Two relaxations of the same balance, both run until they rest.
        tolerance=1e-8,
        sources=(_CORNERS, _WEIGHTS),
        derived=True,
        setting=_air(0.0, 0.05, 160.0),
    ),
    Case(
        key="alike",
        unit="%",
        expected=lambda: 100.0,
        measured=_alike,
        # Whole numbers throughout: nothing to round differently on two arms.
        tolerance=0.0,
        sources=(_SIXFOLD,),
        setting=_air(0.8, _LITTLE, 95.0),
    ),
)
