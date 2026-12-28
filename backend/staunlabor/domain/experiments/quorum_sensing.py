"""Bacteria that wait for company (the page ``quorum``): a small cube of water with glowing bacteria in it, the signal each of them lets out, and
the number from which all of them light up.

**The model.** One well-stirred cube, 0.1 mm across, which is one nanolitre, with ``N`` bacteria in it. Each lets out a signal at a basic rate
``a``, and up to ``1 + b`` times as much where the signal is dense (:func:`share`, a Hill function of the signal's concentration ``x``); water
exchanged carries it off at the rate ``g``::

    dx/dt = a·N·(1 + b·h(x)) − g·x,    h(x) = xⁿ/(Kⁿ + xⁿ)

The bacteria's light is ``h``, as a share of the most they give: the light and the signal's maker stand on the same stretch of their genes. The form
and the numbers are B. A. Hense, J. Müller, C. Kuttler and A. Hartmann's for *Vibrio fischeri* (*Sensors* 12 (2012) 4156): a threshold ``K`` of about
10 nmol/l, ``n`` = 2.5, ten times the basic production when switched on, and the basic production from a culture that grew at 0.32 per hour and
switched on after 12 hours, at 18 bacteria a nanolitre. They solve it for a colony in space with diffusion; the stirred cube is this site's.

**What it leaves out.** Differences from cell to cell, which are large; the second signal (C8) and the second feedback, by which the bacteria make
more of the receptor; the time from a gene to its light; food, and that the exchanged water would carry bacteria off too. A number of bacteria in
the cube is a mean, so it need not be whole.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The signal's concentration at which half the light is on, nmol/l, and how steep the switch is.
THRESHOLD_NM = 10.0
HILL = 2.5
#: The culture the basic production is reckoned from: its growth, 1/h, and its bacteria a nanolitre as it switched on.
GROWTH_H = 0.32
CULTURE = 18.0
#: What one bacterium in the cube adds to the signal unasked, nmol/l an hour.
MAKE_NM_H = THRESHOLD_NM * GROWTH_H / CULTURE
#: The page's ends: bacteria in the cube, the water's exchange, 1/h, how much more signal a switched-on one makes, and the longest run, h.
CELLS = (0.1, 1000.0)
LOSS_H = (0.0, 5.0)
FEEDBACK = (0.0, 20.0)
HOURS = (0.0, 48.0)
#: The longest step of the integration, h, and the most rounds in search of where the signal comes to rest.
STEP_H = 0.01
ROUNDS = 20_000
#: A nanolitre in cubic micrometres.
CUBE_UM3 = 1e6


@dataclass(frozen=True)
class Setup:
    #: Bacteria in the cube at the start.
    cells: float = 1.0
    #: How many times an hour the water is exchanged.
    loss_h: float = 1.0
    #: How many times the basic rate a switched-on bacterium makes on top of it.
    feedback: float = 9.0
    #: Whether the bacteria multiply.
    grows: bool = True

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the bacteria in the cube", self.cells, CELLS),
            ("the water's exchange, 1/h,", self.loss_h, LOSS_H),
            ("the amplification", self.feedback, FEEDBACK),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class State:
    hours: float
    cells: float
    signal_nm: float


@dataclass(frozen=True)
class QuorumFigures:
    #: How much of the full light is on now, %, and how many times the basic rate each bacterium makes signal.
    light_pct: float
    making: float
    #: Where the signal comes to rest with the bacteria now in the cube, nmol/l, and the light there, %; none without any exchange of water.
    rest_nm: float | None
    rest_pct: float | None
    #: Bacteria in the cube from which dark ones light up, and below which bright ones go dark; none where the light has no such jump.
    on_cells: float | None
    off_cells: float | None
    #: The edge of the cube of water that each has to itself as they light up, µm.
    room_um: float | None
    #: The exchange of water, 1/h, below which one alone in the cube lights up.
    alone_h: float | None


def share(signal_nm: float) -> float:
    """How much of the full light a signal turns on, 0 to 1."""
    power = (signal_nm / THRESHOLD_NM) ** HILL
    return power / (1 + power)


def _made(cells: float, signal_nm: float, feedback: float) -> float:
    """What all the bacteria add to the signal, nmol/l an hour."""
    return MAKE_NM_H * cells * (1 + feedback * share(signal_nm))


def balance_cells(signal_nm: float, loss_h: float, feedback: float) -> float:
    """How many bacteria just keep up a signal against the exchange of water."""
    return loss_h * signal_nm / (MAKE_NM_H * (1 + feedback * share(signal_nm)))


def folds_nm(feedback: float) -> tuple[float, float] | None:
    """The two signals at which :func:`balance_cells` turns round, nmol/l: with ``u = (x/K)ⁿ`` the roots of
    ``(1 + b)u² + (2 + b − bn)u + 1 = 0``. None where it only rises."""
    middle = feedback * HILL - feedback - 2
    root = middle * middle - 4 * (1 + feedback)
    if middle <= 0 or root < 0:
        return None
    low, high = ((middle + sign * math.sqrt(root)) / (2 * (1 + feedback)) for sign in (-1, 1))
    return THRESHOLD_NM * low ** (1 / HILL), THRESHOLD_NM * high ** (1 / HILL)


def rest_nm(setup: Setup, state: State) -> float | None:
    """Where the signal comes to rest if the bacteria stay as many: what they make, over the exchange, put in again and again. It climbs or falls
    to the same place as the signal does in time, since more signal never makes less."""
    if setup.loss_h == 0:
        return None
    x = state.signal_nm
    for _ in range(ROUNDS):
        following = _made(state.cells, x, setup.feedback) / setup.loss_h
        if abs(following - x) <= 1e-13 * following:
            return following
        x = following
    return x


def begin(setup: Setup) -> State:
    """The start: no signal yet."""
    return State(0.0, setup.cells, 0.0)


def advance(setup: Setup, state: State, hours: float) -> State:
    """The cube ``hours`` later, Runge–Kutta in steps of at most :data:`STEP_H`; the bacteria double in 2.2 h up to the page's most."""
    if not (math.isfinite(hours) and 0 <= hours <= HOURS[1]):
        raise ValueError(f"a run is from {HOURS[0]:g} to {HOURS[1]:g} hours")
    rate = GROWTH_H if setup.grows else 0.0
    steps = math.ceil(hours / STEP_H)
    dt = hours / steps if steps else 0.0

    def cells(after: float) -> float:
        return min(CELLS[1], state.cells * math.exp(rate * after))

    def slope(after: float, x: float) -> float:
        return _made(cells(after), x, setup.feedback) - setup.loss_h * x

    x = state.signal_nm
    for i in range(steps):
        t = i * dt
        k1 = slope(t, x)
        k2 = slope(t + dt / 2, x + dt / 2 * k1)
        k3 = slope(t + dt / 2, x + dt / 2 * k2)
        k4 = slope(t + dt, x + dt * k3)
        x += dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return State(state.hours + hours, cells(hours), x)


def figures(setup: Setup, state: State) -> QuorumFigures:
    """The page's numbers for the cube as it is now."""
    light = share(state.signal_nm)
    rest = rest_nm(setup, state)
    folds = folds_nm(setup.feedback)
    on, off = (balance_cells(x, setup.loss_h, setup.feedback) for x in folds) if folds else (None, None)
    return QuorumFigures(
        light_pct=100 * light,
        making=1 + setup.feedback * light,
        rest_nm=rest,
        rest_pct=None if rest is None else 100 * share(rest),
        on_cells=on,
        off_cells=off,
        room_um=(CUBE_UM3 / on) ** (1 / 3) if on else None,
        alone_h=1 / balance_cells(folds[0], 1.0, setup.feedback) if folds else None,
    )
