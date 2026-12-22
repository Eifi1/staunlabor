"""How much is in a message: Shannon's entropy of a text or of a table of
chances, and Huffman's code, which writes it in the fewest bits that whole
words, one a character, allow.

**The entropy** (:func:`code_of`), as C. E. Shannon defined it ("A
Mathematical Theory of Communication", *Bell System Technical Journal* 27,
379–423 and 623–656, 1948, read from Harvard's copy, sections 6 and 9): a
character of the chance ``p`` carries ``log₂(1/p)`` bits, and a source
``H = −Σ p·log₂ p`` bits a character on average: a fair coin 1, a fair die
``log₂ 6`` = 2.585. For a text the chances are its own characters' shares.

**The code** (:func:`code_of`), as D. A. Huffman built it ("A Method for the
Construction of Minimum-Redundancy Codes", *Proceedings of the IRE* 40,
1098–1101, 1952, read from the scan English Wikipedia links): the two rarest
become one node of their joint weight, again and again, until one is left; a
character's word is the way down from there to it, 0 to one side, 1 to the
other. No word begins another, so a row of bits is read back without gaps
(:func:`decode`). The mean length ``L = Σ p·ℓ`` is the sum of the nodes'
weights over the whole, and no code of whole words does better. It lies in
``H ≤ L < H + 1`` (MacKay, *Information Theory, Inference, and Learning
Algorithms*, 2003, eq. 5.19), ``H`` reached where every chance is a power of a
half (Shannon's A, B, C, D of ½, ¼, ⅛, ⅛: 1.75 bits). The lengths fill the
budget: ``Σ 2^−ℓ = 1`` (Kraft).

**Ties.** Where weights tie, any choice gives the same mean length (Huffman,
p. 1100). Here characters come before nodes, the commoner first, nodes in the
order they were made, which keeps the longest word short (English Wikipedia,
"Huffman coding"); the heavier of a pair takes the 0, and of two alike the
first taken, so Shannon's four letters get his own words 0, 10, 110, 111.
Weights are whole numbers (counts, or the tables' last decimals).

**What the letters weigh** (:data:`TABLES`). German: Beutelspacher's
*Kryptologie* (7th ed. 2005, p. 10) as German Wikipedia's
"Buchstabenhäufigkeit" tables it, ``ä``, ``ö``, ``ü`` counted as ``ae``,
``oe``, ``ue``, its ``ß`` left out: 26 letters, 4.0629 bits, the figure of
German Wikipedia's "Entropie (Informationstheorie)". English: MacKay's table
2.9, 26 letters and the space. Then Shannon's four letters, Huffman's thirteen
messages (his Table I), a fair coin and a fair die.

**The text's bits** (:func:`text_figures`): in UTF-8, eight bits a byte; in
words of one length for its ``k`` different characters, ``⌈log₂ k⌉`` bits
each; in Huffman's; and ``n·H``, below which no code of a word a character
goes. The reader needs the code as well: the tree written bit by bit, 0 a
node, 1 a leaf followed by the character's bytes (Wikipedia, "Huffman coding",
§Decompression), costs ``2k − 1`` bits and the bytes.

**In blocks** (:func:`blocks`). A bent coin holds less than a bit, but a word
has at least one; so ``n`` tosses get one word together, a Huffman code over
the ``2ⁿ`` outcomes, whose mean length a toss lies in ``H ≤ Lₙ/n < H + 1/n``:
as close to ``H`` as one likes (Shannon's Theorem 9; MacKay's exercise 5.21).

**What came before** (:data:`CONTEXTS`, :data:`GUESSED`). Letters of a language
are not drawn one by one: knowing the ones before, the next is easier to guess.
Shannon's figures for English ("Prediction and Entropy of Printed English",
*Bell System Technical Journal* 30, 50–64, 1951) are given, not computed: from
the tables of letters, pairs and triples 4.70, 4.14, 3.56 and 3.3 bits, and
from a person's guesses an upper and a lower bound for each number of letters
known, 1.3 and 0.6 bits with 100 letters known.

**The exhibit's start** (:class:`Choice`). A text (each language's own
sentence, which the page brings), and a coin that falls heads nine times in
ten, in blocks of three (MacKay's).

**What it leaves out.** Codes that adapt as they read or use the letters
before (Lempel and Ziv's, arithmetic coding), which go below the entropy of
single letters; losing something on purpose, as pictures and sound do; what a
message means, which is not measured here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from heapq import heapify, heappop, heappush

#: The most characters a text takes.
MOST_CHARACTERS = 120
#: What the page may take a code of: a text, or one of the tables.
SOURCES = ("text", "german", "english", "shannon", "huffman", "coin", "die")
#: The bent coin's heads, from fair to nearly certain, and the tosses a word takes.
LEAST_SHARE = 0.5
MOST_SHARE = 0.99
MOST_BLOCK = 8
#: Half a surrogate pair alone, as it is counted.
BROKEN = "�"

#: Each table's characters and weights, the commonest first: German in
#: hundredths of a per cent, English in ten-thousandths ("␣" the space),
#: Shannon's in eighths, Huffman's in hundredths.
TABLES: dict[str, tuple[tuple[str, int], ...]] = {
    "german": (
        ("e", 1740), ("n", 978), ("i", 755), ("s", 727), ("r", 700), ("a", 651), ("t", 615), ("d", 508), ("h", 476),
        ("u", 435), ("l", 344), ("c", 306), ("g", 301), ("m", 253), ("o", 251), ("b", 189), ("w", 189), ("f", 166),
        ("k", 121), ("z", 113), ("p", 79), ("v", 67), ("j", 27), ("y", 4), ("x", 3), ("q", 2),
    ),
    "english": (
        (" ", 1928), ("e", 913), ("t", 706), ("o", 689), ("i", 599), ("n", 596), ("a", 575), ("s", 567), ("r", 508),
        ("l", 335), ("u", 334), ("h", 313), ("d", 285), ("c", 263), ("m", 235), ("p", 192), ("f", 173), ("y", 164),
        ("g", 133), ("b", 128), ("w", 119), ("k", 84), ("x", 73), ("v", 69), ("q", 8), ("z", 7), ("j", 6),
    ),
    "shannon": (("A", 4), ("B", 2), ("C", 1), ("D", 1)),
    "huffman": tuple((str(i + 1), w) for i, w in enumerate((20, 18, 10, 10, 10, 6, 6, 4, 4, 4, 4, 3, 1))),
    "coin": (("○", 1), ("●", 1)),
    "die": tuple((str(i), 1) for i in range(1, 7)),
}  # fmt: skip

#: Shannon 1951, 26 letters: bits a letter knowing none of them but their
#: number, their shares, the letter before, the two before.
CONTEXTS = (4.70, 4.14, 3.56, 3.3)
#: Shannon 1951, §6, 27 characters: the column N (one more than the letters
#: known; the last, 100 letters known), the upper and the lower bound in bits.
GUESSED = (
    (1, 4.03, 3.19), (2, 3.42, 2.50), (3, 3.0, 2.1), (4, 2.6, 1.7), (5, 2.7, 1.7), (6, 2.2, 1.3), (7, 2.8, 1.8),
    (8, 1.8, 1.0), (9, 1.9, 1.0), (10, 2.1, 1.0), (11, 2.2, 1.3), (12, 2.3, 1.3), (13, 2.1, 1.2), (14, 1.7, 0.9),
    (15, 2.1, 1.2), (100, 1.3, 0.6),
)  # fmt: skip


def _share(share: float) -> None:
    if not (math.isfinite(share) and LEAST_SHARE <= share <= MOST_SHARE):
        raise ValueError(f"the coin falls heads with a chance from {LEAST_SHARE:g} to {MOST_SHARE:g}")


@dataclass(frozen=True)
class Choice:
    #: What stands on the page: a text or a table.
    source: str = "text"
    #: p: the bent coin's chance of heads.
    share: float = 0.9
    #: n: the tosses that share a word.
    block: int = 3

    def __post_init__(self) -> None:
        if self.source not in SOURCES:
            raise ValueError(f"the page takes one of {', '.join(SOURCES)}")
        _share(self.share)
        if isinstance(self.block, bool) or not isinstance(self.block, int) or not 1 <= self.block <= MOST_BLOCK:
            raise ValueError(f"a word takes 1 to {MOST_BLOCK} tosses")


# ── the code ─────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Merge:
    #: The two nodes joined, the one that takes the 0 first: 0 to k − 1 the
    #: characters, k + j the node merge j made; and their joint weight.
    left: int
    right: int
    weight: float


def _sides(a: tuple[float, int], b: tuple[float, int]) -> tuple[int, int]:
    """Of two nodes taken in this order, which takes the 0, then which the 1: the heavier, of two alike the first."""
    return (b[1], a[1]) if b[0] > a[0] else (a[1], b[1])


def merges_of(weights: tuple[float, ...]) -> tuple[Merge, ...]:
    """Huffman's steps for ``weights`` (the heaviest first): ``k − 1`` merges."""
    if not weights or any(not (math.isfinite(w) and w > 0) for w in weights):
        raise ValueError("a code needs at least one character, each of a weight above naught")
    # A node's number breaks ties: characters before nodes, each in their order.
    heap = [(w, i) for i, w in enumerate(weights)]
    heapify(heap)
    out: list[Merge] = []
    while len(heap) > 1:
        first, second = heappop(heap), heappop(heap)
        out.append(Merge(*_sides(first, second), first[0] + second[0]))
        heappush(heap, (first[0] + second[0], len(weights) + len(out) - 1))
    return tuple(out)


