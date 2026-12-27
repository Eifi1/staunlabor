"""The energies a sample's gamma quanta leave in a crystal, counted one by one (the page ``gammaspec``).

A nucleus that has decayed is often left with too much energy and gives it off as a gamma quantum. How much is
fixed by the nucleus' own levels, so every kind sends its own energies, its lines: potassium-40 one at 1460.8 keV,
caesium-137 one at 661.7 keV, the radium in granite a dozen. A crystal turns what a quantum leaves in it into a
pulse, and the pulses sorted by height are the spectrum.

**The samples** (:data:`SAMPLES`): energies and how many per hundred decays from the tables of the Laboratoire
National Henri Becquerel (``lnhb.fr/nuclides``), lines of less than 3 in a hundred left out, and a few more
of the granite's, named below. A kilogram of Vånga
granite with 1294 Bq of potassium-40, 138 of radium-226 and 189 of thorium-232 (Materials 13, 2020, table 2), the
two chains in equilibrium; a kilogram of fresh bay boletes with 91.7 Bq of potassium-40 and 61.9 of caesium-137
(Toxics 13, 2025, 601, table 2); a banana with the 13 Bq of the page ``banana``; a smoke detector's 37 kBq of
americium-241 (Wikipedia, "Smoke detector"); a cobalt-60 source of 74 kBq as used for teaching and testing.

**The crystal** (:func:`pulses`): sodium iodide or germanium, 3 inches across and as long, the sample a point 10 cm
before its face. Each quantum is followed by chance, seeded. It flies ``−ln(u)/(ρ·µ)`` far and then either is
swallowed (photoelectric effect), bounces off an electron at an angle drawn after Klein and Nishina and flies on
weaker, or becomes an electron and a positron, whose end sends two quanta of 511 keV apart. What the electrons get
stays in the crystal, what flies out is lost. The shares are NIST's (XCOM), interpolated on logarithms.

**The blur** (:func:`width_kev`): the pulse of one energy is not always equally high; it scatters as a bell curve
whose full width at half its height grows as the energy's square root, set in per cent at caesium's 661.7 keV.

**What it leaves out:** the room's own radiation and what bounces back from walls, table and shield; what the
sample and the crystal's housing swallow; X-rays that leave the crystal (iodine's take 28 keV along); electrons
that do; bending without loss; two quanta of one decay counted as one; the X-rays the sample's own
atoms send; the lines under 3 in a hundred. In the granite also radium-224's line at 240.99 keV (4.12 in a hundred) and
lead-210's at 46.54 (4.25), and all of uranium's: uranium-235's at 185.72 keV lies half a keV from radium-226's, so that
a real detector sees one peak of both. The light of
sodium iodide is taken as proportional to the energy, which it is not quite. With all that, the model keeps a little
too much: at 661.7 keV 57 % of the pulses are whole where R. L. Heath measured 53.6 (Scintillation Spectrometry, 2nd
edition), at cobalt's 1332.5 keV 39 where he has 35.7.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

SampleKind = Literal["banana", "granite", "bolete", "smoke", "cobalt"]
CrystalKind = Literal["nai", "germanium"]

#: The electron's rest energy, keV (CODATA).
ELECTRON_KEV = 510.99895
#: The line at which a detector's blur is quoted: caesium-137's, keV (LNHB).
REFERENCE_KEV = 661.6553
#: The crystal's radius and length, and how far the sample is from its face, cm: 3 inches by 3 inches, 10 cm.
RADIUS_CM = 3.81
LENGTH_CM = 7.62
DISTANCE_CM = 10.0
#: Below this a quantum is taken as swallowed where it is, keV: it would fly less than half a millimetre in either crystal.
LOWEST_KEV = 40.0
#: The pulses followed for one sample, and the seed of their chance.
MOST_COUNTS = 20_000
SEED = 816
#: The page's bounds: the blur in per cent at 661.7 keV, the mark in keV.
BLUR_PCT = (0.1, 15.0)
MARK_KEV = (20.0, 2800.0)

#: The energies of the table below, keV.
GRID_KEV = (
    40.0,
    50.0,
    60.0,
    80.0,
    100.0,
    150.0,
    200.0,
    300.0,
    400.0,
    500.0,
    600.0,
    800.0,
    1000.0,
    1250.0,
    1500.0,
    2000.0,
    3000.0,
)


@dataclass(frozen=True)
class Crystal:
    """What a crystal is made of: its density, g/cm³, the blur its kind has at 661.7 keV, per cent, and what a gram
    does with quanta of the grid's energies, cm²/g: bounce them, swallow them, turn them into a pair (NIST, XCOM)."""

    density: float
    blur_pct: float
    bounce: tuple[float, ...]
    swallow: tuple[float, ...]
    pair: tuple[float, ...]


