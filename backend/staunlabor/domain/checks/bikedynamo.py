"""Light from the wheel, checked: the hub Magdowski measured, without a lamp and short-circuited, against his readings;
his own reckoning of a headlamp at 18 km/h; the rear lamp left alone, against his 12 V; the speed at which a lamp has
the √2-th part of its limit, after Schmidt; and what the wheel gives, against the heat in copper, iron and lamp (derived).

The four numbers of the circuit are Magdowski's fit to the first two rows of readings, so ``open`` and ``short`` say how
well it fits, not that it foretells; the headlamp's row was not fitted. His paper was read in a copy on a Hungarian
electronics forum; the university's own was not found. Expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bicycle_dynamo as engine

_M_CITE = "M. Magdowski, “Modellierung eines Nabendynamos” (examination paper, University of Magdeburg, winter 2006/07)"
_M_URL = "https://hobbielektronika.hu/forum/getfile.php?id=183709"
_S_CITE = "W. Schmidt, “Aufbau und Wirkungsweise von Fahrradlichtmaschinen”, Fahrradzukunft 1 (April 2006)"
_S_URL = "https://fahrradzukunft.de/1/wirkungsweise-fahrradlichtmaschinen"

_FIT = Source(
    cite=f"{_M_CITE}, p. 9",
    url=_M_URL,
    quote="daraus ergeben sich folgende Modellparameter: Spannungsfaktor kU=0,0861 Vs; innere Induktivität Li=0,1076 H; "
    "Ummagnetisierungswiderstand RFe=76,581 Ω; Ersatzinnenwiderstand Ri=7,3633 Ω",
)
_OPEN = Source(
    cite=f"{_M_CITE}, p. 5, “Messung der Leerlaufkennlinie”",
    url=_M_URL,
    quote="U in V (gemessen) 40,50; f in Hz (gemessen) 91,7; v in km/h (berechnet) 47,2",
)
_SHORT = Source(
    cite=f"{_M_CITE}, p. 6, “Messung der Kurzschlusskennlinie”",
    url=_M_URL,
    quote="v in km/h (gemessen) 40,5; I in A (gemessen) 0,71",
)
_LAMP = Source(
    cite=f"{_M_CITE}, p. 11, “Verifikation mit dem Modell”",
    url=_M_URL,
    quote="v in km/h 18,0; f in Hz 35,0; Uq in V 18,93; Zges in Ω 32,71; Iges in A 0,58; IL in A 0,408; UL in V 10,07 "
    "[…] RL in Ω (linearisiert) 24,67",
)
_REAR = Source(
    cite=f"{_M_CITE}, p. 14",
    url=_M_URL,
    quote="bei 15 km/h: […] liegen bei Ausfall des Vorderlichts 12 V anstatt 6 V am Rücklicht an",
)
_CIRCUIT = Source(
    cite=f"{_S_CITE}, “Elektrisches Verhalten der Klauenpolgeneratoren”",
    url=_S_URL,
    quote="Es beschreibt den Generator als Spannungsquelle, die eine Sinusspannung liefert, deren Frequenz f und "
    "Effektivwert der Drehzahl proportional sind. In Reihe dazu werden der ohmsche Innenwiderstand Ri und die innere "
    "Induktivität Li angenommen. Der ansteigenden Quellenspannung steht damit ein ebenfalls drehzahlproportionaler "
    "Innenwiderstand Xi = 2πf Li […] gegenüber",
)
_HALF = Source(
    cite=f"{_S_CITE}, “Elektrisches Verhalten der Klauenpolgeneratoren”",
    url=_S_URL,
    quote="die Größe I∞ ∙ Ra ist die Grenzspannung für hohe Geschwindigkeit, v1/2 die Geschwindigkeit, bei der die halbe "
    "Grenzleistung bzw. der √2-te Teil der Grenzspannung erreicht wird",
)
_LOSSLESS = Source(
    cite=f"{_S_CITE}, “Verluste”",
    url=_S_URL,
    quote="dass die Begrenzung des Stromes (und damit der Spannung) nicht wie oft angenommen durch »Verbraten« "
    "überschüssiger Energie erfolgt, sondern durch die verlustlos funktionierende stromdrosselnde Wirkung der inneren "
    "Induktivität",
)

#: The paper's numbers by hand, not the engine's.
_K, _L, _FE, _CU, _R, _PAIRS = 0.0861, 0.1076, 76.581, 7.3633, 0.318, 14


def _km_h(hz: float) -> float:
    """The speed at which the voltage alternates ``hz`` times a second: 28 poles, 14 pairs, one turn of the wheel."""
    return 3.6 * 2 * math.pi * _R * hz / _PAIRS


def _beside(load: float) -> float:
    return 1 / (1 / _FE + 1 / (_CU + load))


def _limit_v(load: float) -> float:
    """``k/L`` through the coil, the part past the iron through the lamp, times the lamp."""
    return _K / _L * _FE / (_FE + _CU + load) * load


#: The speed at which the coil's reactance is as large as the resistance, for 12 Ω.
_HALF_KM_H = _km_h(_beside(12.0) / _L / (2 * math.pi))


def _heat_w() -> float:
    """At 30 km/h with 12 Ω: ``U_q²·R/(R² + X²)``, the source's voltage times the part of the current in step with it."""
    omega = 30 / 3.6 / _R * _PAIRS
    r = _beside(12.0)
    return (_K * omega) ** 2 * r / (r * r + (omega * _L) ** 2)


