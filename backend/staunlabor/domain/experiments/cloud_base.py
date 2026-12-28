"""Why clouds are flat below (the page ``cloudform``): bubbles of warm air rise from fields and from a lake, and each turns to cloud at the
height where it has cooled to its dew point. Bubbles that set out equally warm and equally damp do so at the same height: the flat base.

**Rising** (:func:`_dry_c`). A bubble that takes up no heat and mixes with nothing cools by ``Γ_d = g/c_p``, 9.77 K a kilometre (the
mountain's, :mod:`lapse_rate`).

**The base** (:func:`_base_m`). The bubble keeps its vapour, but its pressure falls, and the vapour's share of it falls along. With Poisson's
law, ``p ∝ T^(c_p/R)``, the vapour's pressure is ``e_s(T_d)·(T/T_0)^(c_p/R)``, and the base is where that is all the vapour the cooled air
can hold::

    e_s(T_b) = e_s(T_d)·(T_b/T_0)^(c_p/R)

``e_s`` is the mountain's Magnus formula. The ground's own pressure drops out: the base is counted from the ground, however high that lies.
The dew point falls by about 1.8 K a kilometre on the way, the temperature closes in on it by 8 K a kilometre, and that is Espy's rule, 125 m
for each kelvin between the two (English Wikipedia, "Lifting condensation level").

**In the cloud** (:func:`_cloudy_c`) the condensing vapour gives off its heat, and the bubble cools more slowly, by
:func:`lapse_rate.moist_lapse_k_m` in the standard atmosphere's pressure over ground at sea level, stepped by Runge–Kutta.

**What it leaves out.** Why a bubble rises and where it stops: that takes the temperature of the air around it, so the cloud's top on the page is
the reader's slider, not a result. That bubbles mix with the drier air around them; that droplets need air slightly over 100 %, some 10 m
more (the same article); the vapour's own share in air's heat capacity, with which the base of the page's air would lie
about 1 % higher; ice. Real bubbles probably carry air from a deep layer, not from the ground alone: with 400 measured cloud bases the base
reckoned from the ground's air came out consistently too low, off by some 260 m on the mean, the one from the lowest 100 hPa's mean air by some
45 m (843 and 144 ft; Craven, Jewell and Brooks, *Weather and Forecasting* 17 (2002) 885). Layer clouds are not
made this way at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.lapse_rate import (
    C_PD,
    ESPY_M_K,
    KELVIN,
    R_SD,
    dew_point_c,
    dry_lapse_k_m,
    moist_lapse_k_m,
    pressure_pa,
    saturation_pa,
)

#: The bounds: the ground air's temperature and dew point, °C; how much higher the dew point is over the lake, K; how high the bubbles are, m.
TEMP_C = (5.0, 35.0)
DEW_C = (0.0, 25.0)
LAKE_K = (0.0, 5.0)
HEIGHT_M = (0.0, 5000.0)

#: The halvings that find the base, Runge–Kutta's longest step and the distance of the drawn course's points, m.
HALVINGS = 60
STEP_M = 50.0
COURSE_M = 250.0


@dataclass(frozen=True)
class Setup:
    """The air at the ground, how much damper it is over the lake, and how high the bubbles have risen."""

    temp_c: float = 25.0
    dew_c: float = 15.0
    lake_k: float = 0.0
    height_m: float = 2700.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the air, °C,", self.temp_c, TEMP_C),
            ("the dew point, °C,", self.dew_c, DEW_C),
            ("the lake's lead, K,", self.lake_k, LAKE_K),
            ("the height, m,", self.height_m, HEIGHT_M),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.dew_c > self.temp_c:
            raise ValueError("the dew point is at most the air's temperature")


def _dry_c(temp_c: float, z: float) -> float:
    """``T = T_0 − Γ_d·z``: the clear bubble's temperature ``z`` up, °C."""
    return temp_c - dry_lapse_k_m() * z


def _dew_c(temp_c: float, dew_c: float, z: float) -> float:
    """The clear bubble's dew point ``z`` up, °C: its vapour's pressure falls as the air's does, by Poisson's law."""
    share = ((_dry_c(temp_c, z) + KELVIN) / (temp_c + KELVIN)) ** (C_PD / R_SD)
    return dew_point_c(saturation_pa(dew_c) * share)