def words_of(count: int, merges: tuple[Merge, ...]) -> tuple[str, ...]:
    """Each character's word: the way down from the last merge, 0 left, 1 right.
    One character alone needs no bit: its word is empty."""
    words = [""] * (count + len(merges))
    for j in range(len(merges) - 1, -1, -1):
        words[merges[j].left] = words[count + j] + "0"
        words[merges[j].right] = words[count + j] + "1"
    return tuple(words[:count])


@dataclass(frozen=True)
class Code:
    #: The characters, the commonest first, their weights and the sum of these.
    symbols: tuple[str, ...]
    weights: tuple[int, ...]
    total: int
    #: What each carries, log₂(1/p), and its Huffman word.
    ideal: tuple[float, ...]
    words: tuple[str, ...]
    merges: tuple[Merge, ...]
    #: H, and L, in bits a character; ⌈log₂ k⌉, a word of one length for all.
    entropy: float
    mean: float
    even: int
    #: Kraft's sum over the words, 1: nothing of the budget left.
    kraft: float


def entropy_of(weights: tuple[float, ...]) -> float:
    """Shannon's ``H = −Σ p·log₂ p`` of the shares ``weights`` make."""
    total = math.fsum(weights)
    return math.fsum(w / total * math.log2(total / w) for w in weights)


