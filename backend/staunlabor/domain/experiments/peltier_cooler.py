"""Cold from nothing but a current (the page ``peltier``): a Peltier module, its cold plate, and the heat sink behind it.

**The balance** (:func:`plates`). A current ``I`` lifts the heat ``α·I·T_c`` out of the cold plate. Two things bring heat
back: half of what the current makes in the module's own resistance, ``I²·R/2``, and what flows from the hot side
through the legs, ``K·(T_h − T_c)``. What is left carries the load: ``α·I·T_c − I²·R/2 − K·(T_h − T_c) = q``. The hot side
gets ``α·I·T_h + I²·R/2 − K·(T_h − T_c)``, which is the load and the electricity together (Wikipedia, "Thermoelectric heat
pump", for constant properties). The pumping grows with the current, the heating with its square: so there is a coldest
point, and beyond it more current makes the plate warmer.

**The heat sink** is one thermal resistance to the room: the hot side stands at the room's temperature plus ``r·Q_h``. At
naught it stays as cool as the room, as on a data sheet. The two balances are linear in the two temperatures, so for a
given current they are solved in closed form; the best current is where the slope of ``T_c`` is naught, found by halving.

**The module** is a TEC1-12706 by the data sheet of Hebei I.T. (Shanghai), rev. 2.03, at a hot side of 25 °C. Three of
its numbers set the model's three: at the largest difference, 66 K, reached with 6.4 A at 14.4 V, the voltage is ``α·T_h``,
the current ``α·T_c/R``, and half the heat of the current is what flows back through the legs.

**Left out:** that the three properties change with the temperature; the joints between the plates and what they touch;
the air's own heat on the cold plate and the water that freezes on it; how long it all takes to settle. Above 138 °C on
the hot side the module's solder melts, which the model does not know: the page says so.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

KELVIN = 273.15
#: The room, °C, and the hot side on the data sheet.
ROOM_C = 25.0
#: The data sheet at 25 °C: the voltage and the current at the largest difference, and that difference, K.
SHEET_V = 14.4
SHEET_A = 6.4
SHEET_K = 66.0
#: The data sheet's highest temperature for the module, °C: that of its solder.
SOLDER_C = 138.0
#: The module's three: volts a kelvin, ohms, and watts a kelvin through the legs.
ALPHA = SHEET_V / (ROOM_C + KELVIN)
OHM = ALPHA * (ROOM_C + KELVIN - SHEET_K) / SHEET_A
LEAK = SHEET_A**2 * OHM / 2 / SHEET_K
#: The settings' ends: the current, A, the load, W, and the heat sink, K/W.
MOST_A = 10.0
MOST_LOAD_W = 40.0
WORST_SINK = 0.5
#: The trick's box: how much colder than the hot side, K; and a compressor's share of the limit (Brown et al. 2010, for
#: air-cooled machines).
BOX_K = 20.0
COMPRESSOR_SHARE = 0.4


@dataclass(frozen=True)
class Setup:
    current_a: float = 2.0
    #: The heat the cold plate has to take up, W.
    load_w: float = 10.0
    #: How much warmer than the room the hot side gets for every watt, K/W.
    sink_k_w: float = 0.3

    def __post_init__(self) -> None:
        if not 0 <= self.current_a <= MOST_A:
            raise ValueError(f"the current is 0 to {MOST_A:g} A")
        if not 0 <= self.load_w <= MOST_LOAD_W:
            raise ValueError(f"the load is 0 to {MOST_LOAD_W:g} W")
        if not 0 <= self.sink_k_w <= WORST_SINK:
            raise ValueError(f"the heat sink has 0 to {WORST_SINK:g} K/W")


def _polynomials(setup: Setup) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """``T_c = N(I)/D(I)``: the two balances with ``T_h`` eliminated, as polynomials in the current."""
    r, q = setup.sink_k_w, setup.load_w
    above = (
        q * (1 + r * LEAK) + LEAK * (ROOM_C + KELVIN),
        -r * ALPHA * q,
        OHM / 2 * (1 + 2 * r * LEAK),
        -r * ALPHA * OHM / 2,
    )
    return above, (LEAK, ALPHA, -r * ALPHA**2)


def _value(terms: tuple[float, ...], x: float) -> float:
    return sum(term * x**n for n, term in enumerate(terms))


def _slope(terms: tuple[float, ...], x: float) -> float:
    return sum(n * term * x ** (n - 1) for n, term in enumerate(terms) if n)


def plates(setup: Setup, current_a: float) -> tuple[float, float]:
    """The cold plate's and the hot side's temperature at this current, once all is settled, °C."""
    above, below = _polynomials(setup)
    cold = _value(above, current_a) / _value(below, current_a)
    heat = current_a**2 * OHM / 2
    hot = cold + (ALPHA * current_a * cold - heat - setup.load_w) / LEAK
    return cold - KELVIN, hot - KELVIN


def best_a(setup: Setup) -> float:
    """The current at which the cold plate is coldest, A."""
    above, below = _polynomials(setup)
    low, high = 0.0, MOST_A
    for _ in range(60):
        middle = (low + high) / 2
        falls = _slope(above, middle) * _value(below, middle) < _value(above, middle) * _slope(below, middle)
        low, high = (middle, high) if falls else (low, middle)
    return (low + high) / 2


@dataclass(frozen=True)
class PeltierFigures:
    cold_c: float
    hot_c: float
    #: What the current lifts out of the cold plate, W; the half of its own heat that comes back; what flows back through
    #: the legs, below naught where the cold plate is the warmer one.
    lifted_w: float
    heating_w: float
    leak_w: float
    #: The electricity, W, below naught where the load keeps the plate so much the warmer side that the module generates; and
    #: what the heat sink has to give to the room.
    drawn_w: float
    given_w: float
    #: Watts of heat taken up for a watt of electricity; none without a current, nor where the module supplies electricity.
    cop: float | None
    #: The current that makes the plate coldest, A, and how cold, °C.
    best_a: float
    best_c: float


def figures(setup: Setup) -> PeltierFigures:
    amps = setup.current_a
    cold, hot = plates(setup, amps)
    drawn = ALPHA * amps * (hot - cold) + amps**2 * OHM
    best = best_a(setup)
    return PeltierFigures(
        cold_c=cold,
        hot_c=hot,
        lifted_w=ALPHA * amps * (cold + KELVIN),
        heating_w=amps**2 * OHM / 2,
        leak_w=LEAK * (hot - cold),
        drawn_w=drawn,
        given_w=setup.load_w + drawn,
        cop=setup.load_w / drawn if drawn > 0 else None,
        best_a=best,
        best_c=plates(setup, best)[0],
    )


@dataclass(frozen=True)
class Prices:
    """Holding a box 20 K below a hot side at 25 °C, three ways."""

    #: The current that takes the most heat for a watt, A, the heat it takes, W, and the electricity for 10 W of cold.
    gentle_a: float
    gentle_lifts_w: float
    gentle_w: float
    #: The same at the data sheet's highest current.
    full_lifts_w: float
    full_w: float
    #: A compressor's electricity for 10 W of cold.
    compressor_w: float


def _pumped(amps: float) -> tuple[float, float]:
    """The heat one module takes out of the box, and the electricity for every 10 W of it, W."""
    cold = ROOM_C + KELVIN - BOX_K
    heat = ALPHA * amps * cold - amps**2 * OHM / 2 - LEAK * BOX_K
    return heat, 10 * (ALPHA * amps * BOX_K + amps**2 * OHM) / heat


def prices() -> Prices:
    cold = ROOM_C + KELVIN - BOX_K
    merit = ALPHA**2 / (OHM * LEAK)
    gentle = ALPHA * BOX_K / (OHM * (math.sqrt(1 + merit * (cold + BOX_K / 2)) - 1))
    (gentle_lifts, gentle_w), (full_lifts, full_w) = _pumped(gentle), _pumped(SHEET_A)
    return Prices(gentle, gentle_lifts, gentle_w, full_lifts, full_w, 10 * BOX_K / cold / COMPRESSOR_SHARE)
