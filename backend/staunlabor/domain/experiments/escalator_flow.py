"""Stand on the right, walk on the left? (the page ``escalator``): how many a full escalator carries under either rule.

**One side.** Davis and Dutta, "Estimation of Capacity of Escalators in London Underground" (2002), and Transport for London's *Report on
Holborn Pilot* (2016) count people a minute past a point: steps a minute, ``60v/D``, over the steps each person takes up. Whoever stands
takes two, one of them empty; whoever walks needs three and meets steps faster, ``(v + u)/D``. That is :func:`stand_min` and :func:`walk_min`.

**Both sides** (derived). Of a crowd the share ``p`` walks, on the left, and nobody else goes there. A crowd is gone once both sides have taken
their people, so the escalator clears ``min(C_s/(1 − p), C_w/p)`` a minute (:func:`keep_min`); with everyone standing, ``2·C_s``. Walking therefore
pays only between one half and ``C_w/(2·C_s)``. TfL's own sum is another one, ``C_s + 0.4·C_w``, and gives less.

**Who waits** (Davis and Dutta's two kinds of queue). ``mixed``: a crush at the foot, all get on in turn, and the fuller side holds everybody up.
``sorted``: each side has its queue, and the left one falls empty first if few walk. The crowd is gone after the same time either way.

**The way up.** At 30° the escalator is twice as long as it is high. A walker climbs ``u/(v + u)`` of the height with his own legs (derived).

**Left out.** That people stand closer on a slow escalator and further apart on a fast one (Gnendiger and others, PLOS ONE 18 (2023) e0282599);
that people change sides, stop on the left or carry bags; that fewer walk where it is high; trains that bring new crowds; the way to the foot;
safety. TfL's counts of 2016 reached some 115 a minute where 40 to 60 % walked, within this model's 94 to 119, and up to 141 with everyone
standing, above its 112.5: people then took up 1.6 steps each.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: A step's depth, m, and the steps a walker takes up: his own and two clear ones.
STEP_M = 0.4
WALK_STEPS = 3
#: The slope, degrees.
SLOPE_DEG = 30.0
#: The bounds: people in the crowd, the height, m, the belt's and a walker's speed on it, m/s, steps a standing person takes up.
PEOPLE = (10, 1000)
RISE_M = (10.0, 30.0)
BELT_M_S = (0.5, 0.75)
WALK_M_S = (0.3, 0.8)
STAND_STEPS = (1.5, 3.0)
#: The curve's points, from nobody walking to everybody.
CURVE = 101


@dataclass(frozen=True)
class Setup:
    people: int = 300
    #: The share that walks if the left side is free for it.
    share: float = 0.4
    #: The crowd at the foot: "mixed" or "sorted".
    queue: str = "mixed"
    rise_m: float = 24.0
    belt_m_s: float = 0.75
    walk_m_s: float = 0.5
    stand_steps: float = 2.0

    def __post_init__(self) -> None:
        if isinstance(self.people, bool) or not isinstance(self.people, int) or not _within(self.people, PEOPLE):
            raise ValueError("a crowd is 10 to 1000 whole people")
        if not _within(self.share, (0.0, 1.0)):
            raise ValueError("the share that walks is 0 to 1")
        if self.queue not in ("mixed", "sorted"):
            raise ValueError("the crowd is mixed or sorted")
        if not _within(self.rise_m, RISE_M):
            raise ValueError("the escalator is 10 to 30 m high")
        if not _within(self.belt_m_s, BELT_M_S):
            raise ValueError("the escalator runs at 0.5 to 0.75 m/s")
        if not _within(self.walk_m_s, WALK_M_S):
            raise ValueError("a walker adds 0.3 to 0.8 m/s")
        if not _within(self.stand_steps, STAND_STEPS):
            raise ValueError("a standing person takes up 1.5 to 3 steps")


@dataclass(frozen=True)
class Lane:
    """One side of an escalator: so many get on, one every so many seconds, and are carried at this speed for so long."""

    people: int
    every_s: float
    speed_m_s: float
    ride_s: float


@dataclass(frozen=True)
class Moment:
    """How many wait at the foot, to stand and to walk, and how many are up, with a walking side and with everyone standing."""

    keep_standing: int
    keep_walking: int
    keep_up: int
    all_waiting: int
    all_up: int


@dataclass(frozen=True)
class EscalatorFigures:
    #: What a side carries at most, people a minute: standing, walking.
    stand_min: float
    walk_min: float
    #: What the escalator clears a minute, with a walking side and with everyone standing; and what of it goes on either side.
    keep_min: float
    all_min: float
    right_min: float
    left_min: float
    #: The share at which both sides are full, and what the escalator clears then.
    best_share: float
    best_min: float
    #: Walking pays from one half to this share; None if at none.
    pays_to: float | None
    #: Until nobody waits any more, s.
    keep_s: float
    all_s: float
    #: The way up, standing and walking, s, and the height a walker climbs himself, m.
    ride_s: float
    walk_s: float
    own_m: float
    #: Waiting and way up together, on average, s: who stands, who walks and everybody with a walking side; everybody standing.
    stander_s: float | None
    walker_s: float | None
    mean_s: float
    standing_s: float
    #: From so many people on, everyone standing is quicker on average, and quicker even for those who would walk; None if never.
    mean_from: float | None
    walkers_from: float | None


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(value) and bounds[0] <= value <= bounds[1]


def stand_min(s: Setup) -> float:
    """``C_s = 60·v/(D·n_s)``: a side full of standing people, a minute."""
    return 60 * s.belt_m_s / (STEP_M * s.stand_steps)


def walk_min(s: Setup) -> float:
    """``C_w = 60·(v + u)/(D·3)``: a side full of walkers, a minute."""
    return 60 * (s.belt_m_s + s.walk_m_s) / (STEP_M * WALK_STEPS)


def keep_min(s: Setup) -> float:
    """``min(C_s/(1 − p), C_w/p)``: what an escalator with a walking side clears a minute."""
    right = stand_min(s) / (1 - s.share) if s.share < 1 else math.inf
    left = walk_min(s) / s.share if s.share > 0 else math.inf
    return min(right, left)


def curve(s: Setup) -> list[float]:
    """:func:`keep_min` from nobody walking to everybody."""
    return [keep_min(replace(s, share=i / (CURVE - 1))) for i in range(CURVE)]


def _rides(s: Setup) -> tuple[float, float]:
    """The way up, standing and walking, s."""
    length = s.rise_m / math.sin(math.radians(SLOPE_DEG))
    return length / s.belt_m_s, length / (s.belt_m_s + s.walk_m_s)


def _waits(s: Setup) -> tuple[float, float]:
    """The mean wait of those who stand and those who walk, s for every person in the crowd."""
    if s.queue == "mixed":
        return 30 / keep_min(s), 30 / keep_min(s)
    return 30 * (1 - s.share) / stand_min(s), 30 * s.share / walk_min(s)


def lanes(s: Setup) -> tuple[Lane, Lane, Lane, Lane]:
    """The standing and the walking side, then both sides with everyone standing."""
    walkers = math.floor(s.share * s.people + 0.5)
    standers = s.people - walkers
    ride, walk = _rides(s)
    # Twice a side's mean wait is the time in which its last one gets on.
    stand_wait, walk_wait = _waits(s)
    right = Lane(standers, 2 * stand_wait * s.people / max(1, standers), s.belt_m_s, ride)
    left = Lane(walkers, 2 * walk_wait * s.people / max(1, walkers), s.belt_m_s + s.walk_m_s, walk)
    more, fewer = (Lane(n, 60 / stand_min(s), s.belt_m_s, ride) for n in ((s.people + 1) // 2, s.people // 2))
    return right, left, more, fewer


def _boarded(lane: Lane, time_s: float) -> int:
    """How many have got on by then, the first after half a gap."""
    if lane.people == 0:
        return 0
    return min(lane.people, max(0, math.floor(time_s / lane.every_s + 0.5)))


def moment(s: Setup, time_s: float) -> Moment:
    """Who waits and who is up ``time_s`` after the crowd came."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("the time is naught or more")
    sides = lanes(s)
    waits = [lane.people - _boarded(lane, time_s) for lane in sides]
    up = [_boarded(lane, time_s - lane.ride_s) for lane in sides]
    return Moment(waits[0], waits[1], up[0] + up[1], waits[2] + waits[3], up[2] + up[3])


