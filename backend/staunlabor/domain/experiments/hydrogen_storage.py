"""The detour over hydrogen (the page ``hydrogenstore``): what is left of wind electricity that is stored as hydrogen, and when it pays.

**The way through.** Electricity takes water apart, the hydrogen is squeezed into a cavern, and a fuel cell makes electricity of it
again. For one kilogram of hydrogen, whose higher heating value is 39.4 kWh (:data:`HHV_KWH_KG`), the electrolyser takes
``39.4/η_el`` and the compressor ``w``; the fuel cell gives ``39.4·η_fc``; the electronics keep a share ``η_u`` each way. So
``η = η_u²·39.4·η_fc/(39.4/η_el + w)`` (:func:`round_trip`). The numbers are those of the U.S. Department of Energy's assessment
(V. Viswanathan et al., PNNL-33283, August 2022, section 4.9): 72.5 %, 5 kWh/kg up to 200 bar, 50.7 %, 0.96; it states 31 %.

**The money** (:func:`compare`). A store that gives one kilowatt for ``h`` hours costs ``a + b·h`` dollars: ``a`` for what
turns electricity into something storable and back, ``b`` for each kilowatt-hour that is kept. Both come from two totals each in the
same assessment (2021 dollars, 100 MW). A year's share of it is the annuity at 6.52 % over 20 years, its financial assumptions; it
is spread over the ``n·h`` hours the store gives a year, and the electricity bought, ``p/η``, comes on top. A store is charged at
the power at which it is emptied, so a filling takes ``h/η`` hours and no more than ``8766/(h + h/η)`` go into a year.

**Left out:** repairs, taxes, the building time, worn cells and stacks that are replaced (which would hit battery and hydrogen when
used often), leaks and the battery's slow loss while it waits, the use of the waste heat, the ramping of the machines, and whether
there is a valley for a lake or salt for a cavern at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What a kilogram of hydrogen gives when it burns and its water condenses, kWh (285.8 kJ/mol, 2.016 g/mol).
HHV_KWH_KG = 39.4
#: The wind's electricity that the drawing follows, kWh.
PUT_IN_KWH = 3.0
#: The assessment's round trips from grid to grid: lithium iron phosphate and pumped water.
BATTERY_ROUND_TRIP = 0.8259
LAKE_ROUND_TRIP = 0.80
#: Two totals for each store, (hours, dollars a kilowatt-hour): 100 MW, 2021. The lake's second is that of 2030, which the
#: assessment leaves as it is.
BATTERY_TOTALS = ((4.0, 385.0), (10.0, 356.0))
LAKE_TOTALS = ((10.0, 263.0), (100.0, 83.0))
HYDROGEN_TOTALS = ((10.0, 295.37), (24.0, 126.39))
#: The real cost of capital and the years in which a store is paid off.
INTEREST = 0.0652
PAID_OFF_YEARS = 20
YEAR_H = 8766.0

#: The sliders' ends.
ELECTROLYSER = (0.5, 0.9)
SQUEEZE_KWH_KG = (0.0, 14.0)
CELL = (0.3, 0.7)
ELECTRONICS = (0.9, 1.0)
HOURS = (1.0, 1000.0)
FILLS = (1.0, 365.0)
PRICE_CT = (0.0, 20.0)
#: How finely :func:`pays_from_h` looks between the hours' ends, on a logarithmic scale.
LOOKS = 300


def _within(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Setup:
    """The way through hydrogen, and the task: how many hours at one kilowatt, how often a year, at what price of electricity."""

    electrolyser: float = 0.725
    squeeze_kwh_kg: float = 5.0
    cell: float = 0.507
    electronics: float = 0.96
    hours: float = 10.0
    fills: float = 365.0
    price_ct: float = 3.0

    def __post_init__(self) -> None:
        if not _within(self.electrolyser, ELECTROLYSER):
            raise ValueError("the electrolyser keeps 0.5 to 0.9")
        if not _within(self.squeeze_kwh_kg, SQUEEZE_KWH_KG):
            raise ValueError("squeezing takes naught to 14 kWh/kg")
        if not _within(self.cell, CELL):
            raise ValueError("the fuel cell keeps 0.3 to 0.7")
        if not _within(self.electronics, ELECTRONICS):
            raise ValueError("the electronics keep 0.9 to 1")
        if not _within(self.hours, HOURS):
            raise ValueError("the store lasts 1 to 1000 h")
        if not _within(self.fills, FILLS):
            raise ValueError("the store is filled 1 to 365 times a year")
        if not _within(self.price_ct, PRICE_CT):
            raise ValueError("the electricity costs naught to 20 ct")


@dataclass(frozen=True)
class Way:
    """Where :data:`PUT_IN_KWH` go: what each step loses, what the hydrogen holds, what comes back, kWh; the hydrogen, kg."""

    rectifier: float
    splitting: float
    squeezing: float
    hydrogen: float
    cell: float
    inverter: float
    back: float
    hydrogen_kg: float


@dataclass(frozen=True)
class Store:
    """One store at the task: its round trip, its building cost per kilowatt, its fillings a year, a delivered kilowatt-hour's cost."""

    round_trip: float
    build_usd: float
    fills: float
    delivered_ct: float


