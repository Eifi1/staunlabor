"""Elements for the blink of an eye (the page ``superheavy``): days and weeks of beam on a thin foil until one new nucleus is
seen, and how soon that nucleus is gone again.

**How often** (:func:`figures`). ``j`` ions a second fly through a target with ``n`` nuclei on every square centimetre; an ion
makes the wanted nucleus as often as if each target nucleus were a disc of the area ``σ``, the cross-section, and of those made a
share ``ε`` reaches the detector and is recognised: ``j·n·σ·ε`` a second. What a laboratory needs is the ions for one atom,
``1/(n·σ·ε)``. The numbers are those of four real searches:

* moscovium (115), calcium-48 on americium-243: Yu. Ts. Oganessian and others, Phys. Rev. C 106, L031301 (2022);
* oganesson (118), calcium-48 on californium-249: Yu. Ts. Oganessian and others, Phys. Rev. C 74, 044602 (2006);
* nihonium (113), zinc-70 on bismuth-209: K. Morita and others, J. Phys. Soc. Jpn. 81, 103201 (2012), its 22 fb as
  EXFOR's entry E2388 gives them from there;
* element 119, titanium-50 on berkelium-249: J. Khuyagbaatar and others, Phys. Rev. C 102, 064602 (2020). Nothing was seen; its
  cross-section here is not a measured one but the "one event" sensitivity the search reached.

The cross-sections rest on a handful of atoms (0.5 pb for oganesson is 0.2 to 2.1 with its errors), so every waiting time may be
wrong by a factor of two and more. Nihonium's share was found in no source read: it is set so that the campaign's ions give
its three atoms.

**When, and how long** (:func:`arrivals`, :func:`chain`). Each atom comes by chance, whatever came before, so the gaps are drawn
from the exponential law; so is each nucleus's life, from its half-life (Wikipedia's lists of isotopes, after NUBASE2020 and
later papers). The draws are Mulberry32's.

**What it leaves out**: that the yield depends sharply on the beam's energy (each number holds at the best one tried), the
target's wear, the pauses, false alarms, rare side branches of the decays (up to 13 %), and the errors above.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

ELEMENTS = ("moscovium", "oganesson", "nihonium", "unknown")
#: The beam, 10^12 ions a second: 1.2 particle microamperes, Dubna's in 2005, are 7.5; 10, the newest machine's most, are 62.
BEAM = (1.0, 60.0)
#: The days of beam; nihonium took 553.
DAYS = (10, 600)
MOST_SEED = 0xFFFFFFFF
DAY_S = 86400.0
AVOGADRO = 6.02214076e23
#: A square centimetre in picobarns.
CM2_PB = 1e36

#: The target: its nuclei's mass number, and its thickness, mg/cm². Element 119's is berkelium's average over the four months, in
#: which it fell from 0.43 to 0.31 as berkelium turned into californium.
TARGETS = {
    "moscovium": (243, 0.38),
    "oganesson": (249, 0.34),
    "nihonium": (209, 0.45),
    "unknown": (249, 0.37),
}
#: The cross-section, pb.
SIGMA_PB = {"moscovium": 17.1, "oganesson": 0.5, "nihonium": 0.022, "unknown": 0.065}
#: The share of the new nuclei that reaches the detector.
SHARE = {"moscovium": 0.6, "oganesson": 0.35, "nihonium": 0.78, "unknown": 0.55}

#: Each atom's way down: symbol, mass number, half-life, s, and the share that ends by splitting; the others lose an alpha particle
#: and become the next. Oganesson's half-life is the article's rounded 0.7 ms (0.58 in the list of isotopes, 0.89 in 2006).
CHAINS: dict[str, tuple[tuple[str, int, float, float], ...]] = {
    "moscovium": (
        ("Mc", 288, 0.193, 0.0),
        ("Nh", 284, 0.90, 0.0),
        ("Rg", 280, 3.9, 0.0),
        ("Mt", 276, 0.62, 0.0),
        ("Bh", 272, 8.8, 0.0),
        ("Db", 268, 57600.0, 0.45),
        ("Lr", 264, 17640.0, 1.0),
    ),
    "oganesson": (
        ("Og", 294, 0.0007, 0.0),
        ("Lv", 290, 0.0083, 0.0),
        ("Fl", 286, 0.105, 0.45),
        ("Cn", 282, 0.00083, 1.0),
    ),
    "nihonium": (
        ("Nh", 278, 0.002, 0.0),
        ("Rg", 274, 0.012, 0.0),
        ("Mt", 270, 0.48, 0.0),
        ("Bh", 266, 10.0, 0.0),
        ("Db", 262, 33.8, 0.33),
        ("Lr", 258, 3.92, 0.0),
    ),
    "unknown": (),
}

#: The confirmed isotopes from element 110 on: protons, neutrons, half-life, s (Wikipedia's lists of isotopes, December 2026).
ISOTOPES = (
    (110, 157, 2.8e-6),
    (110, 159, 1.7e-4),
    (110, 160, 2.05e-4),
    (110, 161, 0.144),
    (110, 163, 1.9e-4),
    (110, 165, 4.3e-4),
    (110, 166, 1.5e-4),
    (110, 167, 0.004),
    (110, 169, 0.186),
    (110, 170, 3.6e-4),
    (110, 171, 14.0),
    (111, 161, 0.0038),
    (111, 163, 0.012),
    (111, 167, 0.0046),
    (111, 168, 0.09),
    (111, 169, 3.9),
    (111, 170, 11.0),
    (111, 171, 100.0),
    (112, 165, 6.1e-4),
    (112, 168, 1e-5),
    (112, 169, 0.16),
    (112, 170, 8.3e-4),
    (112, 171, 3.81),
    (112, 172, 0.121),
    (112, 173, 28.0),
    (113, 165, 0.002),
    (113, 169, 0.061),
    (113, 170, 0.123),
    (113, 171, 0.9),
    (113, 172, 2.1),
    (113, 173, 9.5),
    (114, 170, 0.0025),
    (114, 171, 0.086),
    (114, 172, 0.105),
    (114, 173, 0.36),
    (114, 174, 0.653),
    (114, 175, 1.9),
    (115, 171, 0.02),
    (115, 172, 0.038),
    (115, 173, 0.193),
    (115, 174, 0.25),
    (115, 175, 0.65),
    (116, 172, 0.002),
    (116, 173, 0.0024),
    (116, 174, 0.0083),
    (116, 175, 0.019),
    (116, 176, 0.016),
    (116, 177, 0.057),
    (117, 176, 0.022),
    (117, 177, 0.051),
    (118, 176, 0.0007),
)
#: The number of neutrons at which the next closed shell is expected.
SHELL = 184

#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: Where the draws of the atoms' lives begin, and how many each atom has: clear of the draws of the gaps.
_LIVES_FROM = 1_000_000
_LIVES_EACH = 16


@dataclass(frozen=True)
class Setup:
    """What is sought (``ELEMENTS``), the beam, 10^12 ions a second, the days of beam, and the draw."""

    element: str = "oganesson"
    beam: float = 4.0
    days: int = 100
    seed: int = 2006

    def __post_init__(self) -> None:
        if self.element not in ELEMENTS:
            raise ValueError("the search is for moscovium, oganesson, nihonium or the unknown element 119")
        if not BEAM[0] <= self.beam <= BEAM[1]:
            raise ValueError("the beam has 1 to 60 million million ions a second")
        if not isinstance(self.days, int) or not DAYS[0] <= self.days <= DAYS[1]:
            raise ValueError("the beam runs for 10 to 600 days, a whole number")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class SearchFigures:
    """The page's numbers at a moment of the search."""

    #: The ions it takes, on average, for one atom seen, and the days that is at this beam.
    ions_per_atom: float
    wait_days: float
    #: The atoms to be expected by now, and how often a search would have none by now.
    expected: float
    none_share: float


