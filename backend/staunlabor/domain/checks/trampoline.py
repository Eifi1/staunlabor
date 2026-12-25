"""Higher with every jump, checked: how long a contact lasts and how long the flight between two contacts at seven times the body's
weight, against the formulas of Pendrill and Eager; how long the mat takes to its deepest point, against the round figure
Burke's thesis reckons with; how deep the mat goes, from the energy of a stretched spring (derived); what one stretch of the legs brings, against the
contact stepped through in time (derived); and the height where gain and loss are equal (derived).

The task's references were written from memory. Wikipedia's "Trampolining" gives neither heights nor forces, only that the time of
flight has counted since 2010; the forces, the mat's stiffness and the loss are from Pendrill and Eager's paper, two theses of
Loughborough University and a paper on a finite element model. Blajer and Czaplicki's papers (2001, 2003), which the theses stand on, were
not read (no open text found).

There is no time loop: the page draws the browser port (``simulate/trampoline.ts``), held to this engine by ``simulate/cases``. The
expected values are worked by hand from the sources, never by the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import trampoline as engine

_URL_PE = "https://doi.org/10.1088/0031-9120/50/1/64"
_CITE_PE = (
    "A.-M. Pendrill, D. Eager, “Free fall and harmonic oscillations – analysing trampoline jumps”, Physics Education 50 "
    "(2015) 64–70, authors' version"
)

_CONTACT = Source(
    cite=f"{_CITE_PE}, §2 (t_c = 2·arccos(−1/(N − 1))/ω)",
    url=_URL_PE,
    quote="The time in contact with the trampoline during a full cycle is given by",
)
_FLIGHT = Source(
    cite=f"{_CITE_PE}, §2 (t_air = 2·√(N² − 2N)/ω)",
    url=_URL_PE,
    quote="Neglegting energy losses, the jumper will land again after a time",
)
_SPRING = Source(
    cite=f"{_CITE_PE}, §2",
    url=_URL_PE,
    quote="As long as the person is in contact with the trampoline, it exerts an upwards force, given by F (z) = −kz, where k is "
    "the ”spring constant” of the trampoline, and z is the vertical displacement from the rest position of the trampoline "
    "(positive is upwards).",
)
_LEGS = Source(
    cite=f"{_CITE_PE}, §2",
    url=_URL_PE,
    quote="While the feet are in contact with the trampoline, the users can add energy to the system, by raising the centre of mass "
    "when the forces are largest, e.g. by stretching the legs or swinging the arms.",
)
_STIFF = Source(
    cite="J. Qian and others, “A Finite Element Model for Estimation of Contact Dynamics During a Jumping Movement on a Trampoline”, "
    "Journal of Human Kinetics 73 (2020) 59–72, §Static experiment",
    url="https://doi.org/10.2478/hukin-2019-0127",
    quote="Therefore, the equivalent stiffness was determined as 5.69 KN/m.",
)
_BURKE = Source(
    cite="D. J. Burke, “The mechanics of the contact phase in trampolining”, PhD thesis, Loughborough University (2015), §4.3 "
    "(a trampolinist of 60.1 kg, §3.2.2; the thesis' example lands at 9 m/s)",
    url="https://repository.lboro.ac.uk/articles/thesis/The_mechanics_of_the_contact_phase_in_trampolining/9605120",
    quote="the total time taken for the bed to reach maximum depression is approximately 180 ms",
)
_ELASTIC = Source(
    cite="Wikipedia, “Elastic energy” (the formula: U = ½·k·Δx²)",
    url="https://en.wikipedia.org/wiki/Elastic_energy",
    quote="The elastic potential energy equation is used in calculations of positions of mechanical equilibrium.",
)
_JAQUES = Source(
    cite="H. P. Jaques, “Determining and modelling the forces exerted by a trampoline suspension system”, MPhil thesis, "
    "Loughborough University (2008), §5.2.2.2 (table 5.2: takeoff at 3.691 and 5.662 m/s, so 14 and 18 % of the energy lost)",
    url="https://repository.lboro.ac.uk/articles/thesis/"
    "Determining_and_modelling_the_forces_exerted_by_a_trampoline_suspension_system/9616454",
    quote="Experiment 1 model inputs were a mass of 14.7 kg and an initial vertical velocity of -3.99 m/s. Experiment 2 model "
    "inputs were a mass of 14.7 kg and an initial vertical velocity of -6.25 m/s.",
)

_G = 9.80665
_K = 5690.0
_KG = 60.0
_OMEGA = math.sqrt(_K / _KG)
#: The fall after which the mat pushes with seven times the weight: ½·k·x² = m·g·(h + x) at x = 7·m·g/k.
_SEVEN_M = 17.5 * _KG * _G / _K

#: A body that only lets itself bounce, on a mat that loses nothing: the sources' case.
_STIFF_LEGS: dict[str, float] = {"stretch_m": 0.0, "loss": 0.0}


def _setting(**changed: float) -> dict[str, float | str]:
    return {**asdict(engine.Jumper()), **changed}


def _first(**changed: float) -> engine.Jump:
    """The page's first jump."""
    return engine.figures(engine.Jumper(**changed), 0).jump


