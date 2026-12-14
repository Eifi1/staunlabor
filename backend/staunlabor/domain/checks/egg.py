"""The breakfast egg, checked: Williams's egg formula for his medium egg, the
centre's temperature against his series, his time scale for the white, the
boiling point at the Jungfraujoch against the barometric formula and
Antoine's equation, the boiling point at 10 000 ft against NOAA's table, and
the hard egg against the series' first term where Williams says it holds.

The functions the page calls through its port (``simulate/egg.ts``):
``formula_s``, ``temperature_c``, ``time_constant_s``, ``boiling_c`` and
``reach_s``. The expected values are worked out here from the sources'
formulas and numbers (Williams's ``c``, ``ρ`` and ``κ`` typed in from his
table), the series summed term by term off the centre as Williams writes it,
never from the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import boiled_egg as engine

_WILLIAMS_PAGE = Source(
    cite="C. D. H. Williams, “The science of boiling an egg”, University of Exeter, §A Formula for Soft-Boiling Eggs "
    "and §The result (the formula's own words are its picture's text)",
    url="https://www.exeter.ac.uk/research-centres/theoretical-physics/boiling-an-egg/",
    quote="the egg will be treated as a spherical homogeneous object of mass M and initial temperature T_egg. If the "
    "egg is placed straight into a pan of boiling water at T_water, it will be ready when the temperature at the "
    "boundary of the yolk has risen to T_yolk~63°C. … Cooking time t_cooked equals M to the two-thirds times c times "
    "rho to the one-third, divided by K pi squared times (4 pi over 3) to the two-thirds, all multiplied by the "
    "natural log of 0.76 times (T_egg minus T_water) over (T_yolk minus T_water). … According to this formula, a "
    "medium egg (M~57 g) straight from the fridge (T_egg=4°C) takes four and a half minutes to cook",
)
_NOTES = (
    "C. D. H. Williams, “Boiling an Egg”, Everyday Physics, University of Exeter, CW061201/1 (1998–2006); the "
    "copy the Internet Archive kept on 11 November 2020, the formulas written out"
)
_NOTES_URL = "https://web.archive.org/web/20201111221023/http://newton.ex.ac.uk/teaching/CDHW/egg/CW061201-1.pdf"
_WILLIAMS_SERIES = Source(
    cite=f"{_NOTES}, p. 1, equations 7 and 11",
    url=_NOTES_URL,
    quote="Consider a spherical homogeneous egg of specific heat capacity c, density ρ, thermal conductivity κ and "
    "radius a (all constants). Its initial temperature is Tegg, and it is cooked by immersion in water at time t = 0 "
    "which keeps the surface temperature constant at Twater thereafter. … where τ0 = cρa²/κ … "
    "T(r,t) = Twater + (Tegg − Twater) (2a/(πr)) Σ_{N=1}^{∞} ((−1)^(N−1)/N) sin(Nπr/a) exp(−N²π²t/τ0)",
)
_WILLIAMS_FIRST = Source(
    cite=f"{_NOTES}, p. 2, equation 13",
    url=_NOTES_URL,
    quote="Terms in equation 11 with N > 1 decay rapidly so when t > 0.1τ0 "
    "T(r,t) ≈ Twater + (Tegg − Twater) (2a/(πr)) sin(πr/a) exp(−π²t/τ0)",
)
_WILLIAMS_YOLK = Source(
    cite=f"{_NOTES}, p. 2, equations 14 to 16",
    url=_NOTES_URL,
    quote="We consider the egg to be ‘cooked’ when the yolk–white boundary is at temperature Tyolk. As the yolk "
    "comprises 33% of the egg this means that Tyolk = T(0.69a, tcooked) … tcooked = βM^(2/3) loge[0.76 × "
    "(Tegg − Twater)/(Tyolk − Twater)] where β = cρ^(1/3)/(κπ²(4π/3)^(2/3))",
)
_WILLIAMS_TABLE = Source(
    cite=f"{_NOTES}, p. 2, the table",
    url=_NOTES_URL,
    quote="Approximate values (derived from S. L. Polley, O. P. Snyder and P. Kotnour, Food Technol. 34(11) (1980) "
    "76-94.) for the thermal properties needed to calculate β are: … White 3.7 J g−1 K−1 5.4 ×10−3 W cm−1 K−1 "
    "1.038 g cm−3 27 (s g−2/3)",
)
_YOLK_SETS = Source(
    cite="Wikipedia, “Boiled egg”, §Scientific background",
    url="https://en.wikipedia.org/wiki/Boiled_egg#Scientific_background",
    quote="Coagulation (denaturing) of egg white proteins begins in the 55–60 °C (131–140 °F) temperature range, and "
    "egg yolks thicken at the slightly higher temperature of 65 °C (149 °F), solidifying at 70 °C (158 °F).",
)
_BAROMETRIC = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations (the formulas written out from their markup)",
    url="https://en.wikipedia.org/wiki/Barometric_formula#Model_equations",
    quote="The first equation is applicable to the atmospheric layers in which the temperature is assumed to vary "
    "with altitude at a non-zero temperature gradient of L_{M,b}: r = g0′M0/(R*L_{M,b}), "
    "P = P_b (T_{M,b}/(T_{M,b} + L_{M,b}(H − H_b)))^r … R* = universal gas constant, taken to be 8.31432×10³ "
    "J/(kmol·K) … M0 = mean molar mass of air at sea level = 28.9644 kg/kmol … g0′ = the gravitational acceleration "
    "in units of geopotential height = 9.80665 m/s² … 0 | 0 | 0 | 101 325 | 29.9213 | 288.15 | -6.5",
)
_ANTOINE = Source(
    cite="Wikipedia, “Antoine equation”, §Example parameters (the formulas written out from their markup)",
    url="https://en.wikipedia.org/wiki/Antoine_equation#Example_parameters",
    quote="log10 p = A − B/(C + T) … T = B/(A − log10 p) − C … Parameterisation for T in °C and P in mmHg … Water | "
    "8.07131 | 1730.63 | 233.426 | −20 | 100 … (760 mmHg = 101.325 kPa = 1.000 atm = normal pressure).",
)
_STATION = Source(
    cite="Wikipedia, “Jungfraujoch railway station”, introduction",
    url="https://en.wikipedia.org/wiki/Jungfraujoch_railway_station",
    quote="At 3,454 metres (11,332 ft) above sea level, it is the terminus of the Jungfrau Railway and the highest "
    "railway station in Switzerland and Europe.",
)
_NOAA = Source(
    cite="Wikipedia, “High-altitude cooking”, §Boiling point of pure water at elevated altitudes",
    url="https://en.wikipedia.org/wiki/High-altitude_cooking#Boiling_point_of_pure_water_at_elevated_altitudes",
    quote="Based on standard sea-level atmospheric pressure (courtesy, NOAA): … Altitude, ft (m) | Boiling point of "
    "water, °F (°C) … 10,000 (3,048 m) | 193.6°F (89.8°C)",
)

#: Williams's table, the white's, typed in from it: J/(g·K), W/(cm·K), g/cm³;
#: and his β for it, s/g^(2/3).
_C, _KAPPA, _RHO = 3.7, 5.4e-3, 1.038
_BETA_TABLE = 27.0
#: His medium egg: 57 g, from a fridge at 4 °C, into water at 100 °C; soft at
#: 63 °C at the yolk's edge, 0.69 of the radius for a yolk of 33 %.
_MASS_G, _FRIDGE_C, _WATER_C, _SOFT_C = 57.0, 4.0, 100.0, 63.0
#: Hard: the centre at 70 °C, where yolk solidifies.
_HARD_C = 70.0
#: Ten minutes in, for the centre's temperature.
_TEN_MIN_S = 600.0
#: A clock past the hard egg's twelve and a half minutes, for "Set it up".
_PAST_HARD_S = 800.0
#: The Jungfraujoch's station; NOAA's 10 000 ft and its 89.8 °C.
_STATION_M = 3454.0
_NOAA_M, _NOAA_C = 3048.0, 89.8


def _radius_cm(mass_g: float) -> float:
    """The sphere of the egg's mass: ``(4/3)πa³ρ = M``."""
    return (3 * mass_g / (4 * math.pi * _RHO)) ** (1 / 3)


