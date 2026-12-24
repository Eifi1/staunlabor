"""Sweat in hot air, checked: the wet bulb at one of Fisher et al.'s measured limits against
theirs; the most sweat the air takes at another, against their 101 W/m²; the model's limit in
humid heat against Vecellio et al.'s 30.55 ± 0.98 °C; the sweat a person in dry air of 45 °C
needs, the most humid air at 35 °C, and how fast a body warms in saturated air of 35 °C, each
worked by hand from the sources' equations (derived).

Read on 2026-12-24: Fisher et al. (2025) in full (open access, through Europe PMC); Vecellio et
al. (2022), Cottle et al. (2023) and Sherwood and Huber (2010) as their abstracts only (PMC and
PNAS answered with a bot check and a refusal); Vanos et al. (2023) in full. The expected values
write the sources' numbers out again, never the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wet_bulb as engine

_URL_FISHER = "https://doi.org/10.1007/s00484-025-02986-5"
_CITE_FISHER = (
    "K. G. Fisher, O. K. Leach, R. M. Cottle, W. L. Kenney, “Maximal skin wettedness as a function of environment "
    "and metabolic rate in unacclimated young and older adults (PSU HEAT Project)”, Int. J. Biometeorol. 69 (2025) 2711"
)
_TABLE = Source(
    cite=f"{_CITE_FISHER}, table 2, MinAct, 34 °C and 36 °C",
    url=_URL_FISHER,
    quote="T db (°C) 33.9 36.0 … rh (%) 79.7 66.5 … T wb (°C) 30.8 30.4 … P a (mmHg) 31.7 29.6 … T sk (°C) 36.2 36.3 "
    "… (R + C) (W∙m−2) −14 −2 … E req (W∙m−2) 70 74 … E max (W∙m−2) 101 115 … ω max 0.71 0.65",
)
_DRY = Source(
    cite=f"{_CITE_FISHER}, eq. 4",
    url=_URL_FISHER,
    quote="(R+C) = (T db − T sk) / I T … where I T is assumed to be 0.163 m2∙°C∙W−1 and is the total calculated "
    "insulation between the skin surface to the environment (Barker et al. 1999).",
)
_MOST = Source(
    cite=f"{_CITE_FISHER}, eq. 5",
    url=_URL_FISHER,
    quote="Maximal evaporative capacity of the environment (E max; W∙m−2) was calculated as (Barker et al. 1999) "
    "E max = (P s,sk − P a) / R e,t where P s,sk is the saturated vapor pressure at the skin surface (assuming 100% "
    "relative humidity at the given skin temperature) and R e,t the clothing total evaporative resistance, is 0.13 "
    "m2∙mmHg∙W−1 (Wang 2011).",
)
_NEED = Source(
    cite=f"{_CITE_FISHER}, eq. 6",
    url=_URL_FISHER,
    quote="The evaporative cooling required to maintain thermal balance (E req; W∙m−2) was calculated from the heat "
    "balance equation as: E req = M net + (R+C) + C res − E res − S",
)
_VECELLIO = Source(
    cite="D. J. Vecellio, S. T. Wolf, R. M. Cottle, W. L. Kenney, “Evaluating the 35°C wet-bulb temperature "
    "adaptability threshold for young, healthy subjects (PSU HEAT Project)”, J. Appl. Physiol. 132 (2022) 340, abstract",
    url="https://doi.org/10.1152/japplphysiol.00738.2021",
    quote="Mean Twb,crit values were relatively constant across 36°C -40°C humid environments and averaged 30.55 ± "
    "0.98°C but progressively decreased (higher deviation from 35°C) in hotter, dry ambient environments.",
)
_COTTLE = Source(
    cite="R. M. Cottle, K. G. Fisher, S. T. Wolf, W. L. Kenney, “Onset of cardiovascular drift during progressive heat "
    "stress in young adults (PSU HEAT project)”, J. Appl. Physiol. 135 (2023) 292, abstract",
    url="https://doi.org/10.1152/japplphysiol.00222.2023",
    quote="at two low metabolic rates reflecting minimal activity (MinAct; 159 ± 34 W) or light ambulation (LightAmb; "
    "260 ± 55 W).",
)
_SHERWOOD = Source(
    cite="S. C. Sherwood, M. Huber, “An adaptability limit to climate change due to heat stress”, PNAS 107 (2010) 9552, "
    "abstract",
    url="https://doi.org/10.1073/pnas.0913352107",
    quote="Any exceedence of 35 degrees C for extended periods should induce hyperthermia in humans and other mammals, "
    "as dissipation of metabolic heat becomes impossible.",
)
_VANOS = Source(
    cite="J. Vanos et al., “A physiological approach for assessing human survivability and liveability to heat in a "
    "changing climate”, Nat. Commun. 14 (2023) 7653, Methods",
    url="https://doi.org/10.1038/s41467-023-43121-5",
    quote="taking a typical human’s heat capacity (C p) as 2.98 kJKg−1 °C−1",
)
_LATENT = Source(
    cite="Wikipedia, “Latent heat”, §Specific latent heat for condensation of water in clouds",
    url="https://en.wikipedia.org/wiki/Latent_heat",
    quote="The specific latent heat of condensation of water in the temperature range from −25 °C to 40 °C is "
    "approximated by the following empirical cubic function: L water (T) ≈ (2500.8 − 2.36 T + 0.0016 T² − 0.00006 T³) J/g",
)

#: The sources' numbers, written out again: skin, m²; mass, kg; insulation; 0.13 m²·mmHg/W in kPa.
_AREA = 1.9
_MASS = 75.0
_I = 0.163
_R = 0.13 * 0.1333224
_HEAT = 159.0


def _saturation(t_c: float) -> float:
    """Stull's saturation vapour pressure, kPa (*Practical Meteorology*, eq. 4.18b)."""
    return math.exp(17.67 * t_c / (t_c + 243.5)) / 1.631


