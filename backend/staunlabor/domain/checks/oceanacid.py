"""The sea under more carbon dioxide, checked: the surface's mean pH in 2000 and before industry; the gas a kilogram
of sea water takes up at 25 °C, by Weiss's formula; the carbonate at which bare aragonite dissolves, by Mucci's; the
cold sea's saturation in 2000; and the carbon dioxide in the air at which the Southern Ocean loses its aragonite.

The sources were read on 2026-12-25 in the passages quoted; Weiss (1974), Lueker and others (2000) and
Mucci (1983) themselves were not: their formulas are taken from the *Guide to Best Practices* and from two open
programs that agree on Mucci's. There is no time loop: the page draws the browser port (``simulate/oceanacid.ts``), held to
this engine by ``simulate/cases``. The expected values are the sources', worked by hand where they are formulas.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ocean_acidity as engine

_JIANG = "https://doi.org/10.1038/s41598-019-55039-4"
_CITE_JIANG = (
    "L.-Q. Jiang et al., “Surface ocean pH and buffer capacity: past, present and future”, Sci. Rep. 9 (2019) 18624"
)
_GUIDE = (
    "https://www.ncei.noaa.gov/access/ocean-carbon-acidification-data-system/oceans/Handbook_2007/Guide_all_in_one.pdf"
)
_CITE_GUIDE = (
    "A. G. Dickson, C. L. Sabine, J. R. Christian (eds.), Guide to Best Practices for Ocean CO₂ Measurements (2007)"
)

_MEAN_PH = Source(
    cite=f"{_CITE_JIANG}, §Surface pH distribution",
    url=_JIANG,
    quote="with a global average of 8.07 ± 0.02 between 60°N to 60°S.",
)
_MEAN_WATER = Source(
    cite=f"{_CITE_JIANG}, §Methods",
    url=_JIANG,
    quote="examining seawater at the average global SST, salinity, DIC, and TA of 18.35 °C, 34.87, 2020 µmol kg−1, "
    "2306 µmol kg–1 respectively",
)
_AIR_2000 = Source(
    cite="NOAA Global Monitoring Laboratory, global annual mean CO₂, as republished in the open dataset “co2-ppm” "
    "(year, mean, uncertainty)",
    url="https://raw.githubusercontent.com/datasets/co2-ppm/main/data/co2-annmean-gl.csv",
    quote="2000,368.96,0.06",
)
_TABLE = Source(
    cite="Wikipedia, “Ocean acidification”, table “Estimated past and future global mean surface pH for different "
    "emission scenarios” (values estimated from the IPCC’s Sixth Assessment Report, figure TS.11)",
    url="https://en.wikipedia.org/wiki/Ocean_acidification",
    quote="Pre-industrial (1850) | 8.17",
)
_AIR_1850 = Source(
    cite="P. Friedlingstein et al., “Global Carbon Budget 2025”, Earth Syst. Sci. Data 18 (2026) 3211",
    url="https://doi.org/10.5194/essd-18-3211-2026",
    quote="To estimate the total carbon accumulated in the atmosphere since 1750 or 1850, we use an atmospheric CO2 "
    "concentration of 278.0 ± 3 ppm or 287.7 ± 3 ppm, respectively",
)
_WEISS = Source(
    cite=f"{_CITE_GUIDE}, chapter 5, §7.1, after Weiss (1974)",
    url=_GUIDE,
    quote="The fugacity of CO2 gas (see Chapter 2) is expressed in atm; k° = 1 mol kg-soln–1. At S = 35 and t = 25°C "
    "(298.15 K), ln (K0/k°) = –3.5617.",
)
_MUCCI = Source(
    cite="PyCO2SYS, solubility.py, “Aragonite solubility following M83” (Mucci 1983), before the pressure's correction",
    url="https://github.com/mvdh7/PyCO2SYS/blob/main/PyCO2SYS/solubility.py",
    quote="logKAr = -171.945 - 0.077993 * TempK + 2903.293 / TempK logKAr = logKAr + 71.595 * np.log10(TempK) "
    "logKAr = logKAr + (-0.068393 + 0.0017276 * TempK + 88.135 / TempK) * np.sqrt(Sal) "
    "logKAr = logKAr - 0.10018 * Sal + 0.0059415 * np.sqrt(Sal) * Sal",
)
_SEACARB = Source(
    cite="seacarb (J.-P. Gattuso and others), manual page “Kspa: Solubility product of aragonite”, example at S = 35, "
    "T = 25, P = 0",
    url="https://rdrr.io/rforge/seacarb/man/Kspa.html",
    quote="[1] 6.481759e-07",
)
_CALCIUM = Source(
    cite=f"{_CITE_GUIDE}, chapter 5, table 2, sea water of S = 35 (relative concentration, mol per kg, reference)",
    url=_GUIDE,
    quote="Calcium 0.02127 0.01028 Riley and Tongudai (1967)",
)
_OMEGA = Source(
    cite="Wikipedia, “Ocean acidification”, §Decrease in saturation state",
    url="https://en.wikipedia.org/wiki/Ocean_acidification",
    quote="The saturation state (known as Ω) of seawater for a mineral is a measure of the thermodynamic potential for "
    "the mineral to form or to dissolve",
)
_COLD = Source(
    cite=f"{_CITE_JIANG}, §Two cancelling effects of SST on pH",
    url=_JIANG,
    quote="Ωarag varies from ~3.7 at sea surface temperature, or SST, of ~25 °C in the subtropical and tropical regions "
    "to ~1.4 at SST of ~0 °C in the high latitudes",
)
_SASSE = Source(
    cite="T. P. Sasse et al., “Quantifying the influence of CO₂ seasonality on future aragonite undersaturation onset”, "
    "Biogeosciences 12 (2015) 6017, abstract",
    url="https://doi.org/10.5194/bg-12-6017-2015",
    quote="This earlier onset will result in large-scale undersaturation once atmospheric CO2 reaches 496 ppm in the "
    "North Pacific and 511 ppm in the Southern Ocean, independent of emission scenario.",
)

_SEA_2000 = engine.Sea(co2_ppm=368.96)
_SEA_1850 = engine.Sea(co2_ppm=287.7)
_GAS = engine.Sea(co2_ppm=1000.0, temp_c=25.0)
_WARM = engine.Sea(co2_ppm=425.6, temp_c=25.0)
_COLD_2000 = engine.Sea(co2_ppm=368.96, temp_c=0.0)
_COLD_511 = engine.Sea(co2_ppm=511.0, temp_c=0.0)


def _setting(sea: engine.Sea) -> dict[str, float | str]:
    return {"co2_ppm": sea.co2_ppm, "temp_c": sea.temp_c}


CASES: tuple[Case, ...] = (
    Case(
        key="surface",
        unit="",
        # The model has 8.076.
        expected=lambda: 8.07,
        measured=lambda: engine.figures(_SEA_2000).ph,
        # The source's own ± 0.02.
        tolerance=0.0025,
        sources=(_MEAN_PH, _MEAN_WATER, _AIR_2000),
        setting=_setting(_SEA_2000),
    ),
    Case(
        key="before",
        unit="",
        # The model has 8.165.
        expected=lambda: 8.17,
        measured=lambda: engine.figures(_SEA_1850).ph,
        # Read off a figure, to two places.
        tolerance=0.0015,
        sources=(_TABLE, _AIR_1850),
        setting=_setting(_SEA_1850),
    ),
    Case(
        key="gas",
        unit="µmol/kg",
        # e^−3.5617 · 1000 ppm = 28.39; the model has 28.41 at its salinity of 34.87.
        expected=lambda: 1000 * math.exp(-3.5617),
        measured=lambda: engine.figures(_GAS).co2_umol,
        tolerance=0.002,
        sources=(_WEISS,),
        setting=_setting(_GAS),
    ),
    Case(
        key="needed",
        unit="µmol/kg",
        # 6.4818e-7/0.01028 = 63.05; the model has 63.00 at its salinity of 34.87.
        expected=lambda: 1e6 * 6.481759e-7 / 0.01028,
        measured=lambda: engine.figures(_WARM).needed_umol,
        tolerance=0.002,
        sources=(_MUCCI, _SEACARB, _CALCIUM, _OMEGA),
        setting=_setting(_WARM),
    ),
    Case(
        key="cold",
        unit="",
        # The model has 1.46.
        expected=lambda: 1.4,
        measured=lambda: engine.figures(_COLD_2000).omega,
        # "~1.4"; the model's cold water has the mean sea's salt and alkalinity.
        tolerance=0.07,
        sources=(_COLD, _AIR_2000),
        setting=_setting(_COLD_2000),
    ),
    Case(
        key="onset",
        unit="ppm",
        # The model has 582: it knows no winter.
        expected=lambda: 511.0,
        measured=lambda: engine.figures(_COLD_511).tip_ppm,
        tolerance=0.2,
        sources=(_SASSE,),
        setting=_setting(_COLD_511),
    ),
)
