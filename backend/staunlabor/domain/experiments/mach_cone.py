"""The bang that flies along: a supersonic aeroplane, the cone of sound it drags
over the ground, when the bang is heard, and how far to either side (the page ``boom``).

An aeroplane flies level and straight at ``M`` times the speed of sound around it.
Its sound falls behind it: every sound it ever sent touches one cone, ``sin μ = 1/M``
(Wikipedia, "Mach wave"; OpenStax, *University Physics* 1, 17.8). The cone is there as
long as the aeroplane flies faster than sound and travels with it, so everyone under
the way hears the bang, each when the cone's edge passes (Wikipedia, "Sonic boom").

**Bent by the air.** Sound is slower in the cold air aloft, ``c = √(γRT)``. In an air
of level layers a steadily moving front keeps its speed ``v`` along the ground, so at
every height ``sin μ(z) = c(z)/v`` (Snell's law, as Liebhardt et al., AIAA 2019-3387,
use it for sonic booms). With ``B = 1/v²`` the front at the height ``z`` trails the
aeroplane by the time ``∫√(1/c² − B)dz`` from ``z`` up to it (:func:`trail_m`,
:func:`figures`). Where ``c(z) = v`` the sound has turned level and goes up again: below
``M = c(ground)/c(aloft)`` no bang reaches the ground (:func:`cutoff_mach`).

**The carpet.** Sound sent to the side with the lateral slowness ``q`` obeys the same
integral with ``B = 1/v² + q²``. The last that comes down has turned level just at the
ground, ``q² = 1/c₀² − 1/v²``; it lands ``q∫dz/√(1/c² − B)`` beside the way
(:func:`footprint`). Air equally warm at every height bends nothing, and the carpet has
no edge.

**In closed form.** With ``1/c² = a/T`` and ``T`` falling evenly with the height, both
integrals are elementary (:func:`_time`, :func:`_reach`): ``T = (a/B)·sin²θ``.

The atmosphere is the standard one: 288.15 K at the ground, 6.5 K less every kilometre
up to 11 km, the same from there to 20 km. Left out: wind, the round Earth, climbing,
turning and speeding up, how loud the bang is, and that a real aeroplane has two shocks,
from its nose and its tail. Sound that turned back up and comes down again far away (the
secondary carpet) is left out too.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, get_args

Air = Literal["standard", "even"]
AIRS: tuple[Air, ...] = get_args(Air)

#: The standard atmosphere: the ground's temperature, its fall with height, where that ends.
GROUND_K = 288.15
LAPSE_K_M = 0.0065
TROPOPAUSE_M = 11_000.0
#: Dry air: the ratio of its heats and its gas constant, J/(kg·K); 1/c² = SLOW/T.
GAMMA = 1.4
GAS = 287.05287
SLOW = 1 / (GAMMA * GAS)
#: The sliders' ends.
LEAST_MACH = 0.8
MOST_MACH = 3.0
LEAST_HEIGHT_M = 3000.0
MOST_HEIGHT_M = 20_000.0
#: The furthest share of the way to the side that is asked for in even air: there the carpet has no edge, and 1
#: would be endlessly far.
MOST_SHARE = 0.999


@dataclass(frozen=True)
class Flight:
    """The page's start: twice as fast as sound at 18 km, as Concorde at the end of its cruise."""

    mach: float = 2.0
    height_m: float = 18_000.0
    air: Air = "standard"


@dataclass(frozen=True)
class BoomFigures:
    """What a flight does; the last four only where the bang reaches the ground."""

    speed_m_s: float
    #: The speed of sound around the aeroplane.
    sound_m_s: float
    #: The cone's half-angle at the aeroplane; none at or below the speed of sound.
    cone_deg: float | None
    #: From this Mach number on the bang reaches the ground.
    cutoff_mach: float
    #: The height where the sound turns level and goes up again, if it does not come down.
    turn_m: float | None
    #: From the aeroplane overhead to the bang, and how far on it is then.
    delay_s: float | None
    trail_m: float | None
    #: How far before the overhead point the sound of the bang was sent.
    sent_m: float | None
    #: The carpet's whole width; none too where it has no edge (even air).
    carpet_m: float | None


def check_flight(f: Flight) -> None:
    if not LEAST_MACH <= f.mach <= MOST_MACH:
        raise ValueError("the aeroplane flies at Mach 0.8 to 3")
    if not LEAST_HEIGHT_M <= f.height_m <= MOST_HEIGHT_M:
        raise ValueError("the aeroplane flies 3 to 20 km high")
    if f.air not in AIRS:
        raise ValueError("the air is standard or even")


def temperature_k(air: Air, z: float) -> float:
    """The air's temperature at the height ``z``."""
    return GROUND_K if air == "even" else GROUND_K - LAPSE_K_M * min(z, TROPOPAUSE_M)


