"""The strip of two metals, checked: the page's steel on brass warmed by 100 K
against Villarceau's formula as English Wikipedia gives it; invar on copper,
the one twice as thick as the other, against Timoshenko's formula as Pezzulla
et al. quote it; steel on aluminium at the thicknesses Blonder's eq. 6 names
the most curled, against ``3·Δε/(2h)``; the page's strip's tip as the end of
an arc from a level clamp (derived); the temperature at which it reaches a
contact 3 mm above (derived); and the turn of a dial thermometer's coil of
invar and brass (derived).

The task's references were written from memory. Timoshenko's paper (*J. Opt.
Soc. Am.* 11, 233, 1925) could not be read: the publisher's page answers with
a challenge, so his formula is taken as Pezzulla, Shillig, Nardinocchi and
Holmes quote it (arXiv:1504.03010, Appendix B). The metals' numbers are
Wikipedia's tables, invar's modulus German Wikipedia's.

There is no time loop: the page draws the browser port (``simulate/bimetal.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's balance of forces.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bimetal as engine

_URL_STRIP = "https://en.wikipedia.org/wiki/Bimetallic_strip"
_URL_ALPHA = "https://en.wikipedia.org/wiki/Thermal_expansion"
_URL_E = "https://en.wikipedia.org/wiki/Young%27s_modulus"
_URL_DEFLECTION = "https://en.wikipedia.org/wiki/Deflection_(engineering)"

_VILLARCEAU = Source(
    cite="Wikipedia, “Bimetallic strip”, §Characteristics (the formulas written out in plain text)",
    url=_URL_STRIP,
    quote="The radius of curvature R of a bimetallic strip depends on temperature T according the formula derived "
    "by French physicist Yvon Villarceau in 1863 in his research for improving the precision of clocks: 1/R − 1/R0 "
    "= 3/(2a) · (α2 − α1)(T − T0)/h = 3/(2a) · Δε/h, where h = h1 + h2 is the total thickness of the bimetal and "
    "a = 1 + (E1 h1² − E2 h2²)² / (4 E1 h1 E2 h2 h²) is a dimensionless coefficient.",
)
_OUTER = Source(
    cite="Wikipedia, “Bimetallic strip”, introduction",
    url=_URL_STRIP,
    quote="The metal with the higher coefficient of thermal expansion is on the outer side of the curve when the "
    "strip is heated and on the inner side when cooled.",
)
_MESSING = Source(
    cite="Wikipedia (de), “Bimetall”, §Prinzip",
    url="https://de.wikipedia.org/wiki/Bimetall",
    quote="Wenn zum Beispiel ein Bimetallstreifen aus Messing und Stahl besteht, biegt der Bimetallstreifen sich in "
    "die Richtung, in der sich der Stahl befindet, da sich Messing mehr ausdehnt als Stahl.",
)
_ALPHA = Source(
    cite="Wikipedia, “Thermal expansion”, table “Thermal expansion coefficients at 20 °C” (linear coefficient, "
    "10⁻⁶ K⁻¹; the rows)",
    url=_URL_ALPHA,
    quote="Aluminium | Metal | 23.1 … Brass | Metal alloy | 19 … Carbon steel | Metal alloy | 10.8 … Copper | Metal "
    "| 17 … Invar | Metal Alloy | 1.2",
)
_MODULUS = Source(
    cite="Wikipedia, “Young's modulus”, table of approximate values (the rows)",
    url=_URL_E,
    quote="Aluminium (13Al) 68 GPa … Brass 106 GPa … Copper (Cu), annealed 110 GPa … Steel, A36 200 GPa",
)
_INVAR = Source(
    cite="Wikipedia (de), “Invar”, §Eigenschaften",
    url="https://de.wikipedia.org/wiki/Invar",
    quote="Am Beispiel von Fe65Ni35-Invar: … Elastizitätsmodul = 140–150 GPa",
)
_TIMOSHENKO = Source(
    cite="M. Pezzulla, S. A. Shillig, P. Nardinocchi, D. P. Holmes, “Morphing of Geometric Composites via Residual "
    "Swelling”, arXiv:1504.03010, Appendix B, quoting S. Timoshenko, J. Opt. Soc. Am. 11, 233 (1925) (the fraction "
    "written in one line)",
    url="https://arxiv.org/abs/1504.03010",
    quote="Timoshenko wrote his formula for the bending of bi–metal thermostats as κh = 6∆ε(1 + m)² / (3(1 + m)² + "
    "(1 + mn)(m² + 1/(mn))), where κ is the curvature of the beam, h is its thickness, ∆ε is the difference between "
    "the thermal strain in the two layers, m is the ratio between the thicknesses of the two layers and n is the "
    "Young moduli's ratio.",
)
_BLONDER = Source(
    cite="G. Blonder, “Non-linear temperature-dependent curvature of a Phase Change Composite Bimorph beam”, "
    "arXiv:1702.03243, eq. (6) (the ratio written in one line)",
    url="https://arxiv.org/abs/1702.03243",
    quote="The radius is minimized (e.g. most curled) when E1 t1² / (E2 t2²) = 1 … When E1=E2, both film's "
    "thicknesses should be identical to maximize curling.",
)
_CANTILEVER = Source(
    cite="Wikipedia, “Deflection (engineering)”, introduction and §Cantilever beams",
    url=_URL_DEFLECTION,
    quote="where the second derivative of its deflected shape with respect to x (x being the horizontal position "
    "along the length of the beam) is interpreted as its curvature … Cantilever beams have one end fixed, so that "
    "the slope and deflection at that end must be zero.",
)
_SIDEWAYS = Source(
    cite="Wikipedia, “Bimetallic strip”, §Characteristics",
    url=_URL_STRIP,
    quote="The sideways displacement of the strip is much larger than the small lengthways expansion in either of "
    "the two metals.",
)
_SET_POINT = Source(
    cite="Wikipedia, “Bimetallic strip”, §Thermostats",
    url=_URL_STRIP,
    quote="In these, one end of the bimetallic strip is mechanically fixed and attached to an electrical power "
    "source, while the other (moving) end carries an electrical contact. In adjustable thermostats another contact "
    "is positioned with a regulating knob or lever. The position so set controls the regulated temperature, called "
    "the set point.",
)
_DIAL = Source(
    cite="Wikipedia, “Bimetallic strip”, §Thermometers",
    url=_URL_STRIP,
    quote="A direct indicating dial thermometer, common in household devices (such as a patio thermometer or a meat "
    "thermometer), uses a bimetallic strip wrapped into a coil in its most common design. … One end of the coil is "
    "fixed to the housing of the device as a fix point and the other drives an indicating needle inside a circular "
    "indicator.",
)
_COILED = Source(
    cite="Wikipedia, “Bimetallic strip”, §Characteristics",
    url=_URL_STRIP,
    quote="In others, it is wrapped into a coil for compactness. The greater length of the coiled version gives "
    "improved sensitivity.",
)

#: The sources' numbers, written out again by hand, not taken from the engine:
#: the expansion a kelvin and Young's modulus, Pa; invar's the middle of 140–150 GPa.
_METAL = {
    "brass": (19e-6, 106e9),
    "steel": (10.8e-6, 200e9),
    "copper": (17e-6, 110e9),
    "aluminium": (23.1e-6, 68e9),
    "invar": (1.2e-6, 145e9),
}
#: The strip is flat at 20 °C; the page's is steel on brass, 0.5 mm each, 100 mm long.
_FLAT_C = 20.0
_HALF_MM = 0.0005
_LENGTH = 0.1
_GAP = 0.003
#: The best steel on aluminium of 1 mm: h_steel/h_aluminium = √(68/200).
_BEST_TOP = 0.001 * math.sqrt(68 / 200) / (1 + math.sqrt(68 / 200))
#: A dial thermometer's coil: invar on brass, 0.1 mm each, 300 mm long, at 60 °C.
_COIL = {"top": "invar", "bottom": "brass", "top_m": 0.0001, "bottom_m": 0.0001, "length_m": 0.3}


def _villarceau(top: str, bottom: str, h1: float, h2: float, delta_k: float) -> float:
    """``1/R = 3/(2a)·(α2 − α1)·ΔT/h``, ``a = 1 + (E1h1² − E2h2²)²/(4·E1h1·E2h2·h²)``:
    layer 1 on top, positive where the strip bends up."""
    (a1, e1), (a2, e2) = _METAL[top], _METAL[bottom]
    h = h1 + h2
    a = 1 + (e1 * h1**2 - e2 * h2**2) ** 2 / (4 * e1 * h1 * e2 * h2 * h**2)
    return 3 / (2 * a) * (a2 - a1) * delta_k / h


def _timoshenko(top: str, bottom: str, h1: float, h2: float, delta_k: float) -> float:
    """``κh = 6Δε(1 + m)²/(3(1 + m)² + (1 + mn)(m² + 1/(mn)))``, ``m = h1/h2``, ``n = E1/E2``."""
    (a1, e1), (a2, e2) = _METAL[top], _METAL[bottom]
    m, n = h1 / h2, e1 / e2
    strain = (a2 - a1) * delta_k
    return 6 * strain * (1 + m) ** 2 / ((3 * (1 + m) ** 2 + (1 + m * n) * (m**2 + 1 / (m * n))) * (h1 + h2))


def _arc_height(k: float, length: float) -> float:
    """The end of an arc of radius ``R = 1/κ`` from a level clamp: ``R − R·cos(L/R)``."""
    r = 1 / k
    return r - r * math.cos(length / r)


def _contact_c() -> float:
    """Where the page's tip is 3 mm up: Newton's method on ``R − R·cos(L/R) = g``
    in the curvature, from the small slopes' ``2g/L²``; then the temperature
    by the curvature a kelvin, Villarceau's at 1 K."""
    k = 2 * _GAP / _LENGTH**2
    for _ in range(50):
        height = (1 - math.cos(k * _LENGTH)) / k
        slope = (_LENGTH * math.sin(k * _LENGTH) * k - (1 - math.cos(k * _LENGTH))) / k**2
        k -= (height - _GAP) / slope
    return _FLAT_C + k / _villarceau("steel", "brass", _HALF_MM, _HALF_MM, 1.0)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's strip, flat, and what the case changes."""
    out: dict[str, float | str] = {
        "top": "steel",
        "bottom": "brass",
        "top_m": _HALF_MM,
        "bottom_m": _HALF_MM,
        "length_m": _LENGTH,
        "temp_c": _FLAT_C,
        "gap_m": _GAP,
    }
    out.update(values)
    return out


