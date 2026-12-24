"""The heat pump, checked: Carnot's limit between 0 and 35 °C, against English
Wikipedia's 8.8; the page's coefficient of performance at two of the test points
of the Swiss heat pump test centre WPZ, on a frosty day with a floor heating and
where the page's single share fits worst, against the medians of the machines
measured there; propane's pressure where it boils and where it condenses,
between the points of the page's table, against the NIST WebBook's own value for
that very temperature; and what a fridge leaves in the kitchen, against the two
coefficients of German Wikipedia (derived).

The page's share, 0.38, is fitted to the WPZ's eight medians, so the two
measured cases show how well one number does for all the points, not a
prediction. Their medians were taken by us from the table's 26 machines (28
rows, two machines stand in it twice, sold under two names); the table prints
the coefficients to a tenth. The task's share "about 40-50 %" is German
Wikipedia's 0.45 to 0.55 for "the temperature levels used"; between the air and
the water flowing off, the measurements give 0.36 to 0.41.

There is no time loop: the page draws the browser port (``simulate/heatpump.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import heat_pump as engine

_COP = "https://en.wikipedia.org/wiki/Coefficient_of_performance"
_NIST = "https://webbook.nist.gov/cgi/fluid.cgi?ID=C74986&Action=Page"
_NIST_CITE = (
    "NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, propane, saturation properties"
)

_LIMIT = Source(
    cite="Wikipedia, “Coefficient of performance”, §Theoretical performance limits",
    url=_COP,
    quote="In Europe, the standard test conditions for ground source heat pump units use 308 K (35 °C; 95 °F) for TH "
    "and 273 K (0 °C; 32 °F) for TC. According to the above formula, the maximum theoretical COPs would be "
    "COPheating = 308/(308 − 273) = 8.8",
)
_REAL = Source(
    cite="Wikipedia, “Coefficient of performance”, §Theoretical performance limits",
    url=_COP,
    quote="Measured values for actual systems will always be significantly less than these theoretical maxima.",
)
_WPZ = Source(
    cite="Wärmepumpen-Testzentrum WPZ (OST), “Prüfresultate Luft/Wasser-Wärmepumpen basierend auf der EN 14511:2011 "
    "und EN 14511:2013”, 29.05.2026, pp. 13–16; the first machine's row",
    url="https://www.ost.ch/fileadmin/dateiliste/3_forschung_dienstleistung/institute/ies/wpz/"
    "luft-wasser-waermepumpen/pruefresultate_lw_29052026.pdf",
    quote="A10 / W35, A7 / W35 - 30, A2 / W35, A-7 / W35, A-15 / W35, A7 / W45 - 40, A7 / W55 - 47, A-7 / W55 … "
    "COP [-] 4.1 3.6 3.2 2.9 2.1 3.0 2.6 1.9",
)
_BOILS = Source(cite=_NIST_CITE, url=_NIST, quote="Temperature (C) -12.000, Pressure (bar) 3.2300")
_CONDENSES = Source(cite=_NIST_CITE, url=_NIST, quote="Temperature (C) 43.000, Pressure (bar) 14.667")
_TWO = Source(
    cite="Wikipedia (de), “Leistungszahl”, §Zusammenhang zwischen εKA und εWP",
    url="https://de.wikipedia.org/wiki/Leistungszahl",
    quote="Bei der Wärmepumpe ist die Heizleistung die Summe aus der vom kalten Reservoir (Umgebung) aufgenommenen "
    "Wärmeleistung und der technischen Arbeit, sodass gilt: εWP = Q̇H/Pel = (Q̇0 + Pel)/Pel = εKA + 1",
)
_VAN = Source(
    cite="University of Illinois, The Physics Van, “Open Refrigerator” (2007)",
    url="https://van.physics.illinois.edu/ask/listing/1790",
    quote="so even if you open the fridge door to let the cool air escape the fridge will still be heating the room "
    "more than cooling it.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {"place": "house", "cold_c": -7.0, "warm_c": 35.0, "share": 0.38}
    out.update(values)
    return out


def _at(**values: float | str) -> engine.HeatpumpFigures:
    return engine.figures(engine.Machine(**_setting(**values)))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="textbook",
        unit="",
        # 308/(308 − 273) = 8.8, the source's rounded kelvins.
        expected=lambda: 308 / (308 - 273),
        measured=lambda: _at(cold_c=0.0).limit,
        # The page takes 308.15 K where the source takes 308: 0.05 % more.
        tolerance=1e-3,
        sources=(_LIMIT,),
        setting=_setting(cold_c=0.0),
    ),
    Case(
        key="frost",
        unit="",
        # The median of the 26 machines at A-7 / W35.
        expected=lambda: 2.85,
        measured=lambda: _at().cop,
        # One share for eight points: within 8 % of every one.
        tolerance=0.1,
        sources=(_WPZ, _REAL),
        setting=_setting(),
    ),
    Case(
        key="radiators",
        unit="",
        # The median of the 24 machines measured at A7 / W55: where one share for all fits worst.
        expected=lambda: 2.8,
        measured=lambda: _at(cold_c=7.0, warm_c=55.0).cop,
        tolerance=0.1,
        sources=(_WPZ, _REAL),
        setting=_setting(cold_c=7.0, warm_c=55.0),
    ),
    Case(
        key="boils",
        unit="bar",
        # NIST at -12 °C; the page's table has -15 and -10 °C.
        expected=lambda: 3.2300,
        measured=lambda: _at().low_bar,
        # Straight in ln p over 1/T across 5 K: a hundredth of a per cent off.
        tolerance=1e-3,
        sources=(_BOILS,),
        setting=_setting(),
    ),
    Case(
        key="condenses",
        unit="bar",
        # NIST at 43 °C; the page's table has 40 and 45 °C.
        expected=lambda: 14.667,
        measured=lambda: _at(warm_c=38.0).high_bar,
        tolerance=1e-3,
        sources=(_CONDENSES,),
        setting=_setting(warm_c=38.0),
    ),
    Case(
        key="kitchen",
        unit="kWh",
        # Out at the back less drawn inside, without losses: 308.15/31 − 277.15/31 = 1.
        expected=lambda: 308.15 / 31 - 277.15 / 31,
        measured=lambda: _at(place="fridge", cold_c=4.0, share=1.0).gain_kwh,
        # The same balance by another hand: rounding only.
        tolerance=1e-9,
        sources=(_TWO, _VAN),
        derived=True,
        setting=_setting(place="fridge", cold_c=4.0, share=1.0),
    ),
)
