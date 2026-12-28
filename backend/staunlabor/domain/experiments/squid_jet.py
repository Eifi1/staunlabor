"""The squid as a rocket (the page ``squidjet``): it fills up with water, squeezes it out through its funnel and is pushed the other way;
then it fills up again, which a rocket cannot.

**The jet.** Squeezed, the water leaves at ``u`` backwards, seen from the squid, and pushes with ``q·u``, ``q`` in kilograms a second
(Wikipedia, "Jet propulsion": "F = ṁ Ve"). With the mass ``M`` that moves along, ``M·dv/dt = q·u − D``: without drag the rocket equation,
``Δv = u·ln(M₀/M₁)``.

**What moves along.** The body, the water still inside, and some of the water round about: a tenth of the body's mass, as Weymouth,
Subramaniam and Triantafyllou (arXiv:1409.3984, figure 7) take it for a spheroid five times as long as thick.

**The refill.** The water drawn in was at rest and swims along from then on: ``M·dv/dt = −q·v − D``, so without drag ``M·v`` stays.
This is derived; that nothing else brakes in the refill is an assumption.

**The drag** ``D = ½·ρ·C·A·v²``, ``C = 0.05`` with the frontal area ``A`` (the same source, after Hoerner). The body is a spheroid of
the sea's density, empty five times as long as thick; the water it carries makes it thicker, not longer, so ``A = 1.5·V/L``.

**The page's squid** (:class:`Swim`). The jet's 7 m/s: peak jets of squid are estimated at 6.7 to 11 m/s (York and others, Biology Open 9,
bio054585, 2020, after Shadwick 1995). The water, half the body's mass: a cephalopod that jets cannot breathe "without moving nearly half of the
body mass" (O'Dor and Webber 1991, as Staaf, Gilly and Denny quote them, J. Exp. Biol. 217, 1588, 2014). Squeeze and refill take 40 to 60
parts of the time, as in Staaf's model. **Chosen**: 350 g and a squeeze of 0.2 s.

**What it leaves out.** The jet builds up and dies away, here it is even; a swollen body carries more of the water round about and gets a
push back as it shrinks (the source's robot gained 30 % on its jet's thrust at the peak); fins, weight, a jet that is not straight, arms
and head in the drag; the muscles' own losses. Integrated by Runge and Kutta's rule in steps of 5 ms, whose ends meet every change of phase.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The body without the water it carries, kg, and the sea's density, kg/m³; the body weighs as much as the water it displaces.
BODY_KG = 0.35
SEA_KG_M3 = 1025.0
#: How many times as long as thick the empty body is, and the water round about that moves along, by the body's mass.
SLENDER = 5.0
ALONG = 0.1
#: Standard gravity, m/s².
G0 = 9.80665
#: A squeeze, and a squeeze with its refill, s.
SQUEEZE_S = 0.2
CYCLE_S = 0.5
#: How long the page watches, s, and the steps this is taken in.
WATCH_S = 3.0
STEPS = 600


@dataclass(frozen=True)
class Swim:
    """What the squid throws, how fast, how often, and how the water holds it back."""

    #: The water taken in, by the body's mass.
    water: float = 0.5
    #: u, the jet's speed seen from the squid, m/s.
    jet_m_s: float = 7.0
    #: C, by the frontal area.
    drag: float = 0.05
    #: How many squeezes, one after the other.
    jets: int = 1

    def __post_init__(self) -> None:
        bounds = {"water": (0.1, 1.0), "jet_m_s": (1.0, 12.0), "drag": (0.0, 0.5), "jets": (1, 6)}
        for name, (lowest, highest) in bounds.items():
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")
        if self.jets != int(self.jets):
            raise ValueError("jets must be a whole number")


@dataclass(frozen=True)
class Moment:
    """The squid at one step: the time, s, the way, m, the speed, m/s, and the water inside, kg."""

    t_s: float
    way_m: float
    speed_m_s: float
    load_kg: float


@dataclass(frozen=True)
class SwimFigures:
    """The page's numbers."""

    #: The body's length, m.
    length_m: float
    #: The highest speed, m/s and in body lengths a second.
    top_m_s: float
    top_lengths: float
    #: The way after a second and at the end, in body lengths.
    second_lengths: float
    end_lengths: float
    #: The jet's push, N, and by the body's weight.
    thrust_n: float
    thrust_weights: float
    #: The work one squeeze puts into the water, J, and how much of the first one's the body has as motion at its end.
    work_j: float
    kept: float
    #: The rocket's efficiency at the highest speed.
    efficiency: float


