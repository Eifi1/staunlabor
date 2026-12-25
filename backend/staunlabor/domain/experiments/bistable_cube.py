"""The cube that flips by itself (the page ``neckercube``): twelve lines that can be read as either of two cubes, and a
model of two readings that hold each other down, tire and are jolted by chance.

**The drawing** is the Necker cube (Louis Albert Necker, 1832): its depth is missing, so it fits two cubes, one seen
from the upper right and one from the lower left. The picture itself never changes; what flips is the reading.

**The model** is the rate model of Laing and Chow as Pastukhov, García-Rodríguez, Haenicke, Guillamon, Deco and Braun
("Multi-stable perception balances stability and sensitivity", *Frontiers in Computational Neuroscience* 7 (2013) 17)
simplified it, their equations 7 to 11. Each reading has an activity ``r`` and a fatigue ``a``::

    τ_r·dr₁/dt = −r₁ + F(I₀ − β·r₂ − φ·a₁ + n₁),      τ_a·da₁/dt = −a₁ + r₁,      F(x) = 1/(1 + e^(−x/k))

and the same with 1 and 2 exchanged; ``n₁`` and ``n₂`` are independent noises of scatter ``σ`` that forget in ``τ_n``
(Ornstein and Uhlenbeck). A reading takes over once its activity is a quarter larger than the other's. ``τ_r`` = 10 ms,
``τ_n`` = 100 ms and ``k`` = 0.1 are theirs, and so is the page's start ``β`` = 1.75, ``φ`` = 0.25, ``I₀`` = 0.5 (the point their
figure 3 is drawn about) and ``σ`` = 0.15 (their "typical" match). ``τ_a`` = 3 s is one of the values they tried and is
**chosen** here. In that region the model never flips without noise, however long one waits; the fatigue makes the ruling
reading easy to topple, and chance topples it. They found the observers they matched there too.

**The step.** The noise is stepped exactly (``n ← q·n + σ·√(1 − q²)·ξ``, ``q = e^(−Δt/τ_n)``), the four others by Euler's
rule, every :data:`STEP_S`, a fifth of the fastest time; the draws are the site's own (:func:`stroop_effect.draw`).

**The waits.** The times between two flips are read by their mean ``m`` and scatter ``s`` and laid under a gamma
distribution of the same two, shape ``α = m²/s²``: 1 for pure chance, large for a clock. It is a description: of 20 people
at the Necker cube 18 fitted a lognormal curve better (Stetza and Kayser, *Scientific Reports* 16 (2026) 53388), and
Pastukhov et al. found the shape alone does not tell which mechanism rules.

**What it leaves out.** Where the eye looks, attention and the will, which can hurry the flips; the liking for the cube
seen from above; that one wait depends a little on those before (the model has some of it, the page does not show it);
how the brain makes these "activities": two numbers stand for whole networks.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: I₀: what the drawing gives either reading.
DRIVE = 0.5
#: k: how gently the activity rises with what reaches it.
SOFT = 0.1
#: τ_r and τ_n, s: how fast an activity follows, and how long a jolt lasts.
FOLLOW_S = 0.01
JOLT_S = 0.1
#: A reading takes over when its activity is so many times the other's.
AHEAD = 1.25

#: The step, s; every so many steps a sample is kept for the drawing.
STEP_S = 0.002
EVERY = 50
#: How long the page's run is, s, and how much of its beginning is left out of the numbers: the start is not yet forgotten.
RUN_S = 600
EARLY_S = 60
#: Fewer waits than this say nothing of their scatter.
FEWEST = 6

#: Twelve people looked at the cube for so long, s, and pressed so often on average (Polgári et al., "Novel method to
#: measure temporal windows based on eye movements during viewing of the Necker cube", *PLoS ONE* 15 (2020) e0227506):
#: just looking, holding on to one cube, and flipping as fast as they could.
LOOK_S = 60
PEOPLE = {"look": 14.75, "hold": 13.83, "hurry": 23.67}

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Rivalry:
    """What the page sets."""

    #: φ: how much a reading's fatigue weakens it.
    fatigue: float = 0.25
    #: σ: the scatter of the noise.
    noise: float = 0.15
    #: β: how hard the readings hold each other down.
    grip: float = 1.75
    #: τ_a: how slowly a reading tires and recovers, s.
    recover_s: float = 3.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.fatigue) and 0 <= self.fatigue <= 1):
            raise ValueError("the fatigue weakens by naught to 1")
        if not (math.isfinite(self.noise) and 0 <= self.noise <= 0.35):
            raise ValueError("the noise scatters by naught to 0.35")
        if not (math.isfinite(self.grip) and 1 <= self.grip <= 2):
            raise ValueError("the readings hold each other down by 1 to 2")
        if not (math.isfinite(self.recover_s) and 1 <= self.recover_s <= 8):
            raise ValueError("a reading tires in 1 to 8 seconds")


@dataclass(frozen=True)
class Run:
    #: When the reading flipped, s; the second reading rules at the start.
    flips: tuple[float, ...]
    #: Every :data:`EVERY` steps: the two activities and the two fatigues.
    samples: tuple[tuple[float, float, float, float], ...]


@dataclass(frozen=True)
class Reading:
    """What a row of waits says; None where there are fewer than :data:`FEWEST`, or they do not scatter."""

    count: int
    mean_s: float | None
    scatter_s: float | None
    #: α = m²/s², and the wait where the gamma distribution is highest, (α − 1)·θ, s.
    shape: float | None
    likely_s: float | None


@dataclass(frozen=True)
class NeckerFigures:
    reading: Reading
    #: Flips a minute over the run.
    per_minute: float
    #: The wait without any noise, s; None where the model then never flips.
    own_s: float | None


def _activity(x: float) -> float:
    return 1 / (1 + math.exp(-x / SOFT))


def run(r: Rivalry, seed: int, seconds: float) -> Run:
    """The model for ``seconds``, the first reading fresh and the second ruling and tired, as the source starts it."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    if not (math.isfinite(seconds) and 1 <= seconds <= RUN_S):
        raise ValueError(f"a run lasts 1 to {RUN_S} seconds")
    keep = math.exp(-STEP_S / JOLT_S)
    push = r.noise * math.sqrt(1 - keep**2)
    follow, tire = STEP_S / FOLLOW_S, STEP_S / r.recover_s
    r1, r2, a1, a2, n1, n2 = 0.0, 1.0, 0.0, 1.0, 0.0, 0.0
    first = False
    flips: list[float] = []
    samples = [(r1, r2, a1, a2)]
    for i in range(round(seconds / STEP_S)):
        if push > 0:
            far = push * math.sqrt(-2 * math.log(1 - draw(seed, 2 * i)))
            turn = 2 * math.pi * draw(seed, 2 * i + 1)
            n1 = keep * n1 + far * math.cos(turn)
            n2 = keep * n2 + far * math.sin(turn)
        up1 = _activity(DRIVE - r.grip * r2 - r.fatigue * a1 + n1)
        up2 = _activity(DRIVE - r.grip * r1 - r.fatigue * a2 + n2)
        a1 += tire * (r1 - a1)
        a2 += tire * (r2 - a2)
        r1 += follow * (up1 - r1)
        r2 += follow * (up2 - r2)
        if (r2 > AHEAD * r1) if first else (r1 > AHEAD * r2):
            first = not first
            flips.append((i + 1) * STEP_S)
        if (i + 1) % EVERY == 0:
            samples.append((r1, r2, a1, a2))
    return Run(tuple(flips), tuple(samples))


