"""A swing door and a revolving door side by side (the page ``revolvingdoor``): how much cold air each lets in while people go through, and the
heat that takes.

**The open door** (:func:`_through`). Warm air in the house is lighter than the cold air outside. At some height above the floor, the neutral
level ``z``, the two press on the doorway equally hard; below it the cold air flows in, above it the warm air out, at ``√(2 g′ |z − y|)`` in the
height ``y``, with ``g′ = g·ΔT/T`` (``T`` the mean of the two temperatures) and an orifice coefficient of 0.6 for what friction and the narrowing
of the stream take off. In a house that is tight but for the door as much must leave as comes in: ``z`` is half the door's height, and the
flow is ``0.6/3·W·H·√(g′H)``, the orifice equation as N. K. Jha and others (arXiv:2009.05841) and D. E. Kiel and D. J. Wilson (ASHRAE
Transactions 95, 1989) have it. With a second opening high up in a stairwell warm air leaves there too, driven by the same difference over the
height between: the stack effect. Then ``z`` rises, soon above the door, and cold air pours in through the whole doorway. ``z`` is found from the
balance of the flows (:func:`_neutral_m`).

**The swing door's passage** (:func:`_swing_m3`). The leaf swings through 90° in 3.7 s, stands open for a while and swings back; its gap is
``W·sin θ`` wide. The flow is taken to follow at once, and summed up. In the tight house this is Kiel and Wilson's
``V = Q·(t_h + 2t_o/π + 2t_c/π)``.

**The revolving door** (:func:`_share`, :func:`_warmth`). Four bays, each a quarter of the drum. Each stands towards the outside for half a turn, its
mouth opening and closing evenly, and exchanges air there as the open door does, the less the more it has already exchanged; then the same
towards the room. So ``ε = 1 − exp(−x)`` of what is left is exchanged on each side, and ``ε/(2 − ε)`` of the bay's air is carried across. This
is a model of our own; it is held against L. F. Schutrum and others' measurement of 1961 on a door of this size, as N. Karlsson's thesis (Chalmers
2013:109) plots it (:data:`MEASURED`, read off that chart). It has the two regimes that D. Allgayer found at Imperial College: turning slowly
it carries nearly all its air across at each turn, turning fast the bays have no time to fill.

**Ours, not a source's:** 20 °C inside, a door leaf 0.9 m wide, an opening of 0.5 m² at the stairwell's top, half a turn for each person.

**Left out:** wind; what a closed door leaks, both kinds; the air that a leaf pushes and a person drags along. Schutrum's door still carried
70 L/s when it was equally warm on both sides: its wings turned in a wind of 0.9 m/s outside and air moving at 0.18 m/s inside, and the thesis
says that both count. (L. Du's 1:10 model of 2009, told there too, found the opposite of his curve: no influence of the temperatures.) That a bay goes on exchanging while the door stands; a room that cools; the
air's own change of volume as it warms, some 7 % at 20 degrees.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81
KELVIN = 273.15
INSIDE_C = 20.0
#: The orifice coefficient; Kiel and Wilson measured 0.6 in the model and, in a house, 0.4 at no difference up to 0.6 at a large one.
ORIFICE = 0.6
#: Air at sea level: pressure (Pa), gas constant and heat capacity (J/(kg·K)).
AIR_PA = 101_325.0
AIR_J_KG_K = 287.05
AIR_CP = 1003.5

#: The swing door's leaf, and how long it takes to open and to close; the last is Kiel and Wilson's.
LEAF_M = 0.9
DOOR_M = 2.0
SWING_S = 3.7
#: The opening at the top of the stairwell.
VENT_M2 = 0.5
#: The revolving door Schutrum and Zmeureanu measured on, 2.1 m across and 2 m high, with four bays.
DRUM_M = 2.1
BAYS = 4

#: Steps of Simpson's rule for one swing of the leaf, and halvings in the search for the neutral level.
STEPS = 20
HALVINGS = 60

#: How high above the floor (m) the film gives the speed of the air in the doorway.
HEIGHTS_M = (0.2, 0.6, 1.0, 1.4, 1.8)

#: The sliders' ends.
OUTSIDE_C = (-20.0, 15.0)
PEOPLE_MIN = (1.0, 20.0)
HOLD_S = (0.0, 30.0)
#: 0 is a house without an opening at the top.
SHAFT_M = (3.0, 60.0)
RPM = (2.0, 10.0)

#: Schutrum and others 1961 at 5 turns a minute, as plotted in figure 4.11 of the thesis and read off it to about 3 L/s:
#: difference of temperature (K), air carried across (L/s).
MEASURED = (
    (0.0, 70.0),
    (0.56, 109.0),
    (2.78, 164.0),
    (5.56, 204.0),
    (8.33, 235.0),
    (11.1, 259.0),
    (16.7, 282.0),
    (22.2, 306.0),
    (33.3, 337.0),
    (44.4, 361.0),
    (55.6, 376.0),
)
MEASURED_RPM = 5.0


@dataclass(frozen=True)
class Setup:
    """What the page asks: the cold outside (°C), people a minute, how long the swing door stands open for each (s), how high above the floor the
    stairwell is open (m, 0 for not at all), and the revolving door's turns a minute."""

    outside_c: float = 0.0
    people_min: float = 5.0
    hold_s: float = 2.0
    shaft_m: float = 20.0
    rpm: float = 5.0


