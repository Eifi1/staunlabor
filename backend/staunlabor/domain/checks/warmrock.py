"""Three degrees warmer every hundred metres, checked: the heat flow over what the rock conducts, the rule of thumb, the air at the summit, low hills by
the textbook's formula, a cut along the Gotthard Base Tunnel, and the rock beneath a valley floor (derived).

Read on 2026-12-26: L. Rybach's paper on the Gotthard's forecast, R. A. Ketcham's on temperatures under hills (2025, open access), Wikipedia's
"Geothermische Tiefenstufe" and "Lapse rate".

The expected values are the sources' formulas worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import geothermal_gradient as engine

_RYBACH = (
    "L. Rybach, “Vorausschauende Geothermik für tiefliegende Tunnelbauten – am Beispiel des Gotthard Basistunnels”, Mitteilungen des IAG BOKU, "
    "p. 61–75"
)
_RYBACH_URL = "https://opac.geologie.ac.at/ais312/dokumente/Mitt_IAG_Boku_11_061_075_RYBACH.pdf"
_KETCHAM = (
    "R. A. Ketcham, “Incorporating topographic deflection effects into thermal history modelling”, Geochronology 7 (2025), "
    "doi 10.5194/gchron-7-449-2025"
)
_KETCHAM_URL = "https://gchron.copernicus.org/articles/7/449/2025/"
_CONDUCTS = Source(
    cite=f"{_RYBACH}, caption of figure 3",
    url=_RYBACH_URL,
    quote="Berechnung hydraulisch-thermisch gekoppelt, Wärmeleitfähigkeit 3.0 Wm⁻¹K⁻¹, Basiswärmefluss 60 mWm⁻².",
)
_GEOTHERM = Source(
    cite=f"{_KETCHAM}, section 3.1, after equation 1",
    url=_KETCHAM_URL,
    quote="the second represents heat flow from depth (the steady-state geotherm g = qm/K)",
)
_RULE = Source(
    cite="Wikipedia (de), “Geothermische Tiefenstufe”, Werte",
    url="https://de.wikipedia.org/wiki/Geothermische_Tiefenstufe",
    quote="eine Erwärmung um ein Kelvin erfolgt in diesem Teil der Kruste durchschnittlich alle 33 Meter bzw. alle 100 Meter steigt die "
    "Temperatur um etwa 3 Kelvin an",
)
_AIR = Source(
    cite="Wikipedia, “Lapse rate”",
    url="https://en.wikipedia.org/wiki/Lapse_rate",
    quote="the International Civil Aviation Organization (ICAO) defines an international standard atmosphere (ISA) with a temperature "
    "lapse rate of 6.50 °C/km (3.56 °F or 1.98 °C/1,000 ft) from sea level to 11 km",
)
_WAVES = Source(
    cite=f"{_KETCHAM}, equation 1, after Turcotte and Schubert, Geodynamics (1982), equation 4-66",
    url=_KETCHAM_URL,
    quote="the third reflects the transition in thermal gradient from the atmospheric lapse rate at the surface to the steady-state "
    "geotherm as a function of wavelength, dropping by factor of 1/e for every λ/2π increase in depth.",
)
_CUT = Source(
    cite=f"{_RYBACH}, figure 3: a cut along the tunnel, “rein konduktiv (‘trocken’)”; the curve's highest point read off as 38 °C",
    url=_RYBACH_URL,
    quote="Einfluss der hydraulischen Leitfähigkeit auf die Felstemperaturprognose.",
)

_PAGE = engine.Setup()
_FLAT = engine.Setup(depth_m=1000.0, relief_m=0.0, flow_mw_m2=90.0)
_PLAIN = engine.Setup(relief_m=0.0)
_HILLS = engine.Setup(relief_m=400.0, width_km=40.0)
_VALLEY = engine.Setup(place=0.0)


def _hills_c() -> float:
    """Hills of 200 m up and down around 2800 m, 40 km apart; the tunnel is 2250 m under their middle."""
    fades = math.exp(-2 * math.pi * 2.25 / 40)
    return (15 - 6.5 * 2.8) + 20 * 2.25 + (20 - 6.5) * 0.2 * fades


def _valley_c() -> float:
    """The page's mountain beneath its valley floor, all heights in km."""
    wave = 2 * math.pi / 20
    share = math.exp(-wave * 1.6)
    # The summit and the valley floor over and under the level the wave swings about, and the wave's own height.
    up, down = 1.6 / (1 + share), 1.6 * share / (1 + share)
    height = down * math.exp(wave * down)
    deep = 2.45 - up
    return (15 - 6.5 * (3 - up)) + 20 * deep - (20 - 6.5) * height * math.exp(-wave * deep)


CASES: tuple[Case, ...] = (
    Case(
        key="flow",
        unit="K/km",
        expected=lambda: 60 / 3.0,
        measured=lambda: engine.figures(_PLAIN).gradient_k_km,
        tolerance=1e-9,
        sources=(_CONDUCTS, _GEOTHERM),
        setting=asdict(_PLAIN),
    ),
    Case(
        key="rule",
        unit="K",
        expected=lambda: 3.0,
        measured=lambda: engine.figures(_FLAT).per_100_m_k or 0.0,
        tolerance=1e-9,
        sources=(_RULE,),
        setting=asdict(_FLAT),
    ),
    Case(
        key="summit",
        unit="°C",
        expected=lambda: 15 - 6.5 * 3,
        measured=lambda: engine.figures(_PAGE).top_c,
        tolerance=1e-9,
        sources=(_AIR,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="hills",
        unit="°C",
        expected=_hills_c,
        measured=lambda: engine.figures(_HILLS).rock_c or 0.0,
        # The textbook holds the ground's temperature only for hills far lower than wide.
        tolerance=3e-3,
        sources=(_WAVES,),
        setting=asdict(_HILLS),
    ),
    Case(
        key="gotthard",
        unit="°C",
        expected=lambda: 38.0,
        measured=lambda: engine.figures(_PAGE).rock_c or 0.0,
        # Read off a printed curve to half a degree; the page's mountain is one even wave, that one has the real heights
        # and ground temperatures from measured data.
        tolerance=0.03,
        sources=(_CUT, _CONDUCTS),
        setting=asdict(_PAGE),
    ),
    Case(
        key="valley",
        unit="°C",
        expected=_valley_c,
        measured=lambda: engine.figures(_VALLEY).rock_c or 0.0,
        tolerance=1e-9,
        sources=(_WAVES, _AIR),
        derived=True,
        setting=asdict(_VALLEY),
    ),
)
