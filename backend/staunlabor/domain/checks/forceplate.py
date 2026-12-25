"""The jump on a scale, checked: the momentum the ground gives, the time in the air and the time on the way down against
the jump Linthorne recorded on a force plate; by how much a clock overrates a jump landed lower, against his remark; and
by hand the work of the push and the mean of all readings.

Read on 2026-12-25 as the PDF in Brunel University's repository. The start's depth, its greatest reading and the shape of
its fall were chosen after his figure 2; what is compared is what follows from them. There is no route: the page draws the
browser port (``simulate/forceplate.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import jump_force as engine

_CITE = (
    "N. P. Linthorne, “Analysis of standing vertical jumps using a force platform”, American Journal of Physics 69 "
    "(2001), 1198–1204"
)
_URL = "https://doi.org/10.1119/1.1397460"
_IMPULSE = Source(
    cite=f"{_CITE}, §V.B",
    url=_URL,
    quote="For the countermovement jump shown in Fig. 4, JGRF – JBW = 188 N·s, and so vto = 2.71 m/s and yflight = 37.5 "
    "cm.",
)
_FLIGHT = Source(
    cite=f"{_CITE}, §V.A",
    url=_URL,
    quote="For the countermovement jump shown in Fig. 2, tflight = 0.553 s, and so vto = 2.71 m/s and yflight = 37.5 cm.",
)
_LOWER = Source(
    cite=f"{_CITE}, §V.A",
    url=_URL,
    quote="When vertical jumps are performed with the hands on the hips, the height of the jumper’s c.m. at landing is "
    "usually about 1–4 cm lower than at takeoff and so the flight time method overestimates the true flight height by "
    "0.5–2 cm.",
)
_LETTERS = Source(
    cite=f"{_CITE}, Appendix; the times −0.65 s and −0.20 s of the points a and d are read off figure 2(a)",
    url=_URL,
    quote="a: Point a is the start of the jump. The jumper is initially standing upright and is stationary. … d: Point d "
    "is the lowest point of the countermovement, where the jumper’s c.m. is momentarily at rest (velocity is zero). The "
    "leg muscles are now strongly activated and the ground reaction force is close to maximum.",
)
_WORK = Source(
    cite=f"{_CITE}, §V.C",
    url=_URL,
    quote="The integral of a force over displacement (i.e., work) produces a change in the kinetic energy of a body",
)
_AREA = Source(
    cite=f"{_CITE}, §V.B",
    url=_URL,
    quote="The integral of a force over time (i.e., impulse) produces a change in the momentum of a body",
)

_START = engine.Setup()
_LOW = engine.Setup(lower_cm=4.0)
_SMALL = engine.Setup(depth_cm=20.0, most=2.5)


def _simpson(f: Callable[[float], float], to: float, steps: int = 400) -> float:
    h = to / steps
    odd = sum(f((k + 0.5) * h) for k in range(steps))
    even = sum(f(k * h) for k in range(1, steps))
    return h / 6 * (f(0.0) + f(to) + 4 * odd + 2 * even)


def _work() -> float:
    """The push of the smaller jump by hand: ``f = 2.5·(1 − s⁵)`` over 20 + 9 cm. The way as a double integral gives the
    time; the work above the weight's, over the weight, is the height."""
    g = 9.80665

    def speed(s: float) -> float:
        """Over ``g·T``."""
        return 2.5 * (s - s**6 / 6) - s

    time = math.sqrt(0.29 / (g * _simpson(speed, 1.0)))
    return 100 * _simpson(lambda s: (2.5 * (1 - s**5) - 1) * g * time * speed(s), 1.0) * time


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "mass_kg": s.mass_kg,
        "least": s.least,
        "most": s.most,
        "depth_cm": s.depth_cm,
        "lower_cm": s.lower_cm,
        "give_cm": s.give_cm,
    }


def _down_s() -> float:
    t = engine.times(_START)
    return t.dip_s + t.brake_s


CASES: tuple[Case, ...] = (
    Case(
        key="impulse",
        unit="N·s",
        expected=lambda: 188.0,
        measured=lambda: engine.figures(_START).push_ns,
        # The page's jumper has 70 kg, his 69.4 (188 N·s over 2.71 m/s).
        tolerance=0.015,
        sources=(_IMPULSE,),
        setting=_setting(_START),
    ),
    Case(
        key="airborne",
        unit="s",
        expected=lambda: 0.553,
        measured=lambda: engine.figures(_START).flight_s,
        # Depth and force are round numbers after his curve.
        tolerance=0.01,
        sources=(_FLIGHT,),
        setting=_setting(_START),
    ),
    Case(
        key="down",
        unit="s",
        expected=lambda: 0.45,
        measured=_down_s,
        # Read off a printed curve to about 0.01 s.
        tolerance=0.03,
        sources=(_LETTERS,),
        setting=_setting(_START),
    ),
    Case(
        key="clock",
        unit="cm",
        expected=lambda: 2.0,
        measured=lambda: 100 * (engine.figures(_LOW).clock_m - engine.figures(_LOW).height_m),
        # The source rounds to half a centimetre.
        tolerance=0.03,
        sources=(_LOWER,),
        setting=_setting(_LOW),
    ),
    Case(
        key="work",
        unit="cm",
        expected=_work,
        measured=lambda: 100 * engine.figures(_SMALL).height_m,
        tolerance=1e-6,
        sources=(_WORK,),
        derived=True,
        setting=_setting(_SMALL),
    ),
    Case(
        key="mean",
        unit="kg",
        # At rest before and after: all pushes together have only carried the weight.
        expected=lambda: 70.0,
        measured=lambda: engine.figures(_START).mean_kg,
        tolerance=1e-9,
        sources=(_AREA,),
        derived=True,
        setting=_setting(_START),
    ),
)
