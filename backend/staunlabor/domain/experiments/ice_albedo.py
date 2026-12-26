"""The Earth as a snowball (the page ``snowball``): white ice throws sunlight back, so more ice means more cold and more ice, and past
a certain latitude nothing stops it.

The model is M. I. Budyko's of 1969, in the numbers K. K. Tung's textbook gave it and Walsh and McGehee ("Modeling Climate
Dynamically", preprint 2012) and McGehee's seminar on Budyko's model (5 February 2008) use. Both hemispheres are alike, everything is
a yearly mean, and a latitude ``φ`` is told by ``y = sin φ``, so that equal steps of ``y`` are equal areas.

* **The balance of a latitude**: ``Q·s(y)·(1 − α) = A + B·T + C·(T − T̄)``. ``Q`` is a quarter of the Sun's strength,
  ``s(y) = 1.241 − 0.723·y²`` its spread over the latitudes, ``α`` the share thrown back (0.32 open, 0.62 ice), ``A + B·T`` the heat
  sent to space, the last term the heat carried to or from the rest of the Earth, whose mean is ``T̄``.
* **The mean**: ``T̄ = (Q·(1 − ᾱ) − A)/B`` with ``ᾱ`` weighted by the sunlight.
* **The ice's edge** stays where it is ``−10 °C``; there the mean of the two albedos holds. Widiasih's equation ("Dynamics of the
  Budyko Energy Balance Model", arXiv:1105.4918) lets it move: ``dη/dt = ε·(T(η) − T_c)``.
* **The ends**: with no ice at all the pole is open ground, with ice everywhere the equator is ice, as McGehee's seminar has it
  (ice-free above 330 W/m², a snowball below 441). Walsh and McGehee, and Widiasih, take the edge's mean albedo at the ends too.
* **More greenhouse gas** lets less heat out: ``A`` less by ``gas_w_m2``, as Walsh and McGehee vary ``A``. How much gas that is, is
  not reckoned here: the short formula for CO₂ does not reach that far.

``ε`` is ``10⁻⁵`` a year and degree, "in the order of" which Widiasih puts it: the times are orders of magnitude, no more.

Left out: land and sea, seasons, clouds, winds and currents one by one, snow that is whiter than bare ice, dust on it, the ice's
thickness and flow, the volcanoes' millions of years, and the delay of the temperature, which follows the ice at once.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A quarter of the Sun's strength today, W/m²; the heat sent out at 0 °C, W/m², and what each degree adds; the heat carried off for
#: each degree above the Earth's mean, W/(m²·°C).
SUN_W_M2 = 343.0
OUT_W_M2 = 202.0
OUT_PER_C = 1.9
CARRIED_PER_C = 3.04
#: The share of sunlight thrown back by open sea and land, and by ice.
OPEN = 0.32
ICE = 0.62
#: The sunlight's spread over the latitudes: ``SPREAD[0] − SPREAD[1]·y²``.
SPREAD = (1.241, 0.723)
#: The yearly mean at the ice's edge, °C.
EDGE_C = -10.0
#: How fast the edge moves, in ``sin φ`` a year for each degree off that.
PACE = 1e-5
#: The longest step of the edge's movement, in years, and how near to its rest it counts as there.
STEP_Y = 100.0
NEAR = 5e-4
#: What the page can set: the Sun in percent of today's, the heat held back beyond today's in W/m².
SUN_PCT = (85.0, 135.0)
GAS_W_M2 = (-15.0, 70.0)

_CARRY = CARRIED_PER_C / OUT_PER_C
_EDGE = (OPEN + ICE) / 2


@dataclass(frozen=True)
class World:
    """The Sun, in percent of today's, and the heat a stronger greenhouse holds back beyond today's."""

    sun_pct: float = 100.0
    gas_w_m2: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.sun_pct) and SUN_PCT[0] <= self.sun_pct <= SUN_PCT[1]):
            raise ValueError("the Sun is at 85 to 135 percent of today's")
        if not (math.isfinite(self.gas_w_m2) and GAS_W_M2[0] <= self.gas_w_m2 <= GAS_W_M2[1]):
            raise ValueError("the greenhouse holds back -15 to 70 W/m² beyond today's")


@dataclass(frozen=True)
class SnowballFigures:
    """The page's numbers for an ice edge at ``line``."""

    latitude_deg: float
    #: The share of the Earth's surface under ice, and of the sunlight thrown back.
    ice: float
    thrown_back: float
    mean_c: float
    equator_c: float
    pole_c: float
    #: Where the edge comes to rest under this Sun and gas.
    rest_line: float
    #: The latitude past which no edge holds itself.
    tip_deg: float
    #: The Sun, in percent of today's, below which the ice runs to the equator, and above which a frozen Earth thaws.
    freeze_pct: float
    thaw_pct: float
    #: The Sun below which ice forms on an Earth that has none.
    bare_pct: float
    #: The heat held back beyond today's at which the same happens under this Sun.
    freeze_gas_w_m2: float
    thaw_gas_w_m2: float


def _checked(line: float) -> float:
    if not (math.isfinite(line) and 0 <= line <= 1):
        raise ValueError("the ice's edge lies between the equator (0) and the pole (1)")
    return line


def _thrown_back(line: float) -> float:
    """The Earth's albedo: what lies on the equator's side of the edge is open, the rest ice, weighted by the sunlight."""
    return ICE - (ICE - OPEN) * (SPREAD[0] * line - SPREAD[1] / 3 * line**3)


