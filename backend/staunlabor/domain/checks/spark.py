"""When does the spark jump?, checked: Paschen's law's least voltage for air
over a centimetre, from English Wikipedia's formula and its minimum with German
Wikipedia's constants and the cathode's γ = 10⁻² from Lux's handbook; the same
formula at the least voltage measured (Naidu, in Lux's handbook; English
Wikipedia); at Paschen's own product of 7.5 cm of mercury times centimetres
(1889, read from the scan); at the page's start, a centimetre at normal
pressure; the wall below which no voltage makes the gap break down (derived,
the formula's denominator at naught); and the pressure at which 1 kV first
lights the gap as the pump draws the air out (derived, the formula turned round).

The task's references were written from memory. Lieberman and Lichtenberg's
book and Husain and Nema's paper (the source English Wikipedia gives for its
constants) were not read; Dakin's measured curve (*Electra* 32, 1974) could not
be reached. German Wikipedia's table (after Lehr and Ron, 2017) gives the six
gases' A and B in one unit with the range of E/p each was fitted over; English
Wikipedia's air constants (11.25 and 273.75) differ by 3 %, Raizer's (15 and
365 per torr, in Helling and colleagues' table) are the English ones. Paschen's
paper measured only right of the minimum, between balls of 1 cm radius.

There is no time loop: the page draws the browser port (``simulate/spark.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import paschen as engine

_URL_EN = "https://en.wikipedia.org/wiki/Paschen%27s_law"
_URL_LUX = "https://web.archive.org/web/20111016014127/http://home.earthlink.net/~jimlux/hv/paschen.htm"
_CITE_LUX = "J. Lux, “Gaseous Breakdown & Paschen's Law”, High Voltage Experimenter's Handbook (1997, archived 2011)"
_URL_PASCHEN = "https://web.archive.org/web/20041206233743/http://www.luxfamily.com:80/hv/paschen.pdf"
_CITE_PASCHEN = (
    "F. Paschen, “Ueber die zum Funkenübergang in Luft, Wasserstoff und Kohlensäure bei verschiedenen Drucken "
    "erforderliche Potentialdifferenz”, Ann. Phys. 273, 69–96 (1889), doi:10.1002/andp.18892730505 (the scan)"
)

_LAW = Source(
    cite="Wikipedia, “Paschen's law”, §Paschen curve",
    url=_URL_EN,
    quote="Paschen found that breakdown voltage was described by the equation V_B = Bpd/(ln(Apd) − ln[ln(1 + "
    "1/γ_se)]) where V_B is the breakdown voltage in volts, p is the pressure in pascals, d is the gap distance in "
    "meters, γ_se is the secondary-electron-emission coefficient (the number of secondary electrons produced per "
    "incident positive ion), A is the saturation ionization in the gas at a particular E/p (electric field/pressure), "
    "and B is related to the excitation and ionization energies.",
)
_MINIMUM = Source(
    cite="Wikipedia, “Paschen's law”, §Paschen curve",
    url=_URL_EN,
    quote="The graph of this equation is the Paschen curve. By differentiating it with respect to pd and setting the "
    "derivative to zero, the minimal voltage can be found. This yields pd = e · ln(1 + 1/γ_se)/A",
)
_TABLE = Source(
    cite="Wikipedia (de), “Paschen-Gesetz”, §Werte der Konstanten (after J. Lehr, P. Ron, Foundations of Pulsed "
    "Power Technology, 2017)",
    url="https://de.wikipedia.org/wiki/Paschen-Gesetz",
    quote="Typische Werte für die Konstanten A und B einiger Gase: Gas | A (1/(Pa m)) | B (V/(Pa m)) | Gültigkeit "
    "E/p (V/(Pa m)) … Luft | 10,95 | 273,8 | 75 – 600",
)
_GAMMA_AIR = Source(
    cite=_CITE_LUX,
    url=_URL_LUX,
    quote="gamma is the (poorly known) secondary ionization coefficient. For air: A = 15 cm-1 Torr-1 B = 365 Vcm-1 "
    "Torr-1 and gamma = 10-2 … above data taken from Bazelyan, p.32",
)
_LEAST_LUX = Source(
    cite=f"{_CITE_LUX}, data from Naidu, p. 27",
    url=_URL_LUX,
    quote="Minimum sparking potential for various gases Gas | Vs min (V) | pd at Vs min (torr cm) Air | 327 | 0.567",
)
_LEAST_EN = Source(
    cite="Wikipedia, “Paschen's law”, §Paschen curve",
    url=_URL_EN,
    quote="and predicts the occurrence of a minimal breakdown voltage for pd = 7.5×10⁻⁶ m·atm. This is 327 V in air "
    "at standard atmospheric pressure at a distance of 7.5 μm.",
)
_LEAST_DE = Source(
    cite="Wikipedia (de), “Paschen-Gesetz”, §Inhalt des Gesetzes",
    url="https://de.wikipedia.org/wiki/Paschen-Gesetz",
    quote="Sie besitzt ein Minimum für kleine pd-Werte, das für Luft bei 340 V bei ca. 7,3 bar·µm … liegt.",
)
_TORR_UNIT = Source(
    cite="Wikipedia, “Torr”",
    url="https://en.wikipedia.org/wiki/Torr",
    quote="The torr (symbol: Torr) is a unit of pressure based on an absolute scale, defined as exactly 1/760 of a "
    "standard atmosphere (101325 Pa).",
)
_PASCHEN_LAW = Source(
    cite=f"{_CITE_PASCHEN}, p. 90",
    url=_URL_PASCHEN,
    quote="Für dasselbe Medium ist das Product P.δ aus Druck und Funkenstrecke die für das Entladungspotential "
    "massgebende Grösse. … Die Temperatur t des Gases war bei den Messungen durchschnittlich 20° C. P bedeutet den "
    "Gasdruck in cm Quecksilber von 0°.",
)
_PASCHEN_TABLE = Source(
    cite=f"{_CITE_PASCHEN}, p. 89",
    url=_URL_PASCHEN,
    quote="Luft P.δ = 7,5 | P | δ | V | 10 | 0,75 | 16,23 | 15 | 0,50 | 16,54 | 20 | 0,38 | 16,75 | 25 | 0,30 | 17,00 "
    "| 30 | 0,25 | 16,83 | 40 | 0,187 | 16,86 | 50 | 0,15 | 16,68 | 75 | 0,10 | 16,33 | Mittel | 16,65",
)
_PASCHEN_UNIT = Source(
    cite=f"{_CITE_PASCHEN}, p. 69",
    url=_URL_PASCHEN,
    quote="eignet sich das Righi'sche Reflexionselectrometer wegen der continuirlichen Ablesung und der Leichtigkeit, "
    "zwischen weiten Grenzen (von 3 bis ca. 90 electrostatischen absoluten C.-G.-S.-Einheiten) sich je nach Bedarf "
    "empfindlich oder unempfindlich justiren zu lassen",
)
_STATVOLT_UNIT = Source(
    cite="Wikipedia, “Statvolt”",
    url="https://en.wikipedia.org/wiki/Statvolt",
    quote="The statvolt is a unit of voltage and electrical potential used in the CGS-ESU and gaussian systems of "
    "units. In terms of its relation to the SI units, one statvolt corresponds to c_cgs 10⁻⁸ volt, i.e. to "
    "299.792458 volts.",
)
_FIELD = Source(
    cite="Wikipedia, “Electrical breakdown”, §Gases",
    url="https://en.wikipedia.org/wiki/Electrical_breakdown",
    quote="Although air is normally an excellent insulator, when stressed by a sufficiently high voltage (an electric "
    "field of about 3 MV/m or 3 kV/mm), air can begin to break down, becoming partially conductive. Across relatively "
    "small gaps, breakdown voltage in air is a function of gap length times pressure.",
)
_INFINITE = Source(
    cite="Wikipedia, “Paschen's law”, §Long gaps",
    url=_URL_EN,
    quote="The equation loses accuracy for gaps under about 10 μm in air at one atmosphere and incorrectly predicts an "
    "infinite arc voltage at a gap of about 2.7 μm.",
)

#: The sources' numbers, written out again by hand, not taken from the engine:
#: German Wikipedia's air, Lux's γ, the atmosphere, the torr, the statvolt.
_A = 10.95
_B = 273.8
_GAMMA = 0.01
_ATM = 101_325.0
_TORR = 101_325.0 / 760
_STATVOLT = 299.792458
#: The page's tube: a centimetre between the discs, a supply of 1 kV.
_CM = 0.01
_SUPPLY = 1000.0
#: Paschen's eight sparks at P·δ = 7.5 (p. 89): his first, 10 cm of mercury and 0.75 cm, and their mean.
_PASCHEN_P_CMHG = 10.0
_PASCHEN_GAP_M = 0.0075
_PASCHEN_MEAN = 16.65
_PASCHEN_EIGHT = (16.23, 16.54, 16.75, 17.00, 16.83, 16.86, 16.68, 16.33)
#: Naidu's least voltage for air and its p·d, torr·cm.
_LEAST_V = 327.0
_LEAST_TORR_CM = 0.567


def _lnln() -> float:
    """``ln[ln(1 + 1/γ)]``, the formula's second logarithm."""
    return math.log(math.log(1 + 1 / _GAMMA))


