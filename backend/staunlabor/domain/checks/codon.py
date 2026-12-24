"""Three letters, one building block, checked: the strand's twenty blocks against NCBI's own
translation; the sixth block after the start word, the one sickle-cell haemoglobin has another of; how
many wrong third letters change nothing; the 134 silent ones counted from the table's groups; what a
wrong letter costs in the real code, and what it costs on average in a code dealt out at random.

Read: NCBI's page of the genetic codes and its record of beta-globin's messenger RNA, MedlinePlus's
page on the gene, and, in the full texts on Europe PMC, the passages used here of Novozhilov et al.
(2007), Santos and Monteagudo (2011) and Geyer and Madany Mamlouk (2018). Of Haig and Hurst (1991) and
Freeland and Hurst (1998) only the abstracts were open; Crick et al. (1961) is told as Wikipedia tells it.

There is no time loop: the page plays the browser port (``simulate/codon.ts``), held to this engine by
``engine-cases.json``. The amino acids' values are written out again here from the source's table.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import genetic_code as engine

_TABLE = Source(
    cite="NCBI, “The Genetic Codes”, 1. The Standard Code",
    url="https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi",
    quote="AAs = FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG",
)
_GLOBIN = Source(
    cite="NCBI Nucleotide, Homo sapiens hemoglobin subunit beta (HBB), mRNA, NM_000518.5, CDS 51..494",
    url="https://www.ncbi.nlm.nih.gov/nuccore/NM_000518.5",
    quote='/translation="MVHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFE …',
)
_SICKLE = Source(
    cite="MedlinePlus Genetics, “HBB gene”",
    url="https://medlineplus.gov/genetics/gene/hbb/",
    quote="Specifically, the amino acid glutamic acid is replaced with the amino acid valine at position 6 in "
    "beta-globin, written as Glu6Val (E6V).",
)
_THIRD = Source(
    cite="A. S. Novozhilov, Y. I. Wolf, E. V. Koonin, “Evolution of the genetic code: partial optimization of a "
    "random code for robustness to translation error in a rugged fitness landscape”, Biology Direct 2, 24 (2007)",
    url="https://doi.org/10.1186/1745-6150-2-24",
    quote="69% of the point mutations in the third codon position are synonymous, only 4% of the mutations in the "
    "first position are synonymous, and none of the point mutations in the second position are synonymous.",
)
_COST = Source(
    cite="J. Santos, Á. Monteagudo, “Simulated evolution applied to study the genetic code optimality using a model "
    "of codon reassignments”, BMC Bioinformatics 12, 56 (2011)",
    url="https://doi.org/10.1186/1471-2105-12-56",
    quote="The changes from and to “stop” codons are ignored, while synonymous changes (the mutated codon encoding "
    "the same amino acid) are included in the calculation. … the MS value of the standard genetic code is 5.19.",
)
_DEALT = Source(
    cite="J. Santos, Á. Monteagudo, BMC Bioinformatics 12, 56 (2011), the model of hypothetical codes",
    url="https://doi.org/10.1186/1471-2105-12-56",
    quote="Each alternative code is formed by randomly assigning each of the 20 amino acids to one of these sets. "
    "The three stop codons remain invariant in position",
)
_POLAR = Source(
    cite="R. Geyer, A. Madany Mamlouk, “On the efficiency of the genetic code after frameshift mutations”, "
    "PeerJ 6, e4825 (2018), Table 1",
    url="https://doi.org/10.7717/peerj.4825",
    quote="Alanine Ala 7.0 Glycine Gly 7.9 Proline Pro 6.6 Arginine Arg 9.1 Histidine His 8.4 Serine Ser 7.5 "
    "Aspartic acid Asp 13.0 Isoleucine Ile 4.9 Threonine Thr 6.6 Asparagine Asn 10.0 Leucine Leu 4.9 "
    "Tryptophan Trp 5.2 Cysteine Cys 4.8 Lysine Lys 10.1 Tyrosine Tyr 5.4 Glutamic acid Glu 12.5 "
    "Methionine Met 5.3 Valine Val 5.6 Glutamine Gln 8.6 Phenylalanine Phe 5.0",
)

#: NCBI's translation of the whole messenger, its first twenty letters.
_TRANSLATION = "MVHLTPEEKSAVTALWGKVN"
#: ``_POLAR``'s table, read across.
_VALUES = (7.0, 7.9, 6.6, 9.1, 8.4, 7.5, 13.0, 4.9, 6.6, 10.0, 4.9, 5.2, 4.8, 10.1, 5.4, 12.5, 5.3, 5.6, 8.6, 5.0)


def _agreeing() -> float:
    chain = engine.read(engine.STRAND).chain
    return float(sum(a == b for a, b in zip(chain, _TRANSLATION, strict=True)))


def _sickle_block() -> float:
    """Where the chain with the U has its other block, counted as MedlinePlus counts: without the start's."""
    outcome = engine.compare(engine.changed(engine.STRAND, engine.SICKLE_PLACE, "U"))
    if (outcome.gone, outcome.fresh) != ("E", "V"):
        raise ValueError("the change is glutamic acid to valine")
    return float(outcome.front)


