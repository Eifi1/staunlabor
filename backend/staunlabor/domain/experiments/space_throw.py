"""Throwing to get about (the page ``spacethrow``): an astronaut adrift beside the ship has nothing to push on but what she carries.

**The model.** Astronaut and tools drift away from the ship along one line. Every :data:`THROW_EVERY_S` seconds she throws one
tool, at ``u`` as seen from herself after the throw. Nothing acts from outside, so the total momentum stays what it was
(Wikipedia, "Momentum", §Conservation; OpenStax, *University Physics 1*, 9.3), and a throw changes her speed by ``u·m/M``,
``M`` her mass before it with all she still carries (derived). The throws add up (:func:`gained`), each a little more than
the one before, since she has grown lighter. Between throws she coasts, so :func:`place` is a straight line from throw to throw.

**What it is compared with.** All tools in one throw at the same speed: ``u·n·m/M``. All in one throw with the work of a
single one: the pair flies apart with ``½·μ·u²``, ``μ`` the reduced mass, so the heavy bundle leaves more slowly (derived; the
same energy balance as in Wikipedia's "Tsiolkovsky rocket equation", §Limit of finite mass "pellet" expulsion). The same tools
in endlessly many parts: ``u·ln(M₀/M₁)``, the rocket equation (OpenStax 9.7).

**What is assumed.** 225 kg: a person of 80 kg, assumed, in NASA's suit for the ISS, 144.7 kg (Wikipedia, "Extravehicular Mobility Unit").
Three tools of 4 kg, together about the 13 kg of the bag lost outside the ISS in 2008 (Space.com). Ten metres off, drifting at
0.1 m/s, a throw at 5 m/s: as in an exercise of OpenStax's chapter 9. Ten seconds between two throws: assumed. She has
:data:`AIR_S`, the suit's backup supply, whatever she does: that the eight hours of its main supply are used up is assumed too.

**Left out.** The tumbling a throw beside her centre of mass sets off; the orbit, which bends the way back within minutes (the
page ``docking``); a tether and the jet pack she really wears; that heavy things leave the hand more slowly than light ones; the ship's own pull.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The sliders' ends: the astronaut in her suit and one tool, kg, how many tools, the throw and the drift, m/s, the gap, m.
ASTRONAUT_KG = (80.0, 300.0)
TOOL_KG = (0.5, 20.0)
TOOLS = (1, 10)
THROW_M_S = (1.0, 10.0)
DRIFT_M_S = (0.0, 0.8)
GAP_M = (5.0, 200.0)

#: From one throw to the next, s; assumed.
THROW_EVERY_S = 10.0
#: The backup supply of NASA's suit, s: 30 minutes.
AIR_S = 1800.0
#: How long she is watched after the last throw if she does not come home, s; chosen.
WATCH_S = 60.0
#: Slower than this she counts as standing still, m/s: what is left when a throw just cancels the drift.
STILL_M_S = 1e-9


@dataclass(frozen=True)
class Setup:
    """The astronaut with her suit, one tool and their number, the throw and its way, the drift away from the ship, the gap."""

    astronaut_kg: float = 225.0
    tool_kg: float = 4.0
    tools: int = 3
    throw_m_s: float = 5.0
    drift_m_s: float = 0.1
    gap_m: float = 10.0
    way: Literal["away", "towards"] = "away"

    def __post_init__(self) -> None:
        _between(self.astronaut_kg, ASTRONAUT_KG, "the astronaut in her suit has 80 to 300 kg")
        _between(self.tool_kg, TOOL_KG, "a tool has 0.5 to 20 kg")
        _between(self.tools, TOOLS, "there are 1 to 10 tools")
        if self.tools != int(self.tools):
            raise ValueError("the number of tools is whole")
        _between(self.throw_m_s, THROW_M_S, "a tool is thrown at 1 to 10 m/s")
        _between(self.drift_m_s, DRIFT_M_S, "the drift is 0 to 0.8 m/s")
        _between(self.gap_m, GAP_M, "the ship is 5 to 200 m away")
        if self.way not in ("away", "towards"):
            raise ValueError("a tool is thrown away from the ship or towards it")


@dataclass(frozen=True)
class Place:
    """One moment: how far from the ship, how fast towards it, the tools thrown so far and how far from the ship each is."""

    gap_m: float
    home_m_s: float
    thrown: int
    tools_m: tuple[float, ...]


@dataclass(frozen=True)
class SpaceThrowFigures:
    """The page's numbers. Speeds gained are counted without a sign; ``home_m_s`` is towards the ship, less than naught away from it."""

    first_m_s: float
    gain_m_s: float
    bundle_m_s: float
    same_work_m_s: float
    limit_m_s: float
    home_m_s: float
    turned_by: int | None
    home_s: float | None
    farthest_m: float
    run_s: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def gained(total_kg: float, tool_kg: float, tools: int, throw_m_s: float) -> float:
    """What ``tools`` throws one after the other give, m/s: ``Σ u·m/(M − k·m)``, ``M`` the mass before the first."""
    return sum(throw_m_s * tool_kg / (total_kg - k * tool_kg) for k in range(tools))


