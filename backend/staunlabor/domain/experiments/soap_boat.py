"""The boat driven by soap (the page ``soapboat``): how fast a flat boat runs when the water behind it pulls less than the water
in front, and how long, until the soap has covered the whole dish.

**The pull.** Water draws at everything that floats in it, along the whole water line, with its surface tension: a force per
length. Pulls to the left and to the right cancel; soap at the stern lowers the pull there by ``D``. What is left is ``F = D·w``,
the difference times the boat's width: Burton, Cheng, Vega, Andrés and Bush, "Biomimicry and the culinary arts", Bioinspir.
Biomim. 8 (2013) 044003, §2 ("F_M = wΔσ"). It is the most the soap can do: it takes the whole stern as soapy, the whole bow as
clean. Clean water at 20 °C has 72.8 mN/m (Wikipedia, "Surface tension").

**The drag.** The boat is a flat rectangular plate, ``L`` long and ``d`` deep in the water. Along its bottom the water rubs as
along Blasius' plate, on one side: ``0.664·w·√(ρ·μ·L·v³)`` (Wikipedia, "Blasius boundary layer", which has twice that for both
sides). In front the water is stopped, ``½·ρ·v²`` on ``w·d``; that factor of one half is this module's own choice (Burton and others
estimate ``ρ·v²·w·d``, without a number in front). Both parts grow with the width as the pull and the mass do, so in this model
the width changes no speed at all.

**The end** (:func:`covered`). What the boat gives off spreads over the dish at once and evenly, and lowers the tension ahead in
step with the share of the surface it covers; from a full surface on, front and stern pull alike. Soap stays; camphor leaves the
surface again, at the rate 0.018 a second that Suematsu and others measured (Langmuir 30, 8101, 2014; read as Shimokawa and
others, arXiv:1807.00259, quote it), so that the surface never fills. **Assumed**: 125 cm² of film a second for the soap, so
that a dish 40 cm across is full after 10 s (Burton and others: "relatively short (~10 s) in a closed geometry"), and 4 cm² a
second for the camphor.

**Left out**: the flow the soap itself sets off in the water (which can push or brake; Lyu and others 2019 measured a bit more
force than ``D·w``), soap that runs round the boat to its front, waves (none slower than 23 cm/s), the bend of the path, the
sides, turbulence and depth.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

Fuel = Literal["soap", "camphor"]

WATER_MN_M = 72.8
DENSITY_KG_M3 = 1000.0
VISCOSITY_PA_S = 0.001
#: One side of Blasius' plate, half of his 1.328.
SKIN = 0.664
#: The share of ``ρ·v²`` that presses on the bow: the water in front is stopped.
BOW = 0.5
#: How much surface the boat's fuel covers in a second, cm² (assumed), and the share of it that leaves again in a second.
SPREAD_CM2_S: dict[Fuel, float] = {"soap": 125.0, "camphor": 4.0}
LEAVES_S: dict[Fuel, float] = {"soap": 0.0, "camphor": 0.018}

#: How long the run is shown, s; the step of its reckoning and how many steps lie between two kept values.
END_S = 40.0
STEP_S = 0.01
KEEP = 5

#: The sliders' ends.
DROP_MN_M = (0.0, 47.0)
LENGTH_CM = (3.0, 12.0)
WIDTH_CM = (1.0, 5.0)
DRAFT_MM = (0.2, 3.0)
DISH_CM = (30.0, 70.0)


def _check(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Setup:
    """The boat, what drives it and the dish. The page's start: soap that halves the tension, a light boat of 6 by 3 cm."""

    fuel: Fuel = "soap"
    drop_mn_m: float = 36.0
    length_cm: float = 6.0
    width_cm: float = 3.0
    draft_mm: float = 0.5
    dish_cm: float = 40.0

    def __post_init__(self) -> None:
        if self.fuel not in SPREAD_CM2_S:
            raise ValueError("the boat runs on soap or camphor")
        _check(self.drop_mn_m, DROP_MN_M, "the tension falls by 0 to 47 mN/m")
        _check(self.length_cm, LENGTH_CM, "the boat is 3 to 12 cm long")
        _check(self.width_cm, WIDTH_CM, "the boat is 1 to 5 cm wide")
        _check(self.draft_mm, DRAFT_MM, "the boat lies 0.2 to 3 mm deep")
        _check(self.dish_cm, DISH_CM, "the dish is 30 to 70 cm across")


@dataclass(frozen=True)
class Track:
    """The run from rest: the speed, cm/s, and the way, m, every ``KEEP`` steps."""

    speeds_cm_s: tuple[float, ...]
    ways_m: tuple[float, ...]


@dataclass(frozen=True)
class SoapboatFigures:
    push_mn: float
    boat_g: float
    start_m_s2: float
    #: The speed at which the drag equals the full push, were the water ahead to stay clean, and that drag's two parts.
    steady_cm_s: float
    skin_mn: float
    bow_mn: float
    #: When the whole surface is covered, s; never with a fuel that leaves the surface fast enough.
    full_s: float | None
    #: The share of the surface covered in the end, and the speed that lasts.
    share_end: float
    last_cm_s: float
    top_cm_s: float
    way_m: float