def _tau0_s(mass_g: float) -> float:
    """Williams's ``τ0 = cρa²/κ``, s."""
    return _C * _RHO * _radius_cm(mass_g) ** 2 / _KAPPA


def _beta() -> float:
    """``β = cρ^(1/3)/(κπ²(4π/3)^(2/3))``, s/g^(2/3)."""
    return _C * _RHO ** (1 / 3) / (_KAPPA * math.pi**2 * (4 * math.pi / 3) ** (2 / 3))


def _williams_s() -> float:
    """Equations 15 and 16: ``t = βM^(2/3)·ln(0.76·(Tegg − Twater)/(Tyolk − Twater))``."""
    ratio = (_FRIDGE_C - _WATER_C) / (_SOFT_C - _WATER_C)
    return _beta() * _MASS_G ** (2 / 3) * math.log(0.76 * ratio)


def _series_c(r_share: float, t_s: float) -> float:
    """Equation 11 at ``r = r_share·a``, its first two hundred terms."""
    tau0 = _tau0_s(_MASS_G)
    total = sum(
        (-1) ** (n - 1) / n * math.sin(n * math.pi * r_share) * math.exp(-(n**2) * math.pi**2 * t_s / tau0)
        for n in range(1, 201)
    )
    return _WATER_C + (_FRIDGE_C - _WATER_C) * 2 / (math.pi * r_share) * total


