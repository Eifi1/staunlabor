"""How much a wheel can take from the wind (the page ``windturbine``): never more than 16/27.

A wheel stands in an open wind and brakes the air that goes through it. Braked harder, the air
gives up more of its motion, but it is slower, needs more room, and more of the wind goes round
the wheel instead of through it. The page asks how hard to brake.

**The wheel** is Betz's (English Wikipedia, "Betz's law", §Proof): one thin disc of area ``A`` that
takes energy out of a steady wind ``v₁``, evenly over its whole face, without rubbing and without
setting the air turning; far behind it the air moves on at ``v₂``. Force times speed and the energy
the air loses must agree, so at the wheel it goes at the middle of the two, ``v = (v₁ + v₂)/2``.
With ``r = v₂/v₁``, what is left of the wind behind:

* the air that goes through is ``(1 + r)/2`` of what would cross the circle without the wheel,
* it leaves ``1 − r²`` of its energy, so
* the share caught is ``½(1 + r)(1 − r²)``, most at ``r = 1/3``: ``2/3 · 8/9 = 16/27``.

At ``r = 0``, the air brought to rest far behind, the same formula still gives a half, not nothing;
the air would need endless room there. Nothing at all is caught where nothing is braked
(``r = 1``), and a wall, which lets nothing through, is no case of this model. With hard braking
the air behind a real wheel tumbles, and the formula no longer describes it.

**The machine** beside it is a published design, not a wheel anyone can visit: the NREL offshore
5-MW baseline turbine (Jonkman et al., NREL/TP-500-38060, 2009, Table 1-1 and §7.2): 126 m, 5 MW,
on from 3 to 25 m/s, at best 0.482 of the wind on the shaft, 94.4 % of that as current. Here it
keeps that best share from 3 m/s until its generator is full, and is held there to 25 m/s
(:func:`machine_w_m2`); the source's own curve lies lower at the low end. A wheel of another size
is taken as one built alike, with the same power for each square metre.

**The year** (:func:`capacity`): the wind's speeds spread as Rayleigh's distribution round their
mean (English Wikipedia, "Wind power": "less accurate, but simpler" than Weibull's). Summed with
Simpson's rule from the lowest wind to the full generator, in closed form above.

**The drawing** needs the wind between far ahead and far behind: :func:`speed_share` is the speed on
the axis of a tube of trailing vortices, ``1 − a(1 + x/√(1 + x²))`` with ``a = (1 − r)/2``, which has
Betz's three values; the tube's width follows from it because no air is lost.

Left out: that the wind is stronger higher up and gusts, the thinner air of a height, the
blades and the wake's turning, the wheel's neighbours, standstill for repairs.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The standard atmosphere's air at the ground, kg/m³ (the NREL report's too).
AIR_KG_M3 = 1.225
#: The best braking, and what it catches of the wind through the wheel's circle.
BEST_REST = 1 / 3
BETZ = 16 / 27
#: The reference machine: generator, kW; across, m; best share on the shaft; what of it becomes current.
MACHINE_KW = 5000.0
MACHINE_M = 126.0
MACHINE_SHARE = 0.482
GENERATOR = 0.944
#: It turns on at the first wind and off at the second, m/s.
CUT_IN = 3.0
CUT_OUT = 25.0
#: A year of 365 days, in hours.
HOURS = 8760.0
#: Simpson's steps from the lowest wind to the full generator (an even number).
STEPS = 200
#: The wheel at Haldenstein, one 3-MW machine: its power, kW, and its yield in 2025, kWh (wind-data.ch).
HALDENSTEIN_KW = 3000.0
HALDENSTEIN_KWH = 4_271_000.0
#: The bounds: the wind and its yearly mean, m/s; the wheel across, m.
WIND_M_S = (0.0, 40.0)
MEAN_M_S = (1.0, 15.0)
DIAMETER_M = (1.0, 300.0)
#: The drawing: how far it goes either side of the wheel, in the wheel's radii; the dots' gap in
#: time, as the free wind's way in radii; the step the dots' time is summed in.
REACH = 5.6
GAP = 0.7
STEP = 0.1


@dataclass(frozen=True)
class Wheel:
    """A wheel in the wind: the wind, the wheel across, what is left of the wind behind, the year's mean wind."""

    wind_m_s: float = 8.0
    diameter_m: float = MACHINE_M
    rest: float = 0.7
    mean_m_s: float = 6.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the wind in m/s", self.wind_m_s, WIND_M_S),
            ("the wheel in metres", self.diameter_m, DIAMETER_M),
            ("the year's wind in m/s", self.mean_m_s, MEAN_M_S),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        _rest_ok(self.rest)


@dataclass(frozen=True)
class WindturbineFigures:
    circle_m2: float
    #: The air's speed at the wheel and far behind it, m/s.
    wheel_m_s: float
    behind_m_s: float
    #: Of the wind through the wheel's circle: gone round the wheel, still moving behind it, caught.
    round_share: float
    left_share: float
    caught_share: float
    #: The tube of air, across: far ahead and, unless it stands still, far behind, m.
    ahead_m: float
    behind_m: float | None
    #: The wind's power through the circle, what this braking catches, what the best braking would, kW.
    wind_kw: float
    caught_kw: float
    best_kw: float
    #: The machine: its power in this wind, its generator, kW, and the wind that fills it, m/s.
    machine_kw: float
    rated_kw: float
    rated_m_s: float
    #: Its year: the yield, MWh; the share of a year at full power; the yield if the mean wind blew evenly, MWh.
    year_mwh: float
    capacity: float
    even_mwh: float


