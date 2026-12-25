"""Dry ice, checked: where it turns to gas under one atmosphere, against Bedford and others' value as Span and Wagner
give it; the least pressure with a liquid, against Angus and others' triple point in NIST's WebBook; the ice's own
pressure at 180 K, against NIST's Antoine equation for Giauque and Egan's measurements of 1937; the boiling point under
60 atmospheres, against the CRC Handbook's table as Wikipedia has it; the gas of a kilogram at 20 °C, against NIST's
fluid tables; and that gas in a small room (derived).

The engine's three curves are Span and Wagner's (1996), read in NIST's own scan of the paper; the first four cases hold
them to values that others measured or fitted. The room's formula is stated by no source read: it is derived, and says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dry_ice as engine

_WEBBOOK = "https://webbook.nist.gov/cgi/cbook.cgi?ID=C124389&Mask=4"

_SPAN = Source(
    cite="R. Span, W. Wagner, “A New Equation of State for Carbon Dioxide Covering the Fluid Region from the "
    "Triple-Point Temperature to 1100 K at Pressures up to 800 MPa”, J. Phys. Chem. Ref. Data 25 (1996) 1509, §3.4",
    url="https://srd.nist.gov/JPCRD/jpcrd516.pdf",
    quote="Bedford et al. concluded that the most recent value for the sublimation temperature at normal pressure "
    "(p0=0.101325 MPa) is T=194.6857 K±0.0030 K; iteration with Eq. (3.12) yields T=194.6855 K.",
)
_TRIPLE = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Carbon dioxide”, Phase change data",
    url=_WEBBOOK,
    quote="P triple 5.185 bar N/A Angus, Armstrong, et al., 1976 Uncertainty assigned by TRC = 0.005 bar; TRC",
)
_LIQUID = Source(
    cite="Wikipedia, “Carbon dioxide”, §Physical properties",
    url="https://en.wikipedia.org/wiki/Carbon_dioxide",
    quote="Liquid carbon dioxide forms only at pressures above 0.51795(10) MPa (5.11177(99) atm)",
)
_ANTOINE = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Carbon dioxide”, Antoine Equation Parameters",
    url=_WEBBOOK,
    quote="log10(P) = A − (B / (T + C)) P = vapor pressure (bar) T = temperature (K) … 154.26 to 195.89 6.81228 "
    "1301.679 -3.494 Giauque and Egan, 1937",
)
_TABLE = Source(
    cite="Wikipedia, “Carbon dioxide (data page)”, §Vapor pressure of solid and liquid (CRC Handbook of Chemistry and "
    "Physics, 44th ed.)",
    url="https://en.wikipedia.org/wiki/Carbon_dioxide_(data_page)",
    quote="T in °C … −18.9 5.9 22.4 … P in atm (2sf, derived from mm Hg) … 20 40 60 … P in kPa (derived from mm Hg / "
    "atm) … 2026.5 4053 6079.5",
)
_FLUID = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, carbon dioxide at 1.01325 bar",
    url="https://webbook.nist.gov/cgi/fluid.cgi?Action=Data&Wide=on&ID=C124389&Type=IsoBar&Digits=5&P=1.01325"
    "&THigh=20&TLow=20&TInc=1&RefState=DEF&TUnit=C&PUnit=bar&DUnit=kg%2Fm3",
    quote="Temperature (C) Pressure (bar) Density (kg/m3) Volume (m3/kg) … 20.000 1.0132 1.8393 0.54367 … vapor",
)
_ROOM = Source(
    cite="Bundesinstitut für Risikobewertung, “Trockeneis: Kohlendioxid-Vergiftungen sind möglich”, Stellungnahme "
    "Nr. 047/2020, §4",
    url="https://www.bfr.bund.de/cm/343/trockeneis-kohlendioxidvergiftungen-sind-moeglich.pdf",
    quote="Größe des Raums, Belüftung: je kleiner und weniger belüftet der Raum (z. B. Badezimmer, Kfz, bei Kfz auch "
    "Ladung beachten), desto größer die Erhöhung der CO2-Konzentration in der Luft",
)

_HARM = Source(
    cite="Bundesinstitut für Risikobewertung, “Trockeneis: Kohlendioxid-Vergiftungen sind möglich”, Stellungnahme "
    "Nr. 047/2020, summary",
    url="https://www.bfr.bund.de/cm/343/trockeneis-kohlendioxidvergiftungen-sind-moeglich.pdf",
    quote="Ab ca. 5 % wirkt CO2 narkotisch, oberhalb von ca. 8 - 10 % CO2 in der Atemluft kann es zur "
    "Bewusstlosigkeit und zum Tod durch Ersticken innerhalb weniger Minuten führen.",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {"pressure_bar": 1.01325, "celsius": -110.0, "ice_kg": 1.0, "room_m3": 10.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="normal",
        unit="K",
        expected=lambda: 194.6857,
        measured=lambda: engine.figures(engine.Setup()).changes[0].celsius + 273.15,
        # The measurement's own uncertainty, 0.0030 K.
        tolerance=1.6e-5,
        sources=(_SPAN,),
        setting=_setting(),
    ),
    Case(
        key="triple",
        unit="bar",
        expected=lambda: 5.185,
        measured=lambda: engine.figures(engine.Setup()).liquid_from_bar,
        # Two measurements of one pressure, 0.0055 bar apart; the older is given to 0.005 bar.
        tolerance=2e-3,
        sources=(_TRIPLE, _LIQUID),
        setting=_setting(pressure_bar=5.185),
    ),
    Case(
        key="own",
        unit="bar",
        # 10^(6.81228 − 1301.679/176.506) = 0.27389 bar.
        expected=lambda: 10 ** (6.81228 - 1301.679 / (180 - 3.494)),
        measured=lambda: engine.figures(engine.Setup(celsius=180 - 273.15)).own_bar,
        # NIST's three-number fit to measurements of 1937 against a fit to newer ones: 0.6 % apart.
        tolerance=1e-2,
        sources=(_ANTOINE,),
        setting=_setting(celsius=-93.15),
    ),
    Case(
        key="bottle",
        unit="K",
        # 60 atm is 60.795 bar: 22.4 °C.
        expected=lambda: 22.4 + 273.15,
        measured=lambda: engine.figures(engine.Setup(pressure_bar=60.795)).changes[1].celsius + 273.15,
        # The old table and the newer curve lie 0.14 K apart.
        tolerance=1e-3,
        sources=(_TABLE,),
        setting=_setting(pressure_bar=60.795, celsius=22.0),
    ),
    Case(
        key="volume",
        unit="L",
        expected=lambda: 543.67,
        measured=lambda: engine.figures(engine.Setup()).gas_l,
        # The page counts an ideal gas; the real one is 0.5 % denser.
        tolerance=1e-2,
        sources=(_FLUID,),
        setting=_setting(),
    ),
    Case(
        key="room",
        unit="",
        # 1/0.0440098 mol · 8.314462618 · 293.15 K / 101325 Pa = 0.546585 m³; 1 − e^(−0.0546585) = 0.053192.
        expected=lambda: 1 - math.exp(-8.314462618 * 293.15 / (0.0440098 * 101_325) / 10),
        measured=lambda: engine.figures(engine.Setup()).share,
        # The same formula by another hand: rounding only.
        tolerance=1e-9,
        sources=(_ROOM, _HARM, _FLUID),
        derived=True,
        setting=_setting(),
    ),
)