def _latent(t_c: float) -> float:
    """The latent heat, kJ/kg."""
    return 2500.8 - 2.36 * t_c + 0.0016 * t_c**2 - 0.00006 * t_c**3


def _at(air_c: float, humidity_pct: float, skin_c: float = 35.0) -> engine.Setup:
    return engine.Setup(air_c=air_c, humidity_pct=humidity_pct, skin_c=skin_c)


def _limit_wet_c() -> float:
    """The wet bulb at the model's most humid bearable air of 38 °C, the middle of 36 to 40."""
    s = _at(38.0, 50.0)
    return engine.figures(replace(s, humidity_pct=engine.figures(s).limit_pct or 100.0)).wet_c


CASES: tuple[Case, ...] = (
    Case(
        key="wet",
        unit="°C",
        # The table's own wet bulb at 36.0 °C and 66.5 %.
        expected=lambda: 30.4,
        measured=lambda: engine.figures(_at(36.0, 66.5)).wet_c,
        # A mean over the trials' wet bulbs, by another formula: 0.16 K, 0.5 %.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=asdict(_at(36.0, 66.5)),
    ),
    Case(
        key="most",
        unit="W",
        # Their 101 W/m² on 1.9 m².
        expected=lambda: 101 * _AREA,
        measured=lambda: engine.figures(_at(33.9, 79.7, 36.2)).most_w,
        # A mean over persons whose skins differed: theirs is 101 with a 95 % interval of 94 to 107.
        tolerance=0.06,
        sources=(_TABLE, _MOST),
        setting=asdict(_at(33.9, 79.7, 36.2)),
    ),
    Case(
        key="limit",
        unit="°C",
        expected=lambda: 30.55,
        measured=_limit_wet_c,
        # The spread between persons, ± 0.98 °C.
        tolerance=0.98 / 30.55,
        sources=(_VECELLIO,),
        setting=asdict(_at(38.0, 58.0)),
    ),
    Case(
        key="share",
        unit="%",
        # At 35 °C the air adds nothing: 159 W need 159·R/1.9 = 1.450 kPa of the skin's 5.649.
        expected=lambda: 100 * (1 - _HEAT * _R / _AREA / _saturation(35.0)),
        measured=lambda: engine.figures(_at(35.0, 74.0)).limit_pct or 0.0,
        # The same arithmetic; the millimetre of mercury is rounded in its seventh digit.
        tolerance=1e-6,
        sources=(_MOST, _NEED, _COTTLE),
        derived=True,
        setting=asdict(_at(35.0, 74.0)),
    ),
    Case(
        key="sweat",
        unit="L/h",
        # 159 W of the body and 1.9·10/0.163 = 116.6 W of the air, over 2417.6 kJ a litre.
        expected=lambda: (_HEAT + _AREA * 10 / _I) * 3.6 / _latent(35.0),
        measured=lambda: engine.figures(_at(45.0, 10.0)).sweat_l_h,
        # The same arithmetic by another hand.
        tolerance=1e-9,
        sources=(_DRY, _NEED, _LATENT, _COTTLE),
        derived=True,
        setting=asdict(_at(45.0, 10.0)),
    ),
    Case(
        key="shut",
        unit="K/h",
        # 159 W for an hour into 75 kg of 2.98 kJ/(kg·K).
        expected=lambda: _HEAT * 3.6 / (_MASS * 2.98),
        measured=lambda: engine.figures(_at(35.0, 100.0)).warming_k_h,
        # The same arithmetic by another hand.
        tolerance=1e-9,
        sources=(_SHERWOOD, _VANOS, _COTTLE),
        derived=True,
        setting=asdict(_at(35.0, 100.0)),
    ),
)
