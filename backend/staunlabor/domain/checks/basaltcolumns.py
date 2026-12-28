"""Why lava cracks into columns, checked: four corners and six neighbours in the ground as it first breaks, the angles counted at the Giant's
Causeway, and how fast and how high the cracks climb in lava and in starch.

Read on 2026-12-28: L. Goehring, "Evolving fracture patterns: columnar joints, mud cracks, and polygonal terrain" (arXiv:1211.6762); L. Goehring
and S. W. Morris, "The scaling of columnar joints in basalt" (J. Geophys. Res. 113, B10203, 2008, as the authors' group hosts it); L. Goehring,
S. W. Morris and Z. Lin, "An experimental investigation of the scaling of columnar joints" (arXiv:cond-mat/0606221).

What is measured is the engine's (:mod:`columnar_jointing`), which the browser port (``simulate/basaltcolumns.ts``) is held to. The expected
values are the sources' own or worked by hand from their numbers, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import columnar_jointing as engine

_EVOLVING = (
    "L. Goehring, “Evolving fracture patterns: columnar joints, mud cracks, and polygonal terrain”, arXiv:1211.6762"
)
_EVOLVING_URL = "https://arxiv.org/abs/1211.6762"
_SCALING = "L. Goehring, S. W. Morris, “The scaling of columnar joints in basalt”, J. Geophys. Res. 113, B10203 (2008)"
_SCALING_URL = "https://www.physics.utoronto.ca/nonlinear/preprints/GM_JGR08.pdf"

_TEE = Source(
    cite=f"{_EVOLVING}, section I",
    url=_EVOLVING_URL,
    quote="The vertices of these patterns typically contain one crack path intersecting another straight crack at right angles, a T-junction.",
)
_EULER = Source(
    cite=f"{_EVOLVING}, section III",
    url=_EVOLVING_URL,
    quote="In both cases Euler’s formula implies that the average number of neighbours for any polygon is 6, as long as cracks do not cross each "
    "other, or vertices form from more than three cracks.",
)
_CAUSEWAY = Source(
    cite=f"{_SCALING}, Table 1, its last column and the Causeway’s row (b: calculated from data in O’Reilly 1879)",
    url=_SCALING_URL,
    quote="% 105°-135° … Giant’s Causeway b 0.32±0.02 0.342±0.02 0.75±0.06 14.3±0.6° 69.7±1.4%",
)
_PECLET = Source(
    cite=f"{_SCALING}, eq. 9 and section 7 (κ = 6.5 · 10⁻⁷ m²/s in Table 3)",
    url=_SCALING_URL,
    quote="Using the measured average η = 0.14, and σ_η = 0.06, we find Pe = 0.3 ± 0.1.",
)
_STRIAE = Source(
    cite=f"{_SCALING}, section 6",
    url=_SCALING_URL,
    quote="Across all our sites we find that the ratio of the average stria height ⟨s⟩, to the average column width ⟨w⟩, η = ⟨s⟩/⟨w⟩, has a mean "
    "value of 0.14±0.02, with a standard deviation of 0.06±0.02.",
)
_SAME_AREA = Source(
    cite=f"{_SCALING}, section 7",
    url=_SCALING_URL,
    quote="it is sensible to choose R to be the radius of a cylinder with the same cross-sectional area as a hexagonal column with equal sides of "
    "length ⟨w⟩.",
)
_STARCH = Source(
    cite="L. Goehring, S. W. Morris, Z. Lin, “An experimental investigation of the scaling of columnar joints”, arXiv:cond-mat/0606221",
    url="https://arxiv.org/abs/cond-mat/0606221",
    quote="For a typical controlled experiment with a fixed evaporation rate of 1 g/h, we found a fracture velocity of v = 0.18±0.01 µm/s, as shown "
    "by the slope of the data in Fig. 2b. The observed average cross-sectional area for these conditions was 2.9±0.2 mm² using the data from "
    "Fig. 10.",
)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"material": s.material, "width_m": s.width_m, "striae": s.striae, "seed": s.seed}


_GROUND = engine.Setup()
_TOP = engine.Setup(striae=130)
_METRE = engine.Setup(width_m=1.0, striae=130)
#: As wide as a circle of 2.9 mm².
_PASTE = engine.Setup("starch", 2 * math.sqrt(2.9e-6 / math.pi), 130)


def _pattern(s: engine.Setup) -> engine.Pattern:
    return engine.pattern(engine.pieces_at(engine.course(s.seed), s.striae))


def _cm_a_day(s: engine.Setup) -> float:
    return engine.front(s).speed_m_s * 86400 * 100


CASES: tuple[Case, ...] = (
    Case(
        key="tees",
        unit="",
        # Two junctions for every piece, and at a T-junction only two of the three pieces have a corner.
        expected=lambda: 2 * 2,
        measured=lambda: _pattern(_GROUND).mean_corners,
        tolerance=1e-9,
        sources=(_TEE, _EULER),
        setting=_setting(_GROUND),
        derived=True,
    ),
    Case(
        key="neighbours",
        unit="",
        expected=lambda: 6,
        measured=lambda: _pattern(_GROUND).mean_neighbours,
        tolerance=1e-9,
        sources=(_EULER,),
        setting=_setting(_GROUND),
    ),
    Case(
        key="causeway",
        unit="%",
        # The model leaves out what keeps the rock's pattern less orderly.
        expected=lambda: 69.7,
        measured=lambda: 100 * _pattern(_TOP).y_share,
        tolerance=0.2,
        sources=(_CAUSEWAY,),
        setting=_setting(_TOP),
    ),
    Case(
        key="speed",
        unit="cm/d",
        expected=lambda: 0.3 * 6.5e-7 / 0.25 * 86400 * 100,
        measured=lambda: _cm_a_day(_TOP),
        tolerance=1e-9,
        sources=(_PECLET,),
        setting=_setting(_TOP),
        derived=True,
    ),
    Case(
        key="height",
        unit="m",
        # A hexagon of side w has the area 3√3/2·w²: as large as the circle's π/4 for w = √(π/(6√3)) m.
        expected=lambda: 130 * 0.14 * math.sqrt(math.pi / (6 * math.sqrt(3))),
        measured=lambda: engine.front(_METRE).height_m,
        tolerance=1e-9,
        sources=(_STRIAE, _SAME_AREA),
        setting=_setting(_METRE),
        derived=True,
    ),
    Case(
        key="starch",
        unit="cm/d",
        # The paper holds its Péclet number to be right within a factor of two.
        expected=lambda: 0.18e-6 * 86400 * 100,
        measured=lambda: _cm_a_day(_PASTE),
        tolerance=0.5,
        sources=(_STARCH,),
        setting=_setting(_PASTE),
    ),
)
