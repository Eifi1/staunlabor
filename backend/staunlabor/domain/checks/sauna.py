"""Ninety degrees, and no burn, checked: the heat that the sauna brings the skin, sweat's loss not taken off, against the range Leppäluoto gives; the dew point of its air
against the table of saturated water; the skin on its steel against the contact temperature of two half-spaces; and, derived, the vapour's
pressure after a ladle, the skin's nine minutes worked out once more by another method, and the hottest water and the hottest quicksilver
that Banks and Blagden could just bear in 1775, against one another.

The sources were read on 2026-12-28. Of Leppäluoto's paper only the abstract was read; of Blagden's the text as scanned. The skin's
temperature of 40 to 41 °C that Leppäluoto gives is no check: the model leaves out the blood and is warmer after nine minutes (44.7 °C); the page
says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sauna_air as engine

_LOAD = Source(
    cite="J. Leppäluoto, “Human thermoregulation in sauna”, Annals of Clinical Research 20 (1988) 240–243, abstract (PubMed 3218894)",
    url="https://pubmed.ncbi.nlm.nih.gov/3218894/",
    quote="Finnish sauna presents a heat load of 300-600 W/m2 of skin surface area. This increases mean skin temperature to 40-41 "
    "degrees C … Sweating is usually 0.6-1 kg/h and represents a heat loss of about 200 W/m2.",
)
_TABLE = Source(
    cite="Table A–3, “Properties of saturated water” (Çengel and Cimbala, Fluid Mechanics, 3rd ed.), J. M. Cimbala's course pages, Penn "
    "State University",
    url="https://www.me.psu.edu/cimbala/me405/Links/Table_A_3_CC_Saturated_Water.pdf",
    quote="Temp. T, °C; Saturation Pressure Psat, kPa … 35: 5.628 … 40: 7.384 … 90: 70.14",
)
_CONTACT = Source(
    cite="Wikipedia, “Thermal effusivity”, §Temperature at a contact surface",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity#Temperature_at_a_contact_surface",
    quote="If two semi-infinite bodies initially at temperatures T1 and T2 are brought in perfect thermal contact, "
    "the temperature at the contact surface Tm will be a weighted mean based on their relative effusivities.",
)
_GAS = Source(
    cite="Wikipedia, “Density of air”, §Humid air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="Rv, specific gas constant for water vapor, 461.495 J/(kg·K)",
)
_AIR = Source(
    cite="S. H. Viswanathan and others, “Perspiration vapor lightens near skin air but hinders human evaporative cooling in arid heat”, "
    "arXiv:2511.16922, eq. 1 and the introduction to fig. 2",
    url="https://arxiv.org/abs/2511.16922",
    quote="Q_e = h_e (p_sk − p_air) ω = 16.5 h_c (p_sk − p_air) ω … the “temperature-difference only” free convective empirical "
    "formulations, h_ΔT-only = 1.36 |ΔT_sk-air|^0.3 (W·m⁻²·K⁻¹)",
)
_FACING = Source(
    cite="“Thermal Comfort Reader: Comfort and Health in Buildings”, TU Delft OpenCourseWare",
    url="https://ocw.tudelft.nl/wp-content/uploads/Thermal_Comfort_Reader__Comfort_and_Health_in_Buildings.pdf",
    quote="feff = effective radiation coefficient of the dressed body =0.71",
)
_BLAGDEN = Source(
    cite="C. Blagden, “Experiments and Observations in an Heated Room”, Philosophical Transactions 65 (1775) 111–123",
    url="https://jimclifford.ca/philosophical-transactions-ocr-1665-1869/articles/jstor-106183/",
    quote="Banks and I found that we could bear spirits which had been considerably heated and were now cooling, when the thermometer came "
    "to the 130th degree; cooling oil at 129°; cooling water at 123°; cooling quicksilver at 117°. … though we could bear water very well at "
    "123°, we could not bear it at 125°",
)
_MERCURY = Source(
    cite="Wikipedia, “Mercury (element)”, infobox",
    url="https://en.wikipedia.org/wiki/Mercury_(element)",
    quote="Density 13.546 g/cm³ … Molar heat capacity 27.983 J/(mol·K) … Thermal conductivity 8.30 W/(m⋅K)",
)

#: Skin and steel as contact's page has them, typed in again: k, ρ, c.
_E_SKIN = math.sqrt(0.40 * 1000 * 2500)
_E_STEEL = math.sqrt(14.644 * 7920 * 502)
#: Quicksilver: k, ρ and the molar heat over the molar mass, 200.592 g/mol.
_E_MERCURY = math.sqrt(8.30 * 13_546 * 27.983 / 0.200592)
_START = 35.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's sauna and tub, and what the case changes."""
    out: dict[str, float | str] = {"air_c": 90.0, "humidity_pct": 10.0, "ladles": 0, "water_c": 60.0, "seconds": 540.0}
    out.update(values)
    return out


def _figures(**values: float) -> engine.SaunaFigures:
    s = engine.Setup(**values)  # type: ignore[arg-type]
    return engine.figures(s, engine.course(s))


