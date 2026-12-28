"""The Earth rings like a bell (the page ``ringingearth``): after a great earthquake the whole globe swings in tones of its own, the slowest
once in 54 minutes.

**The tones** (:data:`TONES`). A globe can only swing in certain shapes, each with a frequency and a fading of its own, as a bell does. The page
has the four slowest that move the ground up and down without an overtone in depth: the "football" mode ₀S₂, ₀S₃, ₀S₄ and the "breathing"
₀S₀. Their frequencies and fadings are those of the Earth model PREM in table 1 of T. G. Masters and R. Widmer, "Free Oscillations: Frequencies
and Attenuations" (AGU Reference Shelf 1, 1995): µHz, and ``1000/Q``. A tone fades as ``exp(−π·f·t/Q)``, their equations 1 and 2.

**The shape** (:func:`legendre`, :func:`moment`). The quake is taken as one blow straight down at one place. On a globe that is the same all
round, a blow starts each tone in the shape ``P_l(cos Δ)``, with ``Δ`` the angle from the quake; ``l`` counts the lines that stand still.

**The turning Earth** (:data:`SPACING_UHZ`). The slowest tone is five tones side by side, since the Earth turns. H. Weidner ("Envelope
reconstruction of the 0S2", arXiv:1012.3259) read them from gravimeters after the quake of 26 December 2004, from 299.98 to 318.47 µHz. Five
tones evenly spaced by ``δ`` are, together, one tone whose shape moves round the axis once in ``1/δ``, 60 hours: ``cos(ωt + mφ) + cos(…)`` in pairs.
It moves west, as the plane of Foucault's pendulum does in the north.

**Left out:** the real quake, which slips sideways along a long fault and starts the tones with strengths of their own (here each begins with 1);
the splitting of the other tones, and what the Earth's flattening and its uneven inside do to all of them; the thousands of further tones, the
twisting ones among them; how high the ground really rises.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "MAX_DAYS",
    "QUAKES",
    "SPACING_UHZ",
    "TONES",
    "Figures",
    "Listener",
    "Moment",
    "figures",
    "left",
    "legendre",
    "moment",
]

#: Tone: the degree ``l``, the frequency, µHz, and ``1000/Q`` (Masters and Widmer 1995, table 1, the columns of PREM).
TONES: dict[str, tuple[int, float, float]] = {
    "football": (2, 309.28, 1.962),
    "pear": (3, 468.56, 2.395),
    "four": (4, 647.07, 2.680),
    "breathing": (0, 814.31, 0.188),
}
#: Quake: latitude and longitude of the epicentre, ° (Wikipedia, the infoboxes of the two quakes' articles).
QUAKES: dict[str, tuple[float, float]] = {"sumatra": (3.316, 95.854), "chile": (-38.24, -73.05)}
#: From one of the slowest tone's five frequencies to the next, µHz: Weidner's outermost two, over four steps.
SPACING_UHZ = (318.46686 - 299.97592) / 4
#: As long as the page looks after the quake, days.
MAX_DAYS = 60.0
_DAY_S = 86400.0


@dataclass(frozen=True)
class Listener:
    """Which tone, after which quake, heard where (°, north and east positive), on an Earth that turns or stands still."""

    tone: str = "football"
    quake: str = "sumatra"
    lat_deg: float = 47.4
    lon_deg: float = 8.5
    earth: str = "turns"

    def __post_init__(self) -> None:
        if self.tone not in TONES:
            raise ValueError(f"tone must be one of {', '.join(TONES)}")
        if self.quake not in QUAKES:
            raise ValueError(f"quake must be one of {', '.join(QUAKES)}")
        if not -90 <= self.lat_deg <= 90:
            raise ValueError("lat_deg must be -90 to 90")
        if not -180 <= self.lon_deg <= 180:
            raise ValueError("lon_deg must be -180 to 180")
        if self.earth not in ("turns", "still"):
            raise ValueError("earth must be one of turns, still")


@dataclass(frozen=True)
class Figures:
    """The tone's period, min, the days until half its swing is left, and how far the listener is from the quake, °."""

    period_min: float
    half_days: float
    distance_deg: float


@dataclass(frozen=True)
class Moment:
    """So many days after the quake: the share of the first swing left, the swing at the listener's place as a share of the first at the quake's
    (below naught: down when it is up there), where in its swing the tone is, from −1 to 1, and the longitude the shape's axis has come to, °."""

    left: float
    here: float
    swing: float
    axis_lon_deg: float


def legendre(degree: int, x: float) -> float:
    """``P_l(x)``, by Bonnet's recursion."""
    before, now = 0.0, 1.0
    for k in range(degree):
        before, now = now, ((2 * k + 1) * x * now - k * before) / (k + 1)
    return now


def left(tone: str, days: float) -> float:
    """The share of a tone's first swing left after so many days: ``exp(−π·f·t/Q)``."""
    if tone not in TONES:
        raise ValueError(f"tone must be one of {', '.join(TONES)}")
    if not 0 <= days <= MAX_DAYS:
        raise ValueError(f"days must be 0 to {MAX_DAYS:g}")
    _, micro_hz, per_q = TONES[tone]
    return math.exp(-math.pi * micro_hz * 1e-6 * days * _DAY_S * per_q / 1000)


def _cos_apart(lat_a: float, lat_b: float, lon_apart: float) -> float:
    """The cosine of the angle between two places on the globe."""
    a, b = math.radians(lat_a), math.radians(lat_b)
    cosine = math.sin(a) * math.sin(b) + math.cos(a) * math.cos(b) * math.cos(math.radians(lon_apart))
    return max(-1.0, min(1.0, cosine))


def figures(listener: Listener) -> Figures:
    """What the page's tiles say of the tone and the place."""
    _, micro_hz, per_q = TONES[listener.tone]
    lat, lon = QUAKES[listener.quake]
    return Figures(
        period_min=1e6 / micro_hz / 60,
        half_days=math.log(2) * 1000 / per_q / (math.pi * micro_hz * 1e-6) / _DAY_S,
        distance_deg=math.degrees(math.acos(_cos_apart(lat, listener.lat_deg, listener.lon_deg - lon))),
    )


def moment(listener: Listener, days: float) -> Moment:
    """The tone so many days after the quake; ``left`` and ``here`` are what the swing reaches at its top."""
    share = left(listener.tone, days)
    lat, lon = QUAKES[listener.quake]
    drifts = listener.earth == "turns" and listener.tone == "football"
    turns = SPACING_UHZ * 1e-6 * days * _DAY_S if drifts else 0.0
    axis = (lon - 360 * turns + 180) % 360 - 180
    shape = legendre(TONES[listener.tone][0], _cos_apart(lat, listener.lat_deg, listener.lon_deg - axis))
    swing = math.cos(2 * math.pi * TONES[listener.tone][1] * 1e-6 * days * _DAY_S)
    return Moment(left=share, here=share * shape, swing=swing, axis_lon_deg=axis)
