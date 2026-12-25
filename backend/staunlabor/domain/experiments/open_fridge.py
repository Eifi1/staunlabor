"""Leaving the fridge open (the page ``fridgeopen``): what a fridge does to the kitchen it stands in.

A fridge makes no cold, it moves heat: it draws ``eps*P`` from its inside with the electric power ``P`` and gives off
``(eps + 1)*P`` at its back (Wikipedia, "Coefficient of performance": the heating coefficient is greater by one than the
cooling one). Three set-ups in one closed kitchen:

* **closed**: the machine carries out the ``SEEPS_W`` that seep in through the fridge's walls, and rests in between: it
  takes ``SEEPS_W/eps`` on average, so a better one takes less and a stronger one only rests longer. What it draws came
  from the kitchen, which keeps the electricity and nothing else. A machine too weak for the ``SEEPS_W`` runs all the
  time; the inside then stays warmer, until no more seeps in than it draws.
* **open**: the kitchen's air streams in, the thermostat never lets the machine rest (the University of Illinois'
  Physics Van). What is drawn comes from the kitchen and goes back to it: again the electricity stays, all of it.
* **outside**: the door open to the kitchen, the back outdoors, as an air conditioner stands. Now the kitchen loses
  ``eps*P``, until it is as cold as the inside of a fridge and the thermostat lets the machine rest.

The kitchen is one lump of heat capacity ``C`` at one temperature, which passes ``K`` watts per kelvin on to its
surroundings: ``C dT/dt = q - K (T - 20 °C)``, solved exactly.

Sources: ``HEAT_J`` is the medium building class of ISO 13790 as the Buildings library of Lawrence Berkeley National
Laboratory lists it (the standard itself was not read); the coefficient of 2 is the RP-Energie-Lexikon's order of
magnitude. **Assumed**: 100 W while running, 40 W seeping into the closed fridge (which makes Wikipedia's 20 W on average
for an economical one, and a fifth of the time running), 20 W/K for a small kitchen, a coefficient that does not change
with the temperature.

Left out: that more seeps into the fridge as the kitchen warms, the store of cold in the food and the lining, that the air warms before the walls do, warm and cold corners,
the lamp, moisture that freezes on the coil, and people, sun and cooking.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "AREAS_M2",
    "COPS",
    "DAY_H",
    "FRIDGE_C",
    "HEAT_J",
    "LOSSES_W_K",
    "POWERS_W",
    "SEEPS_W",
    "SETUPS",
    "SURROUND_C",
    "Kitchen",
    "KitchenFigures",
    "figures",
    "temperature",
]

SETUPS = ("closed", "open", "outside")
#: The surroundings, and the kitchen at the start, °C.
SURROUND_C = 20.0
#: The inside of the fridge, °C: colder it does not make the kitchen.
FRIDGE_C = 5.0
#: The heat that seeps in through the walls of the closed fridge, W; assumed.
SEEPS_W = 40.0
#: Heat capacity of a room for each square metre of its floor, J/(K·m²): ISO 13790's medium class.
HEAT_J = 165_000.0
#: How long the page looks, hours.
DAY_H = 24.0
POWERS_W = (50.0, 200.0)
COPS = (0.5, 5.0)
AREAS_M2 = (8.0, 30.0)
LOSSES_W_K = (0.0, 60.0)


@dataclass(frozen=True)
class Kitchen:
    """How the fridge stands, its electric power while it runs, W, the heat it draws for each unit of electricity, the
    kitchen's floor, m², and what the kitchen passes on to its surroundings, W/K."""

    setup: str = "open"
    power_w: float = 100.0
    cop: float = 2.0
    area_m2: float = 12.0
    loss_w_k: float = 20.0

    def __post_init__(self) -> None:
        if self.setup not in SETUPS:
            raise ValueError(f"the set-up is one of {', '.join(SETUPS)}")
        _within("the power in watts", self.power_w, POWERS_W)
        _within("the coefficient of performance", self.cop, COPS)
        _within("the floor in square metres", self.area_m2, AREAS_M2)
        _within("the loss in watts per kelvin", self.loss_w_k, LOSSES_W_K)


