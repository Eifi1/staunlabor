"""Hamming's code, checked: Hamming's own example of a flipped fifth position,
found by his three parity checks; the sixteen code symbols of his Tables III
and IV, eight positions each; any two flips mended into three wrong bits
(MacKay); every two flips of the eight-bit word found and none mended
(Hamming's section 4); the chance a block arrives wrong at MacKay's noise of
a tenth, his sum of the binomial chances of two to seven flips; and the share
of the message's bits wrong there, against his "about 7%".

The task's references were written from memory. Hamming's paper (Bell System
Technical Journal 29, 1950) was read from the Internet Archive's scan, its
words checked against the page images; MacKay's book from the author's own
PDF, which permits reading on screen; English Wikipedia's "Hamming(7,4)" and
"Hamming code" from their wikitext.

There is no time loop: the page plays the browser port (``simulate/hamming.ts``),
held to this engine by ``engine-cases.json``; what is measured here is what
the page shows, the engine's :func:`play` and :func:`chances`. The expected
values are the sources' own rules worked by hand (Hamming's parity checks over
his Table II, his tables as printed, the binomial sum), never the engine's
code.
"""

from __future__ import annotations

from itertools import combinations
from math import comb

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hamming_code as engine

_URL_HAMMING = "https://archive.org/details/bstj29-2-147"
_CITE_HAMMING = (
    "R. W. Hamming, “Error Detecting and Error Correcting Codes”, Bell System Technical Journal 29 (1950), "
    "147–160, doi:10.1002/j.1538-7305.1950.tb00463.x (the Internet Archive's scan)"
)
_URL_MACKAY = "https://www.inference.org.uk/itprnn/book.pdf"
_CITE_MACKAY = "D. J. C. MacKay, Information Theory, Inference, and Learning Algorithms (Cambridge, 2003), ch. 1"
_URL_WIKI = "https://en.wikipedia.org/wiki/Hamming(7,4)"
_URL_WIKI_CODE = "https://en.wikipedia.org/wiki/Hamming_code"

