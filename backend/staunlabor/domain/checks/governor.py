"""The balls that throttle the steam, checked: the arms' angle against the
conical pendulum's period; the slower speed under a heavier load (derived from
the governor's equilibrium in the sources); the drop from light to heavy load
against the definition of droop; the friction at which hunting begins, against
Vyshnegradsky's condition as Sotomayor, Mello and Braga write it for any steam
valve; the beat of the hunting at that edge, timed in the live run (derived from
their characteristic polynomial); and the engine without a governor, whose speed
climbs evenly.

Read: arXiv:math/0604177 and arXiv:nlin/0702044 in full where they treat the
governor, Maxwell's *On Governors* (Wikisource), and Wikipedia. Not read:
Vyshnegradsky's paper and Pontryagin's textbook themselves, whose equations and
condition are quoted from the two papers. Maxwell's own condition is for other
governors (Jenkin's, Thomson's), so it stands on the page, not here.

The expected values are the sources' formulas worked by hand from the page's
settings (arms of 0.5 m, 50 turns a minute at half load); none is the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import centrifugal_governor as engine

_CITE_SMB = (
    "J. Sotomayor, L. F. Mello, D. de Carvalho Braga, “Stability and Hopf Bifurcation in the Watt Governor System”, "
    "arXiv:math/0604177"
)
_URL_SMB = "https://arxiv.org/abs/math/0604177"
_CITE_BH = "R. Ball, P. Holmes, “Dynamical systems, stability, and chaos”, arXiv:nlin/0702044"
_URL_BH = "https://arxiv.org/abs/nlin/0702044"

_CONE = Source(
    cite="Wikipedia, “Conical pendulum”, §Analysis",
    url="https://en.wikipedia.org/wiki/Conical_pendulum",
    quote="Substituting this value for r yields a formula whose only varying parameter is the suspension angle θ: "
    "t = 2π√(L cos θ/g)",
)
_REST = Source(
    cite=f"{_CITE_BH}, §3",
    url=_URL_BH,
    quote="For a given load F the engine speed and fly-ball angle are required to remain constant, and the unique "
    "steady state or equilibrium coordinates are easily found as ψ0 = 0, cos ϕ0 = F/k, n²ω0² = g/ cos ϕ0.",
)
_OFFSET = Source(
    cite="Wikipedia, “Proportional control”",
    url="https://en.wikipedia.org/wiki/Proportional_control",
    quote="A drawback of proportional control is that it cannot eliminate the residual SP − PV error in processes with "
    "compensation e.g. temperature control, as it requires an error to generate a proportional output.",
)
_DROOP = Source(
    cite="Wikipedia, “Droop speed control”",
    url="https://en.wikipedia.org/wiki/Droop_speed_control",
    quote="Droop% = (No load speed − Full load speed)/No load speed",
)
_CONDITION = Source(
    cite=f"{_CITE_SMB}, §2.2, Eq. 8",
    url=_URL_SMB,
    quote="In terms of the WGS physical parameters, condition (6) is equivalent to h′(0) I η/m > 1, where "
    "η = |dΩ0/dF| = − s(Ω0) tan ϕ0/(2 M′(ϕ0) s′(Ω0)) is the non-uniformity of the performance of the engine which "
    "quantifies the change in the engine speed with respect to the load … The general condition (8) is equivalent to "
    "the original conditions given by Vyshnegradskii",
)
_POLYNOMIAL = Source(
    cite=f"{_CITE_SMB}, §2.2, Eq. 7",
    url=_URL_SMB,
    quote="−p(λ) = λ³ + (h′(0)/m) λ² + (g sin²ϕ0/(l cos ϕ0)) λ − 2 g M′(ϕ0) s′(Ω0) sin ϕ0/(l I s(Ω0)).",
)
_FLYWHEEL = Source(
    cite=f"{_CITE_SMB}, §2.1, Eq. 1",
    url=_URL_SMB,
    quote="dΩ/dτ = (1/I)(M(ϕ) − F)",
)

#: The page's numbers, written out again: g, the arms, 50 turns a minute, the flywheel's four seconds.
_G = 9.80665
_ARM = 0.5
_TURN_S = 1.2
_OMEGA = 2 * math.pi / _TURN_S
_SPIN_UP_S = 4.0
#: g/(l·ω²) = 9.80665/(0.5 · 5.23599²) = 0.71541.
_COS = _G / (_ARM * _OMEGA**2)


def _speed(load: float, gain: float) -> float:
    """Turns a minute at which ``u = ½ − k·2l·(cos φ_n − cos φ)`` equals the load."""
    return 30 / math.pi * math.sqrt(_G / (_ARM * (_COS + (load - 0.5) / (gain * 2 * _ARM))))


def _least_friction(gain: float) -> float:
    """The source's condition with the page's valve, ``M(φ)/I = (ω_n/S)·u`` and ``s(Ω) = Ω``, at half
    load: ``η/I⁻¹`` from its formula with ``−M′ = (ω_n/S)·2lk·sin φ``, then ``h′(0)/m = 1/(I·η)``."""
    phi = math.acos(_COS)
    slope = _OMEGA / _SPIN_UP_S * 2 * _ARM * gain * math.sin(phi)
    return 2 * slope / (_OMEGA * math.tan(phi))


#: k = 5 closes 5 % of the valve a centimetre: 1.789 a second.
_EDGE = _least_friction(5.0)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "load": 0.5,
        "gain": 3.0,
        "friction": 2.0,
        "spin_up_s": _SPIN_UP_S,
        "governor": "on",
    }
    out.update(values)
    return out


def _figures(load: float = 0.5, gain: float = 3.0) -> engine.GovernorFigures:
    return engine.figures(engine.Setup(load=load, gain=gain))


def _beat_s() -> float:
    """The time of one swing in the live run at the edge, over ten swings: how
    often the arms pass their resting angle outwards after a small nudge."""
    s = engine.Setup(gain=5.0, friction=_EDGE)
    y = engine.at_rest(s)
    middle = y[0]
    y = (middle, 0.01, *y[2:])
    passes: list[float] = []
    t = 0.0
    while len(passes) < 12:
        after = engine.step(s, y, engine.STEP_S)
        if y[0] < middle <= after[0]:
            passes.append(t + engine.STEP_S * (middle - y[0]) / (after[0] - y[0]))
        y, t = after, t + engine.STEP_S
    return (passes[11] - passes[1]) / 10


def _runaway_rpm() -> float:
    """Four seconds of the live run, the valve left at 80 % and the load down to 50 %."""
    s = engine.Setup(regulated=False)
    y = engine.at_rest(s)
    return engine.rpm(engine.step(s, (*y[:3], 0.8, 0.0), 4.0)[2])


CASES: tuple[Case, ...] = (
    Case(
        key="angle",
        unit="°",
        # cos φ = 9.80665 · 1.2²/(4π² · 0.5) = 0.71541, φ = 44.323°.
        expected=lambda: math.degrees(math.acos(_G * _TURN_S**2 / (4 * math.pi**2 * _ARM))),
        measured=lambda: _figures().angle_deg,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_CONE,),
        setting=_setting(),
    ),
    Case(
        key="slower",
        unit="1/min",
        # cos φ = 0.71541 + 0.3/3 = 0.81541, ω = √(9.80665/(0.5 · 0.81541)) = 4.9045 rad/s.
        expected=lambda: _speed(0.8, 3.0),
        measured=lambda: _figures(load=0.8).speed_rpm,
        tolerance=1e-9,
        sources=(_REST, _OFFSET),
        derived=True,
        setting=_setting(load=0.8),
    ),
    Case(
        key="droop",
        unit="%",
        # (55.43 − 45.90)/55.43 = 17.2 %.
        expected=lambda: 100 * (_speed(0.1, 3.0) - _speed(0.9, 3.0)) / _speed(0.1, 3.0),
        measured=lambda: 100 * _figures().droop,
        tolerance=1e-9,
        sources=(_DROOP, _REST),
        setting=_setting(load=0.9),
    ),
    Case(
        key="edge",
        unit="1/s",
        # 2 · (5.236/4) · 5 · 0.71541/5.236 = 5 · 0.71541/2 = 1.7885.
        expected=lambda: _EDGE,
        measured=lambda: _figures(gain=5.0).friction_needed,
        tolerance=1e-9,
        sources=(_CONDITION,),
        setting=_setting(gain=5.0, friction=_EDGE),
    ),
    Case(
        key="beat",
        unit="s",
        # At the edge λ² = −p: 2π/(ω·sin φ) = 1.2 s/sin 44.323° = 1.7174 s.
        expected=lambda: _TURN_S / math.sin(math.acos(_COS)),
        measured=_beat_s,
        # Swings of a quarter of a degree in a live run: the finite swing and the time between steps.
        tolerance=1e-3,
        sources=(_POLYNOMIAL,),
        derived=True,
        setting=_setting(gain=5.0, friction=_EDGE),
    ),
    Case(
        key="runaway",
        unit="1/min",
        # 50 + 0.3 · 50 · 4 s/4 s = 65.
        expected=lambda: 50.0 + (0.8 - 0.5) * 50.0 * 4.0 / _SPIN_UP_S,
        measured=_runaway_rpm,
        # A steady push: the stepping makes no error but rounding.
        tolerance=1e-9,
        sources=(_FLYWHEEL,),
        setting=_setting(governor="off", valve=0.8),
    ),
)
