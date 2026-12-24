"""Shorter without loss: the two tricks of a zip file, on a text short enough to
follow, down to the last bit: what stood there before is pointed at, and what
comes often gets a short word.

**Pointers** (:func:`tokens_of`), after J. Ziv and A. Lempel's method of 1977 as
RFC 1951 (P. Deutsch, "DEFLATE Compressed Data Format Specification version
1.3", 1996) uses it: a piece of 3 to 258 bytes that stands up to 32,768 bytes
earlier is replaced by a pair, how far back and how many. The piece may run into
itself: "Blah blah blah blah blah!" is ``Blah b``, then "5 back, 18 long", then
``!`` (A. Feldspar, "An Explanation of the Deflate Algorithm", 1997). At every
place the longest piece is taken, of two alike the nearer.

**Short words** (:func:`code_lengths`, :func:`words_of`). Bytes and pointers are
written in code words of a whole number of bits, none the beginning of another:
in RFC 1951's fixed table (a common letter 8 bits), or in a table made for the
text, Huffman's (the exhibit ``entropy`` builds his tree), which must then stand
in the file as well. Deflate caps a word at 15 bits, and at 7 in the table's own
table, so the lengths come from the package-merge method, which finds the best
ones under a cap (L. L. Larmore and D. S. Hirschberg, 1990; Wikipedia,
"Package-merge algorithm"); where the cap does not bind they are Huffman's.

**The file** (:func:`pack`). Of the ways to write it (the fixed table or one of
its own, with pointers or without, or the bytes as they are behind a head of 40
bits) the shortest is taken. The bits are Deflate's own, one block: any unzip
program reads them, and the tests have ``zlib`` do so; :func:`unpack` is the way
back the page shows. The parts are weighed apart in :func:`figures`: only the
short words, only the pointers (in the fixed table), and both.

**Again** (:func:`passes`). A file packed once is packed again, and again.

**Who can be shortened** (:func:`rarity`). There are ``256ⁿ`` files of ``n``
bytes, and only ``1 + 256 + … + 256ⁿ⁻ᵏ`` at least ``k`` bytes shorter, fewer than
``256ⁿ⁻ᵏ⁺¹/255``. Each short file unpacks to one long one, so of all files of a
length fewer than one in ``255·256ᵏ⁻¹`` can be made ``k`` bytes shorter by any one
method: one in 255 by a byte.

**The exhibit's start** (:class:`Choice`): a text (each language's own, which the
page brings), pointers as far back as the page lets them.

**What it leaves out.** The file's envelope (name, date, check sum: a ``.zip`` is
longer than the block shown); the search for a better cut than the longest piece
first, which real programs do, so their files may be a little shorter; several
blocks with a table each; and every way of losing something on purpose.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The most characters a text takes, and the furthest the page lets a pointer reach, in bytes.
MOST_CHARACTERS = 300
MOST_BACK = 1000
#: RFC 1951: a pointer copies 3 to 258 bytes, from up to 32,768 back.
SHORTEST = 3
LONGEST = 258
WINDOW = 32768
#: What the page may pack: a text, Feldspar's line, one letter 300 times, or drawn letters.
SOURCES = ("text", "blah", "run", "letters")
#: How often a file is packed again.
PASSES = 5
#: Half a surrogate pair alone, as it is counted.
BROKEN = "�"
#: The last source: 120 letters drawn once, each of the 26 alike.
SAMPLES = {
    "blah": "Blah blah blah blah blah!",
    "run": "a" * 300,
    "letters": "ohrospreiuxylzblhuzgjkqbowgayfjrukmzcpwqoangcottgzbqlqarzktxinjfgzfryqrvpmlohvuptfenswymkstaqawfjssvrjqwkevgmgefobadnnkp",
}

#: The word that ends a block, and the first length's.
END = 256
#: RFC 1951, 3.2.5: the first length and the extra bits of the codes 257 to 285,
#: the first distance and the extra bits of the codes 0 to 29.
LENGTH_FROM = (3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195,
               227, 258)  # fmt: skip
LENGTH_EXTRA = (0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0)
BACK_FROM = (1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073,
             4097, 6145, 8193, 12289, 16385, 24577)  # fmt: skip
BACK_EXTRA = (0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13)
#: RFC 1951, 3.2.6: the fixed table's word lengths, for 0 to 287 and for the distances.
FIXED = (8,) * 144 + (9,) * 112 + (7,) * 24 + (8,) * 8
FIXED_BACK = (5,) * 32
#: RFC 1951, 3.2.7: the order the table's own table stands in, and the caps on a word.
TABLE_ORDER = (16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15)
MOST_BITS = 15
MOST_TABLE_BITS = 7


@dataclass(frozen=True)
class Choice:
    #: What stands on the page.
    source: str = "text"
    #: How far back a pointer may reach, in bytes; naught: no pointers.
    back: int = MOST_BACK

    def __post_init__(self) -> None:
        if self.source not in SOURCES:
            raise ValueError(f"the page takes one of {', '.join(SOURCES)}")
        _reach(self.back, MOST_BACK)


def _reach(back: int, most: int) -> None:
    if isinstance(back, bool) or not isinstance(back, int) or not 0 <= back <= most:
        raise ValueError(f"a pointer reaches 0 to {most} whole bytes back")


def clean_text(text: str) -> str:
    """The text as it is packed: half a surrogate pair alone as "�", cut after
    :data:`MOST_CHARACTERS` characters."""
    return "".join(BROKEN if 0xD800 <= ord(ch) <= 0xDFFF else ch for ch in text[:MOST_CHARACTERS])


# ── pointers ─────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Token:
    #: Where in the data it stands, and how many bytes it gives.
    at: int
    length: int
    #: How far back it copies from; 0: the byte itself.
    back: int


def tokens_of(data: bytes, back: int = WINDOW) -> tuple[Token, ...]:
    """The data as bytes and pointers: at each place the longest piece that
    stands up to ``back`` bytes earlier, the nearest of the longest."""
    _reach(back, WINDOW)
    out: list[Token] = []
    at = 0
    while at < len(data):
        most = min(LONGEST, len(data) - at)
        length = best = 0
        for d in range(1, min(back, at) + 1):
            run = 0
            while run < most and data[at + run] == data[at + run - d]:
                run += 1
            if run > length:
                length, best = run, d
            if length == most:
                break
        token = Token(at, length, best) if length >= SHORTEST else Token(at, 1, 0)
        out.append(token)
        at += token.length
    return tuple(out)


# ── short words ──────────────────────────────────────────────────────────────


def code_lengths(counts: Sequence[int], most: int) -> tuple[int, ...]:
    """Each symbol's best word length under a cap of ``most`` bits, 0 for one
    that never comes: the package-merge method. One symbol alone gets one bit."""
    leaves = sorted(((c, (s,)) for s, c in enumerate(counts) if c > 0), key=lambda leaf: leaf[0])
    if len(leaves) > 2**most:
        raise ValueError(f"words of {most} bits are too few")
    lengths = [0] * len(counts)
    if len(leaves) == 1:
        lengths[leaves[0][1][0]] = 1
    if len(leaves) < 2:
        return tuple(lengths)
    row = leaves
    for _ in range(most - 1):
        pairs = [(row[i][0] + row[i + 1][0], row[i][1] + row[i + 1][1]) for i in range(0, len(row) - 1, 2)]
        row = sorted(leaves + pairs, key=lambda item: item[0])
    for _, symbols in row[: 2 * len(leaves) - 2]:
        for s in symbols:
            lengths[s] += 1
    return tuple(lengths)


def words_of(lengths: Sequence[int]) -> tuple[str, ...]:
    """The words the lengths alone fix (RFC 1951, 3.2.2): shorter ones first,
    of one length in the symbols' order, each the last one plus one."""
    words = [""] * len(lengths)
    code = 0
    for bits in range(1, max(lengths, default=0) + 1):
        code <<= 1
        for symbol, length in enumerate(lengths):
            if length == bits:
                words[symbol] = format(code, f"0{bits}b")
                code += 1
    return tuple(words)