def _taken(line: float, at: float, albedo: float) -> float:
    """The sunlight that counts for the temperature at ``at``, as a share of ``Q``: its own and, by way of the heat carried, the
    whole Earth's."""
    own = (SPREAD[0] - SPREAD[1] * at**2) * (1 - albedo)
    return (own + _CARRY * (1 - _thrown_back(line))) / (1 + _CARRY)


def _temperature(world: World, line: float, at: float, albedo: float) -> float:
    sun = SUN_W_M2 * world.sun_pct / 100
    return (sun * _taken(line, at, albedo) - OUT_W_M2 + world.gas_w_m2) / OUT_PER_C


def _albedo_at_edge(line: float) -> float:
    """The mean of the two, but bare ground at the pole with no ice left, and ice at the equator with nothing else left."""
    if line >= 1:
        return OPEN
    return ICE if line <= 0 else _EDGE


def edge_c(world: World, line: float) -> float:
    """The yearly mean just at an ice edge at ``line``."""
    return _temperature(world, _checked(line), line, _EDGE)


def _tip_line() -> float:
    """Where the edge is warmest for any Sun: ``s'(η)·(1 − α₀) + (C/B)·(α_ice − α_open)·s(η) = 0``, a quadratic equation."""
    lost = _CARRY * (ICE - OPEN)
    a = lost * SPREAD[1]
    b = 2 * SPREAD[1] * (1 - _EDGE)
    return (math.sqrt(b * b + 4 * a * lost * SPREAD[0]) - b) / (2 * a)


def _needed(gas_w_m2: float) -> float:
    """What the sunlight taken in must balance at the edge, in W/m²."""
    return OUT_W_M2 - gas_w_m2 + OUT_PER_C * EDGE_C


def balance_pct(gas_w_m2: float, line: float) -> float:
    """The Sun, in percent of today's, at which an edge at ``line`` neither grows nor melts."""
    return 100 * _needed(gas_w_m2) / (SUN_W_M2 * _taken(_checked(line), line, _EDGE))


def _small_cap(world: World) -> float | None:
    """The edge that holds itself, between the tipping latitude and the pole, if there is one."""
    low, high = _tip_line(), 1.0
    if edge_c(world, low) <= EDGE_C or edge_c(world, high) >= EDGE_C:
        return None
    for _ in range(60):
        middle = (low + high) / 2
        if edge_c(world, middle) > EDGE_C:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _off_c(world: World, line: float) -> float:
    """How much warmer than the ice's edge it is where the edge lies: above naught it melts back."""
    return _temperature(world, line, line, _albedo_at_edge(line)) - EDGE_C


def rest(world: World, line: float) -> float:
    """Where an edge at ``line`` comes to rest: at the small cap, at the pole or at the equator."""
    off = _off_c(world, _checked(line))
    if off == 0:
        return line
    cap = _small_cap(world)
    if off > 0:
        return cap if cap is not None and line <= cap else 1.0
    return cap if cap is not None and line >= cap else 0.0


def advance(world: World, line: float, years: float) -> float:
    """The edge ``years`` later: classical Runge–Kutta in steps of 100 years at most, held between the equator and the pole."""
    if not (math.isfinite(years) and 0 <= years <= 1e6):
        raise ValueError("the edge is followed for up to a million years")
    end = rest(world, line)
    steps = math.ceil(years / STEP_Y)
    h = years / steps if steps else 0.0

    def speed(at: float) -> float:
        return PACE * (edge_c(world, min(1.0, max(0.0, at))) - EDGE_C)

    for _ in range(steps):
        if abs(line - end) < NEAR:
            return end
        k1 = speed(line)
        k2 = speed(line + h / 2 * k1)
        k3 = speed(line + h / 2 * k2)
        k4 = speed(line + h * k3)
        line = min(1.0, max(0.0, line + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)))
    return end if abs(line - end) < NEAR else line


def figures(world: World, line: float) -> SnowballFigures:
    """What the page shows of a world whose ice reaches down to ``line``."""
    _checked(line)
    thrown = _thrown_back(line)
    sun = SUN_W_M2 * world.sun_pct / 100
    needed = _needed(world.gas_w_m2)
    # At the tipping latitude an edge finds the most warmth it can find anywhere; a frozen equator, the least it can have.
    tip = _tip_line()
    most, least = _taken(tip, tip, _EDGE), _taken(0.0, 0.0, ICE)
    return SnowballFigures(
        latitude_deg=math.degrees(math.asin(line)),
        ice=1 - line,
        thrown_back=thrown,
        mean_c=(sun * (1 - thrown) - OUT_W_M2 + world.gas_w_m2) / OUT_PER_C,
        equator_c=_temperature(world, line, 0.0, ICE if line == 0 else OPEN),
        pole_c=_temperature(world, line, 1.0, OPEN if line == 1 else ICE),
        rest_line=rest(world, line),
        tip_deg=math.degrees(math.asin(tip)),
        freeze_pct=100 * needed / (SUN_W_M2 * most),
        thaw_pct=100 * needed / (SUN_W_M2 * least),
        bare_pct=100 * needed / (SUN_W_M2 * _taken(1.0, 1.0, OPEN)),
        freeze_gas_w_m2=_needed(0.0) - sun * most,
        thaw_gas_w_m2=_needed(0.0) - sun * least,
    )
