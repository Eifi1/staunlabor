"""Why water is bent, checked: four equal pairs against the tetrahedron's angle and five
against the least energy the table of Thomson's problem gives; water's angle, which the
model's one free number was set by, and ammonia's, for which it was not; the small angle of
sulphur tetrafluoride; and the bonds' sum against the two arrows' closed form.

The task's figures were written from memory. The table's energies and angles hold, and so do
water's and ammonia's angle. The angles come from NIST's CCCBDB, read as its own table. What
the cases do not show, the page says: hydrogen sulphide and nitrogen trifluoride have the
same pairs and other angles, and xenon tetrafluoride's shape comes out wrong.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electron_repulsion as engine

_NIST = "https://cccbdb.nist.gov/exp2x.asp?casno="

_TABLE = Source(
    cite="Wikipedia, “Thomson problem”, §Configurations of smallest known energy",
    url="https://en.wikipedia.org/wiki/Thomson_problem",
    quote="N, U_Thom, Symmetry, …, θ₁, Equivalent polyhedron: … 4, 3.674234614, T_d, …, 109.471°, tetrahedron; "
    "5, 6.474691495, D_3h, …, 90.000°, triangular dipyramid; 6, 9.985281374, O_h, …, 90.000°, octahedron",
)
_RULE = Source(
    cite="Wikipedia, “VSEPR theory”, §Degree of repulsion",
    url="https://en.wikipedia.org/wiki/VSEPR_theory",
    quote="Lone pair–lone pair (lp–lp) repulsions are considered stronger than lone pair–bonding pair (lp–bp) "
    "repulsions, which in turn are considered stronger than bonding pair–bonding pair (bp–bp) repulsions",
)
_WATER = Source(
    cite="NIST CCCBDB, Experimental data for H₂O, Internal coordinates (after Hoy and Bunker, J. Mol. Spectrosc. 74 "
    "(1979) 1)",
    url=_NIST + "7732185",
    quote="aHOH 104.4776 0.0019 … 1979Hoy/Bun:1 equilibrium",
)
_AMMONIA = Source(
    cite="NIST CCCBDB, Experimental data for NH₃, Internal coordinates (after Herzberg 1966)",
    url=_NIST + "7664417",
    quote="aHNH 106.67 … 1966Herzberg",
)
_SF4 = Source(
    cite="NIST CCCBDB, Experimental data for SF₄, Internal coordinates (after Tolles and Gwinn, J. Chem. Phys. 36 "
    "(1962) 1119)",
    url=_NIST + "7783600",
    quote="aFSF 173.07 0.5 … axial; aFSF 101.55 0.5 … equatorial; aFSF 87.81 0.5 … by symmetry, axial to equatorial",
)
_POLAR = Source(
    cite="Wikipedia, “Chemical polarity”, §Polar molecules",
    url="https://en.wikipedia.org/wiki/Chemical_polarity",
    quote="H₂O contains two polar O−H bonds in a bent (nonlinear) geometry. The bond dipole moments do not cancel, so "
    "that the molecule forms a molecular dipole with its negative pole at the oxygen and its positive pole midway "
    "between the two hydrogen atoms.",
)


def _five_pairs() -> float:
    shell = engine.Shell(5, 0)
    return engine.energy(engine.deepest(shell), engine.weights(shell))


CASES: tuple[Case, ...] = (
    Case(
        key="tetra",
        unit="°",
        # arccos(−1/3) = 109.4712°.
        expected=lambda: 109.471,
        measured=lambda: engine.angle_deg(engine.Shell(4, 0)),
        # The table's three decimals.
        tolerance=1e-5,
        sources=(_TABLE,),
        setting={"bonds": 4, "lone": 0, "push": engine.PAGE_PUSH},
    ),
    Case(
        key="five",
        unit="",
        # Six neighbours at a right angle, √2 apart, three at 120°, √3 apart, one opposite, 2 apart:
        # 4.242641 + 1.732051 + 0.5 = 6.474691.
        expected=lambda: 6.474691495,
        measured=_five_pairs,
        # The table's nine decimals.
        tolerance=1e-9,
        sources=(_TABLE,),
        setting={"bonds": 5, "lone": 0, "push": engine.PAGE_PUSH},
    ),
    Case(
        key="water",
        unit="°",
        expected=lambda: 104.4776,
        measured=lambda: engine.angle_deg(engine.Shell(2, 2)),
        # The push is set by this angle, to two digits: 1.25 gives 104.40.
        tolerance=0.002,
        sources=(_WATER, _RULE),
        setting={"bonds": 2, "lone": 2, "push": engine.PAGE_PUSH},
    ),
    Case(
        key="ammonia",
        unit="°",
        expected=lambda: 106.67,
        measured=lambda: engine.angle_deg(engine.Shell(3, 1)),
        # Nothing is set by this one; nitrogen trifluoride, the same pairs, lies 4 % lower.
        tolerance=0.005,
        sources=(_AMMONIA, _RULE),
        setting={"bonds": 3, "lone": 1, "push": engine.PAGE_PUSH},
    ),
    Case(
        key="seesaw",
        unit="°",
        expected=lambda: 87.81,
        measured=lambda: engine.angle_deg(engine.Shell(4, 1)),
        # Measured to half a degree, 0.6 %; the wide angle of the same molecule comes out 22° off.
        tolerance=0.01,
        sources=(_SF4,),
        setting={"bonds": 4, "lone": 1, "push": engine.PAGE_PUSH},
    ),
    Case(
        key="arrows",
        unit="",
        # Two arrows of one bond each at 104.4776°: 2·cos(52.2388°) = 1.22474.
        expected=lambda: 2 * math.cos(math.radians(104.4776 / 2)),
        measured=lambda: engine.one_sided(engine.deepest(engine.Shell(2, 2)), 2),
        # The model's angle is 0.07° smaller, which makes the sum a thousandth longer.
        tolerance=0.002,
        sources=(_POLAR, _WATER),
        derived=True,
        setting={"bonds": 2, "lone": 2, "push": engine.PAGE_PUSH},
    ),
)
