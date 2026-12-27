"""The runner on the water, checked: the most a metre of leg can carry, against the figure Koh and others give (sourced); the
largest water strider's reserve, worked out from its measured mass and legs (derived); how large an animal of the same shape
could be, by halving (derived); the deepest dimple, by stepping along Young and Laplace's equation (derived); the water missing
in the dimples against the animal's own mass (derived); and the dimple under eleven animals, found by weighing the water missing
in it level by level (derived).

No source was found that puts a whole live strider's load to the test; the 152 dynes of a single leg that Feng and others
measured (Langmuir 23, 2007) come without that leg's length in what was read, so they are told on the page and not checked here.
What is measured is the engine's :func:`figures`, which the browser port (``simulate/waterstrider.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import surface_walker as engine

_KOH = Source(
    cite="J.-S. Koh et al., “Jumping on water: Surface tension-dominated jumping of water striders and robotic insects”, "
    "Science 349 (2015) 517, abstract",
    url="https://doi.org/10.1126/science.aab1637",
    quote="with a force just below that required to break the water surface (144 millinewtons/meter)",
)
_WATER = Source(
    cite="Wikipedia, “Surface tension”",
    url="https://en.wikipedia.org/wiki/Surface_tension",
    quote="72.8 millinewtons (mN) per meter at 20 °C",
)
_BUSH = Source(
    cite="J. W. M. Bush, D. L. Hu, “Walking on Water: Biolocomotion at the Interface”, Annu. Rev. Fluid Mech. 38 (2006) 339, "
    "figure 3",
    url="https://thales.mit.edu/bush/wp-content/uploads/2012/09/Bush_Hu_2006.pdf",
    quote="such as the water strider leg, weight is supported principally by the curvature force per unit length 2σ sinθ",
)
_BAUDOIN = Source(
    cite="Bush and Hu (2006), §3, on Baudoin (1955)",
    url="https://thales.mit.edu/bush/wp-content/uploads/2012/09/Bush_Hu_2006.pdf",
    quote="where L is the characteristic insect size, as one expects because M ∼ L3 and P ∼ L",
)
_KELLER = Source(
    cite="Bush and Hu (2006), §2.2, on Mansfield et al. (1997) and Keller (1998)",
    url="https://thales.mit.edu/bush/wp-content/uploads/2012/09/Bush_Hu_2006.pdf",
    quote="the curvature force is precisely equal to the weight of fluid displaced outside the contact line",
)
_GIGAS = Source(
    cite="W. Kim et al., “Allometry of antipredatory jumping on water by water striders” (preprint of “Two different jumping "
    "mechanisms of water striders are determined by body size”, PNAS 2023), supplement, table S1, males (mass in mg; middle and "
    "hind leg in cm)",
    url="https://assets-eu.researchsquare.com/files/rs-2287261/v1/7e6a4ee231ea6e5498b1e2ba.pdf",
    quote="Sample size (nr of individuals) 16 … Mass (mean ± SD, min-max; mg) 414 ± 59, 316-511 … Maximum wetted leg length (Tibia + tarsus length; cm) 5.35 ± 0.60 "
    "… 7.35 ± 1.16",
)
_PALUDUM = Source(
    cite="W. Kim et al., the same supplement, table S3, Aquarius paludum (middle and hind leg)",
    url="https://assets-eu.researchsquare.com/files/rs-2287261/v1/7e6a4ee231ea6e5498b1e2ba.pdf",
    quote="48 ± 4, 43-54 … 1.34 ± 0.07 … 0.95 ± 0.07",
)
_BAEK = Source(
    cite="M. Baek et al., “Water strider females use individual experience to adjust jumping behaviour to their weight within "
    "physical constraints of water surface tension”, Sci. Rep. 10 (2020) 18657, methods",
    url="https://doi.org/10.1038/s41598-020-75564-x",
    quote="equal to the critical depth, √2 l_C, just before meniscus breaking",
)

_PAGE = engine.Setup()
_GIANT = engine.Setup(animal="gigas")
_LOADED = engine.Setup(riders=10)

#: Water's capillary length squared, m², and the page's animal: 48 mg on 2·(13.4 + 9.5) mm of leg.
_SQUARE = 0.0728 / (1000 * 9.80665)
_LEGS_M = 0.0458


def _limit() -> float:
    """The size at which the weight ``48 mg·s³·g`` has caught up with ``2·γ·45.8 mm·s``, by halving."""
    low, high = 1.0, 10.0
    for _ in range(60):
        middle = (low + high) / 2
        if 48e-6 * 9.80665 * middle**3 < 2 * 0.0728 * _LEGS_M * middle:
            low = middle
        else:
            high = middle
    return low


def _deepest_mm() -> float:
    """``dz/dφ = ℓ²·sin φ/z`` from a level surface to an upright one, by Runge and Kutta's rule."""

    def slope(phi: float, z: float) -> float:
        return _SQUARE * math.sin(phi) / z

    phi = 1e-4
    z = math.sqrt(_SQUARE) * phi
    steps = 20_000
    step = (math.pi / 2 - phi) / steps
    for _ in range(steps):
        a = slope(phi, z)
        b = slope(phi + step / 2, z + step / 2 * a)
        c = slope(phi + step / 2, z + step / 2 * b)
        d = slope(phi + step, z + step * c)
        z += step / 6 * (a + 2 * b + 2 * c + d)
        phi += step
    return 1000 * z