def _rest_ok(rest: float) -> None:
    if not (math.isfinite(rest) and 0 <= rest <= 1):
        raise ValueError("what is left of the wind is naught to all of it")


def through_share(rest: float) -> float:
    """The air that goes through the wheel, of what would cross its circle without it."""
    _rest_ok(rest)
    return (1 + rest) / 2


def given_share(rest: float) -> float:
    """What that air gives up of its energy of motion."""
    _rest_ok(rest)
    return 1 - rest * rest


def caught_share(rest: float) -> float:
    """What the wheel takes of the wind through its circle: the power coefficient."""
    return through_share(rest) * given_share(rest)


def wind_w_m2(wind: float) -> float:
    """The wind's power through a square metre, W."""
    return 0.5 * AIR_KG_M3 * wind**3


def machine_circle_m2() -> float:
    return math.pi * MACHINE_M**2 / 4


def rated_w_m2() -> float:
    """The machine's full power for a square metre of its circle, W."""
    return 1000 * MACHINE_KW / machine_circle_m2()


def rated_m_s() -> float:
    """The wind that fills its generator, m/s."""
    return float((rated_w_m2() / (MACHINE_SHARE * GENERATOR * wind_w_m2(1.0))) ** (1 / 3))


def machine_w_m2(wind: float) -> float:
    """The machine's current for a square metre of its circle, W: off, by the cube, full, off."""
    if not CUT_IN <= wind <= CUT_OUT:
        return 0.0
    return min(rated_w_m2(), MACHINE_SHARE * GENERATOR * wind_w_m2(wind))


def often(wind: float, mean: float) -> float:
    """How often a wind blows, a share of the year for each m/s: Rayleigh's, by its mean."""
    s = math.pi / 4 * (wind / mean) ** 2
    return math.pi / 2 * wind / mean**2 * math.exp(-s)


def above(wind: float, mean: float) -> float:
    """The share of the year with more wind than this."""
    return math.exp(-math.pi / 4 * (wind / mean) ** 2)


def capacity(mean: float) -> float:
    """The machine's year as a share of a year at full power."""
    full = rated_m_s()
    h = (full - CUT_IN) / STEPS
    total = 0.0
    for i in range(STEPS + 1):
        v = CUT_IN + i * h
        weight = 1 if i in (0, STEPS) else 4 if i % 2 else 2
        total += weight * (v / full) ** 3 * often(v, mean)
    return total * h / 3 + above(full, mean) - above(CUT_OUT, mean)


def figures(w: Wheel) -> WindturbineFigures:
    """The page's figures for one wheel, wind and braking."""
    circle = math.pi * w.diameter_m**2 / 4
    through = through_share(w.rest)
    wind_kw = wind_w_m2(w.wind_m_s) * circle / 1000
    rated = rated_w_m2() * circle / 1000
    share = capacity(w.mean_m_s)
    return WindturbineFigures(
        circle_m2=circle,
        wheel_m_s=w.wind_m_s * through,
        behind_m_s=w.wind_m_s * w.rest,
        round_share=1 - through,
        left_share=through * w.rest * w.rest,
        caught_share=caught_share(w.rest),
        ahead_m=w.diameter_m * math.sqrt(through),
        behind_m=w.diameter_m * math.sqrt(through / w.rest) if w.rest > 0 else None,
        wind_kw=wind_kw,
        caught_kw=wind_kw * caught_share(w.rest),
        best_kw=wind_kw * BETZ,
        machine_kw=machine_w_m2(w.wind_m_s) * circle / 1000,
        rated_kw=rated,
        rated_m_s=rated_m_s(),
        year_mwh=rated * HOURS * share / 1000,
        capacity=share,
        even_mwh=machine_w_m2(w.mean_m_s) * circle / 1000 * HOURS / 1000,
    )


def speed_share(rest: float, x: float) -> float:
    """The air's speed in the tube, of the free wind, ``x`` radii behind the wheel (ahead: negative)."""
    _rest_ok(rest)
    return 1 - (1 - rest) / 2 * (1 + x / math.sqrt(1 + x * x))


def radius_share(rest: float, x: float) -> float:
    """The tube's radius there, in the wheel's: as much air passes everywhere."""
    return math.sqrt(through_share(rest) / speed_share(rest, x))


def marks(rest: float, shift: float) -> list[float]:
    """Where the dots in the tube are, in radii behind the wheel, let go at its left end one
    after another, :data:`GAP` apart in time; ``shift`` is how far into the next gap it is, 0 to 1."""
    if not (math.isfinite(shift) and 0 <= shift < 1):
        raise ValueError("the shift is naught to less than a whole gap")
    places: list[float] = []
    due = shift * GAP
    time = 0.0
    x = -REACH
    slow = 1 / speed_share(rest, x)
    for i in range(1, round(2 * REACH / STEP) + 1):
        ahead = -REACH + i * STEP
        slow_ahead = 1 / speed_share(rest, ahead)
        took = (slow + slow_ahead) / 2 * STEP
        while due <= time + took:
            places.append(x + (due - time) / took * STEP)
            due += GAP
        time += took
        x, slow = ahead, slow_ahead
    return places
