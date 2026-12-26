"""The waves overtake their group (the page ``groupwave``): on deep water a crest runs
twice as fast as the group it stands in, is born at its back and dies at its front; on
ripples a few millimetres long it is the other way round.

**The waves** (:func:`_omega`). Small waves on deep, still water, pulled flat by their
weight and by the surface's tension: ``ω² = g·k + (σ/ρ)·k³`` (Wikipedia, "Capillary
wave", with the air's density left out). A crest runs at ``c = ω/k``, the group at
``c_g = dω/dk``, which is also ``c − λ·dc/dλ`` (Wikipedia, "Group velocity"). Where the
longer waves are the faster, the group lags behind its crests; where the shorter are, it
runs ahead of them; between the two lies one wavelength, 1.7 cm, at which both are alike.

**The group** (:func:`parts`, :func:`water`). Many waves of nearly the same length on top
of each other, weighted by a bell curve about the reader's wavelength, each running at its
own speed. Nothing is approximated about the speeds: the sum obeys the law above exactly.
The sum repeats after some nine group lengths, far outside every drawing. Such a group
spreads as it runs; it is narrowest in the middle of the run, the page's own choice, and
so is the bell shape. Its length is counted where its outline stands at a tenth of the
middle's height.

**The marked crest** (:func:`crest_m`) is a place of equal phase of that sum, followed by
fixed-point steps; when it leaves the group at the front, the next one at the back is marked.

**What it leaves out.** The water's friction, which wears short ripples down within a second or
two and long waves hardly at all; the ring's growing round (a stone sends its waves out in circles, and of
many lengths at once); the ground, wind, currents, dirt on the surface, and heights that
are not small.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Gravity, m/s².
G = 9.81
#: Clean water against air at 20 °C: its surface tension, N/m, and its density, kg/m³.
TENSION_N_M = 0.0728
DENSITY_KG_M3 = 998.0
#: How far the group runs while it is watched, in its own lengths.
PATH = 3.0
#: The group ends where its outline has fallen to this share of the height in its middle.
EDGE = 0.1
#: The sum's waves on either side of the middle one, and how many widths of the bell curve they reach.
SIDE_WAVES = 24
REACH = 4.0
#: Fixed-point steps to a crest; far more than the settings' ends need.
STEPS = 30
#: Below this difference of the two speeds, as a share, a crest keeps its place in the group.
ALIKE = 0.02

WAVE_CM = (0.2, 1000.0)
WAVES = (4, 8)


@dataclass(frozen=True)
class Setup:
    """The waves the page starts with: half a metre from crest to crest, five of them in the group."""

    #: λ: from crest to crest, cm.
    wave_cm: float = 50.0
    #: n: how many waves stand in the group.
    waves: int = 5

    def __post_init__(self) -> None:
        if not (math.isfinite(self.wave_cm) and WAVE_CM[0] <= self.wave_cm <= WAVE_CM[1]):
            raise ValueError(f"a wave is {WAVE_CM[0]:g} to {WAVE_CM[1]:g} cm long")
        if self.waves != int(self.waves) or not WAVES[0] <= self.waves <= WAVES[1]:
            raise ValueError(f"the group has {WAVES[0]} to {WAVES[1]} waves, a whole number")


@dataclass(frozen=True)
class GroupFigures:
    """The page's numbers for one setup."""

    #: c and c_g: how fast a crest and the group run, cm/s, and the first over the second.
    crest_cm_s: float
    group_cm_s: float
    ratio: float
    #: The group's length, m, and how long the group is watched, s.
    group_m: float
    run_s: float
    #: How many waves pass one place while the group goes by.
    passing: float
    #: How long a crest takes through a group that kept its length, s; None where it stays in its place.
    life_s: float | None
    #: Where crest and group run alike: that wavelength, cm, and the speed, cm/s, the slowest there is.
    alike_cm: float
    alike_cm_s: float


#: One wave of the sum: its weight, and its wavenumber and frequency less the middle one's, 1/m and 1/s.
Part = tuple[float, float, float]


def _omega(k: float) -> float:
    """``ω = √(g·k + (σ/ρ)·k³)``, 1/s."""
    return math.sqrt(G * k + TENSION_N_M / DENSITY_KG_M3 * k**3)


