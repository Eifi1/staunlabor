"""Hard by quenching, checked: the cooling that leaves no pearlite, the Bureau of Standards' cooling rates of 1925 (a plate
in water, a bar in air), the hardness of a half-and-half structure, the austenite martensite leaves over (derived), and
the pearlite formula at one held temperature (derived).

The bureau's bar in air is a cylinder, the page's blade a plate. Its paper found that shapes with the same surface for
their volume cool alike, so the case takes the plate with the bar's surface per volume: twice over that ratio thick. In
air, where a blade is as warm inside as outside, the model says the same; in water it does not, so the water case takes
the measured plate, whose edges, a quarter of its width away, cool it a little more than the page's endless one.

There is no route: the page draws the browser port (``simulate/steel.ts``), held to this engine by ``simulate/cases``;
what is measured here is the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import steel_hardening as engine

_MARTENSITE = "https://en.wikipedia.org/wiki/Martensite"
_THIN = Source(
    cite="Wikipedia, “Martensite”, §Properties, after Marks' Standard Handbook for Mechanical Engineers, 8th ed. (1978)",
    url=_MARTENSITE,
    quote="For a eutectoid carbon steel of thin section, if the quench starting at 750 °C and ending at 450 °C takes "
    "place in 0.7 seconds (a rate of 430 °C/s) no pearlite will form, and the steel will be martensitic with small "
    "amounts of retained austenite.",
)
_BUREAU = "https://nvlpubs.nist.gov/nistpubs/nbstechnologic/nbstechnologicpaperT295.pdf"
_BUREAU_CITE = "H. J. French and O. Z. Klopsch, Technologic Papers of the Bureau of Standards, No. 295 (1925), table 2"
_PLATES = Source(
    cite=_BUREAU_CITE,
    url=_BUREAU,
    quote="High-carbon steel plates quenched from 875° C. into water at 20° C. … 1 by 4 by 4 [inches] … ratio surface: "
    "volume 3 … cooling rate at 720° C. in ° C. per second 31",
)
_ROUNDS = Source(
    cite=_BUREAU_CITE,
    url=_BUREAU,
    quote="0.89 per cent carbon steel rounds quenched from 875° C. into motionless coolants at 20° C. … ¾ by 3 [inches] "
    "… surface 8.05 … volume 1.326 … cooling rate at 720° C., ° C. per second: … air 2.37",
)
_ALIKE = Source(
    cite="H. J. French and O. Z. Klopsch, Technologic Papers of the Bureau of Standards, No. 295 (1925), section IV.5",
    url=_BUREAU,
    quote="the center cooling velocities of spheres, rounds, and plates will be equal when their respective surfaces per "
    "unit of volume are equal.",
)
_HALF = Source(
    cite="R. N. Ghosh, “Principles of Physical Metallurgy”, NPTEL, IIT Kharagpur, lecture 35, slide 9",
    url="https://archive.nptel.ac.in/content/storage2/courses/113105023/Lecture35.pdf",
    quote="There are horizontal dotted lines drawn at Rc54 (it is the hardness of a structure having 50% martensite and "
    "50% pearlite) on each of the three plots.",
)
_ANDREWS = Source(
    cite="M. Kunert, “Overview of Ms equations”, EAH Jena, after K. W. Andrews, J. Iron Steel Inst. 203 (1965) 721",
    url="https://www.eah-jena.de/fileadmin/user_upload/eah-jena.de/fachbereich/scitec/SciTec-Personen/Kunert_Maik/"
    "Overview_of_Ms_Equations.pdf",
    quote="Andrews (linear) Ms = 539 − 423xC − 30.4xMn − 12.1xCr − 7.5xMo − 17.7xNi",
)
_MARBURGER = Source(
    cite="H. K. D. H. Bhadeshia, “Steels” (lecture notes M21, University of Cambridge, 2010), eq. (1)",
    url="https://www.phase-trans.msm.cam.ac.uk/2010/M21.pdf",
    quote="In the vast majority of cases, the extent of reaction is found to be virtually independent of time: "
    "1 − Vα′ = exp{β(MS − T)} where β ≃ −0.011",
)
_LI = Source(
    cite="J. Wijnen and others, arXiv:2412.08217 (2024), eqs. (3), (6) and (8), after Li and others (1998)",
    url="https://arxiv.org/abs/2412.08217",
    quote="τp(X, T) = Fp/(2^(0.32G) (Ae1 − T)³ exp(−13840/T)) S(X) … Fp = exp(−4.25 + 4.12C + 4.36Mn + 0.44Si + 1.71Ni + "
    "3.33Cr + 0.36Mo) … S(X) = ∫₀^X 1/(X^(0.4(1−X)) (1 − X)^(0.4X)) dX",
)

#: The plate with the ¾-inch bar's surface per volume, mm.
_BAR = engine.Blade("air", 2 * 1.326 / 8.05 * 25.4)
_PLATE = engine.Blade("water", 25.4)
_THIN_BLADE = engine.Blade("water", 2.0)
_HALF_BLADE = engine.Blade("oil", 5.4)
_OIL = engine.Blade("oil", 4.0)


def _setting(blade: engine.Blade) -> dict[str, float | str]:
    return {"medium": blade.medium, "thickness_mm": blade.thickness_mm}


def _left_over() -> float:
    """The austenite left at 20 °C, %, from the two formulas by hand."""
    start = 539 - 423 * 0.76 - 30.4 * 0.6
    return 100 * math.exp(-0.011 * (start - 20))


def _held_at_550() -> float:
    """How long the steel takes to half pearlite at 550 °C: ``S(½)`` summed with ``X = u²·½``, not by the engine's table."""
    parts = 20_000
    whole = 0.0
    for k in range(parts):
        u = (k + 0.5) / parts
        x = u * u / 2
        whole += u / parts / (x ** (0.4 * (1 - x)) * (1 - x) ** (0.4 * x))
    factor = math.exp(-4.25 + 4.12 * 0.76 + 4.36 * 0.6 + 0.44 * 0.2)
    return whole * factor / (2 ** (0.32 * 6) * (727 - 550) ** 3 * math.exp(-13_840 / (550 + 273.15)))


CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="K/s",
        # The source's 430 is a rate that does it, not the slowest one; the model needs 392.
        expected=lambda: 300 / 0.7,
        measured=lambda: engine.figures(_THIN_BLADE).critical_k_s,
        # Manganese and grain size, both assumed, move it by more than this.
        tolerance=0.12,
        sources=(_THIN, _LI),
        setting=_setting(_THIN_BLADE),
    ),
    Case(
        key="plate",
        unit="K/s",
        expected=lambda: 31.0,
        measured=lambda: engine.figures(_PLATE).middle_k_s,
        # 27.6: the measured plate also cools through its edges.
        tolerance=0.15,
        sources=(_PLATES,),
        setting=_setting(_PLATE),
    ),
    Case(
        key="bar",
        unit="K/s",
        expected=lambda: 2.37,
        measured=lambda: engine.figures(_BAR).middle_k_s,
        # 2.29: one heat transfer for bars of every thickness.
        tolerance=0.05,
        sources=(_ROUNDS, _ALIKE),
        setting=_setting(_BAR),
    ),
    Case(
        key="half",
        unit="HRC",
        expected=lambda: 54.0,
        measured=lambda: engine.middle_hrc(_HALF_BLADE.medium, _HALF_BLADE.thickness_mm),
        # 55.3: the mixture by share, between the hardnesses of the two pure structures.
        tolerance=0.04,
        sources=(_HALF,),
        setting=_setting(_HALF_BLADE),
    ),
    Case(
        key="left",
        unit="%",
        # Ms = 199.3 °C, so 13.9 %.
        expected=_left_over,
        # At the face of a blade with no pearlite.
        measured=lambda: 100 * engine.figures(_THIN_BLADE).left,
        tolerance=1e-9,
        sources=(_ANDREWS, _MARBURGER),
        derived=True,
        setting=_setting(_THIN_BLADE),
    ),
    Case(
        key="held",
        unit="s",
        # 4.78 s.
        expected=_held_at_550,
        measured=lambda: engine.held_s(0.5, 550.0),
        # The engine reads S(X) off a table of 720 steps.
        tolerance=1e-3,
        sources=(_LI,),
        derived=True,
        setting=_setting(_OIL),
    ),
)
