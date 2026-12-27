"""Why dots seem to stop changing once their ring turns (the page ``motionsilence``).

Dots stand in a ring round a cross, each going through its own round of colours or of dark and bright. Whoever looks at
the cross sees them change as long as the ring stands; when it turns, they seem to keep their colours. J. W. Suchow and
G. A. Alvarez showed it in 2011 ("Motion silences awareness of visual change", Current Biology 21, 140–143; the
abstract was read, the paper is behind the publisher's check) and called it silencing.

**The threshold** (:func:`figures`). L. K. Choi, A. C. Bovik and L. K. Cormack ("Spatiotemporal flicker detector model of
motion silencing", Perception 43 (2014) 1286–1302, read whole) showed four observers one ring of 24, 18, 12 or 10 dots,
6.42° from the cross, whose brightness swung 1/12 to 1/2 times a second, at speeds up to 29.1° a second for the eye, and
asked whether the dots changed. The threshold is the speed at which three answers in four were right, half way between
guessing and always. Their fit of all twenty thresholds (their equations A4 and A5) is

    v_th = Δx · exp(α·Δx + β) · f^a,   α = −1.4622, β = 6.9720, a = 0.2725,

``Δx`` the dots' spacing in radians and ``f`` in hertz. The paper gives ``v_th`` in degrees a second without saying which: the
fit's numbers are the ring's own degrees of turning (24 dots, a quarter hertz: 130.5), and 6.42° from the cross that is
14.6° a second for the eye, the paper's own example of 14.57. ``v/v_th`` is their motion silencing index (A7).

**One place on the ring** (:func:`passages`). While the ring stands, a place on it holds one dot and sees its slow change. When
it turns, dot after dot goes through: each stays for its own width, and the next has another colour. That is geometry, not a
theory of seeing; the "brief glimpse" it shows is one of the explanations proposed, and its authors later held it
insufficient (Choi et al., p. 1286). Crowding (Turi & Burr 2013) and any strong change elsewhere (Peirce 2013) are others.

**The visitor's match** (:func:`factor`). As in the experiment of 2011, ring turning and ring standing take turns every three
seconds, and the visitor sets the standing ring's rate until both seem alike; true rate over matched rate is the
silencing factor. Its steps are a quarter of a doubling. No source read gives a formula for it, so none is predicted.

**Left out.** The threshold falls the farther out the ring is (240 to 98° a second from 4° to 13°, Choi et al. 2016): the
page's holds for 6.42°. It was measured on grey dots; for colours it is a guide. People differ, attention to one dot weakens
the effect (Haase et al. 2024), and the edge between seen and unseen is a slope, not a step.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: The fit of 2014: its slope and offset over the spacing in radians, and the power of the rate.
SLOPE = -1.4622
OFFSET = 6.9720
POWER = 0.2725
#: Where the measured ring stood and how wide its dots were, degrees for the eye.
RING_DEG = 6.42
DOT_DEG = 0.92

#: What was measured: 10 to 24 dots, a round of 2 to 12 s (1/2 to 1/12 Hz), and at most 29.1° a second for the eye, which
#: is 259.7° a second of the ring's turning.
DOTS = (10, 24)
PERIOD_S = (2.0, 12.0)
SPEED_DEG_S = (0.0, 260.0)

#: The match: turning and standing take turns this often, s; a step is a quarter of a doubling; its ends: twice as fast, 16
#: times as slow.
TURN_S = 3.0
STEPS_A_DOUBLING = 4
MATCH_STEPS = (-4, 16)

#: The longest look at one place, s, and the seeds' end.
LOOK_S = 10.0
MOST_SEEDS = 2**32


def _within(v: float, bounds: tuple[float, float]) -> bool:
    return bounds[0] <= v <= bounds[1]


@dataclass(frozen=True)
class Ring:
    #: How many dots, evenly spaced; how long one takes through its round of colours, s; how fast the ring turns, °/s.
    dots: int = 24
    period_s: float = 4.0
    speed_deg_s: float = 180.0

    def __post_init__(self) -> None:
        if isinstance(self.dots, bool) or not isinstance(self.dots, int) or not _within(self.dots, DOTS):
            raise ValueError("the ring has 10 to 24 whole dots")
        if not _within(self.period_s, PERIOD_S):
            raise ValueError("a dot goes through its round in 2 to 12 s")
        if not _within(self.speed_deg_s, SPEED_DEG_S):
            raise ValueError("the ring turns at 0 to 260 degrees a second")


@dataclass(frozen=True)
class Figures:
    #: The turning from which the change counts as silenced in the fit, °/s, and in turns a second.
    threshold_deg_s: float
    threshold_turns_s: float
    #: The same and the ring's own speed as the eye sees them 6.42° from the cross, °/s.
    threshold_eye_deg_s: float
    eye_deg_s: float
    #: The turning over the threshold: the motion silencing index; silenced from 1 on.
    index: float
    silenced: bool
    #: How long until the next dot stands where one stood, and how long one covers a place in the ring, s; none at rest.
    replace_s: float | None
    stay_s: float | None
    #: The share of its round that a dot goes through while it covers that place, at most the whole; the whole at rest.
    stay_share: float
    #: From how far to look, in widths of the ring, so that it stands 6.42° from the cross.
    distance_widths: float


def _eye(deg_s: float) -> float:
    """The ring's turning as the eye sees it at its edge: the angle in radians times 6.42°."""
    return math.radians(deg_s) * RING_DEG