def _third_silent() -> float:
    third = engine.census()[2]
    return 100 * third.same / (third.same + third.other + third.stop)


def _dealt_by_hand() -> float:
    """Of 549 wrong letters 134 are silent and 23 end the chain: 392 of the other 526 lead to another
    block, and there any two of the twenty meet as often as any others."""
    n = len(_VALUES)
    mean = sum(_VALUES) / n
    return 392 / 526 * 2 * sum((v - mean) ** 2 for v in _VALUES) / (n - 1)


def _dealt_mean() -> float:
    pile = engine.heap(1)
    return pile.total / pile.drawn


def _setting(strand: str = engine.STRAND, place: int = engine.EXHIBIT_PLACE) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the strand, the letter looked at, one round of random codes."""
    return {"strand": strand, "place": float(place), "rounds": 1.0}


CASES: tuple[Case, ...] = (
    Case(
        key="chain",
        unit="",
        expected=lambda: 20.0,
        measured=_agreeing,
        # A count.
        tolerance=0.0,
        sources=(_GLOBIN, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="sickle",
        unit="",
        expected=lambda: 6.0,
        measured=_sickle_block,
        # A count.
        tolerance=0.0,
        sources=(_SICKLE, _GLOBIN),
        setting=_setting(engine.changed(engine.STRAND, engine.SICKLE_PLACE, "U"), engine.SICKLE_PLACE),
    ),
    Case(
        key="third",
        unit="%",
        expected=lambda: 69.0,
        measured=_third_silent,
        # The source gives whole per cent.
        tolerance=0.5 / 69,
        sources=(_THIRD,),
        setting=_setting(),
    ),
    Case(
        key="silent",
        unit="",
        # Third letter: eight groups of four, twelve pairs, isoleucine's three. First: leucine's and arginine's.
        expected=lambda: 8.0 * 4 * 3 + 12 * 2 + 3 * 2 + 2 * 4,
        measured=lambda: float(sum(tally.same for tally in engine.census())),
        tolerance=0.0,
        sources=(_TABLE,),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="cost",
        unit="",
        expected=lambda: 5.19,
        measured=lambda: engine.NATURAL,
        # The source's last digit.
        tolerance=0.005 / 5.19,
        sources=(_COST, _POLAR),
        setting=_setting(),
    ),
    Case(
        key="dealt",
        unit="",
        expected=_dealt_by_hand,
        measured=_dealt_mean,
        # The mean of 10,000 codes that scatter by 1.5: three standard errors.
        tolerance=0.005,
        sources=(_DEALT, _POLAR),
        setting=_setting(),
        derived=True,
    ),
)
