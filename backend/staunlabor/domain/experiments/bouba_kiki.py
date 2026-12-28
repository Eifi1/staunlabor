"""Which one is Bouba? (the page ``boubakiki``): a round shape and a spiky one, a made-up word, and how many must choose alike before
guessing no longer explains it.

**The survey** (:data:`SURVEY`). A. Ćwiek and 21 others, "The bouba/kiki effect is robust across cultures and writing systems", Phil.
Trans. R. Soc. B 377, 20200390 (2022): 917 people of 25 languages heard "bouba" and "kiki" one after the other and chose a shape for each
word. Counted is who chose the round shape for the one *and* the spiky one for the other. The paper prints the share of two languages
only; the counts here were added up from the authors' own file of answers (osf.io/w7crs, ``web_experiment_cleaned.csv``, columns ``Name``
and ``Match``). For Estonian it holds 45 people, the paper's Table 1 says 46; the file's 45 make the 917.

**Guessing** (:func:`figures`). If each of ``n`` people is right with the chance ``p`` and none looks at another, the number that is right
is binomial, and what is asked is how often ``k`` or more are (Wikipedia, "Binomial test"). ``p`` is one half if whoever has placed one
word gives the other word the other shape, and one quarter if both are guessed apart: the authors name both and take the half, the
stricter. Beyond guessing is what guessing reaches in 5 % of surveys at most (:data:`LIMIT`), a custom, not a law of nature. The authors
themselves fitted one model to all languages together, in which languages lend each other weight, and find 17 of 25 reliably above one
half; language by language, as here, it is 15 (:func:`survey`).

**The game** (:func:`deal`). Eight rounds, each with a word of its own and two new shapes; which word is asked and where the round shape
lies is drawn by Mulberry32, the site's usual generator (as in ``coin_runs``). So whoever always takes the left one, or always the round
one, is right half the time on average. The two shapes of a round have the same corners: joined by straight lines they are spiky, taken as the
control points of a smooth curve they are round; the curve is the drawing's.

**What it leaves out.** Why people choose so: the page tells what others found (M. Fort and J.-L. Schwartz, Sci. Rep. 12, 2022: low, unbroken
sounds go with round, high, broken ones with spiky), and lets two of their noises be heard (:func:`loudness`). That the visitor reads the words where the survey let them be heard; that whoever has
read the title is no longer unprejudiced; and that the survey's people were asked by acquaintances, not drawn by lot.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: At most this often may guessing reach a result that counts as beyond it.
LIMIT = 0.05
#: The two chances of guessing one person's answer right: the second word follows from the first, or both are guessed apart.
CHANCES = (0.5, 0.25)
#: How many people the page's sliders ask.
PEOPLE = (1, 100)

#: The game's words, the one with the sounds that go with round first. The first two pairs are the literature's; the others were made here
#: from the sounds Fort and Schwartz name: m, b, l, o, u and t, k, i, e.
WORDS = (
    ("bouba", "kiki"),
    ("maluma", "takete"),
    ("lumobu", "ketiki"),
    ("moluba", "kiteti"),
    ("bulomo", "tetike"),
    ("lomu", "keti"),
    ("mulobu", "tikete"),
    ("momula", "kitake"),
)
#: The game the page opens with: "bouba" first, half of its words round, half of its round shapes at the left.
EXHIBIT_SEED = 3034
#: A shape's spikes, and how far out its tips and its notches lie, as shares of the half width.
SPIKES = 7
TIP = (0.78, 1.0)
NOTCH = (0.36, 0.54)
#: How far a corner may stand off its even angle, as a share of the step from corner to corner.
SWAY = 0.5

#: Two of the noises Fort and Schwartz played: where the band of noise lies, Hz, and how loud it stays in the gap in its middle, as a
#: share. 1 is no gap, 0 is silence.
NOISES = {"low": (300, 1.0), "high": (1200, 0.0)}
#: How long such a noise lasts, and from when to when the gap is, ms.
NOISE_MS = 500
GAP_MS = (225, 275)

#: Language (ISO 639), its people, those who placed both words, and whether it is mainly written in Roman letters.
SURVEY = (
    ("sv", 21, 21, True),
    ("ja", 55, 49, False),
    ("en", 41, 36, True),
    ("da", 18, 15, True),
    ("de", 87, 72, True),
    ("pl", 52, 43, True),
    ("et", 45, 37, True),
    ("ko", 22, 18, False),
    ("it", 54, 44, True),
    ("fr", 57, 46, True),
    ("zu", 20, 16, True),
    ("fi", 19, 15, True),
    ("hu", 35, 27, True),
    ("es", 35, 25, True),
    ("el", 40, 26, False),
    ("th", 20, 13, False),
    ("ka", 14, 9, False),
    ("ru", 49, 30, False),
    ("pt", 59, 36, True),
    ("fa", 22, 11, False),
    ("hy", 22, 11, False),
    ("sq", 10, 5, True),
    ("tr", 38, 17, True),
    ("zh", 49, 18, False),
    ("ro", 33, 12, True),
)

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """A survey: the page starts with the Thai speakers'."""

    #: n: how many were asked.
    people: int = 20
    #: k: how many of them placed the words as expected.
    matches: int = 13
    #: p: the chance of one person's being right by guessing.
    chance: float = 0.5

    def __post_init__(self) -> None:
        for name, value in (("people", self.people), ("matches", self.matches)):
            if isinstance(value, bool) or not isinstance(value, int):
                raise ValueError(f"{name} must be a whole number")
        if not PEOPLE[0] <= self.people <= PEOPLE[1]:
            raise ValueError("people must be 1 to 100")
        if not 0 <= self.matches <= self.people:
            raise ValueError("matches must be 0 to people")
        if self.chance not in CHANCES:
            raise ValueError("chance must be 0.5 or 0.25")


