"""The detour over hydrogen, checked: the round trip and the hydrogen used against the U.S. Department of Energy's assessment, whose
numbers for the steps the page starts with; the Royal Society's round trip with its own two steps; the cost of a lake for a day
against a total that the model's line does not pass through; and, derived, the annuity as twenty payments and the hours from which
hydrogen is the cheapest, worked out by hand.

Not checked but told on the page: the assessment's own cost of a delivered kilowatt-hour, 0.35 dollars from hydrogen, is well over
the model's, which leaves out worn stacks, repairs and taxes.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hydrogen_storage as engine

_REPORT = (
    "https://www.pnnl.gov/sites/default/files/media/file/ESGC%20Cost%20Performance%20Report%202022%20PNNL-33283.pdf"
)
_CITE = "V. Viswanathan et al., 2022 Grid Energy Storage Technology Cost and Performance Assessment, PNNL-33283"
_TRIP = Source(
    cite=f"{_CITE}, section 4.9.4.2",
    url=_REPORT,
    quote="Using the same fuel cell and electrolyzer efficiency of 50.7% and 72.5% respectively as stated in the 2020 report, and "
    "accounting for 5 kWh/kg electricity consumption by compressors for compression of hydrogen up to 200 bars",
)
_TRIP_AC = Source(
    cite=f"{_CITE}, section 5",
    url=_REPORT,
    quote="HESS has the lowest RTE of the included systems at 31%.",
)
_FUEL = Source(
    cite=f"{_CITE}, section 4.9.1",
    url=_REPORT,
    quote="The fuel consumption per kWhe for PEM fuel cell system is estimated at 0.052 kg H2/kWhe, from its electrochemical "
    "efficiency of 0.507 based on its high heating value (HHV) … and a combined one way efficiency of 0.96 for the inverter and "
    "transformer",
)
_LAKE = Source(
    cite=f"{_CITE}, executive summary",
    url=_REPORT,
    quote="PSH, the dominant grid storage technology, has a projected cost estimate of $263/kWh for a 100 MW, 10-hour installed "
    "system. … For a 24-hour system, the total installed cost is reduced to $143/kWh.",
)
_MONEY = Source(
    cite=f"{_CITE}, equation 7 and table 6.1",
    url=_REPORT,
    quote="The CRF represents the constant annual payment necessary to amortize a loan over a specific lifetime. … WACC – real 6.52% … "
    "This value is assumed to be 20 years for all technologies in this report for the base case.",
)
_ROYAL = Source(
    cite="The Royal Society, Large-scale electricity storage (2023), table 5 and section 1.3.3",
    url="https://royalsociety.org/-/media/policy/projects/large-scale-electricity-storage/Large-scale-electricity-storage-report.pdf",
    quote="Efficiency 74% … Round-trip 40.7% … 55%",
)

#: Two weeks without wind, twice a year.
_LULL = engine.Setup(hours=336.0, fills=2.0)
#: The Royal Society's steps, nothing counted for squeezing or electronics. It states both on the lower heating value, the engine's
#: are on the higher: singly they do not compare (87.6 % and 46.5 % here), but the heating value cancels in their product.
_TWO_STEPS = engine.Setup(electrolyser=0.74, squeeze_kwh_kg=0.0, cell=0.55, electronics=1.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {name: float(getattr(setup, name)) for name in engine.Setup.__dataclass_fields__}


def _fuel_kg_kwh() -> float:
    way = engine.way(engine.Setup())
    return way.hydrogen_kg / way.back


def _lake_usd_kwh() -> float:
    return engine.figures(engine.Setup(hours=24.0)).lake.build_usd / 24.0


def _payments() -> float:
    """A dollar owed, paid off in twenty equal payments: each is one over the sum of what they are worth today."""
    return 100 / sum(1.0652**-year for year in range(1, 21))


def _crossing_h() -> float:
    """Lake and hydrogen, two fillings a year: r·(a + b·h)/(2h) + p/η of the one equal to that of the other, solved for h."""
    rate = _payments() / 100
    lake_b = (8300 - 2630) / 90
    gas_b = (24 * 126.39 - 2953.7) / 14
    lake_a, gas_a = 2630 - 10 * lake_b, 2953.7 - 10 * gas_b
    trip = 0.96**2 * 39.4 * 0.507 / (39.4 / 0.725 + 5)
    return (gas_a - lake_a) / (lake_b - gas_b - 2 * 0.03 * (1 / trip - 1 / 0.8) / rate)


CASES: tuple[Case, ...] = (
    Case(
        key="trip",
        unit="%",
        expected=lambda: 31.0,
        measured=lambda: 100 * engine.round_trip(engine.Setup()),
        # The source rounds to two figures.
        tolerance=0.017,
        sources=(_TRIP, _TRIP_AC),
        setting=_setting(engine.Setup()),
    ),
    Case(
        key="fuel",
        unit="kg/kWh",
        expected=lambda: 0.052,
        measured=_fuel_kg_kwh,
        # Two figures again.
        tolerance=0.01,
        sources=(_FUEL,),
        setting=_setting(engine.Setup()),
    ),
    Case(
        key="royal",
        unit="%",
        expected=lambda: 40.7,
        measured=lambda: 100 * engine.round_trip(_TWO_STEPS),
        tolerance=0.0013,
        sources=(_ROYAL,),
        setting=_setting(_TWO_STEPS),
    ),
    Case(
        key="lake",
        unit="$/kWh",
        expected=lambda: 143.0,
        measured=_lake_usd_kwh,
        # The source's own costs do not lie on a line quite.
        tolerance=0.03,
        sources=(_LAKE,),
        setting=_setting(engine.Setup(hours=24.0)),
    ),
    Case(
        key="annuity",
        unit="%",
        expected=_payments,
        measured=lambda: 100 * engine.annuity(),
        tolerance=1e-9,
        sources=(_MONEY,),
        setting=_setting(engine.Setup()),
        derived=True,
    ),
    Case(
        key="pays",
        unit="h",
        expected=_crossing_h,
        measured=lambda: engine.figures(_LULL).pays_from_h or 0.0,
        tolerance=1e-9,
        sources=(_MONEY, _LAKE),
        setting=_setting(_LULL),
        derived=True,
    ),
)