CRYSTALS: dict[str, Crystal] = {
    "nai": Crystal(
        density=3.67,
        blur_pct=7.5,
        bounce=(
            0.1127,
            0.1157,
            0.1169,
            0.1165,
            0.1144,
            0.1071,
            0.1,
            0.0886,
            0.08009,
            0.07351,
            0.06822,
            0.06012,
            0.05413,
            0.04846,
            0.04407,
            0.03764,
            0.02963,
        ),
        swallow=(
            18.24,
            10.06,
            6.111,
            2.746,
            1.462,
            0.4592,
            0.2019,
            0.06481,
            0.02987,
            0.01684,
            0.01079,
            0.005588,
            0.003491,
            0.00224,
            0.001604,
            0.0009761,
            0.0005178,
        ),
        pair=(
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0001634,
            0.0007594,
            0.002575,
            0.006528,
        ),
    ),
    "germanium": Crystal(
        density=5.323,
        blur_pct=0.21,
        bounce=(
            0.1223,
            0.1248,
            0.1254,
            0.1239,
            0.121,
            0.1125,
            0.1047,
            0.09228,
            0.08316,
            0.07618,
            0.07061,
            0.06216,
            0.05594,
            0.05006,
            0.04552,
            0.03886,
            0.03059,
        ),
        swallow=(
            5.841,
            3.043,
            1.774,
            0.7513,
            0.3834,
            0.1124,
            0.04731,
            0.01437,
            0.00641,
            0.00354,
            0.002238,
            0.001143,
            0.0007118,
            0.000457,
            0.000329,
            0.0002021,
            0.000109,
        ),
        pair=(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 8.897e-05, 0.0004411, 0.001634, 0.00447),
    ),
}


@dataclass(frozen=True)
class Line:
    """One energy of a nucleus, keV, and how many quanta of it the sample sends a second."""

    nucleus: str
    kev: float
    per_s: float


#: Lines by nucleus: the energy in keV and the quanta per 100 decays of that nucleus (LNHB). Radium-224, lead-210 and
#: uranium are not among them (the module's docstring).
NUCLEI: dict[str, tuple[tuple[float, float], ...]] = {
    "Am-241": ((59.5409, 35.92),),
    "Ra-226": ((186.211, 3.555),),
    "Ac-228": (
        (209.248, 3.97),
        (270.245, 3.55),
        (328.004, 3.04),
        (338.32, 11.4),
        (463.002, 4.45),
        (794.942, 4.31),
        (911.196, 26.2),
        (964.786, 4.99),
        (968.96, 15.9),
        (1588.2, 3.06),
    ),
    "Pb-212": ((238.632, 43.26), (300.089, 3.238)),
    "Pb-214": ((241.997, 7.268), (295.224, 18.414), (351.932, 35.6)),
    "Tl-208": ((277.37, 6.6), (510.74, 22.5), (583.187, 85.0), (860.53, 12.4), (2614.511, 99.755)),
    "Bi-214": (
        (609.312, 45.49),
        (768.356, 4.892),
        (934.061, 3.1),
        (1120.287, 14.91),
        (1238.111, 5.831),
        (1377.669, 3.968),
        (1764.494, 15.31),
        (2204.21, 4.913),
    ),
    "Cs-137": ((661.6553, 85.01),),
    "Bi-212": ((727.33, 6.65),),
    "Co-60": ((1173.228, 99.85), (1332.492, 99.9826)),
    "K-40": ((1460.822, 10.34),),
}
#: Of 100 bismuth-212 nuclei so many become thallium-208 (LNHB: 64.07 become polonium-212).
THALLIUM_PCT = 35.93
#: The samples: the decays a second of each nucleus in them, Bq.
SAMPLES: dict[str, dict[str, float]] = {
    "banana": {"K-40": 13.0},
    "granite": {
        "K-40": 1294.0,
        "Ra-226": 138.0,
        "Pb-214": 138.0,
        "Bi-214": 138.0,
        "Ac-228": 189.0,
        "Pb-212": 189.0,
        "Bi-212": 189.0,
        "Tl-208": 189.0 * THALLIUM_PCT / 100,
    },
    "bolete": {"K-40": 91.7, "Cs-137": 61.9},
    "smoke": {"Am-241": 37_000.0},
    "cobalt": {"Co-60": 74_000.0},
}


