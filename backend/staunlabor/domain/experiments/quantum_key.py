"""The eavesdropper who gives herself away: a key sent in single flashes of light.

The exhibit (the page ``photonkey``) sends a secret key as Charles Bennett and Gilles Brassard
proposed in 1984 (*Quantum cryptography: Public key distribution and coin tossing*, read in the
scan and the reprint, arXiv:2003.06557). The sender turns every bit into one photon, polarized
along one of two crosses of directions: ``+`` (0° for a 0, 90° for a 1) or ``×`` (45° and
135°). The receiver measures each with ``+`` or ``×`` at random. Afterwards the two say aloud
which cross they took, never what they read, and keep the flashes where it was the same one.

**A filter** (:func:`pass_share`). A photon polarized at ``α`` leaves a filter at ``β`` along
``β`` with the probability ``cos²(α − β)``, else across it, and has "lost all memory of its
previous polarization". So the same cross reads the bit for certain, the other one tosses a coin.

**The listener** (:class:`Setup`, :func:`spoiled`) measures the flash on its way and sends on
what she read. Turned by ``φ`` against ``+`` her filter makes a kept bit of the ``+`` cross come
out wrong with ``½·sin²(2φ)``, one of the ``×`` cross with ``½·cos²(2φ)`` (derived: she and the
receiver both have to answer alike). The mean of the two is ``¼`` at every ``φ``, and so it is
if she tosses a coin between the crosses. The paper has the quarter for the ``+`` cross; what
she learns for it is half a bit a flash at most.

**Being caught** (:func:`figures`). ``m`` bits compared aloud all agree with ``(1 − e)^m``;
``(3/4)^m`` if every flash was read (Wikipedia, "Quantum key distribution").

**A line with faults.** A real line spoils bits too, and nobody can tell whose fault an error
is. After Peter Shor and John Preskill's proof (arXiv:quant-ph/0003004) the two may charge every
error to a listener and still distil a key, of ``1 − 2h(e)`` of the bits, ``h`` the binary
entropy, up to ``e = 11 %`` (:data:`ERROR_LIMIT`).

**What it leaves out.** Every flash is one photon and arrives; in practice faint laser pulses
now and then hold two, and most are lost in the glass. The compared bits are the first ones kept;
in truth they are drawn at random once all have arrived, or she would spare just those. In the
model that is the same, as no flash differs from another; the errors of twenty bits give the
share only roughly. The listener here measures every photon at once and sends on what she read;
the proof allows her all that quantum mechanics does, though it asks for a perfect source. The
talk itself has to be genuine, or she could play each of the two for the other. What a
measurement is, the model does not say: it has the probabilities only.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

#: The second cross stands at 45° to the first.
SLANT_DEG = 45.0
#: Where ``1 − 2h(e)`` reaches naught: the proof's 11 %.
ERROR_LIMIT = 0.11002786443835955

FILTERS = ("coin", "fixed")
CHOICES = ("auto", "pass", "upright", "slanted")
MOST_NOISE_PCT = 15.0
LEAST_COMPARED = 5
MOST_COMPARED = 80
MOST_FLASHES = 100_000
#: Random numbers a flash uses.
DRAWS = 8
#: The page's seed: of the first twenty bits compared five are wrong, as many as one expects.
EXHIBIT_SEED = 182

#: The longest glass fibre in Boaron et al. 2018 (arXiv:1807.03222, Table I): its length, km, its
#: loss, dB, and the secret bits a second it gave.
FIBRE_KM = 421.1
FIBRE_DB = 71.9
FIBRE_BITS_S = 0.25


@dataclass(frozen=True)
class Setup:
    #: The share of the flashes the listener reads, %.
    read_pct: float = 100.0
    #: Her filter: ``+`` or ``×`` by a coin for each flash, or always the same angle.
    filter: Literal["coin", "fixed"] = "coin"
    #: That angle, degrees from ``+`` (0) to ``×`` (45).
    filter_deg: float = 22.5
    #: How many of a hundred bits the line itself turns over.
    noise_pct: float = 0.0
    #: How many of the kept bits the two compare aloud.
    compared: int = 20

    def __post_init__(self) -> None:
        if not (0 <= self.read_pct <= 100):
            raise ValueError("the listener reads 0 to 100 % of the flashes")
        if self.filter not in FILTERS:
            raise ValueError("the filter is chosen by a coin or fixed")
        if not (0 <= self.filter_deg <= SLANT_DEG):
            raise ValueError(f"the filter is turned by 0 to {SLANT_DEG:g} degrees")
        if not (0 <= self.noise_pct <= MOST_NOISE_PCT):
            raise ValueError(f"the line spoils 0 to {MOST_NOISE_PCT:g} % of the bits")
        if isinstance(self.compared, bool) or self.compared not in range(LEAST_COMPARED, MOST_COMPARED + 1):
            raise ValueError(f"the two compare {LEAST_COMPARED} to {MOST_COMPARED} bits")


@dataclass(frozen=True)
class Flash:
    """One photon's way. A direction is in degrees, 0 lying, 90 upright."""

    bit: int
    #: The sender's cross: ``×`` or ``+``; how the photon leaves her.
    slanted: bool
    sent_deg: float
    #: The listener's filter and what she read; ``None`` if she let it pass.
    read_deg: float | None
    read_bit: int | None
    #: How the photon reaches the receiver, his cross and what he read.
    arrives_deg: float
    asked_slanted: bool
    got_bit: int
    #: Both had the same cross; and still the bits differ.
    kept: bool
    wrong: bool


