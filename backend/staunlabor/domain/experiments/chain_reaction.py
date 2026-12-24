"""The chain reaction on a leash: neutrons that split nuclei, whose neutrons split more,
and the few latecomers that leave a hand the time to steer it.

The exhibit (the page ``reactor``) is the core of a power reactor as one point: a set of
control rods decides how many neutrons follow on a thousand, and a lamp shows the power.
Principle only: nothing here says how a core is built, how large it is or of what.

**The chain.** Of ``k`` neutrons that follow on one, ``N_g = N₀·k^g`` after ``g``
generations (U.S. DOE Fundamentals Handbook, *Nuclear Physics and Reactor Theory*, vol. 2,
DOE-HDBK-1019/2-93, eq. 3-4), and the reactivity ``ρ = (k − 1)/k`` says how far that is
from an even chain (:func:`reactivity`). A generation lasts some ``10⁻⁴`` s in a reactor
with slowed neutrons (Wikipedia, "Nuclear chain reaction"; :data:`GENERATION_S`, the
order of magnitude taken as the number).

**The latecomers.** Nearly all neutrons leave at the split itself. Of uranium-235's,
``β`` = 0.65 % come from fragments that first have to decay, in six groups with half-lives
from 0.23 to 55.7 s (:data:`GROUPS`: Wikipedia, "Delayed neutron", its table after Lamarsh,
Keepin, and Glasstone and Sesonske). So at once only ``k·(1 − β)`` follow on one
(:func:`at_once`); below one, the chain has to wait.

**Point kinetics** (:func:`advance`). The power ``n`` and the waiting nuclei ``c_i``, both
in multiples of the start, where the chain is even::

    dn/dt   = ((ρ − β)·n + Σ β_i·c_i)/Λ
    dc_i/dt = λ_i·(n − c_i)

(Wikipedia, "Inhour equation", eqs. 5 and 6, written for six groups and with each ``c_i``
divided by its value at the start). Stepped by the classical Runge–Kutta method every
2 ms, about half the time of the fastest decay the page's rods can make, 3.7 ms.

**How fast in the end** (:func:`rate`). A lasting ``e^{st}`` solves both if ``s`` solves
the inhour equation ``ρ = s·Λ + Σ β_i·s/(s + λ_i)``; its largest root rules, positive for
``ρ > 0`` and never below ``−λ₁``. Found by halving. The first moment is another matter:
the power jumps by ``β/(β − ρ)`` within hundredths of a second (:func:`jump`).

**Without the latecomers** (:func:`bare_rate`) is a thought experiment: every neutron comes
at once, ``dn/dt = ρ·n/Λ``.

**The brake of warmth**. In a reactor laid out so ("under moderated"), a hotter core
lets fewer neutrons follow (DOE handbook, "Moderator Temperature Coefficient"). One term:
the warmth ``w`` runs after the power, ``dw/dt = (n − w)/τ``, and takes ``a·(w − 1)`` from
the reactivity, so the power goes to ``1 + ρ/a`` (:func:`settles`, derived). Both numbers
are **assumed**: ``a`` = 0.005 at the start's power, ``τ`` = 5 s (the handbook says only
that heat reaches the moderator in seconds).

**The ends.** The model stops at a thousand times the start's power, where a real core would
long have changed, and at a thousandth, where a real one lives on its neutron source.

**What it leaves out.** Where in the core things happen; chance, which rules while there
are only few neutrons; the neutron source; that a latecomer is slower and so counts a
little less or more (the effective ``β``); plutonium, with fewer latecomers; xenon; and the
heat of the fragments' decay, which goes on after the chain has ended (:data:`AFTERHEAT`).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

__all__ = [
    "AFTERHEAT",
    "AFTERHEAT_HOUR",
    "AWAY",
    "BETA",
    "BRAKE",
    "GENERATION_S",
    "GROUPS",
    "HIGHEST",
    "LOWEST",
    "OKLO_ON_MIN",
    "OKLO_REST_MIN",
    "OKLO_YEARS",
    "OUT",
    "PER_FISSION",
    "STEP_S",
    "WARM_S",
    "Chain",
    "ReactorFigures",
    "State",
    "advance",
    "at_once",
    "bare_rate",
    "even",
    "figures",
    "jump",
    "mean_delay_s",
    "prompt_next",
    "rate",
    "reactivity",
    "reactivity_for",
    "settles",
    "waiting_per_neutron",
]

#: Uranium-235's latecomers, group by group: how fast its nuclei decay, 1/s, and which
#: share of all neutrons they give (Wikipedia, "Delayed neutron").
GROUPS = (
    (0.0124, 0.000215),
    (0.0305, 0.001424),
    (0.111, 0.001274),
    (0.301, 0.002568),
    (1.14, 0.000748),
    (3.01, 0.000273),
)
#: β: the latecomers' share of all neutrons.
BETA = sum(share for _, share in GROUPS)
#: Λ: from one neutron to the next it brings about, s (the order of magnitude).
GENERATION_S = 1e-4
#: The neutrons a split uranium-235 nucleus sets free, on average.
PER_FISSION = 2.43

#: a and τ: what the warmth of the start's power takes from the reactivity, and how long
#: the core takes to warm, s (both assumed).
BRAKE = 0.005
WARM_S = 5.0

#: A step of the reckoning, s, and the powers at which the model stops.
STEP_S = 2e-3
AWAY = 1000.0
OUT = 1e-3

#: The rods' ends: the neutrons that follow on a thousand.
LOWEST = 980.0
HIGHEST = 1010.0

#: What a power reactor's fragments still give right after it is switched off, as a share
#: of the power before (from, to), and about what an hour later (DOE handbook, "Reactor
#: Operation Summary").
AFTERHEAT = (0.05, 0.06)
AFTERHEAT_HOUR = 0.01
#: The natural reactors of Oklo, Gabon: years ago (Wikipedia, "Natural nuclear fission
#: reactor"), minutes running and minutes at rest (Meshik, Hohenberg and Pravdivtseva 2004).
OKLO_YEARS = 1.7e9
OKLO_ON_MIN = 30
OKLO_REST_MIN = 150

MODES = ("late", "none", "warm")


@dataclass(frozen=True)
class Chain:
    #: How many neutrons follow on a thousand, as the rods stand: 1000·k.
    next_per_1000: float = 1000.0
    #: With the latecomers, without them (a thought experiment), or with them and the
    #: brake of warmth.
    mode: str = "late"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.next_per_1000) and LOWEST <= self.next_per_1000 <= HIGHEST):
            raise ValueError(f"the rods let {LOWEST:g} to {HIGHEST:g} neutrons follow on a thousand")
        if self.mode not in MODES:
            raise ValueError(f"a chain runs as one of {', '.join(MODES)}")


def reactivity(k: float) -> float:
    """``ρ = (k − 1)/k``: how far the chain is from an even one."""
    if not (math.isfinite(k) and k > 0):
        raise ValueError("a neutron has more than no neutrons to follow it")
    return (k - 1) / k


def at_once(k: float) -> float:
    """``k·(1 − β)``: the neutrons that follow on one without waiting."""
    return k * (1 - BETA)


def prompt_next() -> float:
    """``1/(1 − β)``: the ``k`` from which the chain runs on without the latecomers."""
    return 1 / (1 - BETA)


def mean_delay_s() -> float:
    """``Σ(β_i/λ_i)/β``: how late a latecomer is on average, s."""
    return sum(share / decay for decay, share in GROUPS) / BETA


def waiting_per_neutron() -> float:
    """``Σ β_i/(λ_i·Λ)``: the waiting nuclei on each free neutron while the chain is even."""
    return sum(share / decay for decay, share in GROUPS) / GENERATION_S


def reactivity_for(per_s: float, generation_s: float = GENERATION_S) -> float:
    """``ρ = s·Λ + Σ β_i·s/(s + λ_i)``: the reactivity at which the power in the end grows
    as ``e^{st}``, the inhour equation with ``s = 1/T``."""
    if not (math.isfinite(per_s) and per_s > -GROUPS[0][0]):
        raise ValueError("no chain dies out faster than its slowest latecomers")
    return per_s * generation_s + sum(share * per_s / (per_s + decay) for decay, share in GROUPS)


def rate(rho: float, generation_s: float = GENERATION_S) -> float:
    """``s``: how fast the power grows in the end, 1/s, by halving between the ends
    :func:`reactivity_for` can take."""
    if not (math.isfinite(rho) and -1 <= rho < 1 and generation_s > 0):
        raise ValueError("a reactivity lies between -1 and 1, and a generation takes time")
    if rho == 0:
        return 0.0
    low, high = (0.0, rho / generation_s) if rho > 0 else (-GROUPS[0][0], 0.0)
    for _ in range(100):
        middle = (low + high) / 2
        if middle in (low, high):
            break
        if reactivity_for(middle, generation_s) < rho:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def bare_rate(rho: float) -> float:
    """``ρ/Λ``: how fast it would grow if every neutron came at once, 1/s."""
    return rho / GENERATION_S


def jump(rho: float) -> float | None:
    """``β/(β − ρ)``: by how much an even chain's power jumps before the latecomers have
    noticed; ``None`` where the chain no longer waits for them."""
    return BETA / (BETA - rho) if rho < BETA else None


def settles(rho: float) -> float:
    """``1 + ρ/a``: where the brake of warmth lets the power come to rest; naught where
    even a cold core cannot keep the chain up."""
    return max(0.0, 1 + rho / BRAKE)


@dataclass(frozen=True)
class ReactorFigures:
    #: ρ, and of the neutrons that follow on a thousand those at once and those late.
    reactivity: float
    at_once: float
    late: float
    #: Whether the chain has to wait for the latecomers.
    waits: bool
    #: How long the power takes to double, or to halve where it falls, s: with the
    #: latecomers (in the end) and without them; None where it does neither.
    twofold_s: float | None
    bare_twofold_s: float | None
    #: The first jump, and where the brake of warmth brings the power to rest.
    jump: float | None
    settles: float


def figures(chain: Chain) -> ReactorFigures:
    """The page's numbers for the rods as they stand."""
    k = chain.next_per_1000 / 1000
    rho = reactivity(k)
    now = at_once(k)
    return ReactorFigures(
        reactivity=rho,
        at_once=1000 * now,
        late=1000 * k * BETA,
        waits=now < 1,
        twofold_s=None if rho == 0 else math.log(2) / abs(rate(rho)),
        bare_twofold_s=None if rho == 0 else math.log(2) / abs(bare_rate(rho)),
        jump=jump(rho),
        settles=settles(rho),
    )