_EXAMPLE = Source(
    cite=f"{_CITE_HAMMING}, §3, p. 153",
    url=_URL_HAMMING,
    quote="As an illustration of how this code “works” let us take the symbol 0 1 1 1 1 0 0 corresponding to the "
    "decimal value 12 and change the 1 in the fifth position to a 0. We now examine the new symbol 0 1 1 1 0 0 0 by "
    "the methods of this section to see how the error is located. … This sequence of 0’s and 1’s regarded as a binary "
    "number is the number 5; hence the error is in the fifth position. The correct symbol is therefore obtained by "
    "changing the 0 in the fifth position to a 1.",
)
_CHECKS = Source(
    cite=f"{_CITE_HAMMING}, §3, p. 152",
    url=_URL_HAMMING,
    quote="From Table II we find that the first parity check involves positions 1, 3, 5, 7 and is used to determine "
    "the value in the first position; the second parity check, positions 2, 3, 6, 7, and determines the value in the "
    "second position; and the third parity check, positions 4, 5, 6, 7, and determines the value in position four. "
    "This leaves positions 3, 5, 6, 7 as information positions.",
)
_CHECKING_NUMBER = Source(
    cite=f"{_CITE_HAMMING}, §3, p. 150",
    url=_URL_HAMMING,
    quote="When written from right to left in a line this sequence of k 0’s and 1’s (to be distinguished from the "
    "values assigned by the parity checks) may be regarded as a binary number and will be called the checking "
    "number. We shall require that this checking number give the position of any single error, with the zero value "
    "meaning no error in the symbol.",
)
_SYNDROME_WIKI = Source(
    cite="Wikipedia, “Hamming(7,4)”, §Error correction",
    url=_URL_WIKI,
    quote="Furthermore, the general algorithm used (see Hamming code § General algorithm) was intentional in its "
    "construction so that the syndrome of 101 corresponds to the binary value of 5, which indicates the fifth bit "
    "was corrupted.",
)
_TABLE_III = Source(
    cite=f"{_CITE_HAMMING}, §3, pp. 152–153, Table III",
    url=_URL_HAMMING,
    quote="The results of writing down all possible binary numbers using positions 3, 5, 6, 7, and then calculating "
    "the values in the check positions 1, 2, 4, are shown in Table III. Thus a seven-position single error correcting "
    "code admits of 16 code symbols.",
)
_TABLE_IV = Source(
    cite=f"{_CITE_HAMMING}, §4, p. 154, Table IV",
    url=_URL_HAMMING,
    quote="As an illustration let us construct an eight-position code from the previous seven-position code. To do "
    "this we add an eighth position which is chosen so that there are an even number of 1’s in the eight positions. "
    "Thus we add an eighth column to Table III which has:",
)
_RUNNING_WIKI = Source(
    cite="Wikipedia, “Hamming(7,4)”, §Channel coding",
    url=_URL_WIKI,
    quote="This means that 0110011 would be transmitted instead of transmitting 1011.",
)
_TWO_MACKAY = Source(
    cite=f"{_CITE_MACKAY}, §1.2, p. 11",
    url=_URL_MACKAY,
    quote="What happens if the noise actually flips more than one bit? Figure 1.15e shows the situation when two "
    "bits, r3 and r7, are received flipped. The syndrome, 110, makes us suspect the single bit r2; so our optimal "
    "decoding algorithm flips this bit, giving a decoded pattern with three errors as shown in figure 1.15e′. If we "
    "use the optimal decoding algorithm, any two-bit error pattern will lead to a decoded seven-bit vector that "
    "contains three errors.",
)
_TWO_WIKI = Source(
    cite="Wikipedia, “Hamming(7,4)”, §Multiple bit errors",
    url=_URL_WIKI,
    quote="In the adjacent diagram, bits 4 and 5 were flipped. This yields only one circle (green) with an invalid "
    "parity but the errors are not recoverable. However, the Hamming (7,4) and similar Hamming codes cannot "
    "distinguish between single-bit errors and two-bit errors. That is, two-bit errors appear the same as one-bit "
    "errors. If error correction is performed on a two-bit error the result will be incorrect.",
)
_EIGHTH = Source(
    cite=f"{_CITE_HAMMING}, §4, pp. 153–154",
    url=_URL_HAMMING,
    quote="To construct a single error correcting plus double error detecting code we begin with a single error "
    "correcting code. To this code we add one more position for checking all the previous positions, using an even "
    "parity check. … 2. Single error. The last parity check fails in all such situations whether the error be in "
    "the information, the original check positions, or the last check position. The original checking number gives "
    "the position of the error, where now the zero value means the last check position. 3. Two errors. In all such "
    "situations the last parity check is satisfied, and the checking number indicates some kind of error.",
)
_SECDED_WIKI = Source(
    cite="Wikipedia, “Hamming code”, §Hamming codes with additional parity (SECDED)",
    url=_URL_WIKI_CODE,
    quote="Thus the decoder can detect and correct a single error and at the same time detect (but not correct) a "
    "double error.",
)
_CHANNEL = Source(
    cite=f"{_CITE_MACKAY}, §1.1, p. 4",
    url=_URL_MACKAY,
    quote="Let’s consider a noisy disk drive that transmits each bit correctly with probability (1−f) and "
    "incorrectly with probability f. This model communication channel is known as the binary symmetric channel "
    "(figure 1.4).",
)
_BLOCK = Source(
    cite=f"{_CITE_MACKAY}, §1.2, p. 13",
    url=_URL_MACKAY,
    quote="In the case of the Hamming code, a decoding error will occur whenever the noise has flipped more than one "
    "bit in a block of seven. The probability of block error is thus the probability that two or more bits are "
    "flipped in a block.",
)
_SUM = Source(
    cite=f"{_CITE_MACKAY}, §1.6, p. 17, solution to exercise 1.6, eq. 1.46",
    url=_URL_MACKAY,
    quote="(a) The probability of block error of the Hamming code is a sum of six terms – the probabilities that 2, "
    "3, 4, 5, 6, or 7 errors occur in one block. p_B = Σ_{r=2}^{7} (7 choose r) f^r (1 − f)^{7−r}.",
)
_SEVEN_PERCENT = Source(
    cite=f"{_CITE_MACKAY}, §1.2, p. 13, and Figure 1.17, p. 12",
    url=_URL_MACKAY,
    quote="Figure 1.17 shows a binary image transmitted over a binary symmetric channel using the (7, 4) Hamming "
    "code. About 7% of the decoded bits are in error. … Figure 1.17. Transmitting 10 000 source bits over a binary "
    "symmetric channel with f = 10% using a (7, 4) Hamming code. The probability of decoded bit error is about 7%.",
)

#: Hamming's Table III, the sixteen symbols' positions 1 to 7 as printed, and
#: Table IV, the eighth column he adds, both by the decimal value of the symbol.
_TABLE = (
    "0000000",
    "1101001",
    "0101010",
    "1000011",
    "1001100",
    "0100101",
    "1100110",
    "0001111",
    "1110000",
    "0011001",
    "1011010",
    "0110011",
    "0111100",
    "1010101",
    "0010110",
    "1111111",
)
_EIGHTH_COLUMN = "0011110011000011"

#: Hamming's three parity checks, the positions each runs over (his Table II), in order.
_PARITY_CHECKS = ((1, 3, 5, 7), (2, 3, 6, 7), (4, 5, 6, 7))

