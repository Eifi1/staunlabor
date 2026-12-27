"""The puppet that speaks (the page ``ventriloquist``): eye and ear each say where the voice comes from, and the brain takes a
mean that leans towards the surer of the two.

**The model** is the maximum likelihood estimate as D. Meijer, S. Veselič, C. Calafiore and U. Noppeney write it ("Integration
of audiovisual spatial signals is not consistent with maximum likelihood estimation", *Cortex* 119, 74, 2019, equations 1 and 2),
after D. Alais and D. Burr ("The ventriloquist effect results from near-optimal bimodal integration", *Current Biology* 14, 257,
2004). The voice comes from the performer's mouth, at 0°; the mouth that moves is the puppet's, at ``d``. The ear's reading
scatters about the first with the spread ``σ_A``, the eye's about the second with ``σ_V``, both as normal distributions. Each counts
by its reliability, one over its variance::

    w_V = (1/σ_V²) / (1/σ_V² + 1/σ_A²)      heard = (1 − w_V)·x_A + w_V·x_V      σ_AV² = σ_A²σ_V²/(σ_A² + σ_V²)

so on average the voice is heard at ``w_V·d``, and it scatters less than either sense alone.

**The start's spreads**, 2.14° for the eye and 9.2° for the ear, are those K. P. Körding and others fitted to people who placed
short flashes and bursts of noise ("Causal inference in multisensory perception", *PLoS ONE* 2, e943, 2007).

**Single words** (:func:`words`) are drawn: one pair of readings a word, normal numbers by Box and Muller from the site's
generator, the same ones whatever the spreads, so that a slider moves the dots and does not deal new ones.

**Left out**: that the brain first has to settle whether mouth and voice belong together at all (Körding and others; the page
``soundflash`` has that step) – here it is taken for granted, so the pull never breaks, however far apart they are; that untrained
people give the eye more weight than this (Meijer and others); a leaning towards straight ahead; height and distance; hearing as
such (the page ``locate``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.random_walk import uniforms

#: The page's ends, degrees: the eye's spread, the ear's, and how far the puppet's mouth is beside the performer's.
EYE_DEG = (1.0, 40.0)
EAR_DEG = (2.0, 20.0)
APART_DEG = (4.0, 15.0)
#: The most words the puppet says in one go.
MOST_WORDS = 60


@dataclass(frozen=True)
class Stage:
    """How widely eye and ear scatter and how far the two mouths are apart, all in degrees as seen from the seat."""

    eye_deg: float = 2.14
    ear_deg: float = 9.2
    apart_deg: float = 8.0

    def __post_init__(self) -> None:
        for name, (low, high) in {"eye_deg": EYE_DEG, "ear_deg": EAR_DEG, "apart_deg": APART_DEG}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    """The eye's weight, 0 to 1, where the voice is heard on average, degrees from the performer's mouth towards the puppet's,
    and how widely it scatters there."""

    share: float
    heard_deg: float
    spread_deg: float


@dataclass(frozen=True)
class Word:
    """One word: where the ear alone puts it, where the eye sees it spoken, and where it is heard, degrees."""

    ear_deg: float
    eye_deg: float
    heard_deg: float


@dataclass(frozen=True)
class Tally:
    """How many words came from nearer the puppet's mouth than the performer's: as heard, and by the ear alone."""

    heard: int
    ear: int


def figures(stage: Stage) -> Figures:
    """Where and how sharply the voice is heard."""
    sees, hears = 1 / stage.eye_deg**2, 1 / stage.ear_deg**2
    share = sees / (sees + hears)
    return Figures(share, share * stage.apart_deg, 1 / math.sqrt(sees + hears))


def words(stage: Stage, seed: int, count: int) -> tuple[Word, ...]:
    """The first ``count`` words from ``seed``; a longer speech begins with the shorter one's words."""
    if not 0 <= count <= MOST_WORDS:
        raise ValueError(f"the puppet says 0 to {MOST_WORDS} words")
    share = figures(stage).share
    draws = uniforms(seed, 2 * count)
    said = []
    for k in range(count):
        # 1 − u lies in (0, 1], so the logarithm never meets naught.
        far = math.sqrt(-2 * math.log(1 - draws[2 * k]))
        turn = 2 * math.pi * draws[2 * k + 1]
        ear = stage.ear_deg * far * math.cos(turn)
        eye = stage.apart_deg + stage.eye_deg * far * math.sin(turn)
        said.append(Word(ear, eye, (1 - share) * ear + share * eye))
    return tuple(said)


def tally(stage: Stage, said: tuple[Word, ...]) -> Tally:
    """Counts the words that came from the puppet's half of the way."""
    half = stage.apart_deg / 2
    return Tally(sum(w.heard_deg > half for w in said), sum(w.ear_deg > half for w in said))
