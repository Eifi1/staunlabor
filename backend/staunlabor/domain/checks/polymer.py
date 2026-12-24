"""The thread out of a beaker, checked: a mean of a hundred at 99 % joined, against
English Wikipedia's Carothers equation; the ceiling of 199 for one hundredth too few of
one kind, against the same article; one molecule in ten still alone at nine tenths, against
Flory's distribution in "Step-growth polymerization"; how far nylon 6,6 has to be joined
for the "not less than 10,000" of Carothers' patent (derived, from his number and his
equation); where three-armed molecules make a net, against the formula in "Gelation"; and
that net's edge in an uneven mix, against the gel points measured for NASA in 1971.

The row's references were written from memory. Its 90 % → 10, 99 % → 100 and the formula
of the uneven mix hold; "all at once one molecule spans the beaker" does not, since the
net starts from nothing at the gel point and grows. Flory's papers of 1936 and 1941 and
Carothers and Hill's of 1932 were not read (paywalls); the patent stands in for the last.

The page draws the browser port (``simulate/polymer.ts``), held to this engine by
``engine-cases.json``; what is measured here is what the page shows, the beaker's count
where the source speaks of molecules. The expected values are the sources' numbers and
formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chain_growth as engine

_CAROTHERS = "https://en.wikipedia.org/wiki/Carothers_equation"

_LINEAR = Source(
    cite="Wikipedia, “Carothers equation”, §Linear polymers: two monomers in equimolar quantities",
    url=_CAROTHERS,
    quote="This equation shows that a high monomer conversion is required to achieve a high degree of "
    "polymerization. For example, a monomer conversion, p, of 98% is required for X̄n = 50, and p = 99% is "
    "required for X̄n = 100.",
)
_EXCESS = Source(
    cite="Wikipedia, “Carothers equation”, §Linear polymers: one monomer in excess",
    url=_CAROTHERS,
    quote="In the limit of complete conversion of the limiting reagent monomer, p → 1 and X̄n → (1+r)/(1−r). Thus "
    "for a 1% excess of one monomer, r = 0.99 and the limiting degree of polymerization is 199, compared to "
    "infinity for the equimolar case.",
)
_FLORY = Source(
    cite="Wikipedia, “Step-growth polymerization”, §Molecular weight distribution in linear polymerization",
    url="https://en.wikipedia.org/wiki/Step-growth_polymerization",
    quote="Px=(1−p)p^(x−1), where Px is the probability of finding a chain that is x units long and has an "
    "unreacted A. As x increases, the probability decreases.",
)
_PATENT = Source(
    cite="W. H. Carothers, “Linear condensation polymers”, U.S. Patent 2,071,250 (1937), claim 4",
    url="https://patents.google.com/patent/US2071250A/en",
    quote="A synthetic linear condensation polymer which is crystalline and fusible without decomposition and "
    "having an average molecular weight not less than 10,000.",
)
_NYLON = Source(
    cite="Wikipedia, “Carothers equation”, §Linear polymers: two monomers in equimolar quantities",
    url=_CAROTHERS,
    quote="An example is the synthesis of nylon-6,6 whose formula is [−NH−(CH2)6−NH−CO−(CH2)4−CO−]n from one mole "
    "of hexamethylenediamine, H2N(CH2)6NH2, and one mole of adipic acid, HOOC−(CH2)4−COOH.",
)
_GEL = Source(
    cite="Wikipedia, “Gelation”, §Flory Stockmayer approach",
    url="https://en.wikipedia.org/wiki/Gelation",
    quote="This relation yields to an expression for the extent of reaction of A functional groups at the gel point "
    "pc=1/{r[1+ρ(f−2)]}^(1/2) where r is the ratio of all A groups to all B groups.",
)
_MEASURED = Source(
    cite="F. J. Martinelli, J. H. Hodgkin, “Binder Model System to be Used for Determination of Prepolymer "
    "Functionality”, NASA-CR-129505 (Stanford Research Institute, 1971), p. 3",
    url="https://ntrs.nasa.gov/api/citations/19730003394/downloads/19730003394.pdf",
    quote="Flory's theory was verified for simple (2/3,2) systems, i.e., systems containing a triacid, a diacid, and "
    "a diol under excess alcohol conditions. It was found that at the gel point the equation r = P + 1 was obeyed, "
    "where r is the ratio of alcohol to acid groups and P is the mole fraction of acid groups contributed by the "
    "triacid.",
)
_TRIOL = Source(
    cite="F. J. Martinelli, J. H. Hodgkin, NASA-CR-129505 (1971), p. 7, on trimethylol ethane",
    url="https://ntrs.nasa.gov/api/citations/19730003394/downloads/19730003394.pdf",
    quote="The results from four different experiments using this compound with decanediol and sebacic acid under "
    "excess hydroxyl conditions ((3,2/2) systems) agreed quite well with theory (see Table 1, Runs 14-17). … The "
    "results obtained for the (2/3,2) excess carboxyl systems, however, consistently deviated from theory (Table 1).",
)

#: Nylon 6,6's C12H22N2O2, weighed by hand with the atoms' standard masses, for each pair.
_PAIR_G = 12 * 12.011 + 22 * 1.008 + 2 * 14.007 + 2 * 15.999
#: The measured edge: half the acid groups on the triacid, so 1.5 alcohol groups for each.
_HALF = 0.5


def _setting(progress: float, balance: float = 1.0, branched: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"progress": progress, "balance": balance, "branched": branched, "seed": 1.0}


CASES: tuple[Case, ...] = (
    Case(
        key="hundred",
        unit="",
        # Of 1200 molecules, 1188 joins leave 12.
        expected=lambda: 100.0,
        measured=lambda: engine.figures(engine.Batch(progress=0.99)).mean,
        # A whole number of joins: rounding only.
        tolerance=1e-9,
        sources=(_LINEAR,),
        setting=_setting(0.99),
    ),
    Case(
        key="excess",
        unit="",
        expected=lambda: 199.0,
        measured=lambda: engine.figures(engine.Batch(progress=0.999, balance=0.99)).at_most or 0.0,
        # The source's own rounding-free number.
        tolerance=1e-9,
        sources=(_EXCESS,),
        setting=_setting(0.999, balance=0.99),
    ),
    Case(
        key="alone",
        unit="",
        # (1 − 0.9)·0.9⁰: a tenth of the molecules. The beaker's one draw has 10 of 120.
        expected=lambda: 0.1,
        measured=lambda: engine.chains(1, 0.9) / sum(engine.chains(n, 0.9) for n in range(1, 2000)),
        # The sum stops at 2000, where 0.9^2000 is left out: nothing.
        tolerance=1e-9,
        sources=(_FLORY,),
        setting=_setting(0.9),
    ),
    Case(
        key="ten_thousand",
        unit="",
        # 226.32 g/mol for a pair, 113.16 for one: 1 − 113.16/10,000 = 0.98868.
        expected=lambda: 1 - _PAIR_G / 2 / 10_000,
        measured=lambda: engine.progress_for(engine.THREAD_LENGTH),
        # The same masses by another hand.
        tolerance=1e-9,
        sources=(_PATENT, _LINEAR, _NYLON),
        derived=True,
        setting=_setting(0.989),
    ),
    Case(
        key="net",
        unit="",
        # r = 1, ρ = 1, f = 3: 1/√2 = 0.7071.
        expected=lambda: 1 / math.sqrt(2),
        measured=lambda: engine.figures(engine.Batch(progress=0.7, branched=1.0)).gel_at or 0.0,
        # The same root.
        tolerance=1e-9,
        sources=(_GEL,),
        setting=_setting(0.7, branched=1.0),
    ),
    Case(
        key="edge",
        unit="",
        # r = 1 + P = 1.5 alcohol groups for each acid one, every acid group joined: p = 1.
        expected=lambda: 1.0,
        measured=lambda: (
            engine.figures(engine.Batch(progress=0.999, balance=1 / (1 + _HALF), branched=_HALF)).gel_at or 0.0
        ),
        # Its triol's four gel points (Table 1, runs 14 to 17) lie up to 0.6 % over the
        # theory's branching of one half, 0.2 % in the share joined.
        tolerance=5e-3,
        sources=(_MEASURED, _TRIOL),
        setting=_setting(0.999, balance=1 / (1 + _HALF), branched=_HALF),
    ),
)