def _ride(speed: float, load: float) -> engine.Ride:
    return engine.Ride(speed_km_h=speed, load_ohm=load)


def _setting(speed: float, load: float) -> dict[str, float | str]:
    return dict(asdict(_ride(speed, load)))


def _sum_w() -> float:
    f = engine.figures(_ride(30.0, 12.0))
    return f.copper_w + f.iron_w + f.lamp_w


CASES: tuple[Case, ...] = (
    Case(
        key="open",
        unit="V",
        expected=lambda: 40.5,
        measured=lambda: engine.figures(_ride(_km_h(91.7), 12.0)).open_v,
        # A reading at the end of the fitted row, where the fit is at its worst.
        tolerance=0.05,
        sources=(_OPEN, _FIT),
        setting=_setting(_km_h(91.7), 12.0),
    ),
    Case(
        key="short",
        unit="A",
        expected=lambda: 0.71,
        measured=lambda: engine.figures(_ride(40.5, 0.0)).lamp_a,
        # A reading of two digits, one of those fitted.
        tolerance=0.025,
        sources=(_SHORT, _FIT),
        setting=_setting(40.5, 0.0),
    ),
    Case(
        key="headlamp",
        unit="V",
        expected=lambda: 10.07,
        measured=lambda: engine.figures(_ride(_km_h(35.0), 24.67)).lamp_v,
        # The paper's four digits.
        tolerance=1e-3,
        sources=(_LAMP, _FIT),
        setting=_setting(_km_h(35.0), 24.67),
    ),
    Case(
        key="rear",
        unit="V",
        expected=lambda: 12.0,
        measured=lambda: engine.figures(_ride(15.0, 60.0)).lamp_v,
        # The paper reads two digits off its chart.
        tolerance=0.03,
        sources=(_REAR,),
        setting=_setting(15.0, 60.0),
    ),
    Case(
        key="half",
        unit="V",
        expected=lambda: _limit_v(12.0) / math.sqrt(2),
        measured=lambda: engine.figures(_ride(_HALF_KM_H, 12.0)).lamp_v,
        tolerance=1e-9,
        sources=(_HALF, _FIT),
        setting=_setting(_HALF_KM_H, 12.0),
        derived=True,
    ),
    Case(
        key="heat",
        unit="W",
        expected=_heat_w,
        measured=_sum_w,
        tolerance=1e-9,
        sources=(_LOSSLESS, _CIRCUIT),
        setting=_setting(30.0, 12.0),
        derived=True,
    ),
)
