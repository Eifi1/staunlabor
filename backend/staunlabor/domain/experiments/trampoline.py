"""Higher with every jump (the page ``trampoline``): a body on a mat that pushes like a spring, legs that stretch once in every
contact, and a share of the energy lost each time.

**The mat.** Taken as a spring without mass, ``F = k·z`` downwards from its rest, and only ever pushing: the model of A.-M. Pendrill
and D. Eager ("Free fall and harmonic oscillations – analysing trampoline jumps", Physics Education 50 (2015) 64). On it the
body swings with ``ω = √(k/m)`` about the depth ``z₀ = m·g/k`` where it would stand; off it, it falls freely. ``k`` is the
5.69 kN/m that J. Qian and others (Journal of Human Kinetics 73 (2020) 59, doi 10.2478/hukin-2019-0127) got from weights of 20 to 260 kg laid
on a competition trampoline's middle. Their own first fit stiffens, ``F = 3.65·z + 1.97·z² + 4.76·z³`` kN, and they call the straight
spring a simplification. 260 kg press the mat some 46 cm deep; the page carries the straight spring on to 1 m, more than twice as far, where
the curve, carried on as well, would push almost twice as hard (10.5 kN against 5.7 in the last jump).

**The legs.** Without mass, ``s`` shorter while the body falls. At one moment of the contact they stretch by ``s`` in no time: the body
keeps its height and its speed, the mat goes ``s`` deeper, and the legs have done ``W = k·s·(z + s/2)``, the mat's push times the
stretch. Over the body's weight that is ``s·(N + N_s/2)`` of height, ``N = k·z/(m·g)`` the push in body weights: at the deepest point, where
``N`` is largest, the same stretch lifts most. Pendrill and Eager say it in words: "the users can add energy to the system, by raising
the centre of mass when the forces are largest, e.g. by stretching the legs or swinging the arms". In the air the legs are drawn up
again, which costs nothing here because they have no mass.

**The loss.** A share of the energy of motion goes as the mat lets go of the feet, so the next jump is ``(1 − loss)·(h + lift)`` high. The
15 % are near what H. P. Jaques (MPhil thesis, Loughborough University, 2008, table 5.2) measured with a body of 14.7 kg dropped on a competition
trampoline, −3.99 to 3.691 m/s and −6.25 to 5.662 m/s, 14 and 18 %; for a person the share is assumed. As the lift grows with the root of the
height and the loss with the height itself, there is a height where the two are equal (:func:`level_m`).

**Heights** are the body's above where it is when it stands with straight legs on the mat at rest.

**What it leaves out.** The mat gets stiffer the deeper it goes (Qian's curve above; Jaques: the force on the whole suspension, its own
mass included, is 11707·z² + 1094.6·z newtons at the deepest point); so this one is too soft deep down. The mass of the mat and its springs, whose
swinging takes part of the loss. The time the legs need and how strong they are: a real push is spread over the contact. The arms. The
air. Somersaults. Where the mat would go deeper than :data:`FRAME_M`, it would touch the floor: the row of jumps ends there.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The mat's spring constant, N/m, measured with weights at the middle of a competition trampoline.
MAT_N_M = 5690.0
#: How far such a mat is above the floor, m.
FRAME_M = 1.15
#: The most jumps in a row.
JUMPS = 20


@dataclass(frozen=True)
class Jumper:
    mass_kg: float = 60.0
    #: s: how much the legs stretch in every contact.
    stretch_m: float = 0.07
    #: When, as a share of the contact without a stretch: 0 at touchdown, 0.5 at the deepest point, 1 as the mat lets go.
    moment: float = 0.5
    #: The share of the energy of motion lost in every bounce.
    loss: float = 0.15
    #: The height the first fall starts from.
    first_m: float = 0.3

    def __post_init__(self) -> None:
        if not (math.isfinite(self.mass_kg) and 40 <= self.mass_kg <= 110):
            raise ValueError("the jumper weighs 40 to 110 kg")
        if not (math.isfinite(self.stretch_m) and 0 <= self.stretch_m <= 0.2):
            raise ValueError("the legs stretch by naught to 0.2 m")
        if not (math.isfinite(self.moment) and 0 <= self.moment <= 1):
            raise ValueError("the legs stretch between touchdown and the mat's letting go")
        if not (math.isfinite(self.loss) and 0 <= self.loss <= 0.5):
            raise ValueError("a bounce loses naught to half of the energy")
        if not (math.isfinite(self.first_m) and 0.05 <= self.first_m <= 5):
            raise ValueError("the first fall starts 0.05 to 5 m up")


@dataclass(frozen=True)
class Jump:
    """One jump: from the highest point through the mat to the next highest point."""

    from_m: float
    #: The speed at touchdown, and as the mat lets go, after the loss.
    touch_ms: float
    leave_ms: float
    #: z and N as the legs begin to stretch, and what the stretch does.
    push_depth_m: float
    push_weights: float
    work_j: float
    lift_m: float
    lost_m: float
    next_m: float
    #: The deepest the mat goes, how long after touchdown, and its push there in body weights.
    lowest_m: float
    lowest_s: float
    peak: float
    #: The fall, the time on the mat until the legs stretch and after it, the rise.
    fall_s: float
    before_s: float
    after_s: float
    rise_s: float


@dataclass(frozen=True)
class TrampolineFigures:
    #: The highest points, the first fall's first.
    heights_m: tuple[float, ...]
    #: Where gain and loss are equal; None without a loss.
    level_m: float | None
    #: Which jump it is, from 1, and its numbers.
    number: int
    jump: Jump
    #: Whether this jump's mat would touch the floor.
    floor: bool
    #: This moment: the body's height, how much the legs are bent, the mat's depth and its push in body weights.
    body_m: float
    bent_m: float
    mat_m: float
    push: float


def _rest_m(jumper: Jumper) -> float:
    """``z₀ = m·g/k``: how deep the mat is under a standing jumper."""
    return jumper.mass_kg * G / MAT_N_M


def _omega(jumper: Jumper) -> float:
    return math.sqrt(MAT_N_M / jumper.mass_kg)


def _swing(jumper: Jumper, depth: float, down_ms: float, t: float) -> tuple[float, float]:
    """The mat's depth and the speed downwards ``t`` after they were ``depth`` and ``down_ms``."""
    rest, omega = _rest_m(jumper), _omega(jumper)
    c, s = math.cos(omega * t), math.sin(omega * t)
    return rest + (depth - rest) * c + down_ms / omega * s, down_ms * c - omega * (depth - rest) * s