@dataclass(frozen=True)
class State:
    """The core at one moment, everything in multiples of the start."""

    t_s: float
    #: n, the power, and w, the warmth that runs after it.
    power: float
    warmth: float
    #: c_i, the waiting nuclei of each group.
    waiting: tuple[float, ...]

    @property
    def ended(self) -> bool:
        """Whether the model has stopped, run away or gone out."""
        return not OUT < self.power < AWAY


def even() -> State:
    """The start: an even chain that has run for long."""
    return State(t_s=0.0, power=1.0, warmth=1.0, waiting=(1.0,) * len(GROUPS))


def _slopes(chain: Chain) -> Callable[[list[float]], list[float]]:
    """The right-hand sides, for ``[n, w, c₁ … c₆]``."""
    rho = reactivity(chain.next_per_1000 / 1000)
    late, brake = chain.mode != "none", BRAKE if chain.mode == "warm" else 0.0

    def slopes(y: list[float]) -> list[float]:
        n, w = y[0], y[1]
        now = rho - brake * (w - 1)
        out = [0.0, (n - w) / WARM_S]
        fed = 0.0
        for i, (decay, share) in enumerate(GROUPS):
            out.append(decay * (n - y[2 + i]))
            fed += share * y[2 + i]
        out[0] = ((now - BETA) * n + fed if late else now * n) / GENERATION_S
        return out

    return slopes


def advance(state: State, chain: Chain, steps: int) -> State:
    """``steps`` steps of :data:`STEP_S` on by the classical Runge–Kutta method, or as many
    as there are before the model stops."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= 1_000_000:
        raise ValueError("a run takes naught to a million whole steps")
    slopes, h = _slopes(chain), STEP_S
    y = [state.power, state.warmth, *state.waiting]
    done = 0
    while done < steps and OUT < y[0] < AWAY:
        k1 = slopes(y)
        k2 = slopes([v + h / 2 * d for v, d in zip(y, k1, strict=True)])
        k3 = slopes([v + h / 2 * d for v, d in zip(y, k2, strict=True)])
        k4 = slopes([v + h * d for v, d in zip(y, k3, strict=True)])
        y = [v + h / 6 * (a + 2 * b + 2 * c + d) for v, a, b, c, d in zip(y, k1, k2, k3, k4, strict=True)]
        done += 1
    return State(t_s=state.t_s + done * h, power=y[0], warmth=y[1], waiting=tuple(y[2:]))
