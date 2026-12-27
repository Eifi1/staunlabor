"""A chain of blocks (the page ``blockchain``): five entries of a cash book, each sealed with the fingerprint of the block before it;
one entry forged, the blocks after it made anew one by one; and a forger's race against everybody else.

**The fingerprint** is SHA-256 (NIST, FIPS 180-4), from the standard library, of the text ``number|entry|fingerprint before|nonce``:
the whole message of this model. A real block holds many transactions, a time and more, and Bitcoin hashes its header twice.

**The work** (:func:`stages`). As Nakamoto has it ("Bitcoin: A Peer-to-Peer Electronic Cash System", 2008, § 4), a block counts only if
its fingerprint begins with a number of zero bits, and the nonce is counted up from 0 until it does. Every fingerprint is taken as
drawn by lot, so ``b`` zero bits come once in ``2ᵇ`` tries. Here ``b`` is at most 12, so that a browser finds the blocks in the blink of
an eye.

**The forgery.** An entry's amount gets a naught more. Its block's fingerprint is another one, the next block still names the old one,
and so the chain has one crack. Making the block anew moves the crack one block on, down to the end of the chain, where it is
whole again and yet ends otherwise than everybody else's copy.

**The race** (:func:`catch_up`). The forger finds the next block with the chance ``q``, the others with ``p = 1 − q``, each time anew. By
the time the others have found ``z`` blocks he has found some himself; from ``d`` behind he still draws level with the chance ``(q/p)ᵈ``
(Nakamoto, § 11, the gambler's ruin). Nakamoto let the others need exactly the mean time for their ``z``; Grunspan and Pérez-Marco
("Double spend races", arXiv:1702.02867) count it out: ``1 − Σ_{k<z} (pᶻqᵏ − qᶻpᵏ)·C(k+z−1, k)``. The sum used here is the same one with
nothing to subtract: half of it is the chance to be first to ``z`` blocks, and the other half, term by term, the chance to draw level
later on.

**Left out**: signatures (who may write an entry at all), the network and its delays, forks among the honest, a difficulty that
follows the computing power, rewards, and every way of agreeing other than by work.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass

#: The cash book: who pays whom how much. The names are part of what is hashed, so they are the same in every language.
ENTRIES = (("Anna", "Ben", 5), ("Ben", "Carla", 3), ("Carla", "Anna", 2), ("Anna", "Dario", 4), ("Dario", "Ben", 1))
#: What a forged amount is multiplied by: a naught more.
FORGED_TIMES = 10
#: What stands in the first block, which has none before it.
NOTHING_BEFORE = "0" * 64
#: The bits of a fingerprint.
FINGERPRINT_BITS = 256
#: The most zero bits asked for here.
MOST_BITS = 12
#: The forger's share of the computing power, and the blocks the others have found meanwhile.
LEAST_SHARE, MOST_SHARE = 0.01, 0.6
MOST_BEHIND = 30
#: The chance below which the table calls an entry settled: Nakamoto's "P < 0.001".
SETTLED = 0.001


@dataclass(frozen=True)
class Setup:
    """The zero bits a fingerprint must begin with; the entry forged, from 1, or 0 for none; the forger's share of the computing power;
    and how many blocks the others have found since he began."""

    bits: int = 8
    altered: int = 0
    share: float = 0.1
    behind: int = 6


@dataclass(frozen=True)
class Block:
    """One block as it stands: its amount, the fingerprint it names as the one before it, its nonce and its own fingerprint; whether the
    one it names is the block before's, and whether its own begins with zeros enough."""

    amount: int
    before: str
    nonce: int
    own: str
    linked: bool
    worked: bool


@dataclass(frozen=True)
class Figures:
    """The mean tries a block takes; the blocks a forger has to make anew; the tries that takes him here, all told; the bits of the forged
    block's fingerprint that turned over; and his chance to draw level with the others."""

    tries_mean: int
    to_remake: int
    tries_forged: int
    bits_turned: int
    chance: float


def fingerprint(text: str) -> str:
    """SHA-256 of a text, as 64 hexadecimal digits."""
    return hashlib.sha256(text.encode("ascii")).hexdigest()


def _own(number: int, amount: int, before: str, nonce: int) -> str:
    payer, payee, _ = ENTRIES[number - 1]
    return fingerprint(f"{number}|{payer} > {payee}: {amount}|{before}|{nonce}")


