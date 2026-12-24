"""The tone that carries a drop, checked: the measure of sound at which the drop has no
shape left to rest in and how wide it then is, against what Anilkumar, Lee and Wang
measured; the wind at the node, against the speed Saroj and Thaokar give for 2400 Pa;
the softest level, against the review's formula for a small round sphere; and, derived,
the level that makes the drop twice as wide as high and what half the width gains.

Read: the abstract of Anilkumar, Lee and Wang (*Phys. Fluids A* 5, 2763, 1993), as the
publisher deposits it with Crossref, the paper itself not; Saroj and Thaokar
(arXiv:2307.00400), the sections named; Andrade, Pérez and Adamowski (*Braz. J. Phys.* 48,
190, 2018) from the University of São Paulo's repository; Wikipedia.

There is no time loop: the page draws the browser port (``simulate/soundlift.ts``), held to
this engine by ``engine-cases.json``. The expected values are worked here by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_drop as engine

_ANILKUMAR = Source(
    cite="A. V. Anilkumar, C. P. Lee, T. G. Wang, “Stability of an acoustically levitated and flattened drop: An "
    "experimental study”, Phys. Fluids A 5, 2763–2774 (1993), abstract",
    url="https://doi.org/10.1063/1.858738",
    quote="the critical acoustic Bond number Ba,cr [Ba = A²Rs/(σρc²); A: acoustic amplitude; Rs: spherical radius of "
    "the drop; σ: surface tension of the drop liquid; ρ: density of air and; c: sound speed in air], at which a "
    "downturn in acoustic intensity occurs for the larger drops, or loss of stability occurs for the smaller drops, "
    "varies from about 2.6 (for kRs∼0.74; k: acoustic wave number) to about 3.6 (for kRs∼0.25). The corresponding "
    "nondimensional critical equatorial radius R*cr (R*=R/Rs, R: equatorial radius of the drop) varies between 1.5 "
    "and 1.4.",
)
_SAROJ = Source(
    cite="S. K. Saroj, R. M. Thaokar, “Atomisation of an acoustically levitated droplet: Experimental observations of "
    "a myriad of complex phenomenon”, arXiv:2307.00400 (2023), §3.1",
    url="https://arxiv.org/abs/2307.00400",
    quote="ρa, U, d0, and σ are the density of air, average acoustic velocity, initial diameter of the droplet and "
    "surface tension of the liquid, respectively. Note that the velocity U = P0/(ρ0v0) · 1/√2 and is of the order of "
    "4.09 m/s since P0 is of the order of 2400 Pa, ρa and v0 of the order 1.22 kg/m3 and 340 m/s respectively.",
)
_MINIMUM = Source(
    cite="M. A. B. Andrade, N. Pérez, J. C. Adamowski, “Review of Progress in Acoustic Levitation”, "
    "Braz. J. Phys. 48, 190–213 (2018), §2.5, eq. 37",
    url="https://doi.org/10.1007/s13538-017-0552-6",
    quote="By considering that levitation is possible when the maximum value of Frad is higher than the gravity "
    "force, we obtain p0min = √(6ρ0c0²mg/(5πR³k)) = √(8ρ0ρpc0²g/(5k)) (37) which is the minimum acoustic pressure "
    "amplitude required to levitate a sphere of density (ρp).",
)
_AREA = Source(
    cite="Wikipedia, “Spheroid”, §Area and §Volume",
    url="https://en.wikipedia.org/wiki/Spheroid",
    quote="An oblate spheroid with c < a has surface area S = 2πa²(1 + ((1 − e²)/e) artanh e) … where "
    "e² = 1 − c²/a² … V = (4/3)πa²c",
)
_ADDED = Source(
    cite="Wikipedia, “Added mass”",
    url="https://en.wikipedia.org/wiki/Added_mass",
    quote="the added mass for a sphere (of radius r) is (2/3)πr³ρ_fluid, which is half the volume of the sphere times "
    "the density of the fluid.",
)
_TENSION = Source(
    cite="Wikipedia, “Surface tension”",
    url="https://en.wikipedia.org/wiki/Surface_tension",
    quote="water has a higher surface tension (72.8 millinewtons (mN) per meter at 20 °C) than most other liquids",
)

#: By hand: the air of 20 °C, water, gravity, the reference pressure and the tone.
_R, _M, _GAMMA, _P_AIR = 8.31446261815324, 0.0289647, 1.4, 101_325.0
_WATER, _SIGMA, _G, _P_REF, _TONE = 1000.0, 0.0728, 9.80665, 20e-6, 40_000.0
_C = math.sqrt(_GAMMA * _R * 293.15 / _M)
#: ``ρ₀c² = γp``, whatever the temperature.
_STIFF = _GAMMA * _P_AIR


def _level(amplitude: float) -> float:
    return 20 * math.log10(amplitude / (math.sqrt(2) * _P_REF))


def _least_db() -> float:
    """The review's eq. 37 at 40 kHz, water: ``√(8·141 855·1000·9.807·c/(5·2π·40 000))`` as a level."""
    k = 2 * math.pi * _TONE / _C
    return _level(math.sqrt(8 * _STIFF * _WATER * _G / (5 * k)))


