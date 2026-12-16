"""The drinking bird, checked: the wet-bulb temperature against Stull's fit and
his worked example, dichloromethane's vapour pressure against the value
Wikipedia gives, the column the coldest head holds and the Carnot limit between
the air and the wet bulb, both worked out again from the sources' equations, and
the heat a dip takes and the interval between dips against what Güémez,
Valiente, Fiolhais and Fiolhais measured on their bird.

The functions the page calls through its port (``simulate/bird.ts``):
``wet_bulb_c``, ``vapour_pa`` and ``figures``. The expected values are worked
out here from the sources' formulas and constants, typed in, or are the
sources' measured numbers, never the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import drinking_bird as engine

_PM = "https://www.eoas.ubc.ca/books/Practical_Meteorology/prmet/Ch04-Moist.pdf"
_GUEMEZ = (
    "J. Güémez, R. Valiente, C. Fiolhais and M. Fiolhais, “Experiments with the drinking bird”, Am. J. Phys. 71, "
    "1257–1263 (2003)"
)
_GUEMEZ_DOI = "https://doi.org/10.1119/1.1603272"
_MANUSCRIPT = "quoted from the authors' manuscript in the Universidade de Coimbra's repository, hdl 10316/12328"

_STULL_FIT = Source(
    cite="R. Stull, Practical Meteorology: An Algebra-based Survey of Atmospheric Science (University of British "
    "Columbia, 2015), ch. 4 “Water Vapor”, eq. (4.19) and its sample application, p. 95",
    url=_PM,
    quote="The empirical approximation for Tw (in °C) at sea level is a function of air temperature T (in °C) and "
    "relative humidity RH% (e.g., using 65.8 to represent 65.8%): Tw ≈ T·atan[0.151977(RH% + 8.313659)^1/2] "
    "+ atan(T + RH%) − atan(RH% − 1.676331) + 0.00391838·(RH%)^3/2·atan(0.023101·RH%) − 4.686035 (4.19) "
    "where the arctangent (atan) function returns values in radians. … Given: T = 20°C, RH% = 50 … Tw = 13.7 °C",
)
_STULL_2011 = Source(
    cite="R. Stull, “Wet-Bulb Temperature from Relative Humidity and Air Temperature”, J. Appl. Meteorol. "
    "Climatol. 50, 2267–2269 (2011), abstract",
    url="https://doi.org/10.1175/JAMC-D-11-0143.1",
    quote="An equation is presented for wet-bulb temperature as a function of air temperature and relative "
    "humidity at standard sea level pressure. It was found as an empirical fit using gene-expression programming. "
    "… Over the valid range, errors in wet-bulb temperature range from −1° to +0.65°C, with mean absolute error "
    "of less than 0.3°C.",
)
_STULL_PSYCHRO = Source(
    cite="R. Stull, Practical Meteorology (2015), ch. 4, Tables 4-2a to 4-2c: eqs. (4.4), (4.14a), (4.17), (4.18), "
    "and p. 94",
    url=_PM,
    quote="Relationship to Vapor Pressure: r = ε·e/(P − e) (4.4) … RH = e/es (4.14a) … Wet-bulb Temperature … "
    "Cp·(T − Tw) = − Lv·(r − rw) (4.17) r = rw − β·(T − Tw) (4.18a) where rw = ε/[b·P·exp(−c·Tw(°C)/(Tw(°C) + "
    "α)) − 1] (4.18b) … If Saturated: … Tw = T, for T = dry-bulb temperature … ε = 622 g kg–1, b = 1.631 kPa–1, "
    "c = 17.67, α = 243.5°C, β = 0.40224 (g kg–1)/°C. … I assumed a standard sea-level pressure of P = 101.325 kPa "
    "for the figures here.",
)
_ANTOINE = Source(
    cite="NIST Chemistry WebBook, SRD 69, methylene chloride (dichloromethane), phase change data: Antoine "
    "equation parameters",
    url="https://webbook.nist.gov/cgi/cbook.cgi?ID=C75092&Mask=4&Type=ANTOINE&Plot=on",
    quote="log10(P) = A − (B / (T + C)) P = vapor pressure (bar) T = temperature (K) Temperature (K) | A | B | C | "
    "Reference | Comment … 233. to 313. | 4.53691 | 1327.016 | -20.474 | Ganeff and Jungers, 1948 | Coefficents "
    "calculated by NIST from author's data.",
)
_DCM = Source(
    cite="Wikipedia, “Dichloromethane”, infobox",
    url="https://en.wikipedia.org/wiki/Dichloromethane",
    quote="Boiling point 39.6 °C (103.3 °F; 312.8 K) … Vapor pressure 0.13 kPa (−70.5 °C) 2 kPa (−40 °C) "
    "19.3 kPa (0 °C) 57.3 kPa (25 °C) 79.99 kPa (35 °C)",
)
_CARNOT = Source(
    cite="Wikipedia, “Carnot cycle”, §Efficiency",
    url="https://en.wikipedia.org/wiki/Carnot_cycle#Efficiency",
    quote="The efficiency η is defined to be: η = W/Q_H = (Q_H − Q_C)/Q_H = 1 − T_C/T_H where … T_C is the "
    "absolute temperature of the cold reservoir, and T_H is the absolute temperature of the hot reservoir.",
)
_BIRD_CARNOT = Source(
    cite="Wikipedia, “Drinking bird”, §Physical and chemical principles",
    url="https://en.wikipedia.org/wiki/Drinking_bird",
    quote="By considering the difference between the wet and dry bulb temperatures, it is possible to develop a "
    "mathematical expression to calculate the maximum work that can be produced from a given amount of water "
    '"drunk". Such analysis is based on the definition of the Carnot heat engine efficiency and the psychrometric '
    "concepts.",
)
_COLUMN = Source(
    cite=f"{_GUEMEZ}, §2, eqs. (4)–(5), and Table 2 ({_MANUSCRIPT})",
    url=_GUEMEZ_DOI,
    quote="At any time, the pressure difference between head and body (a negative quantity) is given by −ρI g z, "
    "where ρI is the internal liquid density and z is the height of the level of the internal liquid in the tube "
    "with respect to its surface level in the body. … CH2Cl2 density ρI = 1.336 g cm−3",
)
_CYCLE = Source(
    cite=f"{_GUEMEZ}, §2 and Table 2 ({_MANUSCRIPT})",
    url=_GUEMEZ_DOI,
    quote="We observed that the period, excluding the short time taken by the dip, is the time needed for the "
    "internal liquid to reach the top of the tube and fill approximately half of the head: zmax ≈ L + dHi/2. We "
    "also observed that, after a dip, the internal liquid does not completely return to the body, the tube being "
    "half filled when a new cycle starts: Δz0 = L/2. … tube length L = 6.68 cm … head internal diameter "
    "dHi = 1.41 cm",
)
_HEAT = Source(
    cite=f"{_GUEMEZ}, §2, eq. (1), Table 1 ({_MANUSCRIPT})",
    url=_GUEMEZ_DOI,
    quote="C ΔT = −ΔmE ΔhEv, (1) where C is some effective heat capacity of the head, which is a characteristic of "
    "a given bird … H2O (H = 50%) | 2257.104 | 0 | −0.644 | 9 ± 0.5 | −1.30 ± 0.07 … 45 | −0.541 | 10 ± 0.5 | "
    "−1.22 ± 0.06 … On the other hand, for water CΔT ≈ −1.26 J, so that C = 4.75 J °C−1, a value we are going to "
    "use in Sec. 4.",
)
_FICK = Source(
    cite=f"{_GUEMEZ}, §3, eqs. (8)–(9), and note 5 ({_MANUSCRIPT})",
    url=_GUEMEZ_DOI,
    quote="According to Fick's law, the evaporation rate of water is given by [9, 10] ṁE = −η0 (100 − H) (8) where "
    "η0 > 0 is a diffusion coefficient depending on the substance and on the evaporation area and "
    "H = 100 PE/PEv(TR) is the relative humidity. … However, due to the motion of the bird, this equation is not "
    "exactly observed. … The time interval between consecutive dips experimentally measured should be corrected "
    "for the time elapsed while the bird is at rest in the horizontal position (approximately 1 s) in order to be "
    "compared with Eq. (6).",
)
_PERIOD = Source(
    cite=f"{_GUEMEZ}, §§3–4 and Fig. 4 ({_MANUSCRIPT})",
    url=_GUEMEZ_DOI,
    quote="Up to ln(100 − H) = 3.2, i.e. approximately 75% relative humidity, the linear fit to the data leads to "
    "β = 1.82 and ln κ = 9.44. We interpret this power law as due to forced air convection. … The period is 19.0 s, "
    "in agreement with the experimental value 19.5 ± 0.5 s obtained from the data fit in Fig. 4.",
)

#: Stull's psychrometric constants, typed in: sea level, kPa; ε, g/kg; b, 1/kPa;
#: c; α, °C; β, (g/kg)/K.
_P = 101.325
_EPSILON = 622.0
_B = 1.631
_C = 17.67
_ALPHA = 243.5
_BETA = 0.40224
#: NIST's Antoine constants for dichloromethane, bar and K.
_A, _AB, _AC = 4.53691, 1327.016, -20.474
#: Güémez et al.'s bird: the liquid's density, kg/m³.
_RHO = 1336.0

#: Stull's worked example; Wikipedia's vapour pressure; the page's air; the
#: humidity of Güémez et al.'s simulated and measured period, and that period;
#: their heat a dip.
_EXAMPLE = (20.0, 50.0)
_EXAMPLE_C = 13.7
_DCM_C = 25.0
_DCM_PA = 57.3e3
_AIR = (22.5, 50.0)
_HUMID_PCT = 65.0
_PERIOD_S = 19.5
_HEAT_J = 1.26


def _stull_fit_c(t: float, rh: float) -> float:
    """Stull's eq. (4.19), arctangents in radians."""
    return (
        t * math.atan(0.151977 * (rh + 8.313659) ** 0.5)
        + math.atan(t + rh)
        - math.atan(rh - 1.676331)
        + 0.00391838 * rh**1.5 * math.atan(0.023101 * rh)
        - 4.686035
    )


