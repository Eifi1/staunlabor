"""Half an hour in the dark (the page ``darkadapt``): how dim a thing the eye still sees, minute by minute after a bright
light, and how far one look at a lamp sets it back.

**The pigment** (:func:`opsin_after`, :func:`lit`). Light turns the rods' rhodopsin and the cones' pigments into opsin;
the opsin gets its lost part, 11-cis retinal, back only as fast as it is delivered. In the dark the share of opsin ``O``
falls by Mahroo, Lamb and Pugh's rate-limited law (Lamb and Pugh 2006, eq. 5), whose differential form is

    ``dO/dt = −v·(1 + K)·O/(O + K)``,

nearly evenly at first, exponentially at the end. Its solution is a Lambert W function. Rods: ``v`` = 0.094 a minute,
``K`` = 0.17 (Lamb and Pugh 2006, Figure 7); cones: about 0.5 a minute and 0.2 (Mahroo and Lamb 2004). While a lamp of
the retinal illuminance ``I`` shines, ``I·(1 − O)/Q`` is added; that is stepped by the classical Runge–Kutta method, a
step a second at most.

**The light it takes.** ``Q`` = 10⁷ scotopic troland seconds for the rods: with it ``1 − exp(−I·t/Q)`` gives the 0.5 % and
98 % that Lamb and Pugh's Figure 6 has for 10^4.7 and 10^7.6. For the cones ``Q`` follows from Rushton and Henry's
half-bleach at 20,000 trolands (as the Psychtoolbox gives it): there the light bleaches as fast as the pigment returns.
The lamp is looked at through a pupil 3 mm wide, the page's choice. What a lamp gives the rods is its light weighed by
their own sensitivity: 1.41 times for an incandescent lamp of 2856 K, 0.0157 times for red light of 650 nm, both from the
CIE's curves as HyperPhysics lists them.

**The threshold** (:func:`rod_log`, :func:`cone_log`, :func:`level_log`), as the power of ten above the eye's best. The
remaining opsin acts like a steady light: ``T = (1 + k·O)^n`` with ``n`` = 0.9 for the rods, ``k`` so that a fifth of the
opsin raises it 3.5 powers of ten (Lamb and Pugh's Figure 10). The cones never get below 3.7 powers of ten and stand at
5 after a total bleach (their Figure 6); between, the same law with ``n`` = 1 is this module's assumption. Above the
cones' floor the cones hide the rods in the measurements used here, and the model counts the rods out. The better of the
two sees.

**What it leaves out.** The seconds to a minute for which a lamp dazzles whatever it bleaches; the pupil's own part; the
background of a real night sky; the place on the retina, the size and the duration of what is looked at; age and
illness; the steps between bleached rhodopsin and opsin; and that people differ.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The rods' first rate of return, share a minute, and the opsin share at which it is halved but for ``1 + K``.
ROD_RATE = 0.094
ROD_HALF = 0.17
CONE_RATE = 0.5
CONE_HALF = 0.2
#: The light that leaves 1/e of the rhodopsin, scotopic troland seconds.
ROD_LIGHT = 1e7
#: Trolands that keep half the cones' pigment bleached, and the light ``Q`` that follows from it.
CONE_HALF_TD = 20_000.0
CONE_LIGHT = CONE_HALF_TD * 60 * 0.5 * (0.5 + CONE_HALF) / (CONE_RATE * (1 + CONE_HALF) * 0.5)
#: The rods' threshold: its exponent, and how strongly opsin counts as light.
ROD_POWER = 0.9
ROD_WEIGHT = (10 ** (3.5 / ROD_POWER) - 1) / 0.2
#: The cones' floor and their height after a total bleach, powers of ten above the eye's best.
CONE_FLOOR = 3.7
CONE_TOP = 5.0
CONE_WEIGHT = 10 ** (CONE_TOP - CONE_FLOOR) - 1
#: The dimmest the eye sees at its best, cd/m² (Webvision: about 10⁻⁵ after some forty minutes).
BEST_CD_M2 = 1e-5
PUPIL_MM = 3.0
#: Scotopic over photopic trolands: an incandescent lamp of 2856 K, and 650 nm (1.151 over 73.081 lm/W).
LAMPS = {"white": 1.41, "red": 1.151 / 73.081}
#: How bright the six cats are, cd/m².
CATS_CD_M2 = (3.0, 0.3, 0.03, 0.003, 0.0003, 0.00003)
#: What the page offers.
BLEACHED = (0.01, 1.0)
LAMP_CD_M2 = (1.0, 10_000.0)
LAMP_S = (1.0, 300.0)
LAMP_MIN = (0.0, 45.0)
NIGHT_MIN = 60.0


@dataclass(frozen=True)
class Night:
    """The share of the pigment the light before has bleached, in rods and cones alike; the lamp looked at in the dark,
    "white", "red" or "none", its luminance, cd/m², for how many seconds and from which minute on."""

    bleached: float = 0.98
    lamp: str = "white"
    lamp_cd_m2: float = 100.0
    lamp_s: float = 60.0
    lamp_min: float = 30.0

    def __post_init__(self) -> None:
        if self.lamp not in (*LAMPS, "none"):
            raise ValueError("the lamp is white, red or none")
        for value, (low, high), name in (
            (self.bleached, BLEACHED, "the bleached share"),
            (self.lamp_cd_m2, LAMP_CD_M2, "the lamp's luminance, cd/m²,"),
            (self.lamp_s, LAMP_S, "the seconds of lamplight"),
            (self.lamp_min, LAMP_MIN, "the lamp's minute"),
        ):
            if not low <= value <= high:
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Opsin:
    """The share of the pigment still bleached, in the rods and in the cones."""

    rods: float
    cones: float


@dataclass(frozen=True)
class Moment:
    """The eye at one minute: its opsin, whether the lamp shines into it, how many powers of ten its threshold stands
    above its best, whether the rods see dimmer things than the cones, and how many cats it sees, in colour and at all."""

    rods: float
    cones: float
    lit: bool
    level: float
    by_rods: bool
    coloured: int
    seen: int


@dataclass(frozen=True)
class DarkadaptFigures:
    """In undisturbed darkness: the minute the rods take over and the minutes from which each cat is seen. The lamp: what
    it gives the rods, scotopic trolands, the rhodopsin bleached as it goes out, and how many minutes later all the cats
    are seen, for this lamp, a white one and a red one."""

    takeover_min: float
    cats_min: tuple[float, ...]
    rod_td: float
    bleached_after: float
    back_min: float
    white_back_min: float
    red_back_min: float


def opsin_after(start: float, rate: float, half: float, minutes: float) -> float:
    """What is left of the opsin share ``start`` after ``minutes`` in the dark: ``half·W(…)``, solved as
    ``y + ln y = x`` by Newton's method, since the exponential would run out of numbers."""
    if start <= 0:
        return 0.0
    x = start / half + math.log(start / half) - (1 + half) * rate * minutes / half
    y = math.exp(x) if x < 1 else x
    for _ in range(8):
        y *= (1 + x - math.log(y)) / (1 + y)
    return half * y


