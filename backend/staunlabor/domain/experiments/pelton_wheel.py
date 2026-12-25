"""Half as fast as the jet (the page ``pelton``): how a wheel with cups takes nearly all the energy out of a jet of water.

The exhibit is a wheel with a ring of buckets, driven by a jet from below a mountain lake. The reader sets how fast the
buckets run away from the water, how far round they turn it, how much of its speed the water keeps on the way along the
bucket, the head of water and the jet's width.

**The jet** (Wikipedia, "Pelton wheel"): ``v = √(2·g·H)`` from the head ``H`` and ``Q = v·π·d²/4``, without losses.

**The bucket** (Memorial University's "Pelton Wheel Turbine Lab"; NPTEL, "Fluid Machinery", lecture 26). It runs with
the jet at ``u``, so the water meets it with ``v − u``, is turned by ``θ`` and leaves it, seen from the bucket, with
``k·(v − u)``. Seen from the ground that is ``w∥ = u + k·(v − u)·cos θ`` along the jet and ``w⊥ = k·(v − u)·sin θ`` to
each side. The momentum the water loses a second is the push, ``F = ρ·Q·(v − u)·(1 − k·cos θ)``, and ``P = F·u``.

**The best speed.** ``P`` goes as ``u·(v − u)``, whatever ``θ`` and ``k``: naught standing still, naught as fast as the
jet, most at half. Turned right round without friction the water then has ``w = −v + 2u = 0``: it has given everything.

**The account.** What the jet brings a second, ``ρ·Q·v²/2``, is what the wheel catches, what the water takes along,
``w²/v²`` of it, and what friction in the bucket makes heat of, ``(1 − k²)·(v − u)²/v²``.

**The wheel's size.** A wheel that has to make :data:`GRID_RPM` turns a minute, as Bieudron's do (ABB Review 2/1998),
with buckets at :data:`PRACTICE_PCT` % of the jet's speed takes the jet on a circle ``D = 60·u/(π·n)`` across.

**What it leaves out.** The friction of the bearings and of the wheel in the air, which grow with its speed: they move
the best speed of a real wheel to about :data:`PRACTICE_PCT` % of the jet's (NPTEL, lecture 27) and stop a wheel without
a load short of the jet's own speed. Losses in the pipe and the nozzle, the edge that splits the jet, the bucket that
swings through the jet on an arc rather than along it, water that hits the next bucket, more than one jet.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Water, and standard gravity.
WATER_KG_M3 = 1000.0
G0 = 9.80665

#: What the reader may set: the buckets' speed, % of the jet's, how far they turn the water, degrees, how much of its
#: speed along the bucket it keeps, %, the head, m, and the jet's width, mm.
SPEEDS_PCT = (0.0, 100.0)
TURNS_DEG = (90.0, 180.0)
KEPT_PCT = (70.0, 100.0)
HEADS_M = (50.0, 1900.0)
JETS_MM = (20.0, 200.0)

#: The best speed by the model, and the one "usually obtained in practice", % of the jet's.
BEST_PCT = 50.0
PRACTICE_PCT = 46.0
#: How fast Bieudron's wheels turn, times a minute.
GRID_RPM = 428.6


@dataclass(frozen=True)
class Wheel:
    """The page's start: one of Bieudron's jets on usual buckets without friction, running at a quarter of its speed."""

    speed_pct: float = 25.0
    turn_deg: float = 165.0
    kept_pct: float = 100.0
    head_m: float = 1869.0
    jet_mm: float = 184.7

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("buckets' speed, %,", self.speed_pct, SPEEDS_PCT),
            ("turn, degrees,", self.turn_deg, TURNS_DEG),
            ("speed kept, %,", self.kept_pct, KEPT_PCT),
            ("head, m,", self.head_m, HEADS_M),
            ("jet, mm,", self.jet_mm, JETS_MM),
        ):
            if not low <= value <= high:
                raise ValueError(f"the {name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class WheelFigures:
    #: The jet's speed and the bucket's, m/s, and the jet's water, m³/s.
    jet_m_s: float
    bucket_m_s: float
    flow_m3_s: float
    #: The push on the buckets, N; what the jet brings and the wheel gets, W.
    force_n: float
    jet_w: float
    power_w: float
    #: Of the jet's energy: what the wheel catches, the water takes along and friction eats.
    caught: float
    left: float
    rubbed: float
    #: The water after the bucket, seen from the ground: along the jet, to the side, and in all, m/s.
    along_m_s: float
    across_m_s: float
    leaves_m_s: float
    #: What the same bucket catches at half the jet's speed.
    best: float
    #: How many times as fast the wheel would run without a load, up to the jet's speed; None for a wheel that stands.
    free_ratio: float | None
    #: Across the circle the jet has to meet for GRID_RPM turns a minute at PRACTICE_PCT of its speed, m.
    circle_m: float


def caught(wheel: Wheel) -> float:
    """``2·x·(1 − x)·(1 − k·cos θ)`` with ``x = u/v``: the share of the jet's energy the wheel catches."""
    x = wheel.speed_pct / 100
    return 2 * x * (1 - x) * (1 - wheel.kept_pct / 100 * math.cos(math.radians(wheel.turn_deg)))


def figures(wheel: Wheel) -> WheelFigures:
    """The page's numbers for ``wheel``, one jet of water."""
    x, kept, turn = wheel.speed_pct / 100, wheel.kept_pct / 100, math.radians(wheel.turn_deg)
    jet = math.sqrt(2 * G0 * wheel.head_m)
    bucket = x * jet
    flow = jet * math.pi * (wheel.jet_mm / 1000) ** 2 / 4
    meets = jet - bucket
    along = bucket + kept * meets * math.cos(turn)
    across = kept * meets * math.sin(turn)
    leaves = math.hypot(along, across)
    force = WATER_KG_M3 * flow * meets * (1 - kept * math.cos(turn))
    return WheelFigures(
        jet_m_s=jet,
        bucket_m_s=bucket,
        flow_m3_s=flow,
        force_n=force,
        jet_w=WATER_KG_M3 * flow * jet**2 / 2,
        power_w=force * bucket,
        caught=caught(wheel),
        left=(leaves / jet) ** 2,
        rubbed=(1 - kept**2) * (1 - x) ** 2,
        along_m_s=along,
        across_m_s=across,
        leaves_m_s=leaves,
        best=caught(replace(wheel, speed_pct=BEST_PCT)),
        free_ratio=None if x == 0 else 1 / x,
        circle_m=60 * PRACTICE_PCT / 100 * jet / (math.pi * GRID_RPM),
    )
