"""Reckoning with switches, checked: Leibniz's own sum 101 + 1011 = 10000 of
1703, in which every place carries; Shannon's rule for a place, in all eight
ways its three wires can stand; a place of nine NAND gates and no other; the 65
steps the slowest change of a row of 32 places takes; 3 added to 1111, read as
−1, with the last carry left out; and the longest carry of two 40-place
numbers, 4.62 places on average (Burks, Goldstine and von Neumann, 1946).

The task's references were written from memory. Leibniz's *Explication* was
read as page images of the Académie's volume (a scan at the University of Bari;
the translation's own site needs a browser and was not read), Shannon's thesis
as page images of the scan at MIT's Center for Bits and Atoms (the library's
own copy answers a script with a check for bots and was left alone), the 1946
report as page images of the institute's own scan, Wikipedia's articles from their wikitext.

The page runs the browser port (``simulate/adder.ts``), held to this engine by
``engine-cases.json``. Leibniz's result, Wikipedia's counts and the report's
average are the sources' printed figures, Shannon's rule his sentence written
as code; none is the engine's own.
"""

from __future__ import annotations

from itertools import product

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import binary_adder as engine

_URL_ADDER = "https://en.wikipedia.org/wiki/Adder_(electronics)"
_URL_NAND = "https://en.wikipedia.org/wiki/NAND_logic"
_URL_TWOS = "https://en.wikipedia.org/wiki/Two%27s_complement"

_LEIBNIZ = Source(
    cite="G. W. Leibniz, “Explication de l'arithmétique binaire”, Mémoires de l'Académie royale des sciences (1703), "
    "p. 86, the second of three sums, dots under the places that carry",
    url="https://www.uniba.it/it/docenti/petrocelli-carla/attivita-didattica/explication-de-larithmetique-binaire-1.pdf",
    quote="Cette expression des Nombres étant établie, sert à faire très-facilement toutes sortes d'opérations. Pour "
    "l'Addition par exemple. 101 ‖ 5, 1011 ‖ 11, 10000 ‖ 16.",
)
_SHANNON = Source(
    cite="C. E. Shannon, A Symbolic Analysis of Relay and Switching Circuits (master's thesis, MIT, 1937), p. 60, "
    "“Electric Adder to the Base Two”",
    url="https://fab.cba.mit.edu/classes/862.16/notes/computation/Shannon-1937.pdf",
    quote="s_j is one if just one of a_j, b_j, c_j is one, or if all three are one. … c_{j+1} is one if two or if three "
    "of these variables are one.",
)
_NINE = Source(
    cite="Wikipedia, “Adder (electronics)”, §Full adder",
    url=_URL_ADDER,
    quote="Due to the functional completeness property of the NAND and NOR gates, a full adder can also be implemented "
    "using nine NAND gates, or nine NOR gates.",
)
_UNIVERSAL = Source(
    cite="Wikipedia, “NAND logic”, §Making other gates by using NAND gates",
    url=_URL_NAND,
    quote="A NAND gate is a universal gate, meaning that any other gate can be represented as a combination of NAND gates.",
)
_RIPPLE = Source(
    cite="Wikipedia, “Adder (electronics)”, §Ripple-carry adder",
    url=_URL_ADDER,
    quote="Each full adder requires three levels of logic. In a 32-bit ripple-carry adder, there are 32 full adders, so "
    "the critical path (worst case) delay is 3 (from input to C_out of first adder) + 31 × 2 (for carry propagation in "
    "latter adders) = 65 gate delays.",
)
_MINUS_ONE = Source(
    cite="Wikipedia, “Two's complement”, §Why it works, Example",
    url=_URL_TWOS,
    quote="Adding 0011 (3.) to 1111 (−1.) at first seems to give the incorrect answer of 10010. However, the hardware "
    "can simply ignore the left-most bit to give the correct answer of 0010 (2.).",
)
_REPORT_CITE = (
    "A. W. Burks, H. H. Goldstine, J. von Neumann, Preliminary discussion of the logical design of an electronic "
    "computing instrument (Institute for Advanced Study, 1946), §5.6, pp. 17–19"
)
_URL_REPORT = "https://www.ias.edu/sites/default/files/library/Prelim_Disc_Logical_Design.pdf"
_AVERAGE = Source(
    cite=_REPORT_CITE,
    url=_URL_REPORT,
    quote="… i.e., an average length of about 5 for the longest carry sequence. (The actual value of a_40 is 4.62.)",
)
_SEQUENCE = Source(
    cite=_REPORT_CITE,
    url=_URL_REPORT,
    quote="Hence these must form the combination 1, 1. The next v-1 digits must propagate the carry, hence each of "
    "these must form the combination 1, 0 or 0, 1. (The combinations 1, 1 and 0, 0 do not propagate a carry.)",
)