def _number(value: int, bits: int) -> str:
    """A number in ``bits`` bits, the least first, as Deflate writes all but its words."""
    return "".join(str(value >> i & 1) for i in range(bits))


def _slot(value: int, firsts: Sequence[int]) -> int:
    """The last of ``firsts`` that ``value`` reaches."""
    return max(i for i, first in enumerate(firsts) if first <= value)


def _symbols(data: bytes, tokens: Sequence[Token]) -> tuple[list[int], list[int]]:
    """How often each byte, end and length code comes, and each distance code."""
    counts, backs = [0] * 286, [0] * 30
    counts[END] = 1
    for token in tokens:
        if token.back:
            counts[END + 1 + _slot(token.length, LENGTH_FROM)] += 1
            backs[_slot(token.back, BACK_FROM)] += 1
        else:
            counts[data[token.at]] += 1
    return counts, backs


def _runs(lengths: Sequence[int]) -> list[tuple[int, str]]:
    """The word lengths as RFC 1951, 3.2.7 shortens them: 16 repeats the last
    one 3 to 6 times, 17 and 18 stand for 3 to 10 and 11 to 138 naughts."""
    out: list[tuple[int, str]] = []
    at = 0
    while at < len(lengths):
        run = 1
        while at + run < len(lengths) and lengths[at + run] == lengths[at]:
            run += 1
        if lengths[at] == 0 and run >= 3:
            run = min(run, 138)
            out.append((17, _number(run - 3, 3)) if run <= 10 else (18, _number(run - 11, 7)))
        elif lengths[at] and run >= 4:
            run = min(run, 7)
            out += [(lengths[at], ""), (16, _number(run - 4, 2))]
        else:
            run = 1
            out.append((lengths[at], ""))
        at += run
    return out