@dataclass(frozen=True)
class Decay:
    """One nucleus of the way down: what it is, how long this one lived, s, its half-life, s, and whether it split."""

    symbol: str
    mass: int
    life_s: float
    half_life_s: float
    split: bool


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def nuclei_per_cm2(element: str) -> float:
    """The target's nuclei on a square centimetre: its mass over one nucleus's."""
    mass, thickness_mg = TARGETS[element]
    return thickness_mg / 1000 / mass * AVOGADRO


def figures(setup: Setup, passed: float) -> SearchFigures:
    """The page's numbers after ``passed`` days of beam. For the unknown element they are a limit: it may be rarer still."""
    if not 0 <= passed <= setup.days:
        raise ValueError("the days gone by lie between naught and the search's")
    ions = CM2_PB / (nuclei_per_cm2(setup.element) * SIGMA_PB[setup.element] * SHARE[setup.element])
    wait = ions / (setup.beam * 1e12 * DAY_S)
    expected = passed / wait
    return SearchFigures(ions_per_atom=ions, wait_days=wait, expected=expected, none_share=math.exp(-expected))


def arrivals(setup: Setup) -> tuple[float, ...]:
    """The days at which atoms are seen. None for the unknown element: no one knows how rare it is."""
    if setup.element == "unknown":
        return ()
    wait = figures(setup, 0).wait_days
    days = []
    at = -wait * math.log(1 - _draw(setup.seed, 0))
    while at <= setup.days:
        days.append(at)
        at -= wait * math.log(1 - _draw(setup.seed, len(days)))
    return tuple(days)


def chain(setup: Setup, atom: int) -> tuple[Decay, ...]:
    """The way down of atom number ``atom`` (from 0), nucleus by nucleus, until it splits or the known chain ends."""
    if not isinstance(atom, int) or atom < 0:
        raise ValueError("the atoms are counted from naught")
    steps = []
    first = _LIVES_FROM + _LIVES_EACH * atom
    for i, (symbol, mass, half_life, splits) in enumerate(CHAINS[setup.element]):
        life = -half_life / math.log(2) * math.log(1 - _draw(setup.seed, first + 2 * i))
        split = _draw(setup.seed, first + 2 * i + 1) < splits
        steps.append(Decay(symbol=symbol, mass=mass, life_s=life, half_life_s=half_life, split=split))
        if split:
            break
    return tuple(steps)
