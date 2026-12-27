"""The balloon on the wall, checked: how much of the charge the image in concrete carries, by the image charge's formula; the pull on
each square metre close to a metal wall, by the field of a wide sheet (derived); the pull from a metre away, where the
spot has shrunk to a point, by Coulomb's law (derived); the charge at which the air before a metal wall sparks; the weakest pull
with which friction still carries the balloon (derived); and how long the balloon hangs, by adding up pairs of thin rings
(derived).

No measured balloon on a wall was found to hold the page to: the pages that show the experiment give no charge, no force and no
time. So the cases hold the parts of the model to their formulas, and the angles and times themselves are the model's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import static_cling as engine

_IMAGE = Source(
    cite="Wikipedia, “Method of image charges”, §Reflection in a dielectric planar interface",
    url="https://en.wikipedia.org/wiki/Method_of_image_charges",
    quote="Unlike the case of the metal, the image charge q′ is not exactly opposite to the real charge: q′ = (ε1 − ε2)/(ε1 + ε2) q.",
)
_METAL = Source(
    cite="Wikipedia, “Method of image charges”, §Point charges",
    url="https://en.wikipedia.org/wiki/Method_of_image_charges",
    quote="This situation is equivalent to the original setup, and so the force on the real charge can now be calculated with "
    "Coulomb's law between two point charges.",
)
_EPSILON = Source(
    cite="Wikipedia, “Relative permittivity”, table “Relative permittivities of some materials at room temperature under 1 kHz”",
    url="https://en.wikipedia.org/wiki/Relative_permittivity",
    quote="Concrete 4.5",
)
_SHEET = Source(
    cite="Wikipedia, “Electric field”, table of common static charge configurations",
    url="https://en.wikipedia.org/wiki/Electric_field",
    quote="Infinitely large surface: E = σ/(2ε0) x̂, where σ is uniform surface charge density.",
)
_SURFACE = Source(
    cite="Wikipedia, “Surface charge”, §Conductors",
    url="https://en.wikipedia.org/wiki/Surface_charge",
    quote="Instead, the entirety of the charge of the conductor resides on the surface, and can be expressed by the equation: "
    "σ = E ε0",
)
_AIR = Source(
    cite="Wikipedia, “Dielectric strength”, table “Dielectric strength (in MV/m) of various common materials”",
    url="https://en.wikipedia.org/wiki/Dielectric_strength",
    quote="Air 3",
)
_FRICTION = Source(
    cite="Wikipedia, “Friction”, §Dry friction",
    url="https://en.wikipedia.org/wiki/Friction",
    quote="The Coulomb friction Ff may take any value from zero up to μFn",
)
_DECAY = Source(
    cite="J. Méndez Harper, D. Harvey, T. Huang, J. McGrath III, D. Meer, J. C. Burton, “The lifetime of charged dust in the "
    "atmosphere”, arXiv:2206.06848 (2022)",
    url="https://arxiv.org/abs/2206.06848",
    quote="For RH < 30%, all particles experienced charge decay over a characteristic half-life, t1/2, of 2-8 days. […] Yet, even "
    "the shortest decay times in our experiments greatly exceed those of seconds to hours reported in several previous works",
)

#: The electric constant, F/m, and standard gravity, m/s², written out again by hand.
_EPS0 = 8.8541878188e-12
_G = 9.80665


def _figures(**values: float | str) -> engine.ClingFigures:
    return engine.figures(engine.Balloon(**values))  # type: ignore[arg-type]


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "density_uc": 20.0,
        "spot_cm": 7.0,
        "mass_g": 2.0,
        "friction": 0.6,
        "half_life_min": 30.0,
        "time_min": 0.0,
        "wall": "concrete",
    }
    return out | values


def _pair_n(density: float, a: float, gap: float, share: float, rings: int = 100) -> float:
    """Spot and image cut into rings and sectors, Coulomb's law for every pair, N."""
    apart = 2 * gap
    radii = [(k + 0.5) * a / rings for k in range(rings)]
    turns = 160
    cosines = [math.cos(math.pi * (k + 0.5) / turns) for k in range(turns)]
    total = 0.0
    for i, r in enumerate(radii):
        for s in radii[: i + 1]:
            pair = sum((r * r + s * s - 2 * r * s * c + apart * apart) ** -1.5 for c in cosines) / turns
            total += (1 if s == r else 2) * r * s * pair
    charge = 2 * math.pi * density * a / rings
    return share * charge**2 * apart * total / (4 * math.pi * _EPS0)


