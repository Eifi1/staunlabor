"""Two glow sticks at two temperatures: why the warm one shines brightly and
briefly, the cold one faintly and long, and why both give the same light.

The exhibit is two glow sticks snapped at the same moment, one in ice water, one
in hot water. A glow stick shines because a reaction in it hands its energy to a
dye, so its brightness is the pace of that reaction ("the amount of light being
given off, which is proportional to the rate of reaction", University of Oregon,
"Lightstick Reaction Rates versus Temperature").

**The pace** (:func:`pace`) is Arrhenius's equation, ``k = A·e^(−E/(R·T))`` (English
Wikipedia, "Arrhenius equation"), here against the same stick at 22 °C, so that
``A`` drops out: ``k/k₂₂ = e^((E/R)·(1/T₂₂ − 1/T))``. ``E`` is 56.4 kJ a mole for a
glow stick, Shakhashiri's value from sticks in baths of −5 to 50 °C as Smith and
Kraft report it (American Association of Chemistry Teachers, 2018); others got 49 to
105 with other sticks and methods. :func:`share` is the factor ``e^(−E/(R·T))``
itself, the share of molecules with the energy ``E`` or more in the simplest model.

**The fading** (:func:`brightness`). The page lets the stick use up its stock in the
simplest way, a first-order reaction: a fixed share of what is left in every minute.
The light then halves in equal times (:func:`half_min`), and a stick gives the same
light in all at every temperature. The halving time at 22 °C, 100 minutes, is read
off H. L. Task's figure 4 (Air Force Research Laboratory, 1998): 14 sticks sold for
12 hours, from half an hour after the snap on (:data:`MEASURED`, the middle of the
figure's two dashed lines, read by eye to about half a foot-lambert; the paper does
not say how warm that room was, so 22 °C is this page's reading).

**What it leaves out.** Real sticks drop much faster in the first minutes than a
halving in equal times. In Task's figure 5 sticks at 50 °F gave about a fifth of the
light of those at 70 °F after an hour, where this model has half, and sticks at 80 °F
were no brighter than those at 70 °F. The dye, the solvent's thickness and the
light lost on the way out are not in the model, nor is the water that must first warm
the stick. Above 50 °C the energy is carried on past the range it was measured in.

**Milk** follows the same equation in Xu and Sun's experiment (*Journal of Emerging
Investigators*, 2022): 66.7 kJ a mole. Bacteria sour it, and they are more than one
reaction; the page says so.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gas constant, J/(mol·K), and 0 °C in kelvin.
GAS = 8.314462618
ICE_K = 273.15

#: The glow stick's activation energy, kJ/mol (Shakhashiri), and milk's (Xu and Sun).
GLOW_KJ = 56.4
MILK_KJ = 66.7

#: The stick everything is measured against: at 22 °C, where the maker tests, its light halves in 100 min.
ROOM_C = 22.0
ROOM_HALF_MIN = 100.0
#: So faint, against a fresh stick at 22 °C, a stick counts as gone out here: the page's choice.
FAINT = 0.01

#: Task's figure 4, read by eye: minutes after the snap and the light of 14 sticks on average, foot-lamberts.
MEASURED: tuple[tuple[float, float], ...] = (
    (3.0, 24.9),
    (10.0, 18.9),
    (20.0, 16.1),
    (30.0, 14.6),
    (60.0, 11.6),
    (90.0, 9.2),
    (120.0, 7.5),
    (150.0, 5.9),
    (180.0, 4.7),
    (210.0, 4.5),
)

#: The bounds of the page: liquid water a stick's plastic stands, and energies around those measured.
LEAST_C = 0.0
MOST_C = 70.0
LEAST_KJ = 20.0
MOST_KJ = 120.0


def _check(celsius: float, energy_kj: float) -> None:
    if not LEAST_C <= celsius <= MOST_C:
        raise ValueError(f"the water is {LEAST_C:g} to {MOST_C:g} °C")
    if not LEAST_KJ <= energy_kj <= MOST_KJ:
        raise ValueError(f"the energy is {LEAST_KJ:g} to {MOST_KJ:g} kJ/mol")


@dataclass(frozen=True)
class Sticks:
    """Two sticks snapped at the same moment: their temperatures, °C, and the energy
    their reaction needs, kJ/mol."""

    left_c: float = 0.0
    right_c: float = 60.0
    energy_kj: float = GLOW_KJ

    def __post_init__(self) -> None:
        for celsius in (self.left_c, self.right_c):
            _check(celsius, self.energy_kj)


def share(celsius: float, energy_kj: float) -> float:
    """The share of molecules with the energy or more: ``e^(−E/(R·T))``."""
    _check(celsius, energy_kj)
    return math.exp(-1000 * energy_kj / (GAS * (celsius + ICE_K)))


def pace(celsius: float, energy_kj: float) -> float:
    """How fast the reaction runs, against the same stick at 22 °C."""
    return share(celsius, energy_kj) / share(ROOM_C, energy_kj)


def half_min(celsius: float, energy_kj: float) -> float:
    """The time in which the light halves, minutes."""
    return ROOM_HALF_MIN / pace(celsius, energy_kj)


def _left(celsius: float, energy_kj: float, minutes: float) -> float:
    """The share of the stock still there after ``minutes``."""
    if not minutes >= 0:
        raise ValueError("the time counts from the snap on")
    return math.exp(-math.log(2) * minutes / half_min(celsius, energy_kj))


def brightness(celsius: float, energy_kj: float, minutes: float) -> float:
    """The light after ``minutes``; 1 is a fresh stick at 22 °C."""
    return pace(celsius, energy_kj) * _left(celsius, energy_kj, minutes)


def given(celsius: float, energy_kj: float, minutes: float) -> float:
    """The share of all its light a stick has given after ``minutes``."""
    return 1 - _left(celsius, energy_kj, minutes)


def faint_min(celsius: float, energy_kj: float) -> float:
    """The minutes until the light is down to :data:`FAINT`; naught if it starts below."""
    return max(0.0, math.log2(pace(celsius, energy_kj) / FAINT)) * half_min(celsius, energy_kj)


def level_min(sticks: Sticks) -> float | None:
    """The minute in which both sticks are equally bright, the warmer having been the
    brighter one until then; ``None`` for two of the same temperature."""
    paces = [pace(celsius, sticks.energy_kj) for celsius in (sticks.left_c, sticks.right_c)]
    slow, fast = min(paces), max(paces)
    if slow == fast:
        return None
    return ROOM_HALF_MIN * math.log2(fast / slow) / (fast - slow)


def energy_kj(one_c: float, one: float, two_c: float, two: float) -> float:
    """The activation energy, kJ/mol, from the light at two temperatures: the slope of
    ``ln I`` over ``1/T``, as the teachers measure it."""
    return GAS * math.log(two / one) / (1 / (one_c + ICE_K) - 1 / (two_c + ICE_K)) / 1000


@dataclass(frozen=True)
class StickFigures:
    #: The share of molecules with enough energy.
    share: float
    #: The light at the snap and now; 1 is a fresh stick at 22 °C.
    pace: float
    brightness: float
    #: The share of all its light given so far.
    given: float
    #: The time in which the light halves, and that until it is faint, minutes.
    half_min: float
    faint_min: float


@dataclass(frozen=True)
class GlowstickFigures:
    left: StickFigures
    right: StickFigures
    #: The minute in which both are equally bright, if their temperatures differ.
    level_min: float | None


def figures(sticks: Sticks, minutes: float) -> GlowstickFigures:
    """The page's numbers for ``sticks``, ``minutes`` after the snap."""

    def one(celsius: float) -> StickFigures:
        at = (celsius, sticks.energy_kj)
        return StickFigures(
            share=share(*at),
            pace=pace(*at),
            brightness=brightness(*at, minutes),
            given=given(*at, minutes),
            half_min=half_min(*at),
            faint_min=faint_min(*at),
        )

    return GlowstickFigures(left=one(sticks.left_c), right=one(sticks.right_c), level_min=level_min(sticks))
