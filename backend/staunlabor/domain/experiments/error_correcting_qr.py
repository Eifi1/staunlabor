"""The code with a hole in it: a QR code under a blot, the page ``qrcode``.

A real QR code of version 2, 25 x 25 modules, is written from a short text, a round blot is laid on it, and the page
reads what is left, as the standard's reader does: ISO/IEC 18004:2006, read in the copy Public.Resource.Org keeps
(law.resource.org); English Wikipedia's "QR code" and "Reed-Solomon error correction".

**The symbol** (:func:`grid`). Three corner squares, their separators, two timing lines, one alignment square, twice
the format information (15 bits, of them 10 checks), and 359 modules left for the message: 44 bytes and 7 bits over
(Table 1). The bytes run in columns two modules wide from the lower right corner, up and down (6.7.3). Version 2 is
the largest whose bytes are one single block at every level, so nothing has to be interleaved, and 14 characters are
what its highest level holds.

**The check bytes** (:func:`check_bytes`). Bytes are numbers of the field of 256, where adding is ``xor`` and where
multiplying is done modulo ``x^8 + x^4 + x^3 + x^2 + 1`` (6.5.2). The text's bytes, as the coefficients of a
polynomial, times ``x^d``, leave a remainder modulo ``g(x) = (x - 1)(x - a)...(x - a^(d-1))``: the ``d`` check bytes.
The whole word is then a multiple of ``g``, and so naught at ``1, a, ..., a^(d-1)``.

**Reading** (:func:`figures`). In the reader's model the corner squares are found if the pattern 1:1:3:1:1 still
stands in one row and one column through each square's middle (a rule of this page: the standard names the ratio, not
how much of it a reader may miss); the format from whichever copy is nearest to one of the 32 words, three bits off at
most; then the word's values at the ``d`` places name the wrong bytes and their right values (Berlekamp and Massey's
steps, Forney's formula). The standard's limit is ``e + 2t <= d - p``: ``e`` bytes known to be lost, ``t`` wrong
ones nobody pointed at, ``p`` checks held back to notice a word that is too far gone: 2 at level L of this version, and
3 at every level once the lost ones are more than half of ``d``.

**The same with six numbers** (:func:`line_figures`). Two numbers ``a, b`` are sent as ``a + b x`` at ``x = 1 ... 6``;
any two points give the line back. The rule ``e + 2t <= 4`` holds here too. This is Reed and Solomon's own way of 1960
(the message as a polynomial, sent as its values) in ordinary numbers instead of a finite field.

**What it leaves out.** The camera: the picture is taken flat, sharp and evenly lit, every module is read at its
middle, and what the blot covers is read as dark. The choice of the mask: the standard tries eight and takes the one
with the fewest misleading patterns; here it is always the same. The timing lines and the alignment square, which a
reader needs on a bent or slanted code. The other 39 sizes and the modes for digits, capitals and kanji.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Version 2: modules a side, bytes in all, bits left over.
SIDE = 25
CODEWORDS = 44
REMAINDER_BITS = 7
#: ISO/IEC 18004:2006, Table 9, version 2: bytes for the text, and p, the checks held back.
LEVELS: dict[str, tuple[int, int]] = {"L": (34, 2), "M": (28, 0), "Q": (22, 0), "H": (16, 0)}
#: p once more than half of the check bytes go for bytes known to be lost (6.5.1).
GUARD_KNOWN = 3
#: The levels' two bits in the format information (6.9.1), and the mask used here.
LEVEL_BITS: dict[str, int] = {"L": 1, "M": 0, "Q": 3, "H": 2}
MASK = 3
FORMAT_GENERATOR = 0b10100110111
FORMAT_XOR = 0b101010000010010
FORMAT_MENDS = 3
#: The field's polynomial, x^8 + x^4 + x^3 + x^2 + 1.
FIELD = 0b100011101
#: The bytes that fill up a short text, by turns (6.4.10).
PADS = (0b11101100, 0b00010001)
#: The most characters: what level H holds beside the four bits of the mode and the eight of the length.
TEXT_MOST = 14
#: The corner squares' upper left modules, row and column, and the run a reader looks for.
FINDERS = ((0, 0), (0, SIDE - 7), (SIDE - 7, 0))
FINDER_RUN = (True, False, True, True, True, False, True)
#: The blot's largest radius, modules, and the steps in which the largest readable one is sought.
RADIUS_MOST = 13.0
RADIUS_STEP = 0.1
#: The line: how many points are sent, how far a false one is off, the largest a and b, and the page's first ones.
POINTS = 6
OFF = 4
NUMBER_MOST = 9
LINE_START = (3, 2)
MARKS = ("right", "gone", "wrong")


def _powers() -> tuple[tuple[int, ...], tuple[int, ...]]:
    """``a^i`` for ``i`` up to 509, so that two logarithms add without a remainder, and the logarithms."""
    exp, log, value = [0] * 510, [0] * 256, 1
    for i in range(255):
        exp[i] = exp[i + 255] = value
        log[value] = i
        value <<= 1
        if value > 255:
            value ^= FIELD
    return tuple(exp), tuple(log)


_EXP, _LOG = _powers()


def _times(a: int, b: int) -> int:
    return _EXP[_LOG[a] + _LOG[b]] if a and b else 0


def _at(polynomial: list[int], x: int) -> int:
    """The value at ``x``, the constant term first."""
    value = 0
    for c in reversed(polynomial):
        value = _times(value, x) ^ c
    return value


def _product(a: list[int], b: list[int]) -> list[int]:
    out = [0] * (len(a) + len(b) - 1)
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            out[i + j] ^= _times(x, y)
    return out


def generator(checks: int) -> list[int]:
    """``g(x) = (x - 1)(x - a)...(x - a^(d-1))``, the highest power first."""
    g = [1]
    for i in range(checks):
        g = _product(g, [1, _EXP[i]])
    return g


def check_bytes(data: list[int], checks: int) -> list[int]:
    """The remainder of ``m(x) x^d`` divided by ``g(x)``, by long division."""
    g = generator(checks)
    rest = data + [0] * checks
    for i in range(len(data)):
        lead = rest[i]
        for j, c in enumerate(g):
            rest[i + j] ^= _times(lead, c)
    return rest[len(data) :]


def data_bytes(text: str, room: int) -> list[int]:
    """The text's bytes as the standard packs them: the mode 0100, the length, the characters, the end, then the two
    filling bytes by turns."""
    value = 4 << 8 | len(text)
    for character in text:
        value = value << 8 | ord(character)
    packed = list((value << 4).to_bytes(len(text) + 2, "big"))
    return packed + [PADS[i % 2] for i in range(room - len(packed))]


def _text_of(data: list[int]) -> str:
    """The characters of a word whose mode and length are right."""
    whole = int.from_bytes(bytes(data), "big") >> 4
    size, last = (data[0] & 15) << 4 | data[1] >> 4, len(data) - 2
    return "".join(chr(whole >> 8 * (last - 1 - i) & 255) for i in range(min(size, last)))


def codewords(text: str, level: str) -> list[int]:
    """The 44 bytes: the text's, then the checks."""
    room = LEVELS[level][0]
    data = data_bytes(text, room)
    return data + check_bytes(data, CODEWORDS - room)