def _law_v(pd: float) -> float:
    """The source's ``V_B = B·pd/(ln(A·pd) − ln[ln(1 + 1/γ)])``, p·d in Pa·m."""
    return _B * pd / (math.log(_A * pd) - _lnln())


def _least_pd() -> float:
    """The source's ``pd = e·ln(1 + 1/γ)/A``."""
    return math.e * math.log(1 + 1 / _GAMMA) / _A


def _lights_at(volts: float) -> float:
    """The p·d at which the formula's voltage falls to ``volts`` on the right of
    its minimum: the formula turned round, ``pd = V·(ln(A·pd) − ln[ln(1 + 1/γ)])/B``,
    iterated from ``V/B``, where each step shrinks the error to a third."""
    pd = volts / _B
    for _ in range(200):
        pd = volts * (math.log(_A * pd) - _lnln()) / _B
    return pd


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: air, a centimetre, normal pressure,
    γ = 10⁻², a supply of 1 kV, and what the case changes."""
    out: dict[str, float | str] = {
        "gas": "air",
        "gap_m": _CM,
        "pressure_pa": _ATM,
        "gamma": _GAMMA,
        "supply_v": _SUPPLY,
    }
    out.update(values)
    return out


def _figures(**values: float | str) -> engine.SparkFigures:
    """The engine's figures for a case's setting."""
    s = _setting(**values)
    return engine.figures(
        engine.Tube(
            gas=str(s["gas"]),
            gap_m=float(s["gap_m"]),
            pressure_pa=float(s["pressure_pa"]),
            gamma=float(s["gamma"]),
            supply_v=float(s["supply_v"]),
        )
    )


def _measured_v(**values: float | str) -> float:
    """The breakdown voltage the page shows for a case's setting."""
    v = _figures(**values).breakdown_v
    if v is None:
        raise ValueError("the case's setting lies left of the wall")
    return v