def pass_share(photon_deg: float, filter_deg: float) -> float:
    """``cos²(α − β)``: how likely a photon at ``α`` leaves a filter at ``β`` along it."""
    return (1 + math.cos(math.radians(2 * (photon_deg - filter_deg)))) / 2


def spoiled(filter_deg: float) -> tuple[float, float]:
    """How likely a kept bit is wrong after her filter at ``filter_deg``: for a bit of the ``+``
    cross and for one of the ``×`` cross."""
    double = math.radians(2 * filter_deg)
    return math.sin(double) ** 2 / 2, math.cos(double) ** 2 / 2


def entropy(share: float) -> float:
    """``h(e) = −e·log₂e − (1 − e)·log₂(1 − e)``: the binary entropy, bits."""
    if not (0 <= share <= 1):
        raise ValueError("a share lies between 0 and 1")
    if share in (0, 1):
        return 0.0
    return -share * math.log2(share) - (1 - share) * math.log2(1 - share)


def key_left(error: float) -> float:
    """``1 − 2h(e)``, not below naught: the share of the bits that a secret key keeps."""
    return max(0.0, 1 - 2 * entropy(error)) if error < ERROR_LIMIT else 0.0


def _draw(seed: int, n: int) -> float:
    """Mulberry32's draw number ``n`` (from 1) after ``seed``, in [0, 1): its state only counts
    up, so any flash can be worked out alone."""
    state = (seed + n * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = (((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
    return (t ^ (t >> 14)) / 4294967296


def flash(s: Setup, seed: int, index: int, choice: str = "auto") -> Flash:
    """Flash number ``index`` (from 0): the listener as ``s`` has her, or for this one flash what
    the visitor chose: let it pass, read it upright (``+``) or slanted (``×``)."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    if isinstance(index, bool) or not isinstance(index, int) or not 0 <= index < MOST_FLASHES:
        raise ValueError(f"a flash has a number from 0 to below {MOST_FLASHES}")
    if choice not in CHOICES:
        raise ValueError("a flash is read upright, slanted, as set or not at all")
    draws = [_draw(seed, index * DRAWS + n) for n in range(1, DRAWS + 1)]
    bit = int(draws[0] < 0.5)
    slanted = draws[1] < 0.5
    sent = SLANT_DEG * slanted + 90 * bit
    coin = SLANT_DEG if draws[3] < 0.5 else 0.0
    read: float | None = s.filter_deg if s.filter == "fixed" else coin
    if choice == "auto":
        read = read if draws[2] < s.read_pct / 100 else None
    else:
        read = {"pass": None, "upright": 0.0, "slanted": SLANT_DEG}[choice]
    read_bit = None if read is None else int(draws[4] >= pass_share(sent, read))
    arrives = sent if read is None or read_bit is None else read + 90 * read_bit
    asked = draws[5] < 0.5
    got = int(draws[6] >= pass_share(arrives, SLANT_DEG * asked))
    if draws[7] < s.noise_pct / 100:
        got = 1 - got
    kept = asked == slanted
    return Flash(bit, slanted, sent, read, read_bit, arrives, asked, got, kept, kept and got != bit)


@dataclass(frozen=True)
class Tally:
    sent: int
    kept: int
    #: Of the kept bits those compared aloud, those among them that differ, and what is left secret.
    compared: int
    wrong: int
    secret: int


def tally(s: Setup, flashes: Sequence[Flash]) -> Tally:
    """What the two have after ``flashes``: the first ``s.compared`` kept bits are compared."""
    kept = [f for f in flashes if f.kept]
    aloud = kept[: s.compared]
    return Tally(len(flashes), len(kept), len(aloud), sum(f.wrong for f in aloud), len(kept) - len(aloud))


@dataclass(frozen=True)
class PhotonkeyFigures:
    #: A flash that was read: how likely its bit is wrong, sent with ``+`` and with ``×``.
    spoiled_upright: float
    spoiled_slanted: float
    #: The share of the kept bits that differ, the line's own faults among them.
    error: float
    #: The chance that all the bits compared agree.
    unseen: float
    #: What she knows of a kept bit once the crosses are called out, bits, and how often her
    #: best guess at it is right.
    learned_bits: float
    guess_right: float
    #: The share of the bits that a secret key keeps.
    key_left: float


def figures(s: Setup) -> PhotonkeyFigures:
    """The page's numbers for ``s``."""
    read = s.read_pct / 100
    if s.filter == "coin":
        # The mean of both crosses, whichever the bit was sent with.
        upright = slanted = sum(spoiled(0.0)) / 2
        turn = 0.0
    else:
        upright, slanted = spoiled(s.filter_deg)
        turn = s.filter_deg
    right = (pass_share(0.0, turn), pass_share(SLANT_DEG, turn))
    listener = read * (upright + slanted) / 2
    noise = s.noise_pct / 100
    error = listener * (1 - noise) + noise * (1 - listener)
    return PhotonkeyFigures(
        spoiled_upright=upright,
        spoiled_slanted=slanted,
        error=error,
        unseen=(1 - error) ** s.compared,
        learned_bits=read * (1 - (entropy(right[0]) + entropy(right[1])) / 2),
        guess_right=read * (right[0] + right[1]) / 2 + (1 - read) / 2,
        key_left=key_left(error),
    )
