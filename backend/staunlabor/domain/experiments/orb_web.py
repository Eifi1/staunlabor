"""The web that swallows an impact (the page ``spidersilk``): an insect flies into an orb web and the radial thread it strikes stretches until
it stands still, or tears.

**The thread.** A radial, held at the hub and at the frame, is struck in its middle at right angles. Pulled ``y`` out of the web it is
longer by ``√(1 + (y/a)²)``, ``a`` half its length, and is stretched by ``ε``. Its stress is that of the garden spider's dragline as Cranford,
Tarakanova, Pugno and Buehler fitted it to published tensile tests (Nature 482, 2012, supplement, equation S4 and table S2, "empirically
parameterized dragline"): stiff to a yield point at 2 %, then soft and stiffening, then steep up to the break at 27 % and 1200 MPa.

**The stop.** The insect stands still where the work done on the threads equals its energy: ``½·m·v² = n·V·w(ε)``, ``w`` the area under the
curve and ``V`` a thread's volume. If the area up to the break is not enough, the struck threads tear and the insect flies on with the rest.

**The way back.** Silk does not give back all it was given; the share it keeps as heat is its damping capacity (Sensenig, Lorentz, Kelly and
Blackledge, J. R. Soc. Interface 9, 2012: "as high as 70 per cent", 0.5 in their reckoning for all webs; rubber "less than 5 per cent"). Here
the pull on the way back is ``1 − H`` times the pull on the way out at the same stretch, so each pull costs just the share ``H`` and the glue
swings the insect through to the other side for the next one.

**The numbers' sources.** The length of a radial, 18.3 cm, and its pretension, 0.33 mN, are those of *Argiope radon*'s large webs (Harmer,
Clausen, Wroe and Madin, Sci. Rep. 5, 14121, 2015), as are the insects: 91.2 mg on average, and 2 m/s in their simulated impacts. The
thread's thickness, 3.93 µm, is Cranford's. So the web is put together from two spiders, and is no one's in particular.

**What it leaves out:** the capture spiral and the air, which "rarely contribute more than 30 per cent and 10 per cent" (Sensenig); the
neighbouring radials, the give of the frame and the hub; that silk pulled once past its yield point does not return to its old length and curve; the
insect's weight and its struggling; the glue's strength, which here always holds.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

G = 9.80665
#: The dragline's curve: its slopes, MPa, the exponent, and the stretch at the yield point, at the last bend and at the break.
FIRST_MPA = 10_000.0
MIDDLE_MPA = 1_000.0
LAST_MPA = 2_087.4
EXPONENT = 43.1
YIELD = 0.02
BEND = 0.17
BREAK = 0.27
#: A radial from the hub to the frame, m, and how much it is stretched before anything strikes it: 0.33 mN on 3.93 µm.
LENGTH_M = 0.183
TAUT = 0.33e-3 / (math.pi / 4 * 3.93e-6**2) / 1e6 / FIRST_MPA
#: The insect counts as caught when this share of its energy is left.
LEFT = 0.01
#: The pieces a pull is timed in.
PIECES = 48
#: After a tear the page follows the insect this far, m, and no longer than this, s.
ON_M = 0.04
ON_S = 0.05

BOUNDS = (
    ("mass_mg", 5.0, 750.0),
    ("speed_m_s", 0.5, 4.0),
    ("threads", 1, 4),
    ("diameter_um", 1.0, 6.0),
    ("loss_pct", 5.0, 70.0),
)


@dataclass(frozen=True)
class Setup:
    """The insect's mass, mg, and speed, m/s; the radials it strikes; their thickness, µm; the share of the work the silk turns to heat, %."""

    mass_mg: float = 91.0
    speed_m_s: float = 2.0
    threads: int = 1
    diameter_um: float = 3.93
    loss_pct: float = 50.0

    def __post_init__(self) -> None:
        for name, low, high in BOUNDS:
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if self.threads != int(self.threads):
            raise ValueError("threads must be a whole number")


@dataclass(frozen=True)
class Pull:
    """One pull of the threads, out and back: when it begins, the energy it begins with, how far out it goes, and the time from its
    beginning at each of ``PIECES + 1`` places ``reach·sin φ`` on the way out."""

    start_s: float
    energy_j: float
    reach_m: float
    times_s: tuple[float, ...]


@dataclass(frozen=True)
class Flight:
    """The whole catch: its pulls, whether the threads tore in the first, and when it is over."""

    setup: Setup
    pulls: tuple[Pull, ...]
    torn: bool
    end_s: float


