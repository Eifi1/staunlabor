"""The cloud chamber, checked: the page's first minute of muons against the
Particle Data Group's one a square centimetre a minute (a random run, held
to three times its scatter); a 2.4 GeV muon's decay length against the PDG's
15 km; Frisch and Smith's descent from Mount Washington, the time dilation
factor against the 8.4 they calculated and the muons left at sea level against
the 412 an hour they counted (both derived: the closed form for an even loss
is the page's own); radon's alpha range by Geiger's rule against NIST's
ASTAR table; and isopropanol's latent heat from the slope of the page's
vapour curve against the 44.0 kJ/mol Wikipedia gives.

What checking found: the task's 408 an hour at sea level was not found in
what could be read (the paper's abstract and Wikipedia; the paper's text was
not); Wikipedia says "approximately 412". The task's Geiger coefficient,
0.318, no source read stated; Akrawy and Poenaru's 0.325 is used. The PDG's
review of 2024 has no section on muons at the ground; the 2022 edition's is
quoted. NIST's Antoine constants for 2-propanol start at 330 K, so the page's
curve is the CRC's three points from −26.1 to 23.8 °C.

The expected values are the sources' figures or worked by hand from them,
never the engine's closed forms; what is measured is what the page shows:
:func:`muons`, :func:`decay_length_m`, :func:`flight`, :func:`alpha_range_m`
and :func:`latent_heat_j_mol`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cloud_chamber as engine

_URL_PDG = "https://pdg.lbl.gov/2022/reviews/rpp2022-rev-cosmic-rays.pdf"
_CITE_PDG = "J. J. Beatty, J. Matthews and S. P. Wakely, “Cosmic Rays”, Review of Particle Physics (PDG 2022), §30.3.1"
_URL_TIME = "https://en.wikipedia.org/wiki/Experimental_testing_of_time_dilation"
_URL_FS = "https://doi.org/10.1119/1.1969508"

_FLUX = Source(
    cite=_CITE_PDG,
    url=_URL_PDG,
    quote="The integral intensity of vertical muons above 1 GeV/c at sea level is ≈ 70 m−2 s−1 sr−1 [67, 68], with "
    "recent measurements [62, 69, 70] favoring a lower normalization by 10-15%. Experimentalists are familiar with "
    "this number in the form I ≈ 1 cm−2 min−1 for horizontal detectors. The overall angular distribution of muons "
    "at the ground as a function of zenith angle θ is ∝ cos2 θ, which is characteristic of muons with Eµ ∼ 3 GeV.",
)
_PER_METRE = Source(
    cite="Wikipedia, “Muon”, §Muon sources",
    url="https://en.wikipedia.org/wiki/Muon",
    quote="About 10,000 muons reach every square meter of the earth's surface a minute;",
)
_DECAY = Source(
    cite=_CITE_PDG,
    url=_URL_PDG,
    quote="Muons are the most numerous charged particles at sea level (see Fig. 30.5). Most muons are produced high in "
    "the atmosphere (typically 15 km) and lose about 2 GeV to ionization before reaching the ground. … For example, "
    "2.4 GeV muons have a decay length of 15 km, which is reduced to 8.7 km by energy loss. The mean energy of muons "
    "at the ground is ≈ 4 GeV.",
)
_MUON = Source(
    cite="Wikipedia, “Muon”, infobox (after the Particle Data Group)",
    url="https://en.wikipedia.org/wiki/Muon",
    quote="Mass … 105.6583755(23) MeV/c2 … Mean lifetime 2.1969811(22) × 10−6 s",
)
_ABSTRACT = Source(
    cite="D. H. Frisch and J. H. Smith, “Measurement of the Relativistic Time Dilation Using μ-Mesons”, "
    "Am. J. Phys. 31, 342–355 (1963), abstract",
    url=_URL_FS,
    quote="μ-mesons incident on top of Mt. Washington, New Hampshire, were selected to have speeds in the range "
    "between 0.9950 c and 0.9954 c. The number of these which survived to reach sea level was measured in "
    "Cambridge, Massachusetts. … The observed time dilation factor is 8.8±0.8 to be compared with the effective "
    "time dilation factor calculated for mesons of these speeds in our detection geometry 1/(1 − v²/c²)^½ = 8.4 ± 2.",
)
_COUNTS = Source(
    cite="Wikipedia, “Experimental testing of time dilation”, §Frisch–Smith experiment",
    url=_URL_TIME,
    quote="They measured approximately 563 muons per hour in six runs on Mount Washington at 1917m above sea-level. "
    "… The time the muons need from 1917m to 0m should be about 6.4 μs. Assuming a mean lifetime of 2.2 μs, only 27 "
    "muons would reach this location per hour if there were no time dilation. However, approximately 412 muons per "
    "hour arrived in Cambridge, resulting in a time dilation factor of 8.8±0.8.",
)
_SLOWED = Source(
    cite="Wikipedia, “Experimental testing of time dilation”, §Frisch–Smith experiment",
    url=_URL_TIME,
    quote="The time dilation factor for muons on Mount Washington traveling at 0.995 c to 0.9954 c is approximately "
    "10.2. Their kinetic energy and thus their velocity was diminished until they reached the elevation of "
    "Cambridge to 0.9881 c and 0.9897 c due to the interaction with the atmosphere, reducing the dilation factor to "
    "6.8. So between the start (≈ 10.2) and the target (≈ 6.8) an average time dilation factor of 8.4±2 was "
    "determined by them,",
)
_GEIGER = Source(
    cite="D. T. Akrawy and D. N. Poenaru, “Alpha decay calculations with a new formula”, arXiv:1702.05598 (2017), §1",
    url="https://arxiv.org/abs/1702.05598",
    quote="As far back as 1911, Geiger and Nuttal have found, for the members of a given natural radioactive family, "
    "a simple purely empirical dependence [1] of the α-decay partial half-life, Tα, on the mean α-particle range, "
    "Rα, in air (at 15◦ C temperature and one atmosphere pressure) … One has approximately Rα = 0.325Eα^3/2 in "
    "which the kinetic energy of α particles, Eα, is expressed in MeV and the range in air, R, in cm.",
)
_ASTAR = Source(
    cite="M. J. Berger et al., ASTAR: Stopping Power and Range Tables for Alpha Particles, NIST, "
    "AIR (dry, near sea level)",
    url="https://physics.nist.gov/PhysRefData/Star/Text/ASTAR.html",
    quote="Kinetic Energy (MeV) … CSDA (g/cm2) … 5.500E+00 7.117E+02 4.791E-01 7.122E+02 5.048E-03 5.010E-03 0.9925",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="According to the ISO International Standard Atmosphere (ISA), the standard sea level density of air at "
    "101.325 kPa (abs) and 15 °C (59 °F) is 1.2250 kg/m3 (0.07647 lb/cu ft).",
)
_HEAT = Source(
    cite="Wikipedia, “Isopropyl alcohol”, infobox, Thermochemistry",
    url="https://en.wikipedia.org/wiki/Isopropyl_alcohol",
    quote="Enthalpy of vaporization (ΔfHvap) 44.0 kJ/mol",
)
_CLAPEYRON = Source(
    cite="Wikipedia, “Clausius–Clapeyron relation”, §Ideal gas approximation at low temperatures",
    url="https://en.wikipedia.org/wiki/Clausius%E2%80%93Clapeyron_relation",
    quote="we can obtain the Clausius–Clapeyron equation dP/dT = PL/(T²R) for low temperatures and pressures, where L "
    "is the specific latent heat of the substance. Instead of the specific, corresponding molar values (i.e. L in "
    "kJ/mol and R = 8.31 J/(mol⋅K)) may also be used.",
)
_POINTS = Source(
    cite="Wikipedia, “Isopropyl alcohol (data page)”, Vapor pressure of Iso-propyl Alcohol "
    "(from the CRC Handbook of Chemistry and Physics, 44th ed.)",
    url="https://en.wikipedia.org/wiki/Isopropyl_alcohol_(data_page)",
    quote="P in mm Hg: 1, 10, 40, 100, 400, 760 … T in °C: −26.1, 2.4, 23.8, 39.5, 67.8, 82.5 …",
)

#: The page's chamber, written out again from the page's words: 20 cm square, a minute.
_SIDE_CM = 20.0
_MINUTE_S = 60.0
#: Frisch and Smith: from 1917 m, the speeds' middles on top and at sea level, 563 an hour on top.
_FS_HEIGHT_M = 1917.0
_FS_TOP = (0.9950, 0.9954)
_FS_BOTTOM = (0.9881, 0.9897)
_FS_ON_TOP_H = 563.0
_MUON_MEV = 105.6583755
#: ASTAR's CSDA range of a 5.5 MeV alpha in dry air, and the ISA's air at 15 °C, g/cm³.
_ASTAR_G_CM2 = 5.048e-3
_AIR_G_CM3 = 1.2250e-3
_ALPHA_MEV = 5.5
#: The infobox's latent heat; the standard state's temperature.
_HEAT_J_MOL = 44_000.0
_STANDARD_C = 25.0
_PAGE = engine.Chamber()
_DESCENT = engine.Descent()


def _energy_mev(beta: float) -> float:
    """``E = γ·mc²``, ``γ = 1/√(1 − β²)``: the speed's middle range as an energy."""
    return _MUON_MEV / math.sqrt(1 - beta * beta)


