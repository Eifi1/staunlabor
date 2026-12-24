"""Hamming's code: four bits of a message travel with three check bits, and if
any one of the seven flips on the way, the receiver finds which and puts it
right.

**The code** (:func:`encode`), as R. W. Hamming built it ("Error Detecting and
Error Correcting Codes", *Bell System Technical Journal* 29, 147–160, 1950,
read from the Internet Archive's scan, section 3): the seven positions are
numbered 1 to 7; the check positions are 1, 2 and 4, the information positions
3, 5, 6 and 7 (his Table II). The check at position 1 makes the positions
1, 3, 5, 7 even, the one at 2 the positions 2, 3, 6, 7, the one at 4 the
positions 4, 5, 6, 7: each takes the positions whose number, written in binary,
has a 1 in its place. The four bits of the message are read as Hamming's
"decimal value of symbol", the bit at position 3 the eights, the one at 7 the
ones (his Table III; English Wikipedia's "Hamming(7,4)" calls them
``d₁ … d₄``, and its running example 1011 is his symbol 11, ``0110011``).
Drawn as three overlapping circles, one a check, each position lies in the
circles of its number's 1s (Wikipedia's and MacKay's Venn picture).

**The receiver** (:func:`receive`). It counts the 1s in each circle again and
writes, from right to left, a 0 for every even circle and a 1 for every odd
one: the "checking number" (Hamming), the "syndrome" (Wikipedia, MacKay),
which is the flipped position written in binary, naught if none is odd. The
receiver flips that position back. Equally, the syndrome is the exclusive or
of the numbers of the positions that hold a 1 (Wikipedia's "index-XOR").

**Two flips go wrong.** Any two flips make the syndrome the exclusive or of
their two positions, a third position, which the receiver then flips: the word
arrives three bits wrong (MacKay, *Information Theory, Inference, and Learning
Algorithms*, 2003, §1.2). Three flips can leave every circle even and pass
unseen: the fifteen non-zero codewords are the patterns no circle notices
(MacKay's exercise 1.7).

**The eighth bit** (``extra``). Hamming's section 4 adds a position 8 that
makes all eight even. One flip makes it odd, and the syndrome names the flip
(naught: the eighth itself); two flips leave it even with the syndrome not
naught: the receiver knows there are two and mends nothing ("refused").

**The chances** (:func:`chances`). On a line that flips each bit at random with
the chance ``p``, independently (Wikipedia's and MacKay's binary symmetric
channel), a flip pattern of ``w`` bits comes with ``pʷ·(1 − p)ⁿ⁻ʷ``. Every
pattern is decoded (:func:`tally`) and the chances summed by weight: the
message's four bits right, refused, or wrong. The code is linear, so what the
receiver makes of a pattern does not depend on the message; the patterns are
laid on the word of naughts. Without the eighth bit this is MacKay's eq. 1.46,
``p_B = Σ_{r=2}^{7} C(7, r)·pʳ·(1 − p)⁷⁻ʳ``; four bare bits arrive right with
``(1 − p)⁴``.

**A text over the line** (:func:`send`). The visitor's text as UTF-8, each
byte two blocks of four bits (the high four first, each a symbol 0 to 15), sent
once bare and once each block in seven bits. The line's noise: bit ``k`` of a
transmission flips when Mulberry32's draw ``k`` from the seed is below ``p``
(written again here, as the secretary's, so a change there unchecks nothing
here; its 32-bit steps a browser repeats bit for bit). Each character the
visitor typed is shown as its received bytes read as UTF-8, a broken sequence
as "�", a control character as "·".

**The cousins** (:func:`cousins`). Everyday numbers carry a check digit that
finds a mistake but not where it is, as one parity bit does: an ISBN-13's
digits weighted 1, 3, 1, 3 … sum to a multiple of ten (English Wikipedia,
"ISBN", whose example 978-0-306-40615-? gives 93 and the digit 7, and whose
swapped 6 and 1 it does not notice); an IBAN, its first four characters moved
to the end and its letters as 10 to 35, leaves 1 divided by 97 (English
Wikipedia, "International Bank Account Number", the example GB82 WEST 1234 5698
7654 32).

**The exhibit's start** (:class:`Line`). Wikipedia's message 1011, no eighth
bit, a line that flips 2 % of the bits, the seed 1948: chosen, among the
seeds near Hamming's year, as one whose noise leaves every language's sample
text a few letters wrong when bare and none when coded (1950's own noise
breaks one block of seven early on, in every sample).

**What it leaves out.** Noise that flips bits in bursts or more often one way
than the other; erasures (a bit lost rather than flipped); codes that mend two
or more flips (Golay's, BCH, Reed–Solomon); a receiver that asks for the block
again; the time the checks take.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Hamming's (7, 4): seven positions, four of them the message's.
POSITIONS = 7
MESSAGE_BITS = 4
#: The check positions (each checks the positions with its bit) and the message's, d₁ … d₄.
CHECKS = (1, 2, 4)
DATA = (3, 5, 6, 7)
#: Section 4's eighth position, the parity of all the others.
EXTRA = 8
#: The messages four bits can be: Hamming's sixteen symbols.
SYMBOLS = 16
#: The most bytes a text sent over the line takes.
MOST_BYTES = 48
#: The most the line flips: past a half a flipped bit is the likelier.
MOST_NOISE = 0.5
#: The chance MacKay's examples take.
MACKAY_NOISE = 0.1
#: What the page shows for a byte sequence that is no character, and for a control character.
BROKEN = "�"
CONTROL = "·"
#: The cousins' examples, as English Wikipedia gives them: an ISBN's first
#: twelve digits, the same with two neighbours swapped, and an IBAN.
ISBN_EXAMPLE = "978030640615"
ISBN_SWAPPED = "978030640165"
IBAN_EXAMPLE = "GB82WEST12345698765432"
#: The IBAN with its last two digits swapped.
IBAN_SWAPPED = "GB82WEST12345698765423"

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

Word = tuple[int, ...]


def _whole(value: int, lowest: int, highest: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= highest:
        raise ValueError(f"{what} is a whole number from {lowest} to {highest}")


def _noise(p: float) -> None:
    if not (math.isfinite(p) and 0 <= p <= MOST_NOISE):
        raise ValueError(f"the line flips a bit with a chance from naught to {MOST_NOISE:g}")


@dataclass(frozen=True)
class Line:
    #: The message, Hamming's symbol 0 to 15: Wikipedia's 1011.
    message: int = 11
    #: Whether the eighth bit, the parity of all seven, goes along.
    extra: bool = False
    #: p: the chance the line flips a bit.
    noise: float = 0.02
    #: Where the line's noise starts.
    seed: int = 1948

    def __post_init__(self) -> None:
        _whole(self.message, 0, SYMBOLS - 1, "a message")
        if not isinstance(self.extra, bool):
            raise ValueError("the eighth bit goes along or not")
        _noise(self.noise)
        _whole(self.seed, 0, _MASK, "a seed")


def data_bits(message: int) -> Word:
    """``d₁ … d₄``: the message's four bits, ``d₁`` the eights."""
    _whole(message, 0, SYMBOLS - 1, "a message")
    return tuple((message >> (MESSAGE_BITS - 1 - i)) & 1 for i in range(MESSAGE_BITS))


