"""The warm front, checked: the fronts' speed against the energy-conserving
current's Froude number of one half, the page's front a minute after the gate
went up against that speed worked out from the air's densities, the dry
adiabatic lapse rate against the 9.8 °C/km of the literature, the cloud base
per kelvin against Espy's 125 m, and a cloud base against Lawrence's lifted
parcel, worked out step by step.

The functions the page calls through its port (``simulate/front.ts``):
``front_speed_m_s``, ``front_m``, ``dry_lapse_k_m`` and ``cloud_base_m``. The
expected values are worked out here from the sources' formulas and numbers,
the densities from the ideal gas law, the dew point from the Magnus formula
with Lawrence's coefficients, never from the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import warm_front as engine

_BENJAMIN = Source(
    cite="T. B. Benjamin, “Gravity currents and related phenomena”, J. Fluid Mech. 31, 209–248 (1968), abstract",
    url="https://doi.org/10.1017/S0022112068000133",
    quote="As usually understood, a gravity current consists of a wedge of heavy fluid (e.g. salt water, cold air) "
    "intruding into an expanse of lighter fluid (fresh water, warm air) … In § 2 the possible states of steady flow "
    "in the present category between fixed horizontal boundaries are examined on the assumption that the interface "
    "becomes horizontal far downstream. A certain range of flows appears to be possible when energy is dissipated; "
    "but in the absence of dissipation only one flow is possible, in which the asymptotic level of the interface is "
    "midway between the plane boundaries.",
)
_PRIEDE = Source(
    cite="G. Politis and J. Priede, “Lock-exchange problem for Boussinesq fluids revisited: exact shallow-water "
    "solution”, arXiv:2002.02699v2 (2022), §II and §VI (the velocity scale written out from its markup)",
    url="https://arxiv.org/abs/2002.02699",
    quote="The square brackets above denote the difference of the enclosed quantities between the bottom and top "
    "layers: [f] ≡ f+ − f−. … Henceforth, the curly brackets denote the sum of the enclosed quantities. … The "
    "problem is simplified further by using the total height H and the characteristic gravity wave speed "
    "C = √(2Hg[ρ]/{ρ}) as the length and velocity scales, and H/C as the time scale. … For the full-height lock "
    "exchange, which corresponds to the heavier fluid behind the lock gate occupying the whole channel, the solution "
    "does not depend on α and consists of a downstream gravity current and a symmetric upstream bore which span the "
    "upper and lower halves of the channel and propagate at the dimensionless speed (Froude number) equal to 1/2. "
    "This solution, which conserves not only the mass and impulse but also the circulation and energy",
)
_SHIN = Source(
    cite="J. O. Shin, S. B. Dalziel and P. F. Linden, “Gravity currents produced by lock exchange”, J. Fluid Mech. "
    "521, 1–34 (2004), abstract",
    url="https://doi.org/10.1017/S002211200400165X",
    quote="This paper describes new theory and experiments on gravity currents produced by lock exchange which "
    "suggest that dissipation is unimportant when the Reynolds number is sufficiently high. Although there is "
    "mixing, the amount of energy dissipated is small, reducing the current speed by a few percent from the "
    "energy-conserving value.",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, §Temperature and §Dry air (the formula written out from its markup)",
    url="https://en.wikipedia.org/wiki/Density_of_air#Dry_air",
    quote="Other things being equal (most notably the pressure and humidity), hotter air is less dense than cooler "
    "air and will thus rise while cooler air tends to fall due to buoyancy. … The density of dry air can be "
    "calculated using the ideal gas law, expressed as a function of temperature and pressure: ρ = p/(R_specific T)",
)
_LAPSE = Source(
    cite="Wikipedia, “Lapse rate”, §Dry adiabatic lapse rate and the table of §Moist adiabatic lapse rate (the "
    "formula written out from its markup)",
    url="https://en.wikipedia.org/wiki/Lapse_rate#Dry_adiabatic_lapse_rate",
    quote="Combining these two equations to eliminate the pressure, one arrives at the result for the dry adiabatic "
    "lapse rate (DALR), Γd = −dT/dz = g/cp = 9.8 °C/km … Earth's gravitational acceleration = 9.8067 m/s² … the "
    "specific heat of dry air at constant pressure, = 1003.5 J/kg·K",
)
_ESPY = Source(
    cite="Wikipedia, “Lifting condensation level”, §Approximate expressions for the LCL (the formula written out "
    "from its markup)",
    url="https://en.wikipedia.org/wiki/Lifting_condensation_level#Approximate_expressions_for_the_LCL",
    quote="In the Earth's atmosphere near the surface, the lapse rate for dry adiabatic lifting is about 9.8 K/km, "
    "and the lapse rate of the dew point is about 1.8 K/km (it varies from about 1.6-1.9 K/km). … Inverting this "
    "gives 0.125 km/K, or 125 m/K. Recognizing this, Espy pointed out that the LCL can be approximated as: "
    "h_LCL = (T − T_d)/(Γ_d − Γ_dew) = 125 (T − T_d) … This formula is accurate to within about 1% for the LCL "
    "height under normal atmospheric conditions, but requires knowing the dew-point temperature.",
)
_RULE = Source(
    cite="Wikipedia, “Lapse rate”, §Effect on weather",
    url="https://en.wikipedia.org/wiki/Lapse_rate#Effect_on_weather",
    quote="The difference between the dry adiabatic lapse rate and the rate at which the dew point drops is around "
    "8 °C per 1,000 m. Given a difference in temperature and dew point readings on the ground, one can easily find "
    "the LCL by multiplying the difference by 125 m/°C.",
)
_LAWRENCE = Source(
    cite="M. G. Lawrence, “The relationship between relative humidity and the dewpoint temperature in moist air”, "
    "Bull. Am. Meteorol. Soc. 86, 225–233 (2005), p. 230 and Table 3",
    url="https://doi.org/10.1175/BAMS-86-2-225",
    quote="the lifting condensation level zLCL, that is, the cumulus cloud-base height, is closely related to the "
    "dewpoint depression … TABLE 3. Lifting condensation levels (m) and relative differences (%) for moist air with "
    "a surface dry-bulb temperature of t = 15°C and pressure P = 1013 hPa. RH (%) Iterative* Eq. (22)** … 80.0 "
    "429.3 427.8 (-0.3) … * Iterative solution for a nonentraining parcel lifted from the starting conditions at "
    "the surface through a layer with an ambient lapse rate of Γa = 6.5°C km-1",
)
_MAGNUS = Source(
    cite="Wikipedia, “Dew point”, §Calculating the dew point (the formulas written out from their markup)",
    url="https://en.wikipedia.org/wiki/Dew_point#Calculating_the_dew_point",
    quote='A well-known empirical approximation used to calculate the dew point, Td, given just the actual ("dry '
    'bulb") air temperature, T (in degrees Celsius) and relative humidity (in percent), RH, is the Magnus formula: '
    "γ(T,RH) = ln(RH/100) + bT/(c + T); Td = cγ(T,RH)/(b − γ(T,RH)); where b = 17.625 and c = 243.04 °C.",
)

#: Dry air's specific gas constant, J/(kg·K) (Wikipedia, "Density of air"),
#: and a pressure, Pa: the densities' ratio does not depend on either.
_R_DRY = 287.0500676
_P_PA = 101325.0
#: Wikipedia's dry adiabatic lapse rate, K/km, to its two digits.
_DALR_K_KM = 9.8
#: Espy's cloud base per kelvin, m/K.
_ESPY_M_K = 125.0
#: Lawrence's parcel: 15 °C at 80 % relative humidity, its cloud base by
#: iteration, m; the Magnus coefficients.
_LAWRENCE_C, _LAWRENCE_RH, _LAWRENCE_M = 15.0, 80.0, 429.3
_MAGNUS_B, _MAGNUS_C = 17.625, 243.04
#: The page's minute after the gate went up, s; a spread of 4 K for Espy's rule.
_MINUTE_S = 60.0
_SPREAD_K = 4.0


def _density(celsius: float) -> float:
    """Dry air's density at the one pressure, ``ρ = p/(R·T)``, kg/m³."""
    return _P_PA / (_R_DRY * (celsius + 273.15))


