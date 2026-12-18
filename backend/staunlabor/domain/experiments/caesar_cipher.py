"""Caesar's shift, cracked (the page ``caesar``): a text written with every
letter moved the same number of places along the alphabet, and found again
from its letters' counts alone; and how many letters that takes.

**The wheel.** Two rings of the 26 letters, the inner one turned by the shift
``k``: a plain letter ``x`` (``a`` = 0 … ``z`` = 25) becomes ``(x + k) mod 26``
and back with ``(y − k) mod 26`` (Wikipedia, "Caesar cipher"; Caesar's own
shift, after Suetonius, was three). Before it is shifted a text is folded to
the 26 letters: ``ä``, ``ö``, ``ü`` become ``ae``, ``oe``, ``ue`` and ``ß``
becomes ``ss``, as the German table below counts them; every other accent is
dropped (``é`` → ``e``, ``ñ`` → ``n``, ``œ`` → ``oe``). Anything else (spaces,
digits, marks) stays as it is and is neither shifted nor counted.

**The crack.** Every one of the 26 shifts is tried: the text shifted back is
compared with the language's letter shares ``p_j`` by Pearson's statistic,
``χ²(k) = Σ_j (C_(j+k) − n·p_j)² / (n·p_j)`` (``C`` the cipher's counts, ``n``
its letters), and the least wins (Wikipedia: "the chi-squared statistic";
Practical Cryptography's worked example). Shifts within a part in 10¹² of the
least tie; a tie is said, and a run counts it as a coin toss among the tied.
The simple rule beside it, "the commonest letter is the language's commonest"
(an ``e`` in four of the five languages, an ``a`` in Italian once its ``à`` is
folded in), is kept for comparison.

**The shares** (:data:`SHARES`, thousandths of a per cent as the sources give
them, folded as a text is: an entry that folds to two letters gives its share
to both): German from Beutelspacher's *Kryptologie* (7th ed. 2005, p. 10) as
the German Wikipedia's "Buchstabenhäufigkeit" tables it, the umlauts counted
as ``ae``, ``oe``, ``ue`` and ``ß`` on its own; English, French, Spanish and
Italian from the English Wikipedia's "Letter frequency" (Lewand; the corpus
of Thomas Tempé; Pratt 1942; Singh and Galli), their accented letters folded
in. Spanish adds up to 104.541 % in the source, Italian to 99.314 %; only the
shares' ratios count. Italian's ``ì`` and ``ù`` stand in brackets beside
``í`` and ``ú`` with the same figures, and are counted once.

**How much text** (:func:`chances`). A random text of ``n`` letters is drawn
letter by letter from the shares, independently (the multinomial model: no
words, no pairs of letters), each text from its own seed by a generator of
this module's own, Mulberry32 (birthday's, written again so a change there
unchecks nothing here), whose 32-bit steps a browser repeats bit for bit:
text ``t`` of a run from ``seed`` is the generator from ``seed + t``, its
letter ``i`` the draw ``i``, the whole number ``⌊u·W⌋`` (``W`` the shares'
sum) falling on the first letter whose running sum passes it. The text is
taken as shifted by naught (the χ² finds every shift alike), and after each
letter the run asks whether the least χ² is at naught. It keeps, for each
shift, ``S_k = Σ_j C²_(j+k)/w_j``, since ``χ²(k) = (W/n)·S_k − n`` orders the
shifts the same way, and a letter ``i`` counted the ``c + 1``-th time adds
``(2c + 1)/w_(i−k)`` to each: 26 additions a letter instead of 676.

**The keys.** 26 shifts (25 that change anything) against the 26! ≈ 4·10²⁶ of
a general substitution, any letter for any other. Shannon's unicity distance,
``U = log₂(keys)/D`` with English's redundancy ``D`` = 3.2 bits a letter
(Wikipedia, "Unicity distance", after the *Handbook of Applied Cryptography*):
1.47 letters for the shift, 27.6 for the substitution.

**What it leaves out.** Real text's order: pairs and words, which a reader uses
and the counts do not (a reader cracks a shift from a handful of letters, the
counts need more); a text whose shares are far from its language's (a list of
names, a lipogram); every other alphabet; ciphers with more than one shift.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

ALPHABET = "abcdefghijklmnopqrstuvwxyz"
LETTERS = 26
#: The languages the page offers, German first: the page's question is German's.
LANGUAGES = ("de", "en", "fr", "es", "it")

#: Each language's letter shares in thousandths of a per cent, as the sources
#: give them: the 26 letters, then the accented ones the source counts apart.
SHARES: dict[str, dict[str, int]] = {
    "de": {
        "e": 17400, "n": 9780, "i": 7550, "s": 7270, "r": 7000, "a": 6510, "t": 6150, "d": 5080, "h": 4760,
        "u": 4350, "l": 3440, "c": 3060, "g": 3010, "m": 2530, "o": 2510, "b": 1890, "w": 1890, "f": 1660,
        "k": 1210, "z": 1130, "p": 790, "v": 670, "ß": 310, "j": 270, "y": 40, "x": 30, "q": 20,
    },
    "en": {
        "a": 8167, "b": 1492, "c": 2782, "d": 4253, "e": 12702, "f": 2228, "g": 2015, "h": 6094, "i": 6966,
        "j": 153, "k": 772, "l": 4025, "m": 2406, "n": 6749, "o": 7507, "p": 1929, "q": 95, "r": 5987,
        "s": 6327, "t": 9056, "u": 2758, "v": 978, "w": 2360, "x": 150, "y": 1974, "z": 74,
    },
    "fr": {
        "a": 7636, "b": 901, "c": 3260, "d": 3669, "e": 14715, "f": 1066, "g": 866, "h": 937, "i": 7529,
        "j": 813, "k": 74, "l": 5456, "m": 2968, "n": 7095, "o": 5796, "p": 2521, "q": 1362, "r": 6693,
        "s": 7948, "t": 7244, "u": 6311, "v": 1838, "w": 49, "x": 427, "y": 708, "z": 326,
        "à": 486, "â": 51, "œ": 18, "ç": 85, "è": 271, "é": 1504, "ê": 218, "ë": 8, "î": 45, "ï": 5,
        "ô": 23, "ù": 58, "û": 60,
    },
    "es": {
        "a": 11525, "b": 2215, "c": 4019, "d": 5010, "e": 13702, "f": 692, "g": 1768, "h": 1973, "i": 6247,
        "j": 493, "k": 26, "l": 4967, "m": 3157, "n": 6712, "o": 8683, "p": 2510, "q": 877, "r": 6871,
        "s": 7977, "t": 4632, "u": 3927, "v": 1138, "w": 27, "x": 515, "y": 1433, "z": 467,
        "á": 502, "é": 433, "í": 725, "ñ": 311, "ó": 827, "ú": 168, "ü": 12,
    },
    "it": {
        "a": 11745, "b": 927, "c": 4501, "d": 3736, "e": 11792, "f": 1153, "g": 1644, "h": 136, "i": 10143,
        "j": 11, "k": 9, "l": 6510, "m": 2512, "n": 6883, "o": 9832, "p": 3056, "q": 505, "r": 6367,
        "s": 4981, "t": 5623, "u": 2813, "v": 2097, "w": 33, "x": 8, "y": 20, "z": 1181,
        "à": 635, "è": 263, "í": 30, "ò": 2, "ú": 166,
    },
}  # fmt: skip

#: What a letter outside the 26 folds to: the umlauts and ß as German writes
#: them without, every other accent dropped. Capitals fold as their small
#: letters (:data:`FOLDS` adds them).
_SMALL_FOLDS = {
    "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss", "æ": "ae", "œ": "oe",
    "à": "a", "á": "a", "â": "a", "ã": "a", "å": "a", "ç": "c",
    "è": "e", "é": "e", "ê": "e", "ë": "e", "ì": "i", "í": "i", "î": "i", "ï": "i",
    "ñ": "n", "ò": "o", "ó": "o", "ô": "o", "õ": "o", "ø": "o", "ő": "o",
    "ù": "u", "ú": "u", "û": "u", "ű": "u", "ý": "y", "ÿ": "y",
}  # fmt: skip
#: Every fold, small and capital; the capital sharp s (ẞ) spelt out, since
#: ``"ß".upper()`` is two letters.
FOLDS: dict[str, str] = {
    **_SMALL_FOLDS,
    **{k.upper(): v for k, v in _SMALL_FOLDS.items() if len(k.upper()) == 1},
    "ẞ": "ss",
}

#: Caesar's own shift, after Suetonius; the page starts with it.
EXHIBIT_SHIFT = 3
EXHIBIT_LANGUAGE = "de"
#: The page's first run of random texts starts here: the year Kerckhoffs
#: published his rule that only the key may be secret.
EXHIBIT_SEED = 1883
#: A press cracks this many random texts; a run holds at most this many.
TEXTS_A_PRESS = 1000
MOST_TEXTS = 10_000
#: The run's texts are this long; the trick's comparison runs further.
MOST_LETTERS = 60
TRICK_LETTERS = 100
#: Shifts whose χ² (or ``S``) is within this part of the least tie with it.
TIE = 1e-12
#: The chances the page names the fewest letters for: even odds, nine in ten.
EVEN = 0.5
NINE_IN_TEN = 0.9
#: The keys: 26 shifts, and a general substitution's 26! orders of the letters.
CAESAR_KEYS = LETTERS
SUBSTITUTION_KEYS = math.factorial(LETTERS)
#: English's redundancy, bits a letter: log₂ 26 = 4.7 less the 1.5 a letter carries.
REDUNDANCY_BITS = 3.2

#: The texts the page starts with, one a language, each a book's first lines
#: (Project Gutenberg; all in the public domain), and where they come from.
SAMPLES = {
    "de": "Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich in seinem Bett zu einem "
    "ungeheueren Ungeziefer verwandelt. Er lag auf seinem panzerartig harten Rücken und sah, wenn er den Kopf "
    "ein wenig hob, seinen gewölbten, braunen, von bogenförmigen Versteifungen geteilten Bauch, auf dessen Höhe "
    "sich die Bettdecke, zum gänzlichen Niedergleiten bereit, kaum noch erhalten konnte.",
    "en": "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in "
    "want of a wife. However little known the feelings or views of such a man may be on his first entering a "
    "neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered "
    "as the rightful property of some one or other of their daughters.",
    "fr": "Longtemps, je me suis couché de bonne heure. Parfois, à peine ma bougie éteinte, mes yeux se fermaient "
    "si vite que je n’avais pas le temps de me dire: «Je m’endors.» Et, une demi-heure après, la pensée qu’il "
    "était temps de chercher le sommeil m’éveillait; je voulais poser le volume que je croyais avoir encore dans "
    "les mains et souffler ma lumière.",
    "es": "En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo "
    "de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor. Una olla de algo más vaca que "
    "carnero, salpicón las más noches, duelos y quebrantos los sábados, lantejas los viernes, algún palomino de "
    "añadidura los domingos, consumían las tres partes de su hacienda.",
    "it": "C'era una volta un pezzo di legno. Non era un legno di lusso, ma un semplice pezzo da catasta, di "
    "quelli che d'inverno si mettono nelle stufe e nei caminetti per accendere il fuoco e per riscaldare le "
    "stanze. Non so come andasse, ma il fatto gli è che un bel giorno questo pezzo di legno capitò nella "
    "bottega di un vecchio falegname.",
}
SAMPLE_SOURCES = {
    "de": "Franz Kafka, «Die Verwandlung» (1915)",
    "en": "Jane Austen, «Pride and Prejudice» (1813)",
    "fr": "Marcel Proust, «Du côté de chez Swann» (1913)",
    "es": "Miguel de Cervantes, «Don Quijote» (1605)",
    "it": "Carlo Collodi, «Le avventure di Pinocchio» (1883)",
}

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Crack:
    """What the counts say: the shift with the least χ², those tied with it,
    and χ² for every shift from 0 to 25."""

    shift: int
    tied: tuple[int, ...]
    chi: tuple[float, ...]


@dataclass(frozen=True)
class Chances:
    """A run of random texts: for ``n`` = 1, 2 … letters (index ``n − 1``), the
    share of the texts whose shift the χ² found, and the share the commonest
    letter alone found, ties counted as coin tosses."""

    chi: tuple[float, ...]
    top: tuple[float, ...]


def _language(language: str) -> None:
    if language not in LANGUAGES:
        raise ValueError(f"a language is one of {', '.join(LANGUAGES)}")


def _shift(shift: int) -> None:
    if isinstance(shift, bool) or not isinstance(shift, int) or not 0 <= shift < LETTERS:
        raise ValueError(f"a shift is a whole number from 0 to {LETTERS - 1}")


def _whole(value: int, lowest: int, most: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= most:
        raise ValueError(f"{what}: a whole number from {lowest} to {most}")


def fold(text: str) -> str:
    """The text with its letters folded to the 26 small ones; anything else as it was."""
    out = []
    for ch in text:
        if "a" <= ch <= "z":
            out.append(ch)
        elif "A" <= ch <= "Z":
            out.append(chr(ord(ch) + 32))
        else:
            out.append(FOLDS.get(ch, ch))
    return "".join(out)


def letters(text: str) -> tuple[int, ...]:
    """The text's letters, folded, as numbers from 0 (``a``) to 25 (``z``)."""
    return tuple(ord(ch) - 97 for ch in fold(text) if "a" <= ch <= "z")


