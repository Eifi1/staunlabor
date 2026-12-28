"""The float that reads the sugar, checked: the density of a must against a row of the OIV's table that the engine does not hold, its degrees
against the Swiss ordinance's table, the alcohol against German Wikipedia, a warm must against the OIV's corrections, and, derived, how
high the float rises and what a stem half as thick does to its scale.

What is measured is the engine's :func:`hydrometer.figures`, which the browser port (``simulate/hydrometer.ts``) is held to.
``swiss`` and ``alcohol`` compare two tables that were not made from each other: 0.9 and 2.3 % lie between them, not to be tightened.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hydrometer as engine

_TABLE = Source(
    cite="OIV, method OIV-MA-AS2-02 (R2012), “Evaluation by refractometry of the sugar concentration in grape musts”, table II, "
    "the row for 18.5 %: refractive index, density at 20 °C, sugars in g/L, in g/kg, alcohol in % by volume",
    url="https://www.oiv.int/public/medias/2469/oiv-ma-as2-02.pdf",
    quote="18.5 1.36136 1.0751 175.0 162.8 10.40",
)
_ROW_19 = Source(
    cite="OIV, method OIV-MA-AS2-02 (R2012), table II, the row for 19.2 %",
    url="https://www.oiv.int/public/medias/2469/oiv-ma-as2-02.pdf",
    quote="19.2 1.36252 1.0782 182.9 169.6 10.87",
)
_ROW_20 = Source(
    cite="OIV, method OIV-MA-AS2-02 (R2012), table II, the row for 20.0 %",
    url="https://www.oiv.int/public/medias/2469/oiv-ma-as2-02.pdf",
    quote="20.0 1.36384 1.0818 191.9 177.4 11.40",
)
_SWISS = Source(
    cite="Weinverordnung (SR 916.140), as of 1 January 2026, annex 2, “Tabelle zur Umrechnung von Brixgraden und Oechslegraden”, °Brix and °Oe",
    url="https://juriup.ch/de/gesetze/rs-916-140/rs-916-140-2026-01-01.pdf",
    quote="19.2 79.4",
)
_ALCOHOL = Source(
    cite="Wikipedia (German), “Grad Oechsle”, Wertebereiche und Interpretation",
    url="https://de.wikipedia.org/wiki/Grad_Oechsle",
    quote="Ein Most mit 80 °Oechsle ergibt vollständig vergoren einen Wein mit 84 Gramm reinem Ethanol pro Liter, was einem Alkoholgehalt "
    "von 10,6 % Vol. entspricht.",
)
_WARM = Source(
    cite="OIV, method OIV-MA-AS2-01B (R2009), “Density and Specific Gravity at 20 °C”, table VI, the row for 27 °C, the column for 1.08: 2.36",
    url="https://www.oiv.int/public/medias/2468/oiv-ma-as2-01b.pdf",
    quote="Temperature corrections c required for the density of natural or concentrated musts, measured with an ordinary-glass "
    "pycnometer-or hydrometer at t °C, to correct to 20 °C.",
)
_ARCHIMEDES = Source(
    cite="Wikipedia (German), “Aräometer”, Messprinzip",
    url="https://de.wikipedia.org/wiki/Ar%C3%A4ometer",
    quote="ein Körper taucht so weit in eine Flüssigkeit ein, bis die Gewichtskraft der verdrängten Flüssigkeit der Gewichtskraft des "
    "eingetauchten Körpers entspricht",
)

_WARM_DIP = engine.Dip(sugar_g_l=193.4, celsius=27.0)
_THICK = engine.Dip(sugar_g_l=191.9, stem_mm=8.0)


def _warm() -> float:
    f = engine.figures(_WARM_DIP)
    return (f.oechsle - f.reads) * engine.WATER


CASES: tuple[Case, ...] = (
    Case(
        key="table",
        unit="g/cm³",
        expected=lambda: 1.0751,
        measured=lambda: engine.figures(engine.Dip(sugar_g_l=175.0)).density,
        # The table's own last digit; the engine holds the rows for 18 and 19 %.
        tolerance=1e-4,
        sources=(_TABLE,),
        setting=asdict(engine.Dip(sugar_g_l=175.0)),
    ),
    Case(
        key="swiss",
        unit="°Oe",
        expected=lambda: 79.4,
        measured=lambda: engine.figures(engine.Dip(sugar_g_l=182.9)).oechsle,
        # Two official tables for the same 19.2 °Brix: 79.4 and 80.2.
        tolerance=0.012,
        sources=(_SWISS, _ROW_19),
        setting=asdict(engine.Dip(sugar_g_l=182.9)),
    ),
    Case(
        key="alcohol",
        unit="% vol",
        expected=lambda: 10.6,
        measured=lambda: engine.figures(engine.Dip(sugar_g_l=182.5)).alcohol,
        # Different assumptions on what the yeast makes of the sugar: 10.6 and 10.8.
        tolerance=0.03,
        sources=(_ALCOHOL,),
        setting=asdict(engine.Dip(sugar_g_l=182.5)),
    ),
    Case(
        key="warm",
        unit="g/L",
        expected=lambda: 2.36,
        measured=_warm,
        # The engine draws a straight line from 25 to 30 °C, where the table bends a little.
        tolerance=0.03,
        sources=(_WARM,),
        setting=asdict(_WARM_DIP),
    ),
    Case(
        key="rise",
        unit="mm",
        expected=lambda: 10 * 40 / (math.pi * 0.6**2 / 4) * (1 / 0.998203 - 1 / 1.0818),
        measured=lambda: engine.figures(engine.Dip(sugar_g_l=191.9)).risen_mm,
        tolerance=1e-6,
        sources=(_ARCHIMEDES, _ROW_20),
        derived=True,
        setting=asdict(engine.Dip(sugar_g_l=191.9)),
    ),
    Case(
        key="thin",
        unit="mm",
        # Half as thick, a quarter of the cross-section: four times as wide a degree.
        expected=lambda: 10 * 40 * 0.998203 / (1000 * (math.pi * 0.4**2 / 4) * 1.0818**2) / 4,
        measured=lambda: engine.figures(_THICK).degree_mm,
        tolerance=1e-6,
        sources=(_ARCHIMEDES, _ROW_20),
        derived=True,
        setting=asdict(_THICK),
    ),
)
