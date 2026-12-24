"""Shorter without loss, checked: Feldspar's line of blahs, whose pointer copies
18 characters from 5 back; that file's 80 bits, and a run of one letter's 46,
added up from RFC 1951's tables; a text of three letters that gets longer; and
how few files can be made shorter at all.

RFC 1951 was read from the RFC editor, Feldspar's explanation from zlib's own
site, Wikipedia's "Lossless compression" from its wikitext; the plan's Ziv and
Lempel (1977) and Huffman (1952) themselves were not read for this exhibit
(``checks/entropy.py`` has Huffman's paper, read there).

There is no time loop: the page plays the browser port (``simulate/zip.ts``),
held to this engine by ``engine-cases.json``. The expected values are the
source's printed ones or sums over its tables, never the engine's code. That
the bits are Deflate's is held apart, by ``zlib``, in the unit tests.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import deflate as engine

_URL_RFC = "https://www.rfc-editor.org/rfc/rfc1951.txt"
_CITE_RFC = "P. Deutsch, “DEFLATE Compressed Data Format Specification version 1.3”, RFC 1951 (1996)"

_BLAH = Source(
    cite="A. Feldspar, “An Explanation of the Deflate Algorithm” (1997), §LZ77 compression",
    url="https://www.zlib.net/feldspar.html",
    quote="It turns out that the 18 characters that start at the second character are identical to the 18 characters "
    "that start at the seventh character. … It turns out our highly compressible data can be compressed down to just "
    "this: Blah b[D=5, L=18]!",
)
_OVERLAP = Source(
    cite=f"{_CITE_RFC}, §3.2.3",
    url=_URL_RFC,
    quote="Note also that the referenced string may overlap the current position; for example, if the last 2 bytes "
    "decoded have values X and Y, a string reference with <length = 5, distance = 2> adds X,Y,X,Y,X to the output "
    "stream.",
)
_HEAD = Source(
    cite=f"{_CITE_RFC}, §3.2.3",
    url=_URL_RFC,
    quote="Each block of compressed data begins with 3 header bits containing the following data: first bit BFINAL, "
    "next 2 bits BTYPE",
)
_PAIRS = Source(
    cite=f"{_CITE_RFC}, §3.2.5, the tables of the length and the distance codes",
    url=_URL_RFC,
    quote="268 1 17,18 … 273 3 35-42 … 285 0 258 … 0 0 1 … 4 1 5,6",
)
_FIXED = Source(
    cite=f"{_CITE_RFC}, §3.2.6",
    url=_URL_RFC,
    quote="Lit Value Bits … 0 - 143 8 … 144 - 255 9 … 256 - 279 7 … 280 - 287 8 … Distance codes 0-31 are "
    "represented by (fixed-length) 5-bit codes, with possible additional bits as shown in the table",
)
_WORST = Source(
    cite=f"{_CITE_RFC}, §1.1",
    url=_URL_RFC,
    quote="A simple counting argument shows that no lossless compression algorithm can compress every possible input "
    "data set. For the format defined here, the worst case expansion is 5 bytes per 32K-byte block, i.e., a size "
    "increase of 0.015% for large data sets.",
)
_PIGEONS = Source(
    cite="Wikipedia, “Lossless compression”, §Limitations",
    url="https://en.wikipedia.org/wiki/Lossless_compression",
    quote="Lossless data compression algorithms cannot guarantee compression for all input data sets. In other words, "
    "for any lossless data compression algorithm, there will be an input data set that does not get smaller when "
    "processed by the algorithm … This is easily proven by use of the pigeonhole principle",
)

_SHORT = "xyz"


def _file(text: str) -> engine.File:
    """The text packed; a file that does not give the text back is no answer to measure."""
    file = engine.pack(text.encode("utf-8"), engine.MOST_BACK)
    if engine.unpack(engine.bytes_of(file.bits)).decode("utf-8") != text:
        raise ValueError("the file does not unpack to its text")
    return file


def _blah_pointer() -> float:
    (pointer,) = (token for token in _file(engine.SAMPLES["blah"]).tokens if token.back)
    return float(pointer.length)


def _blah_rarity() -> float:
    f = engine.figures(engine.SAMPLES["blah"].encode("utf-8"), engine.MOST_BACK)
    return engine.rarity(f.raw - f.packed)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: what is packed, and how far back a pointer may reach."""
    return {**values, "back": float(engine.MOST_BACK)}


CASES: tuple[Case, ...] = (
    Case(
        key="blah",
        unit="",
        expected=lambda: 18.0,
        measured=_blah_pointer,
        # A count.
        tolerance=0.0,
        sources=(_BLAH, _OVERLAP),
        setting=_setting(source="blah"),
    ),
    Case(
        key="file",
        unit="bit",
        # The head, "Blah b" and "!", the length 18 and the distance 5 with a bit more each, the end.
        expected=lambda: 3.0 + 7 * 8 + (7 + 1) + (5 + 1) + 7,
        measured=lambda: float(len(_file(engine.SAMPLES["blah"]).bits)),
        tolerance=0.0,
        sources=(_HEAD, _PAIRS, _FIXED),
        setting=_setting(source="blah"),
        derived=True,
    ),
    Case(
        key="run",
        unit="bit",
        # The head, "a", 258 from 1 back, 41 from 1 back with three bits more, the end.
        expected=lambda: 3.0 + 8 + (8 + 5) + (7 + 3 + 5) + 7,
        measured=lambda: float(len(_file(engine.SAMPLES["run"]).bits)),
        tolerance=0.0,
        sources=(_HEAD, _PAIRS, _FIXED),
        setting=_setting(source="run"),
        derived=True,
    ),
    Case(
        key="longer",
        unit="bit",
        # The head, three letters, the end: 34 bits for a text of 24.
        expected=lambda: 3.0 + 3 * 8 + 7,
        measured=lambda: float(len(_file(_SHORT).bits)),
        tolerance=0.0,
        sources=(_FIXED, _WORST),
        setting=_setting(source="text", text=_SHORT),
        derived=True,
    ),
    Case(
        key="rarity",
        unit="",
        # 25 bytes in 10, 15 saved: the files of up to 10 bytes against those of 25, as powers of ten.
        expected=lambda: math.log10(256**25 / sum(256**n for n in range(11))),
        measured=_blah_rarity,
        # The engine leaves out the last 1 of the sum, one part in 256^11.
        tolerance=1e-9,
        sources=(_PIGEONS, _WORST),
        setting=_setting(source="blah"),
        derived=True,
    ),
)