def _lifted_n(depth_m: float) -> float:
    """What dimples ``depth_m`` deep carry along the page animal's legs: the weight of the water missing on both sides, summed
    over 4000 levels; at the depth ``z`` the surface has the slope ``φ`` with ``z² = 2·ℓ²·(1 − cos φ)``."""
    levels = 4000
    area = 0.0
    for k in range(levels):
        z = (k + 0.5) * depth_m / levels
        cosine = 1 - z**2 / (2 * _SQUARE)
        area += z * cosine / math.sqrt(1 - cosine**2) * depth_m / levels
    return 2 * area * _LEGS_M * 1000 * 9.80665


def _depth_mm(load_n: float) -> float:
    """The depth whose missing water weighs ``load_n``, by halving."""
    low, high = 0.0, 0.0038
    for _ in range(50):
        middle = (low + high) / 2
        if _lifted_n(middle) < load_n:
            low = middle
        else:
            high = middle
    return 1000 * low


def _drawn_mm() -> float:
    """The depth at the leg in the surface the page draws under eleven animals."""
    slope = engine.figures(_LOADED).slope_deg
    return engine.surface(_LOADED, slope or 0.0, 2)[0][1]


CASES: tuple[Case, ...] = (
    Case(
        key="breaks",
        unit="mN/m",
        # 144 mN/m; the model 2 · 72.8 = 145.6, 1.1 % more.
        expected=lambda: 144.0,
        measured=lambda: engine.figures(_PAGE).break_mn_m,
        tolerance=0.012,
        sources=(_KOH, _WATER),
        setting=asdict(_PAGE),
    ),
    Case(
        key="giant",
        unit="",
        # 2 · 72.8 mN/m · 254 mm = 37.0 mN over 414 mg · g = 4.06 mN: 9.11.
        expected=lambda: 2 * 0.0728 * 2 * (0.0535 + 0.0735) / (414e-6 * 9.80665),
        measured=lambda: engine.figures(_GIANT).margin,
        tolerance=1e-9,
        sources=(_GIGAS, _BUSH, _WATER),
        derived=True,
        setting=asdict(_GIANT),
    ),
    Case(
        key="limit",
        unit="",
        # 48 mg · s³ · g = 2 · 72.8 mN/m · 45.8 mm · s: s = 3.76.
        expected=_limit,
        measured=lambda: engine.figures(_PAGE).limit_times,
        tolerance=1e-9,
        sources=(_BAUDOIN, _PALUDUM, _WATER),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="deepest",
        unit="mm",
        # The surface stepped from level to upright: 3.85 mm.
        expected=_deepest_mm,
        measured=lambda: engine.figures(_PAGE).deepest_mm,
        tolerance=1e-6,
        sources=(_BAEK, _WATER),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="hollow",
        unit="mm³",
        # 48 mg of water are 48 mm³.
        expected=lambda: 48.0,
        measured=lambda: engine.figures(_PAGE).hollow_mm3,
        tolerance=1e-9,
        sources=(_KELLER, _PALUDUM),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="loaded",
        unit="mm",
        # Eleven animals, 528 mg: the dimple whose missing water weighs as much, found level by level: 2.34 mm.
        expected=lambda: _depth_mm(11 * 48e-6 * 9.80665),
        measured=_drawn_mm,
        tolerance=1e-6,
        sources=(_KELLER, _PALUDUM, _WATER),
        derived=True,
        setting=asdict(_LOADED),
    ),
)
