"""The plank, flat and on edge, checked: the spruce plank laid flat with 30 kg
in its middle, against the textbook's ``F·L³/(48·E·I)`` and the rectangle's
``b·h³/12``; the same plank on its edge, ``h·b³/12``; the load at a quarter of
the span, against the off-centre formula; the plank's own weight alone, against
``5·q·L⁴/(384·E·I)``; the load that breaks it flat, against the flexural
strength's ``σ = 3FL/(2bd²)``; and the plank on edge against Galileo's own
rule, stronger "in the ratio of the width to the thickness".

The task's references were written from memory. The Wood Handbook (USDA,
FPL-GTR-282), named for spruce's modulus and strength, could not be read: its
server refused the request. The woods' numbers come instead from German
Wikipedia's "Holz", its table after Niemz (1993) and Rijsdijk and Laming
(1994). Galileo's *Two New Sciences* was read in Crew and de Salvio's
translation (1914), from the University of Toronto's scan at the Internet
Archive. Wikipedia's "Deflection (engineering)" places the deepest point of an
off-centre load "from the closest support"; it lies that far from the other
support (its "Euler–Bernoulli beam theory" table has it so), and the case
checks only the depth.

There is no time loop: the page draws the browser port (``simulate/girder.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import beam_bridge as engine

_URL_DEFLECTION = "https://en.wikipedia.org/wiki/Deflection_(engineering)"
_CITE_DEFLECTION = "Wikipedia, “Deflection (engineering)”"
_URL_GALILEO = "https://archive.org/details/dialoguesconcern00galiuoft/page/118/mode/1up"
_CITE_GALILEO = (
    "Galileo Galilei, Dialogues Concerning Two New Sciences (1638), transl. H. Crew and A. de Salvio "
    "(Macmillan 1914), Second Day, Proposition II, pp. 117–118 (the University of Toronto's scan at the "
    "Internet Archive)"
)

_CENTRE = Source(
    cite=f"{_CITE_DEFLECTION}, §Center-loaded simple beams",
    url=_URL_DEFLECTION,
    quote="The special case of elastic deflection at the midpoint C of a beam, loaded at its center, supported by "
    "two simple supports is then given by: δ_C = F L³/(48 E I) where F = force acting on the center of the beam, "
    "L = length of the beam between the supports, E = modulus of elasticity, I = area moment of inertia of cross "
    "section",
)
_RECTANGLE = Source(
    cite="Wikipedia, “Second moment of area”, §Rectangle with centroid at the origin",
    url="https://en.wikipedia.org/wiki/Second_moment_of_area",
    quote="Consider a rectangle with base b and height h whose centroid is located at the origin. Ix represents the "
    "second moment of area with respect to the x-axis; Iy represents the second moment of area with respect to the "
    "y-axis … I_x = ∬ y² dA = … = b h³/12 … I_y = ∬ x² dA = … = b³ h/12",
)
_WOOD = Source(
    cite="Wikipedia (de), “Holz”, §Dichte und elastomechanische Eigenschaften, table “Eigenschaften ausgewählter "
    "Holzarten” (after Niemz 1993 and Rijsdijk and Laming 1994)",
    url="https://de.wikipedia.org/wiki/Holz",
    quote="Holzart | Rohdichte (kg/m³) | Schwindungskoeffizient radial | tang. | Festigkeiten (N/mm²) Zug (axial) | "
    "Druck (axial) | Biegung (quer) | Schub (axial) | E-Modul (N/mm²) | Dauerhaftigkeitsklasse … Fichte | 470 | "
    "0,15 | 0,32 | 80 | 40 | 68 | 7,5 | 10.000 | 4",
)
_OFF_CENTRE = Source(
    cite=f"{_CITE_DEFLECTION}, §Off-center-loaded simple beams",
    url=_URL_DEFLECTION,
    quote="The maximum elastic deflection on a beam supported by two simple supports, loaded at a distance a from "
    "the closest support, is given by: δ_max = F a (L² − a²)^(3/2)/(9√3 L E I) where … a = distance from the load "
    "to the closest support",
)
_UNIFORM = Source(
    cite=f"{_CITE_DEFLECTION}, §Uniformly loaded simple beams",
    url=_URL_DEFLECTION,
    quote="The elastic deflection (at the midpoint C) on a beam supported by two simple supports, under a uniform "
    "load (as pictured) is given by: δ_C = 5 q L⁴/(384 E I) where q = uniform load on the beam (force per unit "
    "length)",
)
_MODULUS_OF_RUPTURE = Source(
    cite="Wikipedia, “Flexural strength”",
    url="https://en.wikipedia.org/wiki/Flexural_strength",
    quote="Flexural strength, also known as modulus of rupture, bend strength, or transverse rupture strength, is a "
    "material property defined as the maximum stress at the outer surface of a specimen at the moment of failure "
    "(fracture or yielding) in a bending test.",
)
_THREE_POINT = Source(
    cite="Wikipedia, “Flexural strength”, §Measuring flexural strength",
    url="https://en.wikipedia.org/wiki/Flexural_strength",
    quote="For a rectangular sample under a load in a three-point bending setup (Fig. 3), starting with the classical "
    "form of maximum bending stress: σ = Mc/I … σ = 3FL/(2bd²) … F is the load (force) at the fracture point (N), "
    "L is the length of the support span, b is width, d is thickness",
)
_GALILEO_QUESTION = Source(
    cite=_CITE_GALILEO,
    url=_URL_GALILEO,
    quote="The question now is why will the ruler, if stood on edge, as in the first figure, withstand a great "
    "weight T, while, when laid flat, as in the second figure, it will not support the weight X which is less "
    "than T.",
)
_GALILEO_RULE = Source(
    cite=_CITE_GALILEO,
    url=_URL_GALILEO,
    quote="We conclude, therefore, that any given ruler, or prism, whose width exceeds its thickness, will offer "
    "greater resistance to fracture when standing on edge than when lying flat, and this in the ratio of the "
    "width to the thickness.",
)

#: The sources' numbers, written out again by hand, not taken from the engine:
#: the spruce's modulus and bending strength (N/mm² in the table) and density;
#: the page's plank, its span and its load, a child of 30 kg.
_E = 10_000e6
_STRENGTH = 68e6
_RHO = 470.0
_G = 9.80665
_B, _H, _L = 0.2, 0.03, 3.0
_F = 30 * _G
_FLAT = engine.Plank(own_weight=False)


def _mm(sag_m: float) -> float:
    return 1000 * sag_m


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's spruce plank, 3 m across,
    30 kg in the middle, its own weight left out, and what the case changes."""
    out: dict[str, float | str] = {
        "span_m": _L,
        "width_m": _B,
        "thickness_m": _H,
        "section": "flat",
        "material": "spruce",
        "load_kg": 30.0,
        "at": 0.5,
        "own_weight": "off",
    }
    out.update(values)
    return out


