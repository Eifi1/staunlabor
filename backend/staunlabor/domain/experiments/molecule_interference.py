"""A football that is a wave (the page ``buckywave``): balls of sixty carbon atoms sent one at a time through a grating, each making one
dot on a film, and the stripes the dots add up to; then heavier things, whose stripes close in until the beam's own width hides them.

**The setup** is Vienna's, put together from what its builders say of it: an oven at 900 K, two slits of 7 and 5 µm, 1.13 m apart, that
make the beam narrow, and 1.2 m behind the second a place where molecules are found to within 6 µm (Nairz, Brezger, Arndt, Zeilinger
2001; theirs was a grating of light). **The film is the page's**: they had none, but moved a focused laser across the beam and counted
the molecules it ionised; 6 µm is that detector's width, taken here for how finely the film is read. Single dots on a plate are
Juffmann's and others' of 2012, with dye molecules. Then a grating of silicon nitride with a slit every 100 nm (Arndt and others
1999). Its slits are 50 nm wide as cut (Juffmann and others 2012) and act as if 15 nm narrower, because their walls attract what flies past (Nairz, Arndt, Zeilinger 2001):
35 nm here, for everything that flies.

**The wave** (:func:`wavelength_pm`). ``λ = h/(m·v)``, de Broglie's. Nothing here comes near the speed of light.

**The stripes** (:func:`chances`). A grating sends a wave on to ``x_n = n·λL/d`` only, ``n = 0, ±1, ±2 …``, with the share
``sinc²(n·a/d)`` that a slit's width ``a`` leaves for each. Every stripe is as wide as the beam (:func:`beam_sigma_um`), taken as a bell
curve with the variance of the two slits' shadows and of the reading. The speeds are a bell curve too, ``spread`` wide at half
its height, cut at three times its standard deviation: each speed has its own wavelength, so stripe ``n`` is smeared ``n``
times as much as the first.

**What can be seen** (:func:`contrast`). The stripe against the darkest place before it, ``(P − p)/(P + p)``: 1 for a gap that is black, 0
for none.

**The dots** (:func:`land`). A place drawn from the chances and a height that means nothing, two chance numbers of Mulberry32 each: nothing
passes from one ball to the next.

**What it leaves out.** The fall: 2 mm on the way, more for the slow. The walls' pull beyond the narrowing, which differs from thing to
thing and turns the wave as well. The oven's true curve of speeds. Gas left in the vacuum, and the light a hot ball gives off, both of which can
tell a ball's way. And that nobody has sent the two heaviest things through such a grating: they showed their waves in other
apparatus, with three gratings close together.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

__all__ = [
    "DALTON_KG",
    "H_J_S",
    "MASS_DA",
    "BuckywaveFigures",
    "Setup",
    "beam_um",
    "chances",
    "figures",
    "land",
    "wavelength_pm",
]

#: CODATA 2022: Planck's constant and the unified atomic mass unit.
H_J_S = 6.62607015e-34
DALTON_KG = 1.66053906892e-27

#: What flies, in atomic mass units: the balls of 60 and of 70 carbon atoms; the dye F24PcH2 of 114 atoms; the giant dye molecules of 2019, some
#: 2000 atoms; the clumps of more than 7000 sodium atoms of 2025, their mean.
MASS_DA = {"c60": 720.0, "c70": 840.0, "dye": 1298.0, "giant": 25_000.0, "clump": 172_000.0}

#: The grating: a slit every so many nm, and how wide each acts.
PERIOD_NM = 100.0
SLIT_NM = 35.0
#: The two slits that make the beam, µm, the way between them and from the second to the film, m, and how finely the film is read, µm.
FIRST_UM = 7.0
SECOND_UM = 5.0
BEFORE_M = 1.13
FILM_M = 1.2
READ_UM = 6.0

#: The film shown: so far to each side of the middle, in so many cells.
HALF_UM = 200.0
CELLS = 400
#: How many stripes to each side, and how many speeds, the sums run over.
ORDERS = 20
SPEEDS = 120
#: The bounds: the speed, m/s, and its spread as a share of it.
SLOWEST = 80.0
FASTEST = 250.0
WIDEST = 0.6

#: A bell curve's width at half its height, in standard deviations.
_FWHM = 2 * math.sqrt(2 * math.log(2))
_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """What flies, how fast, m/s, and how much the speeds differ: the width of their curve at half its height, as a share of the speed."""

    thing: str = "c60"
    speed_m_s: float = 120.0
    spread: float = 0.17

    def __post_init__(self) -> None:
        if self.thing not in MASS_DA:
            raise ValueError(f"no such thing: {self.thing}")
        if not SLOWEST <= self.speed_m_s <= FASTEST:
            raise ValueError(f"the speed is {SLOWEST:g} to {FASTEST:g} m/s")
        if not 0 <= self.spread <= WIDEST:
            raise ValueError(f"the speeds' spread is 0 to {WIDEST:g}")


@dataclass(frozen=True)
class BuckywaveFigures:
    #: De Broglie's wavelength in pm, and from one stripe to the next on the film, µm.
    wavelength_pm: float
    stripe_um: float
    #: How wide the beam alone is on the film, at half its height, µm.
    beam_um: float
    #: Over how long a way the wave keeps step with itself, pm; naught stands for "without end", with all speeds alike.
    coherence_pm: float
    #: How clearly the first and the second stripe stand out, 0 to 1.
    first: float
    second: float


def wavelength_pm(mass_da: float, speed_m_s: float) -> float:
    """``λ = h/(m·v)``, in pm."""
    return H_J_S / (mass_da * DALTON_KG * speed_m_s) * 1e12


def stripe_um(setup: Setup) -> float:
    """``λL/d``: from the middle to the first stripe (pm through nm is a thousandth, m are a million µm)."""
    return wavelength_pm(MASS_DA[setup.thing], setup.speed_m_s) * FILM_M / PERIOD_NM * 1000


def beam_sigma_um() -> float:
    """The beam's own standard deviation on the film: each slit's shadow is a box, the reading a bell curve, and their variances add up."""
    far = FILM_M / BEFORE_M
    return math.sqrt(((FIRST_UM * far) ** 2 + (SECOND_UM * (1 + far)) ** 2) / 12 + (READ_UM / _FWHM) ** 2)


def beam_um() -> float:
    """The beam's own width at half its height."""
    return beam_sigma_um() * _FWHM


