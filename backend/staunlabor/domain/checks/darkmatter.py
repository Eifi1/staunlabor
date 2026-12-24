"""The stars that are too fast, checked: the weight inside NGC 3198's outermost ring by ``v²·r/G``; what its stars and
gas hold there, by the equation of SPARC's paper; the weight of a halo one core across, by the pseudo-isothermal
profile's own mass (derived); the mass per light at which the stars alone would hold the outermost ring (derived); the
other law's speed there, by the relation McGaugh, Lelli and Schombert found; and the best halo against the weight the
measurement leaves over (derived).

Read on 2026-12-24: SPARC's two tables, the paper (arXiv:1606.09251), the halo fits' paper (arXiv:2001.10538), the
relation's paper (arXiv:1609.05917), and Wikipedia's articles. The expected values are the sources' formulas with the
table's row written out by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rotation_curve as engine

_ORBIT = Source(
    cite="Wikipedia, “Circular orbit”, §Velocity",
    url="https://en.wikipedia.org/wiki/Circular_orbit",
    quote="The speed (or the magnitude of velocity) relative to the centre of mass is constant: v = √(GM/r) = √(μ/r)",
)
_G = Source(
    cite="Wikipedia, “Gravitational constant”",
    url="https://en.wikipedia.org/wiki/Gravitational_constant",
    quote="4.3009172706(3)×10−3 pc⋅M⊙−1⋅(km/s)2",
)
_TABLE = Source(
    cite="F. Lelli, S. S. McGaugh, J. M. Schombert, SPARC, table “Mass Models”, the last row of NGC 3198 (R, Vobs, "
    "e_Vobs, Vgas, Vdisk, Vbul)",
    url="https://astroweb.cwru.edu/SPARC/MassModels_Lelli2016c.mrt",
    quote="NGC3198      13.8   44.08 149.00  3.00  47.84  61.63   0.00    0.00     0.00",
)
_BARYONS = Source(
    cite="F. Lelli, S. S. McGaugh, J. M. Schombert, AJ 152, 157 (2016), §3.3, eq. 2 (arXiv:1606.09251)",
    url="https://arxiv.org/abs/1606.09251",
    quote="The total baryonic contribution is then given by Vbar = √(|Vgas|Vgas + Υdisk|Vdisk|Vdisk + "
    "Υbul|Vbul|Vbul), (2) where Υdisk and Υbul are the stellar mass-to-light ratios of disk and bulge components, "
    "respectively.",
)
_HALO = Source(
    cite="P. Li, F. Lelli, S. McGaugh, J. Schombert, ApJS 247, 31 (2020), §2.2, eq. 2 and 3 (arXiv:2001.10538)",
    url="https://arxiv.org/abs/2001.10538",
    quote="ρpISO = ρs/(1 + (r/rs)²). The enclosed mass profile is given by MpISO = 4πρs rs³ [x − arctan(x)]",
)
_LAW = Source(
    cite="S. S. McGaugh, F. Lelli, J. M. Schombert, PRL 117, 201101 (2016), eq. 4 (arXiv:1609.05917)",
    url="https://arxiv.org/abs/1609.05917",
    quote="gobs = F(gbar) = gbar/(1 − e^(−√(gbar/g†))) (4) … For our adopted Υ⋆, we find g† = 1.20 ± 0.02 (random) "
    "±0.24 (systematic) ×10−10 m s−2.",
)

#: The last row by hand: 44.08 kpc, 149 ± 3 km/s, gas 47.84, disc 61.63; G; a kiloparsec in metres.
_R, _V, _GAS, _DISC = 44.08, 149.0, 47.84, 61.63
_BIG_G = 4.3009172706e-3 / 1000
_KPC_M = 3.0856775814913673e19
_SEEN_2 = _GAS**2 + 0.5 * _DISC**2

_OUTER = engine.Model()
_ONE_CORE = engine.Model(mode="halo", halo_km_s=150.0, core_kpc=10.04, ring=25)
_OTHER_LAW = engine.Model(mode="law")
_BEST = engine.Model(mode="halo", halo_km_s=143.0, core_kpc=2.7)


def _setting(m: engine.Model) -> dict[str, float | str]:
    halo: dict[str, float | str] = {"halo_km_s": m.halo_km_s, "core_kpc": m.core_kpc} if m.mode == "halo" else {}
    return {"mode": m.mode, "stars": m.stars, **halo, "ring": m.ring}


def _by_the_law() -> float:
    """The pull of stars and gas, the relation, and back to a speed."""
    pull = _SEEN_2 * 1e6 / (_R * _KPC_M)
    more = 1 / (1 - math.exp(-math.sqrt(pull / 1.20e-10)))
    return math.sqrt(_SEEN_2 * more)


CASES: tuple[Case, ...] = (
    Case(
        key="weight",
        unit="10⁹ M☉",
        # 149²·44.08/4.3009·10⁻⁶ = 2.275·10¹¹.
        expected=lambda: _V**2 * _R / _BIG_G / 1e9,
        measured=lambda: engine.figures(_OUTER).mass_gsun,
        tolerance=1e-6,
        sources=(_ORBIT, _G, _TABLE),
        setting=_setting(_OUTER),
    ),
    Case(
        key="seen",
        unit="km/s",
        # √(47.84² + 0.5·61.63²) = 64.71.
        expected=lambda: math.sqrt(_SEEN_2),
        measured=lambda: engine.figures(_OUTER).seen_km_s,
        tolerance=1e-6,
        sources=(_BARYONS, _TABLE),
        setting=_setting(_OUTER),
    ),
    Case(
        key="core",
        unit="10⁹ M☉",
        # 150²·10.04/G·(1 − π/4) = 11.27·10⁹.
        expected=lambda: 150.0**2 * 10.04 / _BIG_G * (1 - math.pi / 4) / 1e9,
        measured=lambda: engine.figures(_ONE_CORE).halo_gsun,
        tolerance=1e-6,
        sources=(_HALO, _ORBIT),
        setting=_setting(_ONE_CORE),
        derived=True,
    ),
    Case(
        key="heavy",
        unit="M☉/L☉",
        # (149² − 47.84²)/61.63² = 5.24.
        expected=lambda: (_V**2 - _GAS**2) / _DISC**2,
        measured=lambda: engine.stars_needed(43),
        tolerance=1e-6,
        sources=(_BARYONS, _TABLE),
        setting={**_setting(_OUTER), "stars": 5.2},
        derived=True,
    ),
    Case(
        key="law",
        unit="km/s",
        expected=_by_the_law,
        measured=lambda: engine.figures(_OTHER_LAW).model_km_s,
        tolerance=1e-6,
        sources=(_LAW, _BARYONS, _TABLE),
        setting=_setting(_OTHER_LAW),
    ),
    Case(
        key="missing",
        unit="10⁹ M☉",
        # (149² − 64.71²)·44.08/G = 184.6·10⁹.
        expected=lambda: (_V**2 - _SEEN_2) * _R / _BIG_G / 1e9,
        measured=lambda: engine.figures(_BEST).halo_gsun,
        # The halo is fitted to all 43 rings, not to this one: 3 %. The ring's own ±3 km/s is 5 % of this mass.
        tolerance=0.05,
        sources=(_ORBIT, _BARYONS, _TABLE),
        setting=_setting(_BEST),
        derived=True,
    ),
)
