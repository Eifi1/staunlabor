"""Drinking water from the sea, checked: the push at which fresh water comes at all, against the osmotic pressure Wikipedia has for
sea water; the brine's salt and the least work at half the water won, against the US Department of Energy's bandwidth study; one
pressure from first to last, against the "practical thermodynamic limit" of Aumesquet-Carreto, Ortega-Delgado and García-Rodríguez;
and the plant without and with a pressure exchanger, against what Tsai and others worked out for the same machine, the cleaning of
the sea water taken off (derived).

Tsai and others' 1.97 kWh at 30 % does not follow from their own eq. 5 and Table 1 (1.84 with the cleaning); at 50 % the gap is
smaller, and that is the case taken. All read on 2026-12-25.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reverse_osmosis as engine

_OSMOTIC = Source(
    cite="Wikipedia, “Reverse osmosis”",
    url="https://en.wikipedia.org/wiki/Reverse_osmosis",
    quote="RO requires pressure between 2–17 bar (30–250 psi) for fresh and brackish water, and 40–82 bar (600–1200 psi) for "
    "seawater. Seawater has around 27 bar (390 psi) natural osmotic pressure that must be overcome.",
)
_SALINITY = Source(
    cite="Wikipedia, “Seawater”",
    url="https://en.wikipedia.org/wiki/Seawater",
    quote="On average, seawater in the world's oceans has a salinity of about 3.5% (35 g/L, 35 ppt, 600 mM).",
)
_CITE_DOE = (
    "US Department of Energy, “Bandwidth Study on Energy Use and Potential Energy Savings Opportunities in U.S. "
    "Seawater Desalination Systems” (2017)"
)
_URL_DOE = "https://www.energy.gov/sites/default/files/2017/12/f46/Seawater_desalination_bandwidth_study_2017.pdf"
_BRINE = Source(
    cite=f"{_CITE_DOE}, chapter 2",
    url=_URL_DOE,
    quote="where x is the receiving water salinity (35,000 ppm for standard seawater for the purposes of this report), y is the "
    "concentrate salinity (70,000 ppm with a recovery of 50% for membrane systems and 53,800 ppm with a recovery of 35% for "
    "thermal systems)",
)
_LEAST = Source(
    cite=f"{_CITE_DOE}, Table 6-1 and its text",
    url=_URL_DOE,
    quote="The TM energy intensity is 1.06 kWhe/m3 at the CT and SOA conditions … Unit operation conditions: 50% recovery of 0 "
    "ppm product water from 35,000 ppm and 25°C feedwater (CT and SOA conditions)",
)
_LIMIT = Source(
    cite="M. Á. Aumesquet-Carreto, B. Ortega-Delgado, L. García-Rodríguez, “Opportunities of Reducing the Energy Consumption of "
    "Seawater Reverse Osmosis Desalination by Exploiting Salinity Gradients”, Membranes 12 (2022) 1045, §1",
    url="https://doi.org/10.3390/membranes12111045",
    quote="The practical thermodynamic limit of seawater reverse osmosis (SWRO), in terms of specific energy consumption (SEC), is "
    "about 1.6 kWh/m3 for desalting saltwater of 35 g/L with a 50% recovery",
)
_CITE_TSAI = (
    "S.-C. Tsai et al., “Evaluation of the Specific Energy Consumption of Sea Water Reverse Osmosis Integrated with Membrane "
    "Distillation and Pressure-Retarded Osmosis Processes with Theoretical Models”, Membranes 12 (2022) 432"
)
_URL_TSAI = "https://doi.org/10.3390/membranes12040432"
_MACHINE = Source(
    cite=f"{_CITE_TSAI}, §2.1 and Table 1",
    url=_URL_TSAI,
    quote="when ultrafiltration is used prior to RO, SECPre,sw is 0.095 kWh/m3 … The minimum operating pressure required for RO is "
    "the osmotic pressure of the brine. … Seawater salt concentration (M) 0.589; Salt rejection percentage of the membrane (-) "
    "99%; RO pump efficiency (-) 80%; Pressure exchanger efficiency (-) 95%",
)
_WITHOUT = Source(
    cite=f"{_CITE_TSAI}, §3.1",
    url=_URL_TSAI,
    quote="The SECRO reaches a minimum value of 4.0 kWh/m3 when the water recovery rate is 51%.",
)
_WITH = Source(
    cite=f"{_CITE_TSAI}, §4",
    url=_URL_TSAI,
    quote="if we assume that the RO water recovery rate is 50% … the SECs of the RO, RO-PRO, RO-MD and RO-MD-PRO processes are found "
    "to be 2.28, 1.47, 1.75, and 0.67 kWh/m3, respectively.",
)

#: Tsai and others' sea water, 0.589 mol/L, as grams of table salt, and their energy to clean a cubic metre of it, kWh.
_TSAI_G_L = 0.589 * 58.44
_CLEANING_KWH = 0.095


def _winning(won: float, salt_g_l: float = 35.0, exchanger: bool = True) -> engine.PushFigures:
    """The engine's figures at the pressure that brings the share ``won`` through."""
    return engine.figures(engine.Push(salt_g_l, engine.counter_bar(salt_g_l, won), exchanger))