@dataclass(frozen=True)
class Figures:
    """What the page shows. ``capacity_uj``: what the struck threads take before they break; ``needed``: threads that would hold; ``reach_m``
    and ``stop_s``: how far out and how long until the insect stands still or the threads tear; ``after_m_s``: its speed as it comes back
    through the web, or as it flies on; ``pulls``: until a hundredth of the energy is left."""

    energy_uj: float
    capacity_uj: float
    needed: int
    holds: bool
    strain_pct: float
    reach_m: float
    stop_s: float
    force_mn: float
    weights: float
    heat_uj: float
    after_m_s: float
    pulls: int


@dataclass(frozen=True)
class Moment:
    """A moment of the catch: how far the insect is out of the web, m, its speed, m/s, the threads' stretch, %, where the energy is, µJ,
    and whether the threads are on their way back or torn."""

    offset_m: float
    speed_m_s: float
    strain_pct: float
    motion_uj: float
    stretch_uj: float
    heat_uj: float
    back: bool
    torn: bool


_AT_YIELD = FIRST_MPA * YIELD - 1
_AT_BEND = math.exp(EXPONENT * (BEND - YIELD)) + MIDDLE_MPA * (BEND - YIELD) + _AT_YIELD


def stress_mpa(strain: float) -> float:
    """The dragline's stress on the way out, up to its break."""
    if strain < YIELD:
        return FIRST_MPA * strain
    if strain < BEND:
        return math.exp(EXPONENT * (strain - YIELD)) + MIDDLE_MPA * (strain - YIELD) + _AT_YIELD
    return LAST_MPA * (strain - BEND) + _AT_BEND


def work_mj_m3(strain: float) -> float:
    """The area under the curve up to ``strain``: the work it takes to stretch a cubic metre of silk so far, MJ."""
    first = min(strain, YIELD)
    middle = max(0.0, min(strain, BEND) - YIELD)
    last = max(0.0, strain - BEND)
    work = FIRST_MPA * first**2 / 2
    work += math.expm1(EXPONENT * middle) / EXPONENT + MIDDLE_MPA * middle**2 / 2 + _AT_YIELD * middle
    return work + LAST_MPA * last**2 / 2 + _AT_BEND * last


def _strain(offset_m: float) -> float:
    return (1 + TAUT) * math.hypot(1.0, 2 * offset_m / LENGTH_M) - 1


def _offset_m(strain: float) -> float:
    return LENGTH_M / 2 * math.sqrt(max(0.0, ((1 + strain) / (1 + TAUT)) ** 2 - 1))


def _area_m2(s: Setup) -> float:
    return s.threads * math.pi / 4 * (s.diameter_um * 1e-6) ** 2


def _stored_j(s: Setup, strain: float) -> float:
    """The work done on the struck threads from the taut web on; their silk is that of the length they would have slack."""
    return 1e6 * _area_m2(s) * LENGTH_M / (1 + TAUT) * (work_mj_m3(strain) - work_mj_m3(TAUT))


def _farthest(s: Setup, energy_j: float) -> float:
    """The stretch at which the threads have taken up ``energy_j``, halved down to: the work grows with the stretch."""
    low, high = TAUT, BREAK
    for _ in range(60):
        middle = (low + high) / 2
        if _stored_j(s, middle) < energy_j:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _times(s: Setup, energy_j: float, reach_m: float) -> tuple[float, ...]:
    """When the insect is at ``reach·sin φ`` on its way out: ``dt = dy/v``, with ``v`` from the energy in the middle of each piece."""
    times = [0.0]
    step = math.pi / 2 / PIECES
    for i in range(PIECES):
        phase = (i + 0.5) * step
        left = energy_j - _stored_j(s, _strain(reach_m * math.sin(phase)))
        times.append(times[-1] + reach_m * math.cos(phase) * step / math.sqrt(2 * left / (s.mass_mg * 1e-6)))
    return tuple(times)


