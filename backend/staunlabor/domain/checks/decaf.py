"""Coffee without caffeine, checked: the gas's density against NIST's table; the most it can carry, the gas used against the
stream and the purity of the caffeine against the patent's plant; the rise with the pressure against readings between water and
the gas; and the hours against the same balance summed by quadrature.

``pressure`` is the weak place and meant to show: the two dots are read off a printed diagram, they are the ones nearest to
the page's temperature, and at 50 °C the same authors' readings do not rise at all.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import supercritical_decaf as engine

_PATENT_CITE = (
    "S. N. Katz et al., US Patent 4,820,537, “Method for decaffeinating coffee with a supercritical fluid” (1989)"
)
_PATENT_URL = "https://patents.google.com/patent/US4820537A/en"
_NIST = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, carbon dioxide, isotherm at 85 °C",
    url="https://webbook.nist.gov/cgi/fluid.cgi?ID=C124389&Action=Page",
    quote="Temperature (C) Pressure (bar) Density (kg/m3): 85.000 250.00 660.98",
)
_SHARE = Source(
    cite=_PATENT_CITE,
    url=_PATENT_URL,
    quote=(
        "the partition coefficient for supercritical CO 2 as a caffeine solvent for green coffee beans has been calculated to be "
        "0.026 at a temperature of about 85° C., a pressure of about 250 barr"
    ),
)
_MOST = Source(
    cite=_PATENT_CITE + ", example 1",
    url=_PATENT_URL,
    quote=(
        "The average caffeine concentration for Colombian Milds coffee is about 1.22% by weight on a dry basis or about 1.08% by "
        "weight as is. Thus, the maximum obtainable caffeine concentration in the supercritical carbon dioxide is about 280 ppm."
    ),
)
_FULL = Source(
    cite=_PATENT_CITE + ", example 1",
    url=_PATENT_URL,
    quote=(
        "The caffeine-laden supercritical carbon dioxide exiting the top of the pressure vessel was found to have a caffeine "
        "concentration of about 200 ppm, or about 71% of the maximum obtainable caffeine concentration."
    ),
)
_RATIO = Source(
    cite=_PATENT_CITE + ", example 1",
    url=_PATENT_URL,
    quote="The weight ratio of supercritical carbon dioxide to coffee was about 50 kg. carbon dioxide/kg. coffee.",
)
_PURITY = Source(
    cite=_PATENT_CITE + ", example 2",
    url=_PATENT_URL,
    quote=(
        "The following Table demonstrates the excellent selectivity for caffeine exhibited by the water, yielding a caffeine "
        "purity of about 88%."
    ),
)
_WATER = Source(
    cite=(
        "A. Pietsch, “Ternary phase equilibrium data of caffeine-water-scCO2 and consequences for supercritical decaffeination "
        "processes”, ISASF 2018, figure 8 (after Birtigh et al.), read off at 80 °C: 0.0155 at 19 MPa, 0.0444 at 28 MPa"
    ),
    url=(
        "https://www.th-luebeck.de/fileadmin/media/03_Hochschule/02_Fachbereiche/Maschinenbau_und_Wirtschaft/Labore/"
        "Lebensmittel-Anlagentechnik/pdf/Ternary_phase_equilibrium_caffeine_water_co2_ISASF2018_decaffeination_PIETSCH.pdf"
    ),
    quote="Figure 8. Caffeine partition coefficients, calculated or interpolated from literature data",
)
_LINEAR = Source(
    cite="M. Peker et al., “Caffeine extraction rates from coffee beans with supercritical carbon dioxide”, AIChE J. 38 (1992) 761",
    url="https://doi.org/10.1002/aic.690380513",
    quote=(
        "A mathematical model based on a linear‐driving‐force approximation of mass transfer and partitioning of caffeine between "
        "the water and the supercritical CO2 describes the time‐dependent process."
    ),
)

_PAGE = {"pressure_bar": 250.0, "flow_kg": 15.0}


def _hours() -> float:
    """``∫ dm/(0.71·0.026·15·m)`` from what is left at the end to all of it, by Simpson's rule."""
    rate, n = 0.71 * 0.026 * 15, 4000
    h = 0.97 / n
    return sum((1 if k in (0, n) else 4 if k % 2 else 2) / (rate * (0.03 + k * h)) for k in range(n + 1)) * h / 3


def _share(pressure_bar: float) -> float:
    return engine.carry(engine.density_kg_m3(pressure_bar, 80.0))


CASES: tuple[Case, ...] = (
    Case(
        key="density",
        unit="kg/m³",
        expected=lambda: 660.98,
        measured=lambda: engine.figures(engine.Tank()).density_kg_m3,
        # Peng and Robinson's equation is known to be a few percent off for dense fluids.
        tolerance=0.06,
        sources=(_NIST,),
        setting=_PAGE,
    ),
    Case(
        key="load",
        unit="mg/kg",
        expected=lambda: 280.0,
        measured=lambda: engine.figures(engine.Tank()).most_ppm,
        # The patent rounds to two figures.
        tolerance=0.02,
        sources=(_MOST, _SHARE),
        setting=_PAGE,
    ),
    Case(
        key="counter",
        unit="kg/kg",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(engine.Tank()).counter_kg,
        # "About 50", and "at least 97 %" removed.
        tolerance=0.1,
        sources=(_RATIO, _FULL, _SHARE),
        setting=_PAGE,
    ),
    Case(
        key="purity",
        unit="%",
        expected=lambda: 88.0,
        measured=lambda: engine.washed_pct()[2],
        # The gas's four readings are rounded, and a small difference of large ones counts.
        tolerance=0.06,
        sources=(_PURITY,),
        setting=_PAGE,
    ),
    Case(
        key="pressure",
        unit="",
        expected=lambda: 0.0444 / 0.0155,
        measured=lambda: _share(280.0) / _share(190.0),
        # Read off a diagram; the readings scatter far more than this from one temperature to the next.
        tolerance=0.25,
        sources=(_WATER,),
        setting={},
    ),
    Case(
        key="hours",
        unit="h",
        expected=_hours,
        measured=lambda: engine.figures(engine.Tank()).goal_h,
        # Two ways to the same number.
        tolerance=1e-6,
        sources=(_LINEAR, _SHARE, _FULL),
        setting=_PAGE,
        derived=True,
    ),
)
