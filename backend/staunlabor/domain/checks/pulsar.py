"""The star that becomes a top, checked: how many times as fast 12 km turn as
1350 km, against the angular momentum of an ice skater (derived); a core that
turns once in 10.47 s, against what Ott et al. (2006) reckon on from their simulation; the turns at
which the equator lifts off, against Lattimer and Prakash's Keplerian rate; the
Crab pulsar's age from its brake, against P/(2·Ṗ) of Lyne et al.'s
measurements; how much longer its turn gets in a day, against Wikipedia; and the
period it was born with, against the 19 ms Ott et al. quote.

The simulation and the birth period differ from the page by a third and by a
ninth: the page's core is a ball equally dense all through that keeps all it
has, and its brake is a pure magnet's. The tolerances say so. Kaspi and
Helfand (2002), from whom the 19 ms are, was not read; Ott et al. quote it. Lyne
et al. themselves arrive at 17 ms, by a series they want approached with caution.

There is no time loop: the page draws the browser port (``simulate/pulsar.ts``),
held to this engine by ``engine-cases.json``. The expected values are the
sources' numbers worked by hand, never the engine's functions.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import collapsing_star as engine

_URL_OTT = "https://arxiv.org/abs/astro-ph/0508462"
_CITE_OTT = (
    "C. D. Ott, A. Burrows, T. A. Thompson, E. Livne, R. Walder, “The Spin Periods and Rotational Profiles of "
    "Neutron Stars at Birth”, ApJS 164, 130 (2006)"
)
_URL_LYNE = "https://arxiv.org/abs/1410.0886"
_CITE_LYNE = "A. G. Lyne et al., “45 years of rotation of the Crab pulsar”, MNRAS 446, 857 (2015)"

_SKATER = Source(
    cite="Wikipedia, “Angular momentum”, §General considerations",
    url="https://en.wikipedia.org/wiki/Angular_momentum",
    quote="Because angular momentum is the product of moment of inertia and angular velocity, if the angular momentum "
    "remains constant (is conserved), then the angular velocity (rotational speed) of the skater must increase. The "
    "same phenomenon results in extremely fast spin of compact stars (like white dwarfs, neutron stars and black "
    "holes) when they are formed out of much larger and slower rotating stars.",
)
_PULSAR = Source(
    cite="Wikipedia, “Pulsar”, §Formation, mechanism, turn off",
    url="https://en.wikipedia.org/wiki/Pulsar",
    quote="The neutron star retains most of its angular momentum, and since it has only a tiny fraction of its "
    "progenitor's radius, it is formed with very high rotation speed.",
)
_CORE = Source(
    cite=f"{_CITE_OTT}, Table 1",
    url=_URL_OTT,
    quote="Progenitor s11: ZAMS Mass 11 M⊙, RFe 1.35 (10⁸ cm), MFe 1.32 M⊙ … RFe is the radius of the iron core",
)
_SPIN = Source(
    cite=f"{_CITE_OTT}, Table 4 and §6",
    url=_URL_OTT,
    quote="s11A∞P10.47:2D: P0 10.47 s, Mρ12,200 1.26 M⊙, PNS 1.30 ms … We assume this angular momentum and mass to be "
    "conserved during the contraction to a final radius of 12 km.",
)
_BIRTH = Source(
    cite=f"{_CITE_OTT}, §1, after Kaspi and Helfand (2002)",
    url=_URL_OTT,
    quote="For the Crab pulsar (PSR B0531+21, P = 33 ms), n has been measured and because the year of the Crab's birth "
    "is known independently (1054 A.D.), a solid initial spin determination of Pinitial = 19 ms has been made "
    "(Kaspi & Helfand 2002).",
)
_BIRTH_LYNE = Source(
    cite=f"{_CITE_LYNE}, §2",
    url=_URL_LYNE,
    quote="the series indicates an original rotation rate of 58 Hz (a period of 17 milliseconds) at birth in AD 1054.",
)
_KEPLER = Source(
    cite="J. M. Lattimer, M. Prakash, “The Physics of Neutron Stars”, Science 304, 536 (2004), eq. (3)",
    url="https://arxiv.org/abs/astro-ph/0405262",
    quote="An absolute upper limit to the neutron star spin frequency is the mass-shedding limit, at which the velocity "
    "of the stellar surface equals that of an orbiting particle suspended just above the surface. For a rigid Newtonian "
    "sphere this frequency is the Keplerian rate νK = (2π)⁻¹ √(GM/R³) = 1833 (M/M⊙)^1/2 (10 km/R)^3/2 Hz.",
)
_AGE = Source(
    cite="J. M. Lattimer, M. Prakash, “The Physics of Neutron Stars”, Science 304, 536 (2004)",
    url="https://arxiv.org/abs/astro-ph/0405262",
    quote="Characteristic spin-down ages estimated from pulsar periods P and spin-down rates Ṗ using τs = P/2Ṗ [44] are "
    "less reliable.",
)
_CRAB = Source(
    cite=f"{_CITE_LYNE}, Table 2",
    url=_URL_LYNE,
    quote="Epoch t0 (MJD) 48442.5, ν0 (Hz) 29.946923(1), ν̇0 (10⁻¹⁰ Hz s⁻¹) −3.77535(2)",
)
_BORN_1054 = Source(
    cite="Wikipedia, “SN 1054”",
    url="https://en.wikipedia.org/wiki/SN_1054",
    quote="SN 1054, the Crab Supernova, is a supernova that was first observed on c. 10 July [O.S. c. 4 July] 1054 … The "
    "core of the exploding star formed a pulsar, called the Crab Pulsar (or PSR B0531+21).",
)
_LONGER = Source(
    cite="Wikipedia, “Crab Pulsar”",
    url="https://en.wikipedia.org/wiki/Crab_Pulsar",
    quote="The period of the pulsar's rotation is increasing by 38 nanoseconds per day due to the large amounts of "
    "energy carried away in the pulsar wind.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_CORE_KM, _STAR_KM = 1350.0, 12.0
_NU, _NU_DOT = 29.946923, 3.77535e-10
_YEAR_S = 365.25 * 86400
#: The core that gives the Crab pulsar on the page, and the pulsar's age in July 1991.
_CRAB_CORE_S, _CRAB_AGE_A = 213.2, 937.0


def _setting(core_s: float, age_a: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the core, fallen in to 12 km, and the star's age."""
    return {"core_s": core_s, "radius_km": _STAR_KM, "age_a": age_a}


