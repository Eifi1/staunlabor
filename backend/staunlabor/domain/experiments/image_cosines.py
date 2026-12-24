"""A picture made of waves (the page ``pixels``): a grey picture cut into blocks of 8 by 8 points,
each block written as a sum of 64 chequered waves, the waves rounded, and the bits counted that a
file needs for what is left.

The method is the simplest of the JPEG standard, for the brightness alone:

* **The waves** (ITU-T T.81, §A.3.3): 128 is taken from every grey step, and ``S(v, u)`` =
  ¼ C(u) C(v) Σ s(y, x) cos((2x + 1) u π / 16) cos((2y + 1) v π / 16), ``C(0)`` = 1/√2, otherwise 1.
  Ahmed, Natarajan and Rao proposed this cosine transform in 1974. It only changes the way of
  writing: added up again the 64 waves give the block back, and the sum of the squares stays
  (:func:`forward`, :func:`inverse`).
* **The rounding** (§A.3.4): each wave's strength is divided by its step and rounded to a whole
  number. The steps are the example table for brightness of Annex K, scaled by a quality from 1 to
  100 as the Independent JPEG Group's program scales them (:func:`steps_at`).
* **The bits** (Annex F and §K.3): the whole numbers of a block in zigzag order, each named by the
  noughts before it and its length, with the Huffman code of Annex K for brightness; the first
  number, the block's mean, as its difference from the block before (:func:`block_bits`).

The cosines come from square roots alone (:data:`COSINES`), so the browser's port comes to the very
same bits, not only to nearly the same: a strength that lies on the edge between two whole numbers
is rounded alike on both sides.

Left out: colour, which a file keeps as two more pictures, mostly coarser; the file's head with its
tables; codes made to measure for one picture; the standard's other ways (progressive, arithmetic
coding, lossless); and what an eye makes of the error, which is counted, not judged.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache
from math import floor, sqrt

from staunlabor.domain.experiments.image_pictures import NAMES, SIDE, WHITE, Picture, picture

WAVES = SIDE * SIDE
"""The waves of a block, as many as its points."""
MIDDLE = 128
"""Taken from every grey step first, so that the numbers lie about nought (§A.3.1)."""
BITS_A_POINT = 8
"""Bits for one of 256 grey steps."""

STEPS: tuple[int, ...] = (
    *(16, 11, 10, 16, 24, 40, 51, 61),
    *(12, 12, 14, 19, 26, 58, 60, 55),
    *(14, 13, 16, 24, 40, 57, 69, 56),
    *(14, 17, 22, 29, 51, 87, 80, 62),
    *(18, 22, 37, 56, 68, 109, 103, 77),
    *(24, 35, 55, 64, 81, 104, 113, 92),
    *(49, 64, 78, 87, 103, 121, 120, 101),
    *(72, 92, 95, 98, 112, 100, 103, 99),
)
"""ITU-T T.81, Annex K, table K.1: the steps for brightness, those of quality 50."""

FIRST_CODES = (0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
"""K.3.3.1: how many codes for a block's first number are 1, 2, 3 … 16 bits long, for the lengths
0 to 11 in turn."""
WAVE_CODES = (0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125)
"""K.3.3.2: how many codes for the other numbers are 1, 2, 3 … 16 bits long."""
WAVE_VALUES = (
    "01020300041105122131410613516107227114328191a1082342b1c11552d1f0"
    "2433627282090a161718191a25262728292a3435363738393a43444546474849"
    "4a535455565758595a636465666768696a737475767778797a83848586878889"
    "8a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5"
    "c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8"
    "f9fa"
)
"""K.3.3.2: what the codes stand for, the shortest first: two hexadecimal digits each, the noughts
before a number and its length in bits."""
BLOCK_ENDS = 0x00
SIXTEEN_NOUGHTS = 0xF0

QUALITIES = (1, 100)
"""The least and the most the quality can be."""
WAYS = ("quality", "waves")
"""How a picture's waves are thinned out: rounded as a file does it, or only the first ones kept."""


@dataclass(frozen=True)
class Task:
    """What the page opens with: the picture, how its waves are thinned out (:data:`WAYS`), the
    quality and the number of waves."""

    picture: str = "lake"
    way: str = "quality"
    quality: int = 50
    waves: int = 6

    def __post_init__(self) -> None:
        if self.picture not in NAMES:
            raise ValueError(f"no picture is called {self.picture!r}")
        if self.way not in WAYS:
            raise ValueError(f"no way is called {self.way!r}")


