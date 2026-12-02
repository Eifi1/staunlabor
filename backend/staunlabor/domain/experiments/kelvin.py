"""Kelvin's thunderstorm: two jets of water drip through two rings into two
cans, cross-connected, and charge themselves until a spark jumps between the
cans, again and again.

The exhibit: from one reservoir two thin jets fall side by side. Each breaks
into drops inside a metal ring and drips into a metal can on an insulating
stand; the left ring is wired to the right can, the right ring to the left
can. Between the two cans two metal balls stand a few millimetres apart.
Nothing is switched on. After some seconds a spark cracks across the gap, and
then another, every few seconds, for as long as the water runs.

**Why it charges itself.** A ring at a voltage pulls charge of the other sign
into the end of the jet inside it, and a drop tearing off takes that charge
along: inside a positive ring the drops come off negative. They fall into the
can below, which is wired to the *other* ring; that ring turns negative and
sends positive drops into the other can, whose ring is this ring. Each can
feeds the ring that charges the other can's drops to its own sign: the more
the cans hold, the more each drop brings. The voltage between them grows by
the same factor in every second, until the air between the balls gives way.

**The model.** Each can with its ring and its wires is a capacitor ``C`` to
its surroundings; the reservoir, the jets and the room are at none. A drop
tearing off inside a ring at the voltage ``V`` takes the charge ``q = −c·V``
(``c`` the drop's coupling to the ring), the left jet's from the right can's
voltage and the right jet's from the left's. With ``n`` drops a second from
each jet, ``C·dV_L/dt = −n·c·V_R`` and ``C·dV_R/dt = −n·c·V_L``: two
first-order equations. Their difference ``U = V_L − V_R``, the voltage across
the gap, grows as ``e^{αt}`` with ``α = n·c/C``; their sum fades as
``e^{−αt}``, so the cans end up equal and opposite. When ``|U|`` reaches the
gap's breakdown voltage, air's breakdown field times the gap, a spark jumps:
it carries charge from one can to the other, which leaves the sum as it was,
and leaves ``U`` at :data:`REMAINDER_V`, its sign kept, to grow again. The
time between sparks is ``ln(V_b/V_r)/α``. Solved exactly over any step
(:func:`advance`): the page asks it frame by frame, as a hand changes the drop
rate or the gap.

**Where the energy comes from.** A drop carrying ``q`` into a can at ``V``
is pushed back by the can's field, and the fall pays ``q·V`` for it, which
the can keeps: the cans' energy ``C·(V_L² + V_R²)/2`` grows exactly by the
drops' ``n·(q_L·V_L + q_R·V_R)`` a second (:func:`drops_power_w`).

**What it leaves out.** The drops as drops: their charge arrives as a steady
current, where each pair of drops adds ``c/C`` (2 % here) to ``U`` at once,
which makes the growth some 1 % slower; the drops' repulsion of one another,
the jets fanning out, drops pulled onto the rings, and drops the cans push
away when the field takes most of their fall's energy (:attr:`stall_v`);
leakage through the air and the stands; the breakdown field's rise in narrow
gaps (in a few millimetres air holds somewhat more than 3 kV/mm) and its
dependence on the balls' shape and the air's humidity; the course of the
spark itself, whose remainder is assumed. The values are an illustrative
build: 50 drops a second from each jet, a coupling of 0.2 pF, cans of 10 pF,
drops of 0.05 g falling 30 cm, a gap of 5 mm.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Air's breakdown field, V/m: about 3 MV/m, 3 kV/mm (Wikipedia, "Electrical
#: breakdown"), the same between the balls however wide the gap.
BREAKDOWN_V_M = 3.0e6

#: The small imbalance the cans start from, V: the left can this far above its
#: surroundings, the right at none. Some stray charge always sits on one; which
#: can, and its sign, decide which way round the cans charge.
START_V = 1.0

#: What a spark leaves between the cans, V, its sign kept: assumed. The spark
#: goes out before the cans are even; how much it leaves depends on the
#: spark's own course, which the model does not follow. It enters the time
#: between sparks only through a logarithm: ten times less adds ``ln 10/α``.
REMAINDER_V = 100.0

#: The page's frame, s: the step a run takes, as the page does at 60 frames a
#: second. The steps are exact, so it changes nothing but where the samples lie.
FRAME_S = 1 / 60

#: The narrowest gap the engine takes, m: its breakdown voltage, 300 V, must
#: lie above what a spark leaves, or the sparks would never stop.
NARROWEST_GAP_M = 1e-4

#: The longest run the engine takes, s.
MAX_DURATION_S = 600.0


@dataclass(frozen=True)
class Dropper:
    #: Drops a second from each jet.
    drops_per_s: float = 50.0
    #: The spark gap between the two cans' balls.
    gap_m: float = 0.005
    #: The charge a drop tearing off inside its ring takes per volt on the
    #: ring, ``c``.
    coupling_f: float = 0.2e-12
    #: Each can's capacitance to its surroundings, with its ring and wires, ``C``.
    can_f: float = 10e-12
    #: A drop's mass: 0.05 g, a twentieth of a millilitre.
    drop_kg: float = 5e-5
    #: How far a drop falls, from where it tears off to the can.
    fall_m: float = 0.3

    def __post_init__(self) -> None:
        if not 0 < self.drops_per_s <= 1000:
            raise ValueError("a jet drips more than not at all and at most 1000 drops a second")
        if not NARROWEST_GAP_M <= self.gap_m <= 0.1:
            raise ValueError("the spark gap is between 0.1 mm and 10 cm wide")
        if not 0 < self.can_f <= 1e-9:
            raise ValueError("a can holds more than nothing and at most 1 nF")
        if not 0 < self.coupling_f <= self.can_f:
            raise ValueError("a drop takes more than nothing and at most its can's own capacitance per volt")
        if not 0 < self.drop_kg <= 1e-3:
            raise ValueError("a drop weighs more than nothing and at most a gram")
        if not 0 < self.fall_m <= 5:
            raise ValueError("a drop falls more than not at all and at most 5 m")


@dataclass(frozen=True)
class Cans:
    """Each can's voltage against its surroundings, where the reservoir is."""

    left_v: float
    right_v: float


