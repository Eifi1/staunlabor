"""Which thread snaps? (the page ``whichthread``): a ball on a thread, a second thread of the same kind below it, and a hand that pulls
at the lower one, evenly harder until one of the two gives way.

**The threads.** Without mass, straight springs up to the force ``F_b`` at which they snap (H. Shima, "Analytic expression for
pull-or-jerk experiment", arXiv:1408.6393: "each string is massless and obeys Hooke's law up to the failure at the maximum tension").
Both threads are Shima's own: a sewing thread (12 N, 170 N/m at 50 cm) or a fishing line (30 N, 120 N/m at 1 m). A thread twice as long
is half as stiff.

**The pull.** Shima moves the thread's lower end at a constant speed; here the pull itself grows evenly, ``F = F_b·t/τ``, as S. K. Baek
("Which part of a chain breaks", arXiv:1808.08668) and the papers he follows have it. The lower thread then carries exactly ``F``, and ``τ``
is how long the hand takes to the force that would snap it.

**The ball.** Displaced by ``x`` from where it hangs, ``m·x'' = F − k·x``: from rest,
``k·x = F_b/τ·(t − sin(ωt)/ω)`` with ``ω = √(k/m)``. The upper thread carries ``m·g + k·x``: the weight all the time, the pull only as
far as the ball has given way to it. That is Baek's equation (1) with the weight added.

**Which one.** ``k·x`` never falls, so the lower thread snaps first exactly if the upper one still carries less than ``F_b`` at ``τ``:
``sin(u)/u > m·g/F_b`` with ``u = ωτ``. That holds from ``u = 0`` up to some ``u`` below ``π`` (:attr:`ThreadFigures.border_s`), and for
a ball light enough again in narrow windows between ``2πn`` and ``(2n + 1)π``: what Shima finds as many branches in his diagram and
Baek calls "anomalous" breaking. The border is longest where ``u·sin u`` is largest, ``tan u = −u``: a ball of 0.44 times what the
thread holds, and ``τ = 1.35·√(d/g)``, ``d`` how far the thread stretches until it snaps.

**What it leaves out.** Friction in the thread, which would calm the swinging; the wave that runs through a thread, and its mass; a thread
that gives more, or less, as it is stretched, or holds more in a jerk; the scatter from one thread to the next; a hand that does not pull
evenly. What happens after the snap is not computed. Whether anyone has seen the narrow windows was not found.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: What a thread holds, N, and its spring constant times its length, N: 170 N/m at 0.5 m, 120 N/m at 1 m.
THREADS: dict[str, tuple[float, float]] = {"sewing": (12.0, 85.0), "fishing": (30.0, 120.0)}


@dataclass(frozen=True)
class Pull:
    thread: Literal["sewing", "fishing"] = "sewing"
    #: How long the hand takes to the force that snaps the lower thread.
    pull_s: float = 1.0
    mass_kg: float = 0.5
    #: Each thread's length.
    length_m: float = 0.5

    def __post_init__(self) -> None:
        if self.thread not in THREADS:
            raise ValueError("the thread is for sewing or for fishing")
        if not (math.isfinite(self.pull_s) and 0.01 <= self.pull_s <= 3):
            raise ValueError("the pull takes 0.01 to 3 s")
        if not (math.isfinite(self.mass_kg) and 0.05 <= self.mass_kg <= 1.2):
            raise ValueError("the ball weighs 0.05 to 1.2 kg")
        if not (math.isfinite(self.length_m) and 0.1 <= self.length_m <= 1):
            raise ValueError("a thread is 0.1 to 1 m long")


@dataclass(frozen=True)
class ThreadFigures:
    strength_n: float
    weight_n: float
    stiffness_n_m: float
    #: The ball's own swing on the upper thread.
    swing_s: float
    breaks: Literal["upper", "lower"]
    #: When one snaps, and what each carries then.
    break_s: float
    upper_break_n: float
    lower_break_n: float
    #: Every pull shorter than this snaps the lower thread.
    border_s: float
    #: Longer pulls that snap it again, from and to.
    windows_s: tuple[tuple[float, float], ...]
    #: The mass with the longest border, and that border.
    best_mass_kg: float
    best_border_s: float
    #: This moment: the time, both threads' forces and how far the ball has moved.
    time_s: float
    upper_n: float
    lower_n: float
    ball_m: float


def _root(rising: Callable[[float], float], low: float, high: float) -> float:
    """Where ``rising`` passes naught, halved to the last bit that counts."""
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (low, middle) if rising(middle) > 0 else (middle, high)
    return (low + high) / 2


def _windows(share: float) -> list[tuple[float, float]]:
    """The ranges of ``u`` with ``sin(u)/u > share``, the first from naught."""
    found = [(0.0, _root(lambda u: share * u - math.sin(u), 1e-9, math.pi))]
    turn = 1
    while True:
        start = 2 * math.pi * turn
        # sin(u)/u is largest where tan u = u.
        top = _root(lambda u: math.sin(u) - u * math.cos(u), start, start + math.pi / 2)
        if math.sin(top) <= share * top:
            return found
        opens = _root(lambda u: math.sin(u) - share * u, start, top)
        found.append((opens, _root(lambda u: share * u - math.sin(u), top, start + math.pi)))
        turn += 1


def figures(pull: Pull, share: float) -> ThreadFigures:
    """The page's numbers when ``share`` of the time until the snap is over."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("the moment lies between the pull's start and the snap")
    strength, times_length = THREADS[pull.thread]
    weight, stiffness = pull.mass_kg * G, times_length / pull.length_m
    omega = math.sqrt(stiffness / pull.mass_kg)
    rate = strength / pull.pull_s

    def moved(t: float) -> float:
        """How far the ball has moved, times the stiffness."""
        return rate * (t - math.sin(omega * t) / omega)

    lower = weight + moved(pull.pull_s) < strength
    snap = pull.pull_s if lower else _root(lambda t: weight + moved(t) - strength, 0.0, pull.pull_s)
    first, *others = [(a / omega, b / omega) for a, b in _windows(weight / strength)]
    best = _root(lambda u: -math.sin(u) - u * math.cos(u), math.pi / 2, math.pi)
    now = share * snap
    return ThreadFigures(
        strength_n=strength,
        weight_n=weight,
        stiffness_n_m=stiffness,
        swing_s=2 * math.pi / omega,
        breaks="lower" if lower else "upper",
        break_s=snap,
        upper_break_n=weight + moved(snap),
        lower_break_n=rate * snap,
        border_s=first[1],
        windows_s=tuple(others),
        best_mass_kg=strength * math.sin(best) / (best * G),
        best_border_s=math.sqrt(best * math.sin(best) * strength / (stiffness * G)),
        time_s=now,
        upper_n=weight + moved(now),
        lower_n=rate * now,
        ball_m=moved(now) / stiffness,
    )