@dataclass(frozen=True)
class DoorFigures:
    """Both doors: cold air (m³) for one person alone, by the minute, and the heat to warm it (kW)."""

    #: The neutral level above the floor with the swing door wide open (m), and the cold air then flowing in (m³/s).
    neutral_m: float
    open_m3_s: float
    #: The share of a bay's air that the revolving door carries across.
    share: float
    swing_m3: float
    revolving_m3: float
    swing_m3_min: float
    revolving_m3_min: float
    swing_kw: float
    revolving_kw: float
    #: How many people a minute the revolving door takes in one direction, one to a bay.
    capacity_min: float


@dataclass(frozen=True)
class Film:
    """Both doors so many seconds after a person set off: how wide the leaf stands (a share), the neutral level (m), how fast the air goes through
    the gap at :data:`HEIGHTS_M` (m/s, inwards positive), the air let in so far (m³), the part of a turn made, and how warm each bay is (0
    outside's air, 1 the room's)."""

    gap: float
    neutral_m: float
    speeds_m_s: tuple[float, ...]
    swing_m3: float
    revolving_m3: float
    turned: float
    warmth: tuple[float, ...]


def _check(setup: Setup) -> None:
    """Raises ``ValueError`` where the page's sliders do not reach."""
    for name, value, (low, high) in (
        ("outside_c", setup.outside_c, OUTSIDE_C),
        ("people_min", setup.people_min, PEOPLE_MIN),
        ("hold_s", setup.hold_s, HOLD_S),
        ("rpm", setup.rpm, RPM),
    ):
        if not low <= value <= high:
            raise ValueError(f"{name} must be between {low} and {high}")
    if setup.shaft_m != 0 and not SHAFT_M[0] <= setup.shaft_m <= SHAFT_M[1]:
        raise ValueError(f"shaft_m must be 0 or between {SHAFT_M[0]} and {SHAFT_M[1]}")


def _buoyancy(outside_c: float) -> float:
    """``g′ = g·ΔT/T`` (m/s²), ``T`` the mean of inside and outside."""
    return G_M_S2 * (INSIDE_C - outside_c) / (KELVIN + (INSIDE_C + outside_c) / 2)


def _through(level_m: float, width_m: float, pull: float) -> tuple[float, float]:
    """The cold air in and the warm air out (m³/s) through a doorway ``width_m`` wide with the neutral level at ``level_m``."""
    k = ORIFICE * width_m * math.sqrt(2 * pull) * 2 / 3
    below = level_m**1.5 - max(0.0, level_m - DOOR_M) ** 1.5
    return k * below, k * max(0.0, DOOR_M - level_m) ** 1.5


def _neutral_m(width_m: float, shaft_m: float, pull: float) -> float:
    """The neutral level (m) at which as much air comes in as leaves through door and stairwell."""
    if shaft_m == 0:
        return DOOR_M / 2
    low, high = DOOR_M / 2, shaft_m
    for _ in range(HALVINGS):
        level = (low + high) / 2
        cold, warm = _through(level, width_m, pull)
        if cold < warm + ORIFICE * VENT_M2 * math.sqrt(2 * pull * (shaft_m - level)):
            low = level
        else:
            high = level
    return (low + high) / 2


def _inflow(width_m: float, shaft_m: float, pull: float) -> float:
    """The cold air (m³/s) that comes in through a gap ``width_m`` wide."""
    return _through(_neutral_m(width_m, shaft_m, pull), width_m, pull)[0]


def _opening_m3(until_s: float, shaft_m: float, pull: float) -> float:
    """The cold air (m³) let in while the leaf opens, up to ``until_s``: Simpson's rule."""
    h = until_s / STEPS
    total = 0.0
    for i in range(STEPS + 1):
        gap = LEAF_M * math.sin(math.pi / 2 * i * h / SWING_S)
        weight = 1 if i in (0, STEPS) else 4 if i % 2 else 2
        total += weight * _inflow(gap, shaft_m, pull)
    return total * h / 3


def _swing_m3(setup: Setup, seconds: float) -> float:
    """The cold air (m³) the swing door has let in ``seconds`` after it began to open for one person."""
    pull = _buoyancy(setup.outside_c)
    opening = _opening_m3(min(seconds, SWING_S), setup.shaft_m, pull)
    if seconds <= SWING_S:
        return opening
    held = _inflow(LEAF_M, setup.shaft_m, pull) * min(seconds - SWING_S, setup.hold_s)
    left = min(SWING_S, max(0.0, 2 * SWING_S + setup.hold_s - seconds))
    # Closing is opening run backwards: what is still to come is taken off a whole one.
    closing = opening - _opening_m3(left, setup.shaft_m, pull)
    return opening + held + closing