def fall_min(start: float, end: float, rate: float, half: float) -> float:
    """How many minutes in the dark take the opsin share from ``start`` down to ``end``; naught if it is there already."""
    if start <= end:
        return 0.0
    return (start - end + half * math.log(start / end)) / ((1 + half) * rate)


def lit(start: float, rate: float, half: float, strength: float, seconds: float) -> float:
    """The opsin share after ``seconds`` of a light that bleaches the share ``strength`` of the pigment a second."""

    def slope(o: float) -> float:
        return strength * (1 - o) - (1 + half) * rate / 60 * o / (o + half)

    steps = max(1, math.ceil(seconds))
    h = seconds / steps
    o = start
    for _ in range(steps):
        a = slope(o)
        b = slope(o + h * a / 2)
        c = slope(o + h * b / 2)
        o += h * (a + 2 * b + 2 * c + slope(o + h * c)) / 6
    return o


def dark(eye: Opsin, minutes: float) -> Opsin:
    """The eye after ``minutes`` in the dark."""
    return Opsin(
        opsin_after(eye.rods, ROD_RATE, ROD_HALF, minutes), opsin_after(eye.cones, CONE_RATE, CONE_HALF, minutes)
    )


def rod_td(night: Night) -> float:
    """The lamp's light on the retina as the rods weigh it, scotopic trolands."""
    return LAMPS.get(night.lamp, 0.0) * night.lamp_cd_m2 * math.pi * PUPIL_MM**2 / 4