def code_of(table: tuple[tuple[str, int], ...]) -> Code:
    """The entropy and Huffman's code of characters and their weights, the heaviest first."""
    weights = tuple(w for _, w in table)
    merges = merges_of(weights)
    total = sum(weights)
    words = words_of(len(weights), merges)
    return Code(
        symbols=tuple(s for s, _ in table),
        weights=weights,
        total=total,
        ideal=tuple(math.log2(total / w) for w in weights),
        words=words,
        merges=merges,
        entropy=entropy_of(weights),
        mean=sum(m.weight for m in merges) / total,
        even=(len(weights) - 1).bit_length(),
        kraft=sum(2.0 ** -len(w) for w in words),
    )


# ── a text ───────────────────────────────────────────────────────────────────


def clean_text(text: str) -> str:
    """The text as it is counted: half a surrogate pair alone as "�", cut after
    :data:`MOST_CHARACTERS` characters."""
    return "".join(BROKEN if 0xD800 <= ord(ch) <= 0xDFFF else ch for ch in text[:MOST_CHARACTERS])


def tally(text: str) -> tuple[tuple[str, int], ...]:
    """The cleaned text's characters and how often each comes, the commonest
    first, equally common ones in Unicode's order."""
    counts: dict[str, int] = {}
    for ch in clean_text(text):
        counts[ch] = counts.get(ch, 0) + 1
    return tuple(sorted(counts.items(), key=lambda item: (-item[1], ord(item[0]))))


