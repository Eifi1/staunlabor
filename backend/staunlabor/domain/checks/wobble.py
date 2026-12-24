"""The star that trembles checked: the 55.77 m/s of 51 Pegasi, the 12.48 of a sun with
Jupiter and the 0.089 of one with the earth; the 469 of HD 80606 on its long drawn path;
the least mass Mayor and Queloz's 59 m/s give; and the size of 51 Pegasi's own small circle
(derived).

The task's references were written from memory. Its 56 m/s, four days, 12.5 m/s and 9 cm/s
hold. Mayor and Queloz's paper of 1995 stands behind a paywall and was not read; its 59 m/s,
4.2293 days and 0.47 Jupiters are the NASA Exoplanet Archive's row for it. The Archive's row
names no star's mass; with one sun's, Trifonov's equation gives just its 0.47.

There is no time loop: the page draws the browser port (``simulate/wobble.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' numbers, or worked
by hand from them, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import radial_velocity as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_ARCHIVE = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=csv&query="
_COLUMNS = "select+pl_name,pl_refname,pl_rvamp,pl_orbper,pl_orbeccen,pl_orblper,pl_bmassj,pl_orbincl,st_mass+from+ps+"

_PEGASI = Source(
    cite="NASA Exoplanet Archive, table “Planetary Systems”, 51 Peg b, row “Cont et al. 2026”: speed in m/s, year in "
    "days, eccentricity, mass in Jupiters, inclination, the star's mass in suns",
    url=_ARCHIVE + _COLUMNS + "where+pl_name='51+Peg+b'",
    quote="55.77000 … 4.23079660000 … 0.006300 … 0.61000000 … 49.80000 … 1.070000",
)
_FIRST = Source(
    cite="NASA Exoplanet Archive, table “Planetary Systems”, 51 Peg b, row “Mayor & Queloz 1995”: speed in m/s, year in "
    "days, eccentricity, least mass in Jupiters",
    url=_ARCHIVE + _COLUMNS + "where+pl_name='51+Peg+b'",
    quote="59.00000 … 4.22930000000 … 0.000000 … 0.47000000",
)
_LONG = Source(
    cite="NASA Exoplanet Archive, table “Planetary Systems”, HD 80606 b, row “Pearson et al. 2022”: speed in m/s, year "
    "in days, eccentricity, where the star is nearest, mass in Jupiters, inclination, the star's mass in suns",
    url=_ARCHIVE + _COLUMNS + "where+pl_name='HD+80606+b'",
    quote="469.22000 … 111.43676500000 … 0.931830 … -58.8870 … 4.16410000 … 89.24000 … 1.050000",
)
_SPEED = Source(
    cite="T. Trifonov, “Radial velocity technique” (2024), Eq. (14)",
    url="https://arxiv.org/abs/2410.11424",
    quote="we end up with the most common expression of the RV semi-amplitude: "
    "K = (2πG/P)^{1/3} m_p sin i / (M⋆ + m_p)^{2/3} · 1/√(1 − e²)",
)
_PRACTICAL = Source(
    cite="T. Trifonov, “Radial velocity technique” (2024), Eq. (15)",
    url="https://arxiv.org/abs/2410.11424",
    quote="A common practical equation for K is often given as: K = 28.4329 m s⁻¹/√(1 − e²) · (P/1 yr)^{−1/3} "
    "(m_p sin i/M_Jup) (M⋆/M⊙)^{−2/3}",
)
_PLANETS = Source(
    cite="T. Trifonov, “Radial velocity technique” (2024), Table 2",
    url="https://arxiv.org/abs/2410.11424",
    quote="Table 2 Orbital parameters and semi-amplitude of the planets in the Solar system. Planet, P (years), e, "
    "a (au), K (m s⁻¹) … Earth 1.00 0.0167 1.00 0.089 … Jupiter 11.86 0.0489 5.20 12.48",
)
_NOBEL = Source(
    cite="Nobel Committee for Physics, “Physical Cosmology and an Exoplanet Orbiting a Solar-Type Star” (2019), "
    "§The discovery",
    url="https://www.nobelprize.org/uploads/2019/10/advanced-physicsprize2019.pdf",
    quote="The half-amplitude of the velocity variation was measured to be 59 m/s, more than a factor of four larger "
    "than the ELODIE precision of 13 m/s. … The orbital period of 51 Pegasi b was determined to be 4.23 days and nearly "
    "circular, and the mass 0.47×MJ/sin (i), where MJ is the mass of Jupiter",
)
_CIRCLE = Source(
    cite="Wikipedia, “Binary mass function”, §Derivation for a circular orbit",
    url=_WIKI + "Binary_mass_function",
    quote="For a circular orbit (orbital eccentricity = 0) it is given by K = v₁ sin i = ω_orb a₁ sin i.",
)


def _setting(name: str, error: float, nights: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a planet, the error and the readings; the page folds
    them on the planet's own year."""
    return {"world": name, "error_m_s": error, "nights": nights}


