"""The ground that never thaws, checked: Xie and Gough's year, 1230 degree-days above freezing; the depth Stefan's equation thaws in
that year; the temperature under the thawed layer by Uxa's equation; the depth of the frost at Prudhoe Bay by Lachenbruch's relation;
and, derived, how much of the winter the snow must let through, and permafrost in peat under air that is above freezing on average.

The task named Wikipedia's "Permafrost", "Active layer" and "Stefan problem": they give the terms, measured depths and the exact
solution for one constant temperature, but not the formulas for a year. Those are from the papers quoted here, read as PDFs; where a
formula falls apart in the PDF's text, the quote gives the sentence round it.

Lachenbruch and others call their relation approximate, and it is: it gives 666 m where the boreholes show 600 m. What is measured
is the engine's :func:`figures`, which the page draws through its port (``simulate/permafrost.ts``). The expected values are worked
by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thaw_depth as engine

_XIE_URL = "https://research-groups.usask.ca/hydrology/documents/CRHM_papers/Xie_Gough_2013.pdf"
_XIE = (
    "C. Xie, W. A. Gough, “A Simple Thaw-Freeze Algorithm for a Multi-Layered Soil using the Stefan Equation”, "
    "Permafrost and Periglacial Processes 24 (2013)"
)
_UXA_URL = "https://egusphere.copernicus.org/preprints/2026/egusphere-2026-5905/egusphere-2026-5905.pdf"
_UXA = "T. Uxa, EGUsphere preprint egusphere-2026-5905 (2026)"
_BAY_URL = "https://pubs.usgs.gov/of/1982/0535/report.pdf"
_BAY = "A. H. Lachenbruch and others, “Permafrost, heat flow, and the geothermal regime at Prudhoe Bay, Alaska”, USGS OFR 82-535"

_YEAR = Source(
    cite=f"{_XIE}, p. 256, eq. (25): 15 K round −3 °C as a cosine of 365 days",
    url=_XIE_URL,
    quote="The total thawing index is 1230 degree-days, and the total thawing period is 160 days.",
)
_SOIL = Source(
    cite=f"{_XIE}, table 3, site MHS (Mahan Mountain): volumetric water in %, conductivity unfrozen and frozen in W/(m·K)",
    url=_XIE_URL,
    quote="Silt 0.70–1.05 1280 45.5 35.8 1.55 1.87",
)
_PEAT = Source(
    cite=f"{_XIE}, table 3, site MHS (Mahan Mountain): volumetric water in %, conductivity unfrozen and frozen in W/(m·K)",
    url=_XIE_URL,
    quote="Peat 0.0–0.70 540 63.5 110.6 0.79* 1.38*",
)
_STEFAN = Source(
    cite=f"{_UXA}, § 2, before eq. (6) and (7), ξ = √(2k·I/(L·φ·ρ))",
    url=_UXA_URL,
    quote="It assumes that the temperature is linearly distributed between the upper boundary and the moving freeze–thaw front, which "
    "is maintained at 0 °C, and that heat conducted to or from the freeze–thaw front is fully balanced by latent heat absorbed or "
    "released during the water–ice phase transition.",
)
_UNITS = Source(
    cite=f"{_UXA}, § 2, after eq. (7)",
    url=_UXA_URL,
    quote="Note that the thawing and freezing indices in Eqs. (6) and (7) must be multiplied by the conversion factor 86 400 s d−1 to "
    "ensure dimensional consistency.",
)
_OFFSET = Source(
    cite=f"{_UXA}, § 3.1, on eq. (16), T = ((k_t/k_f)·I_t − I_f)/P under permafrost",
    url=_UXA_URL,
    quote="under permafrost conditions, the ground surface thawing index scaled by the effective thermal conductivity ratio represents "
    "the portion of the freezing index consumed in freezing of the seasonally thawed layer and the associated release of latent heat.",
)
_WARM = Source(
    cite=f"{_UXA}, § 3.1",
    url=_UXA_URL,
    quote="Under these conditions, permafrost can occur even where the mean annual ground surface temperature is positive.",
)
_DEEP = Source(
    cite=f"{_BAY}, p. 24, on the relation Z ≈ K·(−θ)/q",
    url=_BAY_URL,
    quote="Low heat flow, q, low surface temperature, θ̄, and high conductivity, K_fr, favor deep permafrost, Z.",
)
_TABLE = Source(
    cite=f"{_BAY}, table 2, means (−10.9 °C in eq. 23a): surface temperature in °C, frozen conductivity in mcal/(cm·s·°C), heat flow in µcal/(cm²·s)",
    url=_BAY_URL,
    quote="Mean −10.91 … 8.06 … 1.32",
)
_SNOW = Source(
    cite="M. C. Garibaldi and others, The Cryosphere 20 (2026), table 4: the freezing n-factor's mean ± standard deviation, minimum, "
    "10th, 25th, 50th, 75th and 90th percentile, and maximum",
    url="https://tc.copernicus.org/articles/20/2375/2026/tc-20-2375-2026.pdf",
    quote="nf 0.34 ± 0.25 0 0.06 0.15 0.29 0.48 0.76 1.0",
)


def _setting(soil: str, mean_c: float, swing_c: float, snow_pct: float) -> dict[str, float | str]:
    return {"soil": soil, "mean_c": mean_c, "swing_c": swing_c, "snow_pct": snow_pct}


def _figures(soil: str, mean_c: float, swing_c: float, snow_pct: float) -> engine.PermafrostFigures:
    return engine.figures(engine.Setup(soil, mean_c, swing_c, snow_pct / 100))


def _warmth(mean_c: float, swing_c: float) -> float:
    """The cosine's part above freezing, by hand: ``(P/π)·(A·sin a + T_m·a)``, ``cos a = −T_m/A``."""
    a = math.acos(-mean_c / swing_c)
    return 365 / math.pi * (swing_c * math.sin(a) + mean_c * a)


