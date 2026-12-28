"""The thread from two liquids, checked: ten minutes of a patent's thread against the length its liquid could give, and
nylon 6,10 undrawn and drawn to four times its length against the strengths measured on it (all sourced); the hydrogen
chloride by weighing what goes in and what comes out, the turned chains direction by direction, and the load by the
thread's volume (derived).
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import nylon_drawing as engine

_PATENT_CITE = (
    "E. E. Magat, D. R. Strachan, “Fibers, films, fabrics, and the like and their preparation”, US 2,708,617 (1955)"
)
_PATENT_URL = "https://patents.google.com/patent/US2708617A/en"
_NAGANO_CITE = "M. Nagano, M. Uosumi, “Spinning of 6,10 nylon by interfacial polycondensation reaction”, Sen-i Gakkaishi 25 (1969) 297–301"
_NAGANO_URL = "https://www.jstage.jst.go.jp/article/fiber1944/25/6/25_6_297/_pdf"

_FED = Source(
    cite=f"{_PATENT_CITE}, example 1",
    url=_PATENT_URL,
    quote=(
        "a 10% by weight solution of adipyl chloride in chlorobenzene was fed slowly through the J-tube into a 2% by "
        "weight solution of hexamethylenediamine in water at 25 C. at the rate of about 0.1 gram of solution per minute."
    ),
)
_WOUND = Source(
    cite=f"{_PATENT_CITE}, example 1",
    url=_PATENT_URL,
    quote=(
        "the filament thus formed continuously wound up on the bobbin at the rate of 100 feet per minute. The "
        "continuous filament was extracted with methanol immediately after spinning and when dry it was shown to be "
        "three denier."
    ),
)
_DENIER = Source(
    cite="Wikipedia, “Units of textile measurement”",
    url="https://en.wikipedia.org/wiki/Units_of_textile_measurement",
    quote="a direct measure of linear density, defined as grams per 9,000 metres of yarn",
)
_UNDRAWN = Source(
    cite=f"{_NAGANO_CITE}, table 1, last row: draw ratio, crystallinity in %, Young's modulus and tensile strength in kg/mm²",
    url=_NAGANO_URL,
    quote="0 20.0 34.8 2.8",
)
_DRAWN = Source(
    cite=f"{_NAGANO_CITE}, table 1, 180 °C: draw ratio in %, crystallinity in %, Young's modulus and tensile strength in kg/mm²",
    url=_NAGANO_URL,
    quote="300 41.1 139.4 14.9",
)
_TAKES_UP = Source(
    cite="Royal Society of Chemistry, “Making nylon: the ‘nylon rope trick’”",
    url="https://edu.rsc.org/resources/making-nylon-the-nylon-rope-trick/755.article",
    quote="The diamine is present in excess to react with the hydrogen chloride that is eliminated.",
)
_TURNS = Source(
    cite="NPTEL, “Structure development during drawing”, orientation development",
    url="https://archive.nptel.ac.in/content/storage2/courses/116102010/post-spinning%20operations/structure%20development%20during%20drawing.htm",
    quote=(
        "In pseudo-affine deformation, the structural elements undergoing deformation are assumed to be rigid entities "
        "having no extensibility themselves. These simply rotate in proportion to the macroscopic deformation of the "
        "sample."
    ),
)
_DENSITY = Source(
    cite="AZoM, “Polyamide 6/10 – Nylon 6/10 – PA 6/10”, typical properties",
    url="https://www.azom.com/article.aspx?ArticleID=461",
    quote="Density (g/cm3) 1.08",
)

_PATENT = engine.Setup(kind="six_six", acid_g=0.1, amine_g=2.0, fineness_mg_m=0.333, speed_m_s=0.508)
_PAGE = engine.Setup()
_FOURFOLD = engine.Setup(stretch=4.0)


def _weighed() -> float:
    """The hydrogen chloride, mg: the acid chloride and the diamine that went into the chain, less the thread."""
    chain = 0.15 / 239.136
    return 1000 * (0.15 + chain * 116.208 - engine.figures(_PAGE).thread_g)


def _direction_by_direction() -> float:
    """100 000 pieces, evenly over all directions, each stretched fourfold along and halved across."""
    n = 100_000
    total = 0.0
    for i in range(n):
        along = (i + 0.5) / n
        x, r = 4 * along, math.sqrt(1 - along**2) / 2
        total += x**2 / (x**2 + r**2)
    return 100 * (3 * total / n - 1) / 2


def _by_volume() -> float:
    """The load of the fourfold thread, g: its volume over its length is its section, times the strength in g/mm²."""
    thread = engine.figures(_FOURFOLD)
    section_mm2 = 1000 * thread.thread_g / 1.08 / (1000 * thread.drawn_m)
    return 1000 * engine.strength_mpa(4.0) / 9.80665 * section_mm2


CASES: tuple[Case, ...] = (
    Case(
        key="spun",
        unit="m",
        # Ten minutes at 100 feet a minute.
        expected=lambda: 10 * 100 * 0.3048,
        measured=lambda: engine.figures(_PATENT).length_m,
        # The page lets every molecule find its place; "about 0.1 gram" and "three denier" are rounded besides.
        tolerance=0.25,
        sources=(_FED, _WOUND, _DENIER),
        setting=dict(asdict(_PATENT)),
    ),
    Case(
        key="undrawn",
        unit="MPa",
        expected=lambda: 2.8 * engine.KG_MM2,
        measured=lambda: engine.figures(_PAGE).strength_mpa or 0.0,
        # The scatter of the measurements about the line: 0.3 kg/mm² of 2.8.
        tolerance=0.1,
        sources=(_UNDRAWN,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="drawn",
        unit="MPa",
        expected=lambda: 14.9 * engine.KG_MM2,
        measured=lambda: engine.figures(_FOURFOLD).strength_mpa or 0.0,
        # The scatter of the means about the line: 0.4 kg/mm² of 14.9.
        tolerance=0.03,
        sources=(_DRAWN,),
        setting=dict(asdict(_FOURFOLD)),
    ),
    Case(
        key="weighed",
        unit="mg",
        expected=_weighed,
        measured=lambda: engine.figures(_PAGE).hcl_mg,
        tolerance=1e-6,
        sources=(_TAKES_UP,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
    Case(
        key="turned",
        unit="%",
        expected=_direction_by_direction,
        measured=lambda: 100 * engine.figures(_FOURFOLD).aligned,
        tolerance=1e-6,
        sources=(_TURNS,),
        setting=dict(asdict(_FOURFOLD)),
        derived=True,
    ),
    Case(
        key="carries",
        unit="g",
        expected=_by_volume,
        measured=lambda: engine.figures(_FOURFOLD).load_g or 0.0,
        tolerance=1e-6,
        sources=(_DENSITY,),
        setting=dict(asdict(_FOURFOLD)),
        derived=True,
    ),
)
