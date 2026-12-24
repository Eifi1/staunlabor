"""Who sorts faster?, checked: bubble sort on twenty reversed cards against
German Wikipedia's ``n·(n − 1)/2``; quicksort on twenty sorted ones against
English Wikipedia's partition of ``n − 1`` comparisons split off one card at a
time (derived); merge sort's mean for sixteen cards against German Wikipedia's
``2·l₀²/(l₀ + 1)`` for equal halves and its table's 45.689; quicksort's mean for
twenty against English Wikipedia's recurrence, worked in fractions; the fewest
questions for twenty cards and for a million against English Wikipedia's table
of ``⌈log₂(n!)⌉``.

The task's references were written from memory: Wikipedia's "Sorting
algorithm", "Bubble sort", "Merge sort", "Quicksort" and "Comparison sort" were
read from their wikitext, and German Wikipedia's "Bubblesort", "Insertionsort"
and "Mergesort", which give the counts English Wikipedia leaves as ``O(n²)``.
English Wikipedia's "Bubble sort" states no count but the order; its best case
is German Wikipedia's too. Knuth's *The Art of Computer Programming*, vol. 3,
was not reachable; German Wikipedia's mean of bubble sort's comparisons (cited
to him) is for the variant that stops at the last swap, not the page's, and is
not used. Quicksort's "1.39·n·log₂ n" holds as English Wikipedia writes it, an
approximation of its exact recurrence.

What is measured is the engine's :func:`~staunlabor.domain.experiments.sorting.figures`
and :func:`~staunlabor.domain.experiments.sorting.many`, the numbers the page
shows; the expected values are the sources' formulas worked by hand, in whole
numbers and fractions, never the engine's closed forms.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sorting as engine

_URL_BUBBLE_DE = "https://de.wikipedia.org/wiki/Bubblesort"
_URL_QUICK = "https://en.wikipedia.org/wiki/Quicksort"
_URL_MERGE_DE = "https://de.wikipedia.org/wiki/Mergesort"
_URL_COMPARISON = "https://en.wikipedia.org/wiki/Comparison_sort"

_BUBBLE_WORST = Source(
    cite="Wikipedia (de), “Bubblesort”, §Komplexität, Ungünstigster Fall",
    url=_URL_BUBBLE_DE,
    quote="Im Falle der umgekehrt sortierten Liste (n, n−1, …, 2, 1) werden maximal n·(n−1)/2 viele Vertauschungen "
    "ausgeführt: um das erste (und größte) Element n ganz nach rechts zu bewegen, werden n−1 Vertauschungen "
    "vorgenommen. … Da nur Paare vertauscht werden, die auch vorher verglichen wurden, benötigt der Algorithmus auch "
    "mindestens ebenso viele Vergleiche. Betrachtet man den Pseudocode des Algorithmus, so sieht man leicht ein, dass "
    "keine der Anweisungen öfter als ½(n²−n) -mal ausgeführt werden kann, also ist dies auch die bestmögliche untere "
    "Schranke.",
)
_BUBBLE_CODE = Source(
    cite="Wikipedia (de), “Bubblesort”, §Algorithmus (bubbleSort2)",
    url=_URL_BUBBLE_DE,
    quote="Allerdings nutzt diese einfachste Variante nicht die Eigenschaft aus, dass nach einer Iteration, in der "
    "keine Vertauschungen stattfanden, auch in den restlichen Iterationen keine Vertauschungen mehr stattfinden. … "
    "Die äußere Schleife durchläuft die zu sortierenden Daten, bis keine Vertauschungen mehr notwendig sind.",
)
_LOMUTO = Source(
    cite="Wikipedia, “Quicksort”, §Lomuto partition scheme",
    url=_URL_QUICK,
    quote="In most formulations, this scheme chooses as the pivot the last element in the array. … The complexity of "
    "Quicksort with this scheme degrades to O(n²) when the array is already in order, due to the partition being "
    "the worst possible one.",
)
_UNBALANCED = Source(
    cite="Wikipedia, “Quicksort”, §Average-case analysis, Using recurrences",
    url=_URL_QUICK,
    quote="In the most unbalanced case, a single quicksort call involves O(n) work plus two recursive calls on lists "
    "of size 0 and n−1",
)
_RECURRENCE = Source(
    cite="Wikipedia, “Quicksort”, §Average-case analysis, Using recurrences",
    url=_URL_QUICK,
    quote="So, averaging over all possible splits and noting that the number of comparisons for the partition is "
    "n − 1, the average number of comparisons over all permutations of the input sequence can be estimated "
    "accurately by solving the recurrence relation: C(n) = n − 1 + 1/n Σ_{i=0}^{n−1} (C(i)+C(n−i−1)) = n − 1 + "
    "2/n Σ_{i=0}^{n−1} C(i) … Solving the recurrence gives C(n) = 2n ln n ≈ 1.39n log₂n.",
)
_MERGE_EQUAL = Source(
    cite="Wikipedia (de), “Mergesort”, §Komplexität, Durchschnittliche und maximale Anzahl Vergleiche",
    url=_URL_MERGE_DE,
    quote="Für eine Gleichverteilung lässt sich auch die durchschnittliche Anzahl V_∅(l₀,l₁) … der Vergleiche genau "
    "berechnen, und zwar ist für l₁ = l₀ V_∅(l₀,l₀) = (Σ_{k=l₀}^{2l₀−1} C(k−1, l₀−1)·k) / (Σ_{k=l₀}^{2l₀−1} "
    "C(k−1, l₀−1)) = 2·l₀²/(l₀+1)",
)
_MERGE_TABLE = Source(
    cite="Wikipedia (de), “Mergesort”, §Komplexität, the table of S_∅(n) and S_m(n)",
    url=_URL_MERGE_DE,
    quote="Für die durchschnittliche Anzahl S_∅(n) an Vergleichen für einen ganzen Mergesort-Lauf von n Elementen "
    "errechnet man daraus … n = 16: S_∅(n) = 45,689, S_m(n) = 49",
)
_BOUND = Source(
    cite="Wikipedia, “Comparison sort”, §Number of comparisons required to sort a list",
    url=_URL_COMPARISON,
    quote="The sort algorithm must gain enough information from the comparisons to identify the correct permutation. "
    "If the algorithm always completes after at most f(n) steps, it cannot distinguish more than 2^f(n) cases "
    "because the keys are distinct and each comparison has only two possible outcomes. Therefore, 2^f(n) ≥ n!, or "
    "equivalently f(n) ≥ log₂(n!).",
)
_TABLE_TWENTY = Source(
    cite="Wikipedia, “Comparison sort”, the table beside §Number of comparisons required to sort a list",
    url=_URL_COMPARISON,
    quote="n | ⌈log₂(n!)⌉ | Minimum … 20 | 62 | 62",
)
_TABLE_MILLION = Source(
    cite="Wikipedia, “Comparison sort”, the table beside §Number of comparisons required to sort a list",
    url=_URL_COMPARISON,
    quote="n | ⌈log₂(n!)⌉ | n log₂ n − n/ln 2 … 1000000 | 18488885 | 18488874 … Below: Using Stirling's "
    "approximation, this lower bound is well-approximated by n log₂ n − n/ln 2.",
)

#: The page's twenty cards, sixteen for the merge table, a million for "many cards".
_TWENTY = 20
_SIXTEEN = 16
_MILLION = 1_000_000
#: The fewest questions for a million cards, English Wikipedia's table.
_TABLE_1E6 = 18_488_885


def _merge_equal(n: int) -> Fraction:
    """Merge sort's mean for ``n`` a power of two: two halves of ``n/2`` each,
    merged with the source's ``2·l₀²/(l₀ + 1)``, one card asking nothing."""
    if n == 1:
        return Fraction(0)
    half = n // 2
    return 2 * _merge_equal(half) + Fraction(2 * half * half, half + 1)


