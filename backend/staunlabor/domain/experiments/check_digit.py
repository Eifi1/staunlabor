"""The last digit keeps watch: the check digit of a bar code, worked out from the other
twelve, which slips of the finger it notices and which slip through, and the bars
themselves; beside it the rules of card numbers, old book numbers and bank accounts.

**The rule** (:func:`products`, :func:`check_digit`). The thirteen digits of an EAN-13
number are taken once and three times in turn, the last one once, and the sum has to be a
multiple of ten: GS1 General Specifications, release 26.0 (January 2026), section 7.9.1
and table 7-8, "Subtract sum from nearest equal or higher multiple of ten = check digit".

**What it notices.** One wrong digit moves the sum by its error, once or three times.
Neither is ever a multiple of ten, since 3 and 10 have no factor in common. Two
neighbours that change places move it by twice their difference, which is a multiple of
ten where they differ by five. :func:`shares` finds this by going through every slip at
every place, for this rule and four others (:data:`RULES`): a plain sum of the digits, H.
P. Luhn's for card numbers, the ISBN-10's of 1970 (weights 10 to 1, multiples of eleven)
and the IBAN's (the number divided by 97 leaves 1, ISO 7064). For the IBAN only the
digits of a Swiss one are gone through: letters are part of :func:`iban_remainder`, not
of the count.

**The bars** (:func:`bars`): 95 modules, dark or light. A digit has seven of them; each
in the left half has one of two patterns, set A or B, and which half-dozen of sets is
used tells the first digit, which has no bars of its own (sections 5.2.1.2 and 5.2.2.1).

**What it leaves out.** A digit too many or too few, which the length gives away; what
else a scanner looks at, such as the widths of the bars; and whether a number that passes
belongs to anything at all.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass

__all__ = [
    "EXAMPLES",
    "FIRST",
    "LEFT",
    "NUMBERS",
    "RULES",
    "SLIPS",
    "Shares",
    "Task",
    "bars",
    "change",
    "check_digit",
    "iban_remainder",
    "mends",
    "module_of",
    "passes",
    "products",
    "shares",
    "swap_passes",
    "swapped",
    "weighed",
]

DIGITS = 13
#: The page's numbers: a pen's and a book's, both Wikipedia's examples, and a made-up number of the
#: Swiss old-age insurance, 756 for the country and then 1 to 9 in turn.
NUMBERS: dict[str, tuple[int, ...]] = {
    "pen": (4, 0, 0, 6, 3, 8, 1, 3, 3, 3, 9, 3, 1),
    "book": (9, 7, 8, 0, 3, 0, 6, 4, 0, 6, 1, 5, 7),
    "ahv": (7, 5, 6, 1, 2, 3, 4, 5, 6, 7, 8, 9, 7),
}

#: Set A, by digit; set C is its negative, set B the mirror image of set C. "1" is dark.
LEFT = (
    *("0001101", "0011001", "0010011", "0111101", "0100011"),
    *("0110001", "0101111", "0111011", "0110111", "0001011"),
)
#: Which sets the left half takes, by the first digit.
FIRST = (
    *("AAAAAA", "AABABB", "AABBAB", "AABBBA", "ABAABB"),
    *("ABBAAB", "ABBBAA", "ABABAB", "ABABBA", "ABBABA"),
)

#: What people get wrong: slips of six-digit numbers that J. Verhoeff sorted (1969), by Wikipedia's
#: "Verhoeff algorithm": one digit wrong, two neighbours changed over, all.
SLIPS = {"digit": 9574, "swap": 1237, "all": 12112}


@dataclass(frozen=True)
class Task:
    """The page's start: whose number lies on the till."""

    number: str = "pen"

    def __post_init__(self) -> None:
        if self.number not in NUMBERS:
            raise ValueError(f"the numbers are {', '.join(NUMBERS)}")


# ── the bar code's number ────────────────────────────────────────────────────


def _checked(digits: Sequence[int], length: int = DIGITS) -> tuple[int, ...]:
    if len(digits) != length or any(digit not in range(10) for digit in digits):
        raise ValueError(f"the number has {length} digits")
    return tuple(digits)


def products(digits: Sequence[int]) -> tuple[int, ...]:
    """Each digit once or three times, in turn: the terms of the sum."""
    return tuple(digit * (1 + 2 * (place % 2)) for place, digit in enumerate(_checked(digits)))


def passes(digits: Sequence[int]) -> bool:
    """Whether the sum is a multiple of ten."""
    return sum(products(digits)) % 10 == 0


def check_digit(first: Sequence[int]) -> int:
    """The digit that belongs after these twelve."""
    return -sum(products((*_checked(first, DIGITS - 1), 0))) % 10


def mends(digits: Sequence[int]) -> tuple[int, ...]:
    """For each place the one digit that would make the sum come out if only it were changed."""
    over = sum(products(digits))
    # Where a digit counts three times, 7 less takes 21 away, and that is 1 less at the end.
    return tuple((digit - over * (1 + 6 * (place % 2))) % 10 for place, digit in enumerate(digits))


def swapped(digits: Sequence[int], place: int) -> tuple[int, ...]:
    """The digit at ``place``, counted from 0, and its right neighbour changed over."""
    _checked(digits)
    if place not in range(DIGITS - 1):
        raise ValueError("this digit has no right neighbour")
    return (*digits[:place], digits[place + 1], digits[place], *digits[place + 2 :])