@dataclass(frozen=True)
class Result:
    """A picture after its waves were thinned out."""

    samples: tuple[int, ...]
    """The grey steps that come back."""
    kept: tuple[tuple[float, ...], ...]
    """Each block's 64 strengths as they are left."""
    share: float
    """The share of the numbers that are not nought, or that were kept."""
    bits: int | None
    """What a file needs for the rounded numbers; ``None`` where nothing was rounded."""
    error: float
    """By how many grey steps a point is off on average."""


# ── the waves ────────────────────────────────────────────────────────────────


def _cosines() -> tuple[float, ...]:
    """cos(k π / 16) for k from 0 to 31, by halving angles."""
    c4 = sqrt(0.5)
    c2, c6 = sqrt((1 + c4) / 2), sqrt((1 - c4) / 2)
    quarter = (1.0, sqrt((1 + c2) / 2), c2, sqrt((1 + c6) / 2), c4, sqrt((1 - c6) / 2), c6, sqrt((1 - c2) / 2))
    half = (*quarter, 0.0, *(-c for c in reversed(quarter[1:])))
    return (*half, *(-c for c in half))


COSINES = _cosines()
_TABLE = tuple((sqrt(0.5) if u == 0 else COSINES[(2 * x + 1) * u % 32]) / 2 for u in range(SIDE) for x in range(SIDE))


def _zigzag() -> tuple[int, ...]:
    """§A.3.6: along the diagonals from the slowest wave to the quickest, turning at each end."""
    places = sorted(
        ((u, v) for v in range(SIDE) for u in range(SIDE)),
        key=lambda p: (p[0] + p[1], p[1] if (p[0] + p[1]) % 2 else p[0]),
    )
    return tuple(v * SIDE + u for u, v in places)


ZIGZAG = _zigzag()
"""The place of each wave, ``8 v + u``, in the order a file writes them."""


def _checked(numbers: Sequence[float]) -> Sequence[float]:
    if len(numbers) != WAVES:
        raise ValueError(f"a block has {WAVES} numbers, not {len(numbers)}")
    return numbers


def forward(samples: Sequence[float]) -> tuple[float, ...]:
    """The 64 strengths of a block's waves, ``8 v + u`` the place of the wave with ``u`` half turns
    across and ``v`` down."""
    _checked(samples)
    table, lines = _TABLE, []
    for y in range(SIDE):
        row = [samples[y * SIDE + x] - MIDDLE for x in range(SIDE)]
        for u in range(SIDE):
            total = 0.0
            for x in range(SIDE):
                total += row[x] * table[u * SIDE + x]
            lines.append(total)
    out = []
    for v in range(SIDE):
        for u in range(SIDE):
            total = 0.0
            for y in range(SIDE):
                total += lines[y * SIDE + u] * table[v * SIDE + y]
            out.append(total)
    return tuple(out)


def inverse(strengths: Sequence[float]) -> tuple[float, ...]:
    """The block the waves add up to, before it is rounded to grey steps."""
    _checked(strengths)
    table, lines = _TABLE, []
    for v in range(SIDE):
        for x in range(SIDE):
            total = 0.0
            for u in range(SIDE):
                total += strengths[v * SIDE + u] * table[u * SIDE + x]
            lines.append(total)
    out = []
    for y in range(SIDE):
        for x in range(SIDE):
            total = 0.0
            for v in range(SIDE):
                total += lines[v * SIDE + x] * table[v * SIDE + y]
            out.append(total + MIDDLE)
    return tuple(out)


@cache
def strengths_of(name: str) -> tuple[tuple[float, ...], ...]:
    """The strengths of every block of a picture, line by line from the upper left."""
    whole = picture(name)
    return tuple(
        forward([whole.samples[(top + y) * whole.width + left + x] for y in range(SIDE) for x in range(SIDE)])
        for top in range(0, whole.height, SIDE)
        for left in range(0, whole.width, SIDE)
    )


# ── the rounding and the bits ────────────────────────────────────────────────