def _quick_recurrence(n: int) -> Fraction:
    """``C(n) = n − 1 + (2/n)·Σ_{i<n} C(i)``, ``C(0) = 0``, in fractions."""
    c = [Fraction(0)]
    for m in range(1, n + 1):
        c.append(m - 1 + Fraction(2, m) * sum(c))
    return c[n]


def _unbalanced(n: int) -> int:
    """Every partition of ``m`` cards asks ``m − 1`` and leaves ``m − 1``, the
    pivot the stretch's largest: ``(n − 1) + (n − 2) + … + 1``."""
    return sum(m - 1 for m in range(n, 1, -1))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's twenty shuffled cards from
    1945, a million at a hundred million a second, and what the case changes."""
    out: dict[str, float | str] = {
        "cards": float(_TWENTY),
        "order": "shuffled",
        "seed": float(engine.EXHIBIT_SEED),
        "many": float(engine.START_MANY),
        "speed": engine.START_SPEED,
    }
    out.update(values)
    return out


def _counts(cards: int, order: str) -> tuple[int, ...]:
    return engine.figures(engine.Deck(cards=cards, order=order)).counts


_BUBBLE, _MERGE, _QUICK = (engine.METHODS.index(m) for m in ("bubble", "merge", "quick"))

CASES: tuple[Case, ...] = (
    Case(
        key="reversed",
        unit="",
        # 20·19/2 = 190: every pass swaps all it compares, nineteen passes.
        expected=lambda: _TWENTY * (_TWENTY - 1) / 2,
        measured=lambda: _counts(_TWENTY, "reversed")[_BUBBLE],
        # Whole numbers.
        tolerance=0.0,
        sources=(_BUBBLE_WORST, _BUBBLE_CODE),
        setting=_setting(order="reversed"),
    ),
    Case(
        key="sorted",
        unit="",
        # 19 + 18 + … + 1 = 190: each pivot the largest, nothing split off.
        expected=lambda: _unbalanced(_TWENTY),
        measured=lambda: _counts(_TWENTY, "sorted")[_QUICK],
        tolerance=0.0,
        sources=(_LOMUTO, _UNBALANCED, _RECURRENCE),
        derived=True,
        setting=_setting(order="sorted"),
    ),
    Case(
        key="merge_mean",
        unit="",
        # 2·S(8) + 2·64/9 = 45.68889, the table's 45,689.
        expected=lambda: float(_merge_equal(_SIXTEEN)),
        measured=lambda: engine.figures(engine.Deck(cards=_SIXTEEN)).means[_MERGE],
        # The same fractions as floats: only the last bits may differ.
        tolerance=1e-12,
        sources=(_MERGE_EQUAL, _MERGE_TABLE),
        setting=_setting(cards=float(_SIXTEEN)),
    ),
    Case(
        key="quick_mean",
        unit="",
        # The recurrence for twenty in fractions: 71.105066.
        expected=lambda: float(_quick_recurrence(_TWENTY)),
        measured=lambda: engine.figures(engine.Deck()).means[_QUICK],
        # A closed form through H₂₀ against twenty exact steps: rounding only.
        tolerance=1e-12,
        sources=(_RECURRENCE,),
        setting=_setting(),
    ),
    Case(
        key="twenty",
        unit="",
        # 20! = 2,432,902,008,176,640,000 lies between 2⁶¹ and 2⁶²: 62.
        expected=lambda: (math.factorial(_TWENTY) - 1).bit_length(),
        measured=lambda: engine.figures(engine.Deck()).bound,
        tolerance=0.0,
        sources=(_BOUND, _TABLE_TWENTY),
        setting=_setting(),
    ),
    Case(
        key="million",
        unit="",
        # The table's 18,488,885 for a million cards.
        expected=lambda: _TABLE_1E6,
        measured=lambda: engine.many(_MILLION, engine.START_SPEED).bound,
        tolerance=0.0,
        sources=(_BOUND, _TABLE_MILLION),
        setting=_setting(),
    ),
)
