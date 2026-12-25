"""The stone dome, checked: where the rings change from pressed to pulled and how hard the foot is pulled, by lecture
slides on shells; a dome of 60 degrees with the ring at its edge, as a university's solution manual reckons it; and two
values worked out by hand, a hole that moves the change to exactly 60 degrees and the iron of the page's own dome.

Read on 2026-12-25: the slides' PDF and the manual's web page, both whole. Neither says who wrote the page.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import masonry_dome as engine

_SLIDES = "https://manara.edu.sy/downloads/files/1770196413_5.pdf"
_SLIDES_CITE = "Manara University, lecture slides “Membrane Theory for Shells” (W10, 2026)"
_MANUAL = "https://solutionmanual.bme.hu/?p=5397"
_MANUAL_CITE = (
    "Budapest University of Technology and Economics, “Solution Manual, Mechanics of Civil Engineering Structures”, "
    "Problem 11.2 “Spherical dome”"
)

_CHANGE = Source(
    cite=f"{_SLIDES_CITE}, slide 8",
    url=_SLIDES,
    quote="The Change in sign of the circumferential compressive force N₂, takes place when N₂ = 0 … "
    "cos²φ + cos φ − 1 = 0 … φ = 51°49′ … Spherical domes whose opening angle is less than [2(51°49′)] are free from "
    "tensile stresses.",
)
_FOOT = Source(
    cite=f"{_SLIDES_CITE}, slide 7",
    url=_SLIDES,
    quote="The circumferential compressive force N₂, near the crown, decreases gradually with φ and changes sign. "
    "At φ = 90, N₁ = −pR & N₂ = pR",
)
_HOOP = Source(
    cite=f"{_MANUAL_CITE}, step 2",
    url=_MANUAL,
    quote="The radius of a spherical dome is R = 10 m, the angle is α₀ = 60°. Thickness of the reinforced concrete "
    "structure is t = 0.3 m, the weight density is γc = 25 kN/m³. … Nφ(α = α₀ = 60°) = −γc t R cos 60° − Nα(α = α₀ = "
    "60°) = −25 × 0.3 × 10 × cos 60° + 50 = 12.5 kN/m",
)
_RING = Source(
    cite=f"{_MANUAL_CITE}, step 4",
    url=_MANUAL,
    quote="The opposite of the horizontal component of the meridian force loads the ring. The tensile force of the "
    "ring can be calculated from the pressure vessel formula: H = a₀ p = a₀ Nα cos α₀ = R sin 60° × 50 cos 60° = "
    "216.5 kN",
)
_BALANCE = Source(
    cite=f"{_MANUAL_CITE}, step 1",
    url=_MANUAL,
    quote="The meridian force of the shell of revolution is expressed from the vertical equilibrium. "
    "Nα = −G/(2 a π sin α), where G is the resultant of the distributed load over the surface of the dome part.",
)

_PAGE = engine.Dome()
#: The manual's dome: 25 kN/m³ are 2549 kg/m³.
_CONCRETE = engine.Dome(foot_deg=60.0, top_m=0.3, base_m=0.3, density=25000 / 9.80665)
#: A hole whose edge has cos φ = 7/8.
_HOLED = engine.Dome(hole_deg=math.degrees(math.acos(7 / 8)))


def _setting(dome: engine.Dome, rings: str = "stone") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the dome, and whether iron rings hold it."""
    return {
        "radius_m": dome.radius_m,
        "foot_deg": dome.foot_deg,
        "hole_deg": dome.hole_deg,
        "top_m": dome.top_m,
        "base_m": dome.base_m,
        "density": dome.density,
        "rings": rings,
    }


def _change(dome: engine.Dome) -> float:
    return engine.figures(dome).change_deg or 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="change",
        unit="°",
        # 51°49′ = 51.817°.
        expected=lambda: 51 + 49 / 60,
        measured=lambda: _change(_PAGE),
        # The source gives whole minutes: one of 3109.
        tolerance=1 / 3109,
        sources=(_CHANGE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="foot",
        unit="kPa",
        # N₂ = p·R with p = 2000·9.80665·t, over the thickness t: 196.1 kPa.
        expected=lambda: 2000 * 9.80665 * 10 / 1000,
        measured=lambda: engine.figures(_PAGE).foot_kpa,
        tolerance=1e-12,
        sources=(_FOOT,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="concrete",
        unit="kN/m",
        expected=lambda: 12.5,
        measured=lambda: engine.forces(_CONCRETE, 60.0).hoop_kn_m,
        tolerance=1e-12,
        sources=(_HOOP,),
        setting=_setting(_CONCRETE),
    ),
    Case(
        key="edge_ring",
        unit="kN",
        expected=lambda: 216.5,
        measured=lambda: engine.figures(_CONCRETE).foot_kn,
        # The source rounds to a tenth.
        tolerance=0.05 / 216.5,
        sources=(_RING,),
        setting=_setting(_CONCRETE, "iron"),
    ),
    Case(
        key="hole",
        unit="°",
        # (cos φ₀ − cos φ)/sin²φ = cos φ with cos φ₀ = 7/8: cos φ = 1/2.
        expected=lambda: 60.0,
        measured=lambda: _change(_HOLED),
        tolerance=1e-12,
        sources=(_BALANCE, _CHANGE),
        derived=True,
        setting=_setting(_HOLED),
    ),
    Case(
        key="iron",
        unit="kN",
        # ρ·g·t·a² · g₀^(5/2) with g₀ = (√5 − 1)/2, the cosine of the change: 0.3003 · 980.7 kN.
        expected=lambda: 2000 * 9.80665 * 0.5 * 10**2 / 1000 * ((math.sqrt(5) - 1) / 2) ** 2.5,
        measured=lambda: engine.figures(_PAGE).iron_kn,
        tolerance=1e-12,
        sources=(_RING, _CHANGE),
        derived=True,
        setting=_setting(_PAGE, "iron"),
    ),
)
