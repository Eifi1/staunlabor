"""Stare until it is gone (the page ``troxler``): a pale ring round a cross vanishes while one keeps looking at the cross.

Ignaz Paul Vital Troxler described it in 1804, Erasmus Darwin a similar thing before him (Martinez-Conde and Macknik,
"Unchanging visions", Phil. Trans. R. Soc. B 372, 20160204, 2017). Every place of the eye gets used to the light it is
given; what is left to see is what changes. The eye never stands quite still, though: about once a second it makes a small
jump, and a jump carries the ring's edge on to places that are not used to it.

**Getting used to it.** What a place still reports of the ring fades as ``e^{−t/τ}``. Burbeck and Kelly (J. Opt. Soc. Am. A 1,
216, 1984) found that images held still on the retina fade by the same local process that makes afterimages, and
Kelly and Martinez-Uriegas (the same journal, 10, 29, 1993) measured 4 to 8 s for those: ``τ`` is the middle, 6 s. The ring starts ``k`` times as
strong as the faintest that can be seen, so with the eye quite still it is gone after ``τ·ln k`` (:attr:`TroxlerFigures.still_s`).

**What a jump brings back.** The ring's edge climbs evenly over a width ``w``. A jump by ``a`` changes the light at one place
by at most ``q = min(1, a/w)`` of the ring's whole step (:func:`share`): a sharp edge comes back whole, a soft one in part.
McCamy et al. (J. Neurosci. 32, 9194, 2012) found that bigger jumps restore sight better, growing linearly; that the share is ``a/w`` is
this page's own, from an edge that climbs evenly. Levinson et al. (J. Vision
25(8):8, 2025) found no effect of their size.

**The pause.** After a jump the ring stays in sight for ``g = τ·ln(k·q)`` (:attr:`TroxlerFigures.pause_s`): it goes only once the
eye makes no jump for that long. Farther out the pause is shorter: Levinson et al. measured 2.220, 2.057 and 1.903 s with
the edge 2, 4 and 6 degrees from the point looked at, a line of −0.079 s per degree, which is added here. No longer than
``τ·ln k``: a jump never brings back more than there was at the start. Not above naught: then no jump brings the ring back.

**The wait.** The jumps are taken to come at random, ``f`` a second, each independent of the last (a Poisson process). Before the first
pause of length ``g`` one waits ``(e^{fg} − 1)/f`` on average, and the ring must fade once from its full strength too, so the
ring is gone after ``τ·ln k + (e^{fg} − 1)/f − g`` on average (:attr:`TroxlerFigures.expected_s`).

**Where the model fails.** For the faint colours of Levinson et al. it gives the soft edge's 7.5 s, but for their sharp one
some 25 s where they measured 9.1. The two are not the same quantity: the study ended every trial after 20 s. Of the model's stares at the
sharp edge a good half are over by then, after 10 s on average; the study's main text does not say how many of its own were. Engbert and Mergenthaler (PNAS 103, 7192, 2006) found that jumps are not purely random.

**Left out:** the eye's slow drift and tremor, blinks, that sight itself is less sharp away from the middle, the part the brain
takes (Hsieh and Tse, 2006), the filling-in of the hole, the afterimage, the finger's delay, attention, and the visitor's own eyes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.random_walk import uniforms

#: How fast a place gets used to its light, s: the middle of the 4 to 8 s measured.
TAU_S = 6.0
#: A jump of the eye, degrees: the middle of 0.25 to 0.5, where McCamy et al. counted the most.
JUMP_DEG = 0.375
#: Levinson et al.: the edge's distance, degrees, and the pause before the edge went, s.
PAUSES = ((2.0, 2.220), (4.0, 2.057), (6.0, 1.903))
#: Their line: s per degree, about the middle distance.
PAUSE_PER_DEG = (PAUSES[2][1] - PAUSES[0][1]) / (PAUSES[2][0] - PAUSES[0][0])
MIDDLE_DEG = PAUSES[1][0]
#: The page's bounds: the edge's width and the distance, degrees, the strength, the jumps a second.
EDGE_DEG = (0.02, 2.0)
DISTANCE_DEG = (2.0, 6.0)
STRENGTH = (1.5, 5.0)
JUMPS_PER_S = (0.2, 3.0)
#: The stare drawn as one example, s, and the step between its points.
LENGTH_S = 60
STEP_S = 0.5
#: More jumps than that do not come within it: at three a second 180 are expected.
MOST_JUMPS = 400


@dataclass(frozen=True)
class Ring:
    """How wide the ring's edge is, degrees, how far the ring is from the cross, how many times as strong as the
    faintest that can be seen, and how often the eye jumps."""

    edge_deg: float = 0.8
    distance_deg: float = 4.0
    strength: float = 3.0
    jumps_per_s: float = 0.9

    def __post_init__(self) -> None:
        if not EDGE_DEG[0] <= self.edge_deg <= EDGE_DEG[1]:
            raise ValueError("the edge is 0.02 to 2 degrees wide")
        if not DISTANCE_DEG[0] <= self.distance_deg <= DISTANCE_DEG[1]:
            raise ValueError("the ring is 2 to 6 degrees from the cross")
        if not STRENGTH[0] <= self.strength <= STRENGTH[1]:
            raise ValueError("the ring is 1.5 to 5 times as strong as the faintest seen")
        if not JUMPS_PER_S[0] <= self.jumps_per_s <= JUMPS_PER_S[1]:
            raise ValueError("the eye jumps 0.2 to 3 times a second")


def share(edge_deg: float) -> float:
    """``q``: how much of the ring's step a jump lays on a place that had got used to the light, at most."""
    return min(1.0, JUMP_DEG / edge_deg)