def _home_m_s(setup: Setup, thrown: int) -> float:
    """Her speed towards the ship after so many throws."""
    total = setup.astronaut_kg + setup.tools * setup.tool_kg
    gain = gained(total, setup.tool_kg, thrown, setup.throw_m_s)
    return (gain if setup.way == "away" else -gain) - setup.drift_m_s


def place(setup: Setup, seconds: float) -> Place:
    """Where she and the thrown tools are, ``seconds`` after the first throw; past the ship if she is not stopped there."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is a number, and not before the first throw")
    gap, home, thrown = setup.gap_m, -setup.drift_m_s, 0
    tools: list[float] = []
    while thrown < setup.tools and thrown * THROW_EVERY_S <= seconds:
        start = thrown * THROW_EVERY_S
        if thrown > 0:
            gap -= home * THROW_EVERY_S
        thrown += 1
        home = _home_m_s(setup, thrown)
        leaves = (setup.throw_m_s if setup.way == "away" else -setup.throw_m_s) - home
        tools.append(gap + leaves * (seconds - start))
    return Place(
        gap_m=gap - home * (seconds - (thrown - 1) * THROW_EVERY_S),
        home_m_s=home,
        thrown=thrown,
        tools_m=tuple(tools),
    )


def _home_s(setup: Setup) -> float | None:
    """When she reaches the ship: in the first stretch between two throws, or after the last, that takes her there."""
    for thrown in range(1, setup.tools + 1):
        start = (thrown - 1) * THROW_EVERY_S
        at = place(setup, start)
        if at.home_m_s <= STILL_M_S:
            continue
        there = at.gap_m / at.home_m_s
        if thrown == setup.tools or there <= THROW_EVERY_S:
            return start + there
    return None


def figures(setup: Setup) -> SpaceThrowFigures:
    """The page's numbers for one setup."""
    tool, tools, u = setup.tool_kg, setup.tools, setup.throw_m_s
    bundle = tools * tool
    total = setup.astronaut_kg + bundle
    # ½·μ·u² the same for one tool and for all: the total mass cancels in μ₁/μₙ.
    slower = math.sqrt(tool * (total - tool) / (bundle * (total - bundle)))
    home_s = _home_s(setup)
    last = (tools - 1) * THROW_EVERY_S
    run = last + WATCH_S if home_s is None else min(home_s, AIR_S)
    turns = [k for k in range(1, tools + 1) if _home_m_s(setup, k) > STILL_M_S]
    moments = [k * THROW_EVERY_S for k in range(tools) if k * THROW_EVERY_S < run]
    return SpaceThrowFigures(
        first_m_s=u * tool / total,
        gain_m_s=gained(total, tool, tools, u),
        bundle_m_s=u * bundle / total,
        same_work_m_s=u * slower * bundle / total,
        limit_m_s=u * math.log(total / setup.astronaut_kg),
        home_m_s=_home_m_s(setup, tools),
        turned_by=turns[0] if turns else None,
        home_s=home_s,
        farthest_m=max(setup.gap_m, *(place(setup, t).gap_m for t in [*moments, run])),
        run_s=run,
    )
