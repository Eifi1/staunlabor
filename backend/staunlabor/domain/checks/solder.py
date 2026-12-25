"""Together they melt sooner, checked: the lowest melting point of tin and lead against the 183 °C that tables of solders
write; the tin in lead's first crystals at that point against the page of the US National Institute of Standards and
Technology; the solder of 60 % of tin against its 188 °C; and by hand the lever rule for 40 % of tin, pure tin's halt and
the crossing of the simplest estimate's two lines (derived).

All sources were read on 2026-12-25. NIST's page and the engine rest on the same description of the metals, so that case
checks the solving, not the metals; Wikipedia's two temperatures are the ones that hold the model to other hands' numbers.
Not read: the assessment of I. Karakaya and W. T. Thompson (Bull. Alloy Phase Diagrams 9, 144, 1988), whose copy on the web
was refused, and the paper of Fecht and others behind the database's terms.

There is no fine time loop: the page draws the browser port (``simulate/solder.ts``), held to this engine by
``simulate/cases``. The expected values are worked by hand from the sources' numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eutectic_alloy as engine

_SOLDER = Source(
    cite="Wikipedia, “Solder”, §Lead-based",
    url="https://en.wikipedia.org/wiki/Solder",
    quote="Alloys commonly used for electrical soldering are 60/40 Sn-Pb, which melts at 188 °C (370 °F), and 63/37 "
    "Sn-Pb used principally in electrical/electronic work. The latter mixture is a eutectic alloy of these metals, which: "
    "1. has the lowest melting point (183 °C or 361 °F) of all the tin-lead alloys; and 2. the melting point is truly a "
    "point — not a range.",
)
_NIST = Source(
    cite="National Institute of Standards and Technology, Phase Diagrams & Computational Thermodynamics, “Pb-Sn System”, "
    "Calculated Invariant Equilibria",
    url="https://www.metallurgy.nist.gov/phase/solder/pbsn.html",
    quote="Reaction, Phase, Mass % Pb, Mass % Sn: L -> (Pb) + (Sn), 182.2 °C: Liquid 37.87 62.13; (Pb) 81.09 18.91; (Sn) "
    "3.41 96.59",
)
_LEVER = Source(
    cite="Wikipedia, “Lever rule”, §Binary phase diagrams",
    url="https://en.wikipedia.org/wiki/Lever_rule",
    quote="wˡ = (w_Bˢ − w_B)/(w_Bˢ − w_Bˡ), where w_B is the mass fraction of element B for the given composition",
)
_TIN = Source(
    cite="Wikipedia, “Tin”, infobox",
    url="https://en.wikipedia.org/wiki/Tin",
    quote="Melting point 505.08 K (231.93 °C, 449.47 °F) … Heat of fusion white (β): 7.03 kJ/mol",
)
_LEAD = Source(
    cite="Wikipedia, “Lead”, infobox",
    url="https://en.wikipedia.org/wiki/Lead",
    quote="Melting point 600.61 K (327.46 °C, 621.43 °F) … Heat of fusion 4.77 kJ/mol",
)
_COOLING = Source(
    cite="Wikipedia, “Newton's law of cooling”",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling",
    quote="the rate of heat loss of a body is directly proportional to the difference in the temperatures between the "
    "body and its environment",
)
_ARREST = Source(
    cite="Wikipedia, “Cooling curve”",
    url="https://en.wikipedia.org/wiki/Cooling_curve",
    quote="When the phase change occurs, there is a “thermal arrest”; that is, the temperature stays constant.",
)
_IDEAL = Source(
    cite="Wikipedia, “Enthalpy of fusion”, §Solubility prediction",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="Provided an ideal solution is obtained the mole fraction (x₂) of solute at saturation is a function of the "
    "heat of fusion, the melting point of the solid (T_fus) and the temperature (T) of the solution: ln x₂ = "
    "−(ΔH°_fus/R)·(1/T − 1/T_fus)",
)

#: The sources' numbers, written out again by hand: melting points, K, heats of melting, J/mol, tin's molar mass, g/mol.
_TIN_K, _LEAD_K = 505.08, 600.61
_TIN_J, _LEAD_J = 7030.0, 4770.0
_TIN_G = 118.71


def _crossing() -> float:
    """Where the two metals' shares of the ideal melt add up to one, °C, by halving."""
    low, high = 250.0, 500.0
    for _ in range(60):
        middle = (low + high) / 2
        tin = math.exp(-_TIN_J / 8.314 * (1 / middle - 1 / _TIN_K))
        lead = math.exp(-_LEAD_J / 8.314 * (1 / middle - 1 / _LEAD_K))
        low, high = (middle, high) if tin + lead < 1 else (low, middle)
    return low - 273.15


