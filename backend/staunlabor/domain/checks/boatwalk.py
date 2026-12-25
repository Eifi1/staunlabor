"""Walking in a boat, checked: a canoe that slides 1.15 m under a man of 55 kg, against a worked exercise; a boat of
twice the walker's mass, which goes half his way; the common centre of mass, which stays where it was without drag; the
boat under linear drag as the walk ends, against the equation solved by hand (derived); the same boat two minutes later,
back at its start, against Chang and Jeon's "always"; and how the drag grows with the speed, against a hull towed in a
tank.

There is no route: the page draws the browser port (``simulate/boatwalk.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's own run.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import walk_in_boat as engine

_CANOE = Source(
    cite="Physics Forums, “Man walking on a floating canoe: how far does it move?” (25 May 2015), the exercise",
    url="https://www.physicsforums.com/threads/man-walking-on-a-floating-canoe-how-far-does-it-move.815688/",
    quote="A 55 kg man is standing on a 65 kg and 4.0 m length canoe that floats without friction on water. The man "
    "walks from a 0.75m from one end of the canoe to another point 0.75 from the other end of the canoe.",
)
_CANOE_ANSWER = Source(
    cite="The same thread, Orodruin's answer (#12)",
    url=_CANOE.url,
    quote="No, the center of mass does not move. You have computed that the center of mass moves by 1.14 m (1.15 m "
    "with correct rounding) it a frame that is attached to the canoe. How far must the canoe move for this to happen "
    "at the same time as the CoM does not move in the lake frame?",
)
_TWICE = Source(
    cite="Physics Forums, “How does a man walking on a frictionless raft move the raft?” (13 June 2009), #3",
    url="https://www.physicsforums.com/threads/how-does-a-man-walking-on-a-frictionless-raft-move-the-raft.319747/",
    quote="If the boat is twice the mass of the man then the man will move twice the distance the boat moves (relative "
    "to the water). And always in opposite directions.",
)
_CENTRE = Source(
    cite="Wikipedia, “Center of mass”, Linear momentum",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="for any system not subjected to external forces the momentum of the system will remain constant, which means "
    "the center of mass will move with constant velocity",
)
_NEWTON = Source(
    cite="Wikipedia, “Momentum”",
    url="https://en.wikipedia.org/wiki/Momentum",
    quote="the rate of change of a body's momentum is equal to the net force acting on it",
)
_LINEAR = Source(
    cite="Wikipedia, “Drag (physics)”",
    url="https://en.wikipedia.org/wiki/Drag_(physics)",
    quote="In this case, the force of drag is approximately proportional to velocity.",
)
_RECOVERY = Source(
    cite="D. E. Chang, S. Jeon, “On the Damping-Induced Self-Recovery Phenomenon in Mechanical Systems with Several "
    "Unactuated Cyclic Variables”, arXiv:1302.2109 (2013), abstract",
    url="https://arxiv.org/abs/1302.2109",
    quote="if an unactuated cyclic variable is under a viscous damping-like force and the system starts from rest, then "
    "the cyclic variable will always move back to its initial condition as the actuated variables come to stop.",
)
_TANK = Source(
    cite="Istanbul Technical University, NAME 312, “Tutorial 1”, table of the model's resistance, the row at 0.555 m/s "
    "(speed in m/s, resistance in kg and in N)",
    url="https://web.itu.edu.tr/takinaci/dersler/NAME312/TUTORIAL-01.pdf",
    quote="0.555 0.255 2.501",
)
_TANK_FAST = Source(cite="The same table, the row at 1.277 m/s", url=_TANK.url, quote="1.277 1.258 12.336")

#: The closed case's numbers, written out again by hand: masses in kg, the way in m, the walking speed in m/s, b in kg/s.
_WALKER, _BOAT, _WAY, _PACE = 70.0, 80.0, 2.1, 0.7
_B = 2.0 / 0.5


def _figures(**change: float | str) -> engine.WalkFigures:
    setup = engine.Setup(**change)  # type: ignore[arg-type]
    return engine.figures(setup, engine.run(setup))


def _closed() -> float:
    """``dX/dt + X/τ = −m·u/(m + M)`` from naught, with ``u = ū·(1 − cos ωt)``, solved at the walk's end."""
    tau = (_WALKER + _BOAT) / _B
    whole = _WAY / _PACE
    turn = (2 * math.pi / whole * tau) ** 2
    return -_WALKER / (_WALKER + _BOAT) * _PACE * tau * (1 - math.exp(-whole / tau)) * turn / (1 + turn)


def _twice() -> float:
    f = _figures(boat_kg=140.0)
    return f.ground_m / -f.boat_m


def _steeper() -> float:
    towed = engine.Setup(water="towed")
    return engine.drag(towed, 1.277) / engine.drag(towed, 0.555)


def _setting(**change: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the start and what the case changes."""
    start: dict[str, float | str] = {"walker_kg": 70.0, "boat_kg": 80.0, "way_m": 2.1, "pace_ms": 0.7}
    return {**start, "water": "none", "drag_n": 2.0, **change}


CASES: tuple[Case, ...] = (
    Case(
        key="canoe",
        unit="m",
        expected=lambda: 1.15,
        measured=lambda: -_figures(walker_kg=55.0, boat_kg=65.0, way_m=2.5).boat_m,
        # Given to the centimetre; 55 · 2.5 / 120 is 1.1458.
        tolerance=5e-3,
        sources=(_CANOE, _CANOE_ANSWER),
        setting=_setting(walker_kg=55.0, boat_kg=65.0, way_m=2.5),
    ),
    Case(
        key="twice",
        unit="",
        expected=lambda: 2.0,
        measured=_twice,
        # The run's own rounding only.
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=_setting(boat_kg=140.0),
    ),
    Case(
        key="centre",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: _figures().centre_m,
        # Naught but for rounding, compared absolutely.
        tolerance=1e-9,
        sources=(_CENTRE,),
        setting=_setting(),
    ),
    Case(
        key="closed",
        unit="m",
        # The equation solved by hand: 0.942 m from the start.
        expected=lambda: -_closed(),
        measured=lambda: -_figures(water="linear").boat_m,
        # The run's steps against the closed form.
        tolerance=1e-6,
        sources=(_NEWTON, _LINEAR),
        derived=True,
        setting=_setting(water="linear"),
    ),
    Case(
        key="back",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: _figures(water="linear", drag_n=20.0).last_m,
        # Two minutes are 32 times the time constant of 3.75 s; compared absolutely.
        tolerance=1e-9,
        sources=(_RECOVERY,),
        setting=_setting(water="linear", drag_n=20.0),
    ),
    Case(
        key="towed",
        unit="",
        # 12.336 N at 1.277 m/s over 2.501 N at 0.555 m/s.
        expected=lambda: 12.336 / 2.501,
        measured=_steeper,
        # The table's own power is 1.915, the page's 1.9.
        tolerance=0.02,
        sources=(_TANK, _TANK_FAST),
        setting=_setting(water="towed"),
    ),
)