def _frisch_smith() -> engine.Flight:
    """The page's muon from the summit's speed down to sea level's, losing evenly."""
    top = _energy_mev(sum(_FS_TOP) / 2)
    bottom = _energy_mev(sum(_FS_BOTTOM) / 2)
    return engine.flight(top, bottom, _FS_HEIGHT_M)


def _first_minute() -> float:
    """The page's muons from its seed that cross the plate within the first minute."""
    return float(sum(1 for e in engine.muons(_PAGE, _DESCENT, engine.SEED, 1000) if e.t_s <= _MINUTE_S))


def _descent_setting(top_beta: float, bottom_beta: float) -> dict[str, float | str]:
    """The page's sliders for a descent from the summit's speed to sea level's."""
    top, bottom = _energy_mev(top_beta), _energy_mev(bottom_beta)
    return {"production_m": _FS_HEIGHT_M, "ground_mev": bottom, "loss_mev_m": (top - bottom) / _FS_HEIGHT_M}


_MIDDLE = (sum(_FS_TOP) / 2, sum(_FS_BOTTOM) / 2)
_CHAMBER = {"plate_c": engine.PLATE_C, "top_c": engine.TOP_C}

CASES: tuple[Case, ...] = (
    Case(
        key="flux",
        unit="",
        # 1 a cm² a minute over 20 × 20 cm: 400 in a minute.
        expected=lambda: 1.0 * _SIDE_CM * _SIDE_CM * 1.0,
        measured=_first_minute,
        # A Poisson count of 400 scatters by √400 = 20, 5 %; three times that.
        tolerance=0.15,
        sources=(_FLUX, _PER_METRE),
        setting={"seed": float(engine.SEED), "t_s": _MINUTE_S},
    ),
    Case(
        key="decay_length",
        unit="m",
        expected=lambda: 15_000.0,
        measured=lambda: engine.decay_length_m(2_400.0),
        # The source gives two figures: half a kilometre over 15.
        tolerance=0.034,
        sources=(_DECAY, _MUON),
        setting={"production_m": engine.PRODUCTION_M, "ground_mev": 2_400.0, "loss_mev_m": 0.0},
    ),
    Case(
        key="dilation",
        unit="",
        expected=lambda: 8.4,
        measured=lambda: _frisch_smith().dilation,
        # Across the speeds' ranges the page's factor runs from 8.31 to 8.41.
        tolerance=0.015,
        sources=(_ABSTRACT, _SLOWED, _MUON),
        derived=True,
        setting=_descent_setting(*_MIDDLE),
    ),
    Case(
        key="sea_level",
        unit="1/h",
        expected=lambda: 412.0,
        measured=lambda: _FS_ON_TOP_H * _frisch_smith().survival,
        # Their factor's 0.8 in 8.8, 9 %; an hour's 412 scatters by 5 %.
        tolerance=0.10,
        sources=(_COUNTS, _SLOWED, _ABSTRACT, _MUON),
        derived=True,
        setting=_descent_setting(*_MIDDLE),
    ),
    Case(
        key="alpha_range",
        unit="m",
        # 5.048·10⁻³ g/cm² over 1.2250·10⁻³ g/cm³: 4.121 cm.
        expected=lambda: _ASTAR_G_CM2 / _AIR_G_CM3 / 100,
        measured=lambda: engine.alpha_range_m(_ALPHA_MEV, 15.0),
        # Geiger's rule is "approximately"; ASTAR's mean path along the track
        # (CSDA) lies 0.76 % beyond its projected range.
        tolerance=0.03,
        sources=(_GEIGER, _ASTAR, _AIR),
        setting=_CHAMBER,
    ),
    Case(
        key="latent_heat",
        unit="J/mol",
        expected=lambda: _HEAT_J_MOL,
        measured=lambda: engine.latent_heat_j_mol(_STANDARD_C),
        # Clausius–Clapeyron treats the vapour as ideal and leaves out the
        # liquid's volume; the curve is three points 50 °C apart.
        tolerance=0.03,
        sources=(_HEAT, _CLAPEYRON, _POINTS),
        setting=_CHAMBER,
    ),
)
