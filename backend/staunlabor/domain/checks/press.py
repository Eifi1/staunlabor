"""A finger lifts a car, checked: the push on OpenStax's hydraulic lift, a 2000 kg
car on 24 cm with a pump of 2 cm, against its ``F₁/A₁ = F₂/A₂``; Pascal's own
machine of 1663, one opening a hundred times the other, for the force and for the
way; what the oil gives, against a trade source's 0.4 to 0.5 % per 1000 psi; the
stroke lost to 3 mL of air, against Boyle's law (derived); and the work after a
thousand strokes, against "cannot do more work than is done on it".

The task's references were written from memory. OpenStax gives the lift as a
problem without its answer, so the formula is worked by hand. English Wikipedia
says of Pascal's barrel that his preserved works do not mention it; OpenStax's
*University Physics* tells it as his experiment of 1646. The page sides with
neither and says it is doubtful. The oil's 0.45 % is the middle of the source's
span, this site's choice.

There is no time loop: the page draws the browser port (``simulate/press.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hydraulic_press as engine

_URL_CP = "https://openstax.org/books/college-physics-2e/pages/11-5-pascals-principle"
_URL_PASCAL = "https://fr.wikisource.org/wiki/Trait%C3%A9_de_l%E2%80%99%C3%A9quilibre_des_liqueurs/Chapitre_II"
_CITE_PASCAL = "B. Pascal, Traité de l’équilibre des liqueurs (Paris 1663), chapitre II, Wikisource"

_LIFT = Source(
    cite="OpenStax, College Physics 2e, chapter 11, Problems & Exercises, 25",
    url="https://openstax.org/books/college-physics-2e/pages/11-problems-exercises",
    quote="What force must be exerted on the pedal cylinder of a hydraulic lift to support the weight of a 2000-kg car "
    "(a large car) resting on the wheel cylinder? The pedal cylinder has a 2.00-cm diameter and the wheel has a "
    "24.0-cm diameter.",
)
_AREAS = Source(
    cite="OpenStax, College Physics 2e, 11.5 Pascal’s Principle",
    url=_URL_CP,
    quote="This equation relates the ratios of force to area in any hydraulic system, providing the pistons are at the "
    "same vertical height and that friction in the system is negligible.",
)
_HUNDRED = Source(
    cite=_CITE_PASCAL,
    url=_URL_PASCAL,
    quote="Si un Vaisseau plein d’eau, clos de toutes parts, a deux ouvertures, l’une centuple de l’autre : en mettant "
    "à chacune un Piston qui luy soit juste, un homme poussant le petit Piston égalera la force de cent hommes, qui "
    "pousseront celuy qui est cent fois plus large, et en surmontera quatre vingt dix neuf.",
)
_PATH = Source(
    cite=_CITE_PASCAL,
    url=_URL_PASCAL,
    quote="Car il est visible que, comme une de ces ouvertures est centuple de l’autre, si l’homme qui pousse le petit "
    "Piston, l’enfonçoit d’un poulce, il ne repousseroit l’autre que de la centiéme partie seulement",
)
_OIL = Source(
    cite="B. Casey, “In Search of the Perfect Hydraulic Fluid – Part II”, Machinery Lubrication",
    url="https://www.machinerylubrication.com/Articles/Print/1314",
    quote="Compression of 0.4 to 0.5 percent by volume per 1,000 psi - up to 4,000 psi, is typical for mineral oil",
)
_BOYLE = Source(
    cite="Wikipedia, “Boyle's law”, §Equation",
    url="https://en.wikipedia.org/wiki/Boyle%27s_law",
    quote="Boyle's law states that when the temperature of a given mass of confined gas is constant, the product of "
    "its pressure and volume is also constant.",
)
_BLEED = Source(
    cite="Wikipedia, “Brake bleeding”",
    url="https://en.wikipedia.org/wiki/Brake_bleeding",
    quote="while the brake fluid is an incompressible liquid, air bubbles are compressible gas and their presence in "
    "the brake system greatly reduces the hydraulic pressure that can be developed within the system",
)
_WORK = Source(
    cite="OpenStax, College Physics 2e, 11.5 Pascal’s Principle",
    url=_URL_CP,
    quote="A simple hydraulic system, such as a simple machine, can increase force but cannot do more work than done "
    "on it. Work is force times distance moved, and the wheel cylinder moves through a smaller distance than the pedal "
    "cylinder.",
)

#: The sources' and the page's numbers, written out again by hand, not taken from the engine.
_G = 9.80665
_AIR = 101_325.0
_CAR = 2000.0
_PSI = 0.45359237 * 9.80665 / 0.0254**2
#: The load on a 5 cm piston that makes 1000 psi.
_KPSI_LOAD = 1000 * _PSI * math.pi * 0.025**2 / _G
_PASCAL = engine.Press(wide_m=0.1)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's press at the bottom, and what the case changes."""
    out: dict[str, float | str] = {
        "narrow_m": 0.01,
        "wide_m": 0.24,
        "stroke_m": 0.1,
        "load_kg": _CAR,
        "air_ml": 0.0,
        "strokes": 0.0,
    }
    out.update(values)
    return out


