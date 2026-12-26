"""Honey that coils itself up, checked: the thread's thickness in the coil against a photograph's, the turns a second against three
points measured with silicone oil and read here from a printed figure, slow, middling and fast; and the landing speed against the two
ends worked out from the sources' formulas, a thread that only its toughness holds back and one that all but falls freely.

The factor for the thickness in the coil was chosen from two photographs, of which ``photo`` is one; the three measured rates were not
used for it. They are not independent of the model all the same: the factors 1.36 (push) and 0.43 (weight) were read from the thesis's
figure 2.7, which rescales measurements with these two oils, openings and flows. Three points were picked; the unit test holds the model
to the figure's others, too, and in the restless range it is 1.2 to 2 times too fast.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import liquid_rope as engine

_HABIBI = "https://theses.hal.science/tel-00156591/document"
_HABIBI_CITE = "M. Habibi, “Coiling Instability in Liquid and Solid Ropes” (thesis, 2007)"
_RIBE_2022 = "https://hal.science/hal-03822727/document"

_PHOTO = Source(
    cite=f"{_HABIBI_CITE}, figure 2.4",
    url=_HABIBI,
    quote="(b) Gravitational regime: coiling of silicone oil with ν = 300 cm2/s, falling from an orifice of radius a0 = 0.25 cm at a "
    "flow rate Q = 0.093 cm3/s. Fall height is 5 cm. The radius of the portion of the rope shown is 0.076 cm.",
)
_CURVES = Source(
    cite=f"{_HABIBI_CITE}, figure 2.6",
    url=_HABIBI,
    quote="Experimental measurements are denoted by circles and numerical calculations based on slender-rope theory by solid lines. … "
    "a) Slow inertia-free coiling with ν =1000 cm2/s, a0 = 0.034 cm, and Q = 0.0038 cm3/s. … b) High-frequency coiling with ν =300 "
    "cm2/s, a0 = 0.25 cm, and Q = 0.094 cm3/s.",
)
_INERTIA = Source(
    cite=f"{_HABIBI_CITE}, section 2.5",
    url=_HABIBI,
    quote="A complete scaling law for the frequency in terms of the known experimental parameters is obtained by combining the inertial "
    "coiling law Ω ∼ 0.18ΩI with a numerical solution for a1 valid when a1 ≪ a0.",
)
_STRETCH = Source(
    cite=f"{_HABIBI_CITE}, equation 3.4",
    url=_HABIBI,
    quote="The dimensionless parameter k measures the degree of gravity-induced stretching of the string, and satisfies the "
    "transcendental equation 0 = 2B cos2(k/2) − 3k2, where B is the buoyancy number defined as B ≡ πa20 gH2/νQ.",
)
_TROUTON = Source(
    cite="N. M. Ribe, M. Habibi, D. Bonn, “Stability of Liquid Rope Coiling” (2006), equation 57",
    url="https://hal.science/hal-00129393/document",
    quote="N3 = 3µA∆ − πγa.",
)
_FALL = Source(
    cite="N. M. Ribe, P.-T. Brun, B. Audoly, “Symmetry and Asymmetry in the Fluid Mechanical Sewing Machine”, Symmetry 14, 772 (2022), section 3",
    url=_RIBE_2022,
    quote="For Ĥ > 10, the weight is balanced primarily by the vertical momentum flux, and a1 ∼ (Q2/gH)1/4.",
)


def _setting(viscosity: float, flow: float, opening: float, height: float) -> dict[str, float | str]:
    return {"viscosity_cm2_s": viscosity, "flow_ml_s": flow, "opening_mm": opening, "height_cm": height}


def _turns(viscosity: float, flow: float, opening: float, height: float) -> float:
    turns = engine.figures(engine.Setup(viscosity, flow, opening, height)).turns_s
    if turns is None:
        raise ValueError("a setting without a coil")
    return turns


def _stretched_speed() -> float:
    """The speed at the foot of a thread of ``ν`` = 2000 cm²/s after 2 cm: ``k`` of the source's equation by halving, from which
    ``v = v₀/cos²(k/2)``."""
    nu, flow, radius, height = 2000.0, 0.08, 0.4, 2.0
    buoyancy = math.pi * radius**2 * 981 * height**2 / (nu * flow)
    low, high = 0.0, math.pi
    for _ in range(80):
        k = (low + high) / 2
        if 2 * buoyancy * math.cos(k / 2) ** 2 - 3 * k**2 > 0:
            low = k
        else:
            high = k
    return flow / (math.pi * radius**2) / math.cos(low / 2) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="photo",
        unit="mm",
        # The thread's radius of 0.076 cm: 1.52 mm across.
        expected=lambda: 2 * 0.76,
        measured=lambda: engine.figures(engine.Setup(300.0, 0.093, 5.0, 5.0)).thread_mm,
        # One factor for two photographs, and two digits in the caption.
        tolerance=0.05,
        sources=(_PHOTO,),
        setting=_setting(300.0, 0.093, 5.0, 5.0),
    ),
    Case(
        key="slow",
        unit="1/s",
        # The circle at 0.48 cm stands at 6.9 radians a second.
        expected=lambda: 6.9 / (2 * math.pi),
        measured=lambda: _turns(1000.0, 0.0038, 0.68, 0.48),
        # Read from a printed figure; the measured points themselves scatter by more than the reading.
        tolerance=0.1,
        sources=(_CURVES,),
        setting=_setting(1000.0, 0.0038, 0.68, 0.48),
    ),
    Case(
        key="middle",
        unit="1/s",
        # The circle at 13.9 cm stands at 147 radians a second.
        expected=lambda: 147 / (2 * math.pi),
        measured=lambda: _turns(300.0, 0.094, 5.0, 13.9),
        tolerance=0.1,
        sources=(_CURVES, _INERTIA),
        setting=_setting(300.0, 0.094, 5.0, 13.9),
    ),
    Case(
        key="fast",
        unit="1/s",
        # The circle at 20.6 cm stands at 396 radians a second.
        expected=lambda: 396 / (2 * math.pi),
        measured=lambda: _turns(300.0, 0.094, 5.0, 20.6),
        # Read from a figure, and the rate goes with more than the third power of the thread's radius.
        tolerance=0.15,
        sources=(_CURVES, _INERTIA),
        setting=_setting(300.0, 0.094, 5.0, 20.6),
    ),
    Case(
        key="stretch",
        unit="cm/s",
        expected=_stretched_speed,
        measured=lambda: engine.figures(engine.Setup(2000.0, 0.08, 8.0, 2.0)).landing_cm_s,
        # The source's equation leaves out inertia; at gH³/ν² = 0.002 it slows the thread by two hundred-thousandths.
        tolerance=1e-4,
        sources=(_STRETCH, _TROUTON),
        derived=True,
        setting=_setting(2000.0, 0.08, 8.0, 2.0),
    ),
    Case(
        key="fall",
        unit="cm/s",
        # √(2 · 981 cm/s² · 30 cm) = 242.6 cm/s; the opening's 0.005 cm/s adds nothing.
        expected=lambda: math.sqrt(2 * 981 * 30),
        measured=lambda: engine.figures(engine.Setup(5.0, 0.1, 50.0, 30.0)).landing_cm_s,
        # Free fall is the end that even the thinnest liquid here does not quite reach.
        tolerance=0.05,
        sources=(_FALL,),
        derived=True,
        setting=_setting(5.0, 0.1, 50.0, 30.0),
    ),
)
