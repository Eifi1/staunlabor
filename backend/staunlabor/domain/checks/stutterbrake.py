"""Braking without a skid, checked: how often the antilock lets go, the locked wheels' way, how much longer the way on gravel
gets, the most torque the road can hold, and how braking and steering share the grip, rolling and locked.

What is measured is the engine's :func:`figures`; what is expected is written out by hand here, from the sources' numbers or from
a line of arithmetic the engine does not use.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import abs_brake as engine

_CYCLE = Source(
    cite="Wikipedia (German), “Antiblockiersystem”",
    url="https://de.wikipedia.org/wiki/Antiblockiersystem",
    quote="Dieses Arbeitsspiel wiederholt sich etwa 10 Mal pro Sekunde, bei Motorrädern 15 Mal pro Sekunde.",
)
_STEERS = Source(
    cite="Wikipedia (German), “Antiblockiersystem”",
    url="https://de.wikipedia.org/wiki/Antiblockiersystem",
    quote="Bei Blockieren der Reifen ist keine Übertragung von Seitenkräften möglich, weil das Fahrzeug über die gesamte "
    "Aufstandsfläche der Reifen rutscht; ein Lenkeinschlag bewirkt dann keine Richtungsänderung.",
)
_GRAVEL = Source(
    cite="Wikipedia, “Anti-lock braking system”",
    url="https://en.wikipedia.org/wiki/Anti-lock_braking_system",
    quote="A June 1999 National Highway Traffic Safety Administration (NHTSA) study found that ABS increased stopping distances "
    "on loose gravel by an average of 27.2 percent.",
)
_WAY = Source(
    cite="BFU, Beratungsstelle für Unfallverhütung (R. Allenbach), “Bremswegberechnungen”, 2022, §2",
    url="https://commons.wikimedia.org/wiki/File:Bremswegberechnungen_Parameter_und_Doku_BFU.pdf",
    quote="Reaktionsweg s_r = v · t_r … Bremsweg s_b = v²/(2 · g · μ)",
)
_CONSTANTS = Source(
    cite="x-engineer.org, “Tire model for longitudinal forces”",
    url="https://x-engineer.org/tire-model-longitudinal-forces/",
    quote="Surface | B | C | D | E … Wet tarmac | 12 | 2.3 | 0.82 | 1",
)
_WHEEL = Source(
    cite="M.-G. Patrascan, “Study regarding the modeling and simulation on the influence of automobile brake systems on active "
    "safety”, U.P.B. Sci. Bull., Series D, 77 (4), 2015, eq. 1",
    url="https://scientificbulletin.upb.ro/static/pdfs/rez5ce_495923.pdf",
    quote="J ω̇r = rr Fx − Mf … J – the moment of inertia, ωr – the the angular velocity of the wheel, rr – the radius of the "
    "wheel, Mf – the braking moment.",
)
_SHARES = Source(
    cite="J. Svendenius, “Tire Models for Use in Braking Applications”, Lund Institute of Technology, 2003, p. 22",
    url="https://lup.lub.lu.se/search/files/4386030/8840416.pdf",
    quote="the input s_Res denotes the resultant slip (s_L² + s_S²)^1/2 and even one slip definition (compare to Equation (2.5)) is "
    "used in s_L = (v_c cos(α) − v_x)/v_x and s_S = v_c sin(α)/v_x perpendicular to each other. The model can then be used for "
    "combined slip situations and the direction of the resulting force is collinear to the slip vector",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's drive, and what the case changes."""
    out: dict[str, float | str] = {"speed_kmh": 70.0, "steer_deg": 5.0, "ahead_m": 22.0, "road": "wet"}
    out.update(values)
    return out


def _wet(slip: float) -> float:
    """The Magic Formula on wet asphalt, where E = 1 leaves two arcs one in the other."""
    return 0.82 * math.sin(2.3 * math.atan(math.atan(12.0 * slip)))


def _side_by_hand() -> float:
    """The rim at 86 % of the car's speed and turned by 5°: the slip's length by the law of cosines, its share across by the sine."""
    rim, angle = 0.86, 5 * math.pi / 180
    slip = math.sqrt(1 + rim**2 - 2 * rim * math.cos(angle))
    return _wet(slip) * rim * math.sin(angle) / slip


CASES: tuple[Case, ...] = (
    Case(
        key="cycle",
        unit="1/s",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(engine.Drive(steer_deg=0.0)).antilock.per_second,
        # "About 10": thresholds and rates are chosen for it, and it changes with road and speed.
        tolerance=0.25,
        sources=(_CYCLE,),
        setting=_setting(steer_deg=0.0),
    ),
    Case(
        key="skid",
        unit="m",
        # (70/3.6)² / (2 · 9.80665 · 0.6372) = 30.25 m.
        expected=lambda: (70 / 3.6) ** 2 / (2 * 9.80665 * _wet(1.0)),
        measured=lambda: engine.figures(engine.Drive(steer_deg=0.0)).locked.stop_m,
        # The formula has the wheels locked from the first moment; the page's brake needs 0.17 s for it, so 0.4 m more.
        tolerance=0.03,
        sources=(_WAY, _CONSTANTS),
        setting=_setting(steer_deg=0.0),
    ),
    Case(
        key="gravel",
        unit="%",
        expected=lambda: 27.2,
        measured=lambda: engine.figures(engine.Drive(steer_deg=0.0, road="gravel")).longer_pc,
        # The gravel's stiffness is chosen for this figure, at 70 km/h.
        tolerance=0.02,
        sources=(_GRAVEL,),
        setting=_setting(steer_deg=0.0, road="gravel"),
    ),
    Case(
        key="hold",
        unit="N·m",
        # 0.82 · 0.3 m · 400 kg · 9.80665 m/s² = 964.97 N·m.
        expected=lambda: 0.82 * 0.3 * 400 * 9.80665,
        measured=lambda: engine.figures(engine.Drive()).hold_nm,
        tolerance=1e-9,
        sources=(_WHEEL, _CONSTANTS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="side",
        unit="",
        expected=_side_by_hand,
        measured=lambda: engine.figures(engine.Drive()).side_grip,
        tolerance=1e-9,
        sources=(_SHARES, _CONSTANTS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="locked",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Drive(steer_deg=8.0)).side_locked,
        # Naught is compared absolutely.
        tolerance=1e-12,
        sources=(_STEERS, _SHARES),
        setting=_setting(steer_deg=8.0),
    ),
)