def _base_m(temp_c: float, dew_c: float) -> float:
    """The height where the bubble has cooled to its dew point, m, by halving; naught if it sets out saturated."""
    if dew_c >= temp_c:
        return 0.0
    low, high = HEIGHT_M
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _dry_c(temp_c, mid) <= _dew_c(temp_c, dew_c, mid):
            high = mid
        else:
            low = mid
    return high


def _cloudy_c(start_c: float, low: float, high: float) -> float:
    """The cloudy bubble's temperature at ``high``, m, from ``start_c`` at ``low``: Runge–Kutta in equal steps, °C."""
    n = max(1, math.ceil((high - low) / STEP_M))
    h = (high - low) / n
    t = start_c
    for i in range(n):
        z = low + i * h
        k1 = moist_lapse_k_m(t, pressure_pa(z))
        k2 = moist_lapse_k_m(t - h / 2 * k1, pressure_pa(z + h / 2))
        k3 = moist_lapse_k_m(t - h / 2 * k2, pressure_pa(z + h / 2))
        k4 = moist_lapse_k_m(t - h * k3, pressure_pa(z + h))
        t -= h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return t


@dataclass(frozen=True)
class Bubble:
    """One ground's air: its cloud's base, m, and how warm it is there, °C; and the bubble at the height set."""

    base_m: float
    base_c: float
    temp_c: float
    dew_c: float
    cloudy: bool


def _bubble(s: Setup, ground_dew_c: float) -> Bubble:
    base = _base_m(s.temp_c, ground_dew_c)
    base_c = _dry_c(s.temp_c, base)
    cloudy = s.height_m >= base
    temp = _cloudy_c(base_c, base, s.height_m) if cloudy else _dry_c(s.temp_c, s.height_m)
    dew = temp if cloudy else _dew_c(s.temp_c, ground_dew_c, s.height_m)
    return Bubble(base, base_c, temp, dew, cloudy)


def _lake_dew_c(s: Setup) -> float:
    """The dew point over the lake, °C: at most the air's temperature, where the air is saturated."""
    return min(s.temp_c, s.dew_c + s.lake_k)


@dataclass(frozen=True)
class CloudformFigures:
    #: The bubbles from the fields and from the lake.
    land: Bubble
    lake: Bubble
    #: The fields' air: between temperature and dew point, K; its relative humidity, %; the base by Espy's rule, m.
    spread_k: float
    humidity_pct: float
    espy_m: float
    #: How much lower the base hangs over the lake, m.
    step_m: float


def figures(s: Setup) -> CloudformFigures:
    """The page's numbers for ``s``."""
    land = _bubble(s, s.dew_c)
    lake = _bubble(s, _lake_dew_c(s))
    return CloudformFigures(
        land=land,
        lake=lake,
        spread_k=s.temp_c - s.dew_c,
        humidity_pct=100 * saturation_pa(s.dew_c) / saturation_pa(s.temp_c),
        espy_m=ESPY_M_K * (s.temp_c - s.dew_c),
        step_m=land.base_m - lake.base_m,
    )


@dataclass(frozen=True)
class Level:
    """A bubble on its way: how high, m, its temperature and its dew point, °C."""

    height_m: float
    temp_c: float
    dew_c: float


def course(s: Setup, over: str) -> list[Level]:
    """The whole way of a bubble from the fields (``land``) or the ``lake``, up to the highest height, its base among the points."""
    if over not in ("land", "lake"):
        raise ValueError("a bubble rises from land or lake")
    ground_dew = s.dew_c if over == "land" else _lake_dew_c(s)
    base = _base_m(s.temp_c, ground_dew)
    grid = [COURSE_M * i for i in range(round(HEIGHT_M[1] / COURSE_M) + 1)]
    levels = [Level(z, _dry_c(s.temp_c, z), _dew_c(s.temp_c, ground_dew, z)) for z in grid if z < base]
    at, t = base, _dry_c(s.temp_c, base)
    levels.append(Level(at, t, t))
    for z in grid:
        if z > base:
            t = _cloudy_c(t, at, z)
            at = z
            levels.append(Level(z, t, t))
    return levels