#: MacKay's noise, and his "about 7%".
_F = 0.1
_ABOUT = 0.07


def _checking_number(symbol: str) -> int:
    """Hamming's procedure by hand: each parity check in order, a 1 where it
    fails, the 0s and 1s written from right to left and read in binary."""
    digits = ["1" if sum(int(symbol[p - 1]) for p in positions) % 2 else "0" for positions in _PARITY_CHECKS]
    return int("".join(reversed(digits)), 2)


def _received_12() -> float:
    """Hamming's symbol 12 with its fifth position changed to a 0, as he wrote it."""
    return float(_checking_number("0111000"))


def _agreeing_tables() -> float:
    """How many of the sixteen symbols the page sends, eight positions with the
    extra bit, are Hamming's Tables III and IV."""
    found = 0
    for value, (row, eighth) in enumerate(zip(_TABLE, _EIGHTH_COLUMN, strict=True)):
        found += "".join(map(str, engine.encode(value, extra=True))) == row + eighth
    return float(found)


def _three_wrong(message: int) -> float:
    """Of every pair of flipped positions in the seven, how many the page mends
    into a word three bits off the one sent."""
    line = engine.Line(message=message)
    return float(sum(engine.play(line, pair).wrong_bits == 3 for pair in combinations(range(1, 8), 2)))


def _refused_pairs(message: int) -> float:
    """Of every pair of flipped positions in the eight, how many the page finds and leaves unmended."""
    line = engine.Line(message=message, extra=True)
    return float(sum(engine.play(line, pair).outcome == "refused" for pair in combinations(range(1, 9), 2)))


def _block_error_by_hand(f: float) -> float:
    """MacKay's eq. 1.46: the chances of 2 to 7 flips in the seven, summed."""
    return sum(comb(7, r) * f**r * (1 - f) ** (7 - r) for r in range(2, 8))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the message (Hamming's symbol), the
    eighth bit (1 along), the positions flipped, and the line's noise."""
    out: dict[str, float | str] = {"message": 11.0, "extra": 0.0, "flips": "", "noise": 0.02}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="hamming_1950",
        unit="",
        # Check 1 over 1, 3, 5, 7 fails, check 2 over 2, 3, 6, 7 holds, check 3 over 4, 5, 6, 7 fails: 101, five.
        expected=_received_12,
        measured=lambda: float(engine.play(engine.Line(message=12), (5,)).heard.syndrome),
        # A whole position: nothing to round.
        tolerance=0.0,
        sources=(_EXAMPLE, _CHECKS, _CHECKING_NUMBER, _SYNDROME_WIKI),
        setting=_setting(message=12.0, flips="5"),
    ),
    Case(
        key="tables",
        unit="",
        # The sixteen rows of Tables III and IV, every bit the page's.
        expected=lambda: float(len(_TABLE)),
        measured=_agreeing_tables,
        tolerance=0.0,
        sources=(_TABLE_III, _TABLE_IV, _RUNNING_WIKI),
        setting=_setting(extra=1.0),
    ),
    Case(
        key="two_flips",
        unit="",
        # C(7, 2) = 21 pairs, each mended into three wrong bits.
        expected=lambda: float(comb(7, 2)),
        measured=lambda: _three_wrong(11),
        tolerance=0.0,
        sources=(_TWO_MACKAY, _TWO_WIKI),
        setting=_setting(flips="4,5"),
    ),
    Case(
        key="eighth_bit",
        unit="",
        # C(8, 2) = 28 pairs, each found and none mended.
        expected=lambda: float(comb(8, 2)),
        measured=lambda: _refused_pairs(11),
        tolerance=0.0,
        sources=(_EIGHTH, _SECDED_WIKI),
        setting=_setting(extra=1.0, flips="4,5"),
    ),
    Case(
        key="block_error",
        unit="",
        # 1 − 0.9⁷ − 7 · 0.1 · 0.9⁶ = 0.1496944.
        expected=lambda: _block_error_by_hand(_F),
        measured=lambda: engine.chances(_F).wrong,
        # The same sum in another order: only the last bits may differ.
        tolerance=1e-12,
        sources=(_SUM, _BLOCK, _CHANNEL),
        setting=_setting(noise=_F),
    ),
    Case(
        key="seven_percent",
        unit="",
        # MacKay's 10 000 bits gave about 7 %; the page's exact share is 6.69 %.
        expected=lambda: _ABOUT,
        measured=lambda: engine.chances(_F).bit_error,
        # "About 7%" read as 6.5 to 7.5 %: half a percentage point of seven.
        tolerance=0.005 / _ABOUT,
        sources=(_SEVEN_PERCENT, _CHANNEL),
        setting=_setting(noise=_F),
    ),
)
