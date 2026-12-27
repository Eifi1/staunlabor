"""The storm that cuts the power (the page ``solarstorm``): a cloud from the sun shakes the Earth's magnetic field, the change
drives a current through the ground, and a long power line is a better way for it than rock.

**The ground's field.** The magnetic field swings by ``B`` once in the period ``T``, everywhere alike and level with the ground
(a plane wave), over ground of one resistivity ``ρ``: ``E = B·√(ω·ρ/µ₀)``, an eighth of a swing ahead of ``B`` (Ngwira and
Pulkkinen, NASA, equation 2, after Cagniard 1953). The swing reaches down to about the skin depth ``√(2ρ/(ω·µ₀))``.

**The line.** ``E`` along ``L`` kilometres is a voltage ``E·L`` between the two stations, where the transformers' middle points are
earthed. The three conductors lie side by side and the ground closes the loop: ``I = E·L/(r·L/3 + 2·R_s)``, the network formula
of Lehtinen and Pirjola for two nodes. The swing takes minutes, so for a grid of 50 or 60 swings a second this is a direct
current and only resistances count. ``r`` by the line's voltage is from a table of typical values (University of Utah, ECE
3600), ``R_s`` = 0.5 Ω of the transformer and 0.1 Ω of the earthing, "approximate values which are used frequently where true
resistances are not known" (Blake and others 2016).

**The mark.** In a test of Hydro-Québec's in 1990 transformers were driven into saturation in about a minute at some 17 A in each
conductor (Oak Ridge National Laboratory, ORNL-6665). From there they distort the grid's voltage and ask for more of it.

**What it leaves out.** Real ground conducts better further down, which makes slow swings much weaker than here; real storms are
no even swing, and strongest under the current in the sky; a line rarely lies exactly along the field; a grid has many lines
and stations that share the current; what the saturated transformers then do to the grid; series capacitors, which stop a
direct current.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MU0 = 4e-7 * math.pi

#: Ohms per kilometre of one conductor (a bundle from 345 kV up), by the voltage between two of them, kV.
LINES: dict[int, float] = {230: 0.055, 345: 0.037, 500: 0.029, 765: 0.013}
#: One station: its transformer and its earthing, Ω.
STATION_OHM = 0.5 + 0.1
#: In each conductor, A: Hydro-Québec's transformers saturated in about a minute.
SATURATION_A = 17.0

#: What the sliders allow: the magnetic swing, nT, its period, min, the ground's resistivity, Ω·m, the line's length, km.
SWING_NT = (10.0, 500.0)
PERIOD_MIN = (2.0, 30.0)
GROUND_OHM_M = (10.0, 20_000.0)
LENGTH_KM = (10.0, 1000.0)

#: 13 March 1989 in Québec, seconds after 2:44:17 a.m.: the first two compensators, the next four, the seventh, five lines.
TRIPS_S = ((0.0, 2.0), (16.0, 29.0), (59.0, 59.0), (67.682, 67.978))


@dataclass(frozen=True)
class Storm:
    #: How far the magnetic field swings to either side, nT, and how long one whole swing takes, min.
    swing_nt: float = 100.0
    period_min: float = 5.0
    ground_ohm_m: float = 10_000.0
    length_km: float = 300.0
    #: The line's kind: the voltage between two of its conductors.
    line_kv: int = 765

    def __post_init__(self) -> None:
        if self.line_kv not in LINES:
            raise ValueError("a line of 230, 345, 500 or 765 kV")
        for value, (low, high), what in (
            (self.swing_nt, SWING_NT, "nT of magnetic swing"),
            (self.period_min, PERIOD_MIN, "minutes for a swing"),
            (self.ground_ohm_m, GROUND_OHM_M, "ohm metres of ground"),
            (self.length_km, LENGTH_KM, "km of line"),
        ):
            if not low <= value <= high:
                raise ValueError(f"{low:g} to {high:g} {what}")


@dataclass(frozen=True)
class StormFigures:
    #: The magnetic field's fastest change, nT/min, the electric field's peak along the ground, V/km, the depth reached, km.
    rate_nt_min: float
    field_v_km: float
    depth_km: float
    #: The voltage between the stations at the peak, the loop's resistance, the current in it and in each conductor.
    voltage_v: float
    loop_ohm: float
    current_a: float
    phase_a: float
    #: The current in each conductor of an endless line, and the length that gives half of it.
    endless_a: float
    half_km: float
    #: From this length on each conductor has the 17 A at the peak; none if no line is long enough.
    saturation_km: float | None
    saturates: bool
    trips_s: tuple[tuple[float, float], ...]


def _omega(s: Storm) -> float:
    return 2 * math.pi / (s.period_min * 60)


def field_v_km(s: Storm) -> float:
    """The peak of the electric field along the ground: V/m of a swing in tesla, times a thousand metres."""
    return s.swing_nt * 1e-9 * math.sqrt(_omega(s) * s.ground_ohm_m / MU0) * 1000


def phase_a(s: Storm, length_km: float) -> float:
    """The peak current in each of the three conductors of a line this long."""
    loop = LINES[s.line_kv] * length_km / 3 + 2 * STATION_OHM
    return field_v_km(s) * length_km / loop / 3


def moment(s: Storm, share: float) -> tuple[float, float]:
    """This share of a swing after the magnetic field passed its middle: the field, nT, and the current in the loop, A."""
    turn = 2 * math.pi * share
    return s.swing_nt * math.sin(turn), 3 * phase_a(s, s.length_km) * math.sin(turn + math.pi / 4)


def figures(s: Storm) -> StormFigures:
    """The page's numbers for one storm, one ground and one line; every current is the swing's peak."""
    field = field_v_km(s)
    ohm_km = LINES[s.line_kv]
    phase = phase_a(s, s.length_km)
    # 17 A in each conductor: E·L = 3·17·(r·L/3 + 2·R_s), solved for L.
    spare = field - SATURATION_A * ohm_km
    return StormFigures(
        rate_nt_min=2 * math.pi * s.swing_nt / s.period_min,
        field_v_km=field,
        depth_km=math.sqrt(2 * s.ground_ohm_m / (_omega(s) * MU0)) / 1000,
        voltage_v=field * s.length_km,
        loop_ohm=ohm_km * s.length_km / 3 + 2 * STATION_OHM,
        current_a=3 * phase,
        phase_a=phase,
        endless_a=field / ohm_km,
        half_km=6 * STATION_OHM / ohm_km,
        saturation_km=6 * SATURATION_A * STATION_OHM / spare if spare > 0 else None,
        saturates=phase >= SATURATION_A,
        trips_s=TRIPS_S,
    )
