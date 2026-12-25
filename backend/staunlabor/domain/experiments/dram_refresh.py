"""The memory that forgets: a computer's main memory, whose bits are charges that leak away (the page ``dram``).

**The cell.** "A DRAM cell stores data as charge on a capacitor. Over time, this charge leaks" (J. Liu, B. Jaiyen, R. Veras,
O. Mutlu, "RAIDR: Retention-Aware Intelligent DRAM Refresh", ISCA 2012, section 1). Here the charge falls off exponentially
and the cell's holding time ``T`` is the time to its half: ``V = V₀·2^(−t/T)``. That the leak is in proportion to the
voltage is this model's assumption; the measured thing is the holding time.

**Reading.** The cell is joined to a long wire at half the voltage and shifts it by ``ΔV = (V − V₀/2)·C/(C + C_w)`` (US patent
7 692 990 B2; half: US 6 618 307 B2; 24 fF, 144 fF and 1.2 V are the simulation's of D. Lee et al., arXiv 1610.09604). The
amplifier then drives cell and wire to full or to empty, so reading writes again: that is the refresh. The amplifier here is
perfect, right down to a shift of naught; a real one loses the bit a little earlier, in the noise.

**The warmth.** J. Liu, B. Jaiyen, Y. Kim, C. Wilkerson, O. Mutlu, "An Experimental Study of Data Retention Behavior in Modern
DRAM Devices", ISCA 2013, section 4.1, measured from 50 to 70 °C that the holding time falls as ``e^(−0.0498·θ)`` in the
common case and as ``e^(−0.0625·θ)`` in the worst. The page carries it on to −50 and 85 °C, which they did not measure.

**Chosen here:** the 80 cells' holding times, a middle one of 10 s at 45 °C and their spread (a log-logistic one), dealt out
over the picture once and for all; the picture. **Left out:** cells whose empty state means "one", neighbours that disturb one
another, cells that change their holding time, rows of 8192, the error correction some memories have.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The refresh every row gets by the standard, s, and the rows it goes round.
STANDARD_S = 0.064
CHIP_ROWS = 8192
#: One row's refresh in an older SDRAM chip, s: 4 beats of a 133 MHz bus. RAIDR (section 2) has about 300 ns a refresh
#: command in the DRAM of 2012, one every 7.8 µs: nearly 4 % of the time, not 0.38.
ROW_S = 4 / 133e6
#: How the holding time falls with the warmth, 1/°C: the common case and the worst.
COMMON = 0.0498
WORST = 0.0625
#: The temperature of the measured holding times, °C, and the shortest one tested there, s: 24 rounds of 64 ms.
TESTED_C = 45.0
SHORTEST_S = 24 * STANDARD_S
#: A cell and its wire, F, and the full voltage, V.
CELL_F = 24e-15
WIRE_F = 144e-15
FULL_V = 1.2
#: The picture: a full cell for every ``#``, a row refreshed at a time.
PICTURE = (
    "..##..##..",
    ".########.",
    ".########.",
    ".########.",
    "..######..",
    "...####...",
    "....##....",
    "..........",
)
ROWS = 8
COLUMNS = 10
#: The cells' holding times: the middle one at 45 °C, s, the spread, and how their ranks are dealt out.
MIDDLE_S = 10.0
SPREAD = 0.3
STRIDE = 43
OFFSET = 7
#: A 32 GB memory's cells, and how many of them could not wait so long, s: twice and four times the standard.
CELLS_32GB = 2**38
WEAK = ((0.128, 30), (0.256, 1000))

INTERVAL_S = (0.064, 64.0)
TEMPERATURE_C = (-50.0, 85.0)
MOST_S = 10_000.0


@dataclass(frozen=True)
class Memory:
    """The memory: whether it has power, how often every row is refreshed, s, and its temperature, °C."""

    power: bool = True
    interval_s: float = STANDARD_S
    temperature_c: float = TESTED_C

    def __post_init__(self) -> None:
        if not (INTERVAL_S[0] <= self.interval_s <= INTERVAL_S[1]):
            raise ValueError("a refresh comes every 0.064 to 64 seconds")
        if not (TEMPERATURE_C[0] <= self.temperature_c <= TEMPERATURE_C[1]):
            raise ValueError("the memory is at -50 to 85 degrees")


@dataclass(frozen=True)
class Figures:
    #: Of the picture's full cells: the holding times of the weakest, the middle and the strongest, s.
    weakest_s: float
    middle_s: float
    strongest_s: float
    #: What the shortest holding time tested at 45 °C comes to here, reckoned cautiously, s.
    tested_s: float
    #: Every full cell is refreshed in time.
    keeps: bool
    #: Full cells, and how many of them would now be read as empty.
    full: int
    wrong: int
    #: The weakest cell's charge now, as a share, and the shift it gives its wire, mV.
    weakest_level: float
    nudge_mv: float
    #: In a chip of 8192 rows: the time from one row's refresh to the next, µs, and the share of the time it takes an older
    #: SDRAM chip.
    row_us: float
    busy: float


def full_cells() -> list[int]:
    """The picture's full cells, row by row from the top left, the weakest first."""
    cells = [k for k in range(ROWS * COLUMNS) if PICTURE[k // COLUMNS][k % COLUMNS] == "#"]
    return sorted(cells, key=lambda k: (k * STRIDE + OFFSET) % (ROWS * COLUMNS))


def holds_s(temperature_c: float, cell: int) -> float:
    """How long the cell keeps more than half its charge, s."""
    count = ROWS * COLUMNS
    share = ((cell * STRIDE + OFFSET) % count + 0.5) / count
    return MIDDLE_S * (share / (1 - share)) ** SPREAD * math.exp(-COMMON * (temperature_c - TESTED_C))


def level(m: Memory, cell: int, t: float) -> float:
    """A full cell's charge ``t`` seconds after the picture was written, as a share: leaking, filled up again at its row's
    refreshes, and empty for good once one of them came later than its holding time."""
    if not 0 <= t <= MOST_S:
        raise ValueError(f"the time is naught to {MOST_S:.0f} seconds")
    holds = holds_s(m.temperature_c, cell)
    first = m.interval_s * (cell // COLUMNS + 1) / ROWS
    if not m.power or t < first:
        return 2 ** (-t / holds)
    rounds = math.floor((t - first) / m.interval_s)
    if first > holds or (rounds > 0 and m.interval_s > holds):
        return 0.0
    return 2 ** (-(t - first - rounds * m.interval_s) / holds)


def _tested_s(temperature_c: float) -> float:
    """The shortest tested holding time at another temperature: the steeper law for warmer, the flatter one for colder, so that
    it is never made out longer than the measurement allows."""
    rate = WORST if temperature_c > TESTED_C else COMMON
    return SHORTEST_S * math.exp(-rate * (temperature_c - TESTED_C))


def figures(m: Memory, t: float) -> Figures:
    """The page's figures ``t`` seconds after the picture was written."""
    cells = full_cells()
    weakest, middle, strongest = (holds_s(m.temperature_c, cells[k]) for k in (0, len(cells) // 2, -1))
    now = level(m, cells[0], t)
    return Figures(
        weakest_s=weakest,
        middle_s=middle,
        strongest_s=strongest,
        tested_s=_tested_s(m.temperature_c),
        keeps=m.power and m.interval_s <= weakest,
        full=len(cells),
        wrong=sum(level(m, cell, t) < 0.5 for cell in cells),
        weakest_level=now,
        nudge_mv=1000 * (now - 0.5) * FULL_V * CELL_F / (CELL_F + WIRE_F),
        row_us=1e6 * m.interval_s / CHIP_ROWS,
        busy=CHIP_ROWS * ROW_S / m.interval_s,
    )


def weak_cells() -> list[tuple[float, int, float]]:
    """In a 32 GB memory: the refresh interval, s, the cells it would be too long for, and one in how many they are."""
    return [(interval, count, CELLS_32GB / count) for interval, count in WEAK]
