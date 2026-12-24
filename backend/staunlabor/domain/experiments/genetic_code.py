"""Three letters, one building block: how a cell reads a strand of RNA in words of three
letters, what one wrong letter does, and how the words lie in the table (the page ``codon``).

**The reading.** Four letters give ``4ⁿ`` words of ``n``; twenty amino acids and a word for the
end need 21, so 16 words of two are too few and 64 of three are enough. The table is the standard
code, as NCBI prints it (genetic code 1). A strand is read from its start word on, three letters at
a time, without a gap, to the first stop word or its last whole word (:func:`read`).

**The wrong letter.** The strand is the beginning of a real one, human beta-globin's messenger RNA
(NCBI, ``NM_000518.5``, from its start word on). Its letters are changed, lost and doubled
(:func:`changed`, :func:`lost`, :func:`doubled`), and :func:`compare` says what became of the chain:
how many blocks at the front and at the back are the old ones, and what stands between. Lost letters
shift every later word unless their number is a multiple of three. :func:`census` counts the 549
single wrong letters of all 61 words that mean a block, by the place in the word.

**The table.** Haig and Hurst (1991): a wrong letter costs the square of the difference in *polar
requirement* (Woese's measure of how much an amino acid keeps to water) between the old block and the
new, the mean over all changes from one block's word to another's, those that change nothing with
them, those to a stop word left out (:func:`cost`). Their random codes keep the groups of words that
mean the same and deal the twenty amino acids out to them anew (:func:`batch`). Their amino acids'
values are those printed by Geyer and Madany Mamlouk (2018, Table 1).

**What it leaves out.** Splicing, the ribosome's search for its start word (the page keeps that word
fixed), what a chain does once folded, how often each wrong letter happens (Freeland and Hurst, 1998,
weighted them and found one random code in a million better; here all count alike), the other codes
that mitochondria and some microbes use, and the few amino acids beyond the twenty.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import product
from types import MappingProxyType

LETTERS = "UCAG"
#: The standard code in NCBI's order, the third letter fastest; ``*`` ends the chain.
MEANINGS = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG"
CODE = MappingProxyType({"".join(w): m for w, m in zip(product(LETTERS, repeat=3), MEANINGS, strict=True)})
STOP = "*"
WORD = 3
#: Twenty amino acids and one word for the end.
NEEDED = 21

#: Human beta-globin's first twenty words (NCBI, NM_000518.5, letters 51 to 110, T written as U).
STRAND = "AUGGUGCAUCUGACUCCUGAGGAGAAGUCUGCCGUUACUGCCCUGUGGGGCAAGGUGAAC"
#: The first letter after the start word, which the page leaves alone.
FIRST_PLACE = 4
LEAST_LETTERS, MOST_LETTERS = 54, 66
#: The place the page starts at: the third letter of CUG, whose every change leaves leucine.
EXHIBIT_PLACE = 12
#: The place whose A becomes a U in sickle-cell haemoglobin: the middle of the seventh word.
SICKLE_PLACE = 20

#: The amino acids' polar requirement, as Geyer and Madany Mamlouk (2018) print Woese's values.
POLAR = MappingProxyType(
    {
        **{"A": 7.0, "R": 9.1, "N": 10.0, "D": 13.0, "C": 4.8, "Q": 8.6, "E": 12.5, "G": 7.9, "H": 8.4, "I": 4.9},
        **{"L": 4.9, "K": 10.1, "M": 5.3, "F": 5.0, "P": 6.6, "S": 7.5, "T": 6.6, "W": 5.2, "Y": 5.4, "V": 5.6},
    }
)
BLOCKS = "ARNDCQEGHILKMFPSTWYV"

#: Random codes to a press, as many as Haig and Hurst drew in all; and the presses the page allows.
DRAWS = 10_000
MOST_ROUNDS = 30
#: Haig and Hurst's paper: the first round's seed; each later round takes the next.
EXHIBIT_SEED = 1991
#: The heap's bins, in squares of the polar requirement; what lies outside counts in the end bins.
BIN_FROM, BIN_WIDTH, BINS = 4.0, 0.5, 24

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """What the page starts with: its strand, the letter looked at (from 1), and the rounds of random codes."""

    strand: str = STRAND
    place: int = EXHIBIT_PLACE
    rounds: int = 1

    def __post_init__(self) -> None:
        check_strand(self.strand)
        check_place(self.strand, self.place)
        if isinstance(self.rounds, bool) or not isinstance(self.rounds, int) or not 1 <= self.rounds <= MOST_ROUNDS:
            raise ValueError(f"1 to {MOST_ROUNDS} rounds are drawn")


@dataclass(frozen=True)
class Reading:
    #: The whole words up to the first stop word, which is the last of them if there is one.
    words: tuple[str, ...]
    #: Their blocks, a letter each, without the stop.
    chain: str
    stopped: bool


@dataclass(frozen=True)
class Outcome:
    chain: str
    stopped: bool
    #: Letters lost or added, their number no multiple of three: the later words are others.
    shifted: bool
    #: The old chain's blocks still there from the front, and from the back.
    front: int
    back: int
    #: What stands between them, in the old chain and in the new.
    gone: str
    fresh: str


@dataclass(frozen=True)
class Tally:
    """Wrong letters that leave the block, change it, and end the chain."""

    same: int
    other: int
    stop: int


@dataclass(frozen=True)
class Heap:
    """Random codes heaped up by their cost."""

    bins: tuple[int, ...]
    #: Those that cost less than the real one.
    better: int
    drawn: int
    total: float


def check_strand(strand: str) -> None:
    if not LEAST_LETTERS <= len(strand) <= MOST_LETTERS or not set(strand) <= set(LETTERS):
        raise ValueError(f"a strand has {LEAST_LETTERS} to {MOST_LETTERS} letters of {LETTERS}")
    if not strand.startswith(STRAND[:WORD]):
        raise ValueError("the start word stays")


def check_place(strand: str, place: int) -> None:
    if isinstance(place, bool) or not isinstance(place, int) or not FIRST_PLACE <= place <= len(strand):
        raise ValueError("a place is a letter after the start word")


def words_of(length: int) -> int:
    """How many words of ``length`` letters there are."""
    if length < 0:
        raise ValueError("a word has no fewer than no letters")
    return len(LETTERS) ** length


def changed(strand: str, place: int, letter: str) -> str:
    """The strand with another letter at ``place``, counted from 1."""
    check_place(strand, place)
    if len(letter) != 1 or letter not in LETTERS:
        raise ValueError(f"a letter is one of {LETTERS}")
    return strand[: place - 1] + letter + strand[place:]


def lost(strand: str, place: int) -> str:
    """The strand without the letter at ``place``."""
    check_place(strand, place)
    return strand[: place - 1] + strand[place:]


def doubled(strand: str, place: int) -> str:
    """The strand with the letter at ``place`` standing twice."""
    check_place(strand, place)
    return strand[:place] + strand[place - 1 :]


def read(strand: str) -> Reading:
    """The strand read from its first letter, to the first stop word or the last whole word."""
    words: list[str] = []
    chain = ""
    for at in range(0, len(strand) - WORD + 1, WORD):
        word = strand[at : at + WORD]
        words.append(word)
        if CODE[word] == STOP:
            return Reading(tuple(words), chain, True)
        chain += CODE[word]
    return Reading(tuple(words), chain, False)


def compare(strand: str) -> Outcome:
    """What the strand's chain has left of the old one's, from the front and, if the words are not
    shifted and the chain was not cut, from the back."""
    check_strand(strand)
    old, new = read(STRAND).chain, read(strand)
    shifted = (len(strand) - len(STRAND)) % WORD != 0
    short = min(len(old), len(new.chain))
    front = 0
    while front < short and old[front] == new.chain[front]:
        front += 1
    back = 0
    if not shifted and not new.stopped:
        while back < short - front and old[-1 - back] == new.chain[-1 - back]:
            back += 1
    gone, fresh = old[front : len(old) - back], new.chain[front : len(new.chain) - back]
    return Outcome(new.chain, new.stopped, shifted, front, back, gone, fresh)


def kind_of(word: str, meant: str) -> str:
    """What a change from ``word`` to ``meant`` does: "same", "other" or "stop"."""
    if CODE[meant] == CODE[word]:
        return "same"
    return "stop" if CODE[meant] == STOP else "other"


def neighbours(word: str) -> tuple[str, ...]:
    """The nine words one wrong letter away, place by place."""
    return tuple(word[:i] + letter + word[i + 1 :] for i in range(WORD) for letter in LETTERS if letter != word[i])


def tally(word: str) -> Tally:
    """The nine wrong letters of one word."""
    kinds = [kind_of(word, near) for near in neighbours(word)]
    return Tally(kinds.count("same"), kinds.count("other"), kinds.count("stop"))


def census() -> tuple[Tally, Tally, Tally]:
    """All single wrong letters of the 61 words that mean a block, by their place in the word."""
    found: list[list[str]] = [[], [], []]
    for word, block in CODE.items():
        if block != STOP:
            for i, near in enumerate(neighbours(word)):
                found[i // (len(LETTERS) - 1)].append(kind_of(word, near))
    first, second, third = (Tally(k.count("same"), k.count("other"), k.count("stop")) for k in found)
    return first, second, third


def _borders() -> tuple[tuple[tuple[int, int, int], ...], int]:
    """How often one wrong letter leads from one group of words to another, by pairs of groups, either
    way round; and all changes from a block's word to a block's word, within a group too."""
    pairs: dict[tuple[int, int], int] = {}
    count = 0
    for word, block in CODE.items():
        if block == STOP:
            continue
        for near in neighbours(word):
            if CODE[near] == STOP:
                continue
            count += 1
            a, b = sorted((BLOCKS.index(block), BLOCKS.index(CODE[near])))
            if a != b:
                pairs[a, b] = pairs.get((a, b), 0) + 1
    return tuple((a, b, n) for (a, b), n in sorted(pairs.items())), count


BORDERS, CHANGES = _borders()


def cost(values: tuple[float, ...] | list[float]) -> float:
    """What a wrong letter costs on average if the group of ``BLOCKS[i]`` means a block of the polar
    requirement ``values[i]``."""
    total = 0.0
    for a, b, n in BORDERS:
        gap = values[a] - values[b]
        total += n * gap * gap
    return total / CHANGES


NATURAL = cost([POLAR[block] for block in BLOCKS])


def expected_cost() -> float:
    """The mean cost of all ``20!`` codes dealt out: every pair of blocks is as likely at every border."""
    values = [POLAR[block] for block in BLOCKS]
    gaps = [(a - b) ** 2 for a in values for b in values]
    return sum(n for _, _, n in BORDERS) / CHANGES * sum(gaps) / (len(BLOCKS) * (len(BLOCKS) - 1))


def batch(seed: int, count: int = DRAWS) -> Heap:
    """``count`` random codes: the twenty values shuffled again and again (Fisher and Yates, with
    Mulberry32's numbers) and each code's cost laid on the heap."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= DRAWS:
        raise ValueError(f"1 to {DRAWS} codes to a round")
    values = [POLAR[block] for block in BLOCKS]
    bins = [0] * BINS
    better, total, state = 0, 0.0, seed
    for _ in range(count):
        for i in range(len(values) - 1, 0, -1):
            state = (state + _STEP) & _MASK
            t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
            t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
            j = (((t ^ (t >> 14)) & _MASK) * (i + 1)) >> 32
            values[i], values[j] = values[j], values[i]
        price = cost(values)
        total += price
        better += price < NATURAL
        bins[min(BINS - 1, max(0, math.floor((price - BIN_FROM) / BIN_WIDTH)))] += 1
    return Heap(tuple(bins), better, count, total)


def joined(one: Heap, other: Heap) -> Heap:
    """Two heaps as one."""
    bins = tuple(a + b for a, b in zip(one.bins, other.bins, strict=True))
    return Heap(bins, one.better + other.better, one.drawn + other.drawn, one.total + other.total)


def heap(rounds: int) -> Heap:
    """The page's heap after so many rounds."""
    Setup(rounds=rounds)
    pile = batch(EXHIBIT_SEED)
    for i in range(1, rounds):
        pile = joined(pile, batch(EXHIBIT_SEED + i))
    return pile