def lamplight(eye: Opsin, night: Night, seconds: float) -> Opsin:
    """The eye after ``seconds`` of looking at the night's lamp."""
    if night.lamp == "none":
        return dark(eye, seconds / 60)
    cone_td = night.lamp_cd_m2 * math.pi * PUPIL_MM**2 / 4
    return Opsin(
        lit(eye.rods, ROD_RATE, ROD_HALF, rod_td(night) / ROD_LIGHT, seconds),
        lit(eye.cones, CONE_RATE, CONE_HALF, cone_td / CONE_LIGHT, seconds),
    )


def rod_log(opsin: float) -> float:
    """The rods' threshold, powers of ten above their best."""
    return ROD_POWER * math.log10(1 + ROD_WEIGHT * opsin)


def cone_log(opsin: float) -> float:
    """The cones' threshold, powers of ten above the rods' best."""
    return CONE_FLOOR + math.log10(1 + CONE_WEIGHT * opsin)


def level_log(eye: Opsin) -> float:
    """The eye's threshold: the rods' once it is below the cones' floor, the cones' until then."""
    rods = rod_log(eye.rods)
    return rods if rods <= CONE_FLOOR else cone_log(eye.cones)


def until_min(eye: Opsin, level: float) -> float:
    """How many minutes in the dark until the threshold is down to ``level``, a power of ten above naught."""
    rod_share = (10 ** (min(level, CONE_FLOOR) / ROD_POWER) - 1) / ROD_WEIGHT
    rods = fall_min(eye.rods, rod_share, ROD_RATE, ROD_HALF)
    if level <= CONE_FLOOR:
        return rods
    cone_share = (10 ** (level - CONE_FLOOR) - 1) / CONE_WEIGHT
    return min(rods, fall_min(eye.cones, cone_share, CONE_RATE, CONE_HALF))


def cat_log(luminance: float) -> float:
    """How many powers of ten a cat is brighter than the dimmest thing the eye sees at its best."""
    return math.log10(luminance / BEST_CD_M2)


def moment(night: Night, minute: float) -> Moment:
    """The eye at ``minute`` of the night: dark, lamp, dark."""
    if not 0 <= minute <= NIGHT_MIN:
        raise ValueError(f"the night's minute is 0 to {NIGHT_MIN:g}")
    eye = Opsin(night.bleached, night.bleached)
    shone = night.lamp != "none" and minute >= night.lamp_min
    since = 60 * (minute - night.lamp_min)
    if not shone:
        eye = dark(eye, minute)
    else:
        eye = lamplight(dark(eye, night.lamp_min), night, min(since, night.lamp_s))
        eye = dark(eye, max(0.0, (since - night.lamp_s) / 60))
    level = level_log(eye)
    return Moment(
        rods=eye.rods,
        cones=eye.cones,
        lit=shone and since < night.lamp_s,
        level=level,
        by_rods=rod_log(eye.rods) <= CONE_FLOOR,
        coloured=sum(cat_log(c) >= cone_log(eye.cones) for c in CATS_CD_M2),
        seen=sum(cat_log(c) >= level for c in CATS_CD_M2),
    )


def _after_lamp(night: Night) -> Opsin:
    """The eye as the night's lamp goes out."""
    start = Opsin(night.bleached, night.bleached)
    return lamplight(dark(start, night.lamp_min), night, night.lamp_s)


def figures(night: Night) -> DarkadaptFigures:
    """What the page says of a night."""
    start = Opsin(night.bleached, night.bleached)
    faintest = cat_log(CATS_CD_M2[-1])
    after = _after_lamp(night)
    return DarkadaptFigures(
        takeover_min=until_min(start, CONE_FLOOR),
        cats_min=tuple(until_min(start, cat_log(c)) for c in CATS_CD_M2),
        rod_td=rod_td(night),
        bleached_after=after.rods,
        back_min=until_min(after, faintest),
        white_back_min=until_min(_after_lamp(replace(night, lamp="white")), faintest),
        red_back_min=until_min(_after_lamp(replace(night, lamp="red")), faintest),
    )
