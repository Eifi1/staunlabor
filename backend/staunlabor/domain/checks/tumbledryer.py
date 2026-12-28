"""The half litre in the washing, checked: the heat of evaporation against the table beside its formula, a dryer of 1981 against today's
vented one, and, derived, the condenser dryer's share a litre, the spin's, the half litre and what a heat pump gets for nothing.

What is measured is the engine's :func:`clothes_drying.figures`, which the browser port (``simulate/tumbledryer.ts``) is held to.
``old`` compares two machines forty years apart, one test dryer and the best of the market: its 3 % are the difference between them, not
to be tightened. The loads differ too: a blend dried to about 5 % in 1981, cotton dried to 0 % today, so the agreement is partly luck. The report (NBSIR 81-2309) was read as text and its figure 1 as a picture.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import clothes_drying as engine

_LOVETT = "C. D. Lovett, “An Evaluation of Assigning Credit/Debit to the Energy Factor of Clothes Washers”, NBSIR 81-2309 (1981), "
_NBS = "https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nbsir81-2309.pdf"
_FIGURE = Source(
    cite=_LOVETT + "figure 1, the washer; the water it lets go is 4.95 lbs.",
    url=_NBS,
    quote="SPIN SPEED: 525 RPM ENERGY CONSUMED: 0.05 kWh",
)
_TEST = Source(
    cite=_LOVETT + "p. 4; the load is 7 lb, half cotton and half polyester, dried to about 5 % moisture",
    url=_NBS,
    quote="for a standard test load the energy used by the dryer was reduced from 2.42 kWh to 1.28 kWh when the initial moisture "
    "retention was reduced from 77% respectively to 40%.",
)
_EU = "Commission Regulation (EU) 2023/2533, ecodesign requirements for household tumble dryers, "
_LAW = "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R2533"
_CONDENSER = Source(
    cite=_EU + "annex V, condenser heating element tumble dryer with a rated capacity of 7 kg",
    url=_LAW,
    quote="energy consumption: 2,73 kWh/drying cycle for the eco programme",
)
_PUMP = Source(
    cite=_EU + "annex V, heat pump tumble dryer with a rated capacity of 7 kg",
    url=_LAW,
    quote="energy consumption: 0,85 kWh/drying cycle for the eco programme",
)
_WEIGHTS = Source(
    cite=_EU + "annex V, the note",
    url=_LAW,
    quote="Calculated on the basis of a weighted average between full and partial load, where full load is multiplied by 0,24 and "
    "partial load by 0,76.",
)
_PROGRAMME = Source(
    cite=_EU + "article 2",
    url=_LAW,
    quote="‘eco programme’ means a programme which is able to dry cotton laundry from an initial moisture content of the load of 60 % "
    "down to a final moisture content of the load of 0 %",
)
_SPINNER = Source(
    cite="Wikipedia (German), “Wäscheschleuder”, Effizienz",
    url="https://de.wikipedia.org/wiki/W%C3%A4scheschleuder",
    quote="Die Restfeuchte liegt mit 1000 min−1 bei 60 %, mit 1400 min−1 um 50 % und mit 1600 min−1 bei 45 %.",
)
_TABLE = Source(
    cite="Wikipedia (German), “Verdampfungsenthalpie”, the table for water at 25 °C, in kJ/g",
    url="https://de.wikipedia.org/wiki/Verdampfungsenthalpie",
    quote="2,441",
)

_PAGE = engine.Wash()
_VENTED = engine.Wash(dryer="vented")
_HEATPUMP = engine.Wash(dryer="heatpump")
#: The water of a weighted cycle, kg: 60 % of 7 kg, and of half as much.
_CYCLE_KG = 0.24 * 4.2 + 0.76 * 2.1

CASES: tuple[Case, ...] = (
    Case(
        key="vapour",
        unit="Wh/kg",
        expected=lambda: 2441 / 3.6,
        measured=lambda: engine.figures(_PAGE).heat_wh_kg,
        # The formula is a fit: 2443 kJ/kg beside the table's 2441.
        tolerance=0.001,
        sources=(_TABLE,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="old",
        unit="Wh/kg",
        expected=lambda: 1000 * (2.42 - 1.28) / ((0.77 - 0.40) * 7 * 0.45359237),
        measured=lambda: engine.figures(_VENTED).dry_wh_kg,
        # Two machines, forty years apart: 970 and 991.
        tolerance=0.03,
        sources=(_TEST,),
        setting=asdict(_VENTED),
    ),
    Case(
        key="condenser",
        unit="Wh/kg",
        expected=lambda: 1000 * 2.73 / _CYCLE_KG,
        measured=lambda: engine.figures(_PAGE).dry_wh_kg,
        tolerance=1e-6,
        sources=(_CONDENSER, _WEIGHTS, _PROGRAMME),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="spin",
        unit="Wh/kg",
        expected=lambda: 50 / (4.95 * 0.45359237),
        measured=lambda: engine.figures(_PAGE).spin_wh_kg,
        tolerance=1e-6,
        sources=(_FIGURE,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="half",
        unit="kg",
        expected=lambda: 5 * 0.60 - 5 * 0.50,
        measured=lambda: engine.figures(_PAGE).less_kg,
        tolerance=1e-6,
        sources=(_SPINNER,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="heatpump",
        unit="kWh",
        expected=lambda: 2.5 * 0.85 / _CYCLE_KG,
        measured=lambda: engine.figures(_HEATPUMP).dry_kwh,
        tolerance=1e-6,
        sources=(_PUMP, _WEIGHTS, _PROGRAMME, _SPINNER),
        derived=True,
        setting=asdict(_HEATPUMP),
    ),
)