def _function_modules() -> dict[tuple[int, int], bool]:
    """The corner squares with their light rims, the timing lines, the alignment square and the one module always
    dark, by row and column."""
    out: dict[tuple[int, int], bool] = {}
    for row, column in FINDERS:
        for i in range(-1, 8):
            for j in range(-1, 8):
                if 0 <= row + i < SIDE and 0 <= column + j < SIDE:
                    ring = max(abs(i - 3), abs(j - 3))
                    out[row + i, column + j] = ring != 2 and ring != 4
    for i in range(8, SIDE - 8):
        out[6, i] = out[i, 6] = i % 2 == 0
    for i in range(-2, 3):
        for j in range(-2, 3):
            out[SIDE - 7 + i, SIDE - 7 + j] = max(abs(i), abs(j)) != 1
    out[SIDE - 8, 8] = True
    return out


def _format_places() -> tuple[tuple[tuple[int, int], ...], tuple[tuple[int, int], ...]]:
    """Where the format's bits 14 to 0 stand, in its two copies (Figure 25)."""
    along = [0, 1, 2, 3, 4, 5, 7, 8]
    first = [(8, c) for c in along] + [(r, 8) for r in (7, 5, 4, 3, 2, 1, 0)]
    second = [(SIDE - 1 - i, 8) for i in range(7)] + [(8, SIDE - 8 + i) for i in range(8)]
    return tuple(first), tuple(second)