@dataclass(frozen=True)
class TextFigures:
    #: n, the text's characters, and k, the different ones.
    characters: int
    kinds: int
    #: The text's bits: in UTF-8, in words of one length, in Huffman's words, and n·H.
    utf8: int
    even: int
    huffman: int
    least: float
    #: The bits that tell the reader the code.
    table: int


def text_figures(text: str, code: Code) -> TextFigures:
    """What ``text`` (cleaned) takes, ``code`` being its own."""
    n = code.total
    return TextFigures(
        characters=n,
        kinds=len(code.symbols),
        utf8=8 * len(clean_text(text).encode("utf-8")),
        even=n * code.even,
        huffman=sum(w * len(word) for w, word in zip(code.weights, code.words, strict=True)),
        least=n * code.entropy,
        table=2 * len(code.symbols) - 1 + 8 * sum(len(s.encode("utf-8")) for s in code.symbols),
    )


def encode(text: str, code: Code) -> str:
    """The cleaned text in ``code``'s words, one after the other, no gaps."""
    word = dict(zip(code.symbols, code.words, strict=True))
    try:
        return "".join(word[ch] for ch in clean_text(text))
    except KeyError:
        raise ValueError("the code has no word for a character of the text") from None


def decode(bits: str, count: int, code: Code) -> str:
    """The first ``count`` characters ``bits`` spell, read from the left: a
    word is over as soon as it is one, since none begins another."""
    symbol = dict(zip(code.words, code.symbols, strict=True))
    out: list[str] = []
    at = 0
    while len(out) < count:
        end = at
        while bits[at:end] not in symbol:
            end += 1
            if end > len(bits):
                raise ValueError("the bits end within a word")
        out.append(symbol[bits[at:end]])
        at = end
    return "".join(out)


# ── the bent coin in blocks ──────────────────────────────────────────────────


@dataclass(frozen=True)
class Blocks:
    #: H of one toss, and the tosses a word takes.
    entropy: float
    block: int
    #: Lₙ/n, the bits a toss for words of 1, 2, … :data:`MOST_BLOCK` tosses.
    per_toss: tuple[float, ...]
    #: The words of the block set, 2ⁿ, the shortest one's bits and the longest's.
    words: int
    shortest: int
    longest: int


def outcomes(share: float, block: int) -> tuple[float, ...]:
    """The chances of the ``2ⁿ`` rows of ``block`` tosses, the likeliest first:
    those with ``t`` tails, ``C(n, t)`` of them, ``p^(n−t)·(1 − p)^t`` each."""
    chances: list[float] = []
    for tails in range(block + 1):
        chance = 1.0
        for i in range(block):
            chance *= share if i < block - tails else 1 - share
        chances += [chance] * math.comb(block, tails)
    return tuple(chances)


def blocks(share: float, block: int) -> Blocks:
    """The bent coin's tosses, a Huffman word for every ``n`` of them."""
    choice = Choice(share=share, block=block)
    per_toss: list[float] = []
    lengths = [0]
    for n in range(1, MOST_BLOCK + 1):
        chances = outcomes(choice.share, n)
        merges = merges_of(chances)
        per_toss.append(math.fsum(m.weight for m in merges) / n)
        if n == choice.block:
            lengths = [len(w) for w in words_of(len(chances), merges)]
    return Blocks(
        entropy=entropy_of((share, 1 - share)),
        block=block,
        per_toss=tuple(per_toss),
        words=len(lengths),
        shortest=min(lengths),
        longest=max(lengths),
    )
