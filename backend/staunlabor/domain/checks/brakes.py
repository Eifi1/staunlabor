"""Twice as fast, four times as far, checked: the ways of the Swiss Council for Accident
Prevention's own table, at 50, 60 and 100 km/h, and what it says of 30 against 50; the
speed left without a reaction time on ice; and the grip of a wheel locked on wet asphalt.

What is measured is the engine's :func:`figures`; what is expected is written out by
hand here, from the sources' numbers or from one line of arithmetic the engine does
not use.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import braking_distance as engine

_CITE_BFU = "BFU, Beratungsstelle für Unfallverhütung (R. Allenbach), “Bremswegberechnungen”, 2022"
_URL_BFU = "https://commons.wikimedia.org/wiki/File:Bremswegberechnungen_Parameter_und_Doku_BFU.pdf"

_ASSUMED = Source(
    cite=_CITE_BFU + ", §1.2",
    url=_URL_BFU,
    quote="Personenwagen auf trockener Fahrbahn → Verzögerung = 9,8 m/s² bzw. Reibungszahl = 1,0 … Reaktionszeit: "
    "2 Sekunden",
)
_FIFTY = Source(
    cite=_CITE_BFU + ", §1.2",
    url=_URL_BFU,
    quote="Geschwindigkeit [km/h] | Reaktionsweg [m] | Bremsweg [m] | Anhalteweg [m] … 50 | 27,8 | 9,8 | 37,6",
)
_SIXTY = Source(
    cite=_CITE_BFU + ", Tabelle 1",
    url=_URL_BFU,
    quote="Bremsweg [m] bei trockener Fahrbahn … 60 km/h | PW 14,2",
)
_HUNDRED = Source(
    cite=_CITE_BFU + ", §1.2",
    url=_URL_BFU,
    quote="Geschwindigkeit [km/h] | Reaktionsweg [m] | Bremsweg [m] | Anhalteweg [m] … 100 | 55,6 | 39,3 | 94,9",
)
_THIRTY = Source(
    cite="BFU, “Mit Tempo 30 die Verkehrssicherheit erhöhen”, 2023, p. 8",
    url="https://www.bfu.ch/media/3ilcbwuj/2023-11-09_tempo_30_fakten_de_fin.pdf",
    quote="Dort, wo ein Auto mit einer Ausgangsgeschwindigkeit von 30 km/h nach einer Vollbremsung zum Stillstand "
    "kommt, befindet sich das Auto mit 50 km/h noch in der Reaktionsphase.",
)
_WAY = Source(
    cite=_CITE_BFU + ", §2",
    url=_URL_BFU,
    quote="Reaktionsweg s_r = v · t_r … Bremsweg s_b = v²/(2 · g · μ)",
)
_FORMULA = Source(
    cite="Wikipedia, “Hans B. Pacejka”, §Magic Formula tire models",
    url="https://en.wikipedia.org/wiki/Hans_B._Pacejka",
    quote="The general form of the Magic Formula, given by Pacejka, is: y = D · sin{C · arctan[Bx − E · (Bx − "
    "arctan(Bx))]}",
)
_CONSTANTS = Source(
    cite="x-engineer.org, “Tire model for longitudinal forces”",
    url="https://x-engineer.org/tire-model-longitudinal-forces/",
    quote="Surface | B | C | D | E … Wet tarmac | 12 | 2.3 | 0.82 | 1",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's two cars, and what the case changes."""
    out: dict[str, float | str] = {
        "slow_kmh": 50.0,
        "more_kmh": 10.0,
        "reaction_s": 2.0,
        "road": "dry",
        "brakes": "abs",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="fifty",
        unit="m",
        expected=lambda: 37.6,
        measured=lambda: engine.figures(engine.Cars()).slow.stop_m,
        # The table is rounded to 0.1 m; the page has 37.613.
        tolerance=1.4e-3,
        sources=(_FIFTY, _ASSUMED),
        setting=_setting(),
    ),
    Case(
        key="sixty",
        unit="m",
        expected=lambda: 14.2,
        measured=lambda: engine.figures(engine.Cars()).fast.braking_m,
        # Rounded to 0.1 m; the page has 14.163.
        tolerance=3.6e-3,
        sources=(_SIXTY, _ASSUMED),
        setting=_setting(),
    ),
    Case(
        key="hundred",
        unit="m",
        expected=lambda: 39.3,
        measured=lambda: engine.figures(engine.Cars(more_kmh=50.0)).fast.braking_m,
        # Rounded to 0.1 m; the page has 39.341.
        tolerance=1.3e-3,
        sources=(_HUNDRED, _ASSUMED),
        setting=_setting(more_kmh=50.0),
    ),
    Case(
        key="thirty",
        unit="km/h",
        # Still in the reaction: all of the 50 km/h is left.
        expected=lambda: 50.0,
        measured=lambda: engine.figures(engine.Cars(slow_kmh=30.0, more_kmh=20.0)).rest_kmh,
        tolerance=1e-9,
        sources=(_THIRTY,),
        setting=_setting(slow_kmh=30.0, more_kmh=20.0),
    ),
    Case(
        key="ice",
        unit="km/h",
        # √(60² − 50²) = √1100 = 33.166.
        expected=lambda: math.sqrt(1100.0),
        measured=lambda: engine.figures(engine.Cars(reaction_s=0.0, road="ice")).rest_kmh,
        # The same by another road: the engine brakes over the slower car's way.
        tolerance=1e-9,
        sources=(_WAY,),
        derived=True,
        setting=_setting(reaction_s=0.0, road="ice"),
    ),
    Case(
        key="locked",
        unit="",
        # E = 1: 0.82 · sin(2.3 · arctan(arctan 12)) = 0.6372.
        expected=lambda: 0.82 * math.sin(2.3 * math.atan(math.atan(12.0))),
        measured=lambda: engine.figures(engine.Cars(road="wet", brakes="locked")).grip,
        tolerance=1e-9,
        sources=(_FORMULA, _CONSTANTS),
        setting=_setting(road="wet", brakes="locked"),
    ),
)