def _mixing(e_kpa: float) -> float:
    return _EPSILON * e_kpa / (_P - e_kpa)


def _psychro_c(t: float, rh: float) -> float:
    """Stull's eqs. (4.4), (4.14a), (4.18): the wet bulb's ``rw − β·(T − Tw)``
    is the air's ``r``, ``e = RH·es(T)``, ``es`` the saturated air's vapour
    pressure that (4.18b) writes in; found by halving 80 times."""

    def es(c: float) -> float:
        return math.exp(_C * c / (c + _ALPHA)) / _B

    r = _mixing(rh / 100 * es(t))
    return bisect(lambda tw: _mixing(es(tw)) - _BETA * (t - tw) < r, t - 50.0, t, 80)


def _antoine_pa(c: float) -> float:
    return 1e5 * 10 ** (_A - _AB / (c + 273.15 + _AC))


def _column_hand() -> float:
    """The coldest head, at the wet bulb, against the body at the air's
    temperature: the pressure difference over ρ·g."""
    t, rh = _AIR
    return (_antoine_pa(t) - _antoine_pa(_psychro_c(t, rh))) / (_RHO * G)


def _carnot_hand() -> float:
    """1 − T_C/T_H, the wet bulb the cold side and the air the warm, in kelvin."""
    t, rh = _AIR
    return 1 - (_psychro_c(t, rh) + 273.15) / (t + 273.15)