def _measured(**values: float | str) -> engine.BimetalFigures:
    s = _setting(**values)
    return engine.figures(
        engine.Strip(
            top=str(s["top"]),
            bottom=str(s["bottom"]),
            top_m=float(s["top_m"]),
            bottom_m=float(s["bottom_m"]),
            length_m=float(s["length_m"]),
            temp_c=float(s["temp_c"]),
            gap_m=float(s["gap_m"]),
        )
    )


CASES: tuple[Case, ...] = (
    Case(
        key="villarceau",
        unit="1/m",
        # a = 1 + (5·10⁴ − 2.65·10⁴)²/(4 · 10⁸ · 5.3·10⁷ · 10⁻⁶) = 1.02605; 1.5/a · 8.2·10⁻⁴/1 mm = 1.1988 /m.
        expected=lambda: _villarceau("steel", "brass", _HALF_MM, _HALF_MM, 100.0),
        measured=lambda: _measured(temp_c=120.0).curvature_per_m,
        # Villarceau's coefficient against the engine's balance of forces: rounding only.
        tolerance=1e-9,
        sources=(_VILLARCEAU, _OUTER, _MESSING, _ALPHA, _MODULUS),
        setting=_setting(temp_c=120.0),
    ),
    Case(
        key="timoshenko",
        unit="1/m",
        # m = 2, n = 145/110: κ = 6 · 1.264·10⁻³ · 9/((3 · 9 + 3.636 · 4.379) · 0.9 mm) = 1.767 /m.
        expected=lambda: _timoshenko("invar", "copper", 0.0006, 0.0003, 80.0),
        measured=lambda: (
            _measured(top="invar", bottom="copper", top_m=0.0006, bottom_m=0.0003, temp_c=100.0).curvature_per_m
        ),
        # Timoshenko's closed form against the engine's balance of forces: rounding only.
        tolerance=1e-9,
        sources=(_TIMOSHENKO, _ALPHA, _MODULUS, _INVAR),
        setting=_setting(top="invar", bottom="copper", top_m=0.0006, bottom_m=0.0003, temp_c=100.0),
    ),
    Case(
        key="best",
        unit="1/m",
        # 0.368 mm of steel on 0.632 mm of aluminium: a = 1, κ = 3 · 12.3·10⁻⁴/(2 · 1 mm) = 1.845 /m.
        expected=lambda: 3 * (23.1e-6 - 10.8e-6) * 100.0 / (2 * 0.001),
        measured=lambda: (
            _measured(bottom="aluminium", top_m=_BEST_TOP, bottom_m=0.001 - _BEST_TOP, temp_c=120.0).curvature_per_m
        ),
        # E1·h1² = E2·h2² to the last bits; a is one then.
        tolerance=1e-9,
        sources=(_BLONDER, _VILLARCEAU, _ALPHA, _MODULUS),
        setting=_setting(bottom="aluminium", top_m=_BEST_TOP, bottom_m=0.001 - _BEST_TOP, temp_c=120.0),
    ),
    Case(
        key="tip",
        unit="mm",
        # R = 1/1.1988 = 0.8342 m; R − R·cos(0.1/R) = 5.987 mm, 73 times the 0.082 mm one layer outgrows the other.
        expected=lambda: 1000 * _arc_height(_villarceau("steel", "brass", _HALF_MM, _HALF_MM, 100.0), _LENGTH),
        measured=lambda: 1000 * _measured(temp_c=120.0).tip_y_m,
        # The arc's height by another formula: rounding only.
        tolerance=1e-9,
        sources=(_CANTILEVER, _VILLARCEAU, _SIDEWAYS),
        derived=True,
        setting=_setting(temp_c=120.0),
    ),
    Case(
        key="contact",
        unit="°C",
        # The tip 3 mm up at κ = 0.5994 /m, 50.07 K above 20 °C at 0.011988 /m a kelvin: 70.07 °C.
        expected=_contact_c,
        measured=lambda: _measured().switch_c or math.nan,
        # Newton's method against the engine's halving: both to the last bits.
        tolerance=1e-9,
        sources=(_SET_POINT, _CANTILEVER, _VILLARCEAU),
        derived=True,
        setting=_setting(temp_c=71.0),
    ),
    Case(
        key="coil",
        unit="°",
        # κ = 1.5/1.0062 · 17.8·10⁻⁶ · 40/0.2 mm = 5.307 /m; turned by 0.3 m · 5.307 /m = 1.592 rad, 91.2°.
        expected=lambda: math.degrees(0.3 * _villarceau("invar", "brass", 0.0001, 0.0001, 40.0)),
        measured=lambda: _measured(temp_c=60.0, **_COIL).tip_deg,
        # The curvature times the length, by another hand.
        tolerance=1e-9,
        sources=(_DIAL, _COILED, _VILLARCEAU, _ALPHA, _MODULUS, _INVAR),
        derived=True,
        setting=_setting(temp_c=60.0, **_COIL),
    ),
)
