"""The Enigma (the page ``enigma``): three rotors, the reflector and the plugboard of the German army's machine, letter by letter; and how a
guessed word is laid along an intercepted message until no letter meets itself.

The wirings, the turnover letters and the double step are those of Wikipedia, "Enigma rotor details" and "Enigma machine"; the worked example
is Tony Sale's ("An example of the basic Enigma"); the crib-dragging and its example are from "Cryptanalysis of the Enigma". The number of
settings follows the same articles: 60 orders of three rotors out of five, 26³ positions, and the plugboard's ``26!/((26 − 2n)!·n!·2ⁿ)``.

**Ours**: the ten pairs of the plugboard are fixed, a cable more adds the next pair; the page's own message is invented; and the share of
places a word survives, ``(25/26)^m``, takes the letters that meet by chance as drawn by lot.

**Left out**: the ring settings (all stand on A), the reflectors A and C, the navy's rotors, how the setting of a message was agreed on, and
everything that came after the word had its place: what the Polish cyclometer and Turing's bombe did.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
_N = len(LETTERS)
#: What each rotor makes of A to Z, from its right side to its left.
WIRINGS = {
    "1": "EKMFLGDQVZNTOWYHXUSPAIBRCJ",
    "2": "AJDKSIRUXBLHWTMCQGZNPYFVOE",
    "3": "BDFHJLCPRTXVZNYEIWGAKMUSQO",
    "4": "ESOVPZJAYQUIRHXLNFTGKDCMWB",
    "5": "VZBRGITYUPSDNHLXAWMJQOFECK",
}
#: The letter in a rotor's window from which its next step takes the rotor on its left along.
TURNOVERS = {"1": "Q", "2": "E", "3": "V", "4": "J", "5": "Z"}
#: Reflector B: 13 pairs.
REFLECTOR = "YRUHQSLDPXNGOKMIEBFZCWVJAT"
#: The plugboard's pairs, in the order in which the cables are put in.
CABLES = ("AV", "BS", "CG", "DL", "FU", "HZ", "IN", "KM", "OW", "RX")
#: As many letters as the page's sheet of paper takes.
MOST_TEXT = 60
MOST_CRIB = 25
#: How often the page types one letter for its count.
PRESSES = 1000
#: The page's own message, invented: a post reports that nothing happened.
MESSAGE = "ANXVORPOSTENXNORDXMELDETXKEINEBESONDERENEREIGNISSEXWETTERUNVERAENDERT"
#: The stretch of cipher in Wikipedia's example.
TEXTBOOK = "OHJYPDOMQNJCOSGAWHLEIHYSOPJSMNU"


@dataclass(frozen=True)
class Setup:
    """The rotors from left to right, the letters in their windows, the cables put in, what was typed; whose message is looked at (``own``,
    written on this machine, or ``textbook``), the guessed word and how far along the message it lies."""

    rotors: str = "123"
    start: str = "AAA"
    cables: int = 10
    text: str = "AAAAA"
    message: str = "own"
    crib: str = "KEINEBESONDERENEREIGNISSE"
    place: int = 0


@dataclass(frozen=True)
class Look:
    """What lit up, letter by letter; the windows now; and the last letter's way: the key, behind the plugboard, the right, the middle and
    the left rotor, the reflector, and back through all of them to the lamp. Empty before the first key."""

    cipher: str
    windows: str
    path: str


@dataclass(frozen=True)
class Keys:
    """In how many ways the cables can be put in, and how many settings the machine has in all."""

    plugs: float
    total: float


@dataclass(frozen=True)
class Drag:
    """The message, how many letters meet themselves at every place of the word, how many places are left, how many a draw by lot would leave,
    and where the word stands in truth (−1: nowhere, or not known)."""

    message: str
    clashes: list[int]
    left: int
    expected: float
    truth: int


def _letters(text: str, most: int, name: str) -> None:
    if len(text) > most or any(c not in LETTERS for c in text):
        raise ValueError(f"the {name} has at most {most} letters from A to Z")


def _checked(setup: Setup) -> Setup:
    if len(setup.rotors) != 3 or len(set(setup.rotors)) != 3 or any(r not in WIRINGS for r in setup.rotors):
        raise ValueError("three different rotors from 1 to 5")
    if len(setup.start) != 3:
        raise ValueError("the start has three letters")
    _letters(setup.start, 3, "start")
    _letters(setup.text, MOST_TEXT, "text")
    _letters(setup.crib, MOST_CRIB, "word")
    if setup.message not in ("own", "textbook"):
        raise ValueError("the message is own or textbook")
    if setup.place != int(setup.place) or setup.place < 0:
        raise ValueError("the place is a whole number from 0")
    return setup


def _stepped(rotors: str, at: list[int]) -> list[int]:
    """The windows after a key goes down, before the current flows. A middle rotor on its own turnover letter steps with the left one: the
    double step."""
    left, middle, right = at
    middle_turns = LETTERS[middle] == TURNOVERS[rotors[1]]
    right_turns = LETTERS[right] == TURNOVERS[rotors[2]]
    return [(left + middle_turns) % _N, (middle + (middle_turns or right_turns)) % _N, (right + 1) % _N]


def _way(rotors: str, at: list[int], board: list[int], key: int) -> list[int]:
    """The ten contacts the current passes, from the key to the lamp."""
    way = [key, board[key]]
    wheels = [([LETTERS.index(c) for c in WIRINGS[r]], shift) for r, shift in zip(rotors, at, strict=True)]
    for wiring, shift in reversed(wheels):
        way.append((wiring[(way[-1] + shift) % _N] - shift) % _N)
    way.append(LETTERS.index(REFLECTOR[way[-1]]))
    for wiring, shift in wheels:
        way.append((wiring.index((way[-1] + shift) % _N) - shift) % _N)
    way.append(board[way[-1]])
    return way


def _write(setup: Setup, text: str) -> Look:
    board = list(range(_N))
    for one, other in CABLES[: _cables(setup.cables)]:
        board[LETTERS.index(one)], board[LETTERS.index(other)] = LETTERS.index(other), LETTERS.index(one)
    at = [LETTERS.index(c) for c in setup.start]
    cipher = ""
    way: list[int] = []
    for letter in text:
        at = _stepped(setup.rotors, at)
        way = _way(setup.rotors, at, board, LETTERS.index(letter))
        cipher += LETTERS[way[-1]]
    return Look(cipher, "".join(LETTERS[i] for i in at), "".join(LETTERS[i] for i in way))


def look(setup: Setup) -> Look:
    """The machine after the text was typed."""
    return _write(_checked(setup), setup.text)


def tally(setup: Setup, letter: str) -> list[int]:
    """How often each lamp, A to Z, lights up while one letter is typed a thousand times from the start."""
    if len(letter) != 1 or letter not in LETTERS:
        raise ValueError("one letter from A to Z")
    cipher = _write(_checked(setup), letter * PRESSES).cipher
    return [cipher.count(c) for c in LETTERS]


def _cables(cables: int) -> int:
    if cables != int(cables) or not 0 <= cables <= len(CABLES):
        raise ValueError(f"from 0 to {len(CABLES)} cables")
    return int(cables)


def keys(cables: int) -> Keys:
    """The settings with so many cables, whichever pairs they join."""
    n = _cables(cables)
    plugs = math.factorial(_N) // (math.factorial(_N - 2 * n) * math.factorial(n) * 2**n)
    orders = math.perm(len(WIRINGS), 3)
    return Keys(float(plugs), float(orders * _N**3 * plugs))


def drag(setup: Setup) -> Drag:
    """The guessed word laid at every place of the message; no place for an empty word."""
    _checked(setup)
    own = setup.message == "own"
    message = _write(setup, MESSAGE).cipher if own else TEXTBOOK
    word = setup.crib
    places = len(message) - len(word) + 1 if word else 0
    clashes = [sum(a == b for a, b in zip(word, message[k:], strict=False)) for k in range(places)]
    return Drag(
        message=message,
        clashes=clashes,
        left=clashes.count(0),
        expected=places * ((_N - 1) / _N) ** len(word),
        truth=MESSAGE.find(word) if own and word else -1,
    )
