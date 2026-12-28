"""The wire that remembers, checked: the share of the crystal that leans once cooled, the stress at which bending turns it, and what of the bend is
left in water half-way through the change, against the sources' formulas worked by hand; the stress that bends a wire half turned and the bend that
stays, worked backwards from the same formulas; and the wire that springs back by itself when it is warm enough.

Read on 2026-12-28: W. Li and I. Stachiv and others 2023 (open; the model's section, appendix A and table 1); M. Islam and others 2019 (open; the
model's section); Wikipedia, "Nickel titanium". Brinson's own paper of 1993 is behind a paywall and was not read.

The expected values are the sources' formulas with their numbers, never the engine's code. The sources quoted print their formulas as pictures or
markup; the quotes give them on one line.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shape_memory as engine

_LI = "W. Li, I. Stachiv and others, “Computational Modeling and Parametric Analysis of SMA Hybrid Composite Plates under Thermal Environment”, "
_LI_URL = "https://doi.org/10.3390/s23031344"
_TABLE = Source(
    cite=_LI + "Sensors 23, 1344 (2023), table 1",
    url=_LI_URL,
    quote="The Young’s modulus (austenite) E A 67 GPa … (martensite) E M 26.3 GPa … A s 34.5 °C … A f 49 °C … M s 18.4 °C … M f 9 °C … Critical "
    "transformation stress … 100 MPa, 170 MPa … Slope of martensite limit curve C M 8.0 MPa/°C … Slope of austenite limit curve C A 13.8 MPa/°C … "
    "Maximum transformation strain ε L 0.067",
)
_TURNING = Source(
    cite=_LI + "Sensors 23, 1344 (2023), appendix A, equation A1",
    url=_LI_URL,
    quote="If T > M s and σ s c r + C M ( T − M s ) < σ < σ f c r + C M ( T − M f ) then: … ξ s = 1 + ξ s 0 2 + 1 − ξ s 0 2 cos { π σ s c r − σ f c r "
    "( σ − σ f c r − C M ( T − M s ) ) }",
)
_WARMING = Source(
    cite=_LI + "Sensors 23, 1344 (2023), appendix A, equations A5 and A6",
    url=_LI_URL,
    quote="If T > A s and C A ( T − A f ) < σ < C A ( T − A s ) then: … ξ = ξ 0 2 { cos ( π A f − A s ( T − A s − σ C A ) ) + 1 } , … "
    "ξ s = ξ s 0 − ξ s 0 ξ 0 ( ξ 0 − ξ )",
)
_STRESS = Source(
    cite=_LI + "Sensors 23, 1344 (2023), equations 1 to 3",
    url=_LI_URL,
    quote="E ( ξ ) = E A + ξ ( E M − E A ) , … Ω ( ξ ) = − ε L E ( ξ ) , where E A and E M are the Young’s modulus of SMA in the austenite and "
    "martensite state, respectively",
)
_COOLING = Source(
    cite="M. Islam and others, “Sensitivity and Uncertainty Analysis of One-Dimensional Tanaka and Liang-Rogers Shape Memory Alloy Constitutive "
    "Models”, Materials 12, 1687 (2019), equations 11 and 13",
    url="https://doi.org/10.3390/ma12101687",
    quote="Liang-Rogers described the martensite fraction during the austenite to martensite transformation (A→M) as: … ξ = 1 − ξ A 2 cos ( a M "
    "( T − M f ) + b M σ ) + 1 + ξ A 2 … a M = π ( M s − M f )",
)
_SPRINGY = Source(
    cite="Wikipedia, “Nickel titanium”, §Mechanism",
    url="https://en.wikipedia.org/wiki/Nickel_titanium",
    quote="Thus in a certain temperature range, one can apply a stress to austenite, causing martensite to form while at the same time changing shape. "
    "In this case, as soon as the stress is removed, the nitinol will spontaneously return to its original shape.",
)

#: Half the layers turned at 20 °C: the stress in the middle of its span, the modulus of half and half, and the bend that belongs to it.
_HALF_MPA = (100 + 170) / 2 + 8 * (20 - 18.4)
_HALF_DEG = math.degrees(2 * 40 / 1 * (_HALF_MPA / ((67_000 + 26_300) / 2) + 0.067 / 2))


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"angle_deg": s.angle_deg, "bend_c": s.bend_c, "bath_c": s.bath_c, "shift_k": s.shift_k}


def _left_percent(s: engine.Setup) -> float:
    shown = engine.figures(s)
    return 100 * shown.left_deg / shown.freed_deg


_COOL = engine.Setup(bend_c=11.35)
_HAND = engine.Setup(bend_c=40.0)
_BETWEEN = engine.Setup(bath_c=41.75)
_TURNED = engine.Setup(angle_deg=_HALF_DEG)
_WARM = engine.Setup(bend_c=37.0, shift_k=-32.0)

CASES: tuple[Case, ...] = (
    Case(
        key="cooled",
        unit="%",
        # A quarter of the way from the end of the cooling to its start.
        expected=lambda: 100 * (1 + math.sqrt(0.5)) / 2,
        measured=lambda: 100 * engine.moment(_COOL, 0).twinned,
        tolerance=1e-6,
        sources=(_COOLING, _TABLE),
        setting=_setting(_COOL),
    ),
    Case(
        key="start",
        unit="MPa",
        expected=lambda: 100 + 8 * (40 - 18.4),
        measured=lambda: engine.figures(_HAND).start_mpa,
        tolerance=1e-6,
        sources=(_TURNING, _TABLE),
        setting=_setting(_HAND),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: _left_percent(_BETWEEN),
        tolerance=1e-6,
        sources=(_WARMING, _TABLE),
        setting=_setting(_BETWEEN),
    ),
    Case(
        key="pull",
        unit="MPa",
        expected=lambda: _HALF_MPA,
        measured=lambda: engine.figures(_TURNED).stress_mpa,
        tolerance=1e-6,
        sources=(_STRESS, _TURNING, _TABLE),
        setting=_setting(_TURNED),
        derived=True,
    ),
    Case(
        key="stays",
        unit="°",
        expected=lambda: math.degrees(2 * 40 / 1 * 0.067 / 2),
        measured=lambda: engine.figures(_TURNED).freed_deg,
        tolerance=1e-6,
        sources=(_STRESS, _TABLE),
        setting=_setting(_TURNED),
        derived=True,
    ),
    Case(
        key="springy",
        unit="°",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_WARM).freed_deg,
        # Absolute, as the expected value is naught.
        tolerance=1e-6,
        sources=(_SPRINGY,),
        setting=_setting(_WARM),
    ),
)