def encrypt(text: str, shift: int) -> str:
    """The text folded and every letter moved ``shift`` places on, written in
    capitals as a cipher is; anything else as it was."""
    _shift(shift)
    return "".join(chr(65 + (ord(ch) - 97 + shift) % LETTERS) if "a" <= ch <= "z" else ch for ch in fold(text))


def decrypt(cipher: str, shift: int) -> str:
    """A cipher's capitals moved ``shift`` places back, in small letters; anything else as it was."""
    _shift(shift)
    return "".join(chr(97 + (ord(ch) - 65 - shift) % LETTERS) if "A" <= ch <= "Z" else ch for ch in cipher)


def weights(language: str) -> tuple[int, ...]:
    """The language's 26 weights, ``a`` first: its letters' shares with the
    accented ones folded in, a share that folds to two letters given to both."""
    _language(language)
    out = [0] * LETTERS
    for entry, share in SHARES[language].items():
        for i in letters(entry):
            out[i] += share
    return tuple(out)


def commonest(language: str) -> int:
    """The language's commonest letter, as its number."""
    w = weights(language)
    return w.index(max(w))


def counts(found: tuple[int, ...] | list[int]) -> tuple[int, ...]:
    """How often each of the 26 letters comes among ``found``."""
    out = [0] * LETTERS
    for i in found:
        if isinstance(i, bool) or not isinstance(i, int) or not 0 <= i < LETTERS:
            raise ValueError(f"a letter is a whole number from 0 to {LETTERS - 1}")
        out[i] += 1
    return tuple(out)