def _from(saved_s: float, more_s: float) -> float | None:
    """The crowd whose longer wait, ``more_s`` a person, eats up ``saved_s`` on the way; None if the wait is no longer."""
    return saved_s / more_s if more_s > 1e-12 else None


def figures(s: Setup) -> EscalatorFigures:
    """The page's numbers."""
    stand, walk, keep = stand_min(s), walk_min(s), keep_min(s)
    ride_s, walk_s = _rides(s)
    stand_wait, walk_wait = _waits(s)
    mean_wait = (1 - s.share) * stand_wait + s.share * walk_wait
    all_wait = 15 / stand
    saved = ride_s - walk_s
    return EscalatorFigures(
        stand_min=stand,
        walk_min=walk,
        keep_min=keep,
        all_min=2 * stand,
        right_min=keep * (1 - s.share),
        left_min=keep * s.share,
        best_share=walk / (stand + walk),
        best_min=stand + walk,
        pays_to=walk / (2 * stand) if walk > stand else None,
        keep_s=60 * s.people / keep,
        all_s=30 * s.people / stand,
        ride_s=ride_s,
        walk_s=walk_s,
        own_m=s.rise_m * s.walk_m_s / (s.belt_m_s + s.walk_m_s),
        stander_s=stand_wait * s.people + ride_s if s.share < 1 else None,
        walker_s=walk_wait * s.people + walk_s if s.share > 0 else None,
        mean_s=mean_wait * s.people + ride_s - s.share * saved,
        standing_s=all_wait * s.people + ride_s,
        mean_from=_from(s.share * saved, mean_wait - all_wait),
        walkers_from=_from(saved, walk_wait - all_wait) if s.share > 0 else None,
    )