def _star(core_s: float, age_a: float = 0.0) -> engine.Figures:
    return engine.figures(engine.Setup(core_s=core_s, radius_km=_STAR_KM, age_a=age_a))


CASES: tuple[Case, ...] = (
    Case(
        key="times",
        unit="",
        # (1350/12)² = 112.5² = 12,656.25: the same ball, its moment of inertia as the radius squared.
        expected=lambda: (_CORE_KM / _STAR_KM) ** 2,
        measured=lambda: _star(100.0).times,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_SKATER, _PULSAR, _CORE),
        derived=True,
        setting=_setting(100.0),
    ),
    Case(
        key="simulated",
        unit="s",
        # The simulation ends soon after the bounce; its authors reckon on to 12 km, mass and momentum kept.
        expected=lambda: 1.30e-3,
        measured=lambda: _star(10.47).period_s,
        # 0.83 ms here, 36 % less: the page's core is equally dense all through and keeps its layers together.
        tolerance=0.4,
        sources=(_SPIN, _CORE),
        setting=_setting(10.47),
    ),
    Case(
        key="breakup",
        unit="1/s",
        # 1833 · √1.4 · (10/12)^1.5 = 1649.9 turns a second.
        expected=lambda: 1833 * 1.4**0.5 * (10 / 12) ** 1.5,
        measured=lambda: _star(100.0).breakup_per_s,
        # The source rounds its 1833.4.
        tolerance=1e-3,
        sources=(_KEPLER,),
        setting=_setting(100.0),
    ),
    Case(
        key="crab_age",
        unit="a",
        # ν/(2·|ν̇|) = 29.946923/(2 · 3.77535·10⁻¹⁰) s = 1257 years; from 1054 to 1991 it was 937.
        expected=lambda: _NU / (2 * _NU_DOT) / _YEAR_S,
        measured=lambda: _star(_CRAB_CORE_S, _CRAB_AGE_A).brake_age_a,
        # The core's 213.2 s are rounded: the page's star turns 29.9463 times a second.
        tolerance=1e-3,
        sources=(_CRAB, _AGE, _BORN_1054),
        setting=_setting(_CRAB_CORE_S, _CRAB_AGE_A),
    ),
    Case(
        key="longer",
        unit="ns/d",
        expected=lambda: 38.0,
        measured=lambda: _star(_CRAB_CORE_S, _CRAB_AGE_A).longer_ns_d,
        # 36.4 by Lyne et al.'s measurement of 1991; the source gives neither its year nor its decimals.
        tolerance=0.05,
        sources=(_LONGER, _CRAB),
        setting=_setting(_CRAB_CORE_S, _CRAB_AGE_A),
    ),
    Case(
        key="birth",
        unit="s",
        expected=lambda: 19e-3,
        measured=lambda: _star(_CRAB_CORE_S).period_s,
        # 16.8 ms with a pure magnet's brake; with the measured index of 2.5 it would be 19.3.
        tolerance=0.13,
        sources=(_BIRTH, _BIRTH_LYNE, _BORN_1054),
        setting=_setting(_CRAB_CORE_S),
    ),
)
