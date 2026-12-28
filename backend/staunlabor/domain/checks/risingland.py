"""Sweden still rising, checked: the highest old shore of the High Coast, what is left to rise, the harbour of a Viking town, the mantle's
viscosity, and by hand from the sources' numbers the years in which the rise halves and the pace after another ten thousand.

Read on 2026-12-28: the World Heritage site's fact sheets L1 and L4 (High Coast/Kvarken), SGU's map description K 1, SMHI's table of 2024,
J. Garai 2003 (a preprint; only its fit is used, not its conclusions), S. D. King 2019, M. P. Hijma and others 2025 (all open). Of
M. Nordman and others 2015 only the abstract was read.

The decay time was itself read from old shores of the same region, so the highest shore is a test of how the parts fit together, not an independent proof of
the model. The fact sheet says that over 100 m of rise are left; the single exponential has 36, and the page names both.

The expected values are the sources' numbers worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import postglacial_rebound as engine

_SHORE = Source(
    cite="Världsarv i samverkan 63°N, fact sheet L4, “Kalottberg” (High Coast/Kvarken Archipelago World Heritage)",
    url="https://highcoastkvarken.org/wp-content/uploads/2019/12/Hojning-fakta-4.pdf",
    quote="Vid Skulebergets topp, på 286 meter över havet, finns den högsta uppmätta marina gränsen (högsta kustlinjen) i världen. "
    "Hit upp nådde havet för 10 500 år sedan.",
)
_DECAY = Source(
    cite="M. Nordman, G. Milne, L. Tarasov, “Reappraisal of the Ångerman River decay time estimate and its application to determine "
    "uncertainty in Earth viscosity structure”, Geophysical Journal International 201, 811 (2015), abstract",
    url="https://doi.org/10.1093/gji/ggv051",
    quote="to arrive at a decay time range (2 sigma) of 4.2-4.9 kyr",
)
_SMHI = "SMHI, “Havsvattenstånd 2024”, column “Apparent landhöjning, cm/år”"
_SMHI_URL = "https://smhi.se/download/18.18f5a56618fc9f08e83498cb/1719387927770/mwreg_MW_2024.pdf"
_COAST = Source(cite=_SMHI, url=_SMHI_URL, quote="SKAGSUDDE2 (SJÖV) … 0.80")
_STOCKHOLM = Source(cite=_SMHI, url=_SMHI_URL, quote="STOCKHOLM (SMHI) … 0.38")
_SEA = Source(
    cite="M. P. Hijma et al., “Global sea-level rise in the early Holocene revealed from North Sea peats”, Nature 639, 652 (2025)",
    url="https://doi.org/10.1038/s41586-025-08769-7",
    quote="global mean sea-level rise between 11 ka and 3 ka amounted to 37.7 m (2σ range, 29.3–42.2 m)",
)
_GARAI_CITE = "J. Garai, “Post glacial rebounds measure the viscosity of the lithosphere” (2003), § 2"
_GARAI_URL = "https://arxiv.org/abs/physics/0308002"
_LEFT = Source(
    cite=_GARAI_CITE,
    url=_GARAI_URL,
    quote="Using the data of Angerman river the average of the remaining uplift is 46 m, while the average of the relaxation time is "
    "5319 years",
)
_VISCOSITY = Source(
    cite=_GARAI_CITE,
    url=_GARAI_URL,
    quote="τR = 5319 years, ρ = 3,370 kgm-3, g = 10 ms-2, λ = 2,000 km. The calculated average viscosity under the Fennoscandian area is "
    "0.88x10^21 Pas",
)
_HARBOUR = Source(
    cite="Medieval Studies, UC Davis, “Birka”",
    url="https://medieval.ucdavis.edu/SWEDEN/Birka.html",
    quote="The bays around the shore shelter harbors and stone jetties, which, because of the land elevation, now lie about 5 m. above sea "
    "level.",
)
_BIRKA = Source(
    cite="Wikipedia, “Birka”",
    url="https://en.wikipedia.org/wiki/Birka",
    quote="Birka was founded around AD 750 and it flourished for more than 200 years.",
)


def _setting(s: engine.Setup) -> dict[str, float]:
    return {"years": s.years, "rate": s.rate, "decay": s.decay}


_PAGE = engine.Setup()
_OTHER_FIT = engine.Setup(years=0.0, decay=5319.0)
_TOWN = engine.Setup(years=-1100.0, rate=3.8)
_TODAY = engine.Setup(years=0.0)
_LATER = engine.Setup(years=10000.0)

CASES: tuple[Case, ...] = (
    Case(
        key="highest",
        unit="m",
        expected=lambda: 286.0,
        measured=lambda: engine.figures(_PAGE).shore_m,
        # The decay time's range, 4.2 to 4.9 thousand years, alone moves the height from 262 to 343 m.
        tolerance=0.15,
        sources=(_SHORE, _DECAY, _COAST, _SEA),
        setting=_setting(_PAGE),
    ),
    Case(
        key="left",
        unit="m",
        expected=lambda: 46.0,
        measured=lambda: engine.figures(_OTHER_FIT).left_m,
        # The preprint fits both numbers to the old shores and does not take today's measured rise.
        tolerance=0.1,
        sources=(_LEFT, _COAST),
        setting=_setting(_OTHER_FIT),
    ),
    Case(
        key="harbour",
        unit="m",
        expected=lambda: 5.0,
        measured=lambda: engine.figures(_TOWN).shore_m,
        # “About 5 m”; 1100 years are taken for a town of 750 to 975, and Stockholm's rise for one some 30 km away.
        tolerance=0.2,
        sources=(_HARBOUR, _BIRKA, _STOCKHOLM),
        setting=_setting(_TOWN),
    ),
    Case(
        key="viscosity",
        unit="10²¹ Pa·s",
        expected=lambda: 0.88,
        measured=lambda: engine.figures(_OTHER_FIT).viscosity_pa_s / 1e21,
        # The source takes 10 m/s² and prints two digits.
        tolerance=0.02,
        sources=(_VISCOSITY,),
        setting=_setting(_OTHER_FIT),
    ),
    Case(
        key="half",
        unit="a",
        expected=lambda: 4550 * math.log(2),
        measured=lambda: engine.figures(_TODAY).half_years,
        tolerance=1e-6,
        sources=(_DECAY,),
        setting=_setting(_TODAY),
        derived=True,
    ),
    Case(
        key="later",
        unit="mm/a",
        expected=lambda: 8 * math.exp(-10000 / 4550),
        measured=lambda: engine.figures(_LATER).rise_mm_a,
        tolerance=1e-6,
        sources=(_DECAY, _COAST),
        setting=_setting(_LATER),
        derived=True,
    ),
)