def _table(lengths: Sequence[int], backs: Sequence[int]) -> str:
    """A table of its own, as it stands in the file before the text."""
    used = max(s for s, bits in enumerate(lengths) if bits) + 1
    used_backs = max((s for s, bits in enumerate(backs) if bits), default=0) + 1
    runs = _runs([*lengths[:used], *backs[:used_backs]])
    counts = [0] * 19
    for symbol, _ in runs:
        counts[symbol] += 1
    own = code_lengths(counts, MOST_TABLE_BITS)
    words = words_of(own)
    last = max(i for i, symbol in enumerate(TABLE_ORDER) if own[symbol])
    kept = max(4, last + 1)
    head = _number(used - 257, 5) + _number(used_backs - 1, 5) + _number(kept - 4, 4)
    head += "".join(_number(own[symbol], 3) for symbol in TABLE_ORDER[:kept])
    return head + "".join(words[symbol] + extra for symbol, extra in runs)


# ── the file ─────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class File:
    #: "fixed", "own" (a table of its own) or "stored" (the bytes as they are).
    kind: str
    tokens: tuple[Token, ...]
    #: The block, bit by bit, in the order they are read.
    bits: str
    #: The bits before the first token (the kind, and the table), and each token's.
    head: int
    spent: tuple[int, ...]


def _written(data: bytes, tokens: tuple[Token, ...], own: bool) -> File:
    """The tokens in one of the two tables."""
    counts, backs = _symbols(data, tokens)
    lengths = code_lengths(counts, MOST_BITS) if own else FIXED
    back_lengths = code_lengths(backs, MOST_BITS) if own else FIXED_BACK
    words, back_words = words_of(lengths), words_of(back_lengths)
    # The first bit: the last block. The two after it: the kind.
    head = "1" + _number(2 if own else 1, 2) + (_table(lengths, back_lengths) if own else "")
    parts: list[str] = []
    for token in tokens:
        if not token.back:
            parts.append(words[data[token.at]])
            continue
        n, d = _slot(token.length, LENGTH_FROM), _slot(token.back, BACK_FROM)
        part = words[END + 1 + n] + _number(token.length - LENGTH_FROM[n], LENGTH_EXTRA[n])
        parts.append(part + back_words[d] + _number(token.back - BACK_FROM[d], BACK_EXTRA[d]))
    bits = head + "".join(parts) + words[END]
    return File("own" if own else "fixed", tokens, bits, len(head), tuple(len(p) for p in parts))


def _stored(data: bytes) -> File:
    """The bytes as they are, behind the kind, the room up to a whole byte, and their number twice."""
    head = "1" + "0" * 7 + _number(len(data), 16) + _number(len(data) ^ 0xFFFF, 16)
    bits = head + "".join(_number(b, 8) for b in data)
    return File("stored", tokens_of(data, 0), bits, len(head), (8,) * len(data))


def pack(data: bytes, back: int = WINDOW) -> File:
    """The shortest of Deflate's ways to write the data in one block."""
    if len(data) > 0xFFFF:
        raise ValueError("one block holds at most 65535 bytes")
    pointed, plain = tokens_of(data, back), tokens_of(data, 0)
    ways = (
        _written(data, pointed, False),
        _written(data, pointed, True),
        _written(data, plain, True),
        _written(data, plain, False),
        _stored(data),
    )
    return min(ways, key=lambda way: len(way.bits))


def bytes_of(bits: str) -> bytes:
    """The bits as bytes, each byte's least bit first, the last filled with naughts."""
    return bytes(int(bits[i : i + 8][::-1], 2) for i in range(0, len(bits), 8))


# ── the way back ─────────────────────────────────────────────────────────────