def _word(word: Word) -> None:
    if len(word) not in (POSITIONS, EXTRA) or any(b not in (0, 1) or isinstance(b, bool) for b in word):
        raise ValueError("a word is seven or eight bits, each 0 or 1")


def circles(word: Word) -> Word:
    """Each check's circle, 1 where its count of 1s is odd: the check at
    position ``c`` counts the positions ``i`` of 1 to 7 with ``i & c``."""
    _word(word)
    return tuple(sum(word[i - 1] for i in range(1, POSITIONS + 1) if i & c) % 2 for c in CHECKS)


def syndrome(word: Word) -> int:
    """The checking number: the odd circles, from right to left, read in binary."""
    return sum(c for c, odd in zip(CHECKS, circles(word), strict=True) if odd)


def encode(message: int, extra: bool = False) -> Word:
    """The word sent: the message's bits at 3, 5, 6 and 7, each check bit set
    so its circle is even; with ``extra`` an eighth bit making all eight even."""
    word = [0] * POSITIONS
    for position, bit in zip(DATA, data_bits(message), strict=True):
        word[position - 1] = bit
    for c in CHECKS:
        word[c - 1] = sum(word[i - 1] for i in range(1, POSITIONS + 1) if i & c) % 2
    return tuple(word) + ((sum(word) % 2,) if extra else ())