CASES: tuple[Case, ...] = (
    Case(
        key="warmth",
        unit="°C·d",
        # Printed as a whole number, 1230; the cosine gives 1230.2.
        expected=lambda: 1230.0,
        measured=lambda: _figures("silt", -3.0, 15.0, 100.0).thaw_index,
        tolerance=5e-4,
        sources=(_YEAR,),
        setting=_setting("silt", -3.0, 15.0, 100.0),
    ),
    Case(
        key="depth",
        unit="m",
        # √(2 · 1.55 · 1230 · 86 400 / (334 000 · 455)) = 1.47 m, from the printed 1230, hence 5e-4.
        expected=lambda: math.sqrt(2 * 1.55 * 1230 * 86_400 / (334_000 * 455)),
        measured=lambda: _figures("silt", -3.0, 15.0, 100.0).layer_m,
        tolerance=5e-4,
        sources=(_STEFAN, _UNITS, _SOIL),
        setting=_setting("silt", -3.0, 15.0, 100.0),
    ),
    Case(
        key="below",
        unit="°C",
        # (0.829 · 1230 − 2325)/365 = −3.58 °C; the winter's index is the summer's and 3 · 365 more.
        expected=lambda: (1.55 / 1.87 * 1230 - (1230 + 3 * 365)) / 365,
        measured=lambda: _figures("silt", -3.0, 15.0, 100.0).top_c,
        tolerance=5e-4,
        sources=(_OFFSET, _YEAR, _SOIL),
        setting=_setting("silt", -3.0, 15.0, 100.0),
    ),
    Case(
        key="prudhoe",
        unit="m",
        # 8.06e-3 · 10.9 / 1.32e-6 = 66 556 cm. A summer that never gets above freezing makes the surface's mean the ground's.
        expected=lambda: 8.06e-3 * 10.9 / 1.32e-6 / 100,
        measured=lambda: _figures("silt", -10.9, 10.0, 100.0).base_m or 0.0,
        tolerance=1e-9,
        sources=(_DEEP, _TABLE),
        setting=_setting("silt", -10.9, 10.0, 100.0),
    ),
    Case(
        key="snow",
        unit="%",
        # What the winter needs to refreeze the thawed layer, k_t·I_t = k_f·n·I_f, as a share of its cold.
        expected=lambda: 100 * 1.55 * _warmth(-6.0, 16.0) / (1.87 * (_warmth(-6.0, 16.0) + 6 * 365)),
        measured=lambda: 100 * (_figures("silt", -6.0, 16.0, 24.0).least_through or 0.0),
        tolerance=1e-9,
        sources=(_OFFSET, _SNOW),
        derived=True,
        setting=_setting("silt", -6.0, 16.0, 24.0),
    ),
    Case(
        key="peat",
        unit="°C",
        expected=lambda: (0.79 / 1.38 * _warmth(0.5, 15.0) - (_warmth(0.5, 15.0) - 0.5 * 365)) / 365,
        measured=lambda: _figures("peat", 0.5, 15.0, 100.0).top_c,
        tolerance=1e-9,
        sources=(_WARM, _OFFSET, _PEAT),
        derived=True,
        setting=_setting("peat", 0.5, 15.0, 100.0),
    ),
)
