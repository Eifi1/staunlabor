"""What the little rotor at the back is for, checked: the push that holds the cabin, against what was read in free hover
on the real helicopter at two weights; the tail rotor's part of the power, against the same readings; the least power of
a rotor, against momentum theory's formula; how long the first turn takes once the tail rotor stands still, from the
push that was read (derived); and at what the turn settles when the push is a tenth too small (derived).

Read: F. Robinson, NASA CR-114761 (1973), "Test Procedure" and table II (by eye, the text layer has slips); R. K. Heffley
and others, NASA CR-3144 (1979), tables II-1 and II-3, figure II-3; C. N. Keys, NASA CR-3083 (1979), §§1.3 and 1.4; the
FAA's Helicopter Flying Handbook (FAA-H-8083-21B), chapters 1 and 11, and its Advisory Circular 90-95; English
Wikipedia's "Momentum theory", "Tail rotor", "Helicopter rotor" and "Coaxial-rotor aircraft". Not read: the US Army's own
flight tests of the OH-6A, whose site answers a program with a check for browsers, which was not got round.

Nothing in the engine is fitted to the readings, so the first three cases do test it. They were taken with the skids 2 m
over the ground, which saves a rotor some power; the engine knows no ground.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import helicopter_tail as engine

_ROBINSON = "F. Robinson, “Component Noise Variables of a Light Observation Helicopter”, NASA CR-114761 (1973), "
_ROBINSON_URL = "https://ntrs.nasa.gov/api/citations/19740012549/downloads/19740012549.pdf"
_HEFFLEY = (
    "R. K. Heffley and others, “A Compilation and Analysis of Helicopter Handling Qualities Data. Volume One: Data "
    "Compilation”, NASA CR-3144 (1979), "
)
_HEFFLEY_URL = "https://ntrs.nasa.gov/api/citations/19800002851/downloads/19800002851.pdf"

_READ = Source(
    cite=_ROBINSON + "table II, “Free Hover - 6 ft. Skid Height”, run 128",
    url=_ROBINSON_URL,
    quote="Main Rotor Tip Speed FPS 666 … Tail Rotor Tip Speed FPS 692 … Engine Power HP 215 … Main Rotor Thrust "
    "(approx) LB 2400 … Tail Rotor Thrust LB 130 … Tail Rotor Power HP 20.9",
)
_READ_LIGHT = Source(
    cite=_ROBINSON + "table II, “Free Hover - 6 ft. Skid Height”, run 135",
    url=_ROBINSON_URL,
    quote="Main Rotor Tip Speed FPS 666 … Tail Rotor Tip Speed FPS 692 … Engine Power HP 151 … Main Rotor Thrust "
    "(approx) LB 1700 … Tail Rotor Thrust LB 93 … Tail Rotor Power HP 13.1",
)
_GEOMETRY = Source(
    cite=_HEFFLEY + "table II-1",
    url=_HEFFLEY_URL,
    quote="MAIN ROTOR Blades 4 Radius 4.013 m (13.167 ft) Chord 0.171 m (0.5625 ft) … Hub location FS 100 … TAIL ROTOR "
    "Blades 2 Radius 0.648 m (2.125 ft) Chord 0.12 m (0.40 ft) … Hub location FS 282",
)
_INERTIA = Source(
    cite=_HEFFLEY + "figure II-3b, “Moments of Inertia for Compiled Data”",
    url=_HEFFLEY_URL,
    quote="Nominal Weight 1157(2550) … Iz 979(722) … Light Weight 998(2200) … Iz 934(689)",
)
_BRAKE = Source(
    cite=_HEFFLEY + "table II-3, case 4",
    url=_HEFFLEY_URL,
    quote="CASE 4 0 KT LEVEL FLIGHT AT SEA LEVEL 1157 KG MID CG … N' … R … -0.8645",
)
_MOMENTUM = Source(
    cite="Wikipedia, “Momentum theory”",
    url="https://en.wikipedia.org/wiki/Momentum_theory",
    quote="For a stationary open rotor with no outer duct, such as a helicopter in hover, the power required to produce a "
    "given thrust is: P = √(T³/(2ρA))",
)
_KEYS = Source(
    cite="C. N. Keys, “Rotary-Wing Aerodynamics. Volume II: Performance Prediction of Helicopters”, NASA CR-3083 (1979), "
    "§1.4, eqs. 2.3 and 2.4",
    url="https://ntrs.nasa.gov/api/citations/19790009640/downloads/19790009640.pdf",
    quote="The tail rotor must produce sufficient thrust in equilibrium to compensate the main rotor torque in hover.",
)

_POUND_N = 0.45359237 * 9.80665


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    start = engine.Setup()
    out: dict[str, float | str] = {
        "layout": start.layout,
        "drive": start.drive,
        "mass_kg": start.mass_kg,
        "arm_m": start.arm_m,
        "push_n": start.push_n,
    }
    out.update(values)
    return out


#: The lighter helicopter, 1700 lb, and nine tenths of the push that holds the page's.
_LIGHT_KG = 771.0
_SHORT_N = 0.9 * engine.Setup().push_n


def _inertia_by_hand() -> float:
    """1089 kg lies 91 of 159 kg on the way from 934 to 979 kg·m²."""
    return 934 + 91 / 159 * 45


def _first_turn_by_hand() -> float:
    """130 lb at 182 inches turn the cabin with 2673 N·m; a whole turn from rest is ``½·(Q/I)·t²``."""
    torque = 130 * _POUND_N * 182 * 0.0254
    return math.sqrt(2 * 2 * math.pi * _inertia_by_hand() / torque)


def _settled_by_hand() -> float:
    """The rotor's torque with the sources' numbers alone, a tenth of it over the inertia and the brake, in degrees."""
    thrust, disc, tip = 1089 * 9.80665, math.pi * 4.013**2, 666 * 0.3048
    lift = 1.15 * thrust * math.sqrt(thrust / (2 * 1.225 * disc))
    blades = 4 * 0.171 * 4.013 * 0.008 / 8 * 1.225 * tip**3
    torque = (lift + blades) * 4.013 / tip
    return math.degrees(0.1 * torque / _inertia_by_hand() / 0.8645)


CASES: tuple[Case, ...] = (
    Case(
        key="hold",
        unit="N",
        # 130 lb: 578 N.
        expected=lambda: 130 * _POUND_N,
        measured=lambda: engine.figures(engine.Setup()).hold_n,
        # 5 % over: the skids were 2 m over the ground, which saves power, and the push was read to a pound.
        tolerance=0.06,
        sources=(_READ, _GEOMETRY, _KEYS),
        setting=_setting(),
    ),
    Case(
        key="light",
        unit="N",
        # 93 lb: 414 N.
        expected=lambda: 93 * _POUND_N,
        measured=lambda: engine.figures(engine.Setup(mass_kg=_LIGHT_KG)).hold_n,
        tolerance=0.06,
        sources=(_READ_LIGHT, _GEOMETRY, _KEYS),
        setting=_setting(mass_kg=_LIGHT_KG, push_n=engine.hold_n(_LIGHT_KG, engine.ARM_M)),
    ),
    Case(
        key="share",
        unit="",
        # 20.9 of 215 hp: 0.0972.
        expected=lambda: 20.9 / 215,
        measured=lambda: engine.figures(engine.Setup()).share,
        # The factor 1.4 is a mean for another helicopter's tail rotor; the engine's power includes the gears' losses.
        tolerance=0.1,
        sources=(_READ, _GEOMETRY),
        setting=_setting(),
    ),
    Case(
        key="momentum",
        unit="kW",
        # √(10679³/(2·1.225·50.6)) = 99.1 kW.
        expected=lambda: math.sqrt((1089 * 9.80665) ** 3 / (2 * 1.225 * math.pi * 4.013**2)) / 1000,
        measured=lambda: engine.ideal_power_w(engine.MASS_KG * engine.G_M_S2, engine.MAIN.radius_m) / 1000,
        tolerance=1e-9,
        sources=(_MOMENTUM, _GEOMETRY),
        setting=_setting(),
    ),
    Case(
        key="first_turn",
        unit="s",
        # √(4π·959.8/2673) = 2.12 s.
        expected=_first_turn_by_hand,
        measured=lambda: engine.figures(engine.Setup(layout="stopped")).first_turn_s,
        # Not to 1e-6: the hand takes the push that was read, the page the one it works out, 5 % more.
        tolerance=0.03,
        sources=(_READ, _GEOMETRY, _INERTIA),
        derived=True,
        setting=_setting(layout="stopped"),
    ),
    Case(
        key="settled",
        unit="°/s",
        # 0.1·2810/959.8/0.8645 = 0.339 rad/s.
        expected=_settled_by_hand,
        measured=lambda: math.degrees(engine.step(engine.Setup(push_n=_SHORT_N), engine.Turn(), 60.0).rate_rad_s),
        tolerance=1e-6,
        sources=(_BRAKE, _INERTIA, _GEOMETRY),
        derived=True,
        setting=_setting(push_n=_SHORT_N),
    ),
)