def _wave_speed_m_s(front: engine.Front) -> float:
    """Politis and Priede's velocity scale ``C = √(2Hg[ρ]/{ρ})``: the
    densities' difference over their sum, from the ideal gas law."""
    cold, warm = _density(front.warm_c - front.contrast_k), _density(front.warm_c)
    return math.sqrt(2 * front.depth_m * G * (cold - warm) / (cold + warm))


def _magnus_dew_c(celsius: float, rh: float) -> float:
    """The dew point by the Magnus formula with Lawrence's coefficients."""
    gamma = math.log(rh / 100) + _MAGNUS_B * celsius / (_MAGNUS_C + celsius)
    return _MAGNUS_C * gamma / (_MAGNUS_B - gamma)


def _setting(**more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the weather's channel, the page's air,
    the gate down, and what the case adds."""
    out: dict[str, float | str] = {
        "depth_m": engine.WEATHER_M,
        "warm_c": engine.WARM_C,
        "contrast_k": engine.CONTRAST_K,
        "dew_c": engine.DEW_C,
        "time_s": 0.0,
    }
    out.update(more)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="froude",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.front_speed_m_s(engine.Front()) / _wave_speed_m_s(engine.Front()),
        # The densities' difference over their mean is ΔT/T̄ exactly at one
        # pressure: rounding only.
        tolerance=1e-12,
        sources=(_PRIEDE, _BENJAMIN, _DENSITY, _SHIN),
        setting=_setting(),
    ),
    Case(
        key="minute",
        unit="m",
        expected=lambda: 0.5 * _wave_speed_m_s(engine.Front()) * _MINUTE_S,
        measured=lambda: engine.front_m(engine.Front(), _MINUTE_S),
        tolerance=1e-12,
        sources=(_PRIEDE, _DENSITY),
        derived=True,
        setting=_setting(time_s=_MINUTE_S),
    ),
    Case(
        key="lapse",
        unit="K/km",
        expected=lambda: _DALR_K_KM,
        measured=lambda: engine.dry_lapse_k_m() * 1000,
        # Two digits: half a unit in the last is 0.51 %; g/c_p is 9.772.
        tolerance=5.1e-3,
        sources=(_LAPSE,),
        setting=_setting(),
    ),
    Case(
        key="espy",
        unit="m/K",
        expected=lambda: _ESPY_M_K,
        measured=lambda: engine.cloud_base_m(engine.WARM_C, engine.WARM_C - _SPREAD_K) / _SPREAD_K,
        # Three digits: half a unit in the last is 0.4 %; 1/(9.772 − 1.8) K/km
        # is 125.43 m/K.
        tolerance=4e-3,
        sources=(_ESPY, _RULE, _LAPSE),
        setting=_setting(dew_c=engine.WARM_C - _SPREAD_K),
    ),
    Case(
        key="lawrence",
        unit="m",
        expected=lambda: _LAWRENCE_M,
        measured=lambda: engine.cloud_base_m(_LAWRENCE_C, _magnus_dew_c(_LAWRENCE_C, _LAWRENCE_RH)),
        # Espy's rule "accurate to within about 1%" (Wikipedia).
        tolerance=1e-2,
        sources=(_LAWRENCE, _MAGNUS, _ESPY),
        setting=_setting(warm_c=_LAWRENCE_C, dew_c=_magnus_dew_c(_LAWRENCE_C, _LAWRENCE_RH)),
    ),
)
