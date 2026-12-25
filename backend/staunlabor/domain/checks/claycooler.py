"""The clay pot cooler, checked: the wet bulb against Wikipedia's 32 °C and 15 %; how far the pot settles below the air
against a pot measured in Kharkiv; the water of a day against Rehman et al.'s validated model of pots in Mali; and, derived
from their equations and table, where the page's pot settles, the water it takes there, and the heat its clay and sand
give up for a degree.

Read on 2026-12-25: Rehman et al. (2020) in full from MIT D-Lab (the supplement with their heat transfer correlations was
not there), Luniachek et al. (2017) in full at arXiv, Wikipedia. The two comparisons with real pots carry a condition the
sources leave open, the wind; the cases' words say so. The expected values write the sources' numbers out again, never the
engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import evaporative_cooler as engine

_URL_REHMAN = "https://doi.org/10.1016/j.ijheatmasstransfer.2020.120270"
_CITE_REHMAN = (
    "D. Rehman, E. McGarrigle, L. Glicksman, E. Verploegen, “A heat and mass transport model of clay pot evaporative "
    "coolers for vegetable storage”, Int. J. Heat Mass Transf. 162 (2020) 120270"
)
_WIKI_WET = Source(
    cite="Wikipedia, “Evaporative cooler”, on what the air's temperature and humidity allow",
    url="https://en.wikipedia.org/wiki/Evaporative_cooler",
    quote="At 32 °C (90 °F) and 15% relative humidity, air may be cooled to nearly 16 °C (61 °F). The dew point for these "
    "conditions is 2 °C (36 °F).",
)
_KHARKIV = Source(
    cite="O. Luniachek, R. Timchenko, O. Golubov, “Cooling jug physics”, arXiv:1710.00667 (2017), §Results",
    url="https://arxiv.org/abs/1710.00667",
    quote="The humidity of the ambient air is φair = 55%. The thermometer is put inside of the cup. The room temperature "
    "is 18.0◦ C. After 5 hours the system temperature is equal to 13.5◦ C. Further, the temperature slowly decreases, "
    "approximately following an exponential law.",
)
_THEIR_POT = Source(
    cite="O. Luniachek, R. Timchenko, O. Golubov, “Cooling jug physics”, arXiv:1710.00667 (2017), caption of figure 7",
    url="https://arxiv.org/abs/1710.00667",
    quote="Outer pot: Height 40cm, Diameter - 18cm, Thickness - 6mm. We used 10 kg of sand and 0.8 litres of water.",
)
_ROOM_WIND = Source(
    cite="O. Luniachek, R. Timchenko, O. Golubov, “Cooling jug physics”, arXiv:1710.00667 (2017), table 1 and its text",
    url="https://arxiv.org/abs/1710.00667",
    quote="v (1 ± 0.7) m · s−1 … For the speed of wind we took typical speeds of air in a room.",
)
_LITRES = Source(
    cite=f"{_CITE_REHMAN}, abstract",
    url=_URL_REHMAN,
    quote="Results show that the pot-in-pot and pot-in-dish devices consume 1.96 and 2.85 L/day of water, respectively.",
)
_MALI = Source(
    cite=f"{_CITE_REHMAN}, table 3, first line",
    url=_URL_REHMAN,
    quote="Location … Identifier … T range [◦ C] … RH range [%] … Variant … Mali s126 25.1–36.9 9.9–50.2 Pot-in-Pot",
)
_FLUX = Source(
    cite=f"{_CITE_REHMAN}, eq. 4",
    url=_URL_REHMAN,
    quote="Q̇ evap,i = H v M r,H2O N evap,i = (H v h m M r,H2O / R) ( p sat (T s,i ) / T s,i − (p sat (T ∞ ) / T ∞ ) RH ∞ )",
)
_ANALOGY = Source(
    cite=f"{_CITE_REHMAN}, eq. 5",
    url=_URL_REHMAN,
    quote="The mass transfer coefficient, hm , was calculated based on the Chilton-Colburn analogy provided by Eq. (5) "
    "[21]: h m = h / (ρ c p Le 2/3 )",
)
_TABLE = Source(
    cite=f"{_CITE_REHMAN}, table 1 (k, ρ, c p, ε, r, H)",
    url=_URL_REHMAN,
    quote="I (humid air) 0.0257 1.2 1007 - 0.105 0.160; II (interior pot) 1.3 2250 900 - 0.120 0.190; III (sand layer) "
    "3.27 2057 1533 - 0.160 0.270; IV (exterior pot) 2.00 2250 2423 0.775 0.175 0.300",
)
_CYLINDER = Source(
    cite="Wikipedia, “Churchill–Bernstein equation”",
    url="https://en.wikipedia.org/wiki/Churchill%E2%80%93Bernstein_equation",
    quote="Nu_D = 0.3 + 0.62 Re_D^{1/2} Pr^{1/3} / [1 + (0.4/Pr)^{2/3}]^{1/4} · [1 + (Re_D/282000)^{5/8}]^{4/5}, "
    "Pr Re_D ≥ 0.2 … The correlation is accurate to about 20% due to the wide range of flow conditions that the "
    "equation encompasses.",
)
_LATENT = Source(
    cite="Wikipedia, “Latent heat”, §Specific latent heat for condensation of water in clouds",
    url="https://en.wikipedia.org/wiki/Latent_heat",
    quote="The specific latent heat of condensation of water in the temperature range from −25 °C to 40 °C is "
    "approximated by the following empirical cubic function: L water (T) ≈ (2500.8 − 2.36 T + 0.0016 T² − 0.00006 T³) J/g",
)

#: The sources' numbers, written out again: the air's k, ρ, c_p, μ and the vapour's spreading; the outer pot.
_K, _RHO, _CP, _MU, _D = 0.0257, 1.2, 1007.0, 1.82e-5, 2.6e-5
_WIDE, _HIGH, _EPS = 0.35, 0.30, 0.775
_AREA = math.pi * _WIDE * _HIGH + math.pi * _WIDE**2 / 4


def _density(t_c: float, share: float) -> float:
    """The vapour's density, kg/m³, from Stull's saturation pressure and the gas law."""
    pressure = share * 1000 / 1.631 * math.exp(17.67 * t_c / (t_c + 243.5))
    return pressure * 0.018015 / (8.314462618 * (t_c + 273.15))


def _latent(t_c: float) -> float:
    return 1000 * (2500.8 - 2.36 * t_c + 0.0016 * t_c**2 - 0.00006 * t_c**3)


def _coefficient(wind_m_s: float) -> float:
    re, pr = _RHO * wind_m_s * _WIDE / _MU, _MU * _CP / _K
    middle = 0.62 * math.sqrt(re) * pr ** (1 / 3) / (1 + (0.4 / pr) ** (2 / 3)) ** 0.25
    return (0.3 + middle * (1 + (re / 282_000) ** 0.625) ** 0.8) * _K / _WIDE


def _loss(pot_c: float, air_c: float, share: float, wind_m_s: float) -> float:
    """The water that evaporates from a square metre, kg/s (their eqs. 4 and 5)."""
    lewis = _K / (_RHO * _CP * _D)
    through = _coefficient(wind_m_s) / (_RHO * _CP * lewis ** (2 / 3))
    return through * (_density(pot_c, 1.0) - _density(air_c, share))


def _balance_c(air_c: float, share: float, wind_m_s: float) -> float:
    """Where the balance of a square metre holds, by the secant rule rather than by halving."""

    def over(pot_c: float) -> float:
        walls = _EPS * 5.670374419e-8 * ((air_c + 273.15) ** 4 - (pot_c + 273.15) ** 4)
        gained = _coefficient(wind_m_s) * (air_c - pot_c) + walls
        return gained - _latent(pot_c) * _loss(pot_c, air_c, share, wind_m_s)

    a, b = air_c - 20.0, air_c - 10.0
    while abs(b - a) > 1e-11:
        a, b = b, b - over(b) * (b - a) / (over(b) - over(a))
    return b


def _store_kj_k() -> float:
    """Clay and sand, each layer the cylinder round it less the one inside, kJ/K."""

    def cylinder(r: float, h: float) -> float:
        return math.pi * r * r * h

    hollow, inner = cylinder(0.105, 0.160), cylinder(0.120, 0.190)
    sand, outer = cylinder(0.160, 0.270), cylinder(0.175, 0.300)
    return ((inner - hollow) * 2250 * 900 + (sand - inner) * 2057 * 1533 + (outer - sand) * 2250 * 2423) / 1000


_PAGE = engine.Setup()
_IN_KHARKIV = engine.Setup(air_c=18.0, humidity_pct=55.0, wind_m_s=1.0, water_l=0.8)
_IN_MALI = engine.Setup(air_c=31.0, humidity_pct=30.0, wind_m_s=1.0, water_l=2.0)
_WIKI = engine.Setup(air_c=32.0, humidity_pct=15.0)

CASES: tuple[Case, ...] = (
    Case(
        key="wet",
        unit="°C",
        expected=lambda: 16.0,
        # Read off the trick's chart, whose row at 15 % this air is.
        measured=lambda: next(wet_c for pct, _, wet_c in engine.by_humidity(_WIKI) if pct == _WIKI.humidity_pct),
        # "nearly 16": 15.5 here; half a degree is the source's rounding.
        tolerance=0.035,
        sources=(_WIKI_WET,),
        setting=asdict(_WIKI),
    ),
    Case(
        key="kharkiv",
        unit="K",
        # 18.0 − 13.5 °C after five hours, still falling a little; the draught there was not measured.
        expected=lambda: 18.0 - 13.5,
        measured=lambda: engine.figures(_IN_KHARKIV).drop_k,
        # Between 0.3 and 1.7 m/s, the paper's own range of draughts, the model's drop runs from 3.8 to 4.8 K.
        tolerance=0.16,
        sources=(_KHARKIV, _ROOM_WIND, _THEIR_POT),
        setting=asdict(_IN_KHARKIV),
    ),
    Case(
        key="water",
        unit="L/d",
        expected=lambda: 1.96,
        measured=lambda: engine.figures(_IN_MALI).litres_a_day,
        # The middle of the ranges of a pot in Mali; the wind is not stated, 1 m/s is assumed.
        tolerance=0.12,
        sources=(_LITRES, _MALI),
        setting=asdict(_IN_MALI),
    ),
    Case(
        key="pot",
        unit="°C",
        expected=lambda: _balance_c(38.0, 0.15, 0.5),
        measured=lambda: engine.figures(_PAGE).pot_c,
        tolerance=1e-9,
        sources=(_FLUX, _ANALOGY, _TABLE, _CYLINDER, _LATENT),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="litres",
        unit="L/d",
        expected=lambda: 86_400 * _AREA * _loss(_balance_c(38.0, 0.15, 0.5), 38.0, 0.15, 0.5),
        measured=lambda: engine.figures(_PAGE).litres_a_day,
        tolerance=1e-9,
        sources=(_FLUX, _ANALOGY, _TABLE),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="store",
        unit="kJ/K",
        expected=_store_kj_k,
        measured=lambda: engine.POT_J_K / 1000,
        tolerance=1e-9,
        sources=(_TABLE,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