def flipped(word: Word, flips: tuple[int, ...]) -> Word:
    """``word`` with the bits at the positions ``flips`` (1 to its length) flipped."""
    _word(word)
    if len(set(flips)) != len(flips) or any(
        isinstance(f, bool) or not isinstance(f, int) or not 1 <= f <= len(word) for f in flips
    ):
        raise ValueError("a flip is a position of the word, each once")
    return tuple(b ^ (i + 1 in flips) for i, b in enumerate(word))


def message_of(word: Word) -> int:
    """The symbol the bits at 3, 5, 6 and 7 spell."""
    _word(word)
    return sum(word[p - 1] << (MESSAGE_BITS - 1 - i) for i, p in enumerate(DATA))


@dataclass(frozen=True)
class Received:
    #: Each circle's parity, 1 odd; the checking number.
    circles: Word
    syndrome: int
    #: The parity of all eight, 1 odd; None without the eighth bit.
    overall: int | None
    #: "clean" (nothing odd), "mended" (one position flipped back) or "refused" (two found).
    verdict: str
    mend: int | None
    #: The word after mending, and the message it carries; None where refused.
    corrected: Word
    message: int | None


def receive(word: Word) -> Received:
    """What the receiver makes of ``word``: the circles counted again, the
    position the checking number names flipped back. With the eighth bit an
    even whole and a checking number not naught are two flips, mended not."""
    found, s = circles(word), syndrome(word)
    overall = sum(word) % 2 if len(word) == EXTRA else None
    if overall == 0 and s != 0:
        return Received(found, s, overall, "refused", None, word, None)
    mend = s or (EXTRA if overall == 1 else None)
    corrected = word if mend is None else flipped(word, (mend,))
    return Received(found, s, overall, "clean" if mend is None else "mended", mend, corrected, message_of(corrected))


@dataclass(frozen=True)
class Played:
    sent: Word
    flips: tuple[int, ...]
    received: Word
    heard: Received
    #: The bits that differ from those sent after mending (none where refused: nothing kept).
    wrong_bits: int
    #: "clean", "mended", "unseen" (flips no circle noticed), "wrong" (mended to another word) or "refused".
    outcome: str


def play(line: Line, flips: tuple[int, ...]) -> Played:
    """The page's word: the message sent, ``flips`` flipped on the way, received."""
    sent = encode(line.message, line.extra)
    got = flipped(sent, tuple(sorted(flips)))
    heard = receive(got)
    wrong = sum(a != b for a, b in zip(heard.corrected, sent, strict=True))
    if heard.verdict == "refused":
        outcome = "refused"
    elif not flips:
        outcome = "clean"
    elif wrong:
        outcome = "unseen" if heard.verdict == "clean" else "wrong"
    else:
        outcome = "mended"
    return Played(sent, tuple(sorted(flips)), got, heard, 0 if outcome == "refused" else wrong, outcome)


@dataclass(frozen=True)
class Tally:
    #: w: the flips; the patterns of w flips, C(n, w).
    weight: int
    patterns: int
    #: How many arrive with the message right, refused, and wrong; of the wrong, how many no circle noticed.
    right: int
    refused: int
    wrong: int
    unseen: int
    #: The message's wrong bits, summed over the patterns that arrive.
    wrong_bits: int


def tally(extra: bool = False) -> tuple[Tally, ...]:
    """Every flip pattern of the seven or eight bits, laid on the word of
    naughts and received, counted by its number of flips."""
    n = EXTRA if extra else POSITIONS
    rows = [[0] * 5 for _ in range(n + 1)]
    for pattern in range(2**n):
        word = tuple((pattern >> i) & 1 for i in range(n))
        heard, row = receive(word), rows[sum(word)]
        if heard.verdict == "refused":
            row[1] += 1
            continue
        # On the word of naughts, the message's wrong bits are the 1s of the message received.
        bits = bin(heard.message or 0).count("1")
        row[0 if bits == 0 else 2] += 1
        row[3] += bits > 0 and heard.verdict == "clean"
        row[4] += bits
    return tuple(Tally(w, math.comb(n, w), *row) for w, row in enumerate(rows))