def _depth_by_energy(fall_m: float) -> float:
    """``½·k·x² = m·g·(h + x)``, solved for the depth."""
    weight = _KG * _G
    return (weight + math.sqrt(weight**2 + 2 * _K * weight * fall_m)) / _K


def _stepped(depth: float, down: float, until_bottom: bool) -> tuple[float, float]:
    """The body on the mat, ``z'' = g − k·z/m``, in steps of 0.1 ms (classical Runge–Kutta) to the deepest point or until the mat
    lets go; the last step is shortened until it ends there."""

    def pull(z: float) -> float:
        return _G - _K * z / _KG

    step = 1e-4
    while step > 1e-15:
        k1, l1 = down, pull(depth)
        k2, l2 = down + step / 2 * l1, pull(depth + step / 2 * k1)
        k3, l3 = down + step / 2 * l2, pull(depth + step / 2 * k2)
        k4, l4 = down + step * l3, pull(depth + step * k3)
        z = depth + step / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        v = down + step / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
        if v < 0 if until_bottom else z < 0:
            step /= 2
        else:
            depth, down = z, v
    return depth, down


def _next_by_steps(from_m: float, stretch_m: float, loss: float) -> float:
    """The next highest point: down to the deepest point, the legs' stretch, up again, the loss."""
    depth, down = _stepped(0.0, math.sqrt(2 * _G * (from_m + stretch_m)), until_bottom=True)
    _, up = _stepped(depth + stretch_m, down, until_bottom=False)
    return (1 - loss) * up**2 / (2 * _G)


def _level_by_hand(stretch_m: float, loss: float) -> float:
    """``λ·h = (1 − λ)·s·(1 + u + s/(4w))`` with ``w = m·g/(2k)`` and ``u² = 1 + (h + s)/w``: a quadratic in ``u``."""
    w = _KG * _G / (2 * _K)
    gain = (1 - loss) * stretch_m
    a, b = loss * w, -gain
    c = -loss * (w + stretch_m) - gain * (1 + stretch_m / (4 * w))
    u = (-b + math.sqrt(b * b - 4 * a * c)) / (2 * a)
    return (u * u - 1) * w - stretch_m


CASES: tuple[Case, ...] = (
    Case(
        key="contact",
        unit="s",
        # N = 7: 2·arccos(−1/6)/ω.
        expected=lambda: 2 * math.acos(-1 / 6) / _OMEGA,
        measured=lambda: (jump := _first(**_STIFF_LEGS, first_m=_SEVEN_M)).before_s + jump.after_s,
        tolerance=1e-9,
        sources=(_CONTACT, _SPRING, _STIFF),
        setting=_setting(**_STIFF_LEGS, first_m=_SEVEN_M),
    ),
    Case(
        key="flight",
        unit="s",
        # N = 7: 2·√35/ω.
        expected=lambda: 2 * math.sqrt(35) / _OMEGA,
        measured=lambda: (jump := _first(**_STIFF_LEGS, first_m=_SEVEN_M)).fall_s + jump.rise_s,
        tolerance=1e-9,
        sources=(_FLIGHT, _SPRING, _STIFF),
        setting=_setting(**_STIFF_LEGS, first_m=_SEVEN_M),
    ),
    Case(
        key="deepest",
        unit="s",
        expected=lambda: 0.18,
        # A fall of 4.13 m ends at 9 m/s.
        measured=lambda: _first(**_STIFF_LEGS, mass_kg=60.1, first_m=4.13).lowest_s,
        # "Approximately", and a bound in his optimisation; that it goes with his 9 m/s is this page's pairing. The real mat has a
        # mass and gets stiffer.
        tolerance=0.1,
        sources=(_BURKE, _STIFF),
        setting=_setting(**_STIFF_LEGS, mass_kg=60.1, first_m=4.13),
    ),
    Case(
        key="depth",
        unit="m",
        expected=lambda: _depth_by_energy(2.0),
        measured=lambda: _first(**_STIFF_LEGS, first_m=2.0).lowest_m,
        tolerance=1e-9,
        sources=(_ELASTIC, _STIFF),
        derived=True,
        setting=_setting(**_STIFF_LEGS, first_m=2.0),
    ),
    Case(
        key="stretch",
        unit="m",
        expected=lambda: _next_by_steps(2.0, 0.07, 0.15),
        measured=lambda: _first(first_m=2.0).next_m,
        tolerance=1e-6,
        sources=(_LEGS, _SPRING, _STIFF, _JAQUES),
        derived=True,
        setting=_setting(first_m=2.0),
    ),
    Case(
        key="level",
        unit="m",
        expected=lambda: _level_by_hand(0.07, 0.15),
        measured=lambda: engine.figures(engine.Jumper(), 0).level_m or 0.0,
        tolerance=1e-9,
        sources=(_LEGS, _SPRING, _STIFF, _JAQUES),
        derived=True,
        setting=_setting(),
    ),
)
