"""The antibodies' keys, checked: the combinations of gene pieces against VBASE's counts (derived: the source gives the
counts, not the product); the chance that no key fits, and how many keys are enough for 99 of 100 germs, against
Altan-Bonnet, Mora and Walczak's review; the draws themselves against the mean that chance asks for (derived); the
doubling at eight hours, counted step by step (derived); and what a hundred waiting cells save (derived).

Read on 2026-12-24. Janeway's textbook and Alberts' at the NCBI Bookshelf stand behind a browser check and were not
read; Perelson and Oster 1979 is behind a paywall, so the chance is quoted from the review.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import clonal_selection as engine

_REVIEW = (
    "G. Altan-Bonnet, T. Mora, A. M. Walczak, “Quantitative immunology for physicists”, Physics Reports 849 (2020), "
    "1–83, arXiv:1907.03891"
)
_URL_REVIEW = "https://arxiv.org/abs/1907.03891"

_VBASE = Source(
    cite="VBASE, the database of human antibody genes, MRC Laboratory of Molecular Biology, Cambridge: numbers of "
    "functional segments",
    url="https://www2.mrc-lmb.cam.ac.uk/vbase/numbers2.php",
    quote="This list denotes the numbers of functional VH, VK, VL, D, JH, JK and JL segments that belong to their "
    "respective V gene families. … The numbers in these tables should therefore be regarded as the known maximum number "
    "of functional segments.",
)
_CHOICE = Source(
    cite="Wikipedia, “Antibody”, §V(D)J recombination",
    url="https://en.wikipedia.org/wiki/Antibody",
    quote="In the bone marrow, each developing B cell will assemble an immunoglobulin variable region by randomly "
    "selecting and combining one V, one D and one J gene segment (or one V and one J segment in the light chain).",
)
_ESCAPE = Source(
    cite=f"{_REVIEW}, equation 44",
    url=_URL_REVIEW,
    quote="The probability that an epitope escapes the immune system is then given by pe = (1 − p)^R ≈ e^(−pR).",
)
_CHANCE = Source(
    cite=f"{_REVIEW}, on cross-reactivity",
    url=_URL_REVIEW,
    quote="the probability that a random antigen and receptor bind together, is thought to be around 10⁻⁵",
)
_ENOUGH = Source(
    cite=f"{_REVIEW}, on the size of the repertoire",
    url=_URL_REVIEW,
    quote="De Boer and Perelson estimated that 99% of antigens, presenting each 10 epitopes, were recognized by at "
    "least one antibody of the immune system. This implies pe¹⁰ ∼ 10⁻², and R* ∼ 5 · 10⁴ − 5 · 10⁵",
)
_DIVISION = Source(
    cite="K. A. Pape and others, “Visualization of the genesis and fate of isotype-switched B cells during a primary "
    "immune response”, Journal of Experimental Medicine 197 (2003), 1677–1687",
    url="https://doi.org/10.1084/jem.20012065",
    quote="This profile is consistent with the cell division time of 4–8 h reported for B cell centroblasts",
)
_CLONE = Source(
    cite="Wikipedia, “Clonal selection”",
    url="https://en.wikipedia.org/wiki/Clonal_selection",
    quote="a specific antigen activates (i.e. selects) only its counter-specific cell, which then induces that "
    "particular cell to multiply, producing identical clones for antibody production.",
)
_MEMORY = Source(
    cite="Wikipedia, “Immunological memory”",
    url="https://en.wikipedia.org/wiki/Immunological_memory",
    quote="After a second encounter with the same antigen, they recognize the antigen and mount a faster and more "
    "robust response.",
)

_PAGE = engine.Setup()


def _doubled(start: float, hours: float, every: float) -> float:
    """The cells after ``hours``, doubled one division after the other."""
    cells = start
    for _ in range(round(hours / every)):
        cells += cells
    return cells


def _grown(days: float) -> float:
    """The clone after ``days``, of the first of the page's cells whose key fits; naught if none did."""
    found = engine.moment(_PAGE, engine.GERM, engine.first_fit(_PAGE.cuts, engine.GERM) or 0, days)
    return found.first if found.fits else 0.0


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, no cell drawn yet, and what the case changes."""
    start = {"cuts": 5.0, "division_h": 8.0, "needed": 1e6, "memory": 100.0, "cells": 0.0, "days": 0.0}
    return {**start, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="pieces",
        unit="",
        # 51 · 25 · 6 = 7650 heavy chains; 40 · 5 + 31 · 4 = 324 light ones; 7650 · 324 = 2 478 600.
        expected=lambda: 51 * 25 * 6 * (40 * 5 + 31 * 4),
        measured=lambda: float(engine.COMBINATIONS),
        tolerance=1e-12,
        sources=(_VBASE, _CHOICE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="none",
        unit="",
        # e^(−10⁻⁵ · 300 000) = e⁻³ = 0.049787.
        expected=lambda: math.exp(-1e-5 * 300_000),
        measured=lambda: engine.moment(_PAGE, engine.GERM, 300_000, 0.0).none,
        # The source's ≈: (1 − p)ⁿ lies p²n/2 = 1.5·10⁻⁵ under e^(−pn).
        tolerance=1e-4,
        sources=(_ESCAPE, _CHANCE),
        setting=_setting(cells=300_000.0),
    ),
    Case(
        key="enough",
        unit="",
        # The source's R* ~ 5 · 10⁴ for a chance of 10⁻⁵.
        expected=lambda: 5e4,
        measured=lambda: float(engine.cells_for(5, 1 - 0.01 ** (1 / 10))),
        # The source rounds to one figure: ln(10²)/10 · 10⁵ = 46 052.
        tolerance=0.1,
        sources=(_ENOUGH, _CHANCE),
        setting=_setting(cells=46_052.0),
    ),
    Case(
        key="draws",
        unit="",
        # A chance of 1 in 10⁴, a million cells: 100 fits in the mean.
        expected=lambda: 1e-4 * 1_000_000,
        measured=lambda: float(engine.moment(engine.Setup(cuts=4), engine.GERM, 1_000_000, 0.0).fits),
        # Chance spreads such a count by √100 = 10, a tenth; three times that is allowed.
        tolerance=0.3,
        sources=(_ESCAPE,),
        derived=True,
        setting=_setting(cuts=4.0, cells=1_000_000.0),
    ),
    Case(
        key="doubling",
        unit="",
        # Two days are six divisions of 8 h: 2, 4, 8, 16, 32, 64.
        expected=lambda: _doubled(1, 48, 8),
        measured=lambda: _grown(2.0),
        tolerance=1e-12,
        sources=(_CLONE, _DIVISION),
        derived=True,
        setting=_setting(cells=70_914.0, days=2.0),
    ),
    Case(
        key="saved",
        unit="d",
        # From 1 to 100 cells at a doubling every 8 h: 8 h · log₂ 100 = 53.15 h = 2.2146 days.
        expected=lambda: 8 * math.log(100) / math.log(2) / 24,
        measured=lambda: engine.figures(_PAGE).saved_days,
        # The same number by another way: rounding only.
        tolerance=1e-9,
        sources=(_MEMORY, _DIVISION),
        derived=True,
        setting=_setting(),
    ),
)
