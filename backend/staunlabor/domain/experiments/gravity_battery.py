"""The crane that stores power (the page ``blocktower``): heavy blocks raised by day and let down at night, one after the other, to light a
village.

**The model.** A block of mass ``m`` raised by ``h`` holds ``E = m·g·h`` (Wikipedia, "Gravity battery"). On the way up the motor takes more
than that, on the way down the generator gives less: the shares are what Energy Vault measured on its test tower in Arbedo-Castione in
December 2020, with a block of 35 tonnes and 42 m (its investor presentation of June 2022, slide 20): 4.124 kWh taken, 3.906 kWh held,
3.106 kWh given back. The village draws an even power, a household's year spread over its hours; one block sinks after the other, each as
fast as the village uses up what it gives.

**From the sources.** The household: 2190 kWh a year, two people in a flat, the Swiss Federal Office of Energy's typical one. The bath: 130
litres from 15 to 38 °C (Öko-Test). The lithium-ion cell: 3.6 V and 2 Ah in 50 g, Wikipedia's 18650, whose footnote has "under 50 g".

**Assumed here:** a night of ten hours, the same draw in every one of them; the tower's two shares for every block and height; every block goes
the whole height.

**Left out:** the crane's trips between two blocks, the wind, what the machines draw while they wait, a cell's own losses, and that the blocks
of a tower stacked from themselves rise by only about half its height on average.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
KWH_J = 3.6e6
#: Energy Vault's test tower: a block's energy over what the motor took, and what came back over the block's energy.
UP = 3.906 / 4.124
DOWN = 3.106 / 3.906
#: A typical two-person household in a Swiss flat: its year spread over the hours, kW.
HOME_KW = 2190 / 8760
NIGHT_H = 10.0
#: A bath: 130 litres warmed by 23 degrees, J.
BATH_J = 130 * 4184.0 * 23
#: A lithium-ion cell: 3.6 V · 2 Ah in 50 g, Wh/kg.
CELL_WH_KG = 3.6 * 2.0 / 0.05

BLOCKS = (1, 200)
BLOCK_T = (1.0, 1000.0)
LIFT_M = (5.0, 1000.0)
HOMES = (1, 300)
HOUR = (0.0, NIGHT_H)
#: Rounding: a block a hair short of the ground, or of the morning, is there.
HAIR = 1e-9


@dataclass(frozen=True)
class Setup:
    """The blocks up on the tower, each one's mass, t, how far each goes down, m, the households in the village, and the hour of the night."""

    blocks: int = 20
    block_t: float = 35.0
    lift_m: float = 100.0
    homes: int = 100
    hour: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the blocks", self.blocks, BLOCKS),
            ("a block's mass, t,", self.block_t, BLOCK_T),
            ("the height, m,", self.lift_m, LIFT_M),
            ("the households", self.homes, HOMES),
            ("the hour", self.hour, HOUR),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.blocks % 1 or self.homes % 1:
            raise ValueError("blocks and households are whole numbers")


@dataclass(frozen=True)
class BlocktowerFigures:
    #: One block: what it holds up there, what the motor took for it, and what the generator gives back, kWh.
    held_kwh: float
    taken_kwh: float
    back_kwh: float
    #: What one block gives back in hot baths, and how long the village lives on it, h.
    baths: float
    block_h: float
    #: The village's draw, kW, and its whole night, kWh.
    village_kw: float
    night_kwh: float
    #: The blocks a whole night takes, and how long those up there last, h (beyond the night, too).
    needed: int
    lasts_h: float
    #: At this hour: the blocks that are down, how far the next has sunk (0 to 1), and whether the windows are lit.
    down: int
    sunk: float
    lit: bool
    #: What a kilogram holds at this height, Wh, and how high a lithium-ion cell would have to be raised to hold as much as it is charged with, km.
    held_wh_kg: float
    cell_km: float


def figures(s: Setup) -> BlocktowerFigures:
    held = s.block_t * 1000 * G0 * s.lift_m / KWH_J
    back = held * DOWN
    village = s.homes * HOME_KW
    night = village * NIGHT_H
    block_h = back / village
    lasts = s.blocks * block_h
    gone = min(float(s.blocks), s.hour / block_h)
    down = math.floor(gone + HAIR)
    return BlocktowerFigures(
        held_kwh=held,
        taken_kwh=held / UP,
        back_kwh=back,
        baths=back * KWH_J / BATH_J,
        block_h=block_h,
        village_kw=village,
        night_kwh=night,
        needed=math.ceil(night / back - HAIR),
        lasts_h=lasts,
        down=down,
        sunk=max(0.0, gone - down),
        lit=s.hour < lasts or lasts >= NIGHT_H - HAIR,
        held_wh_kg=G0 * s.lift_m / 3600,
        cell_km=CELL_WH_KG * 3600 / G0 / 1000,
    )
