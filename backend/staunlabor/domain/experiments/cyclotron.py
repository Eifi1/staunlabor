"""Particles going round: the cyclotron, a push at every half turn, and why it falls out of time.

Between the poles of a magnet lie two flat hollow halves of a disc, the dees, with a narrow gap between them. Inside a dee
there is no electric field: the particle only turns, on half a circle. In the gap a voltage pushes it, and the voltage changes
its sign in step with the turning, so that every half turn brings another push. The circles grow, the time once round does
not, as long as the particle is slow against light.

**The turning** (:func:`beat_mhz`, :func:`turn_mhz`). A slow particle of charge ``q`` and mass ``m`` goes round
``f₀ = qB/(2πm)`` times a second, whatever its speed (Wikipedia, "Cyclotron", §Cyclotron principle; Lawrence's patent
US 1,948,384, equation 6, "independent of the radius of path r and of the velocity of the particle v"). A fast one goes round
``γ`` times more slowly, ``f = f₀/γ``, ``γ = 1 + E/(mc²)`` (Wikipedia, §Relativistic considerations; Seidel,
arXiv:2105.04477, equation 3).

**The field** is either the same everywhere, the classical cyclotron, or grows outwards as ``γ`` does, ``B(r) = γ·B``, the
isochronous one: then every circle takes the same time and ``r = v/(2πf₀)`` (Seidel, equation 6). The model takes such a
field as given; how a magnet makes it and still holds the beam together is left out.

**The pushes** (:func:`crossings`). The voltage is ``U·cos(2πf_d·t)`` with ``f_d = (1 + δ)·f₀``, ``δ`` being how far it is
tuned off. The first push comes at its peak. A half turn lasts ``γ/2`` turns of a slow particle, so from push to push the
particle comes later against the voltage by ``½((1 + δ)γ − 1)`` of a swing (in the growing field without the ``γ``), and each
push gives ``q·U·cos φ``: Seidel's ``eV_g sin φ`` and his phase change a turn, equation 17, his phase counted from the
voltage's zero and here from its peak, and taken here half turn by half turn. The run ends where the circle would be as large
as the dees ("edge"), where a braking push would take the last of the energy ("slipped"), or after ``MOST_PUSHES``
("still").

**The ceiling** (in :func:`figures`). For many small pushes, ``δ = 0`` and an even field, the sums become an integral:
``sin φ = π·E²/(2·qU·mc²)``. The pushes turn into braking at ``sin φ = 1``: ``E = √(2·qU·mc²/π)``. Derived; the page says so.

**Where it is** (:func:`place`): the half circles laid end to end along the gap. The first starts beside the middle by
``ASIDE`` of its radius, or the whole spiral would lie off the middle: circles that grow like the root of their number leave
that share over, ``2(1 − 2^{3/2})·ζ(−½)``. A drawing's choice; no figure hangs on it.

**The machines.** The small one has the 5250 gauss of Lawrence's patent, at which protons kept time with radio waves of 37½ m;
its radius, 11.5 cm, is the one at which they have the patent's 175,000 volts, and its 4 kV are assumed. (The patent gives
"radius of the tube to collector" as 4.50 cm, at which its own equation 9 makes 27,000 volts; the two do not fit.) The large
one is after PSI's ring cyclotron: protons leave that at 4.5 m with 590 MeV. Its 0.55 T follow from the 72 MeV with which they
come in at 2.1 m, its 1.4 MV from 186 rounds between the two; the real one has eight magnets and four cavities and starts at
72 MeV, the model a disc with one gap that starts from rest.

**What it leaves out.** The width of the gap and the time in it, the voltage that keeps changing meanwhile, the beam's other
particles and their repulsion, the gas. Above all that a real classical cyclotron needs a field that falls a little outwards to
hold the beam in its plane, which puts it out of step sooner: in Seidel's 10 MeV example about two thirds of the slip come
from that. Every energy here is so an upper bound for such a machine.
"""

from __future__ import annotations

import bisect
import math
from dataclasses import dataclass
from typing import Literal

Particle = Literal["proton", "deuteron", "alpha"]
Field = Literal["uniform", "growing"]
Outcome = Literal["edge", "slipped", "still"]

