"""The wind that shook a bridge apart: the deck of the old Tacoma Narrows Bridge twists in a steady wind, and above a
certain wind the air feeds the twist instead of braking it.

The exhibit is the deck in section, 11.9 m wide, with the wind from the left. It is given a small twist and let go. In a
light wind the swings die away. Above the critical wind each is a little larger than the last, though the wind neither
gusts nor keeps any time.

**The model** (:func:`figures`, :func:`advance`). One angle, the twist ``α`` of the deck about its middle, as K. Y. Billah
and R. H. Scanlan write it ("Resonance, Tacoma Narrows bridge failure, and undergraduate physics textbooks",
Am. J. Phys. 59, 118, 1991, eq. (3) to (6))::

    I·(α'' + 2ζω·α' + ω²·α) = ½ρU²·(2B²)·K·A₂*(K)·B·α'/U,    K = B·ω/U

Nothing on the right depends on the time: the air's moment is there only while the deck turns. It goes with ``α'`` like a
damping, so it can be written as one: ``2(ζ − ζ_air)·ω·α'`` with ``ζ_air = ρB⁴·A₂*/(2I)``. The paper's third coefficient,
``A₃*``, which shifts the beat a little, is left out, as the paper says that the air hardly changes a bridge's frequency.

**The measured curve** (:data:`CURVE`). ``A₂*`` over the reduced wind ``U/(n·B)`` was measured in 1971 by R. H. Scanlan and
J. J. Tomko on a section of the old bridge in a wind tunnel. Five points stand in the paper's table I, from 3.20 to 5.75;
the five below are read off its figure 4, to about 0.005. Between the points the page draws straight lines. The curve
ends at 5.75, 49 km/h for the old bridge: beyond it the last value is kept (:attr:`FlutterFigures.beyond`), an assumption.
The paper's figure 5, an older measurement, goes on rising to 6.7.

**The critical wind.** Where ``ζ = ζ_air``, the damping is naught. With the damping of 0.5 % which F. B. Farquharson
thought likely, that is 30 km/h.

**The time** (:func:`advance`). A swing of the linear equation grows or shrinks by ``e^(−(ζ − ζ_air)·ω·t)``. No steps are
needed. The twist stops at 0.7 rad, about as far as the bridge was seen to twist (D. Green and W. G. Unruh, Am. J. Phys.
74, 706, 2006); the equation itself knows no end. It does not sink below half a degree either, so that a wind turned up
later has something to work on: both limits are the page's.

**The swirls** (:func:`swirls`), for the drawing only. A. Larsen's picture, as Green and Unruh tell it: each time the deck
passes the level a swirl forms at the windward edge, above while that edge rises, below while it sinks, and drifts over the
deck at a quarter of the wind. A swirl sucks. Where it crosses in less than one swing it gives more to the twist than it takes:
from a reduced wind of about 3.6 to 4, 31 to 34 km/h here. The twist itself sets their time, and no figure is worked out from them.

**The vortices that did not do it.** Behind a deck held still vortices come off ``S·U/D`` times a second, ``S`` = 0.11 for this
one and ``D`` = 8 ft deep. In the wind of that morning, 42 mph, that is 0.85 a second, four times the bridge's 0.2.

**What it leaves out.** The up-and-down waves for which the bridge was known, which vortices drove and which stopped growing
by themselves. The settling of the twist: on the model of the whole bridge it kept to a fixed size in winds between about 26 and
56 km/h, where this equation lets it grow for ever. The rest of the bridge: cables, hangers, towers, how the twist runs
along the span, and what broke. A slot or a lattice in the deck changes the curve itself; none of theirs was read.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: The old bridge's deck (Billah and Scanlan, section VI): its moment of inertia, kg·m² a metre, its width, m, its beat in
#: the twist, 1/s, and the air, kg/m³.
INERTIA_KGM = 177_730.0
WIDTH_M = 11.89
TWIST_HZ = 0.2
AIR_KG_M3 = 1.23
#: The deck's depth, 8 ft in m, and its Strouhal number.
DEPTH_M = 2.4384
STROUHAL = 0.11

#: ``U/(n·B)`` and ``A₂*``: the first five read off figure 4, the last five from table I.
CURVE = (
    (0.0, 0.0),
    (0.5, -0.017),
    (1.0, -0.024),
    (1.6, -0.015),
    (2.1, 0.0),
    (3.2, 0.043),
    (3.5, 0.072),
    (4.3, 0.145),
    (5.15, 0.217),
    (5.75, 0.290),
)

#: The twist at the start and the least and the most the page lets it have, rad.
START_RAD = math.radians(2.0)
LEAST_RAD = math.radians(0.5)
MOST_RAD = 0.7
#: A net damping smaller than this counts as none.
STEADY = 1e-5

#: The bounds of what the reader sets: the wind, m/s, the deck's own damping, of the critical one, and its stiffness against
#: twisting, times the old bridge's.
WINDS_M_S = (0.0, 28.0)
DAMPINGS = (0.002, 0.02)
STIFFNESSES = (0.5, 10.0)

#: How fast a swirl drifts over the deck, as a share of the wind (Larsen, in Green and Unruh), and how many of the newest
#: the drawing keeps on either face.
DRIFT = 0.25
SWIRLS = 2

#: ``ρB⁴/(2I)``: what turns the measured curve into a share of the critical damping.
_AIR_SHARE = AIR_KG_M3 * WIDTH_M**4 / (2 * INERTIA_KGM)


@dataclass(frozen=True)
class Deck:
    """The page's setting; its start is the old bridge in the wind of 7 November 1940, 42 mph."""

    wind_m_s: float = 18.77568
    damping: float = 0.005
    stiffness: float = 1.0

    def __post_init__(self) -> None:
        if not WINDS_M_S[0] <= self.wind_m_s <= WINDS_M_S[1]:
            raise ValueError("the wind blows at 0 to 28 m/s")
        if not DAMPINGS[0] <= self.damping <= DAMPINGS[1]:
            raise ValueError("the deck's own damping is 0.002 to 0.02")
        if not STIFFNESSES[0] <= self.stiffness <= STIFFNESSES[1]:
            raise ValueError("the deck is 0.5 to 10 times as stiff as the old one")


