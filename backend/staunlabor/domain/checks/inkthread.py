"""The thread in the pipe tears, checked: the Reynolds number of the page's pipe, the speed at which a 17 mm pipe leaves the
straight course (a laboratory's worked example), Reynolds's own formula for his calm glass pipes, what a metre of pipe costs with
the thread straight and torn, and how steeply that rises with the speed, against the slope Reynolds measured (all sourced)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pipe_transition as engine

_HANDOUT = "https://text.www2.warwick.ac.uk/fac/sci/eng/staff/ymc/teaching/zhigang/handout.pdf"
_NUMBER = Source(
    cite="University of Warwick, School of Engineering, ES2A7 laboratory exercises, “Pipe Flow Experiments”, § 3.1",
    url=_HANDOUT,
    quote="Reynolds number is the ratio of inertial forces ( ρU ) to viscous forces ( μ L ) and is used for determining whether a "
    "flow will be laminar or turbulent",
)
_ACCEPTED = Source(
    cite="University of Warwick, School of Engineering, ES2A7 laboratory exercises, “Pipe Flow Experiments”, example 1",
    url=_HANDOUT,
    quote="The accepted transition Reynolds number for flow in a circular pipe is … ≈ 2,300 . For flow through a pipe, at what "
    "velocity will this occur",
)
_WATER = Source(
    cite="Wikipedia, “Viscosity”, § Water, table (Rumble 2018): 1.0016 mPa·s at 20 °C",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="The values at 20 °C are a useful reference: there, the dynamic viscosity is about 1 cP",
)
_PAPER = "https://doi.org/10.1098/rstl.1883.0029"
_STEADY = Source(
    cite="O. Reynolds, Phil. Trans. R. Soc. 174 (1883), 935–982, p. 957: P/(43.79·D), in metres and degrees centigrade",
    url=_PAPER,
    quote="cylindrical glass pipes for approximately steady water have for the critical value",
)
_SLOPE = Source(
    cite="O. Reynolds, Phil. Trans. R. Soc. 174 (1883), 935–982, § 15, p. 948",
    url=_PAPER,
    quote="In both my tubes the slopes were as 1·722 to 1",
)
_POISEUILLE = Source(
    cite="Wikipedia, “Darcy–Weisbach equation”, § Laminar regime",
    url="https://en.wikipedia.org/wiki/Darcy%E2%80%93Weisbach_equation",
    quote="For laminar (smooth) flows, it is a consequence of Poiseuille's law (which stems from an exact classical solution for "
    "the fluid flow) that",
)
_BLASIUS = Source(
    cite="Wikipedia, “Darcy friction factor formulae”: f = 0.3164·Re^(−1/4)",
    url="https://en.wikipedia.org/wiki/Darcy_friction_factor_formulae",
    quote="The Blasius correlation is valid up to the Reynolds number 100000.",
)

_PAGE = engine.Flow()
_LAB = engine.Flow(width_mm=17.0, speed_m_s=0.13)
_TANK = engine.Flow(width_mm=26.8, speed_m_s=0.6, water_c=10.0, inflow=engine.CALM)
_FAST = engine.Flow(speed_m_s=0.3)
#: The table's viscosity at 20 °C, Pa·s, not the engine's fit.
_ETA = 1.0016e-3


def _reynolds_calm() -> float:
    """``P/(43.79·D)`` with ``P = 1/(1 + 0.0336793·T + 0.000220992·T²)`` at 10 °C in his widest glass pipe."""
    return 1 / (1 + 0.0336793 * 10 + 0.000220992 * 10**2) / (43.79 * 0.0268)


def _torn() -> float:
    """Darcy and Weisbach with Blasius's factor, 0.3 m/s in 20 mm."""
    reynolds = 998 * 0.3 * 0.02 / _ETA
    return 0.3164 / reynolds**0.25 / 0.02 * 998 * 0.3**2 / 2


CASES: tuple[Case, ...] = (
    Case(
        key="number",
        unit="",
        expected=lambda: 998 * 0.05 * 0.02 / _ETA,
        measured=lambda: engine.outcome(_PAGE).reynolds,
        # The page's fit gives water 0.2 % more viscosity than the table.
        tolerance=0.003,
        sources=(_NUMBER, _WATER),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="edge",
        unit="m/s",
        expected=lambda: 2300 * 0.001003 / (998 * 0.017),
        measured=lambda: engine.outcome(_LAB).straight_to_m_s,
        tolerance=0.001,
        sources=(_ACCEPTED,),
        setting=dict(asdict(_LAB)),
    ),
    Case(
        key="calm",
        unit="m/s",
        expected=_reynolds_calm,
        measured=lambda: engine.outcome(_TANK).straight_to_m_s,
        # The page rounds to 13 000.
        tolerance=0.02,
        sources=(_STEADY,),
        setting=dict(asdict(_TANK)),
    ),
    Case(
        key="straight",
        unit="Pa/m",
        expected=lambda: 64 / (998 * 0.05 * 0.02 / _ETA) / 0.02 * 998 * 0.05**2 / 2,
        measured=lambda: engine.outcome(_PAGE).straight_pa_m,
        tolerance=0.003,
        sources=(_POISEUILLE, _WATER),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="torn",
        unit="Pa/m",
        expected=_torn,
        measured=lambda: engine.outcome(_FAST).torn_pa_m or 0.0,
        tolerance=0.001,
        sources=(_BLASIUS, _WATER),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="slope",
        unit="",
        expected=lambda: 1.722,
        measured=lambda: math.log2(engine.torn_loss(0.6, 20.0, 20.0) / engine.torn_loss(0.3, 20.0, 20.0)),
        # A measured slope against Blasius's fit, which has 1.75.
        tolerance=0.02,
        sources=(_SLOPE,),
        setting=dict(asdict(_FAST)),
    ),
)
