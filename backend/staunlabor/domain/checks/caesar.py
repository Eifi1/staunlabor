"""Caesar's shift, checked: the wheel against the example Wikipedia shifts by
hand; the crack against Practical Cryptography's worked example, whose least
χ² is at the key 7; one letter, which the χ² always reads as the language's
commonest, against the German ``e``'s share in Beutelspacher's table (derived);
three letters against the exact chance, every way three letters can come
summed with its probability (derived); and a general substitution's keys
against the unicity distance of 28 letters Wikipedia works out.

The task's references were written from memory. The German letter shares are
Beutelspacher's (*Kryptologie*, 7th ed., p. 10) as the German Wikipedia tables
them, the umlauts counted as ``ae``, ``oe``, ``ue``; the English Wikipedia's
"Letter frequency" cites the same page for a German column that differs (its
``e`` 16.396 %, its umlauts apart), so the page takes the one whose counting
it can follow. Al-Kindi stays a line of history; Kerckhoffs gives the run's
seed its year, nothing else.

What is measured is what the page shows: the engine's fold and shift, its χ²
crack, and its seeded run of random texts. The expected values come from the
sources: their example texts and keys, the table's shares folded here by
hand, and the χ² written out as the source writes it, summed over every
letter for every shift, never the engine's shortcut ``S``.
"""

from __future__ import annotations

import itertools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import caesar_cipher as engine

_URL_CAESAR = "https://en.wikipedia.org/wiki/Caesar_cipher"
#: The site answers on http only; the Internet Archive's copy of 27 October 2026 on https.
_URL_PC = (
    "https://web.archive.org/web/20261027034426/"
    "http://practicalcryptography.com/cryptanalysis/text-characterisation/chi-squared-statistic/"
)
_CITE_PC = "J. Lyons, “Chi-squared Statistic”, Practical Cryptography"