#: Where the cases set the pressure: the formula's least, Naidu's measured least,
#: Paschen's 10 cm of mercury, just left of the wall, just inside the 1 kV glow.
_AT_LEAST_PA = _least_pd() / _CM
_AT_MEASURED_PA = _LEAST_TORR_CM * _TORR / 100 / _CM
_AT_PASCHEN_PA = _PASCHEN_P_CMHG * 10 * _TORR
_LEFT_OF_WALL_PA = 40.0
_IN_GLOW_PA = 1200.0


CASES: tuple[Case, ...] = (
    Case(
        key="least",
        unit="V",
        # pd = e · ln 101 / 10.95 = 1.1457 Pa·m, 114.6 Pa over a centimetre; V = 273.8 · 1.1457 = 313.7 V.
        expected=lambda: _law_v(_least_pd()),
        measured=lambda: _figures(pressure_pa=_AT_LEAST_PA).least_v,
        # The same formula by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_LAW, _MINIMUM, _TABLE, _GAMMA_AIR),
        setting=_setting(pressure_pa=_AT_LEAST_PA),
    ),
    Case(
        key="measured_least",
        unit="V",
        # Naidu's 327 V at 0.567 torr·cm, 0.756 Pa·m: the formula gives 354.3 V there, 8.3 % more.
        expected=lambda: _LEAST_V,
        measured=lambda: _measured_v(pressure_pa=_AT_MEASURED_PA),
        # The least voltage hangs on the cathode's γ and its surface, which the
        # measurement does not name; German Wikipedia puts it at 340 V. A tenth.
        tolerance=0.1,
        sources=(_LEAST_LUX, _LEAST_EN, _LEAST_DE, _TORR_UNIT, _LAW, _TABLE, _GAMMA_AIR),
        setting=_setting(pressure_pa=_AT_MEASURED_PA),
    ),
    Case(
        key="paschen",
        unit="V",
        # 16.65 statvolt · 299.792458 = 4991.5 V at 7.5 cm·cmHg, 99.99 Pa·m; the formula gives 5005.9 V.
        expected=lambda: _PASCHEN_MEAN * _STATVOLT,
        measured=lambda: _measured_v(gap_m=_PASCHEN_GAP_M, pressure_pa=_AT_PASCHEN_PA),
        # As far as Paschen's own eight sparks lie from their mean: 16.23 is 2.5 % under it.
        tolerance=max(abs(v / _PASCHEN_MEAN - 1) for v in _PASCHEN_EIGHT),
        sources=(_PASCHEN_LAW, _PASCHEN_TABLE, _PASCHEN_UNIT, _STATVOLT_UNIT, _TORR_UNIT, _LAW, _TABLE),
        setting=_setting(gap_m=_PASCHEN_GAP_M, pressure_pa=_AT_PASCHEN_PA),
    ),
    Case(
        key="centimetre",
        unit="V",
        # 273.8 · 1013.25/(ln(10.95 · 1013.25) − ln ln 101) = 35,637 V, 3.56 MV/m; measured is about 3 MV/m.
        expected=lambda: _law_v(_ATM * _CM),
        measured=lambda: _measured_v(),
        tolerance=1e-9,
        sources=(_LAW, _TABLE, _GAMMA_AIR, _FIELD),
        setting=_setting(),
    ),
    Case(
        key="wall",
        unit="Pa",
        # ln 101/10.95 = 0.4215 Pa·m: 42.15 Pa over a centimetre; below it the formula's voltage is past all bounds.
        expected=lambda: math.log(1 + 1 / _GAMMA) / _A / _CM,
        measured=lambda: _figures(pressure_pa=_LEFT_OF_WALL_PA).wall_pa,
        tolerance=1e-9,
        sources=(_LAW, _INFINITE, _TABLE, _GAMMA_AIR),
        derived=True,
        setting=_setting(pressure_pa=_LEFT_OF_WALL_PA),
    ),
    Case(
        key="glow",
        unit="Pa",
        # The formula turned round for 1000 V: 12.33 Pa·m, 1233 Pa over a centimetre.
        expected=lambda: _lights_at(_SUPPLY) / _CM,
        measured=lambda: _figures(pressure_pa=_IN_GLOW_PA).high_pa or math.nan,
        # Iterated against halved: only the last bits may differ.
        tolerance=1e-9,
        sources=(_LAW, _TABLE, _GAMMA_AIR),
        derived=True,
        setting=_setting(pressure_pa=_IN_GLOW_PA),
    ),
)
