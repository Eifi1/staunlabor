"""The milk drives on (the page ``tanker``): a tank lorry brakes, its milk does not, and piles up at the front of the tank.

A round tank lies along the lorry, 7.55 m long and 1.015 m in radius, the one of T. Kandasamy, S. Rakheja and A. K. W. Ahmed, "An
Analysis of Baffles Designs for Limiting Fluid Slosh in Partly Filled Tank Trucks", *The Open Transportation Journal* 4, 23 (2010).
Its ends are flat here, theirs are domed. ``f`` is the share of the tank's volume that is filled, ``a`` the braking.

**At rest in the lorry** (:func:`rest`). While the lorry goes on braking evenly the milk comes to rest with its surface tilted by
``a/g`` (G. Bar-Meir, *Fluid Mechanics*, 4.4.1), as far as the tank's top and bottom let it. Its centre of mass is then ``x`` further
forward. ``m·x`` is what the braking has moved, in tonnes times metres: naught with no milk, naught with no room, and the same for
``f`` as for ``1 − f``, since the air goes back as the milk goes forward (the section is as wide above its middle as below).
So half is the most, for every braking. It is only what the shift adds to the front wheels' load: any braking, a fixed load's too, moves
some forward since the load sits above the road, and that part is not reckoned.

**On the way there** (:func:`run`). The equations of long waves in a channel (Saint-Venant's) for the filled section ``A`` and the flow
``Q``, seen from the lorry: ``A_t + Q_x = 0``, ``Q_t + (Q²/A + g·I)_x = a·A``, ``I`` the moment of the section about its surface,
between closed walls, by finite volumes with the fluxes of Harten, Lax and van Leer. Where the milk reaches the top the pressure
rises as in a narrow slot above it (Preissmann's device), so wide that a pressure wave runs at ``SLOT_M_S``. The push on the lorry is the
pressure on the front walls less that on the rear ones, averaged over a tenth of a second.

**The beat** is Merian's ``T = 2l/√(g·h)`` with ``h`` the section over the surface's width. For the paper's tank it gives 0.16, 0.21
and 0.27 swings a second at 40, 60 and 80 % of the height; the paper has 0.16, 0.21 and 0.26 (after Abramson).

**What it leaves out.** Milk is reckoned as heavy as water. No friction: a swing dies only in the breaking fronts, and a little in the
reckoning. The rise and fall of the milk counts for nothing against its way along the tank (long waves), so splashes and the sharp knock at a
wall are not in it, nor that the milk beside the walls is held at once: the push starts closer to naught than a real tank's; the push of a wave that hits the top depends on the slot. Walls between chambers are closed; baffles with holes,
which let the milk through and slow it, are not reckoned. The lorry brakes as given, whatever the milk does to it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

G = 9.81
#: The paper's tank: "A 7.55 m long circular cross-section tank of 1.015m radius".
LENGTH_M = 7.55
RADIUS_M = 1.015
SECTION_M2 = math.pi * RADIUS_M**2
#: As heavy as water, t/m³.
DENSITY_T_M3 = 1.0
#: How fast a wave of pressure runs where the milk fills the section.
SLOT_M_S = 30.0
#: Pieces of the tank's length: dividable by 1, 2, 3 and 4 chambers.
CELLS = 96
#: Steps of the table that finds the level and the pressure to a filled section.
TABLE = 512
#: Pieces of a chamber in the sum over the tilted surface.
SLICES = 200
#: Where the bottom runs dry, this film stays, m²: a hundredth of a litre on the whole tank's length.
DRY_M2 = 1e-6
#: From one picture to the next, and how long the lorry is watched after it has stopped.
FRAME_S = 0.1
AFTER_S = 10.0

#: Between these shares of the volume the milk moves; at 1 the tank is full and nothing does.
FILLS = (0.1, 0.95)
BRAKES_M_S2 = (1.0, 6.0)
SPEEDS_KM_H = (20.0, 80.0)
CHAMBERS = (1, 2, 3, 4)


@dataclass(frozen=True)
class Setup:
    """The share of the tank that is filled, how hard the lorry brakes, from what speed, and the chambers of the tank."""

    fill: float = 0.5
    brake_m_s2: float = 3.0
    speed_km_h: float = 50.0
    chambers: int = 1

    def __post_init__(self) -> None:
        if not (self.fill == 1 or FILLS[0] <= self.fill <= FILLS[1]):
            raise ValueError("fill must be 0.1 to 0.95, or 1")
        for name, value, (low, high) in (
            ("brake_m_s2", self.brake_m_s2, BRAKES_M_S2),
            ("speed_km_h", self.speed_km_h, SPEEDS_KM_H),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if self.chambers not in CHAMBERS:
            raise ValueError("chambers must be 1, 2, 3 or 4")


@dataclass(frozen=True)
class Rest:
    """The milk at rest in the evenly braking lorry."""

    #: The surface's height over the tank's bottom in the middle of a chamber, as if the tank had neither top nor bottom.
    middle_m: float
    #: How far the centre of the milk is ahead of where it was, and that times the milk's mass.
    shift_m: float
    moved_tm: float


@dataclass(frozen=True)
class Figures:
    mass_t: float
    #: There and back once, for a gentle wave; None in a full tank.
    period_s: float | None
    #: What the same mass would push with if it could not move.
    solid_kn: float
    stop_s: float
    end_s: float


@dataclass(frozen=True)
class Frame:
    #: The push forward on the lorry, averaged over the ``FRAME_S`` before this moment.
    push_kn: float
    shift_m: float
    #: The level over the tank's bottom in each of the ``CELLS`` pieces, rear to front.
    levels_m: tuple[float, ...]


@dataclass(frozen=True)
class Run:
    frames: tuple[Frame, ...]
    peak_kn: float


@dataclass(frozen=True)
class _Table:
    #: The slot's width, the height where it begins, and the section filled up to there.
    slot_m: float
    top_m: float
    section_m2: float
    levels_m: tuple[float, ...]
    pressures: tuple[float, ...]


def _section(level_m: float) -> float:
    """What is filled of the round section up to ``level_m``, m²."""
    y = min(max(level_m, 0.0), 2 * RADIUS_M)
    below = RADIUS_M - y
    return RADIUS_M**2 * math.acos(min(max(below / RADIUS_M, -1.0), 1.0)) - below * math.sqrt(y * (2 * RADIUS_M - y))


def _level(section_m2: float, top_m: float) -> float:
    """The level up to which ``section_m2`` is filled, by halving."""
    low, high = 0.0, top_m
    for _ in range(60):
        middle = (low + high) / 2
        if _section(middle) < section_m2:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@cache
def _table() -> _Table:
    """Level and pressure for ``TABLE`` even steps of the filled section: the run looks them up a million times."""
    slot = G * SECTION_M2 / SLOT_M_S**2
    top = RADIUS_M + math.sqrt(RADIUS_M**2 - slot**2 / 4)
    section = _section(top)
    levels = [_level(section * k / TABLE, top) for k in range(TABLE + 1)]
    pressures = [
        G * (section * k / TABLE * (y - RADIUS_M) + 2 / 3 * (y * (2 * RADIUS_M - y)) ** 1.5)
        for k, y in enumerate(levels)
    ]
    return _Table(slot, top, section, tuple(levels), tuple(pressures))


def _state(section_m2: float) -> tuple[float, float, float]:
    """To a filled section: the level, the pressure on a wall there (over the density) and how fast a wave runs."""
    table = _table()
    if section_m2 >= table.section_m2:
        over = (section_m2 - table.section_m2) / table.slot_m
        pressure = table.pressures[TABLE] + G * (table.section_m2 * over + table.slot_m * over * over / 2)
        return table.top_m, pressure, SLOT_M_S
    place = section_m2 / table.section_m2 * TABLE
    k = int(place)
    part = place - k
    y = table.levels_m[k] + part * (table.levels_m[k + 1] - table.levels_m[k])
    pressure = table.pressures[k] + part * (table.pressures[k + 1] - table.pressures[k])
    width = max(2 * math.sqrt(y * (2 * RADIUS_M - y)), table.slot_m)
    return y, pressure, min(SLOT_M_S, math.sqrt(G * section_m2 / width))


def rest(s: Setup) -> Rest:
    """The surface tilted by ``a/g`` in every chamber, at the height at which the chamber holds its milk."""
    length = LENGTH_M / s.chambers
    slope = s.brake_m_s2 / G
    if s.fill == 1:
        # Any surface above the roof holds the same milk: the one that just touches it at the rear.
        return Rest(middle_m=2 * RADIUS_M + slope * length / 2, shift_m=0.0, moved_tm=0.0)
    places = [((i + 0.5) / SLICES - 0.5) * length for i in range(SLICES)]
    low, high = -slope * length, 2 * RADIUS_M + slope * length
    for _ in range(50):
        middle = (low + high) / 2
        if sum(_section(middle + slope * x) for x in places) < s.fill * SECTION_M2 * SLICES:
            low = middle
        else:
            high = middle
    level = (low + high) / 2
    shift = sum(x * _section(level + slope * x) for x in places) / (SLICES * s.fill * SECTION_M2)
    return Rest(middle_m=level, shift_m=shift, moved_tm=figures(s).mass_t * shift)


def figures(s: Setup) -> Figures:
    """The milk's mass and beat, and when the lorry stands."""
    mass = DENSITY_T_M3 * s.fill * SECTION_M2 * LENGTH_M
    stop = s.speed_km_h / 3.6 / s.brake_m_s2
    return Figures(
        mass_t=mass,
        period_s=None if s.fill == 1 else 2 * LENGTH_M / s.chambers / _state(s.fill * SECTION_M2)[2],
        solid_kn=mass * s.brake_m_s2,
        stop_s=stop,
        end_s=stop + AFTER_S,
    )