def _squeezed_ml() -> float:
    """What 3 mL of air lose in volume under the car: ``P₁·V₁ = P₂·V₂``."""
    under = _AIR + _CAR * _G / (math.pi * 0.12**2)
    return 3.0 - 3.0 * _AIR / under


CASES: tuple[Case, ...] = (
    Case(
        key="car",
        unit="N",
        # 2000 kg · 9.80665 m/s² · (2.00/24.0)² = 136.2 N.
        expected=lambda: _CAR * _G * (2.0 / 24.0) ** 2,
        measured=lambda: engine.figures(engine.Press(narrow_m=0.02), 0).force_n,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_LIFT, _AREAS),
        setting=_setting(narrow_m=0.02),
    ),
    Case(
        key="hundred",
        unit="",
        # One man at the narrow piston equals a hundred at the wide one.
        expected=lambda: 100.0,
        measured=lambda: engine.figures(_PASCAL, 0).weight_n / engine.figures(_PASCAL, 0).force_n,
        tolerance=1e-9,
        sources=(_HUNDRED,),
        setting=_setting(wide_m=0.1),
    ),
    Case(
        key="path",
        unit="mm",
        # A hundredth of the 100 mm stroke.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_PASCAL, 1).lift_m * 1000,
        # Pascal's water does not give; the page's oil does, by 0.16 % at 25 bar.
        tolerance=2e-3,
        sources=(_PATH,),
        setting=_setting(wide_m=0.1, strokes=1.0),
    ),
    Case(
        key="oil",
        unit="%",
        # The middle of 0.4 and 0.5 % at 1000 psi, 68.9 bar: 1380.5 kg on 5 cm.
        expected=lambda: 0.45,
        measured=lambda: 100 * engine.figures(engine.Press(wide_m=0.05, load_kg=_KPSI_LOAD), 0).give,
        # The page's constant is this source's: what is held is the pressure, the pound, the inch.
        tolerance=1e-9,
        sources=(_OIL,),
        setting=_setting(wide_m=0.05, load_kg=_KPSI_LOAD),
    ),
    Case(
        key="air",
        unit="mL",
        # 3 mL · (1 − 101325/534874) = 2.4317 mL, 31 % of the stroke's 7.854 mL.
        expected=_squeezed_ml,
        measured=lambda: engine.figures(engine.Press(air_ml=3.0), 0).lost_ml,
        tolerance=1e-9,
        sources=(_BOYLE, _BLEED),
        derived=True,
        setting=_setting(air_ml=3.0),
    ),
    Case(
        key="work",
        unit="J",
        # 34.05 N over 1000 strokes of 0.1 m: 3405 J.
        expected=lambda: _CAR * _G * (1.0 / 24.0) ** 2 * 1000 * 0.1,
        measured=lambda: engine.figures(engine.Press(), 1000).height_m * _CAR * _G,
        # The oil gives 0.03 %: the car gets that much less.
        tolerance=5e-4,
        sources=(_WORK,),
        setting=_setting(strokes=1000.0),
    ),
)
