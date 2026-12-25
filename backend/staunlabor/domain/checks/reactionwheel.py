"""The telescope that turns by turning a wheel, checked: what one of Hubble's wheels can hold of angular momentum, from
the published moment of inertia and speed; the wheel's turns for a quarter turn of the telescope and the time a gentle
one takes (both derived from the kept angular momentum); a quarter turn at full torque against the quarter of an hour
NASA gives for the real telescope; and how soon a steady torque from outside fills the wheel, and the magnetic rods
empty it again (derived).

The task's references were written from memory. Wikipedia's "Reaction wheel" has no number of Hubble's; they come from a
paper that built a model of its attitude control (Sayin and others 2023, for the wheel after Dougherty and others 1983,
which was not read), from a simulation at NASA's Goddard centre (Thienel and others 2005) for the telescope's moments of
inertia, and from the team that wrote the two-wheel mode (Hur-Diaz and others 2008) for the magnetic rods. The first
paper prints the telescope's as "(31.046, 77.217, 78.754)" without a unit; the second prints them in kg·m², and larger.

The page draws the browser port (``simulate/reactionwheel.ts``), held to this engine by ``simulate/cases``. The expected
values are worked by hand here, never with the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reaction_wheel as engine

_URL_NASA = "https://science.nasa.gov/mission/hubble/observatory/design/pointing-control"
_CITE_NASA = "NASA Science, “Pointing Control” (Hubble, Observatory, Design)"
_URL_SAYIN = "https://www.measurement.sk/2023/msr-2023-0019.pdf"
_CITE_SAYIN = (
    "E. Sayin, R. Bitirgen, I. Bayezit, “Attitude Control and Parameter Optimization: A Study on Hubble Space "
    "Telescope”, Measurement Science Review 23 (2023), 146–153"
)
_URL_TWO = "https://ntrs.nasa.gov/citations/20080023343"
_CITE_TWO = (
    "S. Hur-Diaz, J. Wirzburger, D. Smith, “Three Axis Control of the Hubble Space Telescope Using Two Reaction Wheels "
    "and Magnetic Torquer Bars for Science Observations” (AAS 08-279, 2008), NASA NTRS 20080023343"
)

_WHEEL = Source(
    cite=f"{_CITE_SAYIN}, §1 (after Dougherty and others 1983)",
    url=_URL_SAYIN,
    quote="a torque of 0.8 Nm at a maximum speed of 3000 rpm and a rotor moment of inertia of 0.84 kgm2 per wheel [3].",
)
_FLYWHEEL = Source(
    cite="NASA Goddard Space Flight Center, “Pointing Control System” (Hubble, archive)",
    url="https://asd.gsfc.nasa.gov/archive/hubble/technology/pcs.html",
    quote="The reaction wheels work by rotating a large flywheel up to 3000 rpm or braking it. The resulting changes in "
    "angular momentum serve to move the telescope from one target to another.",
)
_INERTIA = Source(
    cite="J. K. Thienel, S. Z. Queen, J. M. VanEepoel, R. M. Sanner, “Hubble Space Telescope Angular Velocity Estimation "
    "During the Robotic Servicing Mission” (2005), §VI, NASA NTRS 20050210231",
    url="https://ntrs.nasa.gov/citations/20050210231",
    quote="The simulation includes two orbits of data, based on an actual HST ephemeris. The HST inertia is² I_v = "
    "[36046 −706 1491; −706 86868 449; 1491 449 93848] kg·m²",
)
_OPPOSITE = Source(
    cite=f"{_CITE_NASA}, Actuators",
    url=_URL_NASA,
    quote="If one of the reaction wheels turns clockwise, Hubble will turn counterclockwise. Changing the spin speed of "
    "any of the wheels produces a rotational force called torque.",
)
_WHEELS = Source(
    cite=f"{_CITE_NASA}, Quick Facts",
    url=_URL_NASA,
    quote="Hubble relies on its complement of four 100-pound (45 kg) reaction wheel assemblies for attitude control, and "
    "four magnetic torque bars for momentum management.",
)
_NO_PROPELLANT = Source(
    cite=f"{_CITE_NASA}, Actuators",
    url=_URL_NASA,
    quote="Neither of these systems uses propellants, since the byproducts could contaminate the telescope’s field of "
    "view.",
)
_MINUTE_HAND = Source(
    cite=f"{_CITE_NASA}, Actuators",
    url=_URL_NASA,
    quote="The four reaction wheels are each approximately two feet wide (smaller than a car tire) … However, at its "
    "fastest, Hubble only moves as quickly as the minute hand of a clock (approximately 90 degrees in 15 minutes).",
)
_OUTSIDE = Source(
    cite=f"{_CITE_SAYIN}, External disturbance",
    url=_URL_SAYIN,
    quote="For the HST, the total disturbance torque varies between 0-0.25 Nm, as given in [24].",
)
_SATURATION = Source(
    cite="Wikipedia, “Reaction wheel”, §Design",
    url="https://en.wikipedia.org/wiki/Reaction_wheel",
    quote="Over time, reaction wheels may build up enough stored momentum to exceed the maximum speed of the wheel, "
    "called saturation.",
)
_BARS = Source(
    cite=f"{_CITE_TWO}, Background",
    url=_URL_TWO,
    quote="The maximum torque that can be produced by all four bars is 0.34 N-m.",
)
_REDUCE = Source(
    cite=f"{_CITE_NASA}, Actuators",
    url=_URL_NASA,
    quote="The magnetic torquers are used to help reduce reaction wheel speeds, which can build up because of drag caused "
    "by Earth’s atmosphere (which, at Hubble’s orbit, is very thin but still present).",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_J = 0.84
_I = 86_868.0
_TORQUE = 0.8
_OMEGA = 3000 * 2 * math.pi / 60
_LOAD = 0.25
_RODS = 0.34


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes, the rods as a word."""
    out = {**asdict(engine.Setup()), **values}
    out["rods"] = "on" if out["rods"] in (True, "on") else "off"
    return out