def _off_centre_mm() -> float:
    """``F·a·(L² − a²)^(3/2)/(9√3·L·E·I)``, the load 0.75 m from the nearer support."""
    a = _L / 4
    return _mm(_F * a * (_L * _L - a * a) ** 1.5 / (9 * math.sqrt(3) * _L * _E * (_B * _H**3 / 12)))


CASES: tuple[Case, ...] = (
    Case(
        key="centre",
        unit="mm",
        # 294.2 N · (3 m)³ / (48 · 10 GPa · 0.2 · 0.03³/12 m⁴) = 36.8 mm.
        expected=lambda: _mm(_F * _L**3 / (48 * _E * (_B * _H**3 / 12))),
        measured=lambda: _mm(engine.figures(_FLAT).sag_mid_m),
        # The same formula by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_CENTRE, _RECTANGLE, _WOOD),
        setting=_setting(),
    ),
    Case(
        key="on_edge",
        unit="mm",
        # The same plank on its edge, I = 0.03 · 0.2³/12: 0.83 mm, (0.2/0.03)² = 44.4 times less.
        expected=lambda: _mm(_F * _L**3 / (48 * _E * (_H * _B**3 / 12))),
        measured=lambda: _mm(engine.figures(replace(_FLAT, section="edge")).sag_mid_m),
        tolerance=1e-9,
        sources=(_CENTRE, _RECTANGLE, _WOOD),
        setting=_setting(section="edge"),
    ),
    Case(
        key="off_centre",
        unit="mm",
        # The load 0.75 m from the left support: 25.7 mm at its deepest, 1.32 m from that support.
        expected=_off_centre_mm,
        measured=lambda: _mm(engine.figures(replace(_FLAT, at=0.25)).sag_most_m),
        # The deepest point found by halving the span 60 times; the sag is level there.
        tolerance=1e-9,
        sources=(_OFF_CENTRE, _RECTANGLE, _WOOD),
        setting=_setting(at=0.25),
    ),
    Case(
        key="own_weight",
        unit="mm",
        # No load, its own 470 kg/m³ · g · 0.006 m² = 27.7 N/m: 5 · 27.7 · 3⁴/(384 · E · I) = 6.5 mm.
        expected=lambda: _mm(5 * (_RHO * _G * _B * _H) * _L**4 / (384 * _E * (_B * _H**3 / 12))),
        measured=lambda: _mm(engine.figures(replace(_FLAT, load_kg=0.0, own_weight=True)).sag_mid_m),
        tolerance=1e-9,
        sources=(_UNIFORM, _RECTANGLE, _WOOD),
        setting=_setting(load_kg=0.0, own_weight="on"),
    ),
    Case(
        key="rupture",
        unit="N",
        # σ = 3FL/(2bd²) = 68 N/mm², so F = 2 · 68 MPa · 0.2 · 0.03²/(3 · 3) = 2720 N, the weight of 277 kg.
        expected=lambda: 2 * _STRENGTH * _B * _H**2 / (3 * _L),
        measured=lambda: engine.figures(_FLAT).break_n or math.nan,
        tolerance=1e-9,
        sources=(_MODULUS_OF_RUPTURE, _THREE_POINT, _WOOD),
        setting=_setting(),
    ),
    Case(
        key="galileo",
        unit="",
        # On edge 18,133 N, flat 2720 N: 6.67 times, the width over the thickness, 0.2/0.03.
        expected=lambda: _B / _H,
        measured=lambda: (
            (engine.figures(replace(_FLAT, section="edge")).break_n or math.nan)
            / (engine.figures(_FLAT).break_n or math.nan)
        ),
        tolerance=1e-12,
        sources=(_GALILEO_QUESTION, _GALILEO_RULE),
        setting=_setting(section="edge"),
    ),
)