def _counted(c: tuple[int, ...] | list[int]) -> int:
    if len(c) != LETTERS or any(isinstance(x, bool) or not isinstance(x, int) or x < 0 for x in c):
        raise ValueError(f"counts are {LETTERS} whole numbers from naught")
    n = sum(c)
    if n == 0:
        raise ValueError("no letters to count")
    return n


def chi_squares(c: tuple[int, ...] | list[int], language: str) -> tuple[float, ...]:
    """Pearson's χ² of the cipher's counts shifted back by each ``k`` from 0
    to 25 against the language: ``Σ_j (C_(j+k) − E_j)²/E_j``, ``E_j = n·w_j/W``."""
    n = _counted(c)
    w = weights(language)
    total = sum(w)
    out = []
    for k in range(LETTERS):
        chi = 0.0
        for j in range(LETTERS):
            expected = n * w[j] / total
            chi += (c[(j + k) % LETTERS] - expected) ** 2 / expected
        out.append(chi)
    return tuple(out)


def _tied(values: list[float] | tuple[float, ...]) -> tuple[int, ...]:
    least = min(values)
    return tuple(k for k, v in enumerate(values) if v <= least * (1 + TIE))


def crack(c: tuple[int, ...] | list[int], language: str) -> Crack:
    """The shift the counts point to: the least χ², the first of a tie."""
    chi = chi_squares(c, language)
    tied = _tied(chi)
    return Crack(shift=tied[0], tied=tied, chi=chi)