def spread(people: int, chance: float) -> tuple[float, ...]:
    """How often guessing gets exactly 0, 1, 2 … ``people`` right: each from the one before."""
    odds = chance / (1 - chance)
    shares = [(1 - chance) ** people]
    for right in range(people):
        shares.append(shares[-1] * (people - right) / (right + 1) * odds)
    return tuple(shares)


def _or_more(shares: tuple[float, ...]) -> tuple[float, ...]:
    """How often guessing gets that many right or more, added from the small end."""
    sums = [0.0] * len(shares)
    total = 0.0
    for right in reversed(range(len(shares))):
        total += shares[right]
        sums[right] = total
    return tuple(sums)


def _needed(tails: tuple[float, ...]) -> int:
    """The fewest right that guessing reaches in 5 % of surveys at most; one more than all where not even all are enough."""
    return next((right for right, tail in enumerate(tails) if tail <= LIMIT), len(tails))


@dataclass(frozen=True)
class Figures:
    #: The share that placed the words as expected, per cent.
    share_pct: float
    #: How many guessing gets right on average.
    expected: float
    #: How often guessing gets as many right or more, per cent.
    guessing_pct: float
    #: From how many on the result is beyond guessing; ``people + 1`` if no result can be.
    needed: int


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``."""
    tails = _or_more(spread(s.people, s.chance))
    return Figures(
        share_pct=100 * s.matches / s.people,
        expected=s.people * s.chance,
        guessing_pct=100 * tails[s.matches],
        needed=_needed(tails),
    )


@dataclass(frozen=True)
class Language:
    """One language of the survey against guessing."""

    code: str
    people: int
    matches: int
    share_pct: float
    #: From how many on it is beyond guessing.
    needed: int


@dataclass(frozen=True)
class Survey:
    languages: tuple[Language, ...]
    people: int
    share_pct: float
    #: The same for the languages mainly written in Roman letters, and for the others.
    roman_pct: float
    other_pct: float
    #: How many languages are beyond guessing, and how many would be on average if everybody guessed.
    beyond: int
    by_accident: float


def _share_pct(rows: list[tuple[str, int, int, bool]]) -> float:
    return 100 * sum(row[2] for row in rows) / sum(row[1] for row in rows)


def survey(chance: float) -> Survey:
    """All 25 languages, each on its own against guessing with ``chance``."""
    languages = []
    by_accident = 0.0
    for code, people, matches, _ in SURVEY:
        tails = _or_more(spread(people, chance))
        needed = _needed(tails)
        by_accident += tails[needed]
        languages.append(Language(code, people, matches, 100 * matches / people, needed))
    return Survey(
        languages=tuple(languages),
        people=sum(row[1] for row in SURVEY),
        share_pct=_share_pct(list(SURVEY)),
        roman_pct=_share_pct([row for row in SURVEY if row[3]]),
        other_pct=_share_pct([row for row in SURVEY if not row[3]]),
        beyond=sum(language.matches >= language.needed for language in languages),
        by_accident=by_accident,
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


@dataclass(frozen=True)
class Round:
    """One round of the game."""

    word: str
    #: Whether the word is one that goes with the round shape.
    sounds_round: bool
    #: Whether the round shape lies at the left.
    round_left: bool
    #: The corners both shapes share, tip and notch in turn, within a circle of radius 1.
    corners: tuple[tuple[float, float], ...]


def loudness(noise: str, at_ms: float) -> float:
    """How loud ``noise`` is ``at_ms`` after its beginning, as a share of its loudest."""
    if noise not in NOISES:
        raise ValueError("noise must be low or high")
    if not 0 <= at_ms < NOISE_MS:
        return 0.0
    return NOISES[noise][1] if GAP_MS[0] <= at_ms < GAP_MS[1] else 1.0


#: The draws one round takes: which word, which side, then a radius and an angle for every corner.
_DRAWS = 2 + 4 * SPIKES


def _corners(seed: int, first: int) -> tuple[tuple[float, float], ...]:
    step = math.pi / SPIKES
    corners = []
    for i in range(2 * SPIKES):
        low, high = NOTCH if i % 2 else TIP
        radius = low + (high - low) * _draw(seed, first + 2 * i)
        angle = step * (i + SWAY * (_draw(seed, first + 2 * i + 1) - 0.5))
        corners.append((radius * math.cos(angle), radius * math.sin(angle)))
    return tuple(corners)


def deal(seed: int) -> tuple[Round, ...]:
    """The eight rounds drawn from ``seed``."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("seed must be a whole number from 0 to 4294967295")
    rounds = []
    for number, (soft, sharp) in enumerate(WORDS):
        first = number * _DRAWS
        sounds_round = _draw(seed, first) < 0.5
        rounds.append(
            Round(
                word=soft if sounds_round else sharp,
                sounds_round=sounds_round,
                round_left=_draw(seed, first + 1) < 0.5,
                corners=_corners(seed, first + 2),
            )
        )
    return tuple(rounds)
