"""The pin tumbler lock, checked: all rows of five cuts at seven depths against Blaze's
``D^P``; what his example of the makers' rule leaves of them, against every row tried by
hand of a loop (derived); the same for ten depths and a maker's rule of seven (derived);
the chance that a randomly cut key fits a lock of four depths, against the number of its
keys; the ``2^5`` keys that turn his master-keyed lock A; and the 64 that Wikipedia
counts for six pins.

The task's references held: Wikipedia's "Pin tumbler lock" and "Master keying" were read
from their wikitext, Blaze's preprint in full, its formulas on the page's image. "Key
code" has no count. Allegion's own page on the rule answered 403 and was left; the rule
of seven is quoted from a dealer's table. No source fetched counts the rows that keep the
rule, so these two cases are derived and say so. Expected values come from trying every
row or from the sources' powers, never from the engine's recursion.
"""

from __future__ import annotations

import itertools

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pin_tumbler as engine

_BLAZE = "M. Blaze, “Cryptology and Physical Security: Rights Amplification in Master-Keyed Mechanical Locks”"
_URL_BLAZE = "https://www.mattblaze.org/papers/mk.pdf"

_POWER = Source(
    cite=f"{_BLAZE} (preprint, 2 March 2003), §3.2.1",
    url=_URL_BLAZE,
    quote="Assuming that the physical properties of the system place no restrictions on the bitting depth of adjacent "
    "pin positions, observe that the number of distinct keys is D^P.",
)
_RULE = Source(
    cite=f"{_BLAZE}, §3.2.3",
    url=_URL_BLAZE,
    quote="A lock’s Maximum Adjacent Cut Specification (MACS) might require, for example, in a system with 7 different "
    "cut depths that adjacent cuts be no more than 4 steps apart, disallowing, for example, keys with a depth “1” cut "
    "next to a depth “7” cut.",
)
_RANGE = Source(
    cite=f"{_BLAZE}, §2.2",
    url=_URL_BLAZE,
    quote="Typically, the number of pins is in the range of four to seven, and the number of possible depths ranges "
    "from four to ten, depending on the lock model.",
)
_DEALER = Source(
    cite="CLK Supplies, “MACS = Maximum Adjacent Cut Specification” (a table of makers' values)",
    url="https://cdn.shopify.com/s/files/1/0839/9519/files/MACS.pdf",
    quote="MACS is the maximum allowed distance between cuts. If the difference between the cuts is greater than the "
    "number specified by the manufacturer of the particular lock, the key will not work properly. … Schlage 7",
)
_CHANCE = Source(
    cite=f"{_BLAZE}, §2.1",
    url=_URL_BLAZE,
    quote="Among the most quantifiable security parameters for discussing locks, therefore, is the number of possible "
    "unique keys (called the number of differs or changes in the terminology of the trade), which gives the "
    "probability that a randomly cut key will operate a given lock",
)
_LOCK_A = Source(
    cite=f"{_BLAZE}, §2.3",
    url=_URL_BLAZE,
    quote="Consider for example, a lock A, which has five pin stacks with four possible cut positions in each. "
    "Suppose pin stacks 1 through 5 are each cut in two places, corresponding to bittings “1” and “4”.",
)
_MIXED = Source(
    cite=f"{_BLAZE}, §3.2",
    url=_URL_BLAZE,
    quote="This lock can be operated not only by the obvious keys cut 11111 and 44444, but by a total of 2^5 different "
    "keys, including, e.g., 11114, 11141, etc.",
)
_SIX = Source(
    cite="Wikipedia, “Master keying”",
    url="https://en.wikipedia.org/wiki/Master_keying",
    quote="For example, a standard 6 pin cylinder, which was designed to be operated by only one key, can be operated "
    "by up to 2^6 = 64 keys if there are two shear points in each chamber.",
)

#: The page's lock; Blaze's lock A with its two keys, 11111 and 44444; a lock of six pins
#: whose two rows differ at every pin, all their mixtures within the rule.
_PAGE = engine.Lock()
_A = engine.Lock(depths=4, step=3, code=(1,) * 5, master=(4,) * 5, mastered=True, key=(1, 1, 1, 1, 4))
_SIX_PINS = engine.Lock(code=(2, 5, 3, 6, 4, 3), master=(4, 2, 5, 3, 6, 5), mastered=True, key=(2, 2, 3, 3, 4, 5))
_TEN = engine.Lock(depths=10, step=7)


def _tried(pins: int, depths: int, step: int) -> int:
    """Every row of cuts written out, those counted whose neighbours are at most ``step`` apart."""
    return sum(
        all(abs(a - b) <= step for a, b in itertools.pairwise(row))
        for row in itertools.product(range(1, depths + 1), repeat=pins)
    )


def _setting(lock: engine.Lock) -> dict[str, float | str]:
    """What the page's "Set it up" sets; the rows as text, a hyphen between the cuts."""
    return {
        "depths": float(lock.depths),
        "step": float(lock.step),
        "mastered": "yes" if lock.mastered else "no",
        "code": "-".join(map(str, lock.code)),
        "master": "-".join(map(str, lock.master)),
        "key": "-".join(map(str, lock.key)),
    }


CASES: tuple[Case, ...] = (
    Case(
        key="all_rows",
        unit="",
        # 7 · 7 · 7 · 7 · 7 = 16,807.
        expected=lambda: 7.0**5,
        measured=lambda: float(engine.figures(_PAGE).all_keys),
        tolerance=1e-12,
        sources=(_POWER,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="four_steps",
        unit="",
        # 10,483 of the 16,807 rows.
        expected=lambda: float(_tried(5, 7, 4)),
        measured=lambda: float(engine.figures(_PAGE).keys),
        tolerance=1e-12,
        sources=(_RULE,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="ten_depths",
        unit="",
        # 79,666 of the 100,000 rows.
        expected=lambda: float(_tried(5, 10, 7)),
        measured=lambda: float(engine.figures(_TEN).keys),
        tolerance=1e-12,
        sources=(_DEALER, _RANGE),
        derived=True,
        setting=_setting(_TEN),
    ),
    Case(
        key="stranger",
        unit="",
        # One key of 4^5 = 1024.
        expected=lambda: 1 / 4**5,
        measured=lambda: engine.figures(engine.Lock(4, 3, (1,) * 5, (4,) * 5, False, (1, 1, 1, 1, 4))).chance,
        tolerance=1e-12,
        sources=(_CHANCE, _POWER),
        setting=_setting(engine.Lock(4, 3, (1,) * 5, (4,) * 5, False, (1, 1, 1, 1, 4))),
    ),
    Case(
        key="lock_a",
        unit="",
        # 2 · 2 · 2 · 2 · 2 = 32.
        expected=lambda: 2.0**5,
        measured=lambda: float(engine.figures(_A).opening),
        tolerance=1e-12,
        sources=(_MIXED, _LOCK_A),
        setting=_setting(_A),
    ),
    Case(
        key="six_pins",
        unit="",
        # 2^6 = 64.
        expected=lambda: 2.0**6,
        measured=lambda: float(engine.figures(_SIX_PINS).opening),
        tolerance=1e-12,
        sources=(_SIX,),
        setting=_setting(_SIX_PINS),
    ),
)