def _load_w_m2() -> float:
    """What the page's sauna brings the skin on the mean of the nine minutes: air, walls and water that settles. What sweat takes away is
    left out, as Leppäluoto gives that loss apart from the load."""
    s = engine.Setup(seconds=engine.END_S)
    kpa = engine.vapour_kpa(s, 0.0)
    temps = engine.course(s).air_c
    load = 0.0
    for step in range(1, engine.STEPS + 1):
        flow = engine.air_flow(s.air_c, kpa, temps[step])
        # The engine's steps end at END_S·(step/STEPS)².
        load += (flow.air + flow.walls + max(0.0, flow.water)) * (2 * step - 1) / engine.STEPS**2
    return load


def _dew_by_hand() -> float:
    """A tenth of the table's 70.14 kPa, between its rows for 35 and 40 °C on a logarithmic scale."""
    return 35 + 5 * math.log(7.014 / 5.628) / math.log(7.384 / 5.628)


def _touching(e_body: float, body_c: float) -> float:
    return (_E_SKIN * _START + e_body * body_c) / (_E_SKIN + e_body)


def _skin_by_hand() -> float:
    """Nine minutes in 90 °C at 10 %, a ladle at the fourth, by finite differences: 45 mm of tissue in slices of 0.25 mm, 0.15 s a step."""
    k, capacity, dx, dt = 0.40, 2.5e6, 0.25e-3, 0.15
    temps = [_START] * 181

    def saturated(t_c: float) -> float:
        return math.exp(17.67 * t_c / (t_c + 243.5)) / 1.631

    def flow(skin: float, kpa: float) -> float:
        h = 1.36 * (90 - skin) ** 0.3
        rays = 0.71 * 0.98 * 5.670374e-8 * (363.15**4 - (skin + 273.15) ** 4)
        return h * (90 - skin) + rays + max(-200.0, 16.5 * h * (kpa - saturated(skin)))

    share = k * dt / (capacity * dx * dx)
    for step in range(3600):
        kpa = 0.1 * saturated(90) + (0.2 * 461.5 * 363.15 / 10_000 if step >= 1600 else 0.0)
        skin = temps[0] + 2 * share * (temps[1] - temps[0]) + 2 * dt * flow(temps[0], kpa) / (capacity * dx)
        inside = [b + share * (a - 2 * b + c) for a, b, c in zip(temps, temps[1:], temps[2:], strict=False)]
        temps = [skin, *inside, _START]
    return temps[0]


CASES: tuple[Case, ...] = (
    Case(
        key="load",
        unit="W/m²",
        # The middle of the source's 300 to 600; the page's sauna brings 503 on the mean of nine minutes, sweat's loss not taken off.
        expected=lambda: 450.0,
        measured=_load_w_m2,
        # The source's own range: 150 up or down.
        tolerance=1 / 3,
        sources=(_LOAD,),
        setting=_setting(),
    ),
    Case(
        key="dew",
        unit="°C",
        # 7.014 kPa lie between the table's rows for 35 and 40 °C: 39.05 °C.
        expected=_dew_by_hand,
        measured=lambda: _figures(seconds=540.0).dew_c,
        # The engine's vapour formula, made for weather, is 3 % above the table at 90 °C: half a kelvin here.
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(),
    ),
    Case(
        key="steel",
        unit="°C",
        # (1000 · 35 + 7630 · 90)/(1000 + 7630) = 83.6 °C.
        expected=lambda: _touching(_E_STEEL, 90.0),
        measured=lambda: _figures(seconds=540.0).skin_c[3],
        tolerance=1e-9,
        sources=(_CONTACT,),
        setting=_setting(),
    ),
    Case(
        key="ladle",
        unit="kPa",
        # 7.014 + 0.2 kg · 461.5 · 363.15 K / 10 m³ = 7.014 + 3.352 = 10.37 kPa.
        expected=lambda: 7.014 + 0.2 * 461.5 * 363.15 / 10_000,
        measured=lambda: _figures(ladles=1, seconds=540.0).vapour_kpa,
        # As at "dew": the vapour formula against the table.
        tolerance=0.03,
        sources=(_TABLE, _GAS),
        derived=True,
        setting=_setting(ladles=1),
    ),
    Case(
        key="course",
        unit="°C",
        # Slice by slice instead of by the integral: 47.3 °C.
        expected=_skin_by_hand,
        measured=lambda: _figures(ladles=1, seconds=540.0).skin_c[0],
        # Both methods hold the flow even within a step, and the first steps are the coarsest: 0.03 K.
        tolerance=1e-3,
        sources=(_AIR, _FACING, _LOAD),
        derived=True,
        setting=_setting(ladles=1),
    ),
    Case(
        key="bearable",
        unit="°C",
        # Quicksilver of 117 °F, 47.2 °C, warms skin of 35 °C to 44.8 °C.
        expected=lambda: _touching(_E_MERCURY, (117 - 32) / 1.8),
        measured=lambda: _figures(water_c=50.6, seconds=1.0).skin_c[1],
        # Water of 123 °F, 50.6 °C, after a second: 44.6 °C. They had found both limits by feel, to a degree Fahrenheit or two.
        tolerance=0.02,
        sources=(_BLAGDEN, _CONTACT, _MERCURY),
        derived=True,
        setting=_setting(water_c=50.6, seconds=1.0),
    ),
)
