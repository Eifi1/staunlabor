"""Two metres in a cell, checked: the length of a human cell's DNA, of its longest chromosome and of all cells' together against
the values printed by Piovesan and others; the writing in compact discs, the room in the nucleus and the narrowest nucleus of
the plant with the most DNA known, each derived.

Read on 2026-12-26: Piovesan and others 2019 and Fernández and others 2024 at Europe PMC (the latter's abstract and text);
Wikipedia's "DNA", "Nucleic acid double helix", "Cell nucleus", "Compact disc" and "Circle packing".

The expected values are printed ones or worked by hand from the sources' numbers, never the engine's code; those numbers are
written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dna_length as engine

_LENGTH = Source(
    cite="A. Piovesan, M. C. Pelleri, F. Antonaros, P. Strippoli, M. Caracausi, L. Vitale, “On the length, weight and GC "
    "content of the human genome”, BMC Res. Notes 12, 106 (2019)",
    url="https://doi.org/10.1186/s13104-019-4137-z",
    quote="Considering a mean length in a diploid cell of 206.62 cm and the latest estimation of a mean of 3 × 1012 "
    "nucleated cells for a reference human being, the total extension in length of all nuclear DNA molecules present in a "
    "single human individual is of about 6.20 billion km",
)
_TABLE = Source(
    cite="A. Piovesan and others, BMC Res. Notes 12, 106 (2019), table 2, chromosome 1: 248,956,422 bp, 8.14 ± 0.08 cm",
    url="https://doi.org/10.1186/s13104-019-4137-z",
    quote="Bp, base pairs; cm, centimeters (variation was calculated considering the uncertainty of the bp number per DNA "
    "helical turn)",
)
_PITCH = Source(
    cite="Wikipedia, “DNA”, §Supercoiling",
    url="https://en.wikipedia.org/wiki/DNA",
    quote="With DNA in its “relaxed” state, a strand usually circles the axis of the double helix once every 10.4 base pairs",
)
_FOUR = Source(
    cite="Wikipedia, “DNA”, introduction",
    url="https://en.wikipedia.org/wiki/DNA",
    quote="Each nucleotide is composed of one of four nitrogen-containing nucleobases",
)
_DISC = Source(
    cite="Wikipedia, “Compact disc”, introduction",
    url="https://en.wikipedia.org/wiki/Compact_disc",
    quote="typically hold up to 74 minutes of audio or approximately 650 MiB of data",
)
_NUCLEUS = Source(
    cite="Wikipedia, “Cell nucleus”, §Structures",
    url="https://en.wikipedia.org/wiki/Cell_nucleus",
    quote="In human cells, the diameter of the nucleus is approximately six micrometres (μm).",
)
_HELIX = Source(
    cite="Wikipedia, “Nucleic acid double helix”, table of helix geometries, B-DNA: diameter 20 Å (2.0 nm)",
    url="https://en.wikipedia.org/wiki/Nucleic_acid_double_helix",
    quote="The B form described by James Watson and Francis Crick is believed to predominate in cells.",
)
_FERN = Source(
    cite="P. Fernández and others, “A 160 Gbp fork fern genome shatters size record for eukaryotes”, iScience 27, 109889 (2024)",
    url="https://doi.org/10.1016/j.isci.2024.109889",
    quote="At 160.45 Gbp/1C, this record-breaking genome challenges current understanding",
)
_PACKING = Source(
    cite="Wikipedia, “Circle packing”, §Densest packing: π/(2√3) ≈ 0.9069",
    url="https://en.wikipedia.org/wiki/Circle_packing",
    quote="Axel Thue published a proof that this same density is optimal among all packings, not just lattice packings",
)

#: Written out again: a pair's length, m; the thread's half thickness, m; pairs in a human cell.
_PAIR_M, _HALF_M, _HUMAN = 3.4e-9 / 10.4, 1e-9, 6.32e9


def _fern_um() -> float:
    """The ball in which cylinders of 2·160.45·10⁹ pairs leave 9.31 % free: V = πr²L/0.9069 = πD³/6."""
    room = math.pi * _HALF_M**2 * 2 * 160.45e9 * _PAIR_M / (math.pi / math.sqrt(12))
    return 1e6 * (6 * room / math.pi) ** (1 / 3)


def _setting(thread: engine.Thread) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"letters_bn": thread.letters_bn, "nucleus_um": thread.nucleus_um, "pulled": thread.pulled}


_HERE = engine.Thread()
_OUT = engine.Thread(pulled=1.0)
_FIRST = engine.Thread(letters_bn=0.248956422)
_PLANT = engine.Thread(letters_bn=320.9)


CASES: tuple[Case, ...] = (
    Case(
        key="length",
        unit="cm",
        expected=lambda: 206.62,
        measured=lambda: 100 * engine.figures(_OUT).out_m,
        # Printed as 206.62 ± 1.99 cm for 6.320012 thousand million pairs; the page rounds them to 6.32.
        tolerance=1e-4,
        sources=(_LENGTH, _PITCH),
        setting=_setting(_OUT),
    ),
    Case(
        key="chromosome",
        unit="cm",
        expected=lambda: 8.14,
        measured=lambda: 100 * engine.figures(_FIRST).length_m,
        # Printed to a tenth of a millimetre.
        tolerance=0.005 / 8.14,
        sources=(_TABLE, _PITCH),
        setting=_setting(_FIRST),
    ),
    Case(
        key="all",
        unit="au",
        # 6.20 thousand million km over 149.6 million km.
        expected=lambda: 6.20e12 / 1.495978707e11,
        measured=lambda: engine.figures(_HERE).all_au,
        # Printed to a hundredth of a thousand million km.
        tolerance=0.005 / 6.20,
        sources=(_LENGTH,),
        setting=_setting(_HERE),
    ),
    Case(
        key="discs",
        unit="CD",
        # Half of 6.32·10⁹ letters, two bits each: 790 million bytes on discs of 681.6 million.
        expected=lambda: _HUMAN / 2 * 2 / 8 / (650 * 1024 * 1024),
        measured=lambda: engine.figures(_HERE).set_discs,
        tolerance=1e-6,
        sources=(_FOUR, _DISC),
        derived=True,
        setting=_setting(_HERE),
    ),
    Case(
        key="share",
        unit="%",
        # 6.49 µm³ of thread in 113 µm³ of nucleus.
        expected=lambda: 100 * math.pi * _HALF_M**2 * _HUMAN * _PAIR_M / (4 / 3 * math.pi * 3e-6**3),
        measured=lambda: 100 * engine.figures(_HERE).share,
        tolerance=1e-6,
        sources=(_NUCLEUS, _HELIX),
        derived=True,
        setting=_setting(_HERE),
    ),
    Case(
        key="fern",
        unit="µm",
        expected=_fern_um,
        measured=lambda: engine.figures(_PLANT).narrowest_um,
        tolerance=1e-6,
        sources=(_FERN, _PACKING),
        derived=True,
        setting=_setting(_PLANT),
    ),
)