@dataclass(frozen=True)
class Look:
    """The page's setting: what lies before which crystal, its blur, how many pulses are counted, where the mark is."""

    sample: SampleKind = "bolete"
    crystal: CrystalKind = "nai"
    blur_pct: float = 7.5
    counts: int = MOST_COUNTS
    mark_kev: float = 661.7

    def __post_init__(self) -> None:
        if self.sample not in SAMPLES:
            raise ValueError("the sample is one of " + ", ".join(SAMPLES))
        if self.crystal not in CRYSTALS:
            raise ValueError("the crystal is one of " + ", ".join(CRYSTALS))
        for name, value, (low, high) in (("blur", self.blur_pct, BLUR_PCT), ("mark", self.mark_kev, MARK_KEV)):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low} to {high}")
        if not (isinstance(self.counts, int) and 0 <= self.counts <= MOST_COUNTS):
            raise ValueError(f"naught to {MOST_COUNTS} whole pulses are counted")


@dataclass(frozen=True)
class Pulse:
    """One quantum that left something: which line of the sample it was, what stayed in the crystal, keV, and how far
    off the pulse is, in standard deviations."""

    line: int
    kept_kev: float
    off: float


@dataclass(frozen=True)
class Run:
    """The pulses of one sample in one crystal, and the quanta that had to reach its face for them."""

    pulses: tuple[Pulse, ...]
    quanta: int


@dataclass(frozen=True)
class GammaspecFigures:
    """What the page shows of a look: the blur's width at the mark, the nuclei of the table with a line within half of it,
    those among them the sample has; for the sample's strongest line there its energy, where its lone bounces end and
    which share of its pulses kept all; which share of the quanta that hit the crystal it counts, and how long the
    counting would take, s."""

    width_kev: float
    fitting: tuple[str, ...]
    present: tuple[str, ...]
    line_kev: float | None
    edge_kev: float | None
    whole_share: float | None
    caught_share: float
    time_s: float


def lines(sample: str) -> tuple[Line, ...]:
    """The sample's lines, nucleus by nucleus."""
    return tuple(
        Line(nucleus, kev, bq * per_100 / 100)
        for nucleus, bq in SAMPLES[sample].items()
        for kev, per_100 in NUCLEI[nucleus]
    )


def edge_kev(kev: float) -> float:
    """The most a quantum can leave with one bounce, straight back: ``E − E/(1 + 2E/mc²)``."""
    return kev - kev / (1 + 2 * kev / ELECTRON_KEV)


def width_kev(kev: float, blur_pct: float) -> float:
    """The full width at half height of the pulses of one energy: growing as its square root."""
    return blur_pct / 100 * math.sqrt(kev * REFERENCE_KEV)


def _shares(crystal: Crystal, kev: float) -> tuple[float, float, float]:
    """What a gram does with quanta of this energy, cm²/g: bounce, swallow, pair; between the grid's energies on logarithms."""
    k = 1
    while k < len(GRID_KEV) - 1 and GRID_KEV[k] < kev:
        k += 1
    way = math.log(kev / GRID_KEV[k - 1]) / math.log(GRID_KEV[k] / GRID_KEV[k - 1])

    def at(table: tuple[float, ...]) -> float:
        return table[k - 1] * (table[k] / table[k - 1]) ** way

    if kev <= 2 * ELECTRON_KEV:
        pair = 0.0
    elif crystal.pair[k - 1] == 0:
        # The grid's first step with pairs: straight up from the threshold.
        pair = crystal.pair[k] * (kev - 2 * ELECTRON_KEV) / (GRID_KEV[k] - 2 * ELECTRON_KEV)
    else:
        pair = at(crystal.pair)
    return at(crystal.bounce), at(crystal.swallow), pair


def _mulberry(seed: int) -> Callable[[], float]:
    """The site's seeded chance, Mulberry32: the same draws in the browser."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (1 | state)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return draw


Vec = tuple[float, float, float]


def _turned(way: Vec, cos: float, phi: float) -> Vec:
    """A direction turned off ``way`` by the angle of this cosine, about it by ``phi``."""
    x, y, z = way
    sin = math.sqrt(max(0.0, 1 - cos * cos))
    a, b = sin * math.cos(phi), sin * math.sin(phi)
    across = math.sqrt(x * x + y * y)
    if across < 1e-9:
        return a, b, cos if z > 0 else -cos
    return (
        x * cos + (a * x * z - b * y) / across,
        y * cos + (a * y * z + b * x) / across,
        z * cos - a * across,
    )


def _bounce(draw: Callable[[], float], kev: float) -> tuple[float, float]:
    """The angle's cosine and the energy after a bounce: directions drawn evenly, kept as often as Klein and Nishina say."""
    while True:
        cos = 2 * draw() - 1
        left = 1 / (1 + kev / ELECTRON_KEV * (1 - cos))
        if 2 * draw() < left * left * (left + 1 / left - 1 + cos * cos):
            return cos, kev * left