def _hard_first_term_s() -> float:
    """Equation 13 at the centre (``sin(πr/a)·a/(πr)`` → 1) solved for the
    time: ``t = (τ0/π²)·ln(2·(Tegg − Twater)/(T − Twater))``."""
    ratio = (_FRIDGE_C - _WATER_C) / (_HARD_C - _WATER_C)
    return _tau0_s(_MASS_G) / math.pi**2 * math.log(2 * ratio)


def _pressure_pa(height_m: float) -> float:
    """The barometric formula's first layer, the U.S. Standard Atmosphere's
    numbers: ``P = P_b·(T_b/(T_b + L_b·H))^r``, ``r = g0′M0/(R*·L_b)``."""
    r = 9.80665 * 28.9644 / (8.31432e3 * -0.0065)
    return 101325.0 * (288.15 / (288.15 - 0.0065 * height_m)) ** r


def _boiling_c(height_m: float) -> float:
    """Antoine's equation for water solved for ``T`` at the air's pressure in
    mmHg (760 mmHg = 101.325 kPa)."""
    mmhg = _pressure_pa(height_m) * 760 / 101325.0
    return 1730.63 / (8.07131 - math.log10(mmhg)) - 233.426


def _williams_egg() -> engine.Cooking:
    return engine.Cooking(mass_g=_MASS_G, start_c=_FRIDGE_C, water_c=_WATER_C)


def _setting(**more: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Williams's medium egg from the fridge
    at sea level, where the water boils at 100.0 °C (Antoine's 99.997), the
    wish, and what the case adds."""
    return {"mass_g": _MASS_G, "start_c": _FRIDGE_C, "altitude_m": 0.0, "wish": "soft", **more}


CASES: tuple[Case, ...] = (
    Case(
        key="formula",
        unit="s",
        expected=_williams_s,
        measured=lambda: engine.formula_s(_williams_egg(), engine.YOLK_EDGE, _SOFT_C),
        # Williams rounds the first term's factor at 0.69 of the radius to
        # 0.76; for a yolk of 33 % it is 0.7602, 5·10⁻⁴ further in the time.
        tolerance=1e-3,
        sources=(_WILLIAMS_PAGE, _WILLIAMS_YOLK, _WILLIAMS_TABLE),
        setting=_setting(),
    ),
    Case(
        key="centre",
        unit="°C",
        expected=lambda: _series_c(1e-6, _TEN_MIN_S),
        measured=lambda: engine.temperature_c(_williams_egg(), 0.0, _TEN_MIN_S),
        # Off the centre by a millionth of the radius, the series' first term
        # is lower by a part in 10¹²; the later terms are spent by ten minutes.
        tolerance=1e-9,
        sources=(_WILLIAMS_SERIES, _WILLIAMS_TABLE),
        setting=_setting(wish="hard", time_s=_TEN_MIN_S),
    ),
    Case(
        key="scale",
        unit="s/g^(2/3)",
        expected=lambda: _BETA_TABLE,
        measured=lambda: engine.time_constant_s(_MASS_G) / _MASS_G ** (2 / 3),
        # The table gives β in whole seconds: half of one allowed, 0.019;
        # 27.05 is printed as 27.
        tolerance=0.02,
        sources=(_WILLIAMS_TABLE, _WILLIAMS_YOLK),
        setting=_setting(),
    ),
    Case(
        key="jungfraujoch",
        unit="°C",
        expected=lambda: _boiling_c(_STATION_M),
        measured=lambda: engine.boiling_c(_STATION_M),
        tolerance=1e-12,
        sources=(_BAROMETRIC, _ANTOINE, _STATION),
        derived=True,
        setting=_setting(altitude_m=_STATION_M),
    ),
    Case(
        key="noaa",
        unit="°C",
        expected=lambda: _NOAA_C,
        measured=lambda: engine.boiling_c(_NOAA_M),
        # NOAA's table to a tenth of a degree; the standard atmosphere with
        # Antoine's equation says 89.87 °C, 8·10⁻⁴ above it.
        tolerance=1e-3,
        sources=(_NOAA,),
        setting=_setting(altitude_m=_NOAA_M),
    ),
    Case(
        key="hard",
        unit="s",
        expected=_hard_first_term_s,
        measured=lambda: engine.reach_s(_williams_egg(), 0.0, _HARD_C),
        # The hard egg is done at 0.19 τ0, past Williams's 0.1 τ0: the terms
        # after the first move the time by 2·10⁻³.
        tolerance=5e-3,
        sources=(_WILLIAMS_FIRST, _WILLIAMS_SERIES, _YOLK_SETS),
        derived=True,
        # The clock past the hard egg's time, so the page stops it there.
        setting=_setting(wish="hard", time_s=_PAST_HARD_S),
    ),
)