#: The speed of light, m/s, exact.
LIGHT_M_S = 299_792_458.0
#: The rest energies, MeV: CODATA 2022 (NIST), and the charges, elementary charges.
REST_MEV: dict[str, float] = {"proton": 938.27208943, "deuteron": 1875.612945, "alpha": 3727.3794118}
CHARGES: dict[str, int] = {"proton": 1, "deuteron": 1, "alpha": 2}

#: What the page's sliders reach: field, T, the dees' radius, m, the voltage across the gap, kV, how far it is tuned off, %.
FIELD_T = (0.3, 2.0)
RADIUS_M = (0.05, 5.0)
GAP_KV = (1.0, 2000.0)
TUNED_PERCENT = (-5.0, 5.0)
#: After so many pushes the reckoning stops.
MOST_PUSHES = 10_000
#: How far beside the middle the first half circle starts, of its radius: 2(1 − 2^{3/2})·ζ(−½).
ASIDE = 0.760210


@dataclass(frozen=True)
class Machine:
    particle: Particle = "proton"
    #: B: in the middle; the uniform field is the same everywhere.
    field_t: float = 0.525
    #: The dees' radius: a circle as large as this has reached the edge.
    radius_m: float = 0.115
    #: U: the voltage's peak across the gap.
    gap_kv: float = 4.0
    #: 100·δ: how much faster the voltage swings than a slow particle goes round.
    tuned_percent: float = 0.0
    field: Field = "uniform"

    def __post_init__(self) -> None:
        if self.particle not in REST_MEV:
            raise ValueError("the particle is a proton, a deuteron or an alpha")
        if self.field not in ("uniform", "growing"):
            raise ValueError("the field is uniform or growing")
        for value, (low, high), says in (
            (self.field_t, FIELD_T, "the field is 0.3 to 2 T"),
            (self.radius_m, RADIUS_M, "the dees' radius is 5 cm to 5 m"),
            (self.gap_kv, GAP_KV, "the voltage is 1 kV to 2 MV"),
            (self.tuned_percent, TUNED_PERCENT, "the voltage is tuned off by at most 5 %"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)


def beat_mhz(m: Machine) -> float:
    """``f₀ = qB/(2πm)``: how often a slow particle goes round, millions a second."""
    return CHARGES[m.particle] * LIGHT_M_S**2 * m.field_t / (2 * math.pi * REST_MEV[m.particle] * 1e6) / 1e6


def share(particle: Particle, energy_mev: float) -> float:
    """``v/c`` of a particle with the kinetic energy ``energy_mev``."""
    gamma = 1 + energy_mev / REST_MEV[particle]
    return math.sqrt((gamma - 1) * (gamma + 1)) / gamma


def turn_mhz(m: Machine, energy_mev: float) -> float:
    """``f₀/γ``, in the growing field ``f₀``: how often a particle of this energy goes round."""
    slower = 1 + energy_mev / REST_MEV[m.particle] if m.field == "uniform" else 1.0
    return beat_mhz(m) / slower


def radius_at_m(m: Machine, energy_mev: float) -> float:
    """``r = v/(2πf)``: the circle of a particle of this energy."""
    return share(m.particle, energy_mev) * LIGHT_M_S / (2 * math.pi * turn_mhz(m, energy_mev) * 1e6)


def energy_at_mev(m: Machine, radius_m: float) -> float | None:
    """The energy whose circle has this radius; ``None`` where the growing field's circle would need the speed of light."""
    rest = REST_MEV[m.particle]
    # The radius as a share of the one that belongs to the speed of light at the middle's beat: p/(mc), or v/c.
    x = radius_m * 2 * math.pi * beat_mhz(m) * 1e6 / LIGHT_M_S
    if m.field == "uniform":
        return rest * x**2 / (math.sqrt(1 + x**2) + 1)
    return None if x >= 1 else rest * (1 / math.sqrt(1 - x**2) - 1)


@dataclass(frozen=True)
class Crossing:
    #: When the particle crosses the gap, in swings of the voltage.
    swings: float
    #: The push as a share of the full voltage: 1 at its peak, below 0 it brakes.
    push: float
    #: After the push: the energy and the half circle that follows.
    energy_mev: float
    radius_m: float
    #: Where along the gap it crosses, from the middle.
    along_m: float


@dataclass(frozen=True)
class Run:
    crossings: tuple[Crossing, ...]
    outcome: Outcome


def crossings(m: Machine) -> Run:
    """Push after push from rest: when each comes, what it gives, and how the run ends."""
    rest, full = REST_MEV[m.particle], CHARGES[m.particle] * m.gap_kv / 1000
    drive = 1 + m.tuned_percent / 100
    energy = late = along = 0.0
    out: list[Crossing] = []
    outcome: Outcome = "still"
    for k in range(MOST_PUSHES):
        push = math.cos(2 * math.pi * late)
        if energy + full * push <= 0:
            outcome = "slipped"
            break
        energy += full * push
        radius = radius_at_m(m, energy)
        if k == 0:
            along = -ASIDE * min(radius, m.radius_m)
        out.append(Crossing(k / 2 + late, push, energy, radius, along))
        if radius >= m.radius_m:
            outcome = "edge"
            break
        along += 2 * radius if k % 2 == 0 else -2 * radius
        gamma = 1 + energy / rest if m.field == "uniform" else 1.0
        late += (drive * gamma - 1) / 2
    return Run(tuple(out), outcome)


@dataclass(frozen=True)
class Place:
    #: How many pushes it has had, and where it is: along the gap and across it, into the dees.
    pushes: int
    along_m: float
    across_m: float


def place(run: Run, swings: float) -> Place:
    """Where the particle is ``swings`` swings of the voltage after the first push; after the last push it stays there."""
    if not math.isfinite(swings):
        raise ValueError("the time is a number")
    k = max(0, bisect.bisect_right(run.crossings, swings, key=lambda c: c.swings) - 1)
    here = run.crossings[k]
    if k == len(run.crossings) - 1 or swings <= 0:
        return Place(k + 1, here.along_m, 0.0)
    turned = math.pi * (swings - here.swings) / (run.crossings[k + 1].swings - here.swings)
    side = 1 if k % 2 == 0 else -1
    along = here.along_m + side * here.radius_m * (1 - math.cos(turned))
    return Place(k + 1, along, side * here.radius_m * math.sin(turned))


@dataclass(frozen=True)
class CyclotronFigures:
    outcome: Outcome
    #: How often a slow particle goes round, and how long one swing of the voltage lasts.
    beat_mhz: float
    swing_ns: float
    #: The energy a circle as large as the dees has; None where it would need the speed of light.
    edge_mev: float | None
    #: At its fastest: energy, circle, share of the speed of light, rounds a second, pushes until then and the time they took.
    top_mev: float
    top_radius_m: float
    top_share: float
    top_turn_mhz: float
    top_pushes: int
    top_us: float
    #: √(2·qU·mc²/π): what the even field reaches at most with the voltage tuned to the slow particle; None in the growing one.
    ceiling_mev: float | None


def figures(m: Machine) -> CyclotronFigures:
    """The page's numbers for ``m``."""
    run = crossings(m)
    best = max(range(len(run.crossings)), key=lambda k: run.crossings[k].energy_mev)
    top = run.crossings[best]
    swing_ns = 1000 / (beat_mhz(m) * (1 + m.tuned_percent / 100))
    full = CHARGES[m.particle] * m.gap_kv / 1000
    return CyclotronFigures(
        outcome=run.outcome,
        beat_mhz=beat_mhz(m),
        swing_ns=swing_ns,
        edge_mev=energy_at_mev(m, m.radius_m),
        top_mev=top.energy_mev,
        top_radius_m=top.radius_m,
        top_share=share(m.particle, top.energy_mev),
        top_turn_mhz=turn_mhz(m, top.energy_mev),
        top_pushes=best + 1,
        top_us=top.swings * swing_ns / 1000,
        ceiling_mev=math.sqrt(2 * full * REST_MEV[m.particle] / math.pi) if m.field == "uniform" else None,
    )