def _lasts_by_rings() -> float:
    """How long the page's balloon hangs, min: the greatest turning moment of the pull against the weight's."""
    radius, a, share = 0.14, 0.07, 3.5 / 5.5

    def turning(angle: float) -> float:
        return angle * _pair_n(20e-6, a, (a * a / 2 + (radius * angle) ** 2) / (2 * radius), share, 40)

    # The moment is flat near its greatest: a coarse search, then the fine sum once.
    best = max((0.40 + 0.005 * k for k in range(21)), key=turning)
    pull = _pair_n(20e-6, a, (a * a / 2 + (radius * best) ** 2) / (2 * radius), share)
    return 30 * math.log2(math.sqrt(pull * best / (0.002 * _G)))


CASES: tuple[Case, ...] = (
    Case(
        key="image",
        unit="",
        # (4.5 − 1)/(4.5 + 1) = 0.636.
        expected=lambda: 3.5 / 5.5,
        measured=lambda: _figures().image_share,
        tolerance=1e-9,
        sources=(_IMAGE, _EPSILON),
        setting=_setting(),
    ),
    Case(
        key="pressure",
        unit="Pa",
        # The image sheet's field σ/2ε₀ on the charge σ of each square metre: 22.6 Pa.
        expected=lambda: 20e-6 * 20e-6 / (2 * _EPS0),
        measured=lambda: _figures(wall="metal").pressure_pa,
        tolerance=1e-9,
        sources=(_SHEET, _METAL),
        derived=True,
        setting=_setting(wall="metal"),
    ),
    Case(
        key="far",
        unit="N",
        # q = σ·πa² = 56.5 nC, its image 2 m away: q²/(4πε₀·4 m²) = 7.18 µN.
        expected=lambda: (20e-6 * math.pi * 0.03**2) ** 2 / (4 * math.pi * _EPS0 * 2.0**2),
        measured=lambda: engine.pull_n(20e-6, 0.03, 1.0, engine.image_share("metal")),
        # The spot is no point: its edge lowers the pull by about (3/2)·(a/2d)², 0.03 per cent here.
        tolerance=1e-3,
        sources=(_METAL,),
        derived=True,
        setting=_setting(wall="metal", spot_cm=3.0),
    ),
    Case(
        key="spark",
        unit="µC/m²",
        # 3 MV/m times ε₀ = 26.6 µC/m²: the balloon's charge and the wall's are equal, the metal's field is σ/ε₀.
        expected=lambda: 3e6 * _EPS0 * 1e6,
        measured=lambda: _figures(wall="metal").spark_uc,
        tolerance=1e-9,
        sources=(_SURFACE, _AIR),
        setting=_setting(wall="metal"),
    ),
    Case(
        key="slide",
        unit="mN",
        # 2 g weigh 19.6 mN; with μ = 0.2 the wall must pull five times as hard: 98.1 mN.
        expected=lambda: 2.0 * _G / 0.2,
        measured=lambda: _figures(friction=0.2).least_mn,
        tolerance=1e-9,
        sources=(_FRICTION,),
        derived=True,
        setting=_setting(friction=0.2),
    ),
    Case(
        key="lasts",
        unit="min",
        # 12.18 min.
        expected=_lasts_by_rings,
        measured=lambda: _figures().lasts_min,
        # Thin rings instead of the page's sum over distances: they meet to better than a thousandth.
        tolerance=1e-3,
        sources=(_DECAY, _METAL),
        derived=True,
        setting=_setting(),
    ),
)
