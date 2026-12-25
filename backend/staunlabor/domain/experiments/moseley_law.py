"""The elements counted by their X-rays (the page ``moseley``): each sends a line of its own, and from one element to the next
the root of the line's frequency grows by the same step. So an element left out shows, and so does a wrong order.

**The readings** are Henry Moseley's own ("The High-Frequency Spectra of the Elements", Phil. Mag. 26, 1024, 1913, and 27,
703, 1914, tables I and II, read in the scan at the Internet Archive and in the transcript at Le Moyne College): the
wavelength of the strongest line, 21 elements from aluminium to silver in the K series and 24 from zirconium to gold in the L
series. The numbers are today's. Moseley wrote holmium at 66 and dysprosium at 67; the reading at 66, 191.4 pm, is
dysprosium's line (NIST: 190.88 pm; holmium's is at 184.51).

**The step** (:func:`steps`). ``Q = √(ν / A)`` with ``A = (1/1² − 1/2²)·ν₀`` for the K line and ``(1/2² − 1/3²)·ν₀`` for the L
line, ``ν = c/λ`` and ``ν₀ = c·R`` Rydberg's frequency: Moseley's own measure, chosen by him so that the steps come out as one.
He found ``Q = N − 1`` and ``Q = N − 7.4``, "very approximately".

**The count** (:class:`Ladder`). The reader is given the elements known in 1914 in a row and says how many places stay empty at
four spots, and whether nickel or cobalt comes first. The other two pairs against the weight, argon before potassium and tellurium
before iodine, stand as Moseley had them, after their chemical properties; he had cobalt so too (1914, p. 711). Everything after an empty place moves on by one. Between two measured
neighbours lie as many steps as ``Q`` has grown (:func:`figures`); where that is not the number of places counted, the count is
wrong. Of an empty place the wave is read off the straight line between its measured neighbours, and stands beside what was
measured later (NIST, X-ray Transition Energies Database, L3-M5; for technetium computed, not measured).

**Moseley's own count** was three empty places, 43, 61 and 75. At 72 he left none: he gave thulium two places, 69 and 70,
since Welsbach believed it was two elements, so that ytterbium and lutetium stood at 71 and 72. Hafnium was found in 1923. Here
thulium has one place, and so the four spots are the four numbers that were empty.

**What it leaves out.** Why the root and why the one is taken off (Bohr's atom; the page says it in words); that heavy atoms'
lines leave the straight line; the other lines of an element; how a line is measured (Bragg's crystal); the elements below
aluminium and above gold, and those Moseley did not measure.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Rydberg's wave number, 1/m (CODATA), and of each series the share of it that is one step.
RYDBERG_PER_M = 10_973_731.568
SHARES: dict[str, float] = {"K": 1 / 1 - 1 / 4, "L": 1 / 4 - 1 / 9}
#: Moseley's wavelengths of the strongest line, pm, by the element's number: tables I and II of 1914.
LINES_PM: dict[str, dict[int, float]] = {
    "K": {13: 836.4, 14: 714.2, 17: 475.0, 19: 375.9, 20: 336.8, 22: 275.8, 23: 251.9, 24: 230.1, 25: 211.1, 26: 194.6}
    | {
        27: 179.8,
        28: 166.2,
        29: 154.9,
        30: 144.5,
        39: 83.8,
        40: 79.4,
        41: 75.0,
        42: 72.1,
        44: 63.8,
        46: 58.4,
        47: 56.0,
    },
    "L": {40: 609.1, 41: 574.9, 42: 542.3, 44: 486.1, 45: 462.2, 46: 438.5, 47: 417.0, 50: 361.9, 51: 345.8, 57: 267.6}
    | {58: 256.7, 59: 247.1, 60: 238.2, 62: 220.8, 63: 213.0, 64: 205.7, 66: 191.4, 68: 179.0, 73: 152.5, 74: 148.6}
    | {76: 139.7, 77: 135.4, 78: 131.6, 79: 128.7},
}
#: The strongest L line of the four elements found later, pm (NIST, L3-M5): measured, but for technetium computed, since the
#: value NIST lists there as measured is "interpolated from nearby elements", as this page's own is.
FOUND_PM: dict[int, float] = {43: 511.39, 61: 228.223, 72: 156.9604, 75: 143.2922}
#: Today's atomic weights of vanadium to zinc (CIAAW, abridged).
WEIGHTS: dict[int, float] = {
    23: 50.942,
    24: 51.996,
    25: 54.938,
    26: 55.845,
    27: 58.933,
    28: 58.693,
    29: 63.546,
    30: 65.38,
}
#: The spots: of each the series, and the first and the last element shown.
SPOTS: dict[str, tuple[str, int, int]] = {
    "cobalt": ("K", 24, 30),
    "43": ("L", 40, 46),
    "61": ("L", 58, 64),
    "72": ("L", 68, 74),
    "75": ("L", 73, 79),
}
ORDERS = ("weight", "xray")
COBALT, NICKEL = 27, 28
#: So many places at most can be left empty at a spot.
MOST_EMPTY = 2


@dataclass(frozen=True)
class Ladder:
    """What the reader sets: the spot looked at, whether nickel (by weight) or cobalt (by X-rays) comes first, and the places
    left empty after molybdenum, neodymium, lutetium and tungsten. The page starts with none, and with nickel first."""

    spot: str = "43"
    order: str = "weight"
    empty_43: int = 0
    empty_61: int = 0
    empty_72: int = 0
    empty_75: int = 0

    def __post_init__(self) -> None:
        if self.spot not in SPOTS:
            raise ValueError(f"the spot is one of {', '.join(SPOTS)}")
        if self.order not in ORDERS:
            raise ValueError("the order is by weight or by xray")
        if any(empty not in range(MOST_EMPTY + 1) for empty in self.empties.values()):
            raise ValueError(f"0 to {MOST_EMPTY} places stay empty at a spot")

    @property
    def empties(self) -> dict[int, int]:
        """The places left empty, by the number of the element that belongs there."""
        return {43: self.empty_43, 61: self.empty_61, 72: self.empty_72, 75: self.empty_75}


@dataclass(frozen=True)
class Rung:
    """A place in the row: its count, the element's true number (``None``: left empty), the steps of its line (``None``: not
    measured by Moseley; of an empty place: expected) and its wavelength, pm."""

    place: int
    number: int | None
    steps: float | None
    wave_pm: float | None


@dataclass(frozen=True)
class MoseleyFigures:
    """The rungs at the spot; how many steps the line grows across it and how many places are counted for them; how many more
    are needed; how far a line lies at most from the straight one, steps; gold's place; the spots counted right; and with one
    place empty, the wave expected there and NIST's, pm."""

    rungs: tuple[Rung, ...]
    jump: float
    counted: int
    needed: int
    furthest: float
    gold: int
    right: int
    expected_pm: float | None
    found_pm: float | None