def share(n: int) -> float:
    """How much stripe ``n`` gets beside the middle one: ``sinc²(n·a/d)``."""
    turn = math.pi * n * SLIT_NM / PERIOD_NM
    return 1.0 if n == 0 else (math.sin(turn) / turn) ** 2


def cell_um(j: int) -> float:
    """The middle of the film's cell ``j``."""
    return HALF_UM * ((2 * j + 1) / CELLS - 1)


def chances(setup: Setup) -> list[float]:
    """The chance of a dot in each cell, for one that lands on the film shown."""
    sigma = beam_sigma_um()
    apart = stripe_um(setup)
    size = 2 * HALF_UM / CELLS
    reach = 6 * sigma
    found = [0.0] * CELLS
    speeds = [6 * k / SPEEDS - 3 for k in range(SPEEDS + 1)] if setup.spread else [0.0]
    for z in speeds:
        weight = math.exp(-z * z / 2)
        # Slower than the middle speed: a longer wave, and its stripes further out.
        slower = 1 / (1 + setup.spread / _FWHM * z)
        for n in range(-ORDERS, ORDERS + 1):
            x = n * apart * slower
            if abs(x) > HALF_UM + reach:
                continue
            first = max(0, math.floor((x - reach + HALF_UM) / size))
            last = min(CELLS - 1, math.floor((x + reach + HALF_UM) / size))
            for j in range(first, last + 1):
                off = (cell_um(j) - x) / sigma
                found[j] += weight * share(n) * math.exp(-off * off / 2)
    total = sum(found)
    return [p / total for p in found]


def contrast(found: list[float], apart_um: float, n: int) -> float:
    """How clearly stripe ``n``, the first or the second (both always on the film), stands out from the darkest place between it and the
    one before."""

    def cell(x_um: float) -> int:
        return min(CELLS - 1, math.floor((x_um / HALF_UM + 1) * CELLS / 2))

    peak = found[cell(n * apart_um)]
    dark = min(found[cell((n - 1) * apart_um) : cell(n * apart_um) + 1])
    return (peak - dark) / (peak + dark)


def figures(setup: Setup) -> BuckywaveFigures:
    """What the page shows for a setup."""
    found = chances(setup)
    apart = stripe_um(setup)
    wave = wavelength_pm(MASS_DA[setup.thing], setup.speed_m_s)
    return BuckywaveFigures(
        wavelength_pm=wave,
        stripe_um=apart,
        beam_um=beam_um(),
        coherence_pm=wave / setup.spread if setup.spread else 0.0,
        first=contrast(found, apart, 1),
        second=contrast(found, apart, 2),
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def land(found: list[float], seed: int, first: int, count: int) -> list[tuple[float, float]]:
    """Where ``count`` of them land, from the ``first``-th on: across the film in µm from the middle, and up it from 0 to 1."""
    if not (0 <= seed <= _MASK and first >= 0 and count >= 0):
        raise ValueError("a seed of 32 bits, and naught or more dots")
    sums = list(itertools.accumulate(found))
    dots = []
    for i in range(first, first + count):
        aim = _draw(seed, 2 * i) * sums[-1]
        low, high = 0, CELLS - 1
        while low < high:
            middle = (low + high) // 2
            if sums[middle] > aim:
                high = middle
            else:
                low = middle + 1
        dots.append((cell_um(low), _draw(seed, 2 * i + 1)))
    return dots