_FUNCTION = _function_modules()
_FORMAT = _format_places()


def _path() -> tuple[tuple[int, int], ...]:
    """The message's modules in the order of its bits: columns two wide from the right, up and down by turns, the
    column of the timing line left out."""
    taken = set(_FUNCTION) | set(_FORMAT[0]) | set(_FORMAT[1])
    out: list[tuple[int, int]] = []
    rights = [*range(SIDE - 1, 6, -2), 5, 3, 1]
    for turn, right in enumerate(rights):
        rows = range(SIDE) if turn % 2 else range(SIDE - 1, -1, -1)
        out += [(r, c) for r in rows for c in (right, right - 1) if (r, c) not in taken]
    return tuple(out)


_PATH = _path()
#: The modules that carry the message, 44 bytes and 7 bits.
DATA_MODULES = len(_PATH)


def _masked(row: int, column: int) -> bool:
    return (row + column) % 3 == 0


def format_word(level: str, mask: int) -> int:
    """The 15 bits: two for the level, three for the mask, ten checks, and the standard's pattern over them."""
    data = LEVEL_BITS[level] << 3 | mask
    rest = data << 10
    for bit in range(14, 9, -1):
        if rest >> bit & 1:
            rest ^= FORMAT_GENERATOR << (bit - 10)
    return (data << 10 | rest) ^ FORMAT_XOR


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the text, the level, the blot's middle and radius in modules, and whether the reader is
    told where the blot lies."""

    text: str = "staunlabor.app"
    level: str = "H"
    x: float = 15.0
    y: float = 13.0
    radius: float = 5.0
    known: bool = False

    def __post_init__(self) -> None:
        if len(self.text) > TEXT_MOST or not all(" " <= c <= "~" for c in self.text):
            raise ValueError(f"the text is at most {TEXT_MOST} plain characters")
        if self.level not in LEVELS:
            raise ValueError(f"the level is one of {', '.join(LEVELS)}")
        for name, value in (("across", self.x), ("down", self.y)):
            if not (math.isfinite(value) and 0 <= value <= SIDE):
                raise ValueError(f"the blot's middle, {name}, is 0 to {SIDE}")
        if not (math.isfinite(self.radius) and 0 <= self.radius <= RADIUS_MOST):
            raise ValueError(f"the blot's radius is 0 to {RADIUS_MOST:g} modules")


def grid(text: str, level: str) -> list[list[bool]]:
    """The code as printed, row by row, true where a module is dark."""
    out = [[False] * SIDE for _ in range(SIDE)]
    for (row, column), dark in _FUNCTION.items():
        out[row][column] = dark
    word = format_word(level, MASK)
    for copy in _FORMAT:
        for i, (row, column) in enumerate(copy):
            out[row][column] = bool(word >> (14 - i) & 1)
    bits = [byte >> (7 - i) & 1 for byte in codewords(text, level) for i in range(8)] + [0] * REMAINDER_BITS
    for (row, column), bit in zip(_PATH, bits, strict=True):
        out[row][column] = bool(bit) != _masked(row, column)
    return out


def covered(s: Setup) -> list[list[bool]]:
    """True where a module's middle lies under the blot."""
    reach = s.radius * s.radius
    return [[(c + 0.5 - s.x) ** 2 + (r + 0.5 - s.y) ** 2 < reach for c in range(SIDE)] for r in range(SIDE)]


def _finder_found(seen: list[list[bool]], corner: tuple[int, int]) -> bool:
    """Whether 1:1:3:1:1 still stands in one row and in one column through the square's middle."""
    row, column = corner
    across = any(tuple(seen[row + i][column : column + 7]) == FINDER_RUN for i in (2, 3, 4))
    down = any(tuple(seen[row + j][column + i] for j in range(7)) == FINDER_RUN for i in (2, 3, 4))
    return across and down


def _format_read(seen: list[list[bool]]) -> tuple[str, int] | None:
    """The level and mask of the word nearest to either copy, if at most three bits are off."""
    copies = [sum(seen[r][c] << (14 - i) for i, (r, c) in enumerate(places)) for places in _FORMAT]
    off, level, mask = min(
        ((copy ^ format_word(level, mask)).bit_count(), level, mask)
        for copy in copies
        for level in LEVELS
        for mask in range(8)
    )
    return (level, mask) if off <= FORMAT_MENDS else None