_ELODIE = engine.INSTRUMENTS["elodie"]
_HARPS = engine.INSTRUMENTS["harps"]
_ESPRESSO = engine.INSTRUMENTS["espresso"]

CASES: tuple[Case, ...] = (
    Case(
        key="pegasi",
        unit="m/s",
        # The Archive's 55.77.
        expected=lambda: 55.77,
        measured=lambda: engine.figures(engine.world("pegasi")).speed_m_s,
        # The planet's mass is rounded to its second figure.
        tolerance=0.01,
        sources=(_PEGASI, _SPEED),
        setting=_setting("pegasi", _ELODIE, 30),
    ),
    Case(
        key="jupiter",
        unit="m/s",
        # The table's 12.48.
        expected=lambda: 12.48,
        measured=lambda: engine.figures(engine.world("jupiter")).speed_m_s,
        # The table is rounded to its fourth figure.
        tolerance=0.001,
        sources=(_PLANETS, _SPEED),
        setting=_setting("jupiter", _HARPS, 30),
    ),
    Case(
        key="earth",
        unit="m/s",
        # The table's 0.089.
        expected=lambda: 0.089,
        measured=lambda: engine.figures(engine.world("earth")).speed_m_s,
        # The table is rounded to its second figure.
        tolerance=0.01,
        sources=(_PLANETS, _SPEED),
        setting=_setting("earth", _ESPRESSO, 500),
    ),
    Case(
        key="drawn",
        unit="m/s",
        # The Archive's 469.22.
        expected=lambda: 469.22,
        measured=lambda: engine.figures(engine.world("hd80606")).speed_m_s,
        # The star's mass is rounded to its third figure.
        tolerance=0.005,
        sources=(_LONG, _SPEED),
        setting=_setting("hd80606", _ELODIE, 60),
    ),
    Case(
        key="least",
        unit="",
        # The Archive's 0.47.
        expected=lambda: 0.47,
        measured=lambda: engine.least_mass(1.0, 59.0, 4.2293),
        # The Archive's mass is rounded to its second figure.
        tolerance=0.01,
        sources=(_FIRST, _NOBEL, _PRACTICAL),
        setting={
            "star_mass": 1.0,
            "mass": 0.47,
            "period_days": 4.2293,
            "incline_deg": 90.0,
            "error_m_s": _ELODIE,
            "nights": 30,
        },
    ),
    Case(
        key="circle",
        unit="km",
        # 55.77 m/s over a year of 365,540.8 s, by 2π and sin 49.8°.
        expected=lambda: 55.77 * 4.2307966 * 86_400 / (2 * math.pi * math.sin(math.radians(49.8))) / 1000,
        measured=lambda: engine.figures(engine.world("pegasi")).star_path_km,
        # The page takes the speed from the planet's mass, rounded to its second figure, not the measured one.
        tolerance=0.01,
        sources=(_CIRCLE, _PEGASI),
        derived=True,
        setting=_setting("pegasi", _HARPS, 30),
    ),
)