@dataclass(frozen=True)
class Twist:
    """How far the deck swings to either side, rad, and where in its swing it is, rad."""

    size: float
    phase: float


@dataclass(frozen=True)
class Swirl:
    """A swirl on the deck: on its upper face or its lower one, and how far from the windward edge, 0 to 1."""

    above: bool
    along: float


@dataclass(frozen=True)
class FlutterFigures:
    #: ``U/(n·B)``: how many deck widths the wind blows in one swing.
    reduced: float
    #: The deck's beat in the twist, 1/s.
    beat_hz: float
    #: What the air feeds in, as a share of the critical damping; below naught it brakes.
    fed: float
    #: What is left of the damping: the deck's own less what the air feeds in.
    net: float
    #: The time in which the swings double, or halve where they die away, s; none where they do neither.
    double_s: float | None
    #: The time from the page's first twist to its last, s; none where the swings do not grow.
    reach_s: float | None
    #: The wind at which the damping is naught, m/s.
    critical_m_s: float
    #: Whether the wind lies past the end of the measured curve.
    beyond: bool
    #: How often vortices would come off the deck held still, 1/s, and the wind in which they would keep the twist's time.
    shed_hz: float
    in_time_m_s: float


def _measured(reduced: float) -> float:
    """``A₂*`` at the reduced wind, on straight lines between the points; past the last, the last."""
    for (x0, y0), (x1, y1) in pairwise(CURVE):
        if reduced <= x1:
            return y0 + (y1 - y0) * (reduced - x0) / (x1 - x0)
    return CURVE[-1][1]


def _critical(damping: float) -> float:
    """The reduced wind at which the air feeds in as much as the deck's own damping takes out. Past its dip the curve only
    rises, and within the bounds of the damping it always gets there."""
    wanted = damping / _AIR_SHARE
    (x0, y0), (x1, y1) = next(pair for pair in pairwise(CURVE) if wanted <= pair[1][1])
    return x0 + (x1 - x0) * (wanted - y0) / (y1 - y0)


def figures(deck: Deck) -> FlutterFigures:
    """The page's numbers for one setting."""
    beat = TWIST_HZ * math.sqrt(deck.stiffness)
    reduced = deck.wind_m_s / (beat * WIDTH_M)
    fed = _AIR_SHARE * _measured(reduced)
    net = deck.damping - fed
    rate = -net * 2 * math.pi * beat
    return FlutterFigures(
        reduced=reduced,
        beat_hz=beat,
        fed=fed,
        net=net,
        double_s=None if abs(net) < STEADY else math.log(2) / abs(rate),
        reach_s=math.log(MOST_RAD / START_RAD) / rate if net <= -STEADY else None,
        critical_m_s=_critical(deck.damping) * beat * WIDTH_M,
        beyond=reduced > CURVE[-1][0],
        shed_hz=STROUHAL * deck.wind_m_s / DEPTH_M,
        in_time_m_s=beat * DEPTH_M / STROUHAL,
    )


def advance(deck: Deck, twist: Twist, seconds: float) -> Twist:
    """The twist that many seconds later: the linear equation's own solution, held between the page's two limits."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("time runs forwards")
    shown = figures(deck)
    omega = 2 * math.pi * shown.beat_hz
    # No overflow: at most e^(0.018·4·700) before the limit, for any step the page takes.
    size = twist.size * math.exp(min(50.0, -shown.net * omega * seconds))
    phase = (twist.phase + omega * math.sqrt(1 - shown.net**2) * seconds) % (2 * math.pi)
    return Twist(size=min(MOST_RAD, max(LEAST_RAD, size)), phase=phase)


def swirls(deck: Deck, twist: Twist) -> tuple[Swirl, ...]:
    """The swirls on the deck at this moment; none without wind. The twist is ``size·cos(phase)``, the windward edge up, so
    that edge rises through the level at three quarters of a turn and sinks through it at one."""
    speed = DRIFT * figures(deck).reduced
    if speed == 0:
        return ()
    found = []
    for above, born in ((True, 1.5 * math.pi), (False, 0.5 * math.pi)):
        for older in range(SWIRLS):
            along = speed * (((twist.phase - born) % (2 * math.pi)) / (2 * math.pi) + older)
            if along <= 1:
                found.append(Swirl(above=above, along=along))
    return tuple(found)
