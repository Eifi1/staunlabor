"""Spam or not (the page ``spamfilter``): every word of a mail tips a balance a little, and the sum decides which folder it goes to.

**The model** is the naive Bayes filter (Wikipedia, "Naive Bayes classifier", Document classification; P. Graham, "A Plan for
Spam", 2002). The filter has read a hundred spam mails and a hundred good ones and counted in how many of each a word stood.
A word's weight is ``ln(p(w|S)/p(w|G))``; the weights of the words in a mail are added, and as spam and good mail are taken to
be equally frequent beforehand, the sum is the logarithm of the odds that the mail is spam. A share is ``(n + 1)/(N + 2)``, Laplace's rule of
succession, so that a word never seen in good mail does not decide everything alone. A mail goes to the spam folder where its chance is above the limit.

**How often it errs** is counted, not tried: the mails of a mailbox are taken to hold each of the ten words with its share there, one
word knowing nothing of another, so all 1024 mails are gone through with their chances (:func:`figures`). The filter may have learnt from the mailbox it sorts
(``own``) or from the other one (``other``).

**The counts are the page's own invention** (:data:`COUNTS`), chosen to be plausible for a private mailbox and for one in a bank; no
mail was read. The spam is the same in both.

**What it leaves out**: words that go together (a real mail's words do, and the filter then counts the same evidence twice), words that are missing, which this
filter as Graham's does not weigh, how often a word stands in a mail, the sender, links and pictures, and that spam changes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The words the filter knows, a bit each in ``Setup.mail``, the first the lowest.
WORDS = ("prize", "free", "click", "now", "account", "invoice", "regards", "photos", "meeting", "lunch")
#: The mails read of either kind.
READ = 100
#: In how many of a hundred mails each word stood: spam, the same everywhere, and the good mail of the two mailboxes. Invented.
COUNTS = {
    "spam": (40, 45, 50, 55, 35, 21, 30, 6, 4, 1),
    "private": (0, 8, 12, 25, 6, 16, 70, 25, 30, 15),
    "bank": (2, 4, 10, 25, 65, 40, 85, 3, 44, 10),
}
MAILBOXES = ("private", "bank")
LEARNED = ("own", "other")
#: The limits the page offers, %.
LIMITS = (50, 90, 99)
#: The mails there can be with ten words.
MAILS = 2 ** len(WORDS)
#: The bars of the drawing are one unit of weight wide, from ``-REACH`` to ``REACH``; what lies beyond is in the last.
#: A bar holds its upper end, so a mail without a known word, at naught, stands on the good side.
REACH = 9
#: A sum this close to the limit is at it, not above it: ten rounded logarithms do not decide.
_HAIR = 1e-9


@dataclass(frozen=True)
class Setup:
    """The mail (a bit for every word in it), the mailbox it reaches, whose mail the filter has learnt from, and the limit, %."""

    #: At first: click, now, account, regards.
    mail: int = 92
    mailbox: str = "private"
    learned: str = "own"
    limit_pct: int = 90

    def __post_init__(self) -> None:
        if not isinstance(self.mail, int) or not 0 <= self.mail < MAILS:
            raise ValueError("a mail is a whole number from 0 to 1023, a bit for every word")
        if self.mailbox not in MAILBOXES:
            raise ValueError("the mailbox is private or the bank's")
        if self.learned not in LEARNED:
            raise ValueError("the filter has learnt from its own mailbox or from the other")
        if self.limit_pct not in LIMITS:
            raise ValueError("the limit is 50, 90 or 99 %")


@dataclass(frozen=True)
class FilterFigures:
    """What the filter makes of the mail, and how it does with all of them."""

    #: Each word's weight, above naught for spam, whether it is in the mail or not.
    weights: tuple[float, ...]
    #: The weights of the mail's words added up, the limit on the same scale, and the chance that it is spam.
    total: float
    limit: float
    chance: float
    spam: bool
    #: The share of the good mail sorted out, and of the spam let through.
    false_alarms: float
    missed: float
    #: The share of the good mail and of the spam in each of the bars of one unit.
    good_bars: tuple[float, ...]
    spam_bars: tuple[float, ...]


def share(count: int) -> float:
    """A word's share after ``count`` of a hundred mails had it, by the rule of succession."""
    return (count + 1) / (READ + 2)


def weight(in_spam: float, in_good: float) -> float:
    """What a word weighs that stands in these shares of the spam and of the good mail."""
    return math.log(in_spam / in_good)


def chance(total: float) -> float:
    """The chance of spam at a sum of weights, both kinds equally frequent beforehand."""
    return 1 / (1 + math.exp(-total))


def _has(mail: int, word: int) -> bool:
    return bool(mail >> word & 1)


def _sum(mail: int, weights: tuple[float, ...]) -> float:
    return sum(w for i, w in enumerate(weights) if _has(mail, i))


def _how_likely(mail: int, shares: tuple[float, ...]) -> float:
    """How often a mail with just these words comes, each word in it or not with its share."""
    return math.prod(p if _has(mail, i) else 1 - p for i, p in enumerate(shares))


def figures(setup: Setup) -> FilterFigures:
    """The page's numbers for a mail and a filter."""
    at_home = MAILBOXES.index(setup.mailbox)
    teacher = MAILBOXES[at_home if setup.learned == "own" else 1 - at_home]
    in_spam = tuple(share(n) for n in COUNTS["spam"])
    in_good = tuple(share(n) for n in COUNTS[setup.mailbox])
    weights = tuple(weight(s, share(n)) for s, n in zip(in_spam, COUNTS[teacher], strict=True))
    limit = math.log(setup.limit_pct / (100 - setup.limit_pct))
    good_bars, spam_bars = [0.0] * (2 * REACH), [0.0] * (2 * REACH)
    false_alarms = missed = 0.0
    for mail in range(MAILS):
        total = _sum(mail, weights)
        good, spam = _how_likely(mail, in_good), _how_likely(mail, in_spam)
        if total > limit + _HAIR:
            false_alarms += good
        else:
            missed += spam
        bar = min(2 * REACH - 1, max(0, math.ceil(total) - 1 + REACH))
        good_bars[bar] += good
        spam_bars[bar] += spam
    total = _sum(setup.mail, weights)
    return FilterFigures(
        weights=weights,
        total=total,
        limit=limit,
        chance=chance(total),
        spam=total > limit + _HAIR,
        false_alarms=false_alarms,
        missed=missed,
        good_bars=tuple(good_bars),
        spam_bars=tuple(spam_bars),
    )