_EXAMPLE = Source(
    cite="Wikipedia, “Caesar cipher”, §Example",
    url=_URL_CAESAR,
    quote="For instance, here is a Caesar cipher using a left shift of 3 places, equivalent to a right shift of 23 "
    "(the shift parameter is used as the key): … When encrypting, a person looks up each letter of the message in "
    'the "plain" line and writes down the corresponding letter in the "cipher" line. Plaintext: THE QUICK BROWN '
    "FOX JUMPS OVER THE LAZY DOG Ciphertext: QEB NRFZH YOLTK CLU GRJMP LSBO QEB IXWV ALD",
)
_MODULAR = Source(
    cite="Wikipedia, “Caesar cipher”, §Example",
    url=_URL_CAESAR,
    quote="The encryption can also be represented using modular arithmetic by first transforming the letters into "
    "numbers, according to the scheme, A → 0, B → 1, ..., Z → 25. Encryption of a letter x by a shift n can be "
    "described mathematically as: E_n(x) = (x + n) mod 26.",
)
_BREAKING = Source(
    cite="Wikipedia, “Caesar cipher”, §Breaking the cipher",
    url=_URL_CAESAR,
    quote="Computers can automate this process by assessing the similarity between the observed frequency "
    "distribution and the expected distribution. This can be achieved, for instance, through the utilization of "
    "the chi-squared statistic or by minimizing the sum of squared errors between the observed and known language "
    "distributions.",
)
_FORMULA = Source(
    cite=f"{_CITE_PC}, introduction",
    url=_URL_PC,
    quote="The formula for the chi-squared statistic is: χ²(C,E) = Σ_{i=A}^{i=Z} (C_i − E_i)²/E_i where C_A is the "
    "count (not the probability) of letter A, and E_A is the expected count of letter A.",
)
_WORKED = Source(
    cite=f"{_CITE_PC}, §Example Solving a Caesar Cipher",
    url=_URL_PC,
    quote="Let us say we have a message enciphered using the Caesar cipher: "
    "aoljhlzhyjpwolypzvulvmaollhysplzaruvduhukzptwslzajpwolyzpapzhafwlvmzbizapabapvujpwolypudopjolhjoslaalypuaolwsh"
    "pualeapzzopmalkhjlyahpuubtilyvmwshjlzkvduaolhswohila … To solve the Caesar cipher, we decipher the ciphertext "
    "with each of the 25 possible keys and calculate the Chi-squared statistic for each key. … 7 "
    "THECAESARCIPHERISONEOFTHE ... 33.67 … We can now deduce that the key used to encipher the message was 7, since "
    "the chi-squared statistic is much lower when calculated on the text deciphered using that key.",
)
_ENGLISH = Source(
    cite="Wikipedia, “Letter frequency”, §Relative frequencies of letters in other languages (English, after Lewand)",
    url="https://en.wikipedia.org/wiki/Letter_frequency",
    quote="a 8.167% b 1.492% c 2.782% d 4.253% e 12.702% f 2.228% g 2.015% h 6.094% i 6.966% j 0.153% k 0.772% "
    "l 4.025% m 2.406% n 6.749% o 7.507% p 1.929% q 0.095% r 5.987% s 6.327% t 9.056% u 2.758% v 0.978% w 2.360% "
    "x 0.150% y 1.974% z 0.074%",
)
_GERMAN = Source(
    cite="Wikipedia, „Buchstabenhäufigkeit“, §Buchstabenhäufigkeit in deutschsprachigen Texten "
    "(A. Beutelspacher, Kryptologie, 7. Aufl., Vieweg 2005, S. 10)",
    url="https://de.wikipedia.org/wiki/Buchstabenh%C3%A4ufigkeit",
    quote="Die Umlaute ä, ö und ü wurden wie ae, oe und ue gezählt, ß als eigenständiges Zeichen. … 1. E 17,40 % "
    "2. N 9,78 % 3. I 7,55 % 4. S 7,27 % 5. R 7,00 % 6. A 6,51 % 7. T 6,15 % 8. D 5,08 % 9. H 4,76 % 10. U 4,35 % "
    "11. L 3,44 % 12. C 3,06 % 13. G 3,01 % 14. M 2,53 % 15. O 2,51 % 16. B 1,89 % 17. W 1,89 % 18. F 1,66 % "
    "19. K 1,21 % 20. Z 1,13 % 21. P 0,79 % 22. V 0,67 % 23. ẞ 0,31 % 24. J 0,27 % 25. Y 0,04 % 26. X 0,03 % "
    "27. Q 0,02 %",
)
_UNICITY = Source(
    cite="Wikipedia, “Unicity distance”, §Relation with key entropy and plaintext redundancy and "
    "§Unicity distance of substitution cipher",
    url="https://en.wikipedia.org/wiki/Unicity_distance",
    quote="The expected unicity distance can then be shown to be: U = H(k) / D where U is the unicity distance, H(k) "
    "is the entropy of the key space … D is defined as the plaintext redundancy in bits per character. … For a "
    "simple substitution cipher, the number of possible keys is 26! = 4.0329 × 10^26 = 2^88.4, the number of ways "
    "in which the alphabet can be permuted. Assuming all keys are equally likely, H(k) = log2(26!) = 88.4 bits. For "
    "English text D = 3.2, thus U = 88.4/3.2 = 28.",
)

#: Wikipedia's example, written out again from the source.
_PLAIN = "THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG"
_CIPHER = "QEB NRFZH YOLTK CLU GRJMP LSBO QEB IXWV ALD"
_RIGHT_SHIFT = 23
#: Practical Cryptography's cipher, and the key its table finds.
_WORKED_CIPHER = (
    "aoljhlzhyjpwolypzvulvmaollhysplzaruvduhukzptwslzajpwolyzpapzhafwlvmzbizapabapvujpwolypudopjolhjoslaalypuaolwsh"
    "pualeapzzopmalkhjlyahpuubtilyvmwshjlzkvduaolhswohila"
)
_WORKED_KEY = 7
#: Beutelspacher's table as the source has it, per cent; ẞ counted on its own.
_TABLE = {
    "E": 17.40, "N": 9.78, "I": 7.55, "S": 7.27, "R": 7.00, "A": 6.51, "T": 6.15, "D": 5.08, "H": 4.76,
    "U": 4.35, "L": 3.44, "C": 3.06, "G": 3.01, "M": 2.53, "O": 2.51, "B": 1.89, "W": 1.89, "F": 1.66,
    "K": 1.21, "Z": 1.13, "P": 0.79, "V": 0.67, "ẞ": 0.31, "J": 0.27, "Y": 0.04, "X": 0.03, "Q": 0.02,
}  # fmt: skip
#: The page's run that the "Set it up" of the run's cases starts: 10,000 texts.
_TEXTS = engine.MOST_TEXTS
#: The source's figures for the substitution: 88.4 bits over 3.2 a letter.
_BITS = 88.4
_REDUNDANCY = 3.2


