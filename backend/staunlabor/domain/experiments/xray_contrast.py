"""Why bones show in an X-ray (the page ``xrayvision``): rays of one energy go through flesh with two bars of bone in it on to a film
that counts them, and which atoms stop them.

One bar is cortical bone. The other is the same bone with every gram of its calcium swapped for a gram of oxygen, which no body has: it
weighs as much, and what it lacks on the film is calcium's doing. The page's question: why does an X-ray go through flesh but not
through bone? Because bone holds calcium, and because more matter stands in each of its cubic centimetres.

**The atoms** (:func:`per_g`). A ray leaves the beam when an atom swallows it (the photoelectric effect) or throws it aside (coherent and
incoherent scattering, taken together). Both for each element from NIST's XCOM, cm²/g, read between two energies on logarithmic scales.
A mixture is the sum over its elements by weight, as XCOM's own account has it; the compositions and densities are ICRU 44's cortical
bone and soft tissue, as NIST's table 2 lists them. The same energies and the same way of reading as ``xray_tube``, whose three rows for
whole tissues cannot be taken apart into atoms.

**Atom against atom** (:attr:`Figures.atom_ratio`). Wikipedia's "Photoelectric effect" has the swallowing go as ``Zⁿ/E³`` with ``n``
"between 4 and 5", "in a crude approximation". XCOM's calcium and oxygen give :attr:`Figures.power`.

**Through the limb** (:func:`figures`). ``exp(−μx)`` along each way, the bar 1 cm thick inside the limb (**assumed**). The share missing
behind a bar, beside the flesh, does not depend on the limb's thickness; how many rays are left to show it does.

**The grain.** The rays are counted one by one, so a pixel's count scatters by the square root of its mean (Poisson). The difference of
two pixels carries both scatters: ``(N − N_b)/√(N + N_b)`` (derived). :attr:`Figures.best_kev` is the whole energy where that is largest
for the same number of rays sent in. It is no advice for a real picture: it weighs neither dose nor tube.

**The film** (:func:`picture`): each pixel's count drawn from Poisson's chances, by Mulberry32 from the setup's seed.

**What it leaves out.** A tube's mixture of energies (``xray_tube``); rays thrown aside that still reach the film and grey the picture;
real bone's hollow and spongy inside, so that a real bone stops less than a solid bar as thick; how a real film or detector answers.
No dose is reckoned.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The bounds: a ray's energy, keV; the limb with its bone, cm; the rays sent to a pixel.
ENERGIES_KEV = (15.0, 150.0)
LIMBS_CM = (2.0, 25.0)
RAYS = (10, 100_000)
MOST_SEED = 4_294_967_295
#: The bars' thickness, cm.
BONE_CM = 1.0

#: XCOM's energies, keV, and for each element what it swallows and what it throws aside (coherent and incoherent together), cm²/g.
ROWS_KEV = (15.0, 20.0, 30.0, 40.0, 50.0, 60.0, 80.0, 100.0, 150.0)
SWALLOWED = {
    "H": (0.0006739, 0.0002499, 6.166e-05, 2.284e-05, 1.058e-05, 5.649e-06, 2.105e-06, 9.822e-07, 2.495e-07),
    "C": (0.5585, 0.2177, 0.05706, 0.02193, 0.01042, 0.005671, 0.002169, 0.001031, 0.0002706),
    "N": (0.9674, 0.3808, 0.101, 0.03907, 0.01866, 0.01019, 0.003919, 0.001869, 0.0004919),
    "O": (1.542, 0.6124, 0.1641, 0.06395, 0.03068, 0.01681, 0.006497, 0.003111, 0.0008228),
    "Na": (4.317, 1.756, 0.4854, 0.1927, 0.0937, 0.05187, 0.02032, 0.009826, 0.002638),
    "Mg": (5.937, 2.433, 0.6784, 0.2711, 0.1324, 0.07346, 0.02894, 0.01403, 0.003786),
    "P": (11.88, 4.97, 1.421, 0.5771, 0.2852, 0.1597, 0.06369, 0.03117, 0.008533),
    "S": (14.95, 6.29, 1.814, 0.7403, 0.367, 0.206, 0.08256, 0.04051, 0.01114),
    "Cl": (17.28, 7.314, 2.127, 0.8719, 0.4338, 0.2443, 0.09825, 0.04834, 0.01336),
    "K": (24.38, 10.45, 3.084, 1.277, 0.6398, 0.3623, 0.1468, 0.07264, 0.02025),
    "Ca": (29.11, 12.55, 3.729, 1.552, 0.78, 0.4428, 0.18, 0.08931, 0.025),
}
THROWN = {
    "H": (0.37581, 0.36919, 0.35692, 0.34581, 0.3355, 0.32606, 0.30913, 0.29438, 0.26512),
    "C": (0.24887, 0.22428, 0.19915, 0.18575, 0.17671, 0.16961, 0.15881, 0.15032, 0.13439),
    "N": (0.2689, 0.2371, 0.2057, 0.18974, 0.17928, 0.17157, 0.16, 0.15107, 0.13477),
    "O": (0.294, 0.25288, 0.21377, 0.19455, 0.18256, 0.17398, 0.16134, 0.15199, 0.13523),
    "Na": (0.377, 0.3009, 0.23437, 0.20415, 0.18667, 0.1749, 0.15933, 0.14869, 0.13084),
    "Mg": (0.4202, 0.3302, 0.252, 0.21701, 0.19684, 0.18352, 0.16615, 0.15457, 0.13562),
    "P": (0.5057, 0.3848, 0.2787, 0.2325, 0.20656, 0.18973, 0.16872, 0.15533, 0.13473),
    "S": (0.5555, 0.4193, 0.2991, 0.24694, 0.21789, 0.19917, 0.176, 0.16145, 0.13942),
    "Cl": (0.5677, 0.4261, 0.2994, 0.2446, 0.21452, 0.19522, 0.17132, 0.15664, 0.13464),
    "K": (0.6408, 0.4787, 0.3283, 0.2634, 0.22794, 0.2056, 0.17839, 0.16184, 0.13789),
    "Ca": (0.6877, 0.5145, 0.3498, 0.2783, 0.2395, 0.21508, 0.18552, 0.16783, 0.14232),
}

#: Shares by weight and densities, g/cm³ (NIST's table 2, after ICRU 44).
BONE = {"H": 0.034, "C": 0.155, "N": 0.042, "O": 0.435, "Na": 0.001, "Mg": 0.002, "P": 0.103, "S": 0.003, "Ca": 0.225}
FLESH = {"H": 0.102, "C": 0.143, "N": 0.034, "O": 0.708, "Na": 0.002, "P": 0.003, "S": 0.003, "Cl": 0.002, "K": 0.003}
#: The bone whose calcium is oxygen, gram for gram.
SWAPPED = {name: share for name, share in BONE.items() if name != "Ca"} | {"O": BONE["O"] + BONE["Ca"]}
BONE_G_CM3 = 1.92
FLESH_G_CM3 = 1.06

#: The two atoms compared: atomic number and relative atomic mass.
CALCIUM = (20, 40.078)
OXYGEN = (8, 15.999)

#: The film: columns and rows of pixels, the limb's first column and the one after its last, each bar's middle, half its width and how
#: much wider it is within so many rows of its ends.
COLS = 48
ROWS = 28
LIMB_COLS = (4, 44)
MIDDLES = (14, 33)
HALF = 3
KNOB = 2
KNOB_ROWS = 5
#: Above this mean a count is drawn from the bell curve.
FEW = 30.0
_MASK = 0xFFFFFFFF


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError(f"{name} must be {bounds[0]:.0f} to {bounds[1]:.0f}")


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the energy of every ray, keV, the limb's thickness with the bone in it, cm, the rays sent to each pixel,
    and the draw. The page's start is assumed."""

    energy_kev: float = 40.0
    limb_cm: float = 5.0
    rays: int = 300
    seed: int = 1895

    def __post_init__(self) -> None:
        _within("energy_kev", self.energy_kev, ENERGIES_KEV)
        _within("limb_cm", self.limb_cm, LIMBS_CM)
        if self.rays != int(self.rays) or self.seed != int(self.seed):
            raise ValueError("rays and seed must be whole numbers")
        _within("rays", self.rays, RAYS)
        _within("seed", self.seed, (0, MOST_SEED))