# ── the bars ─────────────────────────────────────────────────────────────────


def _pattern(digit: int, kind: str) -> str:
    dark = LEFT[digit]
    right = "".join("10"[int(module)] for module in dark)
    return {"A": dark, "B": right[::-1], "C": right}[kind]


def bars(digits: Sequence[int]) -> str:
    """The 95 modules from left to right, "1" dark and "0" light."""
    first, *others = _checked(digits)
    kinds = FIRST[first] + "CCCCCC"
    drawn = [_pattern(digit, kind) for digit, kind in zip(others, kinds, strict=True)]
    return "101" + "".join(drawn[:6]) + "01010" + "".join(drawn[6:]) + "101"


def module_of(place: int) -> int:
    """The first of a digit's seven modules. The first digit has none of its own."""
    if place not in range(1, DIGITS):
        raise ValueError("bars have the digits 1 to 12, counted from 0")
    return 3 + 7 * (place - 1) + 5 * (place > 6)


# ── five rules, and what slips through ───────────────────────────────────────


@dataclass(frozen=True)
class _Rule:
    """What the sum is divided by, and what each digit counts, place by place."""

    modulus: int
    weights: tuple[int, ...]


#: The Swiss IBAN's digits as they are printed, two check digits and then seventeen; in the
#: division the country's letters and the check digits go last.
_IBAN = (10, 1, *(pow(10, 22 - k, 97) for k in range(17)))
RULES: dict[str, _Rule] = {
    "plain": _Rule(10, (1,) * DIGITS),
    "ean": _Rule(10, (1, 3) * 6 + (1,)),
    "luhn": _Rule(10, (2, 1) * 8),
    "isbn": _Rule(11, tuple(range(10, 0, -1))),
    "iban": _Rule(97, _IBAN),
}
#: Published numbers, one a rule: Wikipedia's for the pen, for Luhn's rule, the ISBN-10 and the IBAN.
EXAMPLES = {
    "ean": "4006381333931",
    "luhn": "17893729974",
    "isbn": "0306406152",
    "iban": "GB82WEST12345698765432",
}


def _term(rule: str, weight: int, digit: int) -> int:
    """What a digit adds; Luhn takes the digits of the double together, 14 as 1 + 4."""
    return weight * digit - 9 * (rule == "luhn" and weight * digit > 9)


def _rule(rule: str) -> _Rule:
    if rule not in RULES:
        raise ValueError(f"the rules are {', '.join(RULES)}")
    return RULES[rule]


def weighed(rule: str, number: str) -> int:
    """The sum of a whole number under a rule; "X" is ten. The IBAN has no sum but a remainder."""
    if rule == "iban":
        raise ValueError("an IBAN is divided, not added up")
    weights = _rule(rule).weights[-len(number) :]
    if not number or len(weights) != len(number):
        raise ValueError("the number is too long or empty")
    digits = [10 if sign == "X" else int(sign) for sign in number]
    return sum(_term(rule, weight, digit) for weight, digit in zip(weights, digits, strict=True))


def iban_remainder(number: str) -> int:
    """What an IBAN leaves when divided by 97: its first four signs go last, A counts 10, B 11, … Z 35."""
    signs = number.replace(" ", "")
    if not 5 <= len(signs) <= 34 or not (signs.isascii() and signs.isalnum()):
        raise ValueError("an IBAN has at most 34 letters and digits")
    return int("".join(str(int(sign, 36)) for sign in signs[4:] + signs[:4])) % 97


def change(rule: str, place: int, old: int, new: int) -> int:
    """By how much the sum moves if ``new`` stands for ``old``, as the rule sees it: 0 is unnoticed."""
    modulus, weight = _rule(rule).modulus, RULES[rule].weights[place]
    return (_term(rule, weight, new) - _term(rule, weight, old)) % modulus


def swap_passes(rule: str, a: int, b: int) -> bool:
    """Whether the rule misses it, at any place, if ``ab`` is typed as ``ba``."""
    return a != b and any(_unnoticed(rule, place, a, b) for place in range(len(_rule(rule).weights) - 1))


def _unnoticed(rule: str, place: int, a: int, b: int) -> bool:
    return (change(rule, place, a, b) + change(rule, place + 1, b, a)) % RULES[rule].modulus == 0


@dataclass(frozen=True)
class Shares:
    """How many of all slips a rule notices, from 0 to 1, and how many numbers drawn at random pass."""

    digit: float
    swap: float
    two: float
    random: float


def shares(rule: str) -> Shares:
    """Every slip at every place: one digit wrong, two neighbours changed over, two digits wrong."""
    modulus, places = _rule(rule).modulus, range(len(RULES[rule].weights))
    pairs = [(a, b) for a in range(10) for b in range(10) if a != b]
    moves = [Counter(change(rule, place, a, b) for a, b in pairs) for place in places]
    digit = sum(move[0] for move in moves)
    swap = sum(_unnoticed(rule, place, a, b) for place in places[:-1] for a, b in pairs)
    couples = [(moves[p], moves[q]) for p in places for q in places if p < q]
    two = sum(count * second[-by % modulus] for first, second in couples for by, count in first.items())
    return Shares(
        digit=1 - digit / (len(places) * len(pairs)),
        swap=1 - swap / ((len(places) - 1) * len(pairs)),
        two=1 - two / (len(couples) * len(pairs) ** 2),
        random=1 / modulus,
    )
