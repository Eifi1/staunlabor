"""Hot and cold on one plate, checked: the wavelength at 2.45 GHz against
Wikipedia's 12.2 cm; the speed of light from marshmallows melted 6.1 cm apart,
against the product in Stauffer's lesson; the box's own waves, their nearest
frequency and the number of their sets of half waves, against the 259.08 × 259.08 × 129.54 mm cavity
worked out by a South African group; how much of the power is left at Püschner's
penetration depth; and the heat picture itself, the sum over
the box's waves held against the same field summed as waves running to and fro
between the side walls (derived).

The task's references were written from memory. Vollmer's "Physics of the
microwave oven" (*Physics Education* 39, 74, 2004) was **not read**: the
publisher's copy is behind a paywall and the university's behind a login; what
it was wanted for (an oven's size, its waves) comes from COMSOL's documented
example and the SciELO paper instead.

There is no time loop: the page draws the browser port
(``simulate/microwave.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import microwave_oven as engine

_URL_MARSH = "https://www.physics.umd.edu/icpe/newsletters/n34/marshmal.htm"
_URL_BOX = "https://en.wikipedia.org/wiki/Microwave_cavity"
_URL_SAIEE = "https://www.scielo.org.za/j/arj/a/7ycwjssfmN8CFmP7tzSvwSh/?lang=en"
_CITE_SAIEE = (
    "G. Young, D. Rubin, A. Clark, “The Feasibility of Positioning Electromagnetic Near Field Hotspots within a Resonant Cavity for Microwave "
    "Thermal Ablation”, SAIEE Africa Research Journal 115 (2), SciELO"
)

_WAVE = Source(
    cite="Wikipedia, “Microwave oven”, §Principles",
    url="https://en.wikipedia.org/wiki/Microwave_oven",
    quote="Typically, consumer ovens work around a nominal 2.45 gigahertz (GHz) – a wavelength of 12.2 cm (4.80 in) in "
    "the 2.4 GHz to 2.5 GHz ISM band",
)
_MARSH = Source(
    cite="R. H. Stauffer, “Finding the Speed of Light with Marshmallows”, The Physics Teacher 35, 231 (1997), "
    "reprinted in the ICPE Newsletter 34",
    url=_URL_MARSH,
    quote="You will find that one distance repeats over and over. This distance will correspond to half the wavelength "
    "of the microwave, about 6 cm. … Example: Velocity = Frequency × Wavelength … Velocity = 2450 MHz × 0.122 m … "
    "Velocity = 2.99 × 10⁸ m/s … This works in my physics class, often with less than 5% error.",
)
_GERLING = Source(
    cite="J. F. Gerling, “Letter to the editor: evaluate and validate the procedures described by Ford and Mason "
    "(Microwaving a chocolate bar)”, Chem 13 News, April 2018",
    url="https://uwaterloo.ca/centre-advanced-science-education/news/letter-editor-evaluate-and-validate-procedures-described",
    quote="While the theoretical distance between standing wave peaks for 2450 MHz microwave energy in free space is "
    "6.1 cm, Figure 1 illustrates a wide variation of distances between hot spots within a microwave oven cavity. "
    "Using a single chocolate bar placed within this distribution can result in a measurement between melted spots "
    "that varies substantially from the theoretical distance.",
)
_BOX = Source(
    cite="Wikipedia, “Microwave cavity”, §Rectangular cavity",
    url=_URL_BOX,
    quote="f_mnl = c/(2√(μr εr)) · √((m/a)² + (n/b)² + (l/d)²), where k_mnl is the wavenumber, with m, n, l being the "
    "mode numbers and a, b, d being the corresponding dimensions; c is the speed of light in vacuum",
)
_CAVITY = Source(
    cite=f"{_CITE_SAIEE}, §Cavity Resonance",
    url=_URL_SAIEE,
    quote="The calculation yielded 18 different transverse electric characteristic modes at 4 different frequencies: "
    "2.3856, 2.4547, 2.5875 and 2.6514 GHz, for the ideal rectangular cavity.",
)
_CAVITY_SIZE = Source(
    cite=f"{_CITE_SAIEE}, on the cavity's dimensions",
    url=_URL_SAIEE,
    quote="The WR340 waveguide is 86.36 × 43.18 mm in cross-section. Therefore, the cavity dimensions were "
    "259.08 x 259.08 × 129.54 mm.",
)
_COMSOL = Source(
    cite="COMSOL, “Microwave Oven”, RF Module Application Library, §Model Definition",
    url="https://doc.comsol.com/6.2/doc/com.comsol.help.models.rf.microwave_oven/models.rf.microwave_oven.pdf",
    quote="The microwave oven is a metallic box connected to a 2.45 GHz microwave source via a rectangular waveguide "
    "operating in the TE10 mode. … With the dimensions of the rectangular cross section (a = 7.8 cm and b = 1.8 cm), "
    "the TE10 mode is the only propagating mode for frequencies between 1.92 GHz and 3.84 GHz.",
)
_COMSOL_SIZE = Source(
    cite="COMSOL, “Microwave Oven”, the model's Java file, its parameters",
    url="https://doc.comsol.com/6.4/doc/com.comsol.help.models.rf.microwave_oven/microwave_oven.java",
    quote='model.param().set("wo", "267[mm]", "Oven width"); model.param().set("do", "270[mm]", "Oven depth"); '
    'model.param().set("ho", "188[mm]", "Oven height");',
)
_HEAT = Source(
    cite="Wikipedia, “Dielectric heating”, §Power",
    url="https://en.wikipedia.org/wiki/Dielectric_heating",
    quote="For dielectric heating, the generated power density per volume is given by: Q = ω · εr″ · ε0 · E²",
)

_DEPTH = Source(
    cite="Püschner GmbH, “Penetration depths”, §Microwave technology",
    url="https://www.pueschner.com/en/microwave-technology/penetration-depths",
    quote="The penetration depth is used to denote the depth at which the power density has decreased to 37 % of its "
    "initial value at the surface. … water 45 [°C] 1,4 [cm]; ice -12 [°C] 1100 [cm]; potato, raw 25 [°C] 0,9 [cm]",
)

#: The speed of light and the page's oven, written out again by hand (m, Hz).
_C = 299_792_458.0
_A, _B, _H, _Z = 0.267, 0.270, 0.188, 0.05
_F = 2.45e9
_Q = 20.0
#: The feed: 7.8 cm by 1.8 cm, its top at the oven's roof.
_WIDE, _HIGH = 0.078, 0.018
#: Guided waves to and fro: so many half waves along and up; past them each dies within millimetres.
_GUIDED = 60
_PAGE = engine.Oven()
_SAIEE_BOX = engine.Oven(width_cm=25.908, depth_cm=25.908, height_cm=12.954)


def _echoed(x: float, y: float) -> float:
    """``|E|²`` at ``x`` and ``y`` metres from the left and front walls: every pattern of the mouth's wall
    runs across the box as ``cos(β·x)``, thrown back by the wall opposite, ``β² = k₀²(1 − i/Q) − k_y² − k_z²``."""
    k2 = (2 * math.pi * _F / _C) ** 2 * (1 - 1j / _Q)
    total = 0j
    for n in range(1, _GUIDED, 2):
        ky = n * math.pi / _B
        along = math.cos(ky * _WIDE / 2) / (1 - (ky * _WIDE / math.pi) ** 2) * math.sin(n * math.pi / 2)
        for up in range(1, _GUIDED):
            kz = up * math.pi / _H
            mouth = (math.sin(kz * _H) - math.sin(kz * (_H - _HIGH))) / (kz * _HIGH)
            beta = cmath.sqrt(k2 - ky * ky - kz * kz)
            if abs(beta.imag) * _A > 300:
                continue
            across = cmath.cos(beta * x) / (beta * cmath.sin(beta * _A))
            total += kz * mouth * along * math.sin(ky * y) * math.sin(kz * _Z) * across
    return abs(total) ** 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's oven, its plate at rest for one even time, and what the case
    changes."""
    out: dict[str, float | str] = {
        "width_cm": 26.7,
        "depth_cm": 27.0,
        "height_cm": 18.8,
        "food_cm": 5.0,
        "ghz": 2.45,
        "quality": _Q,
        "time": 1.0,
        "turning": "no",
    }
    out.update(values)
    return out