def steps(series: str, wave_pm: float) -> float:
    """``Q = √(ν/A)``: a line's frequency in Moseley's steps."""
    return math.sqrt(1 / (wave_pm * 1e-12 * RYDBERG_PER_M * SHARES[series]))


def _wave_pm(series: str, q: float) -> float:
    return 1e12 / (RYDBERG_PER_M * SHARES[series] * q * q)


def _place(ladder: Ladder, number: int) -> int:
    """Where a known element stands in the reader's row."""
    if ladder.order == "weight" and number in (COBALT, NICKEL):
        return COBALT + NICKEL - number
    return number + sum(empty - 1 for gap, empty in ladder.empties.items() if gap < number)


def _across(ladder: Ladder, spot: str) -> tuple[float, int]:
    """The steps from the last measured element before a spot to the first after it, and the places counted for them. At cobalt:
    from place 27 to place 28."""
    series, low, high = SPOTS[spot]
    lines = LINES_PM[series]
    if spot == "cobalt":
        before, after = sorted((COBALT, NICKEL), key=lambda n: _place(ladder, n))
    else:
        before = max(n for n in lines if low <= n < int(spot))
        after = min(n for n in lines if int(spot) < n <= high)
    jump = steps(series, lines[after]) - steps(series, lines[before])
    return jump, _place(ladder, after) - _place(ladder, before)


def _rungs(ladder: Ladder) -> tuple[Rung, ...]:
    """The rungs shown at the reader's spot, in the row's order."""
    series, low, high = SPOTS[ladder.spot]
    lines = LINES_PM[series]
    rungs = []
    for number in range(low, high + 1):
        if str(number) != ladder.spot:
            wave = lines.get(number)
            q = None if wave is None else steps(series, wave)
            rungs.append(Rung(_place(ladder, number), number, q, wave))
            continue
        # The straight line between the measured neighbours says what an empty place's line would be.
        jump, counted = _across(ladder, ladder.spot)
        after = min(n for n in lines if n > number)
        for k in range(ladder.empties[number]):
            place = _place(ladder, number - 1) + 1 + k
            q = steps(series, lines[after]) - jump * (_place(ladder, after) - place) / counted
            rungs.append(Rung(place, None, q, _wave_pm(series, q)))
    return tuple(sorted(rungs, key=lambda rung: rung.place))


def figures(ladder: Ladder) -> MoseleyFigures:
    """The reader's row at the spot, and what the lines say of it."""
    rungs = _rungs(ladder)
    jump, counted = _across(ladder, ladder.spot)
    first = rungs[0]
    empties = [rung for rung in rungs if rung.number is None]
    one = empties[0] if len(empties) == 1 else None
    others = [_across(ladder, spot) for spot in SPOTS]
    return MoseleyFigures(
        rungs=rungs,
        jump=jump,
        counted=counted,
        needed=round(jump) - counted,
        furthest=max(
            abs(r.steps - first.steps - (r.place - first.place))
            for r in rungs
            if r.number is not None and r.steps is not None and first.steps is not None
        ),
        gold=_place(ladder, 79),
        right=sum(round(grown) == places for grown, places in others),
        expected_pm=one.wave_pm if one else None,
        found_pm=FOUND_PM[int(ladder.spot)] if one else None,
    )


def drift(ladder: Ladder) -> tuple[tuple[str, int, float], ...]:
    """Of every line Moseley measured: its series, its element's place in the reader's row, and the place less its steps. Level
    where the count is right; an element left out lets it fall by one."""
    found = []
    for series, lines in LINES_PM.items():
        for number, wave in lines.items():
            place = _place(ladder, number)
            found.append((series, place, place - steps(series, wave)))
    return tuple(found)


def strides() -> tuple[tuple[int, float, float], ...]:
    """From each element to the next, chromium to zinc: how much the atomic weight grows, and how many steps the line."""
    k = LINES_PM["K"]
    return tuple((n, w - WEIGHTS[n - 1], steps("K", k[n]) - steps("K", k[n - 1])) for n, w in WEIGHTS.items() if n > 23)