def _german_shares() -> list[float]:
    """The table's shares as the page counts a text: ẞ written ss, so its
    share goes twice to S, over the new total."""
    share = {k: v for k, v in _TABLE.items() if k != "ẞ"}
    share["S"] += 2 * _TABLE["ẞ"]
    total = sum(share.values())
    return [share[chr(65 + i)] / total for i in range(26)]


def _agreeing() -> float:
    """The letters of the page's shift by 23 that agree with the source's cipher, place by place."""
    shifted = engine.encrypt(_PLAIN, _RIGHT_SHIFT)
    if len(shifted) != len(_CIPHER):
        return 0.0
    return float(sum(1 for a, b in zip(shifted, _CIPHER, strict=True) if a == b and a.isalpha()))


def _exact_chance(n: int) -> float:
    """The chance that the least χ² of a random German text of ``n`` letters
    is at the right shift: every way ``n`` letters can come (as counts),
    weighed by its multinomial probability, χ² summed over all 26 letters for
    each of the 26 shifts as the source writes it, a tie shared."""
    p = _german_shares()
    total = 0.0
    for combo in itertools.combinations_with_replacement(range(26), n):
        count = [0] * 26
        for i in combo:
            count[i] += 1
        ways = math.factorial(n)
        for x in count:
            ways //= math.factorial(x)
        probability = float(ways)
        for i in combo:
            probability *= p[i]
        chi = [sum((count[(j + k) % 26] - n * p[j]) ** 2 / (n * p[j]) for j in range(26)) for k in range(26)]
        least = min(chi)
        tied = [k for k, v in enumerate(chi) if v <= least * (1 + 1e-9)]
        if 0 in tied:
            total += probability / len(tied)
    return total


def _run_chance(n: int) -> float:
    """The page's run of 10,000 German texts, its share cracked at ``n`` letters."""
    return engine.chances("de", engine.EXHIBIT_SEED, _TEXTS, n).chi[n - 1]


def _within(p: float) -> float:
    """Three standard errors of a share ``p`` of 10,000 texts, relative to it."""
    return 3 * math.sqrt(p * (1 - p) / _TEXTS) / p


CASES: tuple[Case, ...] = (
    Case(
        key="wheel",
        unit="",
        # The pangram's 35 letters, each three places back: T → Q, H → E, E → B …
        expected=lambda: float(len([ch for ch in _PLAIN if ch.isalpha()])),
        measured=_agreeing,
        # Letters agree or they do not.
        tolerance=0.0,
        sources=(_EXAMPLE, _MODULAR),
        setting={"language": "en", "text": _PLAIN, "shift": float(_RIGHT_SHIFT)},
    ),
    Case(
        key="worked_key",
        unit="",
        expected=lambda: float(_WORKED_KEY),
        measured=lambda: float(engine.crack(engine.counts(engine.letters(_WORKED_CIPHER)), "en").shift),
        # A key is found or it is not.
        tolerance=0.0,
        sources=(_WORKED, _FORMULA, _ENGLISH, _BREAKING),
        setting={"language": "en", "text": engine.decrypt(_WORKED_CIPHER.upper(), _WORKED_KEY), "shift": 7.0},
    ),
    Case(
        key="one_letter",
        unit="",
        # One letter's χ² is least where the letter is read as the commonest,
        # so the text is cracked exactly when its letter is an E: 17.40/100.62.
        expected=lambda: _german_shares()[4],
        measured=lambda: _run_chance(1),
        # A share of 10,000 random texts: three of its standard errors, 6.6 %.
        tolerance=_within(0.173),
        sources=(_GERMAN, _FORMULA, _BREAKING),
        derived=True,
        setting={"language": "de", "texts": float(_TEXTS), "used": 1.0},
    ),
    Case(
        key="three_letters",
        unit="",
        # The 3276 ways three letters can come, by hand: 0.3575.
        expected=lambda: _exact_chance(3),
        measured=lambda: _run_chance(3),
        # As above: 4.0 %.
        tolerance=_within(0.3575),
        sources=(_GERMAN, _FORMULA, _BREAKING),
        derived=True,
        setting={"language": "de", "texts": float(_TEXTS), "used": 3.0},
    ),
    Case(
        key="unicity",
        unit="",
        # 88.4/3.2 = 27.625 letters; the source rounds it to 28.
        expected=lambda: _BITS / _REDUNDANCY,
        measured=lambda: engine.unicity_letters(engine.SUBSTITUTION_KEYS),
        # The source's 88.4 bits are rounded to a tenth: 0.05/88.4 = 5.7·10⁻⁴.
        tolerance=6e-4,
        sources=(_UNICITY,),
        setting={"language": "en"},
    ),
)