def _speeds(k: float) -> tuple[float, float]:
    """``c = ω/k`` and ``c_g = dω/dk = (g + 3·(σ/ρ)·k²)/(2ω)``, m/s."""
    omega = _omega(k)
    return omega / k, (G + 3 * TENSION_N_M / DENSITY_KG_M3 * k * k) / (2 * omega)


def _length_m(setup: Setup) -> float:
    return setup.waves * setup.wave_cm / 100


def _run_s(setup: Setup) -> float:
    return PATH * _length_m(setup) / _speeds(200 * math.pi / setup.wave_cm)[1]


def figures(setup: Setup) -> GroupFigures:
    """The page's numbers for ``setup``."""
    crest, group = _speeds(200 * math.pi / setup.wave_cm)
    ratio = crest / group
    slowest = math.sqrt(G * DENSITY_KG_M3 / TENSION_N_M)
    return GroupFigures(
        crest_cm_s=100 * crest,
        group_cm_s=100 * group,
        ratio=ratio,
        group_m=_length_m(setup),
        run_s=_run_s(setup),
        passing=setup.waves * ratio,
        life_s=None if abs(ratio - 1) < ALIKE else _length_m(setup) / abs(crest - group),
        alike_cm=200 * math.pi / slowest,
        alike_cm_s=100 * _speeds(slowest)[0],
    )


def parts(setup: Setup) -> tuple[Part, ...]:
    """The waves the group is the sum of; their weights add up to one."""
    k = 200 * math.pi / setup.wave_cm
    # The outline exp(−x²/2w²) falls to EDGE half a group's length from its middle.
    width = _length_m(setup) / (2 * math.sqrt(-2 * math.log(EDGE)))
    rows = []
    for j in range(-SIDE_WAVES, SIDE_WAVES + 1):
        away = REACH * j / SIDE_WAVES
        rows.append((math.exp(-away * away / 2), away / width, _omega(k + away / width) - _omega(k)))
    total = sum(weight for weight, _, _ in rows)
    return tuple((weight / total, d_k, d_omega) for weight, d_k, d_omega in rows)


def _outline(rows: tuple[Part, ...], x_m: float, t_s: float) -> tuple[float, float]:
    """The group's outline as a height, 0 to 1, and how far its waves are ahead of the middle one, rad."""
    along = across = 0.0
    for weight, d_k, d_omega in rows:
        turn = d_k * x_m - d_omega * t_s
        along += weight * math.cos(turn)
        across += weight * math.sin(turn)
    return math.hypot(along, across), math.atan2(across, along)


def water(setup: Setup, rows: tuple[Part, ...], x_m: float, now_s: float) -> tuple[float, float]:
    """The water at ``x_m`` and the group's outline there, ``now_s`` after the start, both as shares of the
    greatest height. The group's middle is at naught in the middle of the run."""
    t = now_s - _run_s(setup) / 2
    k = 200 * math.pi / setup.wave_cm
    height, ahead = _outline(rows, x_m, t)
    return height * math.cos(k * x_m - _omega(k) * t + ahead), height


def group_m(setup: Setup, now_s: float) -> float:
    """Where the group's middle is, m."""
    return _speeds(200 * math.pi / setup.wave_cm)[1] * (now_s - _run_s(setup) / 2)


def crest_m(setup: Setup, rows: tuple[Part, ...], now_s: float) -> float:
    """Where the marked crest is, m: the one in the group's middle at half the run, and before and after it the
    ones that stand in the group's back half when it leaves at the front."""
    if not math.isfinite(now_s):
        raise ValueError("the moment is a number")
    t = now_s - _run_s(setup) / 2
    k = 200 * math.pi / setup.wave_cm
    crest = _speeds(k)[0]
    lengths = (crest * t - group_m(setup, now_s)) / _length_m(setup)
    number = -setup.waves * math.floor(lengths + 0.5)
    plain = crest * t + number * setup.wave_cm / 100
    x = plain
    for _ in range(STEPS):
        x = plain - _outline(rows, x, t)[1] / k
    return x