@dataclass(frozen=True)
class KitchenFigures:
    """What the machine moves while the kitchen is warmer than ``FRIDGE_C``, on average over its runs and rests, and what
    becomes of the kitchen."""

    electric_w: float
    drawn_w: float
    released_w: float
    #: What the kitchen gains; below naught it loses.
    gain_w: float
    capacity_mj_k: float
    first_hour_k: float
    #: After ``DAY_H``.
    day_c: float
    day_kwh: float
    #: The time constant ``C/K``, h, and where the temperature is heading, °C; none in a kitchen that lets nothing out.
    lag_h: float | None
    settles_c: float | None
    #: When the kitchen is as cold as the fridge, h, if within ``DAY_H``.
    rests_h: float | None


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{name} is {bounds[0]:g} to {bounds[1]:g}")


def _electric_w(k: Kitchen) -> float:
    """The electricity the machine takes, averaged over its runs and rests, W."""
    return min(k.power_w, SEEPS_W / k.cop) if k.setup == "closed" else k.power_w


def _gain_w(k: Kitchen) -> float:
    """The heat the kitchen gains, W."""
    return -k.cop * k.power_w if k.setup == "outside" else _electric_w(k)


def _unheld_k(k: Kitchen, hours: float) -> float:
    """How much warmer the kitchen is after ``hours`` with a machine that never rests, K."""
    capacity = HEAT_J * k.area_m2
    seconds = 3600 * hours
    if k.loss_w_k == 0:
        return _gain_w(k) * seconds / capacity
    return -_gain_w(k) / k.loss_w_k * math.expm1(-k.loss_w_k * seconds / capacity)


def temperature(k: Kitchen, hours: float) -> float:
    """The kitchen's temperature, °C, ``hours`` after the fridge was set up so."""
    _within("the time in hours", hours, (0.0, DAY_H))
    return max(FRIDGE_C, SURROUND_C + _unheld_k(k, hours))


def _rests_h(k: Kitchen) -> float | None:
    """When the kitchen reaches ``FRIDGE_C``, h, or none within the day."""
    if SURROUND_C + _unheld_k(k, DAY_H) >= FRIDGE_C:
        return None
    fall = SURROUND_C - FRIDGE_C
    capacity = HEAT_J * k.area_m2
    if k.loss_w_k == 0:
        return fall * capacity / -_gain_w(k) / 3600
    return -math.log1p(fall * k.loss_w_k / _gain_w(k)) * capacity / k.loss_w_k / 3600


def figures(k: Kitchen) -> KitchenFigures:
    """Everything the page shows of one kitchen."""
    electric = _electric_w(k)
    capacity = HEAT_J * k.area_m2
    rests = _rests_h(k)
    kwh = electric * DAY_H / 1000
    if rests is not None:
        # From then on the machine only carries out what leaks in from the warmer surroundings.
        holding = k.loss_w_k * (SURROUND_C - FRIDGE_C) / k.cop
        kwh = (electric * rests + holding * (DAY_H - rests)) / 1000
    return KitchenFigures(
        electric_w=electric,
        drawn_w=k.cop * electric,
        released_w=(k.cop + 1) * electric,
        gain_w=_gain_w(k),
        capacity_mj_k=capacity / 1e6,
        first_hour_k=temperature(k, 1.0) - SURROUND_C,
        day_c=temperature(k, DAY_H),
        day_kwh=kwh,
        lag_h=capacity / k.loss_w_k / 3600 if k.loss_w_k > 0 else None,
        settles_c=max(FRIDGE_C, SURROUND_C + _gain_w(k) / k.loss_w_k) if k.loss_w_k > 0 else None,
        rests_h=rests,
    )
