"""The crack before the shot (the page ``gunshot``): a bullet faster than sound drags a crack of its own along, a microphone down the line
hears that first and the gun later, and the time between the two tells how far away the gun was.

**The gun's own bang** goes out in a circle from the muzzle at the speed of sound, ``c = 331.3·√(1 + ϑ/273.15)`` m/s.

**The bullet's crack** is the cone every body faster than sound drags along, ``sin μ = c/v`` (R. C. Maher, "Acoustical Characterization of
Gunshots", IEEE SAFE 2007, and his application note of 2006 with a measured shot). A piece of it sent from the point ``x`` of the bullet's
way leaves it at an angle whose cosine is ``c/v``. What the microphone hears first is the piece that arrives first (:func:`figures`):
the least of ``t(x) + ρ(x)/c`` over the way. Where even the piece from the muzzle would have to go further sideways than the cone does,
there is no crack, only the gun.

**How far** (:func:`figures`, ``estimate_m``). For a microphone at the bullet's way the gap between the two is ``L·(1/c − 1/v)``, so ``L`` is
the gap over ``1/c − 1/v`` with the bullet's mean speed ``v`` (Maher, J. Audio Eng. Soc. 73, 782, 2025, equation 2). An examiner who does
not know the ammunition assumes 800 m/s; so does this estimate.

**The air brakes the bullet.** Faster than sound its drag goes about with the 3/2-power of its speed (J. A. Boatright, arXiv 1205.2071, for
Mach 2.5 down to 1.2), so ``√v`` falls evenly along the way, ``√v = √v₀ − κ·x``, and the time to ``x`` is ``x/√(v₀·v)``. One number, κ,
is fitted to the one bullet Maher quotes: 841 m/s at the muzzle, 749.5 m/s after 135 m.

**What it leaves out.** That the drag's law is good only down to Mach 1.2, while this carries it on to the speed of sound; below it the bullet
is drawn on at the speed of sound, and one that starts slower than sound is drawn unbraked; nothing but the drawing uses that. The bullet's
fall and the height of gun and microphone; wind and layers of warm and cold air; echoes from the ground and from walls; how loud either is,
and that a crack far to the side is too faint.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, get_args

Air = Literal["brakes", "even"]
AIRS: tuple[Air, ...] = get_args(Air)

#: The speed of sound at 0 °C, m/s, and naught of the Celsius scale, K.
SOUND_0 = 331.3
ZERO_K = 273.15
#: The bullet the braking is fitted to: its speed at the muzzle and after that way, m/s and m; and how fast √v falls, √(m/s) per m.
FITTED_M_S = (841.0, 749.5)
FITTED_M = 135.0
BRAKE = (math.sqrt(FITTED_M_S[0]) - math.sqrt(FITTED_M_S[1])) / FITTED_M
#: The mean speed an examiner assumes for a rifle bullet not known, m/s.
ASSUMED_M_S = 800.0

ALONG_M = (5.0, 1000.0)
BESIDE_M = (0.0, 200.0)
MUZZLE_M_S = (300.0, 1000.0)
TEMPERATURE_C = (-20.0, 40.0)

#: The halvings that find where the crack was sent: a kilometre down to a rounding.
HALVINGS = 60
#: The pieces of the crack's front that are drawn.
PIECES = 32


@dataclass(frozen=True)
class Setup:
    """The microphone, m along the bullet's way from the gun and m beside it; the bullet's speed at the muzzle, m/s; the air's temperature,
    °C, and whether it brakes the bullet."""

    along_m: float = 400.0
    beside_m: float = 20.0
    muzzle_m_s: float = 840.0
    temperature_c: float = 20.0
    air: Air = "brakes"

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the way, m,", self.along_m, ALONG_M),
            ("the distance beside it, m,", self.beside_m, BESIDE_M),
            ("the bullet's speed, m/s,", self.muzzle_m_s, MUZZLE_M_S),
            ("the temperature, °C,", self.temperature_c, TEMPERATURE_C),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.air not in AIRS:
            raise ValueError("the air brakes the bullet or leaves it even")


@dataclass(frozen=True)
class ShotFigures:
    """What the microphone hears; none where there is no crack."""

    sound_m_s: float
    #: From the gun to the microphone in a straight line, and when its bang arrives.
    gun_m: float
    blast_s: float
    #: When the bullet's crack arrives, and how long before the gun's bang.
    crack_s: float | None
    gap_s: float | None
    #: Where on its way the bullet sent the crack that is heard, and how far apart, °, the microphone hears crack and gun.
    sent_m: float | None
    apart_deg: float | None
    #: The gun's distance from the gap: with the bullet's mean speed taken for 800 m/s, and with sound's speed alone.
    estimate_m: float | None
    shortcut_m: float | None
    #: The cone's half-angle at the muzzle, °.
    cone_deg: float | None
    #: The bullet's speed as it passes, m/s; none once it is slower than sound.
    passing_m_s: float | None
    #: How far the bullet flies faster than sound, m; none if nothing brakes it, naught if it never is.
    reach_m: float | None


@dataclass(frozen=True)
class Moment:
    """The shot some time after it was fired."""

    bullet_m: float
    #: How far the gun's bang has come, m.
    blast_m: float
    #: The crack's front on one side of the way, from the piece sent at the muzzle to the bullet: m along and m beside.
    front: tuple[tuple[float, float], ...]


def _sound_m_s(celsius: float) -> float:
    return SOUND_0 * math.sqrt(1 + celsius / ZERO_K)


def _brake(setup: Setup) -> float:
    return BRAKE if setup.air == "brakes" else 0.0


def _speed_m_s(setup: Setup, x: float) -> float:
    """The bullet's speed after ``x``, as long as it is faster than sound."""
    return (math.sqrt(setup.muzzle_m_s) - _brake(setup) * x) ** 2


