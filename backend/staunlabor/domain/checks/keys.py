"""A secret agreed in public, checked: Wikipedia's exchange with 23 and 5,
number for number; the power 18 of Diffie and Hellman's own example, its
squarings and its one multiplication counted; the powers of 4 modulo 7, which
come round after three steps; the ten primitive roots of 23; the baby steps
and giant steps the German Wikipedia works through modulo 29; and the paper's
estimate for a prime of 200 binary digits, 400 multiplications against some
10³⁰ operations.

The task's references were written from memory; all were read on 2026-12-22,
the paper of 1976 from Hellman's page at Stanford (a scan, its text layer
faulty: the quotes are written as the page shows them, its ``α`` and ``X``
where the layer has other signs), Wikipedia from the wikitext.

What is measured is what the page shows: the engine's exchange, its count of
Anna's steps, the base's order, and the listener's shorter way. The expected
values are the sources' own numbers; none is derived.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import key_exchange as engine

_URL_DH = "https://ee.stanford.edu/~hellman/publications/24.pdf"
_CITE_DH = "W. Diffie and M. E. Hellman, “New Directions in Cryptography”, IEEE Trans. Inf. Theory 22, 644 (1976)"
_URL_WIKI = "https://en.wikipedia.org/wiki/Diffie%E2%80%93Hellman_key_exchange"

_EXAMPLE = Source(
    cite="Wikipedia, “Diffie–Hellman key exchange”, §Cryptographic explanation",
    url=_URL_WIKI,
    quote="Alice and Bob publicly agree to use a modulus p = 23 and base g = 5 (which is a primitive root modulo "
    "23). Alice chooses a secret integer a = 4, then sends Bob A = g^a mod p: A = 5^4 mod 23 = 4 … Bob chooses a "
    "secret integer b = 3, then sends Alice B = g^b mod p: B = 5^3 mod 23 = 10. Alice computes s = B^a mod p: s = "
    "10^4 mod 23 = 18. Bob computes s = A^b mod p: s = 4^3 mod 23 = 18. Alice and Bob now share a secret (the "
    "number 18).",
)
_EIGHTEEN = Source(
    cite=f"{_CITE_DH}, p. 649, eq. (6)",
    url=_URL_DH,
    quote="Calculation of Y from X is easy, taking at most 2 × log₂ q multiplications. For example, for X = 18, "
    "Y = α^18 = (((α²)²)²)² × α².",
)
_SQUARING = Source(
    cite="Wikipedia, “Exponentiation by squaring”, §Computational complexity",
    url="https://en.wikipedia.org/wiki/Exponentiation_by_squaring",
    quote="A brief analysis shows that such an algorithm uses ⌊log₂n⌋ squarings and at most ⌊log₂n⌋ "
    "multiplications … More precisely, the number of multiplications is one less than the number of ones present "
    "in the binary expansion of n.",
)
_ORDER = Source(
    cite="Wikipedia, “Multiplicative order”, §Example",
    url="https://en.wikipedia.org/wiki/Multiplicative_order",
    quote="The powers of 4 modulo 7 are as follows: … The smallest positive integer k such that 4^k ≡ 1 (mod 7) is "
    "3, so the order of 4 (mod 7) is 3.",
)
_ROOTS = Source(
    cite="Wikipedia, “Primitive root modulo n”, §Table of primitive roots",
    url="https://en.wikipedia.org/wiki/Primitive_root_modulo_n",
    quote="n | primitive roots modulo n | order φ(n) | exponent λ(n) … 23 | 5, 7, 10, 11, 14, 15, 17, 19, 20, 21 | 22 | 22",
)
_ROOTS_COUNT = Source(
    cite="Wikipedia, “Primitive root modulo n”, §Finding primitive roots",
    url="https://en.wikipedia.org/wiki/Primitive_root_modulo_n",
    quote="The number of primitive roots modulo n, if there are any, is equal to φ(φ(n)) since, in general, a cyclic "
    "group with r elements has φ(r) generators.",
)
_LEAPS = Source(
    cite="Wikipedia, „Babystep-Giantstep-Algorithmus“, §Beispiel",
    url="https://de.wikipedia.org/wiki/Babystep-Giantstep-Algorithmus",
    quote="Wir wollen den diskreten Logarithmus von a := 3 zur Basis g berechnen, also die Lösung von 3 = 11^x mod "
    "29. … Somit ist m := ⌈√28⌉ = 6. … Es ist also i = 2 und j = 5, damit ist log₁₁ 3 = 2·6 + 5 = 17.",
)
_ESTIMATE = Source(
    cite=f"{_CITE_DH}, p. 649",
    url=_URL_DH,
    quote="If q is a prime slightly less than 2^b, then all quantities are representable as b bit numbers. "
    "Exponentiation then takes at most 2b multiplications mod q, while by hypothesis taking logs requires q^(1/2) = "
    "2^(b/2) operations. … If b = 200, then at most 400 multiplications are required to compute Y_i from X_i, or "
    "K_ij from Y_i and X_j, yet taking logs mod q requires 2^100 or approximately 10^30 operations.",
)


CASES: tuple[Case, ...] = (
    Case(
        key="textbook",
        unit="",
        expected=lambda: 18.0,
        measured=lambda: float(engine.figures(engine.Exchange(p=23, g=5, a=4, b=3)).key),
        # Whole numbers: the key is the source's or it is not.
        tolerance=0.0,
        sources=(_EXAMPLE,),
        setting={"p": 23.0, "g": 5.0, "a": 4.0, "b": 3.0},
    ),
    Case(
        key="eighteen",
        unit="",
        # α², (α²)², ((α²)²)², (((α²)²)²)², and once times α².
        expected=lambda: 4.0 + 1.0,
        measured=lambda: float(engine.figures(engine.Exchange(p=23, g=5, a=18)).steps),
        # A count.
        tolerance=0.0,
        sources=(_EIGHTEEN, _SQUARING),
        setting={"p": 23.0, "g": 5.0, "a": 18.0},
    ),
    Case(
        key="comes_round",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(engine.figures(engine.Exchange(p=7, g=4, a=2, b=5, m=3)).order),
        # A count.
        tolerance=0.0,
        sources=(_ORDER,),
        setting={"p": 7.0, "g": 4.0, "a": 2.0, "b": 5.0},
    ),
    Case(
        key="ten_roots",
        unit="",
        # The table's row for 23, counted: φ(22) = 10.
        expected=lambda: float(len((5, 7, 10, 11, 14, 15, 17, 19, 20, 21))),
        measured=lambda: float(engine.figures(engine.Exchange(p=23, g=7)).roots),
        # A count.
        tolerance=0.0,
        sources=(_ROOTS, _ROOTS_COUNT),
        setting={"p": 23.0, "g": 7.0},
    ),
    Case(
        key="leaps",
        unit="",
        expected=lambda: 2.0 * 6.0 + 5.0,
        measured=lambda: float(engine.figures(engine.Exchange(p=29, g=11, a=17)).leaps.exponent),
        # Whole numbers.
        tolerance=0.0,
        sources=(_LEAPS,),
        setting={"p": 29.0, "g": 11.0, "a": 17.0},
    ),
    Case(
        key="two_hundred",
        unit="",
        # The paper's power of ten.
        expected=lambda: 30.0,
        measured=lambda: engine.work(200).leaps_log10,
        # 2¹⁰⁰ is 1.27·10³⁰, which the paper rounds to 10³⁰: 0.103/30 = 0.34 %.
        tolerance=0.004,
        sources=(_ESTIMATE,),
        setting={"bits": 200.0},
    ),
)
