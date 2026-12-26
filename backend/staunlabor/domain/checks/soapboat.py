"""The boat driven by soap, checked: the pull at the start and the speed, against a silicone boat with a soap-like fuel that Lyu
and others filmed (sourced); the water's rubbing along the bottom, Blasius' shear added up strip by strip (derived); the speed at
which pull and drag are even, by Newton's rule (derived); the speed that camphor keeps up (derived); and the way until the soap
has stopped the boat, by another rule of integration (derived).

The silicone boat's width is not in the text that was read (its supplement was not): it is worked out here from the force the
authors give for ``Δγ·w``, so the first case compares their measured force with that formula, no more. Its speed does not hang on
the width. That the model meets the 250 mm/s so closely is one case and partly luck: the drag at the bow is this site's own
choice, and the boat stood in water 14 mm deep. What is measured is the engine's :func:`figures`, which the browser port
(``simulate/soapboat.ts``) is held to.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import soap_boat as engine

_LYU = Source(
    cite="Lyu et al., “Bio-inspired untethered fully soft robots in liquid actuated by induced energy gradients”, "
    "Natl. Sci. Rev. 6 (2019) 970",
    url="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8291417/",
    quote="the initial stage reached 1256.43 mm/s² and the corresponding propulsive force was 0.98 mN. According to the "
    "traditional Marangoni propulsion principle, the theoretic value of the propulsion force can be approximated as 0.87 mN",
)
_PEAK = Source(
    cite="Lyu et al. (2019), on the peak speed",
    url="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8291417/",
    quote="the prototype robot can reach a peak speed of 250 mm/s with ease under the actuation of DBSA. With a body length of "
    "45 mm, such a velocity corresponds to 5.5 body lengths per second",
)
_DBSA = Source(
    cite="Lyu et al. (2019), table 1 (surface tension in dyn/cm)",
    url="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8291417/",
    quote="DBSA Soluble 26.0 Anionic surfactant",
)
_BURTON = Source(
    cite="L. J. Burton, N. Cheng, C. Vega, J. Andrés, J. W. M. Bush, “Biomimicry and the culinary arts”, Bioinspir. Biomim. 8 "
    "(2013) 044003, §2",
    url="https://thales.mit.edu/bush/wp-content/uploads/2013/10/burton-Biomimicry.pdf",
    quote="The boat thus accelerates until the hydrodynamic drag balances the propulsive Marangoni force. Most soaps decrease "
    "the surface tension at an air–water surface, σ = 70 dyn cm−1, by a factor of 2",
)
_SATURATED = Source(
    cite="L. J. Burton et al. (2013), §2, on the end of the run",
    url="https://thales.mit.edu/bush/wp-content/uploads/2013/10/burton-Biomimicry.pdf",
    quote="the soap boat’s journey is relatively short (∼10 s) in a closed geometry as the interface soon becomes saturated in "
    "surfactant, which suppresses the propulsive surface tension gradient",
)
_WATER = Source(
    cite="Wikipedia, “Surface tension”",
    url="https://en.wikipedia.org/wiki/Surface_tension",
    quote="72.8 millinewtons (mN) per meter at 20 °C",
)
_BLASIUS = Source(
    cite="Wikipedia, “Blasius boundary layer” (the formulas as they stand there: τ_w = 0.332 √(ρμU³/x), F = 1.328 √(ρμlU³))",
    url="https://en.wikipedia.org/wiki/Blasius_boundary_layer",
    quote="The factor 2 in the drag force formula is to account both sides of the plate.",
)
_RATE = Source(
    cite="M. Shimokawa, M. Oho, K. Tokuda, H. Kitahata, “Power law observed in the motion of an asymmetric camphor boat under viscous "
    "conditions”, arXiv:1807.00259, discussion",
    url="https://arxiv.org/abs/1807.00259",
    quote="a = 1.8 × 10−2 s−1 was used, which was based on the experimental observation reported in the previous work",
)
_CAMPHOR = Source(
    cite="N. J. Suematsu, T. Sasaki, S. Nakata, H. Kitahata, “Quantitative estimation of the parameters for self-motion driven "
    "by difference in surface tension”, Langmuir 30 (2014) 8101, abstract",
    url="https://doi.org/10.1021/la501628d",
    quote="the camphor boat generated a driving force of 4.2 μN, which corresponds to a difference in surface tension of "
    "1.1 mN m(-1)",
)

_PAGE = engine.Setup()
_CAMPHOR_BOAT = engine.Setup(fuel="camphor", drop_mn_m=1.1)

#: The silicone boat: 0.87 mN by 72.8 − 26.0 mN/m make 1.86 cm of width; 0.78 g on that by 4.5 cm lie 0.93 mm deep.
_SILICONE = engine.Setup(drop_mn_m=46.8, length_cm=4.5, width_cm=1.86, draft_mm=0.93, dish_cm=70.0)


def _figures(setup: engine.Setup) -> engine.SoapboatFigures:
    return engine.figures(setup, engine.track(setup))


def _drag(v: float) -> float:
    """The page's boat, 6 cm long and 0.5 mm deep: its drag per metre of width, N/m, written out again."""
    return 0.664 * math.sqrt(1000 * 0.001 * 0.06 * v**3) + 0.5 * 1000 * 0.0005 * v**2