@dataclass(frozen=True)
class Chances:
    noise: float
    #: n, and the share of them the message: 4/7 or 4/8.
    bits: int
    rate: float
    #: Four bare bits right: (1 − p)⁴.
    bare: float
    #: The message right, refused (with the eighth bit only) or wrong.
    right: float
    refused: float
    wrong: float
    #: The chance a bit of the message arrives wrong, refused blocks not counted.
    bit_error: float


def chances(noise: float, extra: bool = False) -> Chances:
    """The chances at ``noise``: every pattern of ``w`` flips with ``pʷ·(1 − p)ⁿ⁻ʷ``."""
    _noise(noise)
    rows = tally(extra)
    n = len(rows) - 1
    weight = [noise**t.weight * (1 - noise) ** (n - t.weight) for t in rows]
    total = {k: sum(getattr(t, k) * w for t, w in zip(rows, weight, strict=True)) for k in ("right", "refused")}
    wrong = sum(t.wrong * w for t, w in zip(rows, weight, strict=True))
    bits = sum(t.wrong_bits * w for t, w in zip(rows, weight, strict=True)) / MESSAGE_BITS
    bare = (1 - noise) ** MESSAGE_BITS
    return Chances(noise, n, MESSAGE_BITS / n, bare, total["right"], total["refused"], wrong, bits)


# ── a text over the line ─────────────────────────────────────────────────────


def draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def clean_text(text: str) -> str:
    """The text as it is sent: a half of a surrogate pair alone as "�", cut
    after the last whole character within :data:`MOST_BYTES` bytes."""
    out, size = [], 0
    for ch in text:
        ch = BROKEN if 0xD800 <= ord(ch) <= 0xDFFF else ch
        size += len(ch.encode("utf-8"))
        if size > MOST_BYTES:
            break
        out.append(ch)
    return "".join(out)


def _shown(group: bytes) -> str:
    """A character's received bytes as the page shows them."""
    try:
        text = group.decode("utf-8")
    except UnicodeDecodeError:
        return BROKEN
    return "".join(CONTROL if ord(ch) < 32 or 127 <= ord(ch) < 160 else ch for ch in text)


@dataclass(frozen=True)
class Sent:
    #: The characters and bytes sent, each character as the page shows it, and as received, bare and coded.
    characters: tuple[str, ...]
    bytes: int
    shown: tuple[str, ...]
    bare: tuple[str, ...]
    coded: tuple[str, ...]
    #: Bits sent and flipped by the line, bare and in Hamming's seven.
    bare_bits: int
    bare_flips: int
    coded_bits: int
    coded_flips: int
    #: The characters whose bytes arrive wrong, by their place; blocks of four the
    #: receiver mended right, and blocks that arrive wrong.
    bare_wrong: tuple[int, ...]
    coded_wrong: tuple[int, ...]
    mended: int
    wrong_blocks: int


def send(text: str, noise: float, seed: int) -> Sent:
    """``text`` (cleaned) over the line at ``noise`` from ``seed``, bare and coded."""
    _noise(noise)
    _whole(seed, 0, _MASK, "a seed")
    characters = tuple(clean_text(text))
    groups = [ch.encode("utf-8") for ch in characters]
    blocks = [half for g in groups for byte in g for half in (byte >> 4, byte & 15)]
    bare: list[int] = []
    coded: list[int] = []
    mended = wrong_blocks = 0
    flips = [0, 0]
    for i, block in enumerate(blocks):
        # Block i's bits are bits 4i … 4i + 3 of the bare transmission, 7i … 7i + 6 of the coded one.
        hit = [j for j in range(MESSAGE_BITS) if draw(seed, MESSAGE_BITS * i + j) < noise]
        bare.append(block ^ sum(1 << (MESSAGE_BITS - 1 - j) for j in hit))
        hit7 = tuple(j + 1 for j in range(POSITIONS) if draw(seed, POSITIONS * i + j) < noise)
        heard = receive(flipped(encode(block), hit7))
        got = heard.message if heard.message is not None else block
        flips[0] += len(hit)
        flips[1] += len(hit7)
        coded.append(got)
        mended += heard.verdict == "mended" and got == block
        wrong_blocks += got != block
    return _sent(characters, groups, (bare, coded), flips, (mended, wrong_blocks))


