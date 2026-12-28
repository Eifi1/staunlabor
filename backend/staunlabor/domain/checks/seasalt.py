"""Where the sea's salt comes from, checked: the salt of a litre of sea water, what all rivers bring in a year, how long sodium stays in the sea and
the age of the oceans that John Joly's rule gave; and, worked by hand, what that rule reads off a sea much older than its answer, and what sodium
does in today's sea if none of it leaves.

Read on 2026-12-28: Vancouver Island University's table of ions (whole), H. Swenson's "Why is the Ocean Salty?" of the U.S. Geological Survey (a copy
at San Diego State University), A. Holmes's "The Age of the Earth" (1913, chapter on the salt of the oceans), Wikipedia's "Seawater", the University
of Hawaii's slides OCN 401. Joly's own paper of 1899 was not found in full; his numbers here are those Holmes prints.

The table's times are rounded to one digit, so the page works them out again from the table's own concentrations and loads. The expected values are the
sources' numbers worked by hand, never the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ocean_salt as engine

_TABLE_CITE = "Vancouver Island University, CHEM 301, “Typical concentrations of common ions in river and seawater”"
_TABLE_URL = "https://web.viu.ca/krogh/chem301/typical%20ion%20concentrations.pdf"
_SODIUM = Source(
    cite=_TABLE_CITE,
    url=_TABLE_URL,
    quote="Na+ 2.7 x 10-4 0.46 [mol/L, rivers and oceans] … Inputs and Residence Times of common ions in seawater … Na+ 900 [10^10 mol/yr] "
    "7 x 10^7 [yr]",
)
_SALTY = Source(
    cite="Wikipedia, “Seawater”",
    url="https://en.wikipedia.org/wiki/Seawater",
    quote="On average, seawater in the world's oceans has a salinity of about 3.5% (35 g/L, 35 ppt, 600 mM).",
)
_LOAD = Source(
    cite="H. Swenson, “Why is the Ocean Salty?”, U.S. Geological Survey",
    url="https://ponce.sdsu.edu/usgs_why_is_the_ocean_salty/usgs_why_is_the_ocean_salty.html",
    quote="Throughout the world, rivers carry an estimated 4 billion tons of dissolved salts to the ocean annually.",
)
_VOLUME = Source(
    cite="University of Hawaii, OCN 401, “Ocean Composition & Circulation”, table 1.1, after Berner and Berner 1996",
    url="https://www.soest.hawaii.edu/oceanography/courses/OCN401/401_Fall2017/101917_Ocean%20Composition%20&%20Circulation.pdf",
    quote="Reservoir Volume (10^6 km3) Percent of Total Oceans 1400 95.96",
)
_STAY = Source(
    cite="University of Hawaii, OCN 401, “Ocean Composition & Circulation”",
    url="https://www.soest.hawaii.edu/oceanography/courses/OCN401/401_Fall2017/101917_Ocean%20Composition%20&%20Circulation.pdf",
    quote="Residence Time (ΤR) = Mass / Flux In = Mass / Flux Out.",
)
_JOLY = Source(
    cite="A. Holmes, “The Age of the Earth” (1913), pp. 62–64",
    url="https://gutenberg.org/files/78241/78241-h/78241-h.htm",
    quote="Accumulated sodium, Naₒ = 12,600 × 10¹² tons. Annual increment, Naᵣ = 156,000,000 tons. From these values the quotient Naₒ/Naᵣ gives "
    "the age of the oceans to a first approximation as 80·8 million years.",
)

#: Sodium, by the table's numbers: how long it stays, millions of years, and what a litre of the sea holds, g.
_STAYS_MYR = 0.46 * 1.4e21 / 9.0e12 / 1e6
_SODIUM_G_L = 0.46 * 22.99


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"start": s.start, "loss": s.loss, "age_myr": s.age_myr, "rivers": s.rivers}


_TODAY = engine.Setup(start="today")
_OLD = engine.Setup(age_myr=300.0)
_KEPT = engine.Setup(start="today", loss="none", age_myr=72.0)

CASES: tuple[Case, ...] = (
    Case(
        key="salty",
        unit="g/L",
        expected=lambda: 35.0,
        measured=lambda: engine.figures(_TODAY).salt_g_l,
        tolerance=0.01,
        sources=(_SALTY,),
        setting=_setting(_TODAY),
    ),
    Case(
        key="load",
        unit="Gt",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(_TODAY).in_gt,
        # An estimate given to one digit, and the table leaves silica out. The survey writes "tons" and never says which: metric ones are taken,
        # which gives the larger difference; 4 billion US tons would be 3.63 Gt, 4 % above the page's.
        tolerance=0.15,
        sources=(_LOAD,),
        setting=_setting(_TODAY),
    ),
    Case(
        key="stays",
        unit="Ma",
        expected=lambda: 70.0,
        measured=lambda: engine.residence_years("sodium") / 1e6,
        # The table rounds to one digit.
        tolerance=0.05,
        sources=(_SODIUM, _VOLUME),
        setting=_setting(_TODAY),
    ),
    Case(
        key="joly",
        unit="Ma",
        expected=lambda: 12_600e12 / 156e6 / 1e6,
        measured=lambda: (engine.figures(_TODAY).clock_years or 0.0) / 1e6,
        # The rivers' sodium is put a third higher today, the sea's a sixth.
        tolerance=0.15,
        sources=(_JOLY,),
        setting=_setting(_TODAY),
    ),
    Case(
        key="clock",
        unit="Ma",
        expected=lambda: _STAYS_MYR * (1 - math.exp(-300 / _STAYS_MYR)),
        measured=lambda: (engine.figures(_OLD).clock_years or 0.0) / 1e6,
        tolerance=1e-6,
        sources=(_SODIUM, _VOLUME, _STAY),
        setting=_setting(_OLD),
        derived=True,
    ),
    Case(
        key="kept",
        unit="g/L",
        expected=lambda: _SODIUM_G_L * (1 + 72 / _STAYS_MYR),
        measured=lambda: engine.figures(_KEPT).sodium_g_l,
        tolerance=1e-6,
        sources=(_SODIUM, _VOLUME),
        setting=_setting(_KEPT),
        derived=True,
    ),
)