def _between(values: tuple[float, ...], energy_kev: float) -> float:
    """The value at an energy, on the straight line between two rows with both scales logarithmic."""
    i = next(i for i in range(1, len(ROWS_KEV)) if energy_kev <= ROWS_KEV[i])
    share = math.log(energy_kev / ROWS_KEV[i - 1]) / math.log(ROWS_KEV[i] / ROWS_KEV[i - 1])
    return values[i - 1] * math.exp(share * math.log(values[i] / values[i - 1]))


def per_g(mixture: dict[str, float], energy_kev: float) -> tuple[float, float]:
    """What a gram of a mixture swallows and what it throws aside, cm²/g: the sum over its elements by weight."""
    swallowed = sum(share * _between(SWALLOWED[name], energy_kev) for name, share in mixture.items())
    thrown = sum(share * _between(THROWN[name], energy_kev) for name, share in mixture.items())
    return swallowed, thrown


def _per_cm(mixture: dict[str, float], density: float, energy_kev: float) -> float:
    """``μ = ρ·Σ wᵢ(μ/ρ)ᵢ``, per cm."""
    return density * sum(per_g(mixture, energy_kev))


def missing(energy_kev: float) -> tuple[float, float]:
    """``1 − exp(−(μ_b − μ_f)·d)``: the share of the rays missing behind the bone and behind the bone without calcium, beside the flesh."""
    flesh = _per_cm(FLESH, FLESH_G_CM3, energy_kev)
    bone, swapped = (1 - math.exp((flesh - _per_cm(m, BONE_G_CM3, energy_kev)) * BONE_CM) for m in (BONE, SWAPPED))
    return bone, swapped