def commonest_shifts(c: tuple[int, ...] | list[int], language: str) -> tuple[int, ...]:
    """The shifts that put the cipher's commonest letter (or letters, tied) on
    the language's commonest: the simple rule."""
    _counted(c)
    most = max(c)
    top = commonest(language)
    return tuple(sorted((i - top) % LETTERS for i in range(LETTERS) if c[i] == most))


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _running(w: tuple[int, ...]) -> list[int]:
    out = []
    total = 0
    for x in w:
        total += x
        out.append(total)
    return out


def random_letters(language: str, seed: int, count: int) -> tuple[int, ...]:
    """The first ``count`` letters of the random text from ``seed``."""
    _whole(seed, 0, _MASK, "a seed")
    _whole(count, 0, TRICK_LETTERS, "letters")
    running = _running(weights(language))
    return tuple(bisect_right(running, int(_draw(seed, i) * running[-1])) for i in range(count))


def _one_text(w: tuple[int, ...], running: list[int], top: int, seed: int, length: int) -> list[tuple[float, float]]:
    """One random text, letter by letter: after each, the share of the right
    shift among the χ²'s least (``S``'s) and among the commonest letter's."""
    s = [0.0] * LETTERS
    c = [0] * LETTERS
    out = []
    for index in range(length):
        i = bisect_right(running, int(_draw(seed, index) * running[-1]))
        add = 2 * c[i] + 1
        c[i] += 1
        s = [s[k] + add / w[(i - k) % LETTERS] for k in range(LETTERS)]
        tied = _tied(s)
        most = max(c)
        tops = sum(1 for x in c if x == most)
        out.append((1 / len(tied) if tied[0] == 0 else 0.0, 1 / tops if c[top] == most else 0.0))
    return out