def _farther(distance_deg: float) -> float:
    """How much weaker than at 4 degrees a jump works farther out: the measured line, as a factor."""
    return math.exp(PAUSE_PER_DEG * (distance_deg - MIDDLE_DEG) / TAU_S)


def _level(ring: Ring) -> float:
    """How strong a jump makes the ring again, in times the faintest seen: ``k·q``, less the farther out."""
    return min(ring.strength, ring.strength * share(ring.edge_deg) * _farther(ring.distance_deg))


@dataclass(frozen=True)
class TroxlerFigures:
    #: The share of the ring's step a jump brings back.
    share: float
    #: Until the ring is gone with the eye quite still, s.
    still_s: float
    #: How long the eye must make no jump, s; naught when no jump brings the ring back.
    pause_s: float
    #: How many of a hundred jumps are followed by such a pause.
    pauses_pct: float
    #: Until the ring is gone, s, on average over many stares.
    expected_s: float
    #: The edge's width from which no jump brings the ring back, degrees.
    limit_deg: float


def figures(ring: Ring) -> TroxlerFigures:
    """The page's numbers for one ring."""
    still = TAU_S * math.log(ring.strength)
    pause = max(0.0, TAU_S * math.log(_level(ring)))
    rate = ring.jumps_per_s
    return TroxlerFigures(
        share=share(ring.edge_deg),
        still_s=still,
        pause_s=pause,
        pauses_pct=100 * math.exp(-rate * pause),
        expected_s=still + math.expm1(rate * pause) / rate - pause,
        limit_deg=ring.strength * JUMP_DEG * _farther(ring.distance_deg),
    )


@dataclass(frozen=True)
class Stare:
    """One stare of a minute: when the eye jumped, when the ring first went (``None``: not within it), how long
    it was out of sight in all, and its strength over time, in times the faintest seen."""

    jumps_s: tuple[float, ...]
    gone_s: float | None
    hidden_s: float
    track: tuple[tuple[float, float], ...]


def _jumps(rate: float, seed: int) -> tuple[float, ...]:
    out = []
    t = 0.0
    for u in uniforms(seed, MOST_JUMPS):
        t -= math.log(1 - u) / rate
        if t >= LENGTH_S:
            break
        out.append(t)
    return tuple(out)


def stare(ring: Ring, seed: int) -> Stare:
    """One example with the jumps drawn from ``seed``: between two jumps the ring only fades."""
    shown = figures(ring)
    level = _level(ring)
    jumps = _jumps(ring.jumps_per_s, seed)
    gone = None
    hidden = 0.0
    track = []
    for k, end in enumerate((*jumps, float(LENGTH_S))):
        start = jumps[k - 1] if k else 0.0
        fades = shown.still_s if k == 0 else max(shown.still_s, start + shown.pause_s)
        if fades < end:
            hidden += end - max(start, fades)
            gone = max(start, fades) if gone is None else gone
        steps = max(1, math.ceil((end - start) / STEP_S))
        for i in range(steps + 1):
            t = start + (end - start) * i / steps
            left = ring.strength * math.exp(-t / TAU_S)
            again = level * math.exp(-(t - start) / TAU_S) if k else 0.0
            track.append((t, max(left, again)))
    return Stare(jumps_s=jumps, gone_s=gone, hidden_s=hidden, track=tuple(track))