def figures(ring: Ring) -> Figures:
    """The page's numbers for ``ring``."""
    spacing = 2 * math.pi / ring.dots
    threshold = spacing * math.exp(SLOPE * spacing + OFFSET) * ring.period_s**-POWER
    speed = ring.speed_deg_s
    stay = None if speed == 0 else math.degrees(DOT_DEG / RING_DEG) / speed
    return Figures(
        threshold_deg_s=threshold,
        threshold_turns_s=threshold / 360,
        threshold_eye_deg_s=_eye(threshold),
        eye_deg_s=_eye(speed),
        index=speed / threshold,
        silenced=speed >= threshold,
        replace_s=None if speed == 0 else 360 / ring.dots / speed,
        stay_s=stay,
        stay_share=1.0 if stay is None else min(1.0, stay / ring.period_s),
        distance_widths=1 / (2 * math.tan(math.radians(RING_DEG))),
    )


def starts(dots: int, seed: int) -> list[float]:
    """Where in its round each dot begins, 0 to 1, drawn by ``seed``."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed < MOST_SEEDS:
        raise ValueError("a seed is a whole number of 32 bits")
    return [draw(seed, i) for i in range(dots)]


@dataclass(frozen=True)
class Passage:
    #: Which dot covers the place, from when to when, s, and where in its round it is half way through, 0 to 1.
    dot: int
    from_s: float
    to_s: float
    cycle: float


def passages(ring: Ring, seed: int, look_s: float) -> list[Passage]:
    """The dots that cover one place on the turning ring within ``look_s``, in order: the first stands on it at the start.
    Only whole visits after the first, half one; none is cut at the end."""
    if not (0 < look_s <= LOOK_S):
        raise ValueError("a look lasts up to 10 s")
    f = figures(ring)
    if f.replace_s is None or f.stay_s is None:
        raise ValueError("no dot passes while the ring stands")
    begin = starts(ring.dots, seed)
    seen: list[Passage] = []
    k = 0
    while k * f.replace_s + f.stay_s / 2 <= look_s:
        middle = k * f.replace_s
        dot = k % ring.dots
        cycle = (begin[dot] + middle / ring.period_s) % 1.0
        seen.append(Passage(dot, max(0.0, middle - f.stay_s / 2), middle + f.stay_s / 2, cycle))
        k += 1
    return seen


def factor(step: int) -> float:
    """``2^(k/4)``: how many times as slowly the standing ring changes at the match's ``step``."""
    if isinstance(step, bool) or not isinstance(step, int) or not _within(step, MATCH_STEPS):
        raise ValueError("the match has the steps -4 to 16")
    return 2.0 ** (step / STEPS_A_DOUBLING)
