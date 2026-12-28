"""The fingerprint of a text, checked: SHA-256 of "abc" against NIST's worked example, its end and the middle of its rounds; of the empty
text against Wikipedia's value; the bits that flip on average against the strict avalanche criterion; and the average length of both
searches with a fingerprint of 12 bits against the geometric distribution and Ramanujan's series for the birthday problem.

The expected values are the sources' numbers, typed in, or their formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hash_avalanche as engine

_NIST = Source(
    cite="NIST, Cryptographic Standards and Guidelines, Examples with Intermediate Values, SHA-256, One Block Message Sample",
    url="https://csrc.nist.gov/CSRC/media/Projects/Cryptographic-Standards-and-Guidelines/documents/examples/SHA256.pdf",
    quote='Input Message: "abc" … H[0] = 6A09E667 + 506E3058 = BA7816BF',
)
_NIST_ROUNDS = Source(
    cite="NIST, Cryptographic Standards and Guidelines, Examples with Intermediate Values, SHA-256, One Block Message Sample",
    url=_NIST.url,
    quote="A B C D E F G H … t=31: 73B33BF5 EA992A22 A0060B30 363482C9 BA591112 0109AB3A ADE79437 6112A3B7",
)
_EMPTY = Source(
    cite="Wikipedia, “SHA-2”, §Test vectors",
    url="https://en.wikipedia.org/wiki/SHA-2",
    quote='Hash values of an empty string (i.e., a zero-length input text). … SHA256("") '
    "0x e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
)
_CRITERION = Source(
    cite="Wikipedia, “Avalanche effect”, §Strict avalanche criterion",
    url="https://en.wikipedia.org/wiki/Avalanche_effect",
    quote="It is satisfied if, whenever a single input bit is flipped, each of the output bits changes with a 50% probability.",
)
_ANY = Source(
    cite="Wikipedia, “Cryptographic hash function”, introduction",
    url="https://en.wikipedia.org/wiki/Cryptographic_hash_function",
    quote="the probability of a particular n-bit output result (hash value) for a random input string (“message”) is 2⁻ⁿ (as for any "
    "good hash)",
)
_GEOMETRIC = Source(
    cite="Wikipedia, “Geometric distribution”, §Moments and cumulants",
    url="https://en.wikipedia.org/wiki/Geometric_distribution",
    quote="The expected value and variance of a geometrically distributed random variable X defined over ℕ is E(X) = 1/p",
)
_BIRTHDAY = Source(
    cite="Wikipedia, “Birthday problem”, §Average number of people to get at least one shared birthday",
    url="https://en.wikipedia.org/wiki/Birthday_problem",
    quote="if one samples uniformly, with replacement, from a population of size M, the number of trials required for the first "
    "repeated sampling of some individual has expected value n̄ = 1 + Q(M) … The function Q(M) … has been studied by Srinivasa "
    "Ramanujan and has asymptotic expansion: Q(M) ∼ √(πM/2) − 1/3 + (1/12)·√(π/(2M)) − 4/(135M) + ⋯",
)

_START = 0x6A09E667
#: The word A that NIST prints for t = 31, the 32nd round.
_A_31 = 0x73B33BF5
_BITS = 12


def _first_word(text: str, rounds: int = 64) -> float:
    return float(engine.look(engine.Setup(text=text, changed=text, rounds=rounds)).first[0])


def _mean_flips() -> float:
    counted = engine.sweep(engine.Setup().text)
    return counted.mean if counted else math.nan


def _ramanujan(size: float) -> float:
    """The source's series, one more than it."""
    return 1 + math.sqrt(math.pi * size / 2) - 1 / 3 + math.sqrt(math.pi / (2 * size)) / 12 - 4 / (135 * size)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "text": "Staunlabor",
        "changed": "Staunlabos",
        "rounds": 64.0,
        "short_bits": float(_BITS),
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="abc",
        unit="",
        # NIST's BA7816BF, as a decimal number 3128432319.
        expected=lambda: float(0xBA7816BF),
        measured=lambda: _first_word("abc"),
        # Whole numbers: exact.
        tolerance=1e-12,
        sources=(_NIST,),
        setting=_setting(text="abc", changed="abd"),
    ),
    Case(
        key="empty",
        unit="",
        # Wikipedia prints e3b0c442, as a decimal number 3820012610.
        expected=lambda: float(0xE3B0C442),
        measured=lambda: _first_word(""),
        tolerance=1e-12,
        sources=(_EMPTY,),
        setting=_setting(text="", changed="."),
    ),
    Case(
        key="halfway",
        unit="",
        # The start word and NIST's A after the 32nd round, added without the carry beyond 32 bits.
        expected=lambda: float((_START + _A_31) % 2**32),
        measured=lambda: _first_word("abc", 32),
        tolerance=1e-12,
        sources=(_NIST_ROUNDS,),
        derived=True,
        setting=_setting(text="abc", changed="abd", rounds=32.0),
    ),
    Case(
        key="half",
        unit="",
        # 256 bits, each with the chance 1/2: 128.
        expected=lambda: 256 * 0.5,
        measured=_mean_flips,
        # A mean over 80 changes with a spread of 8 each is off by 8/√80 = 0.9 as a rule; twice that is 1.4 %.
        tolerance=0.014,
        sources=(_CRITERION,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="match",
        unit="",
        # p = 2⁻¹², so 1/p = 4096 tries.
        expected=lambda: 1 / 2.0**-_BITS,
        measured=lambda: float(engine.luck(engine.Setup(short_bits=_BITS)).match_mean),
        tolerance=1e-12,
        sources=(_ANY, _GEOMETRIC),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="twins",
        unit="",
        # 1 + √(π·4096/2) − 1/3 + … = 80.880.
        expected=lambda: _ramanujan(2.0**_BITS),
        measured=lambda: engine.luck(engine.Setup(short_bits=_BITS)).twins_mean,
        # The series stops at 1/M; what is left out is some 10⁻⁸ of it.
        tolerance=1e-6,
        sources=(_BIRTHDAY, _ANY),
        derived=True,
        setting=_setting(),
    ),
)