def _even_cm_s(pull: float) -> float:
    """Newton's rule on ``drag(v) = pull``, both per metre of width."""
    v = 0.1
    for _ in range(40):
        slope = 1.5 * 0.664 * math.sqrt(1000 * 0.001 * 0.06 * v) + 1000 * 0.0005 * v
        v -= (_drag(v) - pull) / slope
    return 100 * v


def _rubbed_mn() -> float:
    """Blasius' shear ``0.332·√(ρ·μ·v³/x)`` over the bottom, in strips evenly wide in ``√x``, where it is finite at the bow."""
    v = _even_cm_s(0.036) / 100
    strips = 1000
    step = math.sqrt(0.06) / strips
    total = 0.0
    for k in range(strips):
        root = (k + 0.5) * step
        total += 0.332 * math.sqrt(1000 * 0.001 * v**3 / root**2) * 2 * root * step
    return 1000 * 0.03 * total


def _way_m() -> float:
    """The page's boat over 40 s by the midpoint rule: 30 g to a metre of its width, the pull gone when 125 cm² a second have
    filled the dish."""
    full = math.pi * 20**2 / 125
    dt = 0.002

    def slope(t: float, v: float) -> float:
        return (0.036 * max(0.0, 1 - t / full) - _drag(max(0.0, v))) / 0.03

    return _midpoint(slope, dt, 40.0)


def _midpoint(slope: Callable[[float, float], float], dt: float, end: float) -> float:
    speed = way = 0.0
    for k in range(round(end / dt)):
        middle = speed + dt / 2 * slope(k * dt, speed)
        speed += dt * slope((k + 0.5) * dt, middle)
        way += dt * middle
    return way


CASES: tuple[Case, ...] = (
    Case(
        key="pull",
        unit="mN",
        # 0.98 mN from the film; the formula 46.8 mN/m · 1.86 cm = 0.87 mN, 11 % less, as the authors found.
        expected=lambda: 0.98,
        measured=lambda: _figures(_SILICONE).push_mn,
        tolerance=0.12,
        sources=(_LYU, _DBSA, _WATER),
        setting=asdict(_SILICONE),
    ),
    Case(
        key="speed",
        unit="cm/s",
        # 250 mm/s at the peak; the model 24.7 cm/s.
        expected=lambda: 25.0,
        measured=lambda: _figures(_SILICONE).top_cm_s,
        tolerance=0.02,
        sources=(_PEAK, _DBSA, _WATER),
        setting=asdict(_SILICONE),
    ),
    Case(
        key="skin",
        unit="mN",
        # 0.332·√(ρμv³/x) over 6 cm by 3 cm at 25.0 cm/s: 0.611 mN.
        expected=_rubbed_mn,
        measured=lambda: _figures(_PAGE).skin_mn,
        tolerance=1e-9,
        sources=(_BLASIUS,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="steady",
        unit="cm/s",
        # 0.036 N/m = 0.664·√(0.06·v³) + 0.25·v²: 25.0 cm/s.
        expected=lambda: _even_cm_s(0.036),
        measured=lambda: _figures(_PAGE).steady_cm_s,
        tolerance=1e-9,
        sources=(_BURTON, _BLASIUS),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="camphor",
        unit="cm/s",
        # 4 cm²/s ÷ (0.018/s · 1257 cm²) = 17.7 % covered; 82.3 % of 1.1 mN/m keep up 2.70 cm/s.
        expected=lambda: _even_cm_s(0.0011 * (1 - 4 / (0.018 * math.pi * 20**2))),
        measured=lambda: _figures(_CAMPHOR_BOAT).last_cm_s,
        tolerance=1e-9,
        sources=(_CAMPHOR, _RATE, _BLASIUS),
        derived=True,
        setting=asdict(_CAMPHOR_BOAT),
    ),
    Case(
        key="way",
        unit="m",
        # The midpoint rule in steps of 2 ms: 1.648 m.
        expected=_way_m,
        measured=lambda: _figures(_PAGE).way_m,
        tolerance=1e-6,
        sources=(_SATURATED, _BURTON, _BLASIUS),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