class _Chamber:
    """One chamber's milk: the filled section and the flow in each piece, pushed on step by step. All chambers do the same."""

    def __init__(self, s: Setup) -> None:
        self.count = CELLS // s.chambers
        self.dx = LENGTH_M / CELLS
        self.sections = [s.fill * SECTION_M2] * self.count
        self.flows = [0.0] * self.count

    def step(self, longest_s: float, braking_s: float, brake_m_s2: float) -> tuple[float, float]:
        """One step, no longer than ``longest_s``, with the lorry braking for ``braking_s`` more: its time and the push on the walls
        (over the density) times it."""
        sections, flows, count = self.sections, self.flows, self.count
        states = [_state(a) for a in sections]
        speeds = [q / a for q, a in zip(flows, sections, strict=True)]
        fastest = max(abs(u) + state[2] for u, state in zip(speeds, states, strict=True))
        dt = min(0.8 * self.dx / fastest, longest_s)
        filled, pushed = [0.0] * (count + 1), [0.0] * (count + 1)
        for i in range(count + 1):
            # A closed wall: behind it the same milk comes the other way.
            left, right = max(i - 1, 0), min(i, count - 1)
            back, on = (-1 if i == 0 else 1), (-1 if i == count else 1)
            al, ar = sections[left], sections[right]
            ql, qr, ul, ur = back * flows[left], on * flows[right], back * speeds[left], on * speeds[right]
            s0 = min(ul - states[left][2], ur - states[right][2], 0.0)
            s1 = max(ul + states[left][2], ur + states[right][2], 0.0)
            fl, fr = ql * ul + states[left][1], qr * ur + states[right][1]
            filled[i] = (s1 * ql - s0 * qr + s0 * s1 * (ar - al)) / (s1 - s0)
            pushed[i] = (s1 * fl - s0 * fr + s0 * s1 * (qr - ql)) / (s1 - s0)
        gained = max(0.0, min(braking_s, dt)) * brake_m_s2
        for i in range(count):
            flows[i] += dt / self.dx * (pushed[i] - pushed[i + 1]) + gained * sections[i]
            sections[i] += dt / self.dx * (filled[i] - filled[i + 1])
            if sections[i] < DRY_M2:
                sections[i], flows[i] = DRY_M2, 0.0
        return dt, dt * (pushed[count] - pushed[0])