def _rows_after_shannon() -> float:
    """In how many of the eight ways its three wires can stand a place of the
    page's does what Shannon's sentence says."""
    found = 0
    for a, b, c in product((0, 1), repeat=3):
        state = engine.settled("five", (a,), (b,), c)
        ones = [a, b, c].count(1)
        found += engine.sums_of("five", state) == (int(ones == 1 or ones == 3),) and engine.carries_of(
            "five", state
        ) == (int(ones == 2 or ones == 3),)
    return float(found)


def _nands_that_add() -> float:
    """The NAND gates of the page's other place, if it adds as the five gates do; else none."""
    made = engine.BUILDS["nand"].gates.values()
    for a, b, c in product((0, 1), repeat=3):
        state = engine.settled("nand", (a,), (b,), c)
        if engine.number((*engine.sums_of("nand", state), *engine.carries_of("nand", state))) != a + b + c:
            return 0.0
    return float(len(made)) if all(g.kind == "nand" for g in made) else 0.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the two numbers, the ninth switch, the
    reading with a minus sign (1 on) and what a place is built of."""
    out: dict[str, float | str] = {"a": 6.0, "b": 7.0, "one": 0.0, "signed": 0.0, "build": "five"}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="leibniz",
        unit="",
        # His result as printed, 10000, read in binary.
        expected=lambda: float(int("10000", 2)),
        measured=lambda: float(engine.figures(engine.Switches(a=0b0101, b=0b1011)).with_carry),
        # Whole numbers: nothing to round. The same for every case but the last.
        tolerance=0.0,
        sources=(_LEIBNIZ,),
        setting=_setting(a=5.0, b=11.0),
    ),
    Case(
        key="shannon",
        unit="",
        # Three wires, each on or off: 2³ rows, and all of them must agree.
        expected=lambda: 8.0,
        measured=_rows_after_shannon,
        tolerance=0.0,
        sources=(_SHANNON,),
        setting=_setting(a=15.0, b=15.0, one=1.0),
    ),
    Case(
        key="nine_nand",
        unit="",
        expected=lambda: 9.0,
        measured=_nands_that_add,
        tolerance=0.0,
        sources=(_NINE, _UNIVERSAL),
        setting=_setting(build="nand"),
    ),
    Case(
        key="sixty_five",
        unit="",
        # 3 + 31 · 2 = 65.
        expected=lambda: 3.0 + 31 * 2,
        measured=lambda: float(engine.longest_way(32)),
        tolerance=0.0,
        sources=(_RIPPLE,),
        setting={"width": 32.0},
    ),
    Case(
        key="minus_one",
        unit="",
        # 3 + (−1) = 2.
        expected=lambda: 3.0 + -1.0,
        measured=lambda: float(engine.figures(engine.Switches(a=0b1111, b=0b0011)).signed_shown),
        tolerance=0.0,
        sources=(_MINUS_ONE,),
        setting=_setting(a=15.0, b=3.0, signed=1.0),
    ),
    Case(
        key="average",
        unit="",
        expected=lambda: 4.62,
        measured=lambda: engine.mean_longest(40),
        # The report prints two decimals: half of the last one.
        tolerance=0.005 / 4.62,
        sources=(_AVERAGE, _SEQUENCE),
        setting={"width": 40.0},
    ),
)
