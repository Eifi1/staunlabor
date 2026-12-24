"""The tone of two black holes, checked: the chirp mass of GW150914 in LIGO's and
Virgo's catalogue, from its two masses; the distance of two holes of 35 suns at
the strongest wave, against the discovery paper's 350 km; the waves of GW150914
from 35 to 150 Hz, against its "about 8 cycles"; the 100 seconds of GW170817
from 24 Hz to its end; two suns' neutron stars touching, against Wikipedia's 918
turns a second; and how much LIGO's arms differ, worked out from Einstein's
quadrupole formula in LIGO's own paper (derived: the source gives the general
formula, the page's stands for two points on a circle).

There is no time loop: the page draws the browser port (``simulate/chirp.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravitational_chirp as engine

_CITE_PRL = "B. P. Abbott et al., Phys. Rev. Lett. 116, 061102 (2016)"
_URL_PRL = "https://doi.org/10.1103/PhysRevLett.116.061102"
_CITE_BASIC = "LIGO and Virgo, “The basic physics of the binary black hole merger GW150914”, Ann. Phys. 529 (2017)"
_URL_BASIC = "https://doi.org/10.1002/andp.201600209"
_CITE_BNS = "B. P. Abbott et al., Phys. Rev. Lett. 119, 161101 (2017)"
_URL_BNS = "https://doi.org/10.1103/PhysRevLett.119.161101"
_URL_WAVE = "https://en.wikipedia.org/wiki/Gravitational_wave"

_CATALOGUE = Source(
    cite="Gravitational Wave Open Science Center, catalogue GWTC-1-confident, GW150914, version 3",
    url="https://gwosc.org/eventapi/json/GWTC-1-confident/GW150914/v3/",
    quote='"mass_1_source": 35.6, … "mass_2_source": 30.6, … "chirp_mass_source": 28.6, '
    '"chirp_mass_source_lower": -1.5, "chirp_mass_source_upper": 1.7, "chirp_mass_source_unit": "M_sun"',
)
_CHIRP_MASS = Source(
    cite="Wikipedia, “Chirp mass”, §Definition from component masses",
    url="https://en.wikipedia.org/wiki/Chirp_mass",
    quote="A two-body system with component masses m1 and m2 has a chirp mass of M = (m1 m2)^(3/5) / (m1 + m2)^(1/5)",
)
_APART = Source(
    cite=f"{_CITE_PRL}, §II",
    url=_URL_PRL,
    quote="To reach an orbital frequency of 75 Hz (half the gravitational-wave frequency) the objects must have been "
    "very close and very compact; equal Newtonian point masses orbiting at this frequency would be only ≃350 km apart.",
)
_EQUAL = Source(
    cite=f"{_CITE_BASIC}, §3",
    url=_URL_BASIC,
    quote="The value of the chirp mass then implies that m1 = m2 = 2^(1/5) M = 35 M⊙, so that the total mass would be "
    "M = m1 + m2 = 70 M⊙.",
)
_CYCLES = Source(
    cite=f"{_CITE_PRL}, §II",
    url=_URL_PRL,
    quote="Over 0.2 s, the signal increases in frequency and amplitude in about 8 cycles from 35 to 150 Hz, where the "
    "amplitude reaches a maximum.",
)
_HUNDRED = Source(
    cite=f"{_CITE_BNS}, §I",
    url=_URL_BNS,
    quote="After ∼100 s (calculated starting from 24 Hz) in the detectors’ sensitive band, the inspiral signal ended "
    "at 12∶41:04.4 UTC.",
)
_BNS_MASS = Source(
    cite=f"{_CITE_BNS}, §IV",
    url=_URL_BNS,
    quote="From the gravitational-wave phase and the ∼3000 cycles in the frequency range considered, we constrain the "
    "chirp mass in the detector frame to be Mdet = 1.1977 +0.0008 −0.0003 M⊙",
)
_LAPS = Source(
    cite="Wikipedia, “Gravitational wave”, §Compact binaries",
    url=_URL_WAVE,
    quote="The orbital frequency will vary from 1 orbit per second at the start, to 918 orbits per second when the "
    "orbit has shrunk to 20 km at merger. The majority of gravitational radiation emitted will be at twice the orbital "
    "frequency.",
)
_QUADRUPOLE = Source(
    cite=f"{_CITE_BASIC}, §2, eq. (4), and Appendix A, eq. (A3)",
    url=_URL_BASIC,
    quote="Einstein found that the gravitational wave strain h at a (luminosity) distance dL from a system whose "
    "traceless mass quadrupole moment is Qij (defined in App. A) is hij = 2 G/(c⁴ dL) d²Qij/dt² … Qij(t) = ½ μ r² Iij, "
    "where Ixx = cos(2ωt) + 1/3",
)
_ARMS = Source(
    cite=f"{_CITE_PRL}, §III",
    url=_URL_PRL,
    quote="Each arm is formed by two mirrors, acting as test masses, separated by Lx = Ly = L = 4 km. A passing "
    "gravitational wave effectively alters the arm lengths such that the measured difference is ΔL(t) = δLx − δLy = "
    "h(t)L",
)

#: Two equal bodies with GW170817's chirp mass: 2^(1/5) times it each.
_TWIN = 1.1977 * 2**0.2
#: The sources' numbers, written out again by hand.
_G, _C, _SUN = 6.6743e-11, 299_792_458.0, 1.988416e30
_MLY = 9.4607304725808e21
_START = engine.Setup()


def _arms_am() -> float:
    """Two bodies of 35 suns at 150 Hz, 1337 million light-years away: Kepler's
    ``r``, then twice ``G/(c⁴·d)`` times the greatest ``d²Q/dt² = 2·μ·r²·ω²``."""
    turn = math.pi * 150.0
    apart = (_G * 70 * _SUN / turn**2) ** (1 / 3)
    bend = 2 * (17.5 * _SUN) * apart**2 * turn**2
    return 2 * _G / (_C**4 * 1337 * _MLY) * bend * 4000 / 1e-18


def _figures(m1: float, m2: float, hz: float) -> engine.ChirpFigures:
    return engine.figures(engine.Setup(mass_1_sun=m1, mass_2_sun=m2, distance_mly=1337.0, hz=hz))


def _setting(m1: float, m2: float, hz: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pair, the discovery's distance, the moment."""
    return {"mass_1_sun": m1, "mass_2_sun": m2, "distance_mly": 1337.0, "hz": hz}


