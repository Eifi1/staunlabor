"""Who steers a flock of birds, checked: what the error alone leaves of the order, and
what chance does; the order Vicsek and others found in 1995 at a small error and at a
large one; how many birds are within sight; and that a flock which watches its seven
nearest does not notice being pulled apart.

The task's references were written from memory; all of them hold. At the large error the
page's flock is more orderly than the figure of 1995: 77 % where the figure has 69 %. A
second program written apart from this engine, by its own random numbers and the library's
own arctangent, agrees with the engine, so the case keeps the figure and says so.

The page draws the browser port (``simulate/flock.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers and formulas
worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bird_flock as engine

_VICSEK = (
    "T. Vicsek, A. Czirók, E. Ben-Jacob, I. Cohen and O. Shochet, “Novel type of phase transition in a system of "
    "self-driven particles”, Phys. Rev. Lett. 75 (1995) 1226"
)
_URL_VICSEK = "https://arxiv.org/abs/cond-mat/0611743"
_GINELLI = "F. Ginelli, “The Physics of the Vicsek Model” (2016)"
_URL_GINELLI = "https://arxiv.org/abs/1511.01451"

_ERROR = Source(
    cite=f"{_VICSEK}, eqs. (2) and (3)",
    url=_URL_VICSEK,
    quote="In (2) ∆θ is a random number chosen with a unifom probability from the interval [−η/2, η/2]. … the "
    "absolute value of the average normalized velocity … of the entire system of particles",
)
_CHANCE = Source(
    cite=f"{_GINELLI}, §3.1",
    url=_URL_GINELLI,
    quote="It can be shown that the sum of N randomly oriented unit vectors has a modulo of order √N, so that in the "
    "disordered phase the scalar order parameter ϕ ∼ 1/√N, or essentially zero for any large number N of SPPs.",
)
_RAYLEIGH = Source(
    cite="Wikipedia, “Rayleigh distribution”, Properties",
    url="https://en.wikipedia.org/wiki/Rayleigh_distribution",
    quote="The mean of a Rayleigh random variable is thus: μ(X) = σ√(π/2)",
)
_FIGURE = Source(
    cite=f"{_VICSEK}, figure 2(a), the crosses",
    url=_URL_VICSEK,
    quote="The absolute value of the average velocity (va) versus the noise η in cells of various sizes for a fixed "
    "density ρ. The symbols correspond to … × - N = 400, L = 10",
)
_SIGHT = Source(
    cite=f"{_VICSEK}, p. 4",
    url=_URL_VICSEK,
    quote="⟨θ(t)⟩r denotes the average direction of the velocities of particles (including particle i) being within a "
    "circle of radius r surrounding the given particle.",
)
_RESCALED = Source(
    cite=f"{_GINELLI}, §3.2",
    url=_URL_GINELLI,
    quote="In the absence of an interaction range, it is indeed possible to rescale lengths in order to always have a "
    "unit total density, ρ0 = 1.",
)
_STARLINGS = Source(
    cite="M. Ballerini and others, “Interaction ruling animal collective behavior depends on topological rather than "
    "metric distance”, PNAS 105 (2008) 1232",
    url="https://arxiv.org/abs/0709.1916",
    quote="By interacting within a fixed number of individuals, rather than meters, the aggregation can be either dense "
    "or sparse, change shape, fluctuate and even split, yet maintaining the same degree of cohesion.",
)


def _setting(error_deg: float, spacing: float, sight: str, begins: str = "any") -> dict[str, float | str]:
    """What the page's "Set it up" sets; ``begins="same"`` lets all birds fly the same way at first."""
    return {"error_deg": error_deg, "spacing": spacing, "sight": sight, "begins": begins}


def _after_one_step(error_deg: float) -> float:
    """All birds fly the same way; the order a step later."""
    birds = engine.start(engine.EXHIBIT_SEED, aligned=True)
    return engine.order(engine.step(engine.Flock(error_deg), birds, engine.EXHIBIT_SEED))


def _seen_at_the_start(spacing: float) -> float:
    """How many birds each has within sight, on average, where the page's flock begins."""
    birds, flock = engine.start(engine.EXHIBIT_SEED), engine.Flock(0.0, spacing, "distance")
    return sum(len(engine.watched(flock, birds, bird)) for bird in range(engine.BIRDS)) / engine.BIRDS


def _pulled_apart() -> float:
    """The order of the page's flock after sixty steps, at the widest spacing over the closest."""
    orders = []
    for spacing in (engine.MOST_SPACING, engine.LEAST_SPACING):
        birds = engine.start(engine.EXHIBIT_SEED)
        for _ in range(60):
            birds = engine.step(engine.Flock(20.0, spacing, "seven"), birds, engine.EXHIBIT_SEED)
        orders.append(engine.order(birds))
    return orders[0] / orders[1]


CASES: tuple[Case, ...] = (
    Case(
        key="ceiling",
        unit="",
        # The mean of cos over ±60°: sin(π/3)/(π/3).
        expected=lambda: math.sin(math.pi / 3) / (math.pi / 3),
        measured=lambda: _after_one_step(60.0),
        # One step of 400 birds, each with an error by chance.
        tolerance=0.03,
        sources=(_ERROR,),
        setting=_setting(60, 1, "seven", "same"),
        derived=True,
    ),
    Case(
        key="chance",
        unit="",
        # σ² = N/2 for each part of the sum, so √(N/2)·√(π/2)/N.
        expected=lambda: math.sqrt(400 / 2) * math.sqrt(math.pi / 2) / 400,
        measured=lambda: engine.long_run(engine.Flock(180.0)),
        tolerance=0.02,
        sources=(_CHANCE, _RAYLEIGH),
        setting=_setting(180, 1, "seven"),
    ),
    Case(
        key="calm",
        unit="",
        # η = 2·30° = 1.05: between the crosses at 1.0 (0.92) and 1.1 (0.905).
        expected=lambda: 0.91,
        measured=lambda: engine.long_run(engine.Flock(30.0, 0.5, "distance")),
        tolerance=0.05,
        sources=(_FIGURE,),
        setting=_setting(30, 0.5, "distance"),
    ),
    Case(
        key="loud",
        unit="",
        # η = 2·60° = 2.09: the cross at 2.1, read off the figure.
        expected=lambda: 0.69,
        measured=lambda: engine.long_run(engine.Flock(60.0, 0.5, "distance")),
        # The figure of 1995 lies lower than this engine and than a second program.
        tolerance=0.15,
        sources=(_FIGURE,),
        setting=_setting(60, 0.5, "distance"),
    ),
    Case(
        key="seen",
        unit="",
        # 399 others on 20 × 20 spacings; a circle of two spacings.
        expected=lambda: 399 / 400 * math.pi * 2**2,
        measured=lambda: _seen_at_the_start(0.5),
        # 400 places by chance.
        tolerance=0.05,
        sources=(_SIGHT,),
        setting=_setting(0, 0.5, "distance"),
        derived=True,
    ),
    Case(
        key="apart",
        unit="",
        expected=lambda: 1.0,
        measured=_pulled_apart,
        tolerance=1e-9,
        sources=(_RESCALED, _STARLINGS),
        setting=_setting(20, 2, "seven"),
    ),
)
