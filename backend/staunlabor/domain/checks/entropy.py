"""How much is in a message, checked: Shannon's four letters written in 1.75
bits; Huffman's own thirteen messages in 3.42 digits; Wikipedia's sentence
about a Huffman tree in 135 bits; the entropy of German's letters; MacKay's
Huffman code for English; and his bent coin, three tosses to a word.

The task's references were written from memory. Shannon's paper of 1948 was
read from Harvard's copy (the corrected reprint), his of 1951 from Princeton's
scan, Huffman's from the scan English Wikipedia links, page by page as images
(it has no text layer); MacKay's book from the author's own PDF, which permits
reading on screen; Wikipedia, English and German, from the wikitext.

There is no time loop: the page plays the browser port (``simulate/entropy.ts``),
held to this engine by ``engine-cases.json``; what is measured here is what
the page shows, the engine's :func:`code_of`, :func:`text_figures` and
:func:`blocks`. The expected values are the sources' printed ones, or their
sums worked from the printed words, never the engine's code.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import entropy as engine

_URL_SHANNON = "https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf"
_CITE_SHANNON = (
    "C. E. Shannon, “A Mathematical Theory of Communication”, Bell System Technical Journal 27 (1948), 379–423 "
    "and 623–656, doi:10.1002/j.1538-7305.1948.tb01338.x (Harvard's copy, with corrections)"
)
_URL_HUFFMAN = "https://compression.ru/download/articles/huff/huffman_1952_minimum-redundancy-codes.pdf"
_CITE_HUFFMAN = (
    "D. A. Huffman, “A Method for the Construction of Minimum-Redundancy Codes”, Proceedings of the IRE 40 (1952), "
    "1098–1101, doi:10.1109/JRPROC.1952.273898"
)
_URL_MACKAY = "https://www.inference.org.uk/itprnn/book.pdf"
_CITE_MACKAY = "D. J. C. MacKay, Information Theory, Inference, and Learning Algorithms (Cambridge, 2003), ch. 5"
_URL_WIKI_HUFFMAN = "https://en.wikipedia.org/wiki/Huffman_coding"
_URL_WIKI_ENTROPIE = "https://de.wikipedia.org/wiki/Entropie_(Informationstheorie)"
_URL_WIKI_LETTERS = "https://de.wikipedia.org/wiki/Buchstabenh%C3%A4ufigkeit"

_FOUR = Source(
    cite=f"{_CITE_SHANNON}, §10",
    url=_URL_SHANNON,
    quote="As a simple example of some of these results consider a source which produces a sequence of letters chosen "
    "from among A, B, C, D with probabilities 1/2, 1/4, 1/8, 1/8, successive symbols being chosen independently. … "
    "Thus we can approximate a coding system to encode messages from this source into binary digits with an average "
    "of 7/4 binary digit per symbol. In this case we can actually achieve the limiting value by the following code … "
    "A 0, B 10, C 110, D 111.",
)
_THEOREM_9 = Source(
    cite=f"{_CITE_SHANNON}, §9, Theorem 9",
    url=_URL_SHANNON,
    quote="Let a source have entropy H (bits per symbol) and a channel have a capacity C (bits per second). Then it is "
    "possible to encode the output of the source in such a way as to transmit at the average rate C/H − ε symbols per "
    "second over the channel where ε is arbitrarily small. It is not possible to transmit at an average rate greater "
    "than C/H.",
)
_TABLE_II = Source(
    cite=f"{_CITE_HUFFMAN}, p. 1100, Tables I and II",
    url=_URL_HUFFMAN,
    quote="Now let us examine Table I. The left-hand column contains the ordered message probabilities of the ensemble "
    "to be coded. N is equal to 13. … The lengths of all the encoded messages derived from Table I are given in "
    "Table II. … Results of Optimum Binary Coding Procedure … L_av = 3.42",
)
_PROCEDURE = Source(
    cite=f"{_CITE_HUFFMAN}, p. 1099",
    url=_URL_HUFFMAN,
    quote="The procedure is applied again and again until the number of members in the most recently formed auxiliary "
    "message ensemble is reduced to two. One of each of the binary digits is assigned to each of these two composite "
    "messages. These messages are then combined to form a single composite message with probability unity, and the "
    "coding is complete.",
)
_TREE = Source(
    cite="Wikipedia, “Huffman coding”, the first figure",
    url=_URL_WIKI_HUFFMAN,
    quote='Huffman tree generated from the exact frequencies of the text "this is an example of a huffman tree". '
    "Encoding the sentence with this code requires 135 (or 147) bits, as opposed to 288 (or 180) bits if 36 "
    "characters of 8 (or 5) bits were used (This assumes that the code tree structure is known to the decoder and "
    "thus does not need to be counted as part of the transmitted information).",
)
_GERMAN = Source(
    cite="German Wikipedia, “Entropie (Informationstheorie)”, §Alphabet",
    url=_URL_WIKI_ENTROPIE,
    quote="Für das deutsche Alphabet errechnet man anhand der Buchstabenhäufigkeit eine Entropie H von 4,0629 "
    "bit/Zeichen. Die maximale Entropie beträgt H_max = log₂|26| = 4,7004 bit/Zeichen.",
)
_GERMAN_LETTERS = Source(
    cite="German Wikipedia, “Buchstabenhäufigkeit”, after A. Beutelspacher, Kryptologie, 7th ed. (Vieweg, 2005), p. 10",
    url=_URL_WIKI_LETTERS,
    quote="Die Umlaute ä, ö und ü wurden wie ae, oe und ue gezählt, ß als eigenständiges Zeichen.",
)
_ENGLISH = Source(
    cite=f"{_CITE_MACKAY}, example 5.17, p. 99",
    url=_URL_MACKAY,
    quote="We can make a Huffman code for the probability distribution over the alphabet introduced in figure 2.1. The "
    "result is shown in figure 5.6. This code has an expected length of 4.15 bits; the entropy of the ensemble is 4.11 "
    "bits.",
)
_SYMBOL_CODES = Source(
    cite=f"{_CITE_MACKAY}, §5.4, p. 98, theorem 5.1",
    url=_URL_MACKAY,
    quote="Source coding theorem for symbol codes. For an ensemble X there exists a prefix code C with expected length "
    "satisfying H(X) ≤ L(C, X) < H(X) + 1.",
)
_BLOCKS = Source(
    cite=f"{_CITE_MACKAY}, exercise 5.21 and its solution, pp. 102 and 106",
    url=_URL_MACKAY,
    quote="Make Huffman codes for X², X³ and X⁴ where A_X = {0, 1} and P_X = {0.9, 0.1}. … A Huffman code for X³ is "
    "{000, 100, 010, 001, 101, 011, 110, 111} → {1, 011, 010, 001, 00000, 00001, 00010, 00011}. This has expected "
    "length L(C, X³) = 1.598 whereas the entropy H(X³) is 1.4069.",
)

#: Wikipedia's sentence, and what it takes there.
_SENTENCE = "this is an example of a huffman tree"
_SENTENCE_BITS = 135.0


def _table_mean(name: str) -> float:
    return engine.code_of(engine.TABLES[name]).mean


def _sentence_bits() -> float:
    return float(engine.text_figures(_SENTENCE, engine.code_of(engine.tally(_SENTENCE))).huffman)


def _three_tosses_by_hand() -> float:
    """MacKay's words for the eight rows of three tosses, each its length times its chance."""
    return 1 * 0.9**3 + 3 * 3 * 0.9**2 * 0.1 + 3 * 5 * 0.9 * 0.1**2 + 5 * 0.1**3


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: what stands in the first card (and a
    text), or the bent coin and its block in the second."""
    return dict(values)


CASES: tuple[Case, ...] = (
    Case(
        key="four_letters",
        unit="bit",
        # ½·1 + ¼·2 + ⅛·3 + ⅛·3 = 7/4.
        expected=lambda: 0.5 * 1 + 0.25 * 2 + 0.125 * 3 + 0.125 * 3,
        measured=lambda: _table_mean("shannon"),
        # Powers of a half: nothing to round.
        tolerance=0.0,
        sources=(_FOUR, _THEOREM_9),
        setting=_setting(source="shannon"),
    ),
    Case(
        key="huffman_1952",
        unit="bit",
        expected=lambda: 3.42,
        measured=lambda: _table_mean("huffman"),
        # Whole hundredths: only the last bits may differ.
        tolerance=1e-12,
        sources=(_TABLE_II, _PROCEDURE),
        setting=_setting(source="huffman"),
    ),
    Case(
        key="sentence",
        unit="bit",
        expected=lambda: _SENTENCE_BITS,
        measured=_sentence_bits,
        # A whole number of bits.
        tolerance=0.0,
        sources=(_TREE,),
        setting=_setting(source="text", text=_SENTENCE),
    ),
    Case(
        key="german",
        unit="bit",
        expected=lambda: 4.0629,
        measured=lambda: engine.code_of(engine.TABLES["german"]).entropy,
        # Printed to four decimals.
        tolerance=0.00005 / 4.0629,
        sources=(_GERMAN, _GERMAN_LETTERS),
        setting=_setting(source="german"),
    ),
    Case(
        key="english",
        unit="bit",
        expected=lambda: 4.15,
        measured=lambda: _table_mean("english"),
        # Printed to two decimals.
        tolerance=0.005 / 4.15,
        sources=(_ENGLISH, _SYMBOL_CODES),
        setting=_setting(source="english"),
    ),
    Case(
        key="three_tosses",
        unit="bit",
        # 1.598 bits for three tosses, by MacKay's words.
        expected=_three_tosses_by_hand,
        measured=lambda: 3 * engine.blocks(0.9, 3).per_toss[2],
        # The same sum in another order: only the last bits may differ.
        tolerance=1e-12,
        sources=(_BLOCKS,),
        setting=_setting(share=0.9, block=3.0),
    ),
)