def _locator(values: list[int], lost: list[int]) -> tuple[list[int], int]:
    """Berlekamp and Massey's shortest polynomial that explains the values, begun with the places known to be lost;
    with it how many bytes it says are wrong or lost."""
    current = [1]
    for power in lost:
        current = _product(current, [1, _EXP[power]])
    before, size, known = current, len(lost), len(lost)
    for r in range(known, len(values)):
        gap = 0
        for j, c in enumerate(current[: r + 1]):
            gap ^= _times(c, values[r - j])
        before = [0, *before]
        if gap == 0:
            continue
        width = max(len(current), len(before))
        padded = current + [0] * (width - len(current))
        shifted = before + [0] * (width - len(before))
        following = [a ^ _times(gap, b) for a, b in zip(padded, shifted, strict=True)]
        if 2 * size <= r + known:
            size = r + 1 + known - size
            inverse = _EXP[255 - _LOG[gap]]
            before = [_times(inverse, c) for c in current]
        current = following
    while current[-1] == 0:
        current.pop()
    return current, size


def _values(word: list[int], checks: int) -> list[int]:
    """The word's polynomial at ``1, a, a^2 ...``: all naught for a word nothing happened to."""
    low_first = word[::-1]
    return [_at(low_first, _EXP[i]) for i in range(checks)]


def spare(level: str, lost: int) -> int:
    """``d - p``: the check bytes that may be spent when ``lost`` bytes are known to be gone."""
    room, guard = LEVELS[level]
    checks = CODEWORDS - room
    return checks - (GUARD_KNOWN if 2 * lost > checks else guard)


def mend(word: list[int], level: str, lost: tuple[int, ...] = ()) -> list[int] | None:
    """The word with its wrong bytes put right, ``None`` where the reader gives up; ``lost`` are places in the word."""
    checks = CODEWORDS - LEVELS[level][0]
    room = spare(level, len(lost))
    if len(lost) > room:
        return None
    values = _values(word, checks)
    if not any(values):
        return list(word)
    powers = [CODEWORDS - 1 - place for place in lost]
    locator, size = _locator(values, powers)
    found = [i for i in range(CODEWORDS) if _at(locator, _EXP[(255 - i) % 255]) == 0]
    if len(found) != len(locator) - 1 or len(found) != size or 2 * size - len(lost) > room:
        return None
    amounts = _product(values, locator)[:checks]
    slope = [c if i % 2 == 0 else 0 for i, c in enumerate(locator[1:])]
    out = list(word)
    for power in found:
        inverse = _EXP[(255 - power) % 255]
        amount = _times(_at(amounts, inverse), _EXP[255 - _LOG[_at(slope, inverse)]])
        out[CODEWORDS - 1 - power] ^= _times(_EXP[power], amount)
    return out if not any(_values(out, checks)) else None


@dataclass(frozen=True)
class QrFigures:
    #: Modules under the blot, and their share of the picture.
    covered: int
    share: float
    #: Bytes with a module under the blot, and bytes read wrongly.
    hit: int
    wrong: int
    #: The bytes for the text and for the checks.
    text_bytes: int
    check_bytes: int
    #: What counts against the limit (wrong bytes, or lost ones where the place is known), and the limit.
    against: int
    limit: int
    #: What the reader got: the three corners, the format, and the outcome.
    corners: tuple[bool, ...]
    format_read: bool
    #: "read", "corner", "format", "refused" or "misread".
    outcome: str
    text: str


def bytes_state(s: Setup) -> list[str]:
    """Each byte of the 44: "clear", "luck" (touched and still right) or "wrong"."""
    printed, blot = grid(s.text, s.level), covered(s)
    out = []
    for byte in range(CODEWORDS):
        under = [(r, c) for r, c in _PATH[8 * byte : 8 * byte + 8] if blot[r][c]]
        wrong = any(not printed[r][c] for r, c in under)
        out.append("wrong" if wrong else "luck" if under else "clear")
    return out