def flight(s: Setup) -> Flight:
    """The catch from the touch on, pull by pull."""
    energy = s.mass_mg * 1e-6 * s.speed_m_s**2 / 2
    spare = energy - _stored_j(s, BREAK)
    if spare > 0:
        reach = _offset_m(BREAK)
        times = _times(s, energy, reach)
        on = math.sqrt(2 * spare / (s.mass_mg * 1e-6))
        return Flight(s, (Pull(0.0, energy, reach, times),), True, times[-1] + min(ON_S, ON_M / on))
    kept = 1 - s.loss_pct / 100
    pulls: list[Pull] = []
    start, left = 0.0, energy
    while left > LEFT * energy:
        reach = _offset_m(_farthest(s, left))
        times = _times(s, left, reach)
        pulls.append(Pull(start, left, reach, times))
        start += times[-1] * (1 + 1 / math.sqrt(kept))
        left *= kept
    return Flight(s, tuple(pulls), False, start)


def _torn(f: Flight, since_s: float) -> Moment:
    """The insect past the torn threads, ``since_s`` after the tear: what they had taken up is lost to it."""
    s, pull = f.setup, f.pulls[0]
    taken = _stored_j(s, BREAK)
    spare = pull.energy_j - taken
    speed = math.sqrt(2 * spare / (s.mass_mg * 1e-6))
    offset = pull.reach_m + speed * since_s
    return Moment(offset, speed, 0.0, 1e6 * spare, 0.0, 1e6 * taken, back=False, torn=True)


def moment(f: Flight, t_s: float) -> Moment:
    """The catch ``t_s`` after the touch; before it (below naught) the insect flies up to the web, after its end it hangs still."""
    if math.isnan(t_s):
        raise ValueError("t_s must be a number")
    s, mass = f.setup, f.setup.mass_mg * 1e-6
    energy = f.pulls[0].energy_j
    if t_s < 0:
        return Moment(s.speed_m_s * t_s, s.speed_m_s, 100 * TAUT, 1e6 * energy, 0.0, 0.0, back=False, torn=False)
    if f.torn and t_s >= f.pulls[0].times_s[-1]:
        return _torn(f, t_s - f.pulls[0].times_s[-1])
    if t_s >= f.end_s:
        return Moment(0.0, 0.0, 100 * TAUT, 0.0, 0.0, 1e6 * energy, back=False, torn=False)
    nth = bisect_right([p.start_s for p in f.pulls], t_s) - 1
    pull = f.pulls[nth]
    kept = 1 - s.loss_pct / 100
    since, out = t_s - pull.start_s, pull.times_s[-1]
    back = since > out
    # On the way back every place is passed as on the way out, only slower: the pull is weaker by the share kept.
    at = max(0.0, out - (since - out) * math.sqrt(kept)) if back else since
    piece = min(bisect_right(pull.times_s, at) - 1, PIECES - 1)
    share = (at - pull.times_s[piece]) / (pull.times_s[piece + 1] - pull.times_s[piece])
    offset = pull.reach_m * math.sin((piece + share) * math.pi / 2 / PIECES)
    strain = _strain(offset)
    stored = min(pull.energy_j, _stored_j(s, strain))
    motion = (pull.energy_j - stored) * (kept if back else 1.0)
    side = -1.0 if nth % 2 else 1.0
    return Moment(
        offset_m=side * offset,
        speed_m_s=math.sqrt(2 * motion / mass),
        strain_pct=100 * strain,
        motion_uj=1e6 * motion,
        stretch_uj=1e6 * stored,
        heat_uj=1e6 * max(0.0, energy - stored - motion),
        back=back,
        torn=False,
    )


def figures(f: Flight) -> Figures:
    """The page's numbers for a catch."""
    s, first = f.setup, f.pulls[0]
    capacity = _stored_j(s, BREAK)
    strain = _strain(first.reach_m)
    # Two halves of each thread pull the insect back, each with its slant's share.
    force = 2 * _area_m2(s) * 1e6 * stress_mpa(strain) * first.reach_m / math.hypot(first.reach_m, LENGTH_M / 2)
    after = first.energy_j - capacity if f.torn else first.energy_j * (1 - s.loss_pct / 100)
    return Figures(
        energy_uj=1e6 * first.energy_j,
        capacity_uj=1e6 * capacity,
        needed=math.ceil(first.energy_j / (capacity / s.threads)),
        holds=not f.torn,
        strain_pct=100 * strain,
        reach_m=first.reach_m,
        stop_s=first.times_s[-1],
        force_mn=1e3 * force,
        weights=force / (s.mass_mg * 1e-6 * G),
        heat_uj=1e6 * (capacity if f.torn else first.energy_j * s.loss_pct / 100),
        after_m_s=math.sqrt(2 * after / (s.mass_mg * 1e-6)),
        pulls=len(f.pulls),
    )
