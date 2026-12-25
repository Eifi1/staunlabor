"""How far one word is from another, checked: kitten and sitting, and flaw and lawn, against Wikipedia's examples;
intention and execution, against Jurafsky and Martin's; the three letters missing in the commonest changed CFTR gene,
against Wikipedia's account and the reference sequence; the ways to write six letters under seven, against the table of
Delannoy numbers; and a slip onto the neighbouring key at half a change (derived).

Read on 2026-12-25: Wikipedia's articles named below, section 2.9 of *Speech and Language Processing* (draft of 19 August
2026), and the coding sequence NM_000492.4 at the NCBI, whose words 506 to 510 are ATC ATC TTT GGT GTT and whose letters
1521 to 1523 are CTT. There is no time loop: what is measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import edit_distance as engine

_CITE_LEVENSHTEIN = "Wikipedia, “Levenshtein distance”"
_URL_LEVENSHTEIN = "https://en.wikipedia.org/wiki/Levenshtein_distance"

_KITTEN = Source(
    cite=_CITE_LEVENSHTEIN,
    url=_URL_LEVENSHTEIN,
    quote="The Levenshtein distance between kitten and sitting is 3.",
)
_FLAW = Source(
    cite=_CITE_LEVENSHTEIN,
    url=_URL_LEVENSHTEIN,
    quote="For example, flaw and lawn have Hamming distance 4 but Levenshtein distance 2: delete f from the beginning and "
    "insert n at the end.",
)
_CITE_SLP = "D. Jurafsky, J. H. Martin, “Speech and Language Processing”, draft of 19 August 2026, section 2.9"
_URL_SLP = "https://web.stanford.edu/~jurafsky/slp3/2.pdf"
_INTENTION = Source(
    cite=_CITE_SLP,
    url=_URL_SLP,
    quote="The Levenshtein distance between intention and execution is 5.",
)
_KEYBOARD = Source(
    cite=_CITE_SLP,
    url=_URL_SLP,
    quote="For spelling correction, for example, substitutions are more likely to happen between letters that are next to "
    "each other on the keyboard.",
)
_WEIGHTS = Source(
    cite="Wikipedia, “Edit distance”",
    url="https://en.wikipedia.org/wiki/Edit_distance",
    quote="Some edit distances are defined as a parameterizable metric calculated with a specific set of allowed edit "
    "operations, and each operation is assigned a cost (possibly infinite).",
)
_F508 = Source(
    cite="Wikipedia, “Cystic fibrosis transmembrane conductance regulator”",
    url="https://en.wikipedia.org/wiki/Cystic_fibrosis_transmembrane_conductance_regulator",
    quote="The ΔF508 mutation is a deletion of the C-G pair from position 507 along with the first two T-A pairs from "
    "position 508, leaving the DNA sequence A-T-T (paired with T-A-A) at position 507",
)
_REFERENCE = Source(
    cite="NCBI, Homo sapiens CF transmembrane conductance regulator (CFTR), mRNA, NM_000492.4",
    url="https://www.ncbi.nlm.nih.gov/nuccore/NM_000492.4",
    quote="ATCATCTTTGGTGTT",
)
_DELANNOY = Source(
    cite="Wikipedia, “Delannoy number”, with the array's row 6, column 7",
    url="https://en.wikipedia.org/wiki/Delannoy_number",
    quote="The Delannoy number D(m,n) also counts the global alignments of two sequences of lengths m and n",
)


def _setting(a: str, b: str, keys: str = "alike") -> dict[str, float | str]:
    return {"a": a, "b": b, "keys": keys}


def _figures(a: str, b: str, keys: str = "alike") -> engine.Figures:
    return engine.figures(engine.Setup(a=a, b=b, keys=keys))


def _distance_case(key: str, a: str, b: str, expected: float, *sources: Source) -> Case:
    return Case(
        key=key,
        unit="",
        expected=lambda: expected,
        measured=lambda: _figures(a, b).distance,
        tolerance=1e-12,
        sources=sources,
        setting=_setting(a, b),
    )


CASES: tuple[Case, ...] = (
    _distance_case("kitten", "KITTEN", "SITTING", 3.0, _KITTEN),
    _distance_case("flaw", "FLAW", "LAWN", 2.0, _FLAW),
    _distance_case("execution", "INTENTION", "EXECUTION", 5.0, _INTENTION),
    # One C and two T are missing.
    _distance_case("gene", "ATCATCTTTGGTGTT", "ATCATTGGTGTT", 3.0, _F508, _REFERENCE),
    Case(
        key="ways",
        unit="",
        expected=lambda: 19825.0,
        measured=lambda: float(_figures("KITTEN", "SITTING").ways),
        tolerance=1e-12,
        sources=(_DELANNOY,),
        setting=_setting("KITTEN", "SITTING"),
    ),
    Case(
        key="neighbour",
        unit="",
        # One change, G for H, at the page's own half.
        expected=lambda: 1 / 2,
        measured=lambda: _figures("GOTEL", "HOTEL", "qwerty").distance,
        tolerance=1e-12,
        sources=(_KEYBOARD, _WEIGHTS),
        derived=True,
        setting=_setting("GOTEL", "HOTEL", "qwerty"),
    ),
)
