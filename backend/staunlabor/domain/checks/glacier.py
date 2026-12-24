"""The glacier flows, checked: a slab 100 m thick on 10° at −10 °C, against the slab's
formula in Greve's lecture notes with Cuffey and Paterson's ``A``; Nye's half-round
valley, an eighth as fast as a wide field; a tenth less of thickness, a third less of
speed, as Nishimura and others reckon for the Rhone Glacier; how much stiffer ice is at
−5 °C, by the recommended table; how little the top 50 m of 137 lag by the slab's formula,
worked by hand, which fits Perutz's steel tube in the Jungfraufirn, straight that far
(derived, no measured figure); and the Great Aletsch Glacier below the Konkordiaplatz,
199 m a year (derived, with a slope from swisstopo's heights).

The task's references were written from memory. Of its numbers ``A`` = 2.4·10⁻²⁴ at 0 °C,
``n`` = 3 and the sixteenfold speed hold. The Aletsch is over 900 m deep at the
Konkordiaplatz itself, not 800 (a borehole reached 905 m; Hock, Iken and Wangler 1999);
"up to 200 metres a year" is the 199 measured just below it. Cuffey and Paterson's book was
not read, only what the ETH's notes print of its table; Glen's paper of 1952 and Nye's of
1953 on the tube were not reached either.

There is no time loop: the page draws the browser port (``simulate/glacier.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' formulas and
numbers worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glacier_flow as engine

_TABLE = Source(
    cite="M. Lüthi, F. Walter, M. Werder, “Physics of Glaciers” (ETH Zurich, HS 2020), table B.1",
    url="https://people.ee.ethz.ch/~fwalter/download/pdf/pdg_1_3.pdf",
    quote="Flow law parameter A recommended by Cuffey and Paterson (2010) … 0 2.4 · 10−24 … -5 9.3 · 10−25 … "
    "-10 3.5 · 10−25",
)
_SLAB = Source(
    cite="R. Greve, “Dynamics of Ice Sheets and Glaciers” (Hokkaido University, 2010), §6.2, eq. (6.13)",
    url="https://ocw.hokudai.ac.jp/wp-content/uploads/2016/03/DynamicsOfIce-2010-Note-all.pdf",
    quote="Therefore, we obtain the velocity profile vx = 2A(ρg sin α)^n/(n+1) · [H^(n+1) − (H − z)^(n+1)], which is a "
    "quartic function of z for the stress exponent n = 3.",
)
_ROUND = Source(
    cite="J. F. Nye, “The flow of a glacier in a channel of rectangular, elliptic or parabolic cross-section”, "
    "J. Glaciol. 5 (1965), 661, §4",
    url="https://doi.org/10.3189/S0022143000018670",
    quote="If n = 3, as we shall assume later, the results are as follows: … u₀(1) = 1/32 aAk³; … u₀(∞) = ¼aAk³.",
)
_RHONE = Source(
    cite="D. Nishimura, S. Sugiyama, A. Bauder, M. Funk, “Changes in Ice-Flow Velocity and Surface Elevation from "
    "1874 to 2006 in Rhonegletscher, Switzerland”, Arct. Antarct. Alp. Res. 45 (2013), 552",
    url="https://doi.org/10.1657/1938-4246-45.4.552",
    quote="By taking a commonly assumed value n = 3, the second term of Equation (1) is proportional to H⁴ and "
    "(sin α)³. … The mean change in ice thickness along the longitudinal profile was −10% … Thus, one can expect "
    "similar impact on the ice velocity in the two periods [34% reduction according to Equation (1)]",
)
_TUBE = Source(
    cite="M. F. Perutz, “Direct measurement of the velocity distribution in a vertical profile through a glacier”, "
    "J. Glaciol. 1 (1950), 382",
    url="https://doi.org/10.3189/S0022143000012594",
    quote="Figure 1b (curve III) which is a plot of the difference between curve II and I, shows the degree of bending "
    "of the tube. It is rigid to a depth of 50 m.; below this depth the curve is elliptical, with the greatest "
    "curvature near the glacier bed.",
)
_ROCK = Source(
    cite="R. Streiff-Becker, “Extrusion flow in glaciers”, J. Glaciol. 2 (1953), 181",
    url="https://doi.org/10.3189/S0022143000025673",
    quote="Rock was reached at a depth of 137 m.",
)
_ALETSCH = Source(
    cite="G. Jouvet, M. Huss, M. Funk, H. Blatter, “Modelling the retreat of Grosser Aletschgletscher, Switzerland, in "
    "a changing climate”, J. Glaciol. 57 (2011), 1033",
    url="https://doi.org/10.3189/002214311798843359",
    quote="Its ice thickness reaches >800 m at Konkordiaplatz. … the sliding contribution decreases to 28% immediately "
    "below Konkordiaplatz (Table 2). … Measured surface velocity: 199 m a−1",
)

#: The glaciers the cases set.
_LECTURES = engine.Glacier(100.0, 10.0, -10.0, 0.0, False)
_WIDE = engine.Glacier(400.0, 3.0, 0.0, 0.0, False)
_VALLEY = engine.Glacier(400.0, 3.0, 0.0, 0.0, True)
_THICK = engine.Glacier(300.0, 5.0, 0.0, 0.0, True)
_THIN = engine.Glacier(270.0, 5.0, 0.0, 0.0, True)
_MELTING = engine.Glacier(400.0, 5.0, 0.0, 0.0, True)
_COLD = engine.Glacier(400.0, 5.0, -5.0, 0.0, True)
_JUNGFRAUFIRN = engine.Glacier(137.0, 4.0, 0.0, 0.0, False)
_START = engine.Glacier()

_YEAR_S = 365.25 * 86_400


def _surface(g: engine.Glacier) -> float:
    return engine.figures(g).surface_m_a


def _setting(g: engine.Glacier) -> dict[str, float | str]:
    """What the page's "Set it up" sets; the ground as the page's choice names it."""
    return {
        "thickness_m": g.thickness_m,
        "slope_deg": g.slope_deg,
        "temperature_c": g.temperature_c,
        "slide_share": g.slide_share,
        "ground": "valley" if g.valley else "wide",
    }


CASES: tuple[Case, ...] = (
    Case(
        key="slab",
        unit="m/a",
        # 2·3.5e-25/4 · (917·9.81·sin 10°)³ · 100⁴, times the seconds of a year: 2.105.
        expected=lambda: 2 * 3.5e-25 / 4 * (917 * 9.81 * math.sin(math.radians(10))) ** 3 * 100**4 * _YEAR_S,
        measured=lambda: _surface(_LECTURES),
        # The same formula and the table's own A.
        tolerance=1e-9,
        sources=(_SLAB, _TABLE),
        setting=_setting(_LECTURES),
    ),
    Case(
        key="valley",
        unit="%",
        # 1/32 against 1/4.
        expected=lambda: 100 * (1 / 32) / (1 / 4),
        measured=lambda: 100 * _surface(_VALLEY) / _surface(_WIDE),
        # Both are exact solutions.
        tolerance=1e-9,
        sources=(_ROUND,),
        setting=_setting(_VALLEY),
    ),
    Case(
        key="thinner",
        unit="%",
        # The source's 34; 1 − 0.9⁴ is 34.39.
        expected=lambda: 34.0,
        measured=lambda: 100 * (1 - _surface(_THIN) / _surface(_THICK)),
        # The source is rounded to whole per cents.
        tolerance=0.015,
        sources=(_RHONE,),
        setting=_setting(_THIN),
    ),
    Case(
        key="cold",
        unit="%",
        # 0.93/2.4 = 38.75 %.
        expected=lambda: 100 * 9.3e-25 / 2.4e-24,
        measured=lambda: 100 * _surface(_COLD) / _surface(_MELTING),
        # The table has two figures.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=_setting(_COLD),
    ),
    Case(
        key="tube",
        unit="%",
        # (50/137)⁴ = 1.77 %.
        expected=lambda: 100 * (50 / 137) ** 4,
        measured=lambda: 100 * (1 - engine.speed_m_a(_JUNGFRAUFIRN, 50.0) / engine.speed_m_a(_JUNGFRAUFIRN, 0.0)),
        # The same power law, worked by hand: Perutz gives the word "rigid", no figure. Only the shape
        # is compared: at the assumed 4° the slab does 3.3 m a year, his tube came 38 m in 14 months.
        tolerance=1e-9,
        sources=(_TUBE, _ROCK, _SLAB),
        derived=True,
        setting=_setting(_JUNGFRAUFIRN),
    ),
    Case(
        key="aletsch",
        unit="m/a",
        # The source's 199, measured.
        expected=lambda: 199.0,
        measured=lambda: _surface(_START),
        # The slope is known to a third of a degree or so, and the speed goes with its cube.
        tolerance=0.4,
        sources=(_ALETSCH, _TABLE, _ROUND),
        derived=True,
        setting=_setting(_START),
    ),
)