def _at_the_halt(tin: float) -> float:
    """The moment the temperature begins to stand still, rounded up to a tenth of a second."""
    return math.ceil(10 * engine.curve(tin).halt_from_s) / 10


def _setting(tin: float, seconds: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the tin in the alloy and the time since the pouring."""
    return {"tin": tin, "seconds": seconds}


CASES: tuple[Case, ...] = (
    Case(
        key="lowest",
        unit="°C",
        expected=lambda: 183.0,
        measured=lambda: engine.figures(engine.Alloy(62.1)).ends_c,
        # NIST's calculation, 182.2 °C, lies 0.8 °C under the usual 183: 0.4 %.
        tolerance=0.005,
        sources=(_SOLDER, _NIST),
        setting=_setting(62.1, _at_the_halt(62.1)),
    ),
    Case(
        key="crystals",
        unit="%",
        expected=lambda: 18.91,
        measured=lambda: engine.figures(engine.Alloy(40.0, _at_the_halt(40.0))).crystal_tin or 0.0,
        # The page's rounding: half a unit of the last digit of 18.91.
        tolerance=0.0003,
        sources=(_NIST,),
        setting=_setting(40.0, _at_the_halt(40.0)),
    ),
    Case(
        key="sixty",
        unit="°C",
        expected=lambda: 188.0,
        measured=lambda: engine.figures(engine.Alloy(60.0)).begins_c,
        # A whole number in the source: half a degree is 0.27 %.
        tolerance=0.003,
        sources=(_SOLDER,),
        setting=_setting(60.0, 0.0),
    ),
    Case(
        key="lever",
        unit="g",
        # (40 − 18.91)/(62.13 − 18.91) = 21.09/43.22 of 100 g.
        expected=lambda: 100 * (40 - 18.91) / (62.13 - 18.91),
        measured=lambda: 100 * engine.curve(40.0).halt_melt,
        # NIST's composition is rounded to 0.01 %, which is 0.03 % of the lever's arm.
        tolerance=0.0005,
        sources=(_LEVER, _NIST),
        derived=True,
        setting=_setting(40.0, _at_the_halt(40.0)),
    ),
    Case(
        key="halt",
        unit="s",
        # 100 g · 59.2 J/g over 0.1 W/K · 206.93 K.
        expected=lambda: 100 * _TIN_J / _TIN_G / (0.1 * (231.93 - 25)),
        measured=lambda: engine.figures(engine.Alloy(100.0)).halt_s,
        # The source's heat of melting has three digits: half a unit of the last is 0.07 %.
        tolerance=0.0008,
        sources=(_TIN, _COOLING, _ARREST),
        derived=True,
        setting=_setting(100.0, _at_the_halt(100.0)),
    ),
    Case(
        key="ideal",
        unit="°C",
        expected=_crossing,
        measured=lambda: engine.ideal_meeting()[1],
        # The heats of melting have three digits; half a unit of the last moves the crossing by 0.1 °C.
        tolerance=0.002,
        sources=(_IDEAL, _TIN, _LEAD),
        derived=True,
        setting=_setting(35.3, 0.0),
    ),
)
