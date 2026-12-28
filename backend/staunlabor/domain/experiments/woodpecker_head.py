"""No cushion in the woodpecker's head (the page ``woodpecker``): a beak drives into the wood, the head behind it stops within
milliseconds, and the page asks what that does to a brain of a given length, and what a cushion between beak and skull would change.

The source is S. Van Wassenbergh and others, "Woodpeckers minimize cranial absorption of shocks", Current Biology 32 (2022),
3189 (below: the study), which filmed three species and found no damping between beak and eye. Its wood pushes back in
proportion to how deep the beak is in, ``F = k·d`` ("increases linearly with the depth of penetration"), ``k`` = 13 kN/m for
the black woodpecker's 3.8 m/s. Here the head is one mass ``m`` and the cushion a spring that gives way by ``C`` per newton,
with a beak without mass before it. Both springs in a row are one of ``K = k/(1 + k·C)``: the head stops as a quarter of an
oscillation, ``x = v/ω·sin ωt`` with ``ω = √(K/m)``, after ``π/(2ω)`` and at most with ``a = v·ω``. The hole is ``d = m·a/k``
deep, with or without a cushion: the same hole costs the same deceleration. ``m`` = 72 g is fitted to one figure of the study,
the 3.7 ms its black woodpecker's head needs to stop; the depth and the deceleration are then the model's own.

The brain is water in a closed box, as in the study: slowed by ``a``, its pressure rises by ``½·ρ·a·L`` at the side of the blow
and falls by as much at the other. The study's human brain has 103 and −101 kPa at 1350 m/s², its threshold of concussion for
blows of about 4 ms; that sets the human length. The birds' lengths follow from the shares of that pressure and the largest
decelerations it gives.

Left out: the study's push of the neck during the blow (30 N) and its turning, the beak's own mass, sideways and turning
motion of the brain, that a shorter blow is borne better than a longer one, and many blows one after another. The clock ends
where the beak is deepest: how the bird pulls it out is not modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The mass that stops, kg: with it 13 kN/m stop the head in the study's 3.7 ms.
MOVING_KG = 0.072
#: Water, kg/m³: the study's brains are filled with it.
DENSITY = 1000.0
#: The study's threshold of concussion for a human head, m/s², and the pressures it computes there, kPa.
HUMAN_LIMIT = 1350.0
HUMAN_COUP_KPA = 103.0
HUMAN_CONTRECOUP_KPA = 101.0
#: The largest deceleration filmed, m/s², and the pressure it gives as a share of the human one at the threshold.
BIRDS = {"major": (4436.0, 0.50), "pileatus": (2883.0, 0.39), "martius": (3697.0, 0.60)}

#: The human brain's length along the blow in the model, m: 151 mm.
_HUMAN_M = (HUMAN_COUP_KPA + HUMAN_CONTRECOUP_KPA) * 1000 / (DENSITY * HUMAN_LIMIT)
_G = 9.80665


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Peck:
    """The head's speed as the beak touches, m/s, the wood's stiffness, kN/m, how far a cushion between beak and skull gives
    way, mm for 100 N (naught: a stiff head), and the brain's length along the blow, mm."""

    speed_ms: float = 3.8
    wood_kn_m: float = 13.0
    give_mm: float = 0.0
    brain_mm: float = 33.0

    def __post_init__(self) -> None:
        _within("speed_ms", self.speed_ms, 1, 10)
        _within("wood_kn_m", self.wood_kn_m, 4, 52)
        _within("give_mm", self.give_mm, 0, 10)
        _within("brain_mm", self.brain_mm, 15, 160)


@dataclass(frozen=True)
class Outcome:
    """What comes of the blow: how long the head takes to stop, ms, its largest deceleration, m/s² and in g, the largest force,
    N, the hole's depth and the cushion's squeeze, mm, the share of the energy that goes into the wood, the pressure at the
    brain's two ends, kPa, that pressure as a share of the human one at the threshold, the same for a human brain in this
    blow, the longest brain that stays under the threshold, mm, and the speed at which this head makes the hole that a
    stiff one makes at the page's first speed, m/s."""

    stop_ms: float
    slowing: float
    slowing_g: float
    force_n: float
    depth_mm: float
    squeeze_mm: float
    wood_share: float
    pressure_kpa: float
    share: float
    human_share: float
    longest_mm: float
    as_deep_ms: float


@dataclass(frozen=True)
class Moment:
    """The blow at one moment: how far the head has come since the beak touched, the hole and the cushion's squeeze, mm, and
    the deceleration in g."""

    way_mm: float
    depth_mm: float
    squeeze_mm: float
    slowing_g: float


@dataclass(frozen=True)
class Bird:
    """A filmed species: its hardest blow in g and its brain's length, mm, as the study's pressure gives it."""

    key: str
    slowing_g: float
    brain_mm: float


def _softer(p: Peck) -> float:
    """``1 + k·C``: by how much the cushion makes the wood and itself together softer than the wood alone."""
    return 1 + p.wood_kn_m * p.give_mm / 100


def _omega(p: Peck) -> float:
    """``ω = √(K/m)``, 1/s."""
    return math.sqrt(p.wood_kn_m * 1000 / _softer(p) / MOVING_KG)


def outcome(p: Peck) -> Outcome:
    """The page's numbers for ``p``."""
    omega, softer = _omega(p), _softer(p)
    slowing = p.speed_ms * omega
    force = MOVING_KG * slowing
    pressure = DENSITY * slowing * p.brain_mm / 1000 / 2 / 1000
    longest = 1000 * _HUMAN_M * HUMAN_LIMIT / slowing
    return Outcome(
        stop_ms=1000 * math.pi / (2 * omega),
        slowing=slowing,
        slowing_g=slowing / _G,
        force_n=force,
        depth_mm=force / p.wood_kn_m,
        squeeze_mm=force * p.give_mm / 100,
        wood_share=1 / softer,
        pressure_kpa=pressure,
        share=p.brain_mm / longest,
        human_share=slowing / HUMAN_LIMIT,
        longest_mm=longest,
        as_deep_ms=Peck().speed_ms * math.sqrt(softer),
    )


def moment(p: Peck, t_ms: float) -> Moment:
    """The blow ``t_ms`` after the beak touches: before that the head flies on evenly, after the stop everything stays."""
    if not math.isfinite(t_ms):
        raise ValueError("t_ms must be a number")
    if t_ms < 0:
        return Moment(way_mm=p.speed_ms * t_ms, depth_mm=0.0, squeeze_mm=0.0, slowing_g=0.0)
    end = outcome(p)
    part = math.sin(math.pi / 2 * min(t_ms / end.stop_ms, 1))
    depth, squeeze = end.depth_mm * part, end.squeeze_mm * part
    return Moment(way_mm=depth + squeeze, depth_mm=depth, squeeze_mm=squeeze, slowing_g=end.slowing_g * part)


def tolerable_g(brain_mm: float) -> float:
    """The deceleration in g at which a brain ``brain_mm`` long has the human one's pressure at the threshold."""
    _within("brain_mm", brain_mm, 15, 160)
    return HUMAN_LIMIT / _G * 1000 * _HUMAN_M / brain_mm


def birds() -> list[Bird]:
    """The three filmed species, the shortest brain first."""
    return [
        Bird(key=key, slowing_g=slowing / _G, brain_mm=1000 * share * _HUMAN_M * HUMAN_LIMIT / slowing)
        for key, (slowing, share) in BIRDS.items()
    ]