def _clarity(beside: float, behind: float) -> float:
    """``(N − N_b)/√(N + N_b)``: how far two pixels' counts stand apart, in scatters of their difference."""
    return (beside - behind) / math.sqrt(beside + behind)


def _best_kev(limb_cm: float) -> float:
    """The whole energy where the bone stands out most from its grain, for the same number of rays sent in: how many cancels out."""

    def clear(energy: int) -> float:
        beside = math.exp(-_per_cm(FLESH, FLESH_G_CM3, energy) * limb_cm)
        return _clarity(beside, beside * (1 - missing(energy)[0]))

    return float(max(range(int(ENERGIES_KEV[0]), int(ENERGIES_KEV[1]) + 1), key=clear))


@dataclass(frozen=True)
class Part:
    """An element of the bone, or all the others together: its share of the weight and of the rays stopped."""

    name: str
    weight: float
    stopped: float


def _parts(energy_kev: float) -> tuple[Part, ...]:
    """Who stops the rays in bone: calcium, phosphorus, oxygen and the rest."""
    whole = sum(per_g(BONE, energy_kev))
    named = [Part(n, BONE[n], BONE[n] * sum(per_g({n: 1.0}, energy_kev)) / whole) for n in ("Ca", "P", "O")]
    return (*named, Part("rest", 1 - sum(p.weight for p in named), 1 - sum(p.stopped for p in named)))


@dataclass(frozen=True)
class Figures:
    """What the page says of a setup."""

    #: How many times as many rays one calcium atom swallows as one oxygen atom, and the power of the atomic number that makes.
    atom_ratio: float
    power: float
    #: The share of the rays 1 cm of bone and 1 cm of flesh stop.
    bone_stops: float
    flesh_stops: float
    #: Of the rays stopped, the share swallowed and not thrown aside, in bone and in flesh.
    bone_swallowed: float
    flesh_swallowed: float
    #: The rays that reach a pixel on average: beside the bone, behind it, behind the one without calcium.
    beside: float
    behind: float
    behind_swapped: float
    #: The shares missing behind the two, and how far each stands out from the grain.
    missing: float
    missing_swapped: float
    clarity: float
    clarity_swapped: float
    #: The whole energy at which the bone stands out most, keV.
    best_kev: float
    parts: tuple[Part, ...]


def figures(s: Setup) -> Figures:
    """What the page says of a setup."""
    e = s.energy_kev
    ratio = _between(SWALLOWED["Ca"], e) * CALCIUM[1] / (_between(SWALLOWED["O"], e) * OXYGEN[1])
    bone, flesh = per_g(BONE, e), per_g(FLESH, e)
    beside = s.rays * math.exp(-FLESH_G_CM3 * sum(flesh) * s.limb_cm)
    lost, lost_swapped = missing(e)
    behind, behind_swapped = beside * (1 - lost), beside * (1 - lost_swapped)
    return Figures(
        atom_ratio=ratio,
        power=math.log(ratio) / math.log(CALCIUM[0] / OXYGEN[0]),
        bone_stops=1 - math.exp(-BONE_G_CM3 * sum(bone)),
        flesh_stops=1 - math.exp(-FLESH_G_CM3 * sum(flesh)),
        bone_swallowed=bone[0] / sum(bone),
        flesh_swallowed=flesh[0] / sum(flesh),
        beside=beside,
        behind=behind,
        behind_swapped=behind_swapped,
        missing=lost,
        missing_swapped=lost_swapped,
        clarity=_clarity(beside, behind),
        clarity_swapped=_clarity(beside, behind_swapped),
        best_kev=_best_kev(s.limb_cm),
        parts=_parts(e),
    )


def _mean_at(s: Setup, shown: Figures, col: int, row: int) -> float:
    """The mean count of a pixel: open air beside the limb, flesh, or one of the bars, wider at its ends."""
    if not LIMB_COLS[0] <= col < LIMB_COLS[1]:
        return float(s.rays)
    half = HALF + (KNOB if min(row, ROWS - 1 - row) < KNOB_ROWS else 0)
    for middle, mean in zip(MIDDLES, (shown.behind, shown.behind_swapped), strict=True):
        if abs(col - middle) <= half:
            return mean
    return shown.beside


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def _count(mean: float, draw: Callable[[], float]) -> int:
    """One pixel's count: Poisson's chances added up until they pass a draw, or for many rays a point of the bell curve by Box and
    Muller's rule."""
    if mean > FEW:
        far = math.sqrt(-2 * math.log(1 - draw()))
        return max(0, math.floor(mean + math.sqrt(mean) * far * math.cos(2 * math.pi * draw()) + 0.5))
    u, count, chance = draw(), 0, math.exp(-mean)
    below = chance
    while u >= below and count < 200:
        count += 1
        chance *= mean / count
        below += chance
    return count


def picture(s: Setup, shown: Figures) -> list[int]:
    """The rays counted in each pixel of the film, row by row, for the setup ``shown`` belongs to."""
    draw = _mulberry(s.seed)
    return [_count(_mean_at(s, shown, col, row), draw) for row in range(ROWS) for col in range(COLS)]
