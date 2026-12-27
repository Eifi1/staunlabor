"""Two thirds for the cooling tower, checked: Carnot's limit of a coal plant, the warm water of Beznau and of Gösgen, a nuclear
plant's water for each kilowatt-hour, and the temperature at which the limit is one half (derived).

What is measured is the engine's :func:`carnot_limit.figures`, which the browser port (``simulate/coolingtower.ts``) is held to.
Three cases compare with real plants, and their tolerances are the difference: 5.3 % for Beznau (half its range of 9 to 10 °C), 8 % for
Gösgen's loop, 12.5 % for the evaporated water, whose source spreads from 581 to 845 gallons. They are not to be tightened.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import carnot_limit as engine

_GALLON_L = 3.785411784

_TABLE = Source(
    cite="Wikipedia, “Endoreversible thermodynamics”, table after H. B. Callen (1985): West Thurrock, coal; T_L, T_H, η (Carnot)",
    url="https://en.wikipedia.org/wiki/Endoreversible_thermodynamics",
    quote="25 || 565 || 0.64",
)
_CARNOT = Source(
    cite="Wikipedia, “Carnot's theorem (thermodynamics)”",
    url="https://en.wikipedia.org/wiki/Carnot%27s_theorem_(thermodynamics)",
    quote="is the ratio of the temperature difference between the reservoirs to the hot reservoir temperature",
)
_RESUN = Source(
    cite="Resun AG, “Umweltverträglichkeitsbericht Ersatz Kernkraftwerk Beznau” (December 2008), §4.6, on the two old blocks",
    url="https://pubdb.bfe.admin.ch/de/publication/download/5491",
    quote="Die Rückgabe des erwärmten Kühlwassers in die Aare über die beiden Kühlwasserausläufe am rechten Ufer der "
    "Restwasserstrecke erfolgt mit einer um 9-10 °C erhöhten Temperatur",
)
_SRF = Source(
    cite="SRF, “Wegen der Trockenheit produzieren AKWs weniger Strom”, on Beznau's two blocks",
    url="https://www.srf.ch/news/wirtschaft/kernkraft-in-der-schweiz-akws-kaempfen-mit-der-hitzewelle-aber-nicht-alle",
    quote="Dort werden bei Vollbetrieb rund 40'000 Liter Flusswasser pro Sekunde für die Kühlung benötigt.",
)
_SFOE_BEZNAU = Source(
    cite="Swiss Federal Office of Energy, map of the nuclear power plants, Beznau 1 (Beznau 2 the same)",
    url="https://api3.geo.admin.ch/rest/services/api/MapServer/ch.bfe.kernkraftwerke/3/extendedHtmlPopup?lang=en",
    quote="Nominal thermal output 1130 MW",
)
_SFOE_GOESGEN = Source(
    cite="Swiss Federal Office of Energy, map of the nuclear power plants, Gösgen; net electric output 1010 MWe",
    url="https://api3.geo.admin.ch/rest/services/api/MapServer/ch.bfe.kernkraftwerke/2/extendedHtmlPopup?lang=en",
    quote="Nominal thermal output 3002 MW",
)
_LOOP = Source(
    cite="Wikipedia, “Gösgen Nuclear Power Plant”; of 31.6 m³/s in the loop, 0.4 to 0.7 leave the tower",
    url="https://en.wikipedia.org/wiki/G%C3%B6sgen_Nuclear_Power_Plant",
    quote="the steam is condensed by the tertiary cooling loop, which water is at 22 °C. The output coolant achieves 36 °C",
)
_NREL = Source(
    cite="J. Macknick and others, Environ. Res. Lett. 7, 045802 (2012), table 1: water consumed, gallons per MWh, nuclear, tower "
    "(median, least, most)",
    url="https://doi.org/10.1088/1748-9326/7/4/045802",
    quote="672 581 845",
)


def _with(heat_mw: float, electric_mw: float, **more: float | str) -> engine.Setup:
    """Gösgen's temperatures and the share of the limit that gives this electricity."""
    page = engine.Setup()
    share = electric_mw / heat_mw / engine.limit(page.hot_c, page.cold_c)
    return engine.Setup(heat_mw=heat_mw, share=share, **more)  # type: ignore[arg-type]


_COAL = engine.plant("coal", engine.Setup())
_BEZNAU = _with(2 * 1130.0, 2 * 365.0, cooling="river", river_m3_s=40.0)
_GOESGEN = _with(3002.0, 1010.0)
#: Twice the cooling water's absolute temperature, 2 · 295.15 K.
_HALF = engine.Setup(hot_c=2 * 295.15 - 273.15, share=1.0)

CASES: tuple[Case, ...] = (
    Case(
        key="coal",
        unit="%",
        expected=lambda: 64.0,
        measured=lambda: 100 * engine.figures(_COAL).limit,
        # The table's two digits: 64.4 unrounded.
        tolerance=0.007,
        sources=(_TABLE,),
        setting=asdict(_COAL),
    ),
    Case(
        key="beznau",
        unit="K",
        expected=lambda: 9.5,
        measured=lambda: engine.figures(_BEZNAU).warming_k,
        # The source has 9 to 10: half the range.
        tolerance=0.053,
        sources=(_RESUN, _SRF, _SFOE_BEZNAU),
        setting=asdict(_BEZNAU),
    ),
    Case(
        key="loop",
        unit="MW",
        expected=lambda: 31.6 * (36 - 22) * 4.18,
        measured=lambda: engine.figures(_GOESGEN).waste_mw,
        # The loop carries 93 % of the heat that is no electricity; the plant's own use and rounding are in the rest.
        tolerance=0.08,
        sources=(_LOOP, _SFOE_GOESGEN),
        derived=True,
        setting=asdict(_GOESGEN),
    ),
    Case(
        key="water",
        unit="kg/kWh",
        expected=lambda: 672 * _GALLON_L / 1000,
        measured=lambda: engine.figures(_GOESGEN).evaporated_kg_kwh,
        # A median of six estimates between 581 and 845.
        tolerance=0.125,
        sources=(_NREL,),
        setting=asdict(_GOESGEN),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.figures(_HALF).efficiency,
        tolerance=1e-6,
        sources=(_CARNOT,),
        derived=True,
        setting=asdict(_HALF),
    ),
)