def _worked(own: str, bits: int) -> bool:
    """Whether a fingerprint begins with so many zero bits."""
    return int(own[:8], 16) >> (32 - bits) == 0


def _seal(number: int, amount: int, before: str, bits: int) -> Block:
    """A block made: the nonce counted up from 0 until its fingerprint begins with zeros enough."""
    nonce = 0
    while not _worked(own := _own(number, amount, before, nonce), bits):
        nonce += 1
    return Block(amount, before, nonce, own, linked=True, worked=True)


def _check(setup: Setup) -> None:
    if not (isinstance(setup.bits, int) and 0 <= setup.bits <= MOST_BITS):
        raise ValueError(f"a fingerprint here begins with 0 to {MOST_BITS} zero bits")
    if not (isinstance(setup.altered, int) and 0 <= setup.altered <= len(ENTRIES)):
        raise ValueError(f"the forged entry is one of {len(ENTRIES)}, or 0 for none")


def stages(setup: Setup) -> tuple[tuple[Block, ...], ...]:
    """The chain untouched; and, if an entry is forged, then with 0, 1, 2 … blocks made anew, down to the last."""
    _check(setup)
    chain: list[Block] = []
    for number, (_, _, amount) in enumerate(ENTRIES, start=1):
        chain.append(_seal(number, amount, chain[-1].own if chain else NOTHING_BEFORE, setup.bits))
    found = [tuple(chain)]
    if setup.altered == 0:
        return tuple(found)
    at = setup.altered - 1
    old = chain[at]
    amount = old.amount * FORGED_TIMES
    own = _own(setup.altered, amount, old.before, old.nonce)
    chain[at] = Block(amount, old.before, old.nonce, own, linked=True, worked=_worked(own, setup.bits))
    _relink(chain, at)
    found.append(tuple(chain))
    for k in range(at, len(chain)):
        chain[k] = _seal(k + 1, chain[k].amount, chain[k - 1].own if k else NOTHING_BEFORE, setup.bits)
        _relink(chain, k)
        found.append(tuple(chain))
    return tuple(found)


def _relink(chain: list[Block], at: int) -> None:
    """Block ``at`` has another fingerprint: whether the next one still names it."""
    if at + 1 < len(chain):
        after = chain[at + 1]
        linked = after.before == chain[at].own
        chain[at + 1] = Block(after.amount, after.before, after.nonce, after.own, linked, after.worked)


def catch_up(share: float, behind: int) -> float:
    """The chance that a forger with this share of the computing power ever draws level, once the others have found so many blocks."""
    if not 0 < share < 1:
        raise ValueError("a share of the computing power lies between 0 and 1")
    if not (isinstance(behind, int) and behind >= 0):
        raise ValueError("the others' blocks are counted from 0")
    if behind == 0 or share >= 0.5:
        return 1.0
    term = share**behind
    total = term
    for k in range(1, behind):
        term *= (behind + k - 1) / k * (1 - share)
        total += term
    return 2 * total


def blocks_to_wait(share: float) -> int:
    """How many blocks have to follow until that chance is below :data:`SETTLED`."""
    if not 0 < share < 0.5:
        raise ValueError("with half the computing power no wait is long enough")
    behind = 1
    while catch_up(share, behind) >= SETTLED:
        behind += 1
    return behind


def figures(setup: Setup, chains: tuple[tuple[Block, ...], ...]) -> Figures:
    """What the page says beside the chain; ``chains`` are the setup's :func:`stages`."""
    if not LEAST_SHARE <= setup.share <= MOST_SHARE:
        raise ValueError(f"the forger's share here is {LEAST_SHARE} to {MOST_SHARE}")
    if not 0 <= setup.behind <= MOST_BEHIND:
        raise ValueError(f"the others have found 0 to {MOST_BEHIND} blocks here")
    turned = tries = 0
    if setup.altered:
        at = setup.altered - 1
        turned = (int(chains[0][at].own, 16) ^ int(chains[1][at].own, 16)).bit_count()
        tries = sum(block.nonce + 1 for block in chains[-1][at:])
    return Figures(
        tries_mean=2**setup.bits,
        to_remake=len(ENTRIES) + 1 - setup.altered if setup.altered else 0,
        tries_forged=tries,
        bits_turned=turned,
        chance=catch_up(setup.share, setup.behind),
    )