def _kept(draw: Callable[[], float], crystal: Crystal, kev: float) -> float:
    """What one quantum from the sample leaves in the crystal, keV; naught if it goes through."""
    reach = DISTANCE_CM / math.sqrt(DISTANCE_CM**2 + RADIUS_CM**2)
    cos = 1 - draw() * (1 - reach)
    sin = math.sqrt(1 - cos * cos)
    # Quanta still to follow: the energy, the place (the crystal's face at z = 0), the direction.
    flying: list[tuple[float, Vec, Vec]] = [(kev, (DISTANCE_CM * sin / cos, 0.0, 0.0), (sin, 0.0, cos))]
    kept = 0.0
    while flying:
        energy, place, way = flying.pop()
        while True:
            if energy < LOWEST_KEV:
                kept += energy
                break
            bounce, swallow, pair = _shares(crystal, energy)
            far = -math.log(1 - draw()) / (crystal.density * (bounce + swallow + pair))
            place = (place[0] + far * way[0], place[1] + far * way[1], place[2] + far * way[2])
            if not (0 <= place[2] <= LENGTH_CM and place[0] ** 2 + place[1] ** 2 <= RADIUS_CM**2):
                break
            chance = draw() * (bounce + swallow + pair)
            if chance < bounce:
                turn, left = _bounce(draw, energy)
                kept += energy - left
                energy, way = left, _turned(way, turn, 2 * math.pi * draw())
            elif chance < bounce + swallow:
                kept += energy
                break
            else:
                kept += energy - 2 * ELECTRON_KEV
                there = _turned((0.0, 0.0, 1.0), 2 * draw() - 1, 2 * math.pi * draw())
                flying.append((ELECTRON_KEV, place, (-there[0], -there[1], -there[2])))
                energy, way = ELECTRON_KEV, there
    return kept


@lru_cache(maxsize=16)
def pulses(sample: str, crystal: str) -> Run:
    """The first :data:`MOST_COUNTS` pulses of a sample in a crystal, the same at every call."""
    draw = _mulberry(SEED)
    sent = lines(sample)
    total = sum(line.per_s for line in sent)
    out: list[Pulse] = []
    quanta = 0
    while len(out) < MOST_COUNTS:
        quanta += 1
        chance = draw() * total
        k = 0
        while k < len(sent) - 1 and chance >= sent[k].per_s:
            chance -= sent[k].per_s
            k += 1
        kept = _kept(draw, CRYSTALS[crystal], sent[k].kev)
        if kept > 0:
            off = math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw())
            out.append(Pulse(k, kept, off))
    return Run(tuple(out), quanta)


def spectrum(look: Look, low_kev: float, bin_kev: float, bins: int) -> list[int]:
    """How many of the look's pulses lie in each bin from ``low_kev`` on, blurred as its detector blurs."""
    out = [0] * bins
    for pulse in pulses(look.sample, look.crystal).pulses[: look.counts]:
        # The full width at half height is 2·√(2·ln 2) standard deviations.
        sigma = width_kev(pulse.kept_kev, look.blur_pct) / (2 * math.sqrt(2 * math.log(2)))
        k = math.floor((pulse.kept_kev + pulse.off * sigma - low_kev) / bin_kev)
        if 0 <= k < bins:
            out[k] += 1
    return out


def figures(look: Look) -> GammaspecFigures:
    """Everything the page says of a look."""
    width = width_kev(look.mark_kev, look.blur_pct)

    def near(kev: float) -> bool:
        return abs(kev - look.mark_kev) <= width / 2

    sent = lines(look.sample)
    here = [k for k, line in enumerate(sent) if near(line.kev)]
    best = max(here, key=lambda k: sent[k].per_s) if here else None
    run = pulses(look.sample, look.crystal)
    of_line = [pulse.kept_kev for pulse in run.pulses if pulse.line == best]
    line = None if best is None else sent[best].kev
    whole = sum(1 for kept in of_line if line is not None and line - kept < 1e-6)
    caught = len(run.pulses) / run.quanta
    seen = (1 - DISTANCE_CM / math.sqrt(DISTANCE_CM**2 + RADIUS_CM**2)) / 2
    return GammaspecFigures(
        width_kev=width,
        fitting=tuple(name for name, its in NUCLEI.items() if any(near(kev) for kev, _ in its)),
        present=tuple(name for name in NUCLEI if any(sent[k].nucleus == name for k in here)),
        line_kev=line,
        edge_kev=None if line is None else edge_kev(line),
        whole_share=whole / len(of_line) if of_line else None,
        caught_share=caught,
        time_s=look.counts / (sum(one.per_s for one in sent) * seen * caught),
    )
