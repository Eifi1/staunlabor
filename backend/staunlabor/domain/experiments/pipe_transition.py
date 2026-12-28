"""The thread in the pipe tears (the page ``inkthread``): water runs through a glass pipe and carries a thread of ink in its
middle, straight as a ruler as long as it runs slowly; a little faster, and eddies tear the thread and fill the pipe with colour.

The model: one number, ``Re = ρ·v·D/η`` (Reynolds 1883), decides. With an ordinary inflow the water runs straight below 2300, in
passing patches of eddies up to 4000 and in eddies throughout above (Warwick's laboratory handout; C. Wassgren's notes, Purdue).
With an inflow as calm as Reynolds's own, from a tank at rest through a trumpet, the thread stays straight up to about 13 000
("Laminar–turbulent transition", Wikipedia, after Fung), and then tears at once. What a metre of smooth pipe costs in pressure is
``f·ρ·v²/(2·D)`` with ``f = 64/Re`` while the water runs straight (Hagen and Poiseuille) and ``f = 0.3164/Re^¼`` in eddies
(Blasius, up to Re = 100 000). Between 2300 and 4000 no formula is used: the loss changes with every patch that passes.
Water's viscosity is :mod:`brownian`'s; its density is kept at 20 °C's. Closed forms: no time loop.

Left out: the first stretch behind the inlet, where the flow still finds its shape; rough walls, bends and valves; how large a
push is that tears the thread (a sharp border stands for what depends on every trembling); how long a patch lives, and the eddies
themselves: where the thread tears and what the cloud looks like is drawn, not reckoned.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.brownian import viscosity_mpa_s

#: Water at 20 °C, kg/m³ (Warwick's handout).
DENSITY = 998.0
#: Below this Reynolds number water in a pipe runs straight, with an ordinary inflow.
STRAIGHT_BELOW = 2300.0
#: From this one on it is in eddies throughout.
TORN_FROM = 4000.0
#: Up to this one it stayed straight for Reynolds, with a calm inflow.
CALM_BELOW = 13000.0
#: Blasius's fit for a smooth pipe.
BLASIUS = 0.3164

ORDINARY = "ordinary"
CALM = "calm"


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Flow:
    """The pipe's inner width, mm, the water's mean speed, m/s, its temperature, °C, and how it comes in: ``ordinary``, or
    ``calm`` as in Reynolds's tank."""

    width_mm: float = 20.0
    speed_m_s: float = 0.05
    water_c: float = 20.0
    inflow: str = ORDINARY

    def __post_init__(self) -> None:
        _within("width_mm", self.width_mm, 5, 50)
        _within("speed_m_s", self.speed_m_s, 0.02, 1)
        _within("water_c", self.water_c, 10, 50)
        if self.inflow not in (ORDINARY, CALM):
            raise ValueError("inflow must be ordinary or calm")


@dataclass(frozen=True)
class Outcome:
    """What comes of it: the Reynolds number; whether the thread is ``straight``, torn in ``patches`` or ``torn``; up to which
    speed it stays straight and from which on it is torn throughout, m/s; the water's viscosity, mPa·s; the litres a minute;
    and the pressure a metre of pipe costs, Pa, with the thread straight and, from Re = 4000 on, with it torn."""

    reynolds: float
    state: str
    straight_to_m_s: float
    torn_from_m_s: float
    viscosity_mpa_s: float
    litres_min: float
    straight_pa_m: float
    torn_pa_m: float | None


def speed_at(reynolds: float, width_mm: float, water_c: float) -> float:
    """The mean speed, m/s, at which the water in this pipe has that Reynolds number: ``v = Re·η/(ρ·D)``."""
    return reynolds * viscosity_mpa_s(water_c) / (DENSITY * width_mm)


def straight_loss(speed_m_s: float, width_mm: float, water_c: float) -> float:
    """Pa for each metre of pipe while the water runs straight: ``f·ρ·v²/(2·D)`` with ``f = 64/Re``."""
    reynolds = DENSITY * speed_m_s * width_mm / viscosity_mpa_s(water_c)
    return 64 / reynolds * DENSITY * speed_m_s**2 / (2 * width_mm * 1e-3)


def torn_loss(speed_m_s: float, width_mm: float, water_c: float) -> float:
    """Pa for each metre of smooth pipe with the water in eddies: ``f·ρ·v²/(2·D)`` with ``f = 0.3164/Re^¼``."""
    reynolds = DENSITY * speed_m_s * width_mm / viscosity_mpa_s(water_c)
    return BLASIUS / reynolds**0.25 * DENSITY * speed_m_s**2 / (2 * width_mm * 1e-3)


def outcome(f: Flow) -> Outcome:
    """The page's numbers for ``f``."""
    viscosity = viscosity_mpa_s(f.water_c)
    # mm over mPa·s: the thousandths cancel.
    reynolds = DENSITY * f.speed_m_s * f.width_mm / viscosity
    low, high = (CALM_BELOW, CALM_BELOW) if f.inflow == CALM else (STRAIGHT_BELOW, TORN_FROM)
    state = "straight" if reynolds < low else "patches" if reynolds < high else "torn"
    return Outcome(
        reynolds=reynolds,
        state=state,
        straight_to_m_s=speed_at(low, f.width_mm, f.water_c),
        torn_from_m_s=speed_at(high, f.width_mm, f.water_c),
        viscosity_mpa_s=viscosity,
        litres_min=math.pi * (f.width_mm * 1e-3) ** 2 / 4 * f.speed_m_s * 60000,
        straight_pa_m=straight_loss(f.speed_m_s, f.width_mm, f.water_c),
        torn_pa_m=torn_loss(f.speed_m_s, f.width_mm, f.water_c) if reynolds >= TORN_FROM else None,
    )
