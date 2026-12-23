"""From one to billions (the page ``copies``): why one piece of DNA is enough, once it
is copied round after round.

The polymerase chain reaction, as English Wikipedia's "Polymerase chain reaction"
and "Real-time polymerase chain reaction" describe it and as Kary Mullis tells its
beginning in his Nobel lecture (1993); the numbers of a real reaction from
D. Svec et al., "How good is a PCR efficiency estimate", *Biomol. Detect. Quantif.* 3
(2015) 9 (PMC4822216, its table of measured rounds included), and from L. Jansson and
J. Hedman, "Challenging the proposed causes of the PCR plateau phase", the same
journal 17 (2019) 100082 (PMC6403077).

**One round** warms the tube until the two strands of every piece part, cools it
until a short starter (a primer) settles at each end of the wanted stretch, and
lets an enzyme build the missing strand from there on. Of the pieces present the
share ``e``, the efficiency, is copied: ``N → N·(1 + e)``, twice as many at ``e`` = 1.

**The starters run out** (:func:`run`). Every new piece uses one pair of them, and a
tube has ``PRIMER_PAIRS``: 0.3 µmol/l in 20 µl, 3.6·10¹² (Jansson and Hedman's
formula). The share copied is taken to fall with the pairs left, ``e·(1 − (N − N₀)/P)``:
the simplest rule that starts at ``e`` and ends at naught. That the starters are
the main limit is Jansson and Hedman's finding; the rule itself is assumed, and other
causes of the end (the enzyme busy with finished pieces, starters stuck to one
another) are left out.

**Which strands are how long.** A strand built on an original runs from its starter
to wherever the original ends; a strand built on such a one ends at the other
starter and is exactly the wanted stretch. So four kinds of double piece follow from
each other: ``whole`` (two originals), ``first`` (an original and a half-long
strand), ``mixed`` (a half-long one and a short one) and ``short`` (two short ones).
From one piece at ``e`` = 1 there are, after ``n`` rounds, 0, 2, 2(n − 1) and ``2ⁿ − 2n``
(derived; the tests count the strands one by one).

**The light** (:func:`light_round`). A dye or a probe shines the more, the more
copies there are, and the machine tells it from the dark at ``LIGHT_COPIES``, about
10¹⁰ in Jansson and Hedman's reaction. The round at which that happens, with its
fraction, is read off between two rounds as if growth were steady there. A tenth of
the copies at the start puts it off by ``ln 10/ln(1 + e)`` rounds, 3.32 at ``e`` = 1.

**What it leaves out.** Chance: with few pieces and ``e`` under 1, which ones are copied
is luck, and these are averages; miscopied letters; starters that settle in the
wrong place; warming and cooling, which take longer than the 60 seconds a round has
here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What a mole counts, and the tube: the starters' concentration, mol/l, and its volume, l.
AVOGADRO = 6.02214076e23
PRIMER_MOL_L = 0.3e-6
VOLUME_L = 20e-6
#: The pairs of starters in the tube, and so the most new pieces there can be.
PRIMER_PAIRS = PRIMER_MOL_L * VOLUME_L * AVOGADRO
#: So many copies the machine tells from none.
LIGHT_COPIES = 1e10

#: Jansson and Hedman's round: seconds at 95, 60 and 72 °C.
HEAT_S, COOL_S, COPY_S = 10.0, 20.0, 30.0

LEAST_START, MOST_START = 1.0, 1e6
LEAST_EFFICIENCY, MOST_EFFICIENCY = 0.5, 1.0
#: The machine is switched off after so many rounds; by then the least of tubes has shone.
MOST_ROUNDS = 60

#: Svec's first dilution series on the machine "18S Realplex" (Supplement Table 1): from the
#: thinnest solution, each ten times as strong as the one before, the round of light, four times.
DILUTIONS: tuple[tuple[float, float, float, float], ...] = (
    (25.64, 25.46, 25.57, 25.53),
    (22.09, 22.03, 21.98, 21.96),
    (18.39, 18.48, 18.24, 18.33),
    (15.21, 14.87, 14.89, 14.78),
    (11.86, 11.45, 11.51, 11.74),
    (8.31, 8.51, 8.10, 8.47),
)
#: The efficiency Svec found from them.
MEASURED_EFFICIENCY = 0.951


@dataclass(frozen=True)
class Tube:
    #: N₀: the pieces at the start.
    start: float = 1.0
    #: e: the share of the pieces copied in a round, while there are starters enough.
    efficiency: float = 1.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.start) and LEAST_START <= self.start <= MOST_START):
            raise ValueError(f"a tube starts with {LEAST_START:g} to {MOST_START:,.0f} pieces")
        if not (math.isfinite(self.efficiency) and LEAST_EFFICIENCY <= self.efficiency <= MOST_EFFICIENCY):
            raise ValueError(f"the efficiency is {LEAST_EFFICIENCY:g} to {MOST_EFFICIENCY:g}")


@dataclass(frozen=True)
class Round:
    """The tube after a round, on average."""

    #: All the pieces, and among them the four kinds.
    copies: float
    whole: float
    first: float
    mixed: float
    short: float
    #: The share of the starters still free.
    free: float
    #: The share of the pieces the next round copies.
    copied: float


def _after(t: Tube, kinds: tuple[float, float, float, float]) -> Round:
    copies = sum(kinds)
    free = max(0.0, 1 - (copies - t.start) / PRIMER_PAIRS)
    return Round(copies, *kinds, free=free, copied=t.efficiency * free)


def run(t: Tube, rounds: int) -> tuple[Round, ...]:
    """The tube before the first round and after each of ``rounds``."""
    if isinstance(rounds, bool) or not isinstance(rounds, int) or not 0 <= rounds <= MOST_ROUNDS:
        raise ValueError(f"the rounds are 0 to {MOST_ROUNDS}, whole")
    seen = [_after(t, (t.start, 0.0, 0.0, 0.0))]
    for _ in range(rounds):
        r = seen[-1]
        e = r.copied
        # What each strand's copy makes: an original's a half-long one, every other's a short one.
        seen.append(
            _after(
                t,
                (r.whole * (1 - e), r.first + 2 * e * r.whole, r.mixed + e * r.first, r.short * (1 + e) + e * r.mixed),
            )
        )
    return tuple(seen)


def light_round(t: Tube) -> float:
    """The round, with its fraction, at which there are ``LIGHT_COPIES``."""
    copies = [r.copies for r in run(t, MOST_ROUNDS)]
    n = next(k for k, there in enumerate(copies) if there >= LIGHT_COPIES)
    return n - 1 + math.log(LIGHT_COPIES / copies[n - 1]) / math.log(copies[n] / copies[n - 1])


def tenfold_rounds(efficiency: float) -> float:
    """The rounds by which a tenth of the pieces puts the light off, ``ln 10/ln(1 + e)``."""
    return math.log(10) / math.log(1 + Tube(efficiency=efficiency).efficiency)


def dilution_round(efficiency: float, step: int) -> float:
    """The straight line through the middle of Svec's readings: the round of light for
    the solution ``step`` tenfolds above the thinnest."""
    if isinstance(step, bool) or not isinstance(step, int) or not 0 <= step < len(DILUTIONS):
        raise ValueError(f"the solutions are 0 to {len(DILUTIONS) - 1}")
    readings = [r for four in DILUTIONS for r in four]
    middle = (len(DILUTIONS) - 1) / 2
    return sum(readings) / len(readings) - tenfold_rounds(efficiency) * (step - middle)


@dataclass(frozen=True)
class CopiesFigures:
    #: The pieces after the round, and the share of them that is the wanted stretch alone.
    copies: float
    short_share: float
    #: The share of the starters used up, and what the next round multiplies by.
    used: float
    growth: float
    #: When the light goes on, and what a tenth of the start costs, in rounds.
    light: float
    tenfold: float
    #: The minutes at the three temperatures so far.
    minutes: float


def figures(t: Tube, rounds: int) -> CopiesFigures:
    """The page's figures after ``rounds``."""
    r = run(t, rounds)[-1]
    return CopiesFigures(
        copies=r.copies,
        short_share=r.short / r.copies,
        used=1 - r.free,
        growth=1 + r.copied,
        light=light_round(t),
        tenfold=tenfold_rounds(t.efficiency),
        minutes=rounds * (HEAT_S + COOL_S + COPY_S) / 60,
    )