def figures(s: Setup) -> QrFigures:
    """What the blot covers, what it does to the bytes, and what the reader makes of the rest."""
    printed, blot, states = grid(s.text, s.level), covered(s), bytes_state(s)
    seen = [[a or b for a, b in zip(*rows, strict=True)] for rows in zip(printed, blot, strict=True)]
    sent, room = codewords(s.text, s.level), LEVELS[s.level][0]
    bits = [seen[r][c] != _masked(r, c) for r, c in _PATH]
    word = [sum(bits[8 * i + j] << (7 - j) for j in range(8)) for i in range(CODEWORDS)]
    lost = tuple(i for i, state in enumerate(states) if state != "clear")
    corners = tuple(_finder_found(seen, corner) for corner in FINDERS)
    format_read = _format_read(seen) == (s.level, MASK)
    mended = mend(word, s.level, lost if s.known else ())
    wrong, checks = states.count("wrong"), CODEWORDS - room
    outcome = "read" if mended == sent else "misread"
    if mended is None:
        outcome = "refused"
    if not format_read:
        outcome = "format"
    if not all(corners):
        outcome = "corner"
    modules = sum(map(sum, blot))
    return QrFigures(
        covered=modules,
        share=modules / SIDE**2,
        hit=len(lost),
        wrong=wrong,
        text_bytes=room,
        check_bytes=checks,
        against=len(lost) if s.known else wrong,
        limit=limit(s.level, s.known),
        corners=corners,
        format_read=format_read,
        outcome=outcome,
        text=_text_of(mended[:room]) if mended and outcome in ("read", "misread") else "",
    )


def limit(level: str, known: bool) -> int:
    """The most bytes that may be wrong, or, where their places are known, lost."""
    if not known:
        return spare(level, 0) // 2
    return CODEWORDS - LEVELS[level][0] - GUARD_KNOWN


def largest_radius(s: Setup) -> float:
    """The largest blot at this place the text survives, every smaller one read too; in steps of a tenth of a module."""
    steps = round(RADIUS_MOST / RADIUS_STEP)
    best = 0
    for step in range(1, steps + 1):
        if figures(replace(s, radius=step / 10)).outcome != "read":
            break
        best = step
    return best / 10


@dataclass(frozen=True)
class LineFigures:
    #: The heights sent, and those that arrive: None where a point is gone.
    sent: tuple[int, ...]
    heard: tuple[int | None, ...]
    #: Points gone and points off, what they use up, e + 2t, and what there is.
    gone: int
    off: int
    used: int
    spare: int
    #: The a and b read, None where no line fits well enough; "read", "refused" or "misread".
    found: tuple[int, int] | None
    outcome: str


def _best_line(points: list[tuple[int, int]]) -> tuple[int, int, int] | None:
    """Of all lines through two of the points, with whole numbers, the one through the most: a, b, how many. Reed and
    Solomon's own decoder: every choice of enough points votes."""
    best: tuple[int, int, int] | None = None
    for i, (x1, y1) in enumerate(points):
        for x2, y2 in points[i + 1 :]:
            if (y2 - y1) % (x2 - x1):
                continue
            b = (y2 - y1) // (x2 - x1)
            a = y1 - b * x1
            votes = sum(a + b * x == y for x, y in points)
            if best is None or votes > best[2]:
                best = (a, b, votes)
    return best


def line_figures(a: int, b: int, marks: tuple[str, ...]) -> LineFigures:
    """Two numbers as six points of a line, some gone, some off by the same amount, and the numbers read back."""
    if not all(isinstance(n, int) and 0 <= n <= NUMBER_MOST for n in (a, b)):
        raise ValueError(f"the two numbers are whole, 0 to {NUMBER_MOST}")
    if len(marks) != POINTS or any(m not in MARKS for m in marks):
        raise ValueError(f"each of the {POINTS} points is one of {', '.join(MARKS)}")
    sent = tuple(a + b * x for x in range(1, POINTS + 1))
    heard = tuple(None if m == "gone" else y + (OFF if m == "wrong" else 0) for y, m in zip(sent, marks, strict=True))
    gone, off, room = marks.count("gone"), marks.count("wrong"), POINTS - 2
    points = [(x, y) for x, y in enumerate(heard, start=1) if y is not None]
    best = _best_line(points)
    found = (best[0], best[1]) if best and gone + 2 * (len(points) - best[2]) <= room else None
    outcome = "refused" if found is None else "read" if found == (a, b) else "misread"
    return LineFigures(sent, heard, gone, off, gone + 2 * off, room, found, outcome)