def _filled_s() -> float:
    """How long 0.25 N·m takes to bring a wheel from rest to its limit, a second at a time and the last in part."""
    held, seconds, most = 0.0, 0, _J * _OMEGA
    while held + _LOAD <= most:
        held += _LOAD
        seconds += 1
    return seconds + (most - held) / _LOAD


CASES: tuple[Case, ...] = (
    Case(
        key="momentum",
        unit="N·m·s",
        # 0.84 kg·m² · 314.16 rad/s = 263.9 N·m·s.
        expected=lambda: _J * _OMEGA,
        measured=lambda: engine.figures(engine.Setup()).most_nms,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_WHEEL, _FLYWHEEL),
        setting=_setting(),
    ),
    Case(
        key="turns",
        unit="",
        # A quarter turn against the wheel's 86,868 + 0.84 over 0.84: 25,854 turns.
        expected=lambda: 0.25 * (_I / _J + 1),
        measured=lambda: engine.figures(engine.Setup()).wheel_turns,
        tolerance=1e-9,
        sources=(_OPPOSITE, _WHEEL, _INERTIA),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="minute_hand",
        unit="s",
        # NASA's "approximately 90 degrees in 15 minutes".
        expected=lambda: 15 * 60.0,
        measured=lambda: engine.figures(engine.Setup()).turn_s or math.nan,
        # A tenth: "approximately", and one wheel along the axis for four askew.
        tolerance=0.1,
        sources=(_MINUTE_HAND, _WHEELS, _NO_PROPELLANT),
        setting=_setting(),
    ),
    Case(
        key="gentle",
        unit="s",
        # At 0.2 N·m the wheel stays under its limit: half the way speeding up, half braking, 2·√(θ·I/τ) = 1652 s.
        expected=lambda: 2 * math.sqrt(math.pi / 2 * _I / 0.2),
        measured=lambda: engine.figures(engine.Setup(torque_nm=0.2)).turn_s or math.nan,
        tolerance=1e-9,
        sources=(_INERTIA, _OPPOSITE),
        derived=True,
        setting=_setting(torque_nm=0.2),
    ),
    Case(
        key="saturation",
        unit="s",
        # 263.9 N·m·s at 0.25 N·m: 1055.6 s.
        expected=_filled_s,
        measured=lambda: engine.figures(engine.Setup(scene="hold")).full_s or math.nan,
        tolerance=1e-9,
        sources=(_OUTSIDE, _SATURATION, _WHEEL),
        derived=True,
        setting=_setting(scene="hold"),
    ),
    Case(
        key="unloading",
        unit="s",
        # 0.34 N·m of the rods less the 0.25 N·m that go on coming in: 263.9 N·m·s at 0.09 N·m, 2932 s.
        expected=lambda: _J * _OMEGA / (_RODS - _LOAD),
        measured=lambda: engine.figures(engine.Setup(scene="hold", start_rpm=3000.0, rods=True)).empty_s or math.nan,
        tolerance=1e-9,
        sources=(_BARS, _REDUCE, _OUTSIDE),
        derived=True,
        setting=_setting(scene="hold", start_rpm=3000.0, rods="on"),
    ),
)
