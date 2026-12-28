"""The lamp in which wax rises and sinks, checked: the temperature at which its wax weighs as much as the water against the one the lamp's patent
names; the expansion of its water against a table; the heavy liquid against Wikipedia; and, derived, that same temperature and the wax's
lightness at the foot worked out by hand from the National Institute of Standards and Technology's water, and one round of the middle ball
stepped once more by another method.

The sources were read on 2026-12-28. Of B. Gyüre and I. M. Jánosi's "Basics of lava-lamp convection" (Phys. Rev. E 80, 046307, 2009) only the
abstract was read; its lamp is salt water and silicone oil, so its times are no check here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lava_lamp as engine

_PATENT = Source(
    cite="D. G. Smith, “Display devices”, US patent 3 387 396 (1968), description",
    url="https://patents.google.com/patent/US3387396A/en",
    quote="Preferably, the said one liquid is such that the display properties of the device are attained at about 45-50. C.",
)
_TABLE = Source(
    cite="Table A–3, “Properties of saturated water” (Çengel and Cimbala, Fluid Mechanics, 3rd ed.), J. M. Cimbala's course pages, Penn "
    "State University",
    url="https://www.me.psu.edu/cimbala/me405/Links/Table_A_3_CC_Saturated_Water.pdf",
    quote="Temp. T, °C; … Volume Expansion Coefficient β, 1/K … 50: 0.451 × 10⁻³",
)
_LAMP = Source(
    cite="Wikipedia, “Lava lamp”, §Operation",
    url="https://en.wikipedia.org/wiki/Lava_lamp#Operation",
    quote="Carbon tetrachloride is about 60% denser than water (also nonflammable and miscible with wax) and can be added to increase the "
    "wax density at room temperature.",
)
_NIST = Source(
    cite="NIST Chemistry WebBook, “Thermophysical Properties of Fluid Systems”: water at 1 atm, density in kg/m³",
    url="https://webbook.nist.gov/cgi/fluid.cgi?Action=Data&Wide=on&ID=C7732185&Type=IsoBar&Digits=8&P=1&THigh=70&TLow=30&TInc=5&RefState=DEF"
    "&TUnit=C&PUnit=atm&DUnit=kg%2Fm3&HUnit=kJ%2Fkg&WUnit=m%2Fs&VisUnit=uPa*s&STUnit=N%2Fm",
    quote="45.000000: 990.21290 … 50.000000: 988.03505 … 55.000000: 985.69309",
)
_WAX = Source(
    cite="M. Faden and others, “Review of Thermophysical Property Data of Octadecane for Phase-Change Studies”, Materials 12 (2019) 2974, table 6",
    url="https://doi.org/10.3390/ma12182974",
    quote="Liquid State (301.13 K–341.13 K) … Density in kg/m³: 979.826 − 0.674 · T",
)
_HEAVY = Source(
    cite="International Chemical Safety Card 0024, “Carbon tetrachloride”, ILO and WHO",
    url="https://www.ilo.org/dyn/icsc/showcard.display?p_card_id=0024",
    quote="Relative density (water = 1): 1.59 (20°C)",
)
_GROWS = Source(
    cite="The Engineering ToolBox, “Liquids – Volumetric Expansion Coefficients”",
    url="https://www.engineeringtoolbox.com/cubical-expansion-coefficients-d_1262.html",
    quote="Volumetric Coefficient of Expansion (1/K, 1/°C) … Carbon tetrachloride 0.00122",
)
_FILM = Source(
    cite="Wikipedia, “Sherwood number”, §Examples, after W. E. Ranz and W. R. Marshall (1952)",
    url="https://en.wikipedia.org/wiki/Sherwood_number#Examples",
    quote="a heat transfer correlation for spheres is given by the Ranz-Marshall Correlation: Nu = 2 + 0.6 Re^(1/2) Pr^(1/3), "
    "0 ≤ Re < 200, 0 ≤ Pr < 250",
)
_DRAG = Source(
    cite="Wikipedia, “Settling”, §Transitional drag",
    url="https://en.wikipedia.org/wiki/Settling",
    quote="One such empirical equation is that of Schiller and Naumann, and may be valid for 0.2 ≤ Re ≤ 1000: "
    "F/(ρ_f U² A) = 12/Re (1 + 0.15 Re^0.687).",
)
_ADDED = Source(
    cite="Wikipedia, “Added mass”",
    url="https://en.wikipedia.org/wiki/Added_mass",
    quote="the added mass for a sphere (of radius r) is 2/3 π r³ ρ_fluid, which is half the volume of the sphere times the density of the fluid.",
)

#: NIST's water, kg/m³, by its temperature in °C.
_WATER = {45: 990.2129, 50: 988.03505, 55: 985.69309}
_SHARE = 0.454


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's lamp, and what the case changes."""
    out: dict[str, float | str] = {"foot_c": 56.0, "drop_k": 15.0, "heavy_pct": 45.4}
    out.update(values)
    return out


def _wax(temp_c: float) -> float:
    """45.4 kg of the heavy liquid and 54.6 kg of wax, their volumes added."""
    light = 979.826 - 0.674 * (temp_c + 273.15)
    heavy = 1590 / (1 + 0.00122 * (temp_c - 20))
    return 100 / (100 * (1 - _SHARE) / light + 100 * _SHARE / heavy)


