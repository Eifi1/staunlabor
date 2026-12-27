"""The motor that counts, checked: 200 steps make a turn, run through step by step, against Wikipedia's 1.8 degrees; a
sixteenth of a step against the RepRap wiki's 12.5 µm for the same belt; the standing head's beat against Wikipedia's
resonance formula with the data sheet's numbers; the pull of one winding against D. W. Jones' ``h₂ = √2·h₁``; the head a
third of a step back under half the holding force (derived from Jones' sine); and the four steps lost at 130 a second
against Wikipedia's "can jump 4 step positions".

The task named Wikipedia's article alone. Its formula for the resonance and Jones' agree. Jones' tutorial was read in the
Internet Archive's copy, as the university's server did not answer. No source has the band of rates in which this head
stumbles: it is the model's, and hangs on a braking chosen here; the page says so.

The page draws the browser port (``simulate/steppermotor.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stepper_motor as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Stepper_motor"
_URL_JONES = "https://web.archive.org/web/2020/http://homepage.cs.uiowa.edu/~jones/step/physics.html"
_CITE_JONES = "D. W. Jones, “Control of Stepping Motors”, The University of Iowa, 2. Stepping Motor Physics"

_TURN = Source(
    cite="Wikipedia, “Stepper motor”, §Microstepping",
    url=_URL_WIKI,
    quote="Example: many modern hybrid step motors are rated such that the travel of every full step (example 1.8 "
    "degrees per full step or 200 full steps per revolution) will be within 3% or 5% of the travel of every other full "
    "step, as long as the motor is operated within its specified operating ranges.",
)
_REPRAP = Source(
    cite="RepRap wiki, “Step rates”, the table's columns “Steps/mm” and “Theoretical precision”",
    url="https://reprap.org/wiki/Step_rates",
    quote="1.8°-stepper, 20-teeth-GT2-pulley, 1/16 microstepping * 80 12.5 μm … * : This configuration is the most "
    "commonly found in Prusa i3 RepRap builds (for the X and Y axis).",
)
_RESONANCE = Source(
    cite="Wikipedia, “Stepper motor”, §Ringing and resonance (the formula's signs written out)",
    url=_URL_WIKI,
    quote="Motor resonance frequency can be calculated from the formula: f_r = 1/(2π)·√(p·M_h/J) where M_h is the "
    "holding torque in N·m, p is the number of pole pairs( which is equal to the number of steps divided by 4), and J is "
    "the total rotor and load moment of inertia in kg·m².",
)
_SHEET = Source(
    cite="Datasheetcafe, “17HS4401S Datasheet PDF – Stepper Motor (Nema17)”, the specifications",
    url="https://www.datasheetcafe.com/17hs4401s-datasheet/",
    quote="6. Resistance/Phase : 1.5Ω ±10%. 7. Inductance : 2.8mH ±20% (1KHz). … 9. Holding Torque: 43Ncm. … "
    "12. Rotor Inertia : 54gcm2.",
)
_WINDINGS = Source(
    cite=f"{_CITE_JONES}, §Half-Stepping and Microstepping (the exponent and the indices written out)",
    url=_URL_JONES,
    quote="For common two-winding permanent magnet or hybrid stepping motors, the two-winding holding torque will be: "
    "h₂ = 2^0.5 h₁ where: h₁ -- single-winding holding torque h₂ -- two-winding holding torque",
)
_SINE = Source(
    cite=f"{_CITE_JONES}, §Statics",
    url=_URL_JONES,
    quote="Again, for an ideal 2 winding permanent magnet motor, this can be mathematically expressed as: T = -h sin( "
    "((π / 2) / S) θ ) Where: T -- torque h -- holding torque S -- step angle, in radians θ = shaft angle, in radians",
)
_JUMP = Source(
    cite="Wikipedia, “Stepper motor”, §Ringing and resonance",
    url=_URL_WIKI,
    quote="If the resonance is allowed to build up, as is the case when full-stepping near the resonant frequency, the "
    "motor can jump 4 step positions to the next stable position and end up in the wrong position.",
)

#: The sources' numbers, written out again by hand, not taken from the engine: 43 N·cm, 54 g·cm², 40 mm a turn.
_HOLD = 0.43
_ROTOR = 54e-7
_RADIUS = 0.040 / (2 * math.pi)
_HEAD_KG = 0.3
#: Half the holding force, N: 33.77.
_HALF = _HOLD / _RADIUS / 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's motor, a turn asked of it from rest, and what the case changes."""
    out: dict[str, float | str] = {
        "drive": "full",
        "rate": 500.0,
        "ramp": "off",
        "mass_kg": _HEAD_KG,
        "pull_n": 0.0,
        "steps": 200.0,
    }
    out.update(values)
    return out


def _run(setup: engine.Setup, steps: int) -> engine.State:
    return engine.finish(setup, engine.order(engine.State(), steps))


CASES: tuple[Case, ...] = (
    Case(
        key="turn",
        unit="°",
        expected=lambda: 360.0,
        measured=lambda: _run(engine.Setup(), 200).q * 360 / engine.STEPS,
        # The run counts as at rest within a hundred-thousandth of a step.
        tolerance=1e-6,
        sources=(_TURN,),
        setting=_setting(),
    ),
    Case(
        key="sixteenth",
        unit="µm",
        # 1/80 mm.
        expected=lambda: 1000 / 80,
        measured=lambda: 1000 * engine.figures(engine.Setup(drive="micro")).part_mm,
        tolerance=1e-9,
        sources=(_REPRAP,),
        setting=_setting(drive="micro"),
    ),
    Case(
        key="beat",
        unit="Hz",
        # √(50 · 0.43 / (5.4·10⁻⁶ + 0.3 · 0.006366²)) / 2π = 176.1.
        expected=lambda: math.sqrt(50 * _HOLD / (_ROTOR + _HEAD_KG * _RADIUS**2)) / (2 * math.pi),
        measured=lambda: engine.figures(engine.Setup()).beat_hz,
        tolerance=1e-9,
        sources=(_RESONANCE, _SHEET),
        setting=_setting(steps=0.0),
    ),
    Case(
        key="one_winding",
        unit="N",
        # 0.43 / √2 / 0.006366 = 47.8.
        expected=lambda: _HOLD / math.sqrt(2) / _RADIUS,
        measured=lambda: engine.figures(engine.Setup(drive="micro")).hold_n,
        tolerance=1e-9,
        sources=(_WINDINGS, _SHEET),
        setting=_setting(drive="micro", steps=0.0),
    ),
    Case(
        key="third",
        unit="mm",
        # arcsin(1/2) = 30°, a third of the 90° a step takes of the sine: 0.2 mm / 3.
        expected=lambda: 0.2 / 3,
        measured=lambda: -_run(engine.Setup(pull_n=_HALF), 0).q * engine.STEP_MM,
        # At rest within a hundred-thousandth of a step, a thirty-thousandth of what is measured.
        tolerance=1e-4,
        sources=(_SINE, _SHEET),
        derived=True,
        setting=_setting(pull_n=_HALF, steps=0.0),
    ),
    Case(
        key="four",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: float(engine.missing(engine.Setup(rate=130.0), _run(engine.Setup(rate=130.0), 200))),
        # A whole number.
        tolerance=1e-12,
        sources=(_JUMP,),
        setting=_setting(rate=130.0),
    ),
)