class _Reader:
    """Reads a file's bits from the front."""

    def __init__(self, data: bytes) -> None:
        self.bits = "".join(_number(b, 8) for b in data)
        self.at = 0

    def take(self, count: int) -> str:
        if self.at + count > len(self.bits):
            raise ValueError("the file ends too early")
        self.at += count
        return self.bits[self.at - count : self.at]

    def number(self, count: int) -> int:
        return int(self.take(count)[::-1] or "0", 2)

    def symbol(self, words: dict[str, int]) -> int:
        """The next word's symbol: over as soon as it is one, since none begins another."""
        word = ""
        while word not in words:
            word += self.take(1)
            if len(word) > MOST_BITS:
                raise ValueError("no such word in the table")
        return words[word]


def _lookup(lengths: Sequence[int]) -> dict[str, int]:
    return {word: symbol for symbol, word in enumerate(words_of(lengths)) if word}


def _read_table(reader: _Reader) -> tuple[list[int], list[int]]:
    used, used_backs, kept = reader.number(5) + 257, reader.number(5) + 1, reader.number(4) + 4
    own = [0] * 19
    for symbol in TABLE_ORDER[:kept]:
        own[symbol] = reader.number(3)
    words = _lookup(own)
    lengths: list[int] = []
    while len(lengths) < used + used_backs:
        symbol = reader.symbol(words)
        if symbol < 16:
            lengths.append(symbol)
        elif symbol == 16:
            lengths += lengths[-1:] * (reader.number(2) + 3)
        else:
            lengths += [0] * (reader.number(3) + 3 if symbol == 17 else reader.number(7) + 11)
    return lengths[:used], lengths[used:]


def unpack(file: bytes) -> bytes:
    """The data a file of one block stands for."""
    reader = _Reader(file)
    reader.take(1)
    kind = reader.number(2)
    if kind == 0:
        reader.take(5)
        count = reader.number(16)
        reader.take(16)
        return bytes(reader.number(8) for _ in range(count))
    if kind == 3:
        raise ValueError("no such kind of block")
    lengths, backs = (FIXED, FIXED_BACK) if kind == 1 else _read_table(reader)
    words, back_words = _lookup(lengths), _lookup(backs)
    out = bytearray()
    while (symbol := reader.symbol(words)) != END:
        if symbol < END:
            out.append(symbol)
            continue
        n = symbol - END - 1
        length = LENGTH_FROM[n] + reader.number(LENGTH_EXTRA[n])
        d = reader.symbol(back_words)
        back = BACK_FROM[d] + reader.number(BACK_EXTRA[d])
        if back > len(out):
            raise ValueError("a pointer reaches before the start")
        for _ in range(length):
            out.append(out[-back])
    return bytes(out)


# ── what it saves ────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Figures:
    #: The text's bytes; the file's with only the short words, with only the
    #: pointers (in the fixed table), and as it is packed; and that file's bits.
    raw: int
    words: int
    pointers: int
    packed: int
    bits: int
    #: The pointers in the file, the bytes they give, and the bytes it writes out.
    pointed: int
    copied: int
    plain: int
    #: The file's bytes that are the table.
    table: int


def whole_bytes(bits: int) -> int:
    return (bits + 7) // 8


def figures(data: bytes, back: int = WINDOW) -> Figures:
    """What each trick saves alone, and both."""
    file = pack(data, back)
    pointers = [token for token in file.tokens if token.back]
    copied = sum(token.length for token in pointers)
    return Figures(
        raw=len(data),
        words=whole_bytes(len(_written(data, tokens_of(data, 0), True).bits)),
        pointers=whole_bytes(len(_written(data, tokens_of(data, back), False).bits)),
        packed=whole_bytes(len(file.bits)),
        bits=len(file.bits),
        pointed=len(pointers),
        copied=copied,
        plain=len(data) - copied,
        table=whole_bytes(file.head - 3) if file.kind == "own" else 0,
    )


def passes(data: bytes, back: int = WINDOW) -> tuple[int, ...]:
    """The bytes of the data, of its file, of that file's file and so on, :data:`PASSES` times packed."""
    sizes = [len(data)]
    for _ in range(PASSES):
        data = bytes_of(pack(data, back).bits)
        sizes.append(len(data))
    return tuple(sizes)


def rarity(saved: int) -> float:
    """The power of ten ``x`` for which fewer than one in ``10ˣ`` of all files of
    a length can be made ``saved`` bytes shorter: ``255·256^(saved−1)``."""
    if saved < 1:
        raise ValueError("a file is made shorter by at least one byte")
    return math.log10(255) + (saved - 1) * math.log10(256)