def _sent(
    characters: tuple[str, ...],
    groups: list[bytes],
    received: tuple[list[int], list[int]],
    flips: list[int],
    blocks: tuple[int, int],
) -> Sent:
    """The received blocks put back into each character's bytes and shown."""
    shown: list[list[str]] = [[], []]
    wrong: list[list[int]] = [[], []]
    at = 0
    for place, g in enumerate(groups):
        for k, got in enumerate(received):
            halves = got[at : at + 2 * len(g)]
            back = bytes((halves[2 * b] << 4) | halves[2 * b + 1] for b in range(len(g)))
            shown[k].append(_shown(back))
            if back != g:
                wrong[k].append(place)
        at += 2 * len(g)
    size = sum(len(g) for g in groups)
    return Sent(
        characters=characters,
        bytes=size,
        shown=tuple(_shown(g) for g in groups),
        bare=tuple(shown[0]),
        coded=tuple(shown[1]),
        bare_bits=8 * size,
        bare_flips=flips[0],
        coded_bits=14 * size,
        coded_flips=flips[1],
        bare_wrong=tuple(wrong[0]),
        coded_wrong=tuple(wrong[1]),
        mended=blocks[0],
        wrong_blocks=blocks[1],
    )


# ── the cousins: check digits ────────────────────────────────────────────────


def isbn_check(first12: str) -> tuple[int, int]:
    """An ISBN-13's first twelve digits weighted 1, 3, 1, 3 … and summed, and
    the check digit that makes the whole a multiple of ten."""
    if len(first12) != 12 or not first12.isascii() or not first12.isdigit():
        raise ValueError("an ISBN-13 has twelve digits before its check digit")
    total = sum(int(d) * (3 if i % 2 else 1) for i, d in enumerate(first12))
    return total, (10 - total % 10) % 10


def iban_remainder(iban: str) -> int:
    """An IBAN's first four characters moved to the end, each letter as 10 to
    35, the whole read as one number and divided by 97: what is left."""
    if not (5 <= len(iban) <= 34 and iban.isascii() and iban.isalnum()):
        raise ValueError("an IBAN is 5 to 34 letters and digits")
    moved = iban[4:] + iban[:4]
    return int("".join(str(int(ch, 36)) for ch in moved.upper())) % 97


@dataclass(frozen=True)
class Cousins:
    #: Wikipedia's ISBN: the weighted sum and the check digit; the swapped one's digit.
    isbn_sum: int
    isbn_digit: int
    swapped_digit: int
    #: Wikipedia's IBAN's remainder, and the one with its last two digits swapped.
    iban: int
    iban_swapped: int


def cousins() -> Cousins:
    """The check digits of the examples the page names."""
    total, digit = isbn_check(ISBN_EXAMPLE)
    swapped = isbn_check(ISBN_SWAPPED)[1]
    return Cousins(total, digit, swapped, iban_remainder(IBAN_EXAMPLE), iban_remainder(IBAN_SWAPPED))


@dataclass(frozen=True)
class HammingFigures:
    #: The word played, and the chances at the line's noise with and without the eighth bit as set.
    played: Played
    chances: Chances
    #: The fewest check bits for four message bits: 2ᵏ ≥ m + k + 1.
    least_checks: int


def least_checks(message_bits: int) -> int:
    """Hamming's ``2ᵏ ≥ m + k + 1``: the fewest checks whose checking number can
    name every position of ``m + k`` and "none"."""
    _whole(message_bits, 1, 1000, "the message's bits")
    k = 1
    while 2**k < message_bits + k + 1:
        k += 1
    return k


def figures(line: Line, flips: tuple[int, ...]) -> HammingFigures:
    """The page's numbers: the word with ``flips``, the chances on the line."""
    return HammingFigures(play(line, flips), chances(line.noise, line.extra), least_checks(MESSAGE_BITS))