def _even_by_hand() -> float:
    """The wax's surplus at 45 and at 50 °C, and where the straight line between them is naught."""
    cool, warm = _wax(45) - _WATER[45], _wax(50) - _WATER[50]
    return 45 + 5 * cool / (cool - warm)


def _round_by_hand() -> float:
    """The middle ball from one departure to the next by Heun's method, fifty steps a second."""
    radius, dt, water_kg, pa_s = 0.010, 0.02, 988.0, 0.547e-3
    heat = 0.546 * 2285 + 0.454 * 862
    inside = radius / (5 * (0.546 * 0.145 + 0.454 * 0.0997))

    def water(temp_c: float) -> float:
        over = 999.83952 + 16.945176 * temp_c - 7.9870401e-3 * temp_c**2 - 46.170461e-6 * temp_c**3
        return (over + 105.56302e-9 * temp_c**4 - 280.54253e-12 * temp_c**5) / (1 + 16.87985e-3 * temp_c)

    def rates(z: float, v: float, temp_c: float) -> tuple[float, float, float]:
        around = 56 - 15 * z / 0.2
        re = 2 * radius * abs(v) * water_kg / pa_s
        film = 1 / ((2 + 0.6 * re**0.5 * 3.55 ** (1 / 3)) * 0.641 / (2 * radius))
        warms = 3 * (around - temp_c) / (water_kg * heat * radius * (film + inside))
        # Up to Re = 1000 Schiller and Naumann's; from there on the coefficient stays.
        c_d = 24 / min(re, 1000) * (1 + 0.15 * min(re, 1000) ** 0.687) if re > 0 else 0.0
        lifts = 9.81 * (water(around) - _wax(temp_c)) - 0.375 * c_d * water_kg * v * abs(v) / radius
        if (z == 0 and lifts <= 0) or (z == 0.2 and lifts >= 0):
            return 0.0, 0.0, warms
        return v, lifts / (_wax(temp_c) + water(around) / 2), warms

    z, v, temp_c, t = 0.0, 0.0, 41.0, 0.0
    left: list[float] = []
    while len(left) < 2:
        rests = z == 0
        dz, dv, dc = rates(z, v, temp_c)
        ez, ev, ec = rates(min(0.2, max(0.0, z + dt * dz)), v + dt * dv, temp_c + dt * dc)
        z, v, temp_c = z + dt * (dz + ez) / 2, v + dt * (dv + ev) / 2, temp_c + dt * (dc + ec) / 2
        if not 0 < z < 0.2:
            z, v = min(0.2, max(0.0, z)), 0.0
        t += dt
        if rests and z > 0:
            left.append(t)
    return (left[1] - left[0]) / 60


def _round_min() -> float:
    middle = engine.figures(engine.Setup()).cycles[1]
    return math.nan if middle is None else (middle.warm_s + middle.rise_s + middle.cool_s + middle.sink_s) / 60


CASES: tuple[Case, ...] = (
    Case(
        key="works",
        unit="°C",
        # The middle of the patent's 45 to 50 °C.
        expected=lambda: 47.5,
        measured=lambda: engine.figures(engine.Setup()).even_c,
        # The patent's own range, 2.5 K up or down. The share of the heavy liquid was chosen so that it falls within.
        tolerance=2.5 / 47.5,
        sources=(_PATENT,),
        setting=_setting(),
    ),
    Case(
        key="water",
        unit="10⁻³/K",
        expected=lambda: 0.451,
        measured=lambda: 1000 * (engine.water_kg_m3(49.0) - engine.water_kg_m3(51.0)) / 2 / engine.water_kg_m3(50.0),
        # The table's numbers near 50 °C are rounded and not quite even; Kell's formula gives 0.457.
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(foot_c=50.0, drop_k=0.0),
    ),
    Case(
        key="heavy",
        unit="",
        expected=lambda: 1.6,
        measured=lambda: engine.HEAVY_KG_M3 / engine.water_kg_m3(20.0),
        # "About 60 %": to a hundredth.
        tolerance=0.01,
        sources=(_LAMP,),
        setting=_setting(),
    ),
    Case(
        key="even",
        unit="°C",
        expected=_even_by_hand,
        measured=lambda: engine.figures(engine.Setup()).even_c,
        # The straight line between 45 and 50 °C, and NIST's water a few grams a cubic metre from Kell's: 0.02 K.
        tolerance=1e-3,
        sources=(_NIST, _WAX, _HEAVY, _GROWS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="lighter",
        unit="kg/m³",
        expected=lambda: _WATER[55] - _wax(55),
        measured=lambda: -engine.figures(engine.Setup(foot_c=55.0)).foot_excess,
        # Two numbers near 985 taken from each other: NIST's water and Kell's differ by 2 g in a cubic metre.
        tolerance=2e-3,
        sources=(_NIST, _WAX, _HEAVY, _GROWS),
        derived=True,
        setting=_setting(foot_c=55.0),
    ),
    Case(
        key="round",
        unit="min",
        expected=_round_by_hand,
        measured=_round_min,
        # The steps of the two methods: a second in six minutes.
        tolerance=3e-3,
        sources=(_FILM, _DRAG, _ADDED),
        derived=True,
        setting=_setting(),
    ),
)