def _cycles() -> float:
    m1, m2 = _START.mass_1_sun, _START.mass_2_sun
    return _figures(m1, m2, 35.0).waves_left - _figures(m1, m2, 150.0).waves_left


CASES: tuple[Case, ...] = (
    Case(
        key="catalogue",
        unit="M☉",
        expected=lambda: 28.6,
        measured=lambda: _figures(35.6, 30.6, 35.0).chirp_mass_sun,
        # 28.72: the catalogue's three medians are taken one by one, so they need not fit to the last figure.
        tolerance=0.01,
        sources=(_CATALOGUE, _CHIRP_MASS),
        setting=_setting(35.6, 30.6, 35.0),
    ),
    Case(
        key="apart",
        unit="km",
        expected=lambda: 350.0,
        measured=lambda: _figures(35.0, 35.0, 150.0).separation_km,
        # 347 km: the paper rounds to two figures.
        tolerance=0.02,
        sources=(_APART, _EQUAL),
        setting=_setting(35.0, 35.0, 150.0),
    ),
    Case(
        key="cycles",
        unit="",
        expected=lambda: 8.0,
        measured=_cycles,
        # 8.4 waves against "about 8".
        tolerance=0.1,
        sources=(_CYCLES,),
        setting=_setting(_START.mass_1_sun, _START.mass_2_sun, 35.0),
    ),
    Case(
        key="hundred",
        unit="s",
        expected=lambda: 100.0,
        measured=lambda: _figures(_TWIN, _TWIN, 24.0).left_s,
        # 99.9 s; the paper says "∼100 s".
        tolerance=0.02,
        sources=(_HUNDRED, _BNS_MASS),
        setting=_setting(_TWIN, _TWIN, 24.0),
    ),
    Case(
        key="laps",
        unit="Hz",
        expected=lambda: 2 * 918.0,
        measured=lambda: _figures(1.0, 1.0, 1000.0).end_hz,
        # 1833.5 Hz, 916.7 turns: the source's masses are rounded.
        tolerance=0.003,
        sources=(_LAPS,),
        setting=_setting(1.0, 1.0, 1000.0),
    ),
    Case(
        key="arms",
        unit="am",
        expected=_arms_am,
        measured=lambda: _figures(35.0, 35.0, 150.0).change_am,
        # The same formula by another way: rounding only.
        tolerance=1e-9,
        sources=(_QUADRUPOLE, _ARMS),
        derived=True,
        setting=_setting(35.0, 35.0, 150.0),
    ),
)
