"""The padlock anyone can close, checked: Wikipedia's worked example, its locked number and its secret key; the first
block of the 1978 paper's "ITS ALL GREEK TO ME"; the burglar's divisions at twelve digits, counted here one by one
(derived, from Wikipedia's account of trial division); the owner's steps for a lock of 200 digits, from the paper's
bound (derived); and the 74 years of its table 1 for 100 digits.

The task's references were written from memory; all three stand (Wikipedia's article is now called "RSA cryptosystem").
The paper was read from Rivest's own copy. Its table is an estimate for the best method its authors knew, not a
bound: RSA-200 fell in 2005, for which it gives 3.8 billion years at a step a microsecond.

There is no time loop: the page draws the browser port (``simulate/padlock.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, or their rules worked here by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import public_key as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/RSA_cryptosystem"
_URL_PAPER = "https://people.csail.mit.edu/rivest/Rsapaper.pdf"
_CITE_PAPER = (
    "R. L. Rivest, A. Shamir, L. Adleman, “A Method for Obtaining Digital Signatures and Public-Key Cryptosystems”, "
    "Commun. ACM 21, 120 (1978)"
)

_LOCK = Source(
    cite="Wikipedia, “RSA cryptosystem”, §Example",
    url=_URL_WIKI,
    quote="Choose two distinct prime numbers, such as p = 61 and q = 53. … The public key is (n = 3233, e = 17). … For "
    "instance, in order to encrypt m = 65, one calculates c = 65^17 mod 3233 = 2790.",
)
_KEY = Source(
    cite="Wikipedia, “RSA cryptosystem”, §Example",
    url=_URL_WIKI,
    quote="Compute the Carmichael's totient function of the product as λ(n) = lcm(p − 1, q − 1) giving λ(3233) = "
    "lcm(60, 52) = 780. … Compute d, the modular multiplicative inverse of e (mod λ(n)), yielding d = 413, as "
    "1 = (17 × 413) mod 780.",
)
_GREEK = Source(
    cite=f"{_CITE_PAPER}, §VIII A Small Example",
    url=_URL_PAPER,
    quote="Consider the case p = 47, q = 59, n = p · q = 47 · 59 = 2773, and d = 157. … Since e = 10001 in binary, the "
    "first block (M = 920) is enciphered: M^17 = (((((1)^2 · M)^2)^2)^2)^2 · M = 948 (mod 2773).",
)
_DIVIDE = Source(
    cite="Wikipedia, “Trial division”, §Speed",
    url="https://en.wikipedia.org/wiki/Trial_division",
    quote="If instead a variant is used without primality testing, but simply dividing by every odd number less than "
    "the square root of n, prime or not, it can take up to about: √n ≈ 2^(ν/2)",
)
_STEPS = Source(
    cite=f"{_CITE_PAPER}, §VII A How to Encrypt and Decrypt Efficiently",
    url=_URL_PAPER,
    quote="Computing M^e (mod n) requires at most 2 · log2(e) multiplications and 2 · log2(e) divisions using the "
    "following procedure (decryption can be performed similarly using d instead of e)",
)
_TABLE = Source(
    cite=f"{_CITE_PAPER}, §IX A Factoring n",
    url=_URL_PAPER,
    quote="The fastest factoring algorithm known to the authors is due to Richard Schroeppel (unpublished); it can "
    "factor n in approximately exp √(ln(n) · ln(ln(n))) … steps (here ln denotes the natural logarithm function). "
    "Table 1 gives the number of operations needed to factor n with Schroeppel's method, and the time required if each "
    "operation uses one microsecond, for various lengths of the number n (in decimal digits). … 100 [digits] "
    "2.3 × 10^15 [operations] 74 years",
)


def _divisions(n: int) -> float:
    """The burglar's divisions, counted: by 2, then by every odd number, until one goes in."""
    if n % 2 == 0:
        return 1.0
    count, divisor = 2, 3
    while n % divisor:
        divisor += 2
        count += 1
    return float(count)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's lock, turned with the secret key, and what the case changes."""
    out: dict[str, float | str] = {"p": 61.0, "q": 53.0, "m": 65.0, "key": "secret"}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="locked",
        unit="",
        expected=lambda: 2790.0,
        measured=lambda: float(engine.figures(61, 53, 65).c),
        # Whole numbers: they agree or they do not.
        tolerance=1e-9,
        sources=(_LOCK,),
        setting=_setting(),
    ),
    Case(
        key="secret",
        unit="",
        expected=lambda: 413.0,
        measured=lambda: float(engine.figures(61, 53, 65).d),
        tolerance=1e-9,
        sources=(_KEY,),
        setting=_setting(),
    ),
    Case(
        key="greek",
        unit="",
        expected=lambda: 948.0,
        measured=lambda: float(engine.figures(47, 59, 920).c),
        tolerance=1e-9,
        sources=(_GREEK,),
        setting=_setting(p=47.0, q=59.0, m=920.0),
    ),
    Case(
        key="burglar",
        unit="",
        # 999 962 000 357 = 999 979 · 999 983: 499 990 divisions, up to 999 979.
        expected=lambda: _divisions(999_962_000_357),
        measured=lambda: float(engine.contest(12).divisions),
        tolerance=1e-9,
        sources=(_DIVIDE,),
        derived=True,
        setting={"digits": 12.0},
    ),
    Case(
        key="owner",
        unit="",
        # 2 · 200 · log₂ 10 = 1328.8: at most 1328 whole steps.
        expected=lambda: float(math.floor(2 * 200 / math.log10(2))),
        measured=lambda: float(engine.long_lock(200).most_steps),
        tolerance=1e-9,
        sources=(_STEPS,),
        derived=True,
        setting={"length": 200.0},
    ),
    Case(
        key="table",
        unit="a",
        expected=lambda: 74.0,
        measured=lambda: 10 ** engine.long_lock(100).paper_years_log10,
        # The table is rounded to two digits; the formula gives 74.2.
        tolerance=7e-3,
        sources=(_TABLE,),
        setting={"length": 100.0},
    ),
)