def _exchanges(pull: float, rpm: float) -> float:
    """How often a bay's air could flow through its mouth, at the first rate, while it stands towards one side."""
    # The mouth is a quarter of the drum's wall, and is open for as long as a quarter of a turn takes, all told.
    quarter = 2 * math.pi / BAYS
    mouth_m = DRUM_M / 2 * quarter
    bay_m3 = math.pi * DRUM_M**2 / 4 * DOOR_M / BAYS
    open_s = 60 / rpm / BAYS
    return ORIFICE / 3 * mouth_m * DOOR_M * math.sqrt(pull * DOOR_M) * open_s / bay_m3


def _share(exchanges: float) -> float:
    """The share of a bay's air that is carried across: ``ε/(2 − ε)``, ``ε = 1 − e^(−x)`` of it exchanged on each side."""
    part = 1 - math.exp(-exchanges)
    return part / (2 - part)


def _carried_m3_s(pull: float, rpm: float) -> float:
    """The air (m³/s) a revolving door that never stops carries across."""
    return math.pi * DRUM_M**2 / 4 * DOOR_M * rpm / 60 * _share(_exchanges(pull, rpm))


def _warmth(exchanges: float, turn: float) -> float:
    """How warm a bay's air is (0 to 1) ``turn`` of a turn after its mouth began to open to the outside."""
    outside = turn < 0.5
    along = 2 * turn if outside else 2 * turn - 1
    # The mouth opens evenly over a quarter of a turn and closes over the next.
    passed = 2 * along**2 if along < 0.5 else 1 - 2 * (1 - along) ** 2
    warmest = 1 / (2 - (1 - math.exp(-exchanges)))
    left = warmest * math.exp(-exchanges * passed)
    return left if outside else 1 - left


def measured_model_ls() -> tuple[float, ...]:
    """The model's air (L/s) at each of :data:`MEASURED`'s differences of temperature, in a room at 20 °C."""
    return tuple(1000 * _carried_m3_s(_buoyancy(INSIDE_C - dt), MEASURED_RPM) for dt, _ in MEASURED)


def figures(setup: Setup) -> DoorFigures:
    """Both doors' air and heat for ``setup``."""
    _check(setup)
    pull = _buoyancy(setup.outside_c)
    open_m3_s = _inflow(LEAF_M, setup.shaft_m, pull)
    swing = _swing_m3(setup, 2 * SWING_S + setup.hold_s)
    turning = _carried_m3_s(pull, setup.rpm)
    half_turn = turning * 30 / setup.rpm
    # Whoever comes while the door is still open, or still turning, shares it: never more than a door that stands open or turns all the time.
    swing_min = min(setup.people_min * swing, 60 * open_m3_s)
    revolving_min = min(setup.people_min * half_turn, 60 * turning)
    kw_per_m3_min = AIR_PA / (AIR_J_KG_K * (KELVIN + setup.outside_c)) * AIR_CP * (INSIDE_C - setup.outside_c) / 60_000
    return DoorFigures(
        neutral_m=_neutral_m(LEAF_M, setup.shaft_m, pull),
        open_m3_s=open_m3_s,
        share=_share(_exchanges(pull, setup.rpm)),
        swing_m3=swing,
        revolving_m3=half_turn,
        swing_m3_min=swing_min,
        revolving_m3_min=revolving_min,
        swing_kw=swing_min * kw_per_m3_min,
        revolving_kw=revolving_min * kw_per_m3_min,
        capacity_min=BAYS * setup.rpm,
    )


def film(setup: Setup, seconds: float) -> Film:
    """Both doors ``seconds`` after one person set off through each."""
    _check(setup)
    if seconds < 0:
        raise ValueError("seconds must not be negative")
    pull = _buoyancy(setup.outside_c)
    left = 2 * SWING_S + setup.hold_s - seconds
    gap = math.sin(math.pi / 2 * max(0.0, min(1.0, seconds / SWING_S, left / SWING_S)))
    turned = min(0.5, seconds * setup.rpm / 60)
    exchanges = _exchanges(pull, setup.rpm)
    level = _neutral_m(LEAF_M * gap, setup.shaft_m, pull)
    return Film(
        gap=gap,
        neutral_m=level,
        speeds_m_s=tuple(math.copysign(math.sqrt(2 * pull * abs(level - y)), level - y) for y in HEIGHTS_M),
        swing_m3=_swing_m3(setup, seconds),
        revolving_m3=_carried_m3_s(pull, setup.rpm) * turned * 60 / setup.rpm,
        turned=turned,
        # The first bay is the person's: it stands wide open to the outside.
        warmth=tuple(_warmth(exchanges, (0.25 + turned + i / BAYS) % 1) for i in range(BAYS)),
    )