def start() -> Cans:
    """The cans as the water starts: the stray volt on the left one."""
    return Cans(START_V, 0.0)


def growth_per_s(dropper: Dropper) -> float:
    """``α = n·c/C``, 1/s: the voltage between the cans grows by ``e`` in ``1/α``."""
    return dropper.drops_per_s * dropper.coupling_f / dropper.can_f


def breakdown_v(dropper: Dropper) -> float:
    """``V_b``: air's breakdown field over the gap, V."""
    return BREAKDOWN_V_M * dropper.gap_m


def between_v(cans: Cans) -> float:
    """``U = V_L − V_R``: the voltage across the gap, V."""
    return cans.left_v - cans.right_v


def drop_charges_c(dropper: Dropper, cans: Cans) -> tuple[float, float]:
    """``(q_L, q_R)``: what a drop of the left jet and one of the right take,
    C, each from the ring wired to the other can: ``−c·V_R`` and ``−c·V_L``."""
    return -dropper.coupling_f * cans.right_v, -dropper.coupling_f * cans.left_v


def energy_j(dropper: Dropper, cans: Cans) -> float:
    """``C·(V_L² + V_R²)/2``: what the two cans hold, J."""
    return dropper.can_f * (cans.left_v**2 + cans.right_v**2) / 2


def drops_power_w(dropper: Dropper, cans: Cans) -> float:
    """``n·(q_L·V_L + q_R·V_R)``: the work the falling drops do a second
    against the cans' field, each carrying its charge into its can's voltage,
    W; exactly what the cans' energy grows by."""
    q_left, q_right = drop_charges_c(dropper, cans)
    return dropper.drops_per_s * (q_left * cans.left_v + q_right * cans.right_v)


def to_spark_s(dropper: Dropper, cans: Cans) -> float | None:
    """How long until the next spark at this drop rate and gap, s: ``0`` if
    the voltage is already past the breakdown voltage (a gap just narrowed),
    ``None`` if the cans are exactly even and nothing grows."""
    between = between_v(cans)
    if between == 0.0:
        return None
    return max(0.0, math.log(breakdown_v(dropper) / abs(between)) / growth_per_s(dropper))


@dataclass(frozen=True)
class Spark:
    #: When it jumps, from the start of the step, s.
    at_s: float
    #: The voltage between the cans as it jumps, V, signed.
    peak_v: float


@dataclass(frozen=True)
class Step:
    cans: Cans
    #: The sparks in the step, in their order.
    sparks: tuple[Spark, ...]