def sound_m_s(air: Air, z: float) -> float:
    return math.sqrt(temperature_k(air, z) / SLOW)


def speed_m_s(f: Flight) -> float:
    return f.mach * sound_m_s(f.air, f.height_m)


def cutoff_mach(f: Flight) -> float:
    """The Mach number at which the aeroplane is as fast as the sound at the ground."""
    return sound_m_s(f.air, 0) / sound_m_s(f.air, f.height_m)


def _angle(b: float, t: float) -> float:
    return math.asin(math.sqrt(min(1.0, b * t / SLOW)))


def _layers(f: Flight, z: float) -> tuple[float, float, float]:
    """The air between ``z`` and the aeroplane: the temperatures at the foot and the head of
    the part that cools, and how thick the part of one temperature is."""
    if f.air == "even":
        return GROUND_K, GROUND_K, f.height_m - z
    top = temperature_k(f.air, f.height_m)
    return temperature_k(f.air, z), top, f.height_m - max(z, min(f.height_m, TROPOPAUSE_M))


def _time(f: Flight, z: float, b: float) -> float:
    """``∫√(1/c² − b)dz`` from ``z`` to the aeroplane."""
    foot, head, level = _layers(f, z)

    def whole(t: float) -> float:
        a = _angle(b, t)
        return SLOW / math.sqrt(b) * (a + math.sin(a) * math.cos(a))

    return (whole(foot) - whole(head)) / LAPSE_K_M + level * math.sqrt(max(0.0, SLOW / head - b))


def _reach(f: Flight, b: float) -> float:
    """``∫dz/√(1/c² − b)`` from the ground to the aeroplane."""
    foot, head, level = _layers(f, 0)

    def whole(t: float) -> float:
        a = _angle(b, t)
        return SLOW / b**1.5 * (a - math.sin(a) * math.cos(a))

    even = level / math.sqrt(SLOW / head - b) if level > 0 else 0.0
    return (whole(foot) - whole(head)) / LAPSE_K_M + even


def turn_m(f: Flight) -> float | None:
    """Where the sound turns level: naught if it comes down, none if there is no cone."""
    check_flight(f)
    if f.mach <= 1:
        return None
    return max(0.0, (GROUND_K - speed_m_s(f) ** 2 * SLOW) / LAPSE_K_M)


def trail_m(f: Flight, z: float) -> float | None:
    """How far behind the aeroplane the cone's edge is at the height ``z``; none where there is none."""
    turn = turn_m(f)
    if not 0 <= z <= f.height_m:
        raise ValueError("a height lies between the ground and the aeroplane")
    if turn is None or z < turn:
        return None
    v = speed_m_s(f)
    return v * _time(f, z, 1 / v**2)


def reaches(f: Flight) -> bool:
    """Whether the bang comes down to the ground."""
    return f.mach > max(1.0, cutoff_mach(f))


def _side(f: Flight) -> float:
    """The lateral slowness of the last sound that comes down."""
    return math.sqrt(1 / sound_m_s(f.air, 0) ** 2 - 1 / speed_m_s(f) ** 2)


def footprint(f: Flight, share: float) -> tuple[float, float]:
    """Where the cone meets the ground: how far beside the way, and how far behind the aeroplane."""
    check_flight(f)
    if not reaches(f):
        raise ValueError("no bang reaches the ground")
    if not 0 <= share <= (MOST_SHARE if f.air == "even" else 1):
        raise ValueError("the share of the way to the edge is 0 to 1, in even air to 0.999")
    q = _side(f) * math.sin(share * math.pi / 2)
    v = speed_m_s(f)
    b = 1 / v**2 + q**2
    beside = q * _reach(f, b)
    return beside, v * (_time(f, 0, b) + q * beside)


def heard_s(f: Flight, place_m: float) -> float | None:
    """When the bang is heard ``place_m`` along the way, if the aeroplane is over 0 at the time 0."""
    behind = trail_m(f, 0) if reaches(f) else None
    return None if behind is None else (place_m + behind) / speed_m_s(f)


def figures(f: Flight) -> BoomFigures:
    check_flight(f)
    v = speed_m_s(f)
    heard = reaches(f)
    delay = heard_s(f, 0)
    b = 1 / v**2
    carpet = 2 * footprint(f, 1)[0] if heard and f.air == "standard" else None
    return BoomFigures(
        speed_m_s=v,
        sound_m_s=sound_m_s(f.air, f.height_m),
        cone_deg=math.degrees(math.asin(1 / f.mach)) if f.mach > 1 else None,
        cutoff_mach=cutoff_mach(f),
        turn_m=None if heard else turn_m(f),
        delay_s=delay,
        trail_m=None if delay is None else v * delay,
        sent_m=_reach(f, b) / v if heard else None,
        carpet_m=carpet,
    )