@dataclass(frozen=True)
class Moment:
    covered: float
    front_mn: float
    back_mn: float
    speed_cm_s: float
    way_m: float


def _dish_cm2(setup: Setup) -> float:
    return math.pi * setup.dish_cm**2 / 4


def covered(setup: Setup, at_s: float) -> float:
    """The share of the dish's surface that is covered ``at_s`` after the start: ``ds/dt = c/A − k·s``, at most 1."""
    fills = SPREAD_CM2_S[setup.fuel] / _dish_cm2(setup)
    leaves = LEAVES_S[setup.fuel]
    return min(1.0, fills * at_s if leaves == 0 else fills / leaves * (1 - math.exp(-leaves * at_s)))


def _drags(setup: Setup, speed_m_s: float) -> tuple[float, float]:
    """The drag along the bottom and at the bow, N."""
    width = setup.width_cm / 100
    skin = SKIN * width * math.sqrt(DENSITY_KG_M3 * VISCOSITY_PA_S * setup.length_cm / 100 * speed_m_s**3)
    return skin, BOW * DENSITY_KG_M3 * width * setup.draft_mm / 1000 * speed_m_s**2


def _push_n(setup: Setup) -> float:
    return setup.drop_mn_m / 1000 * setup.width_cm / 100


def _mass_kg(setup: Setup) -> float:
    """The boat weighs as much as the water it pushes aside."""
    return DENSITY_KG_M3 * setup.width_cm / 100 * setup.length_cm / 100 * setup.draft_mm / 1000


def _steady_m_s(setup: Setup, share: float) -> float:
    """The speed at which the drag takes up ``share`` of the full push, by halving."""
    push = share * _push_n(setup)
    if push <= 0:
        return 0.0
    low, high = 0.0, 2.0
    for _ in range(60):
        middle = (low + high) / 2
        if sum(_drags(setup, middle)) < push:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def track(setup: Setup) -> Track:
    """The run from rest over ``END_S``: ``m·dv/dt = D·w·(1 − s) − drag``, by Runge and Kutta's rule."""
    push, mass = _push_n(setup), _mass_kg(setup)

    def gain(at_s: float, speed: float) -> float:
        return (push * (1 - covered(setup, at_s)) - sum(_drags(setup, max(0.0, speed)))) / mass

    speed, way = 0.0, 0.0
    speeds, ways = [0.0], [0.0]
    for step in range(round(END_S / STEP_S)):
        speed, gone = _forward(gain, step * STEP_S, speed)
        way += gone
        if (step + 1) % KEEP == 0:
            speeds.append(100 * speed)
            ways.append(way)
    return Track(tuple(speeds), tuple(ways))


def _forward(gain: Callable[[float, float], float], at_s: float, speed: float) -> tuple[float, float]:
    """The speed one step later and the way gone in it."""
    half = STEP_S / 2
    a = gain(at_s, speed)
    b = gain(at_s + half, speed + half * a)
    c = gain(at_s + half, speed + half * b)
    d = gain(at_s + STEP_S, speed + STEP_S * c)
    gone = STEP_S * speed + STEP_S**2 / 6 * (a + b + c)
    return max(0.0, speed + STEP_S / 6 * (a + 2 * b + 2 * c + d)), gone


def moment(setup: Setup, run: Track, at_s: float) -> Moment:
    """What pulls in front and behind ``at_s`` after the start, and how the boat goes then (between two kept values, evenly)."""
    _check(at_s, (0.0, END_S), "a moment of the 40 s shown")
    share = covered(setup, at_s)
    place = at_s / (KEEP * STEP_S)
    before = min(len(run.ways_m) - 2, math.floor(place))
    part = place - before

    def between(values: tuple[float, ...]) -> float:
        return values[before] + part * (values[before + 1] - values[before])

    per_mn = setup.width_cm / 100
    return Moment(
        covered=share,
        front_mn=(WATER_MN_M - setup.drop_mn_m * share) * per_mn,
        back_mn=(WATER_MN_M - setup.drop_mn_m) * per_mn,
        speed_cm_s=between(run.speeds_cm_s),
        way_m=between(run.ways_m),
    )


def figures(setup: Setup, run: Track) -> SoapboatFigures:
    push, mass = _push_n(setup), _mass_kg(setup)
    steady = _steady_m_s(setup, 1.0)
    skin, bow = _drags(setup, steady)
    fills, leaves = SPREAD_CM2_S[setup.fuel] / _dish_cm2(setup), LEAVES_S[setup.fuel]
    share_end = 1.0 if leaves == 0 else fills / leaves
    return SoapboatFigures(
        push_mn=1000 * push,
        boat_g=1000 * mass,
        start_m_s2=push / mass,
        steady_cm_s=100 * steady,
        skin_mn=1000 * skin,
        bow_mn=1000 * bow,
        full_s=1 / fills if leaves == 0 else None,
        share_end=share_end,
        last_cm_s=100 * _steady_m_s(setup, 1 - share_end),
        top_cm_s=max(run.speeds_cm_s),
        way_m=run.ways_m[-1],
    )