_SAIEE_SETTING = _setting(width_cm=25.908, depth_cm=25.908, height_cm=12.954)

CASES: tuple[Case, ...] = (
    Case(
        key="wave",
        unit="cm",
        expected=lambda: 12.2,
        measured=lambda: engine.wavelength_cm(2.45),
        # The source rounds 12.236 cm to three figures.
        tolerance=0.004,
        sources=(_WAVE,),
        setting=_setting(),
    ),
    Case(
        key="marshmallows",
        unit="m/s",
        expected=lambda: 2.99e8,
        measured=lambda: engine.light_from(6.1, 2.45),
        # 2450 MHz · 0.122 m is 2.989·10⁸, rounded by the source to 2.99·10⁸.
        tolerance=0.001,
        sources=(_MARSH, _GERLING),
        setting=_setting(),
    ),
    Case(
        key="box",
        unit="GHz",
        expected=lambda: 2.4547,
        measured=lambda: engine.nearest_pattern(_SAIEE_BOX)[0],
        # Four decimals in the source, and c taken as 2.998·10⁸ m/s.
        tolerance=1e-4,
        sources=(_CAVITY, _CAVITY_SIZE, _BOX),
        setting=_SAIEE_SETTING,
    ),
    Case(
        key="eighteen",
        unit="",
        expected=lambda: 18.0,
        measured=lambda: float(len(engine.patterns_between(_SAIEE_BOX, 2.3, 2.7))),
        # A count.
        tolerance=0.0,
        sources=(_CAVITY, _CAVITY_SIZE, _BOX),
        setting=_SAIEE_SETTING,
    ),
    Case(
        key="depth",
        unit="",
        expected=lambda: 0.37,
        measured=lambda: engine.power_left("water", 1.4),
        # 1/e is 0.368, rounded by the source to 37 %.
        tolerance=0.01,
        sources=(_DEPTH,),
        setting=_setting(),
    ),
    Case(
        key="bounce",
        unit="",
        # The heat 8 cm to the right and 3 cm to the back of the plate's middle, against the middle.
        expected=lambda: _echoed(_A / 2 + 0.08, _B / 2 + 0.03) / _echoed(_A / 2, _B / 2),
        measured=lambda: engine.heat_at(_PAGE, 0.08, 0.03) / engine.heat_at(_PAGE, 0.0, 0.0),
        # The engine stops at 16 half waves an edge.
        tolerance=0.01,
        sources=(_COMSOL, _COMSOL_SIZE, _BOX, _HEAT),
        derived=True,
        setting=_setting(),
    ),
)
