"""Hydrogen's whisper, checked: the wave's length against the measured one; the direction in which the Scutum–Centaurus arm is seen
along its edge against the paper the arm is from; a place in the outer galaxy against a distance astronomers name for it; and, derived,
the two places of one speed, what dust leaves of visible light, and how many atoms make one wave a second.

Read on 2026-12-26: Wikipedia's "Hydrogen line", "Extinction (astronomy)", "Oort constants" and "H I region"; Reid and others 2019
(arXiv:1910.03357), abstract, sections 3 and 8 and table 2; Nakanishi and Sofue 2003 (arXiv:astro-ph/0304338), sections 1 to 4;
McClure-Griffiths and others 2023 (arXiv:2307.08464), section 2 and the caption of figure 10; Kalberla and Dedes 2008 (arXiv:0804.4831),
abstract and sections 3 and 4; Dickey and others 2009 (arXiv:0901.0968), abstract; Furlanetto 2015 (arXiv:1511.01131), in part.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hyperfine_21cm as engine

_LINE = Source(
    cite="Wikipedia, “Hydrogen line”",
    url="https://en.wikipedia.org/wiki/Hydrogen_line",
    quote="The electromagnetic radiation producing this line has a frequency of 1420.405751768(2) MHz (1.42 GHz), which is "
    "equivalent to a wavelength of 21.106114054160(30) cm in a vacuum.",
)
_REID = "M. J. Reid and others, “Trigonometric parallaxes of high-mass star forming regions: our view of the Milky Way” (2019)"
_ARMS = Source(
    cite=f"{_REID}, table 2, “Sct-Cen”",
    url="https://arxiv.org/abs/1910.03357",
    quote="ℓ tangency (deg) 306.1 … β_kink (deg) 23 … R_kink (kpc) 4.91 ± 0.09 … ψ_< (deg) 14.1 ± 1.7",
)
_SUN = Source(
    cite=f"{_REID}, abstract",
    url="https://arxiv.org/abs/1910.03357",
    quote="estimates of the distance to the Galactic center, Ro = 8.15 +/- 0.15 kpc, the circular rotation speed at the Sun's "
    "position, To = 236 +/- 7 km/s",
)
_FAR = Source(
    cite="N. M. McClure-Griffiths, S. Stanimirović, D. R. Rybarczyk, “Atomic hydrogen in the Milky Way: a stepping stone in the "
    "evolution of galaxies” (2023), on a region between ℓ = 339° and 342°",
    url="https://arxiv.org/abs/2307.08464",
    quote="The outer Galaxy region shows absorption and emission between 15 km s⁻¹ < v_LSR < 35 km s⁻¹, where for a flat rotation "
    "curve d ≈ 20 kpc and R ∼ 12.5 kpc.",
)
_SPEED = Source(
    cite="H. Nakanishi, Y. Sofue, “Three-dimensional distribution of the ISM in the Milky Way Galaxy: I. The H I disk” (2003), "
    "section 3.1",
    url="https://arxiv.org/abs/astro-ph/0304338",
    quote="In the inner Galaxy (R < R₀) we have two adequate solutions, r = R₀ cos l ± √(R² − R₀² sin² l); that is, we have the "
    "two-fold of kinematic distance in the inner Galaxy.",
)
_DUST = Source(
    cite="Wikipedia, “Extinction (astronomy)”",
    url="https://en.wikipedia.org/wiki/Extinction_(astronomy)",
    quote="For stars lying near the plane of the Milky Way which are within a few thousand parsecs of the Earth, extinction in the "
    "visual band of frequencies (photometric system) is roughly 1.8 magnitudes per kiloparsec.",
)
_RATE = Source(
    cite="S. R. Furlanetto, “The 21-cm line as a probe of reionization” (2015)",
    url="https://arxiv.org/abs/1511.01131",
    quote="For the 21-cm transition, A₁₀ = 2.85 × 10⁻¹⁵ s⁻¹ and g₁/g₀ = 3.",
)

#: The direction of the far region, the middle of its longitudes and of its speeds.
_FAR_SETTING: dict[str, float | str] = {"longitude": 340.5, "speed": 25.0, "rotation": engine.MEASURED_KMS}
_PAIR_SETTING: dict[str, float | str] = {"longitude": 30.0, "speed": 42.0, "rotation": engine.MEASURED_KMS}


def _edge_on_deg() -> float:
    """The smallest direction in which the Scutum–Centaurus arm is met on the side where the arm runs outwards, degrees."""
    arm = next(arm for arm in engine.ARMS if arm.key == "scutum")
    directions = []
    for tenth in range(-900, 0):
        angle, radius = math.radians(tenth / 10), engine.arm_radius(arm, tenth / 10)
        directions.append(math.atan2(radius * math.sin(angle), engine.SUN_KPC - radius * math.cos(angle)))
    return 360 + math.degrees(min(directions))


def _far_place_kpc() -> float:
    """The farther of the two places at 42 km/s in the direction 30°, by hand: the sine is a half."""
    ring = engine.SUN_KPC * 118 / 160
    return engine.SUN_KPC * math.sqrt(3) / 2 + math.sqrt(ring**2 - (engine.SUN_KPC / 2) ** 2)


CASES: tuple[Case, ...] = (
    Case(
        key="wave",
        unit="cm",
        expected=lambda: 21.106114054160,
        # km/s over MHz is a length in millimetres.
        measured=lambda: engine.LIGHT_KMS / engine.figures(engine.Setup(speed=0.0)).mhz * 0.1,
        tolerance=1e-9,
        sources=(_LINE,),
        setting={"longitude": 50.0, "speed": 0.0, "rotation": engine.MEASURED_KMS},
    ),
    Case(
        key="edge",
        unit="°",
        expected=lambda: 306.1,
        measured=_edge_on_deg,
        # The table rounds the slope to a tenth of a degree; the arm gives 306.3°.
        tolerance=0.001,
        sources=(_ARMS,),
        setting={"longitude": 306.0, "speed": -45.0, "rotation": engine.MEASURED_KMS},
    ),
    Case(
        key="far",
        unit="kpc",
        expected=lambda: 20.0,
        measured=lambda: engine.places(engine.Setup(340.5, 25.0))[1][-1],
        # The source says "about 20" for speeds from 15 to 35 km/s and a Sun 8.31 kpc from the centre; here it is 19.3.
        tolerance=0.05,
        sources=(_FAR, _SUN),
        setting=_FAR_SETTING,
    ),
    Case(
        key="pair",
        unit="kpc",
        expected=_far_place_kpc,
        measured=lambda: engine.places(engine.Setup(30.0, 42.0))[1][-1],
        tolerance=1e-6,
        sources=(_SPEED, _SUN),
        derived=True,
        setting=_PAIR_SETTING,
    ),
    Case(
        key="dust",
        unit="%",
        # Five kiloparsecs are nine magnitudes, and five magnitudes are a hundredth.
        expected=lambda: 100 / 100**1.8,
        measured=lambda: 100 * engine.light_left(5.0),
        tolerance=1e-6,
        sources=(_DUST,),
        derived=True,
        # Gas at this speed stands five kiloparsecs away.
        setting={"longitude": 120.0, "speed": -59.5, "rotation": engine.MEASURED_KMS},
    ),
    Case(
        key="atoms",
        unit="10¹⁴",
        # Three atoms of four are ready, each 2.85·10⁻¹⁵ times a second.
        expected=lambda: 10 / (0.75 * 2.85),
        measured=lambda: engine.atoms_per_wave() / 1e14,
        tolerance=1e-6,
        sources=(_RATE, _LINE),
        derived=True,
        setting={"longitude": 50.0, "speed": -32.0, "rotation": engine.MEASURED_KMS},
    ),
)
