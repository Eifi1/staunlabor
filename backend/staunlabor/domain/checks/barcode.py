"""The last digit keeps watch, checked: the sum of a pen's twelve digits; the slip that a
bar code does not notice, on a book's number; the share of such slips; the old book
number and the bank account of the published examples; and the last digit of a Swiss
insurance number, by hand.

The task's references were written from memory. What did not hold: English Wikipedia's
"International Article Number" has the rule notice 90 % of all neighbours changed over;
that counts the pairs of equal digits, which cannot be changed over. Of the 90 pairs of
unlike digits it notices 80, 88.9 %, as the article on the American code works out. A
scanner's beep says that a number was read, not that it was wrong. GS1's own page on the
check digit refuses a reader without a browser; its General Specifications are open and
say the same. The insurance's own sheet with an example is gone, so the number here is
made up, and the rule's source for it is German Wikipedia.

The page runs the browser port (``simulate/barcode.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import check_digit as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/"
_GS1 = Source(
    cite="GS1 General Specifications Standard, release 26.0 (January 2026), §7.9.1, table 7-8",
    url="https://ref.gs1.org/standards/genspecs/",
    quote="Subtract sum from nearest equal or higher multiple of ten = check digit",
)
_PEN = Source(
    cite="Wikipedia, “International Article Number”, §Calculation examples",
    url=f"{_WIKIPEDIA}International_Article_Number",
    quote="The nearest multiple of 10 that is equal to or higher than the checksum, is 90. Subtract them: "
    "90 - 89 = 1, which is the check digit x of the barcode.",
)
_SWAP = Source(
    cite="Wikipedia, “ISBN”, §ISBN-13 check digit calculation",
    url=f"{_WIKIPEDIA}ISBN",
    quote="Specifically, if the difference between two adjacent digits is 5, the check digit will not catch "
    "their transposition. For instance, the above example allows this situation with the 6 followed by a 1. "
    "The correct order contributes 3 × 6 + 1 × 1 = 19 to the sum, while if the digits are transposed "
    "(1 followed by a 6), the contribution of those two digits will be 3 × 1 + 1 × 6 = 9.",
)
_MISSED = Source(
    cite="Wikipedia, “Universal Product Code”, §Check digit calculation",
    url=f"{_WIKIPEDIA}Universal_Product_Code",
    quote="therefore the proportion of non-detectable transposition errors is (ignoring the transpositions "
    "where d = 0): 10/(18 + 16 + 14 + 12 + 10 + 8 + 6 + 4 + 2) = 10/90 = 11.111…%.",
)
_ISBN = Source(
    cite="Wikipedia, “ISBN”, §ISBN-10 check digits",
    url=f"{_WIKIPEDIA}ISBN",
    quote="0 + 27 + 0 + 42 + 24 + 0 + 24 + 3 + 10 + 2 = 132 = 12×11.",
)
_IBAN = Source(
    cite="Wikipedia, “International Bank Account Number”, §Modulo operation on IBAN",
    url=f"{_WIKIPEDIA}International_Bank_Account_Number",
    quote="the final result is D mod 97 = 1 and the IBAN has passed this check digit test.",
)
_AHV = Source(
    cite="Wikipedia (deutsch), „Alters- und Hinterlassenenversicherung“, Versichertennummer seit dem 1. Juli 2008",
    url="https://de.wikipedia.org/wiki/Alters-_und_Hinterlassenenversicherung",
    quote="Die AHV-Nummer beginnt mit 756 (dreistelliger ISO-3166-Code für die Schweiz), gefolgt von neun "
    "zufälligen Ziffern, und einer Prüfziffer. Die AHV-Nummer ist somit ein gültiger EAN-13-Code.",
)
_UPI = Source(
    cite="Zentrale Ausgleichsstelle ZAS, UPI – Benutzerhandbuch, Version 3.4, §5.1.2.2.2",
    url="https://www.zas.admin.ch/dam/de/sd-web/Ivf0gI31cqvU/upi%20-%20handbook%20v3.2de.pdf",
    quote="Die Prüfziffer der AHV-Nummer soll sicherstellen, dass diese Nummer gültig ist (zwecks Erkennung "
    "von Tippfehlern).",
)


def _iban_by_hand() -> float:
    """In pieces of nine digits, as the source goes: 70, 29, 24 and 1 are left."""
    rest = 0
    for piece in ("321428291", "2345698", "7654321", "61182"):
        rest = int(f"{rest or ''}{piece}") % 97
    return float(rest)


def _book_moved() -> float:
    book = engine.NUMBERS["book"]
    return float(sum(engine.products(book)) - sum(engine.products(engine.swapped(book, 9))))


CASES: tuple[Case, ...] = (
    Case(
        key="pen",
        unit="",
        expected=lambda: 4.0 + 0 + 0 + 18 + 3 + 24 + 1 + 9 + 3 + 9 + 9 + 9,
        measured=lambda: float(sum(engine.products(engine.NUMBERS["pen"])[:-1])),
        tolerance=0.0,
        sources=(_PEN, _GS1),
        setting={"number": "pen"},
    ),
    Case(
        key="swap",
        unit="",
        expected=lambda: (3.0 * 6 + 1 * 1) - (3 * 1 + 1 * 6),
        measured=_book_moved,
        tolerance=0.0,
        sources=(_SWAP,),
        setting={"number": "book", "swap": 9},
    ),
    Case(
        key="missed",
        unit="%",
        expected=lambda: 100 * 10 / 90,
        measured=lambda: 100 * (1 - engine.shares("ean").swap),
        tolerance=1e-9,
        sources=(_MISSED,),
        setting={"rule": "ean"},
    ),
    Case(
        key="isbn",
        unit="",
        expected=lambda: 27.0 + 42 + 24 + 24 + 3 + 10 + 2,
        measured=lambda: float(engine.weighed("isbn", engine.EXAMPLES["isbn"])),
        tolerance=0.0,
        sources=(_ISBN,),
        setting={"rule": "isbn"},
    ),
    Case(
        key="iban",
        unit="",
        expected=_iban_by_hand,
        measured=lambda: float(engine.iban_remainder(engine.EXAMPLES["iban"])),
        tolerance=0.0,
        sources=(_IBAN,),
        setting={"rule": "iban"},
    ),
    Case(
        key="ahv",
        unit="",
        expected=lambda: 130.0 - (7 + 3 * 5 + 6 + 3 * 1 + 2 + 3 * 3 + 4 + 3 * 5 + 6 + 3 * 7 + 8 + 3 * 9),
        measured=lambda: float(engine.check_digit(engine.NUMBERS["ahv"][:-1])),
        tolerance=0.0,
        sources=(_AHV, _UPI),
        setting={"number": "ahv"},
        derived=True,
    ),
)