@dataclass(frozen=True)
class HydrogenstoreFigures:
    """All the page shows of a setup; ``pays_from_h`` is None where another store stays cheaper up to a thousand hours."""

    way: Way
    battery: Store
    lake: Store
    hydrogen: Store
    pays_from_h: float | None


def way(setup: Setup) -> Way:
    """The three kilowatt-hours from the wind turbine to the socket."""
    direct = PUT_IN_KWH * setup.electronics
    kg = direct / (HHV_KWH_KG / setup.electrolyser + setup.squeeze_kwh_kg)
    hydrogen = kg * HHV_KWH_KG
    made = hydrogen * setup.cell
    back = made * setup.electronics
    return Way(
        rectifier=PUT_IN_KWH - direct,
        splitting=hydrogen / setup.electrolyser - hydrogen,
        squeezing=kg * setup.squeeze_kwh_kg,
        hydrogen=hydrogen,
        cell=hydrogen - made,
        inverter=made - back,
        back=back,
        hydrogen_kg=kg,
    )


def round_trip(setup: Setup) -> float:
    """The share of the electricity that comes back from the hydrogen."""
    return way(setup).back / PUT_IN_KWH


def annuity() -> float:
    """The share of the building cost that is paid each year."""
    return INTEREST / (1 - (1 + INTEREST) ** -PAID_OFF_YEARS)


def build_usd(totals: tuple[tuple[float, float], tuple[float, float]], hours: float) -> float:
    """A store's cost for one kilowatt over so many hours: the line through its two totals, dollars."""
    (first_h, first), (second_h, second) = totals
    per_kwh = (second_h * second - first_h * first) / (second_h - first_h)
    return first_h * first + per_kwh * (hours - first_h)


def fills_a_year(asked: float, hours: float, kept: float) -> float:
    """The fillings asked for, or as many as a year has time for at equal power in and out."""
    return min(asked, YEAR_H / (hours * (1 + 1 / kept)))


def _store(setup: Setup, totals: tuple[tuple[float, float], tuple[float, float]], kept: float) -> Store:
    fills = fills_a_year(setup.fills, setup.hours, kept)
    build = build_usd(totals, setup.hours)
    delivered = 100 * annuity() * build / (fills * setup.hours) + setup.price_ct / kept
    return Store(kept, build, fills, delivered)


def compare(setup: Setup) -> tuple[Store, Store, Store]:
    """Battery, lake and hydrogen at the same task."""
    return (
        _store(setup, BATTERY_TOTALS, BATTERY_ROUND_TRIP),
        _store(setup, LAKE_TOTALS, LAKE_ROUND_TRIP),
        _store(setup, HYDROGEN_TOTALS, round_trip(setup)),
    )


def _dearer_ct(setup: Setup, hours: float) -> float:
    """By how much hydrogen is dearer than the cheaper of the other two at so many hours, ct."""
    at = Setup(
        setup.electrolyser, setup.squeeze_kwh_kg, setup.cell, setup.electronics, hours, setup.fills, setup.price_ct
    )
    battery, lake, hydrogen = compare(at)
    return hydrogen.delivered_ct - min(battery.delivered_ct, lake.delivered_ct)


def pays_from_h(setup: Setup) -> float | None:
    """The hours from which on hydrogen stays the cheapest of the three, looked for from the top down."""
    low, high = HOURS
    if _dearer_ct(setup, high) >= 0:
        return None
    for k in range(LOOKS - 1, -1, -1):
        below = HOURS[0] * (HOURS[1] / HOURS[0]) ** (k / LOOKS)
        if _dearer_ct(setup, below) >= 0:
            low = below
            break
        high = below
    for _ in range(50):
        middle = (low + high) / 2
        if _dearer_ct(setup, middle) >= 0:
            low = middle
        else:
            high = middle
    return high


def figures(setup: Setup) -> HydrogenstoreFigures:
    """All the page shows of a setup."""
    battery, lake, hydrogen = compare(setup)
    return HydrogenstoreFigures(way(setup), battery, lake, hydrogen, pays_from_h(setup))
