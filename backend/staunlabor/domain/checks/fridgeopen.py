"""The open fridge, checked: what goes in at the front and comes out at the back, against the rule that the heating
coefficient is greater by one than the cooling one; the day's electricity of a closed fridge, against an economical one's;
and, derived, the kitchen that lets nothing out, by the first law alone; the page's kitchen after a day, by Newton's law of
cooling; the same with the fridge's back outdoors; and when a strong machine has brought a small kitchen down to its own
5 °C.

The 40 W that seep into the page's closed fridge are chosen after the economical fridge's 20 W, at a coefficient of 2, so
that case shows how the figure was got, not that the model foretells it. The coefficient of 2 is the RP-Energie-Lexikon's order of magnitude, the
kitchen's heat capacity the medium class of ISO 13790 as the Buildings library lists it; the standard was not read.
Expected values are the sources' readings or their formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import open_fridge as engine

_ONE_MORE = Source(
    cite="Wikipedia, “Coefficient of performance”, §Equation",
    url="https://en.wikipedia.org/wiki/Coefficient_of_performance",
    quote="The heat rejected to the hot sink is greater than the heat absorbed from the cold source, so the heating COP "
    "is greater by one than the cooling COP.",
)
_TWO = Source(
    cite="R. Paschotta, RP-Energie-Lexikon, “Kühlschrank”",
    url="https://www.energie-lexikon.info/kuehlschrank.html",
    quote="In der Praxis ist die Leistungszahl leider meist bei Weitem kleiner, nämlich in der Größenordnung von 2.",
)
_ECONOMICAL = Source(
    cite="Wikipedia, “Refrigerator”, §Energy efficiency",
    url="https://en.wikipedia.org/wiki/Refrigerator",
    quote="The most energy-efficient unit made in the US consumes about half a kilowatt-hour per day (equivalent to 20 W "
    "continuously).",
)
_KEPT = Source(
    cite="Wikipedia, “First law of thermodynamics”",
    url="https://en.wikipedia.org/wiki/First_law_of_thermodynamics",
    quote="Energy cannot be created or destroyed, but it can be transformed from one form to another. In an externally "
    "isolated system, with internal changes, the sum of all forms of energy is constant.",
)
_VAN = Source(
    cite="University of Illinois, The Physics Van, “Open Refrigerator” (2007)",
    url="https://van.physics.illinois.edu/ask/listing/1790",
    quote="The thermostat will kick in and try to cool it back down. This means the motor is running, which means heat is "
    "being added to the room.",
)
_MEDIUM = Source(
    cite="Lawrence Berkeley National Laboratory, Modelica Buildings library, Buildings.ThermalZones.ISO13790.Data.Medium",
    url="https://simulationresearch.lbl.gov/modelica/releases/latest/help/Buildings_ThermalZones_ISO13790_Data.html",
    quote="Internal heat capacity per unit area of the floor for medium buildings. […] Real heaC 165000 Heat capacity per "
    "unit area of the floor [J/(K.m2)]",
)
_LAG = Source(
    cite="Wikipedia, “Newton's law of cooling”, §First-order transient response of lumped-capacitance objects",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling",
    quote="dT(t)/dt = −(hA/C)(T(t) − T_env) = −(1/τ) ΔT(t), where the time constant of the system is τ = C/(hA).",
)
_OUTDOORS = Source(
    cite="Wikipedia, “Air conditioning”, on split-system central air conditioners",
    url="https://en.wikipedia.org/wiki/Air_conditioning",
    quote="Split-system central air conditioners consist of two heat exchangers, an outside unit (the condenser) from "
    "which heat is rejected to the environment and an internal heat exchanger",
)

_PAGE = engine.Kitchen()
_CLOSED = engine.Kitchen(setup="closed")
_SEALED = engine.Kitchen(loss_w_k=0.0)
_OUTSIDE = engine.Kitchen(setup="outside")
_STRONG = engine.Kitchen(setup="outside", power_w=200.0, cop=5.0, area_m2=8.0, loss_w_k=0.0)


def _setting(k: engine.Kitchen) -> dict[str, float | str]:
    return dict(asdict(k))


CASES: tuple[Case, ...] = (
    Case(
        key="moved",
        unit="W",
        # A coefficient of 2 for cooling is one of 3 for heating.
        expected=lambda: 100 * (2 + 1),
        measured=lambda: engine.figures(_PAGE).released_w,
        tolerance=1e-9,
        sources=(_ONE_MORE, _TWO),
        setting=_setting(_PAGE),
    ),
    Case(
        key="economical",
        unit="kWh",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(_CLOSED).day_kwh,
        # “About” half a kilowatt-hour; the source's own 20 W make 0.48.
        tolerance=0.05,
        sources=(_ECONOMICAL,),
        setting=_setting(_CLOSED),
    ),
    Case(
        key="sealed",
        unit="K",
        expected=lambda: 100 * 86_400 / (165_000 * 12),
        measured=lambda: engine.figures(_SEALED).day_c - engine.SURROUND_C,
        tolerance=1e-9,
        sources=(_KEPT, _VAN, _MEDIUM),
        setting=_setting(_SEALED),
        derived=True,
    ),
    Case(
        key="day",
        unit="°C",
        expected=lambda: 25 - 5 * math.exp(-24 / 27.5),
        measured=lambda: engine.figures(_PAGE).day_c,
        tolerance=1e-9,
        sources=(_LAG, _MEDIUM),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="outdoors",
        unit="°C",
        expected=lambda: 10 + 10 * math.exp(-24 / 27.5),
        measured=lambda: engine.figures(_OUTSIDE).day_c,
        tolerance=1e-9,
        sources=(_OUTDOORS, _LAG),
        setting=_setting(_OUTSIDE),
        derived=True,
    ),
    Case(
        key="rests",
        unit="h",
        expected=lambda: 15 * 165_000 * 8 / 1000 / 3600,
        measured=lambda: engine.figures(_STRONG).rests_h or math.nan,
        tolerance=1e-9,
        sources=(_KEPT, _MEDIUM),
        setting=_setting(_STRONG),
        derived=True,
    ),
)