def steps_at(quality: int) -> tuple[int, ...]:
    """The 64 steps of a quality, as the Independent JPEG Group's ``jpeg_quality_scaling`` and
    ``jpeg_add_quant_table`` scale them: whole numbers from 1 to 255."""
    if not QUALITIES[0] <= quality <= QUALITIES[1]:
        raise ValueError(f"the quality goes from {QUALITIES[0]} to {QUALITIES[1]}, not {quality}")
    percent = 5000 // quality if quality < 50 else 200 - 2 * quality
    return tuple(min(255, max(1, (step * percent + 50) // 100)) for step in STEPS)


def rounded(strengths: Sequence[float], steps: Sequence[int]) -> tuple[int, ...]:
    """How many steps each strength comes nearest to."""
    return tuple(floor(s / step + 0.5) for s, step in zip(_checked(strengths), steps, strict=True))


def _lengths(counts: Sequence[int], values: Sequence[int]) -> dict[int, int]:
    lengths = [bits for bits, count in enumerate(counts, start=1) for _ in range(count)]
    return dict(zip(values, lengths, strict=True))


_FIRST = _lengths(FIRST_CODES, range(12))
_WAVE = _lengths(WAVE_CODES, bytes.fromhex(WAVE_VALUES))


def block_bits(numbers: Sequence[int], previous: int = 0) -> int:
    """The bits of one block: ``numbers`` as :func:`rounded` gives them, ``previous`` the first
    number of the block before."""
    ordered = [int(_checked(numbers)[place]) for place in ZIGZAG]
    length = abs(ordered[0] - previous).bit_length()
    bits = _FIRST[length] + length
    noughts = 0
    for number in ordered[1:]:
        if number == 0:
            noughts += 1
            continue
        while noughts > 15:
            bits += _WAVE[SIXTEEN_NOUGHTS]
            noughts -= 16
        length = abs(number).bit_length()
        bits += _WAVE[16 * noughts + length] + length
        noughts = 0
    return bits + (_WAVE[BLOCK_ENDS] if noughts else 0)


# ── a whole picture ──────────────────────────────────────────────────────────


def _put_together(whole: Picture, blocks: Sequence[Sequence[float]]) -> tuple[int, ...]:
    """The grey steps of a picture from its blocks' waves, whole numbers from 0 to 255."""
    samples = [0] * (whole.width * whole.height)
    across = whole.width // SIDE
    for index, strengths in enumerate(blocks):
        top, left = index // across * SIDE, index % across * SIDE
        for place, grey in enumerate(inverse(strengths)):
            at = (top + place // SIDE) * whole.width + left + place % SIDE
            samples[at] = min(WHITE, max(0, floor(grey + 0.5)))
    return tuple(samples)


def _off(whole: Picture, samples: Sequence[int]) -> float:
    return sum(abs(a - b) for a, b in zip(whole.samples, samples, strict=True)) / len(samples)


def saved(name: str, quality: int) -> Result:
    """The picture as a file of this quality gives it back."""
    whole, steps = picture(name), steps_at(quality)
    numbers = [rounded(strengths, steps) for strengths in strengths_of(name)]
    kept = tuple(tuple(float(n * step) for n, step in zip(block, steps, strict=True)) for block in numbers)
    before = [whole.previous, *(block[0] for block in numbers)]
    samples = _put_together(whole, kept)
    return Result(
        samples=samples,
        kept=kept,
        share=sum(n != 0 for block in numbers for n in block) / len(samples),
        bits=sum(block_bits(block, last) for block, last in zip(numbers, before, strict=False)),
        error=_off(whole, samples),
    )


def first_waves(name: str, waves: int) -> Result:
    """The picture from the first ``waves`` of every block's 64, in zigzag order, none rounded."""
    if not 1 <= waves <= WAVES:
        raise ValueError(f"a block has 1 to {WAVES} waves, not {waves}")
    chosen = set(ZIGZAG[:waves])
    kept = tuple(
        tuple(s if place in chosen else 0.0 for place, s in enumerate(strengths)) for strengths in strengths_of(name)
    )
    samples = _put_together(picture(name), kept)
    return Result(samples=samples, kept=kept, share=waves / WAVES, bits=None, error=_off(picture(name), samples))


def result(task: Task) -> Result:
    """What the page shows for a task."""
    if task.way == "quality":
        return saved(task.picture, task.quality)
    return first_waves(task.picture, task.waves)