def _full(s: Setup, stop_s: float, count: int) -> list[Frame]:
    """A full tank: nothing moves, and the milk pushes as a solid load does."""
    solid = figures(s).solid_kn
    levels = (2 * RADIUS_M,) * CELLS
    braked = [max(0.0, min(stop_s - (k - 1) * FRAME_S, FRAME_S)) for k in range(1, count + 1)]
    return [Frame(0.0, 0.0, levels), *(Frame(solid * time / FRAME_S, 0.0, levels) for time in braked)]


def run(s: Setup) -> Run:
    """The milk from the first touch of the brake to ``AFTER_S`` after the stop, a picture every ``FRAME_S``."""
    f = figures(s)
    count = math.ceil(f.end_s / FRAME_S)
    if s.fill == 1:
        frames = _full(s, f.stop_s, count)
        return Run(tuple(frames), max(frame.push_kn for frame in frames))
    chamber = _Chamber(s)

    def picture(impulse: float) -> Frame:
        middle = (chamber.count - 1) / 2
        ahead = sum((i - middle) * a for i, a in enumerate(chamber.sections)) * chamber.dx / sum(chamber.sections)
        levels = tuple(_state(a)[0] for a in chamber.sections)
        return Frame(DENSITY_T_M3 * s.chambers * impulse / FRAME_S, ahead, levels * s.chambers)

    frames = [picture(0.0)]
    for k in range(count):
        left, impulse = FRAME_S, 0.0
        while left > 0:
            dt, push = chamber.step(left, f.stop_s - (k * FRAME_S + FRAME_S - left), s.brake_m_s2)
            left -= dt
            impulse += push
        frames.append(picture(impulse))
    return Run(tuple(frames), max(frame.push_kn for frame in frames))