def waits(flips: Sequence[float]) -> tuple[float, ...]:
    """The times between two flips, s: what stands before the first and after the last is cut off, so it is left out."""
    if any(not math.isfinite(t) for t in flips) or any(b <= a for a, b in itertools.pairwise(flips)):
        raise ValueError("the flips come one after another")
    return tuple(b - a for a, b in itertools.pairwise(flips))


def read(row: Sequence[float]) -> Reading:
    """The mean, the scatter and the gamma distribution of the same two for a row of waits."""
    if len(row) < FEWEST:
        return Reading(len(row), None, None, None, None)
    mean = sum(row) / len(row)
    variance = sum((w - mean) ** 2 for w in row) / (len(row) - 1)
    # Equal waits differ by a rounding of the step: a clock, whose shape has no bound.
    if math.sqrt(variance) < 2 * STEP_S:
        return Reading(len(row), mean, 0.0, None, mean)
    shape = mean**2 / variance
    return Reading(len(row), mean, math.sqrt(variance), shape, max(0.0, shape - 1) * variance / mean)


def density(mean_s: float, shape: float, wait_s: float) -> float:
    """The gamma distribution's density at ``wait_s``, one over seconds: ``t^(α−1)·e^(−t/θ)/(Γ(α)·θ^α)``, ``θ = m/α``."""
    if not (mean_s > 0 and shape > 0 and wait_s > 0):
        raise ValueError("a mean, a shape and a wait are above naught")
    x = wait_s * shape / mean_s
    return math.exp(shape * math.log(x) - x - math.lgamma(shape)) / wait_s


def _settled(flips: Sequence[float]) -> list[float]:
    return [t for t in flips if t > EARLY_S]


def own_s(r: Rivalry) -> float | None:
    """The mean wait without noise; None where the model then stays with one reading."""
    quiet = run(Rivalry(r.fatigue, 0.0, r.grip, r.recover_s), 0, RUN_S)
    late = waits(_settled(quiet.flips))
    return sum(late) / len(late) if late else None


def figures(r: Rivalry, flips: Sequence[float]) -> NeckerFigures:
    """The page's numbers for the ``flips`` of a run of :data:`RUN_S`, its first minute left out."""
    late = _settled(flips)
    return NeckerFigures(
        reading=read(waits(late)),
        per_minute=60 * len(late) / (RUN_S - EARLY_S),
        own_s=own_s(r),
    )