def length_m() -> float:
    """The spheroid's length: ``V = π·L·(L/5)²/6``."""
    return (6 * SLENDER**2 * BODY_KG / (math.pi * SEA_KG_M3)) ** (1 / 3)


def _flow(swim: Swim, t: float) -> tuple[float, float]:
    """What the squid takes in at ``t``, kg/s (negative: throws out), and what it carries, kg."""
    full = swim.water * BODY_KG
    since = t - CYCLE_S * math.floor(t / CYCLE_S)
    if t >= swim.jets * CYCLE_S:
        return 0.0, full
    if since < SQUEEZE_S:
        return -full / SQUEEZE_S, full * (1 - since / SQUEEZE_S)
    refill = CYCLE_S - SQUEEZE_S
    return full / refill, full * (since - SQUEEZE_S) / refill


def _gain(swim: Swim, flow: float, load: float, speed: float) -> float:
    """dv/dt, m/s²: the jet's push or the taken-in water's share, less the drag, by all that moves along."""
    push = -flow * swim.jet_m_s if flow < 0 else -flow * speed
    held = 0.75 * swim.drag * (BODY_KG + load) / length_m() * speed * speed
    return (push - held) / (BODY_KG * (1 + ALONG) + load)


def swim_path(swim: Swim) -> list[Moment]:
    """The squid from rest, full of water, over ``WATCH_S``, one moment a step."""
    step = WATCH_S / STEPS
    way, speed = 0.0, 0.0
    path = [Moment(0.0, way, speed, swim.water * BODY_KG)]
    for k in range(STEPS):
        # The phase is asked in the step's middle: at its ends it may change.
        flow, middle = _flow(swim, (k + 0.5) * step)
        half = step / 2
        k1 = _gain(swim, flow, middle - flow * half, speed)
        k2 = _gain(swim, flow, middle, speed + half * k1)
        k3 = _gain(swim, flow, middle, speed + half * k2)
        k4 = _gain(swim, flow, middle + flow * half, speed + step * k3)
        way += step * (speed + step * (k1 + k2 + k3) / 6)
        speed += step * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        # Empty is naught, not a rounding below it.
        path.append(Moment((k + 1) * step, way, speed, max(0.0, middle + flow * half)))
    return path


def same_work(swim: Swim, water: float) -> Swim:
    """One squeeze with as much work in the jet, but ``water`` thrown: ``½·w·u²`` stays."""
    return Swim(water, swim.jet_m_s * math.sqrt(swim.water / water), swim.drag, 1)


def figures(swim: Swim) -> SwimFigures:
    """The page's numbers for ``swim``."""
    path = swim_path(swim)
    long = length_m()
    top = max(m.speed_m_s for m in path)
    thrown = swim.water * BODY_KG
    work = thrown * swim.jet_m_s**2 / 2
    thrust = thrown / SQUEEZE_S * swim.jet_m_s
    first = path[round(STEPS * SQUEEZE_S / WATCH_S)].speed_m_s
    return SwimFigures(
        length_m=long,
        top_m_s=top,
        top_lengths=top / long,
        second_lengths=path[round(STEPS / WATCH_S)].way_m / long,
        end_lengths=path[-1].way_m / long,
        thrust_n=thrust,
        thrust_weights=thrust / (BODY_KG * G0),
        work_j=work,
        kept=BODY_KG * first**2 / 2 / work,
        efficiency=2 * top * swim.jet_m_s / (top**2 + swim.jet_m_s**2),
    )