def _shown(value: float | None) -> float:
    if value is None:
        raise ValueError("at this pressure fresh water comes")
    return value


def _setting(pressure_bar: float = 56.4, salt_g_l: float = 35.0, exchanger: bool = True) -> dict[str, float | str]:
    return {"salt_g_l": salt_g_l, "pressure_bar": pressure_bar, "exchanger": "yes" if exchanger else "no"}


CASES: tuple[Case, ...] = (
    Case(
        key="osmotic",
        unit="bar",
        expected=lambda: 27.0,
        # 1.9·(35/58.44)·8.314·298.15 = 28.2 bar.
        measured=lambda: engine.figures(engine.Push()).osmotic_bar,
        # Sea water is not table salt alone, and "around" is the source's word.
        tolerance=0.05,
        sources=(_OSMOTIC, _SALINITY),
        setting=_setting(28.2),
    ),
    Case(
        key="brine",
        unit="g/L",
        expected=lambda: 70.0,
        measured=lambda: _winning(0.5).brine_g_l,
        tolerance=1e-6,
        sources=(_BRINE,),
        setting=_setting(),
    ),
    Case(
        key="least",
        unit="kWh/m³",
        expected=lambda: 1.06,
        # 28.2·2·ln 2/36 = 1.086.
        measured=lambda: _shown(_winning(0.5).least_kwh),
        tolerance=0.03,
        sources=(_LEAST,),
        setting=_setting(),
    ),
    Case(
        key="single",
        unit="kWh/m³",
        expected=lambda: 1.6,
        # 56.4/36 = 1.567.
        measured=lambda: _shown(_winning(0.5).single_kwh),
        tolerance=0.03,
        sources=(_LIMIT,),
        setting=_setting(),
    ),
    Case(
        key="without",
        unit="kWh/m³",
        # 4.0 less the cleaning of 1/0.51 m³ = 3.81.
        expected=lambda: 4.0 - _CLEANING_KWH / 0.51,
        measured=lambda: _shown(_winning(0.51, _TSAI_G_L, exchanger=False).plant_kwh),
        # The source gives two digits, and its membrane lets a hundredth of the salt through.
        tolerance=0.02,
        sources=(_WITHOUT, _MACHINE),
        derived=True,
        setting=_setting(56.6, 34.4, exchanger=False),
    ),
    Case(
        key="exchanger",
        unit="kWh/m³",
        # 2.28 less the cleaning of 2 m³ = 2.09.
        expected=lambda: 2.28 - _CLEANING_KWH / 0.5,
        measured=lambda: _shown(_winning(0.5, _TSAI_G_L).plant_kwh),
        # The source's figure lies 3 to 4 % above its own formula; it does not say why.
        tolerance=0.05,
        sources=(_WITH, _MACHINE),
        derived=True,
        setting=_setting(55.5, 34.4),
    ),
)