def _energy(ratio: float, measure: float) -> float:
    """The drop's surface less what it gains in the wind, over ``4πa²σ``, for a spheroid ``ratio`` times as wide as
    high; the air it carries along by the integral ``∫ χ dt/((1 + t)^(3/2)·(χ² + t))``, done in closed form."""
    root = math.sqrt(ratio**2 - 1)
    e = root / ratio
    surface = ratio ** (2 / 3) * (1 + (1 - e * e) / e * math.atanh(e)) / 2
    alpha = 2 * ratio**2 / root**2 * (1 - math.atan(root) / root)
    return surface - measure / 12 * (1 + alpha / (2 - alpha))


def _twice_db() -> float:
    """The level at which 2 : 1 is the shape of least energy, for the page's water drop of 1.5 mm: the slope of
    :func:`_energy` is a line in the measure, so two values find where it is naught."""

    def slope(measure: float) -> float:
        h = 1e-4
        near = _energy(2 + h, measure) - _energy(2 - h, measure)
        far = _energy(2 + 2 * h, measure) - _energy(2 - 2 * h, measure)
        return (8 * near - far) / (12 * h)

    measure = slope(0.0) / (slope(0.0) - slope(1.0))
    return _level(math.sqrt(measure * _SIGMA * _STIFF / 0.00075))


_TWICE_DB = _twice_db()
#: 2400 Pa as a level, Saroj and Thaokar's pressure.
_WIND_DB = _level(2400.0)


def _setting(diameter_m: float = 0.0015, level_db: float = 165.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"liquid": "water", "diameter_m": diameter_m, "level_db": level_db}


def _figures(diameter_m: float = 0.0015, level_db: float = 165.0) -> engine.SoundDropFigures:
    return engine.figures(engine.Setup("water", diameter_m, level_db))


#: The page's burst level of its drop, 167.505 dB, and a hair softer: the flattest drop still at rest.
_LAST_DB = 167.505


CASES: tuple[Case, ...] = (
    Case(
        key="burst",
        unit="",
        # The middle of the measured 2.6 to 3.6.
        expected=lambda: (2.6 + 3.6) / 2,
        measured=lambda: _figures(level_db=_LAST_DB).bond,
        # Half the measured span, 0.5 in 3.1: small and large drops differ, the page's model knows no size.
        tolerance=0.17,
        sources=(_ANILKUMAR, _TENSION),
        setting=_setting(level_db=_LAST_DB),
    ),
    Case(
        key="wide",
        unit="",
        # The middle of the measured 1.4 to 1.5.
        expected=lambda: (1.4 + 1.5) / 2,
        measured=lambda: (_figures(level_db=_LAST_DB).width_m or 0.0) / 0.0015,
        # The page's flattest drop is wider than any measured, 1.54 against at most 1.5: a real one goes earlier.
        tolerance=0.08,
        sources=(_ANILKUMAR,),
        setting=_setting(level_db=_LAST_DB),
    ),
    Case(
        key="wind",
        unit="m/s",
        # The source's speed is the rms: times √2 the amplitude, 5.78 m/s.
        expected=lambda: 4.09 * math.sqrt(2),
        measured=lambda: _figures(level_db=_WIND_DB).wind_m_s,
        # The source's air is 1.22 kg/m³ and 340 m/s, the page's 1.204 and 343.2: 0.4 % apart.
        tolerance=0.01,
        sources=(_SAROJ,),
        setting=_setting(level_db=_WIND_DB),
    ),
    Case(
        key="least",
        unit="dB",
        expected=_least_db,
        measured=lambda: _figures(0.0004, 160.0).least_db,
        # The page's drop is a hair flat already and so carried a hair better, 0.006 dB.
        tolerance=1e-4,
        sources=(_MINIMUM,),
        setting=_setting(0.0004, 160.0),
    ),
    Case(
        key="twice",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: _figures(level_db=_TWICE_DB).aspect or 0.0,
        # The hand's slope is a difference over a ten-thousandth.
        tolerance=1e-6,
        sources=(_AREA, _ADDED, _ANILKUMAR, _TENSION),
        derived=True,
        setting=_setting(level_db=_TWICE_DB),
    ),
    Case(
        key="half",
        unit="dB",
        expected=lambda: 10 * math.log10(2),
        measured=lambda: _figures(0.00075).most_db - _figures(0.0015).most_db,
        tolerance=1e-9,
        sources=(_ANILKUMAR,),
        derived=True,
        setting=_setting(0.00075, 170.0),
    ),
)
