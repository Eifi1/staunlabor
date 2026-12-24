"""A clock made of two clocks, checked: the uranium-238 clock and the two leads of the oldest Jack Hills
crystal, against the ages its measurers print; the line through four portions of a Vermont gneiss, against
the U.S. Geological Survey's; the slope of Patterson's five meteorites, against his age; half of the
uranium-235 left after its half-life; and what the uranium-235 clock says of the page's own damaged
crystal, derived.

The two lines are plain least-squares ones here, while the geologists weigh each point by its error (Patterson
does not say how he drew his): the ages agree within the errors the sources give, which are the
tolerances. There is no time loop: the page draws the browser port (``simulate/zircon.ts``), held to this
engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import uranium_lead as engine

_VALLEY = "J. W. Valley et al., “Nano- and micro-geochronology in Hadean and Archean zircons by atom-probe tomography and SIMS"
_JACK_HILLS = Source(
    cite=f"{_VALLEY}: New tools for old minerals”, American Mineralogist 100 (2015), the authors' manuscript",
    url="https://par.nsf.gov/servlets/purl/10098365",
    quote="All three analyses of the core yield concordant overlapping U-Pb ages with an average 207Pb/206Pb age of "
    "4374± 6 Ma (Figs. 8c, 9a, Table 1).",
)
_SPOT = Source(
    cite=f"{_VALLEY}: New tools for old minerals” (2015), the manuscript's table of zircon 01JH36-69, pit 1",
    url="https://par.nsf.gov/servlets/purl/10098365",
    quote="Pit 1 … 204corr 206Pb/238U Age 4411.922, 1s err 25.06272 … 204 corrected: 207r/235 74.56638, "
    "206r/238 0.982581",
)
_VERMONT = Source(
    cite="J. N. Aleinikoff, N. M. Ratcliffe and G. J. Walsh, “Provisional Zircon and Monazite Uranium-Lead "
    "Geochronology for Selected Rocks From Vermont”, U.S. Geological Survey Open-File Report 2011–1309, Figure 11; "
    "the four portions in Table 4",
    url="https://pubs.usgs.gov/of/2011/1309/OFR2011-1309.pdf",
    quote="Best-fit regression (dashed line) is calculated through four analyses of cores (white-filled circles), "
    "yielding an upper intercept age of 1,240±9 Ma. The weighted average of 207Pb/206Pb ages from these four "
    "fractions is 1,244±8 Ma (preferred age).",
)
_PATTERSON = Source(
    cite="C. Patterson, “Age of meteorites and the earth”, Geochimica et Cosmochimica Acta 10, 230–237 (1956), Table 1 "
    "and the text under it",
    url="https://meteorites.asu.edu/wp-content/uploads/Patterson1956.pdf",
    quote="the Pb206/Pb204 and Pb207/Pb204 ratios from meteorite leads lie on a straight line whose slope corresponds "
    "to an age of 4.55 x 10^9 yr. … The age for the meteorite array is calculated to be 4.55 ± 0.07 x 10^9 yr.",
)
_HALF = Source(
    cite="Wikipedia, “Uranium-235”",
    url="https://en.wikipedia.org/wiki/Uranium-235",
    quote="Uranium-235 has a half-life of 704 million years.",
)
_DECAY = Source(
    cite="Wikipedia, “Uranium–lead dating”, §Computation",
    url="https://en.wikipedia.org/wiki/Uranium%E2%80%93lead_dating",
    quote="Pb/U = e^(λ_U t) − 1. … Loss (leakage) of lead from the sample will result in a discrepancy in the ages "
    "determined by each decay scheme.",
)
_RATES = Source(
    cite="E. A. du Bray et al., “Petrology and Geochronology of 1.48 to 1.45 Ga Igneous Rocks in the St. Francois "
    "Mountains Terrane, Southeast Missouri”, U.S. Geological Survey Professional Paper 1866, note to a table",
    url="https://pubs.usgs.gov/pp/1866/pp1866.pdf",
    quote="Isotopic dates calculated using λ238U = 1.55125E-10 (Jaffey and others, 1971) and λ235U = 9.8485E-10 "
    "(Jaffey and others, 1971).",
)


CASES: tuple[Case, ...] = (
    Case(
        key="jackhills",
        unit="Ma",
        expected=lambda: 4374.0,
        measured=lambda: engine.mean_lead_age_myr("jackhills"),
        # The source's ± 6.
        tolerance=0.0014,
        sources=(_JACK_HILLS,),
        setting={"crystal": "jackhills", "spot": 2},
    ),
    Case(
        key="spot",
        unit="Ma",
        expected=lambda: 4411.922,
        measured=lambda: engine.sample("jackhills", 0).age_238_myr,
        tolerance=1e-6,
        sources=(_SPOT, _RATES),
        setting={"crystal": "jackhills", "spot": 0},
    ),
    Case(
        key="vermont",
        unit="Ma",
        expected=lambda: 1240.0,
        measured=lambda: engine.sample("vermont", 1).older_myr or math.nan,
        # The source's ± 9.
        tolerance=0.0073,
        sources=(_VERMONT,),
        setting={"crystal": "vermont", "spot": 1},
    ),
    Case(
        key="meteorites",
        unit="Ma",
        expected=lambda: 4550.0,
        measured=engine.meteorite_age_myr,
        # The source's ± 70.
        tolerance=0.0154,
        sources=(_PATTERSON,),
        setting={"crystal": "own", "age_myr": 4550.0, "loss_myr": 0.0, "lost": 0.0},
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.figures(engine.Setup(age_myr=704.0, loss_myr=0.0, lost=0.0)).left_235,
        # The half-life is given to the million years, one in 704.
        tolerance=0.0015,
        sources=(_HALF,),
        setting={"crystal": "own", "age_myr": 704.0, "loss_myr": 0.0, "lost": 0.0},
    ),
    Case(
        key="damaged",
        unit="Ma",
        # Half the lead of the first two thousand million years, and all of the last thousand million's.
        expected=lambda: math.log(0.5 * math.exp(0.98485 * 3) + 0.5 * math.exp(0.98485)) / 0.98485e-3,
        measured=lambda: engine.figures(engine.Setup()).age_235_myr,
        tolerance=1e-9,
        sources=(_DECAY, _RATES),
        setting={"crystal": "own", "age_myr": 3000.0, "loss_myr": 1000.0, "lost": 0.5},
        derived=True,
    ),
)