def one_jump(jumper: Jumper, from_m: float) -> Jump:
    """The jump that begins ``from_m`` up."""
    rest, omega, s = _rest_m(jumper), _omega(jumper), jumper.stretch_m
    touch = math.sqrt(2 * G * (from_m + s))
    ahead = math.atan2(rest, touch / omega)
    before = jumper.moment * (math.pi + 2 * ahead) / omega
    depth, down = _swing(jumper, 0.0, touch, before)
    depth = max(0.0, depth)
    # The stretch: the mat s deeper, the body's height and speed as they were.
    reach, phase = math.hypot(depth + s - rest, down / omega), math.atan2(down / omega, depth + s - rest)
    after = max(0.0, (phase + math.acos(max(-1.0, -rest / reach))) / omega)
    if down >= 0:
        lowest, lowest_s = rest + reach, before + phase / omega
    else:
        lowest = max(rest + math.hypot(rest, touch / omega), depth + s)
        lowest_s = (math.pi / 2 + ahead) / omega
    lift = s * (depth + s / 2) / rest
    lost = jumper.loss * (from_m + lift)
    high = from_m + lift - lost
    return Jump(
        from_m=from_m,
        touch_ms=touch,
        leave_ms=math.sqrt(2 * G * high),
        push_depth_m=depth,
        push_weights=depth / rest,
        work_j=MAT_N_M * s * (depth + s / 2),
        lift_m=lift,
        lost_m=lost,
        next_m=high,
        lowest_m=lowest,
        lowest_s=lowest_s,
        peak=lowest / rest,
        fall_s=touch / G,
        before_s=before,
        after_s=after,
        rise_s=math.sqrt(2 * high / G),
    )


def level_m(jumper: Jumper) -> float | None:
    """The height a jump gives back exactly, halved out of the jump itself; ``None`` where nothing is lost."""
    if jumper.loss == 0:
        return None

    def grows(height: float) -> bool:
        return one_jump(jumper, height).next_m > height

    low, high = 0.0, 1.0
    while grows(high):
        low, high = high, 2 * high
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if grows(middle) else (low, middle)
    return (low + high) / 2


def _row(jumper: Jumper) -> list[Jump]:
    """Up to :data:`JUMPS` jumps in a row, the last the first whose mat would touch the floor."""
    jumps = [one_jump(jumper, jumper.first_m)]
    while len(jumps) < JUMPS and jumps[-1].lowest_m <= FRAME_M:
        jumps.append(one_jump(jumper, jumps[-1].next_m))
    return jumps


def _moment(jumper: Jumper, jump: Jump, share: float) -> tuple[float, float, float]:
    """The body's height, the legs' bend and the mat's depth when ``share`` of the jump's time is over."""
    s = jumper.stretch_m
    on_mat = jump.before_s + jump.after_s
    t = share * (jump.fall_s + on_mat + jump.rise_s)
    if t <= jump.fall_s:
        return jump.from_m - G * t * t / 2, s, 0.0
    t -= jump.fall_s
    if t < jump.before_s:
        depth = max(0.0, _swing(jumper, 0.0, jump.touch_ms, t)[0])
        return -s - depth, s, depth
    if t < on_mat:
        down = _swing(jumper, 0.0, jump.touch_ms, jump.before_s)[1]
        depth = max(0.0, _swing(jumper, jump.push_depth_m + s, down, t - jump.before_s)[0])
        return -depth, 0.0, depth
    left = max(0.0, jump.rise_s - (t - on_mat))
    # The legs are drawn up evenly on the way up.
    return jump.next_m - G * left * left / 2, s * (1 - left / jump.rise_s), 0.0


def figures(jumper: Jumper, at: float) -> TrampolineFigures:
    """The page's numbers ``at`` jumps after the first highest point; within a jump by its time."""
    jumps = _row(jumper)
    if not (math.isfinite(at) and 0 <= at <= len(jumps)):
        raise ValueError("the moment lies between the first highest point and the last")
    index = min(int(at), len(jumps) - 1)
    jump = jumps[index]
    body, bent, mat = _moment(jumper, jump, at - index)
    return TrampolineFigures(
        heights_m=(jumper.first_m, *(j.next_m for j in jumps)),
        level_m=level_m(jumper),
        number=index + 1,
        jump=jump,
        floor=jump.lowest_m > FRAME_M,
        body_m=body,
        bent_m=bent,
        mat_m=mat,
        push=mat / _rest_m(jumper),
    )
