"""A crack in a frozen lake, heard from afar: a whistle that falls (the page ``lakeice``).

A crack is a bang, all pitches at once. In the ice they run on as bending waves, the short ones faster than the long, so
far off the high tones arrive first. Three things follow each other at the ear: the falling whistle, a tone that stands,
and the bang itself through the air.

**The bending wave** (:func:`_speeds`). A thin elastic plate on deep water without friction, as in R. Romeyn, A. Hanssen,
B. O. Ruud and T. A. Johansen, "Sea ice thickness from air-coupled flexural waves", *The Cryosphere* 15, 2939 (2021),
equation 11: ``ω² = (D·k⁵/ρ_w + g·k)/(k·h·ρ_i/ρ_w + coth(k·H))``, here with ``coth → 1`` for a lake much deeper than the
wave is long over ``2π``. The crest runs at ``ω/k``, a group of waves at ``dω/dk``, in closed form (derived).

**The landing tone** (:func:`_landing_k`). Only a bending wave faster than the sound of the air sends sound off; at the
pitch at which the two are equally fast it keeps step with the air and builds up best (the paper's "air-coupled flexural
wave", which "arrive[s] in advance of the air wave because the group velocity … is larger than the phase velocity"). The
whistle ends on it and it stands until the bang is there. For ice as lakes have it, frequency times thickness is then the
same for every lake, and :func:`read` turns it round with the paper's closed form (equation 15). Its cosine is taken of
an angle that is imaginary for a deep lake; written with real numbers it is the hyperbolic cosine below (derived).

**The ice** is the paper's for lakes: 8.5 GPa, 0.33, 917 kg/m³, sound at 329 m/s (−3.9 °C).

**The top** is a choice: bending waves six thicknesses long. A thin plate runs too fast for short waves, so nothing
shorter is drawn; a real whistle may begin higher.

**Left out:** how loud each pitch is, the way from the ice up to the ear, snow, shallow water, ice in layers, the shore,
the faster waves within the ice, and what a microphone lying on the ice still picks up below the landing tone.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Lake ice and its surroundings, Romeyn et al. 2021, §6.
YOUNG_PA = 8.5e9
POISSON = 0.33
ICE_KG_M3 = 917.0
WATER_KG_M3 = 1000.0
AIR_M_S = 329.0
G_M_S2 = 9.81
#: The shortest bending wave of the whistle, in thicknesses: a choice.
TOP_WAVELENGTH = 6.0
_HALVINGS = 80

#: Five drilled thicknesses, at eleven holes: the lake, the thickness beside the microphone, cm, the median of the landing
#: tones in the table, Hz, and how many events, heard at one to three holes (or on the shore beside them) (Romeyn and Hanssen, DataverseNO, doi:10.18710/C2ONEX, ``MergedEventTable.txt``; the medians are ours).
HOLES: tuple[tuple[str, float, float, int], ...] = (
    ("storvatnet", 18.0, 163.9, 101),
    ("langvannet", 22.0, 131.0, 152),
    ("langvannet", 22.5, 129.5, 129),
    ("kraakskarvatnet", 24.5, 131.7, 137),
    ("kraakskarvatnet", 25.5, 131.0, 211),
)

BOUNDS: dict[str, tuple[float, float]] = {"distance_m": (10.0, 2000.0), "thickness_cm": (4.0, 50.0)}
READ_BOUNDS: dict[str, tuple[float, float]] = {"tone_hz": (60.0, 800.0), "steady_s": (0.02, 4.0)}


def _check(values: dict[str, float], bounds: dict[str, tuple[float, float]]) -> None:
    for name, (low, high) in bounds.items():
        if not low <= values[name] <= high:
            raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Crack:
    """The crack: how far off, m, and in how thick an ice, cm."""

    distance_m: float = 200.0
    thickness_cm: float = 10.0

    def __post_init__(self) -> None:
        _check({"distance_m": self.distance_m, "thickness_cm": self.thickness_cm}, BOUNDS)


@dataclass(frozen=True)
class CrackFigures:
    """What reaches the ear: the whistle's first and last tone, Hz, when each arrives and when the bang does, s, how long
    the whistle falls and the last tone stands, s, and how fast the two tones run in the ice, m/s."""

    top_hz: float
    tone_hz: float
    top_s: float
    tone_s: float
    air_s: float
    whistle_s: float
    steady_s: float
    top_m_s: float
    tone_m_s: float


@dataclass(frozen=True)
class Reading:
    """What the last tone and its length give away."""

    thickness_cm: float
    distance_m: float


def _speeds(k: float, h: float) -> tuple[float, float]:
    """The crest's and the group's speed, m/s, of the bending wave ``k``, 1/m, in ice ``h`` m thick on deep water."""
    stiff = YOUNG_PA * h**3 / (12 * (1 - POISSON**2)) * k**4 / WATER_KG_M3
    ice = k * h * ICE_KG_M3 / WATER_KG_M3
    crest = math.sqrt((stiff + G_M_S2) / (k * (1 + ice)))
    return crest, crest / 2 * ((5 * stiff + G_M_S2) / (stiff + G_M_S2) - ice / (1 + ice))


def _landing_k(h: float) -> float:
    """The bending wave as fast as the sound of the air, 1/m."""
    low, high = 0.1 / h, 5 / h
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if _speeds(middle, h)[0] < AIR_M_S:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def whistle(crack: Crack, share: float) -> tuple[float, float]:
    """A tone of the whistle, Hz, and when it arrives, s: ``share`` 0 is its top, 1 the tone it ends on."""
    if not 0 <= share <= 1:
        raise ValueError("a tone of the whistle lies between its top and its end")
    h = crack.thickness_cm / 100
    top = 2 * math.pi / (TOP_WAVELENGTH * h)
    k = top * (_landing_k(h) / top) ** share
    crest, group = _speeds(k, h)
    return crest * k / (2 * math.pi), crack.distance_m / group


def figures(crack: Crack) -> CrackFigures:
    """The page's numbers for ``crack``."""
    top_hz, top_s = whistle(crack, 0.0)
    tone_hz, tone_s = whistle(crack, 1.0)
    air_s = crack.distance_m / AIR_M_S
    return CrackFigures(
        top_hz=top_hz,
        tone_hz=tone_hz,
        top_s=top_s,
        tone_s=tone_s,
        air_s=air_s,
        whistle_s=tone_s - top_s,
        steady_s=air_s - tone_s,
        top_m_s=crack.distance_m / top_s,
        tone_m_s=crack.distance_m / tone_s,
    )


def read(tone_hz: float, steady_s: float) -> Reading:
    """The ice's thickness from the last tone, and the crack's distance from how long it stands before the bang."""
    _check({"tone_hz": tone_hz, "steady_s": steady_s}, READ_BOUNDS)
    omega = 2 * math.pi * tone_hz
    k = omega / AIR_M_S
    a = YOUNG_PA * k**5 / (12 * WATER_KG_M3 * (1 - POISSON**2))
    b = omega**2 * k * ICE_KG_M3 / WATER_KG_M3
    c = G_M_S2 * k - omega**2
    h = 2 * math.sqrt(b / (3 * a)) * math.cosh(math.acosh(-1.5 * math.sqrt(3 * a / b**3) * c) / 3)
    group = _speeds(k, h)[1]
    return Reading(thickness_cm=100 * h, distance_m=steady_s / (1 / AIR_M_S - 1 / group))
