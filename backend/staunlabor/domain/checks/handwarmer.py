"""The bag that rusts to keep warm, checked: the heat in its iron, from the oxide's enthalpy of formation (derived); the
oxygen it takes, from the equation of the rusting (derived); the hours and the average temperature of the bag in a
patent's first example, to which the model's air and clothes were chosen; the peak of its second example, whose cloth
passes a third more air, which nothing was fitted to; and how a bag shut airtight cools (derived). The patent does not say
from what temperature it counts its hours and its average: 40 °C, the Japanese standard's, is assumed.

The task named Wikipedia's "Hand warmer" and "Rust", which have no figures for heat or hours: those come from US patent
5 046 479, the reaction from *Science in School*, the bag's behaviour from P. Bützer's experiments. His own heat of
reaction, 15.3 MJ per kilogram of iron, is not used: it takes iron and water as gases.

The page draws the browser port (``simulate/handwarmer.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' or worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import iron_handwarmer as engine

_REACTION = Source(
    cite="M. Eusterholz, A. Böhm, A. Bindl and G. von Borstel, “Handwarmer science”, Science in School 35, 52 (2016)",
    url="https://scienceinschool.web.cern.ch/wp-content/uploads/2016/02/issue35_warmerpad.pdf",
    quote="This is because the heat pack works by the oxidation of iron: 4Fe(s) + 3O2(g) → 2Fe2O3(s) This is an exothermic "
    "reaction: it releases heat.",
)
_OXIDE = Source(
    cite="English Wikipedia, “Iron(III) oxide” (after the CRC Handbook of Chemistry and Physics)",
    url="https://en.wikipedia.org/wiki/Iron(III)_oxide",
    quote="Std enthalpy of formation (ΔfH⦵298) −824.2 kJ/mol",
)
_BAG = Source(
    cite="US patent 5 046 479, “Disposable body warmer” (1991), preparation example 1",
    url="https://patents.google.com/patent/US5046479A/en",
    quote="35 g of a heat generating agent 2 comprising a mixture of 60% by weight of iron powder with 20% by weight of "
    "water, 5.5% by weight of wood flour, 5% by weight of vermiculite, 4.5% by weight of activated carbon and 5% by weight "
    "of salt was packed in a 2 to 5 mm thick flat from into a flat bag 1 having a size of 13.5 cm×10 cm.",
)
_RESULTS = Source(
    cite="US patent 5 046 479, the table (ten bags of each kind, worn on underwear)",
    url="https://patents.google.com/patent/US5046479A/en",
    quote="Max. temp. Average temp. Duration … Product of Prep. Ex. 1: 55-58° C. 48-52° C. 18-20 hr … Product of Prep. "
    "Ex. 2: 60-63° C. 51-53° C. 14-16 hr",
)
_CLOTH = Source(
    cite="US patent 5 046 479, preparation examples 1 and 2 (the seconds that 100 cm³ of air take through the cloth)",
    url="https://patents.google.com/patent/US5046479A/en",
    quote="thus restricting the air permeability to about 8000 sec/100 cc … except that a resin film having an air "
    "permeability restricted to about 6000 sec/100 cc under atmospheric pressure was laminated on a nonwoven fabric",
)
_SHUT = Source(
    cite="P. Bützer, “Handwärmer: Warme Hände, heisser Kopf”, Pädagogische Hochschule St. Gallen, December 2003",
    url="https://www.swisseduc.ch/chemie/schwerpunkte/waermebeutel/docs/waermebeutel.pdf",
    quote="Das ist auch die Erklärung dafür, dass die Reaktion eines Handwärmers unterbrochen werden kann, wenn man ihn in "
    "einen Plastikbeutel packt – kommt er wieder an die Luft, dann läuft die Reaktion weiter.",
)


def _setting(air_l_h: float = 2.7, seal_h: float = -1.0, clock_h: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the patent's bag; ``seal_h`` when it is shut airtight (less than naught: never),
    ``clock_h`` where the clock then stands."""
    return {
        "iron_g": 21.0,
        "air_l_h": air_l_h,
        "cloth_mm": 9.0,
        "around_c": 30.0,
        "seal_h": seal_h,
        "clock_h": clock_h,
    }


def _run(air_l_h: float = 2.7) -> engine.Figures:
    bag = engine.Bag(air_l_h=air_l_h)
    return engine.figures(bag, engine.course(bag))


def _shut() -> float:
    """What is left of the excess over the clothes' 30 °C twenty minutes after the bag was shut, %."""
    bag = engine.Bag()
    run = engine.course(bag, (3.0,))
    before, after = (engine.moment(run, h)[0] - bag.around_c for h in (3.0, 3.0 + 1 / 3))
    return 100 * after / before


def _cools() -> float:
    """100·e^(−UA·t/C): 21 g of iron, 7 g of water and 7 g of the rest hold 45.0 J/K, 0.027 m² behind 9 mm of clothes lose
    0.083 W/K."""
    holds = 21 * 0.449 + 7 * 4.18 + 7 * 0.9
    loses = 0.027 / (1 / 10 + 0.009 / 0.04)
    return 100 * math.exp(-loses * 1200 / holds)


CASES: tuple[Case, ...] = (
    Case(
        key="heat",
        unit="kJ",
        # 21 g / 55.845 g/mol · 824.2 / 2 kJ/mol = 155.0 kJ.
        expected=lambda: 21 / 55.845 * 824.2 / 2,
        measured=lambda: _run().heat_kj,
        tolerance=1e-9,
        sources=(_REACTION, _OXIDE, _BAG),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="oxygen",
        unit="g",
        # Three O₂ to four Fe: 21 / 55.845 · 3/4 · 31.998 = 9.02 g.
        expected=lambda: 21 / 55.845 * 3 / 4 * 31.998,
        measured=lambda: _run().oxygen_g,
        tolerance=1e-9,
        sources=(_REACTION, _BAG),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="hours",
        unit="h",
        # 18 to 20 h.
        expected=lambda: 19.0,
        measured=lambda: _run().warm_h,
        # The patent's own span, 1 h either way.
        tolerance=0.053,
        sources=(_RESULTS, _BAG),
        setting=_setting(),
    ),
    Case(
        key="average",
        unit="°C",
        # 48 to 52 °C.
        expected=lambda: 50.0,
        measured=lambda: _run().average_c or math.nan,
        # The patent's own span, 2 °C either way.
        tolerance=0.04,
        sources=(_RESULTS, _BAG),
        setting=_setting(),
    ),
    Case(
        key="second",
        unit="°C",
        # 60 to 63 °C with a cloth that passes 8000/6000 as much air.
        expected=lambda: 61.5,
        measured=lambda: _run(2.7 * 8000 / 6000).peak_c,
        # Nothing was fitted to this bag; the model gets 4 °C hotter.
        tolerance=0.07,
        sources=(_CLOTH, _RESULTS),
        setting=_setting(air_l_h=3.6),
    ),
    Case(
        key="shut",
        unit="%",
        expected=_cools,
        measured=_shut,
        tolerance=1e-6,
        sources=(_SHUT, _BAG),
        derived=True,
        setting=_setting(seal_h=3.0, clock_h=3.0 + 1 / 3),
    ),
)