def _interval_page() -> float:
    interval = engine.figures(engine.Air(_AIR[0], _HUMID_PCT)).interval_s
    if interval is None:
        raise ValueError("the bird stands still at 65 %")
    return interval


def _setting(air_c: float, humidity_pct: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the air's temperature and humidity."""
    return {"air_c": air_c, "humidity_pct": humidity_pct}


CASES: tuple[Case, ...] = (
    Case(
        key="wet_bulb",
        unit="°C",
        expected=lambda: _stull_fit_c(*_EXAMPLE),
        measured=lambda: engine.wet_bulb_c(engine.Air(*_EXAMPLE)),
        # Stull's mean absolute error, 0.3 °C, of the 13.7 °C.
        tolerance=0.022,
        sources=(_STULL_FIT, _STULL_2011, _STULL_PSYCHRO),
        setting=_setting(*_EXAMPLE),
    ),
    Case(
        key="vapour",
        unit="Pa",
        expected=lambda: _DCM_PA,
        measured=lambda: engine.vapour_pa(_DCM_C),
        # Three digits: half a unit in the last is 0.09 %.
        tolerance=1e-3,
        sources=(_ANTOINE, _DCM),
        setting=_setting(_DCM_C, _AIR[1]),
    ),
    Case(
        key="column",
        unit="m",
        expected=_column_hand,
        measured=lambda: engine.figures(engine.Air(*_AIR)).most_m,
        # The same equations, halved to the last digit: rounding only.
        tolerance=1e-9,
        sources=(_STULL_PSYCHRO, _ANTOINE, _COLUMN),
        derived=True,
        setting=_setting(*_AIR),
    ),
    Case(
        key="carnot",
        unit="",
        expected=_carnot_hand,
        measured=lambda: engine.figures(engine.Air(*_AIR)).carnot,
        tolerance=1e-9,
        sources=(_CARNOT, _BIRD_CARNOT, _STULL_PSYCHRO),
        setting=_setting(*_AIR),
    ),
    Case(
        key="heat",
        unit="J",
        expected=lambda: _HEAT_J,
        measured=lambda: engine.figures(engine.Air(*_AIR)).heat_j,
        # Their two rows for water, 1.30 ± 0.07 and 1.22 ± 0.06 J, reach 8 %
        # either side of the 1.26 J.
        tolerance=0.08,
        sources=(_HEAT, _CYCLE, _ANTOINE),
        setting=_setting(*_AIR),
    ),
    Case(
        key="interval",
        unit="s",
        expected=lambda: _PERIOD_S,
        measured=_interval_page,
        # The forced convection the model leaves out: their interval grows
        # about twofold from 50 to 65 %, Fick's 1.42-fold.
        tolerance=0.35,
        sources=(_PERIOD, _FICK, _HEAT),
        setting=_setting(_AIR[0], _HUMID_PCT),
    ),
)
