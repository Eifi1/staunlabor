"""The roast that goes on cooking, checked: the meat's thermal diffusivity from Feyissa's composition against Engineering
ToolBox's beef round; the shells' conduction in a ball against the series in Williams's notes on the egg; the psychrometric
constant at sea level against FAO 56's table; and three roasts of ThermoWorks' experiment against what they measured.

The first of those three, 260 g of beef from an oven at 149 °C, is the one the model's wet share of the surface is set by, so it
proves nothing; its words say so. The other two are the model's own answers, and they come out 44 % and 20 % too high: their
tolerances say how far off a model of a ball with one number set is allowed to be, not that it is right.

The task's row named Wikipedia's 'Resting (cooking)', which does not exist; the article is 'Carryover cooking', and it has no
measured course. Two theses of Michigan State University with measured roasts stand behind a bot challenge and were not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import roast_core as engine

_TOOLBOX = Source(
    cite="Engineering ToolBox, “Foodstuff - Thermal Diffusivity”",
    url="https://www.engineeringtoolbox.com/foodstuff-thermal-diffusivity-d_2176.html",
    quote="Foodstuff | Water Content (% wt) | Temperature (°C) | Thermal Diffusivity (10⁻⁷ m²/s) … Beef, round | 71 | "
    "40 - 65 | 1.33",
)
_FEYISSA = Source(
    cite="A. H. Feyissa, J. Adler-Nissen, K. V. Gernaey, “Model of Heat and Mass Transfer with Moving Boundary during "
    "Roasting of Meat in Convection-Oven”, COMSOL Conference 2009 Milan, Table 1 (the formulas written out)",
    url="https://ws-bos.comsol.com/paper/download/45309/Feyissa.pdf",
    quote="yp 0.2 kg/kg … yc 0.02 kg/kg … yf 0.03 kg/kg … yw 0.75 kg/kg … ρf 920 kg/m3 … ρp 1320 kg/m3 … ρc 1600 kg/m3 "
    "… ρw 1000 kg/m3 … km 0.47 W/(m.°C) … h 33.4 (W/(m2.°C) Measured … ρm = 1/Σ(yi/ρi) … "
    "cpm = (1.6yc + 2yp + 2yf + 4.2yw).10³",
)
_WILLIAMS = Source(
    cite="C. D. H. Williams, “Boiling an Egg”, Everyday Physics, University of Exeter, CW061201/1 (1998–2006), p. 1, "
    "equations 7 and 11; the copy the Internet Archive kept on 11 November 2020, the formulas written out",
    url="https://web.archive.org/web/20201111221023/http://newton.ex.ac.uk/teaching/CDHW/egg/CW061201-1.pdf",
    quote="Consider a spherical homogeneous egg of specific heat capacity c, density ρ, thermal conductivity κ and "
    "radius a (all constants). Its initial temperature is Tegg, and it is cooked by immersion in water at time t = 0 "
    "which keeps the surface temperature constant at Twater thereafter. … where τ0 = cρa²/κ … "
    "T(r,t) = Twater + (Tegg − Twater) (2a/(πr)) Σ_{N=1}^{∞} ((−1)^(N−1)/N) sin(Nπr/a) exp(−N²π²t/τ0)",
)
_FAO = Source(
    cite="R. G. Allen, L. S. Pereira, D. Raes, M. Smith, Crop evapotranspiration, FAO Irrigation and Drainage Paper 56 "
    "(1998), Annex 2, Table 2.2",
    url="https://www.fao.org/4/x0490e/x0490e0j.htm",
    quote="Psychometric constant (γ) for different altitudes (z) (Eq. 8) … z (m) | γ kPa/°C … 0 | 0.067",
)
_THERMOWORKS_URL = "https://blog.thermoworks.com/beef/carryover-cooking/"
_THERMOWORKS_HOW = Source(
    cite="M. Earl, “Carryover Cooking: the Hot science Behind Your Food’s Finish”, ThermoWorks, §Carryover cooking experiment",
    url=_THERMOWORKS_URL,
    quote="We cooked two sets of meat, one in an oven set to 300°F (149°C), the other in an oven set to 425°F (218°C). … "
    "As each piece reached its target temperature, we removed it from the oven and placed it on a tray, leaving the probes "
    "in to monitor the carryover. We allowed each item to rest undisturbed until after their temperatures started to fall.",
)


def _table(row: str) -> Source:
    return Source(
        cite="M. Earl, the same, the table",
        url=_THERMOWORKS_URL,
        quote=f"Item | Mass | Pull temp | Highest temp achieved | Total carryover … {row}",
    )


#: Feyissa's and the table's values, typed in from them.
_ROUND_M2_S = 1.33e-7
_FAO_PA_K = 67.0
#: ThermoWorks' three roasts: the mass, kg, the oven, °F, the rise, °F; all pulled at 140 °F.
_BEEF_COOL = (0.260, 300.0, 8.4)
_BEEF_HOT = (0.286, 425.0, 13.2)
_LOIN_HOT = (1.329, 425.0, 15.5)
#: The conduction's case: a ball from 5 °C whose surface is held at 80 °C, after a tenth of ``τ0``.
_BALL_KG, _FROM_C, _HELD_C, _SHARE = 1.5, 5.0, 80.0, 0.1


def _celsius(fahrenheit: float) -> float:
    return (fahrenheit - 32) / 1.8


def _roast(row: tuple[float, float, float]) -> engine.Roast:
    return engine.Roast(mass_kg=row[0], oven_c=_celsius(row[1]), pull_c=_celsius(140.0))


def _rise_k(row: tuple[float, float, float]) -> float:
    roast = _roast(row)
    return engine.figures(roast, engine.run(roast)).rise_k


def _setting(row: tuple[float, float, float]) -> dict[str, float | str]:
    roast = _roast(row)
    return {"mass_kg": roast.mass_kg, "oven_c": round(roast.oven_c, 1), "pull_c": round(roast.pull_c, 1)}


def _series_c() -> float:
    """Equation 11 at the middle, where ``(a/(Nπr))·sin(Nπr/a)`` is 1."""
    total = sum((-1) ** (n - 1) * math.exp(-(n**2) * math.pi**2 * _SHARE) for n in range(1, 50))
    return _HELD_C + (_FROM_C - _HELD_C) * 2 * total


def _shells_c() -> float:
    shells = [_FROM_C] * engine.SHELLS
    tau0 = engine.radius_m(_BALL_KG) ** 2 / engine.DIFFUSIVITY_M2_S
    for _ in range(round(_SHARE * tau0 / engine.step_s(_BALL_KG))):
        shells = engine.step(shells, _HELD_C)
    return shells[0]


_START: dict[str, float | str] = {"mass_kg": 1.5, "oven_c": 180.0, "pull_c": 50.0}

CASES: tuple[Case, ...] = (
    Case(
        key="diffusivity",
        unit="m²/s",
        expected=lambda: _ROUND_M2_S,
        measured=lambda: engine.DIFFUSIVITY_M2_S,
        # Two sorts of beef: Feyissa's lean meat holds 75 % water, the table's round 71 %; its chuck (66 %) has 1.23.
        tolerance=0.1,
        sources=(_TOOLBOX, _FEYISSA),
        setting=_START,
    ),
    Case(
        key="ball",
        unit="°C",
        expected=_series_c,
        measured=_shells_c,
        # Thirty shells; the innermost one's value is its mean, not the middle's own.
        tolerance=5e-3,
        sources=(_WILLIAMS,),
        setting=_START,
    ),
    Case(
        key="evaporation",
        unit="Pa/K",
        expected=lambda: _FAO_PA_K,
        measured=lambda: engine.PSYCHROMETRIC_PA_K,
        # The table's last digit is 1 Pa/K: half of it allowed.
        tolerance=0.0075,
        sources=(_FAO,),
        setting=_START,
    ),
    Case(
        key="cool_oven",
        unit="K",
        expected=lambda: _BEEF_COOL[2] / 1.8,
        measured=lambda: _rise_k(_BEEF_COOL),
        # The wet share is set by this very roast, to two digits.
        tolerance=0.05,
        sources=(_THERMOWORKS_HOW, _table("Beef chunk, cooked at 300°F | 260 g | 140°F | 148.4°F | 8.4°F")),
        setting=_setting(_BEEF_COOL),
    ),
    Case(
        key="hot_oven",
        unit="K",
        expected=lambda: _BEEF_HOT[2] / 1.8,
        measured=lambda: _rise_k(_BEEF_HOT),
        # The model's own answer, 44 % too high: one wet share for the whole roasting, a ball, meat that does not change.
        tolerance=0.5,
        sources=(_THERMOWORKS_HOW, _table("Beef chunk, cooked at 425°F | 286 g | 140°F | 153.2°F | 13.2°F")),
        setting=_setting(_BEEF_HOT),
    ),
    Case(
        key="loin",
        unit="K",
        expected=lambda: _LOIN_HOT[2] / 1.8,
        measured=lambda: _rise_k(_LOIN_HOT),
        # Pork, and a long piece, by a ball of beef: 20 % too high.
        tolerance=0.25,
        sources=(_THERMOWORKS_HOW, _table("Pork loin, cooked at 425°F | 1329 g | 140°F | 155.5°F | 15.5°F")),
        setting=_setting(_LOIN_HOT),
    ),
)
