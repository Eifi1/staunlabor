"""The steam works on after it is shut off (the page ``steamlocomotive``): one end of a steam engine's cylinder, its valve shut early.

**The model.** Fresh steam of the pressure ``p₁`` follows the piston for the share ``c`` of its stroke, then the valve shuts and the steam
trapped expands with pressure times volume constant, ``p = p₁·(c + ε)/(x + ε)``, ``ε`` the clearance, the room left at the piston's dead
point. The other side of the piston is open and holds the back pressure ``p₀``. That is the ideal diagram of "Steam Engines" (Machinery's
Reference Series 70, 1911) and of R. H. Thurston's "A History of the Growth of the Steam-Engine" (1878). The mean pressure over a stroke is
``p₁·[c + (c + ε)·ln((1 + ε)/(c + ε))] − p₀``. Fresh steam needed is what fills the cylinder at the cut-off less what the clearance still
held; its density is a power law laid through a steam table (within one per cent of it over the page's pressures).

**The locomotive.** Cylinders 22 by 30 inches, some 11 per cent of clearance, 200 psi in the boiler: Illinois Central 958, tested on rollers
by E. C. Schmidt, J. M. Snodgrass and R. B. Keller (University of Illinois, Bulletin 82, 1915). :func:`measured` has their steam for the
work at 20 miles an hour, which the page draws beside the model.

**What it leaves out,** and what makes the real engine best near a third and not as early as can be: the steam that turns to water on the
cooler cylinder walls, the pressure lost in ports and pipes, valves that open and shut slowly and let out before the end, the steam squeezed
on the way back, the drop in pressure of dry saturated steam that does work, leaks, friction. The boiler and its coal are not modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: A cylinder's bore and stroke, m: 22 and 30 inches.
BORE_M = 0.5588
STROKE_M = 0.762
#: Dry saturated steam: its density at 10 bar, kg/m³, and how it grows with the pressure (laid through a steam table).
DENSITY_10_BAR = 5.145
DENSITY_POWER = 0.95
#: A pound in an hour for a horsepower (550 foot-pounds a second), in kg for a kWh.
KG_KWH = 0.45359237 / 0.74569987
#: Bulletin 82, tables 6 and 29: the seven tests of series 2 at 20 miles an hour, cut-off in per cent and dry steam, pounds an hour for
#: each indicated horsepower: tests 2087, 2080, 2077, 2073, 2072, 2084 and 2094.
MEASURED_LB = ((16.6, 30.65), (16.9, 30.87), (24.0, 27.36), (29.6, 27.20), (41.5, 27.19), (48.4, 28.69), (57.0, 29.39))
#: The bounds: the cut-off, per cent of the stroke, the pressures, bar (absolute), and the clearance, per cent of the stroke's volume.
CUTOFF_PCT = (10.0, 100.0)
PRESSURE_BAR = (7.0, 17.0)
CLEARANCE_PCT = (0.0, 15.0)
BACK_BAR = (0.0, 1.5)


@dataclass(frozen=True)
class Setup:
    """When the valve shuts, the fresh steam's pressure, the clearance, and the pressure the used steam is pushed out against."""

    cutoff_pct: float = 30.0
    pressure_bar: float = 14.8
    clearance_pct: float = 11.0
    back_bar: float = 1.2

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the cut-off", self.cutoff_pct, CUTOFF_PCT),
            ("the pressure", self.pressure_bar, PRESSURE_BAR),
            ("the clearance", self.clearance_pct, CLEARANCE_PCT),
            ("the back pressure", self.back_bar, BACK_BAR),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class SteamlocomotiveFigures:
    #: The mean of the pressure on one side less that on the other, bar, and the force on the piston it makes, kN.
    mean_bar: float
    force_kn: float
    #: Fresh steam for one stroke, g, and for a kilowatt-hour, kg; the latter also with the valve open for the whole stroke.
    steam_g: float
    steam_kg_kwh: float
    full_kg_kwh: float
    #: The pressure left as the used steam is let out, and the part of the work, back pressure taken off, that is done after the valve has shut, per
    #: cent: the diagram's areas.
    end_bar: float
    expansion_pct: float


@dataclass(frozen=True)
class Moment:
    """How far the piston has come (0 to 1), the pressure on its left and right, bar, and what the left end is doing."""

    way: float
    left_bar: float
    right_bar: float
    phase: str


@dataclass(frozen=True)
class Test:
    cutoff_pct: float
    steam_kg_kwh: float


def pressure_at(s: Setup, way: float) -> float:
    """The pressure behind the piston once it has come the share ``way`` of its stroke, bar."""
    if not 0 <= way <= 1:
        raise ValueError("the piston's way is a share from 0 to 1")
    cut, room = s.cutoff_pct / 100, s.clearance_pct / 100
    return s.pressure_bar if way <= cut else s.pressure_bar * (cut + room) / (way + room)


def _rate(s: Setup) -> tuple[float, float, float, float]:
    """The push with the valve open and after it has shut, both as shares of ``p₁``; the mean pressure, bar; steam a stroke, kg/m³."""
    cut, room = s.cutoff_pct / 100, s.clearance_pct / 100
    after = (cut + room) * math.log((1 + room) / (cut + room))
    density = DENSITY_10_BAR * (s.pressure_bar / 10) ** DENSITY_POWER
    steam = density * (cut + room - room * s.back_bar / s.pressure_bar)
    return cut, after, s.pressure_bar * (cut + after) - s.back_bar, steam


def steam_kg_kwh(s: Setup) -> float:
    """Fresh steam for a kilowatt-hour at the piston: 36 bar times a cubic metre are one."""
    _, _, mean, steam = _rate(s)
    return 36 * steam / mean


def figures(s: Setup) -> SteamlocomotiveFigures:
    open_, after, mean, steam = _rate(s)
    area = math.pi * BORE_M**2 / 4
    return SteamlocomotiveFigures(
        mean_bar=mean,
        force_kn=100 * mean * area,
        steam_g=1000 * steam * area * STROKE_M,
        steam_kg_kwh=steam_kg_kwh(s),
        full_kg_kwh=steam_kg_kwh(replace(s, cutoff_pct=100.0)),
        end_bar=pressure_at(s, 1.0),
        expansion_pct=100 * (s.pressure_bar * after - (1 - open_) * s.back_bar) / mean,
    )


def moment(s: Setup, turned_deg: float) -> Moment:
    """The engine once the crank has turned by ``turned_deg`` (0 up to 360) from the left dead point; a long connecting rod."""
    if not 0 <= turned_deg < 360:
        raise ValueError("the crank's angle is 0 up to 360 degrees")
    way = (1 - math.cos(math.radians(turned_deg))) / 2
    if turned_deg >= 180:
        return Moment(way, s.back_bar, pressure_at(s, 1 - way), "out")
    return Moment(way, pressure_at(s, way), s.back_bar, "in" if way <= s.cutoff_pct / 100 else "shut")


def measured() -> tuple[Test, ...]:
    """The Illinois tests in this page's units."""
    return tuple(Test(cutoff_pct=cut, steam_kg_kwh=pounds * KG_KWH) for cut, pounds in MEASURED_LB)