def chances(language: str, seed: int, texts: int, length: int) -> Chances:
    """``texts`` random texts of ``length`` letters, from the seeds ``seed``,
    ``seed + 1`` …, each cracked after every letter: the shares found, per
    length."""
    _language(language)
    _whole(seed, 0, _MASK, "a seed")
    _whole(texts, 1, MOST_TEXTS, "texts")
    _whole(length, 1, TRICK_LETTERS, "letters")
    w = weights(language)
    running = _running(w)
    top = commonest(language)
    chi = [0.0] * length
    first = [0.0] * length
    for t in range(texts):
        for n, (a, b) in enumerate(_one_text(w, running, top, (seed + t) & _MASK, length)):
            chi[n] += a
            first[n] += b
    return Chances(chi=tuple(x / texts for x in chi), top=tuple(x / texts for x in first))


def fewest(curve: tuple[float, ...] | list[float], share: float) -> int | None:
    """The fewest letters from which every chance of ``curve`` (index ``n − 1``
    for ``n`` letters) to its end is ``share`` or more; none if not even its last is."""
    if not 0 < share <= 1:
        raise ValueError("a share is above naught, at most one")
    found = None
    for n in range(len(curve), 0, -1):
        if curve[n - 1] < share:
            break
        found = n
    return found


def unicity_letters(keys: float, redundancy_bits: float = REDUNDANCY_BITS) -> float:
    """Shannon's unicity distance ``log₂(keys)/D``: the letters after which,
    on average, a single key still gives sense."""
    if not keys >= 1 or not redundancy_bits > 0:
        raise ValueError("keys from one, a redundancy above naught")
    return math.log2(float(keys)) / redundancy_bits