def advance(dropper: Dropper, cans: Cans, dt_s: float) -> Step:
    """The cans ``dt_s`` later, exactly: the sum fades by ``e^{−α·dt}``, the
    difference grows by ``e^{α·dt}`` and, each time it reaches the breakdown
    voltage, a spark leaves :data:`REMAINDER_V` of it, its sign kept."""
    if not dt_s >= 0:
        raise ValueError("a step goes forwards in time")
    alpha = growth_per_s(dropper)
    top = breakdown_v(dropper)
    total = cans.left_v + cans.right_v
    between = between_v(cans)
    done = 0.0
    sparks: list[Spark] = []
    while between != 0.0:
        wait = max(0.0, math.log(top / abs(between)) / alpha)
        if done + wait > dt_s:
            break
        done += wait
        sparks.append(Spark(at_s=done, peak_v=between * math.exp(alpha * wait)))
        between = math.copysign(REMAINDER_V, between)
    between *= math.exp(alpha * (dt_s - done))
    total *= math.exp(-alpha * dt_s)
    return Step(Cans((total + between) / 2, (total - between) / 2), tuple(sparks))


@dataclass(frozen=True)
class DropperRun:
    #: The frames' times, the start's first, s.
    times_s: tuple[float, ...]
    left_v: tuple[float, ...]
    right_v: tuple[float, ...]
    #: Every spark: when, s, and the voltage it jumped at, V.
    sparks_s: tuple[float, ...]
    peaks_v: tuple[float, ...]


def run(dropper: Dropper, duration_s: float, step_s: float = FRAME_S, cans: Cans | None = None) -> DropperRun:
    """The cans from ``cans`` (the start's, unless given) stepped as the page
    steps them, ``step_s`` a frame, the last frame shortened to end on
    ``duration_s``."""
    if not 0 < step_s <= 1:
        raise ValueError("a frame lasts more than nothing and at most a second")
    if not 0 <= duration_s <= MAX_DURATION_S:
        raise ValueError("a run lasts at most ten minutes")
    state = start() if cans is None else cans
    times, left, right = [0.0], [state.left_v], [state.right_v]
    sparks: list[float] = []
    peaks: list[float] = []
    frames = math.ceil(duration_s / step_s - 1e-9)
    for k in range(frames):
        begin = k * step_s
        dt = min(step_s, duration_s - begin)
        step = advance(dropper, state, dt)
        for spark in step.sparks:
            sparks.append(begin + spark.at_s)
            peaks.append(spark.peak_v)
        state = step.cans
        times.append(begin + dt)
        left.append(state.left_v)
        right.append(state.right_v)
    return DropperRun(tuple(times), tuple(left), tuple(right), tuple(sparks), tuple(peaks))


@dataclass(frozen=True)
class DropperFigures:
    #: ``α = n·c/C``, 1/s.
    growth_per_s: float
    #: ``1/α``: the voltage grows by ``e`` in this time, s.
    e_fold_s: float
    #: ``V_b``, V.
    breakdown_v: float
    #: From the start's stray volt to the first spark, ``ln(V_b/V₀)/α``, s.
    first_spark_s: float
    #: From one spark to the next, ``ln(V_b/V_r)/α``, s.
    interval_s: float
    #: What a spark takes from the cans, ``C·(V_b² − V_r²)/4``, J.
    spark_j: float
    #: A drop's charge as the spark jumps, each can at ``±V_b/2``: ``c·V_b/2``, C.
    drop_charge_c: float
    #: The current a jet carries then, ``n·c·V_b/2``, A.
    current_a: float
    #: The share of a drop's fall energy, ``m·g·h``, its can's field takes then:
    #: ``c·(V_b/2)²/(m·g·h)``.
    field_share: float
    #: The voltage between the cans at which the field would take a drop's
    #: whole fall, ``2·√(m·g·h/c)``, V: there the drops no longer arrive.
    stall_v: float
    #: A drop's fall, ``√(2h/g)``, s.
    fall_s: float
    #: ``c/C``: what each pair of drops adds to the voltage between the cans.
    per_drop: float


def figures(dropper: Dropper) -> DropperFigures:
    alpha = growth_per_s(dropper)
    top = breakdown_v(dropper)
    half = top / 2
    fall_j = dropper.drop_kg * G * dropper.fall_m
    return DropperFigures(
        growth_per_s=alpha,
        e_fold_s=1 / alpha,
        breakdown_v=top,
        first_spark_s=math.log(top / START_V) / alpha,
        interval_s=math.log(top / REMAINDER_V) / alpha,
        spark_j=dropper.can_f * (top * top - REMAINDER_V * REMAINDER_V) / 4,
        drop_charge_c=dropper.coupling_f * half,
        current_a=dropper.drops_per_s * dropper.coupling_f * half,
        field_share=dropper.coupling_f * half * half / fall_j,
        stall_v=2 * math.sqrt(fall_j / dropper.coupling_f),
        fall_s=math.sqrt(2 * dropper.fall_m / G),
        per_drop=dropper.coupling_f / dropper.can_f,
    )