def _flight_s(setup: Setup, x: float) -> float:
    """How long the bullet takes for ``x``, as long as it is faster than sound."""
    return x / math.sqrt(setup.muzzle_m_s * _speed_m_s(setup, x))


def _reach_m(setup: Setup) -> float:
    """How far the bullet flies faster than sound."""
    sound = _sound_m_s(setup.temperature_c)
    if setup.muzzle_m_s <= sound:
        return 0.0
    brake = _brake(setup)
    return (math.sqrt(setup.muzzle_m_s) - math.sqrt(sound)) / brake if brake else math.inf


def _sent_m(setup: Setup) -> float | None:
    """Where the crack that arrives first was sent. The arrival, over the place, falls and then rises: its turn by halving."""
    sound = _sound_m_s(setup.temperature_c)

    def later_is_sooner(x: float) -> bool:
        ahead = setup.along_m - x
        return sound * math.hypot(ahead, setup.beside_m) < _speed_m_s(setup, x) * ahead

    if not later_is_sooner(0.0):
        return None
    low, high = 0.0, min(setup.along_m, _reach_m(setup))
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if later_is_sooner(middle):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(setup: Setup) -> ShotFigures:
    """When crack and bang arrive at the microphone, where the crack came from, and the distance worked out from the time between."""
    sound = _sound_m_s(setup.temperature_c)
    gun = math.hypot(setup.along_m, setup.beside_m)
    reach = _reach_m(setup)
    sent = _sent_m(setup)
    crack = gap = apart = None
    if sent is not None:
        ahead = setup.along_m - sent
        crack = _flight_s(setup, sent) + math.hypot(ahead, setup.beside_m) / sound
        gap = gun / sound - crack
        aside = math.atan2(setup.beside_m, ahead) - math.atan2(setup.beside_m, setup.along_m)
        apart = math.degrees(aside)
    return ShotFigures(
        sound_m_s=sound,
        gun_m=gun,
        blast_s=gun / sound,
        crack_s=crack,
        gap_s=gap,
        sent_m=sent,
        apart_deg=apart,
        estimate_m=None if gap is None else gap / (1 / sound - 1 / ASSUMED_M_S),
        shortcut_m=None if gap is None else gap * sound,
        cone_deg=math.degrees(math.asin(sound / setup.muzzle_m_s)) if reach > 0 else None,
        passing_m_s=_speed_m_s(setup, setup.along_m) if setup.along_m < reach else None,
        reach_m=None if math.isinf(reach) else reach,
    )


def moment(setup: Setup, t: float) -> Moment:
    """The bullet, the gun's bang and the crack's front ``t`` seconds after the shot."""
    if not t >= 0:
        raise ValueError("the time must be naught or more")
    sound = _sound_m_s(setup.temperature_c)
    reach = _reach_m(setup)
    if reach == 0:
        return Moment(bullet_m=setup.muzzle_m_s * t, blast_m=sound * t, front=())
    bullet = setup.muzzle_m_s * t / (1 + _brake(setup) * math.sqrt(setup.muzzle_m_s) * t)
    last = min(bullet, reach)
    if bullet > reach:
        bullet = reach + sound * (t - _flight_s(setup, reach))
    front = []
    for i in range(PIECES + 1):
        x = last * i / PIECES
        gone = sound * max(0.0, t - _flight_s(setup, x))
        cosine = min(1.0, sound / _speed_m_s(setup, x))
        front.append((x + gone * cosine, gone * math.sqrt(1 - cosine**2)))
    return Moment(bullet_m=bullet, blast_m=sound * t, front=tuple(front))
